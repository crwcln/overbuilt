/* Accounts and syncing. Google Firebase stores and checks passwords. This app never sees or keeps them.
   Each person has one document that only they can open (see firestore.rules). */
import { firebase as cfg } from './config.js';

const App = self.Overbuilt, esc = App.esc;
let F, auth, db, user = null, known = false, box = null, mode = 'in', note = '', bad = false, busy = false, timer, sending = false, dirty = false, pulled = false;

// One message for wrong email and wrong password, so nobody can use this form to find out who has an account.
const SAY = { 'auth/invalid-credential': 'That email and password don’t match.', 'auth/wrong-password': 'That email and password don’t match.', 'auth/user-not-found': 'That email and password don’t match.', 'auth/user-disabled': 'That email and password don’t match.', 'auth/email-already-in-use': 'I couldn’t make that account. If you already have one, sign in or reset your password.', 'auth/invalid-email': 'Check your email address.', 'auth/weak-password': 'Pick a longer password.', 'auth/password-does-not-meet-requirements': 'Pick a longer password with letters and numbers.', 'auth/too-many-requests': 'Too many tries. Wait a few minutes.', 'auth/network-request-failed': 'You’re offline. Try again when you have signal.' };
const say = (t, b = false) => { note = t; bad = b; draw(); }, why = e => { console.warn('account', e?.code || e?.message); return SAY[e?.code] || 'That didn’t work. Try again.'; };
const ref = () => F.doc(db, 'users', user.uid);

async function pull() { // cloud first, then join it with what's on this phone
  const s = await F.getDoc(ref()), mine = App.get(); let cloud = null; if (s.exists()) { try { cloud = JSON.parse(s.data().data); } catch {} }
  const other = mine.owner && mine.owner !== user.uid; // this phone was last used by someone else: never mix two people
  App.set({ ...(other ? cloud || {} : cloud ? App.merge(cloud, mine) : mine), owner: user.uid }); pulled = true; dirty = true; await push();
}
async function push() {
  if (!user || !pulled || sending || !dirty) return; sending = true; dirty = false;
  try { const data = JSON.stringify(App.get()); if (data.length < 60000) await F.setDoc(ref(), { v: 1, at: Date.now(), data }); } catch (e) { dirty = true; console.warn('sync', e?.code); } sending = false;
}
const later = () => { dirty = true; clearTimeout(timer); timer = setTimeout(push, 1500); };

function draw(el) {
  if (el) box = el; if (!box?.isConnected) return; const msg = note ? `<p class="${bad ? 'err' : 'okay'}" role="${bad ? 'alert' : 'status'}">${esc(note)}</p>` : '', off = busy ? 'disabled' : '';
  if (!auth) { box.innerHTML = '<p>Your progress is saved on this device only.</p>'; return; }
  box.innerHTML = user ? `<div class="stack"><h2 style="font-size:38px">Your account</h2><p>Signed in as <b>${esc(user.email)}</b>. Your progress is saved and follows you to any phone.</p>${user.emailVerified ? '' : `<p>Check your email and tap the link to confirm it’s you. You need that to talk to Torque.</p><button class="btn alt" data-ac="resend" ${off}>Send it again</button><button class="btn alt" data-ac="checked" ${off}>I tapped the link</button>`}${msg}<button class="btn" data-ac="out" ${off}>Sign out</button><div class="list"><button data-ac="save">Download my data<span>›</span></button><button data-ac="${mode === 'del' ? 'keep' : 'del'}">${mode === 'del' ? 'Keep my account' : 'Delete my account'}<span>›</span></button></div>
${mode === 'del' ? `<form data-af="delete" class="stack"><p><b>This deletes your account and all your progress for good.</b></p><label class="field">Type your password<input name="password" type="password" autocomplete="current-password" required></label><button class="btn" ${off}>Delete everything</button></form>` : ''}</div>`
    : `<div class="stack"><h2 style="font-size:38px">${mode === 'up' ? 'Make an account' : mode === 'lost' ? 'Reset your password' : 'Sign in'}</h2><p>${mode === 'lost' ? 'I’ll email you a link.' : 'Keep your streak if you lose or change your phone.'}</p><form data-af="${mode}" class="stack"><label class="field">Email<input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" maxlength="254" required></label>${mode === 'lost' ? '' : `<label class="field">Password<input name="password" type="password" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" ${mode === 'up' ? 'minlength="10"' : ''} maxlength="200" required></label>`}${mode === 'up' ? '<p class="sm">At least 10 characters. Don’t reuse one from another site.</p><label class="tick"><input name="age" type="checkbox" required> I’m 13 or older</label>' : ''}${msg}<button class="btn" ${off}>${busy ? 'One second…' : mode === 'up' ? 'Make my account' : mode === 'lost' ? 'Email me a link' : 'Sign in'}</button></form><div class="row" style="gap:22px">${mode === 'in' ? '<button class="link" data-ac="up">Make an account</button><button class="link" data-ac="lost">I forgot my password</button>' : '<button class="link" data-ac="in">I have an account</button>'}</div></div>`;
}
const run = async f => { if (busy) return; busy = true; note = ''; draw(); try { await f(); } catch (e) { note = why(e); bad = true; } busy = false; draw(); };
const DO = {
  up: () => { mode = 'up'; say(''); }, in: () => { mode = 'in'; say(''); }, lost: () => { mode = 'lost'; say(''); }, del: () => { mode = 'del'; say(''); }, keep: () => { mode = 'in'; say(''); },
  resend: () => run(async () => { await F.sendEmailVerification(user); note = 'Sent. Check your spam folder too.'; bad = false; }),
  checked: () => run(async () => { await F.reload(user); await F.getIdToken(user, true); note = user.emailVerified ? 'All set.' : 'Not yet. Tap the link in the email first.'; bad = !user.emailVerified; }),
  out: () => run(async () => { clearTimeout(timer); if (dirty) await push(); if (dirty) throw { code: 'auth/network-request-failed' }; pulled = false; await F.signOut(auth); App.wipe(); mode = 'in'; note = 'Signed out. Your progress is safe in your account.'; bad = false; }),
  save: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(App.get(), null, 2)], { type: 'application/json' })); a.download = 'overbuilt-my-data.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-ac]'); if (b) DO[b.dataset.ac]?.(); });
document.addEventListener('submit', e => { const f = e.target.dataset.af; if (!f) return; e.preventDefault(); const d = new FormData(e.target), email = String(d.get('email') || '').trim(), pw = String(d.get('password') || '');
  run(async () => {
    if (f === 'up') { if (pw.length < 10) throw { code: 'auth/weak-password' }; const c = await F.createUserWithEmailAndPassword(auth, email, pw); await F.sendEmailVerification(c.user).catch(() => {}); note = 'You’re in. I sent you an email to confirm it’s you.'; bad = false; }
    else if (f === 'in') await F.signInWithEmailAndPassword(auth, email, pw);
    else if (f === 'lost') { await F.sendPasswordResetEmail(auth, email).catch(x => { if (x.code !== 'auth/user-not-found') throw x; }); note = 'If that email has an account, a link is on its way.'; bad = false; }
    else if (f === 'delete') { await F.reauthenticateWithCredential(user, F.EmailAuthProvider.credential(user.email, pw)); clearTimeout(timer); pulled = false; await F.deleteDoc(ref()); await F.deleteUser(user); App.wipe(); mode = 'in'; note = 'Your account and progress are deleted.'; bad = false; }
  }); });

self.OBAccount = { draw, changed: () => { if (user && pulled) later(); }, on: () => !!auth, guest: () => !!auth && !user && known, token: async () => user ? F.getIdToken(user) : null };
if (cfg.apiKey) {
  F = await import('./vendor/firebase.js'); const app = F.initializeApp(cfg); auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] }); db = F.initializeFirestore(app, {});
  F.onAuthStateChanged(auth, async u => { user = u; known = true; pulled = false; draw(); App.chips(); if (u) { try { await pull(); } catch (e) { console.warn('sync', e?.code); note = 'I couldn’t load your saved progress. I’ll try again soon.'; bad = true; } draw(); } });
  addEventListener('online', () => user && (pulled ? push() : pull().catch(() => {}))); document.addEventListener('visibilitychange', () => { if (document.hidden) push(); else if (user && !pulled) pull().catch(() => {}); });
}
draw(document.querySelector('#acct'));
