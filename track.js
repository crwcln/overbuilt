/* Video check. Finds the body in each frame with MoveNet, then measures the movement.
   Everything runs on the person's own device. No picture or video is sent anywhere. */
(function (root) {
  const P = { nose: 0, ls: 5, rs: 6, le: 7, re: 8, lw: 9, rw: 10, lh: 11, rh: 12, lk: 13, rk: 14, la: 15, ra: 16 };
  const BONES = [[5, 6], [5, 7], [7, 9], [6, 8], [8, 10], [5, 11], [6, 12], [11, 12], [11, 13], [13, 15], [12, 14], [14, 16]];
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- the model, loaded only when someone checks a video ---------- */
  let ready;
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.append(s); });
  function load() {
    return ready ||= (async () => {
      if (!root.tf) { root.regeneratorRuntime ??= undefined; await script('model/tf.min.js'); } // naming it first stops TensorFlow.js from using eval, which our security rules block
      const tf = root.tf;
      const [j, b] = await Promise.all(['model/movenet.json', 'model/movenet.bin'].map(async u => { const r = await fetch(u); if (!r.ok) throw new Error('load'); return u.endsWith('json') ? r.json() : r.arrayBuffer(); }));
      const start = async name => { if (!await tf.setBackend(name)) throw new Error('backend'); await tf.ready(); const net = await tf.loadGraphModel(tf.io.fromMemory({ ...j, weightData: b.slice(0) })), z = tf.zeros([1, 192, 192, 3], 'int32'), o = net.execute(z), v = await o.data(); z.dispose(); o.dispose(); if (![...v].every(Number.isFinite)) throw new Error('backend'); return net; };
      let net; try { net = await start('webgl'); } catch { net = await start('cpu'); } return { tf, net, slow: tf.getBackend() === 'cpu' };
    })().catch(e => { ready = null; throw e; });
  }

  /* ---------- reading frames, with a second way for phones that won't jump around in a clip ---------- */
  const event = (v, name, ms) => new Promise((ok, no) => { const end = f => () => { clearTimeout(t); v.removeEventListener(name, a); v.removeEventListener('error', b); f(); }, a = end(ok), b = end(() => no(new Error('format'))), t = setTimeout(end(() => no(new Error('slow'))), ms); v.addEventListener(name, a); v.addEventListener('error', b); });
  async function open(file) {
    const v = document.createElement('video'), url = URL.createObjectURL(file); Object.assign(v, { muted: true, playsInline: true, preload: 'auto' }); v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none'; document.body.append(v);
    const close = () => { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); URL.revokeObjectURL(url); };
    try { const p = event(v, 'loadedmetadata', 20000); v.src = url; v.load(); await p; if (v.readyState < 2) { const d = event(v, 'loadeddata', 6000); v.play().then(() => v.pause()).catch(() => {}); await d.catch(e => { if (e.message === 'format') throw e; }); } v.pause();
      if (!v.videoWidth) throw new Error('format'); if (!isFinite(v.duration)) { const s = event(v, 'seeked', 5000); v.currentTime = 1e6; await s; } } catch (e) { close(); throw e; }
    return { v, close };
  }
  async function eachFrame(v, fps, use) {
    const D = isFinite(v.duration) ? v.duration : v.currentTime; if (!(D > .8)) throw new Error('short');
    const len = Math.min(D, 60), from = (D - len) / 2, n = Math.max(8, Math.round(len * fps)); let ok = 0;
    for (let i = 0; i < n; i++) { const t = from + (i + .5) * len / n; try { const s = event(v, 'seeked', ok ? 3000 : 2500); v.currentTime = t; await s; ok++; await use(t - from, (i + 1) / n); } catch (e) { if (e.message !== 'slow') throw e; if (ok < 3) break; } }
    if (ok >= 3) return;
    // Fallback: play the clip and grab frames as they go by.
    v.currentTime = 0; await wait(200); await v.play().catch(() => { throw new Error('format'); }); let last = -1; const t0 = Date.now();
    while (!v.ended && v.currentTime < 60 && Date.now() - t0 < 90000) { if (v.currentTime - last >= 1 / fps) { last = v.currentTime; await use(last, Math.min(1, last / len)); } await wait(12); } v.pause();
  }

  async function track(file, progress) {
    const { v, close } = await open(file);
    try {
      const { tf, net, slow } = await load(), W = v.videoWidth, H = v.videoHeight, k = Math.min(1, 640 / Math.max(W, H)), full = document.createElement('canvas'); full.width = Math.round(W * k); full.height = Math.round(H * k);
      const fx = full.getContext('2d', { willReadFrequently: true }), w = full.width, h = full.height, sq = document.createElement('canvas'); sq.width = sq.height = 192; const sx = sq.getContext('2d', { willReadFrequently: true });
      const all = { x: w / 2 - Math.max(w, h) / 2, y: h / 2 - Math.max(w, h) / 2, s: Math.max(w, h) }, frames = []; let box = all;
      const look = async b => { sx.fillStyle = '#000'; sx.fillRect(0, 0, 192, 192); const q = 192 / b.s; sx.drawImage(full, -b.x * q, -b.y * q, w * q, h * q); const input = tf.tidy(() => tf.expandDims(tf.browser.fromPixels(sq), 0)), out = net.execute(input), d = await out.data(); input.dispose(); out.dispose(); return Array.from({ length: 17 }, (_, i) => [b.x + d[i * 3 + 1] * b.s, b.y + d[i * 3] * b.s, d[i * 3 + 2]]); };
      const next = p => { const g = p.filter(q => q[2] > .25); if (g.length < 8 || p[11][2] < .2 && p[12][2] < .2) return all; const xs = g.map(q => q[0]), ys = g.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = Math.min(all.s, Math.max(x1 - x0, y1 - y0) * 1.45 + 20); return { x: (x0 + x1 - s) / 2, y: (y0 + y1 - s) / 2, s }; };
      await eachFrame(v, slow ? 4 : Math.min(10, Math.max(5, 120 / Math.min(60, v.duration || 24))), async (t, done) => {
        fx.drawImage(v, 0, 0, w, h); let p = await look(box); const b = next(p); if (b === all && box !== all) p = await look(all); box = next(p); frames.push({ t, k: p }); progress?.(done); await wait(0);
        if (!slow || frames.length % 2) { frames[frames.length - 1].img = await new Promise(r => full.toBlob(r, 'image/jpeg', .8)); }
      });
      return { frames, w, h };
    } finally { close(); }
  }

  /* ---------- measuring, in plain words ---------- */
  const angle = (a, b, c) => { const u = Math.atan2(a[1] - b[1], a[0] - b[0]) - Math.atan2(c[1] - b[1], c[0] - b[0]), d = Math.abs(u * 180 / Math.PI) % 360; return d > 180 ? 360 - d : d; };
  const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), pct = (a, q) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))], median = a => pct(a, .5);
  const smooth = a => { const m = a.map((_, i) => median(a.slice(Math.max(0, i - 1), i + 2))); return m.map((_, i) => mean(m.slice(Math.max(0, i - 1), i + 2))); };
  const KIND = { 'Squat': 'squat', 'Push-up': 'push', 'Bowing or picking something up': 'hinge', 'Lunge': 'lunge', 'Pulling to my belly': 'row', 'Pushing over my head': 'press', 'Chest push': 'chest', 'Pull-up': 'pull', 'Hold like a board': 'plank' };
  const LEGS = ['squat', 'lunge', 'hinge', 'plank'];

  function judge(move, frames) {
    const kind = KIND[move] || 'squat', need = LEGS.includes(kind) ? [5, 11, 13, 15] : kind === 'push' ? [5, 7, 9, 11] : [5, 7, 9];
    const conf = off => mean(frames.map(f => mean(need.map(i => f.k[i + off][2])))), off = conf(0) >= conf(1) ? 0 : 1;
    const good = frames.filter(f => need.every(i => f.k[i + off][2] > .2));
    if (frames.length < 6 || good.length < Math.max(6, frames.length * .45)) {
      const miss = need.map(i => [i, mean(frames.map(f => f.k[i + off][2]))]).sort((a, b) => a[1] - b[1])[0]?.[0], name = { 5: 'shoulders', 7: 'elbows', 9: 'hands', 11: 'hips', 13: 'knees', 15: 'feet' }[miss] || 'body';
      return { ok: false, why: `I can’t see your ${name} well enough. Step back, film from the side, and turn on a light.` };
    }
    const J = f => Object.fromEntries([['sh', 5], ['el', 7], ['wr', 9], ['hip', 11], ['kn', 13], ['an', 15]].map(([n, i]) => [n, f.k[i + off]]));
    const T = good.map(f => f.t), rows = good.map(f => { const j = J(f); return { knee: angle(j.hip, j.kn, j.an), hip: angle(j.sh, j.hip, j.kn), elbow: angle(j.sh, j.el, j.wr), body: angle(j.sh, j.hip, j.an), lean: Math.abs(Math.atan2(j.sh[0] - j.hip[0], j.hip[1] - j.sh[1]) * 180 / Math.PI), thigh: Math.atan2(j.kn[1] - j.hip[1], Math.abs(j.kn[0] - j.hip[0])) * 180 / Math.PI, sag: (() => { const x = j.an[0] - j.sh[0] || 1, y = j.sh[1] + (j.an[1] - j.sh[1]) * (j.hip[0] - j.sh[0]) / x; return (j.hip[1] - y) / Math.hypot(x, j.an[1] - j.sh[1]); })(), flat: Math.abs(j.sh[1] - j.an[1]) < Math.abs(j.sh[0] - j.an[0]) }; });
    const torso = median(good.map(f => Math.hypot(f.k[5 + off][0] - f.k[11 + off][0], f.k[5 + off][1] - f.k[11 + off][1]))) || 1, wide = median(good.map(f => Math.abs(f.k[5][0] - f.k[6][0]))) / torso, side = wide < .5;
    const keep = [], fix = [], r = { ok: true, kind, side, reps: 0, bars: [], keep, fix, at: 0 }, secs = n => Math.round(n), frameOf = i => frames.indexOf(good[i]);

    // Lying flat or standing up tells us quickly when the wrong move was picked.
    const flat = rows.filter(x => x.flat).length / rows.length, legsSeen = mean(good.map(f => f.k[15 + off][2])) > .25, wrong = 'That doesn’t look like the move you picked. Check it and try again.';
    if (legsSeen && ((kind === 'push' && flat < .5) || (['squat', 'lunge', 'press', 'pull'].includes(kind) && flat > .6))) return { ok: false, why: wrong };
    if (kind === 'plank') {
      const on = rows.map(x => x.flat && x.body > 135); let best = 0, s = 0, run = 0, start = 0; on.forEach((o, i) => { if (o) { if (!run) s = i; run = T[i] - T[s] + .01; if (run > best) { best = run; start = s; } } else run = 0; });
      if (best < 1) return { ok: false, why: 'I couldn’t see you holding flat like a board. Film from the side with your whole body in view.' };
      const hold = rows.slice(start).filter((x, i) => on[start + i]), sag = median(hold.map(x => x.sag)); r.secs = secs(best); r.at = frameOf(start + Math.floor(hold.length / 2));
      if (sag > .06) fix.push(['Your hips are dropping', 'Squeeze your belly and your bottom. Lift your hips a little.']); else if (sag < -.09) fix.push(['Your bottom is too high', 'Lower your hips until you’re one straight line.']); else keep.push('Your body stayed in one straight line.');
      const late = median(hold.slice(-Math.ceil(hold.length / 4)).map(x => x.sag)) - median(hold.slice(0, Math.ceil(hold.length / 4)).map(x => x.sag)); if (late > .05 && !fix.length) fix.push(['Your hips dropped near the end', 'That’s when to stop, rest, and go again.']);
      r.title = fix[0]?.[0] || 'That’s a solid hold.'; return r;
    }
    const key = { squat: 'knee', lunge: 'knee', hinge: 'hip' }[kind] || 'elbow', sig = smooth(rows.map(x => x[key])), hi = pct(sig, .92), lo = pct(sig, .04), R = hi - lo;
    if (R < (kind === 'hinge' ? 25 : 30)) return { ok: false, why: `I didn’t see any full ${move.toLowerCase()} moves. Check you picked the right move, and film from the side.` };
    // One rep: starts tall, bends at least 45 percent of the usual range, comes most of the way back.
    const reps = []; let state = 'top', start = 0, low = 0; sig.forEach((s, i) => { if (state === 'top') { if (s > hi - R * .25) start = i; if (s < hi - R * .45) { state = 'low'; low = i; } } else { if (s < sig[low]) low = i; if (s > hi - R * .3) { reps.push({ start, low, end: i }); state = 'top'; start = i; } } });
    if (!reps.length) return { ok: false, why: 'I couldn’t find one full rep from start to finish. Film the whole set.' };
    r.reps = reps.length; const down = median(reps.map(q => T[q.low] - T[q.start])), bottoms = reps.map(q => rows[q.low]);
    const span = q => sig[q.start] - sig[q.low], big = Math.max(...reps.map(span)); let goal; const amount = x => ({ squat: Math.min(1, Math.max(.1, (90 - x.thigh) / 80)), lunge: Math.min(1, Math.max(.1, (175 - x.knee) / 80)), push: Math.min(1, Math.max(.1, (170 - x.elbow) / 80)), chest: Math.min(1, Math.max(.1, (170 - x.elbow) / 80)) })[kind];
    r.bars = reps.map((q, i) => amount(bottoms[i]) ?? span(q) / big); const enough = { squat: x => x.thigh <= 24, lunge: x => x.knee <= 112, push: x => x.elbow <= 108, chest: x => x.elbow <= 108 }[kind];
    if (enough) { const n = bottoms.filter(enough).length, N = reps.length, few = n / N < .6; if (few) { fix.push(['Go a little lower', { squat: `You got low enough on ${n} of ${N}. Sit until the top of your legs is almost flat.`, lunge: `You got low enough on ${n} of ${N}. Drop your back knee closer to the floor.`, push: `You got low enough on ${n} of ${N}. Bring your chest closer to the floor. Too hard? Do them on your knees.`, chest: `You got low enough on ${n} of ${N}. Let your elbows bend more.` }[kind]]); goal = reps[r.bars.indexOf(Math.min(...r.bars))]; } else keep.push(n === N ? (N === 1 ? 'You went low enough.' : `You went low enough on all ${N}.`) : `You went low enough on ${n} of ${N}.`); }
    if (kind === 'squat' && side) { const lean = median(bottoms.map(x => x.lean)); if (lean > 55) { fix.push(['Keep your chest up', 'You lean forward a lot at the bottom. Look straight ahead and push your chest up.']); goal ||= reps[0]; } else keep.push('Your chest stayed up.'); }
    if (kind === 'push') { const sag = median(good.map((_, i) => rows[i].sag)); if (side && sag > .07) fix.push(['Your hips are dropping', 'Squeeze your belly so your body is one straight line.']); else if (side && sag < -.11) fix.push(['Your bottom is too high', 'Lower your hips until you’re one straight line.']); else if (side) keep.push('Your body stayed straight.'); }
    if (kind === 'hinge') { const knee = median(bottoms.map(x => x.knee)); if (knee < 115) fix.push(['Bend your knees less', 'This one is a bow, not a squat. Push your bottom back.']); else keep.push('You pushed your bottom back well.'); r.note = 'I can’t tell if your back is round. Keep it flat, and use light weight until someone checks.'; }
    if (kind === 'press') { const top = median(reps.map(q => sig[q.end])); if (Math.max(hi, top) < 150) fix.push(['Push all the way up', 'Finish with your arms straight over your head.']); else keep.push('You pushed all the way up.'); if (side && median(rows.map(x => x.lean)) > 17) fix.push(['Don’t lean back', 'Squeeze your bottom and belly. Use less weight if you need to.']); }
    if (kind === 'pull') { if (hi < 145) fix.push(['Start from straight arms', 'Let your arms go long at the bottom each time.']); else keep.push('You started from straight arms.'); if (median(bottoms.map(x => x.elbow)) > 85) fix.push(['Pull higher', 'Try to get your chin over the bar.']); }
    if (kind === 'row') { if (median(bottoms.map(x => x.elbow)) > 110) fix.push(['Pull further back', 'Bring your hand all the way to your hip.']); else keep.push('You pulled all the way back.'); }
    if (down < .55) fix.push(['Slow down', 'You drop fast. Count “one, two” on the way down.']); else if (keep.length < 2) keep.push('Good speed. You stayed in control.');
    if (reps.length >= 5) { const a = mean(r.bars.slice(0, 2)), z = mean(r.bars.slice(-2)); if (z < a * .75) fix.push(['You got smaller near the end', 'That’s where to stop the round. Rest, then go again.']); else if (keep.length < 3) keep.push('Your last ones looked like your first ones.'); }
    r.fix = fix.slice(0, 2); r.at = frameOf((goal || reps[Math.floor(reps.length / 2)]).low); if (!side && kind !== 'pull') r.note = 'You look turned toward the camera. Film from the side and I can see more.';
    r.title = r.fix[0]?.[0] || 'That looks good. Keep it.'; r.down = Math.round(down * 10) / 10; return r;
  }

  /* The key moment, with the lines drawn on it. */
  async function picture(res, r) {
    let i = r.at; while (i > 0 && !res.frames[i].img) i--; const f = res.frames[i].img ? res.frames[i] : res.frames.find(q => q.img); if (!f) return null;
    const url = URL.createObjectURL(f.img), im = new Image(); im.src = url; await im.decode(); URL.revokeObjectURL(url); const c = document.createElement('canvas'); c.width = res.w; c.height = res.h; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.fillStyle = '#0C0E0959'; x.fillRect(0, 0, c.width, c.height); x.lineCap = 'round'; const u = Math.max(4, Math.max(c.width, c.height) / 90);
    for (const [col, z] of [['#0C0E09', 2.1], ['#B9F20D', 1.2]]) { x.strokeStyle = col; x.lineWidth = u * z; for (const [a, b] of BONES) { const p = f.k[a], q = f.k[b]; if (p[2] > .25 && q[2] > .25) { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); } } }
    for (const p of f.k.slice(5)) if (p[2] > .25) { x.beginPath(); x.arc(p[0], p[1], u, 0, 7); x.fillStyle = '#F5F7EC'; x.fill(); }
    return new Promise(ok => c.toBlob(b => ok(b && URL.createObjectURL(b)), 'image/jpeg', .88));
  }
  root.Track = { load, track, judge, picture, MOVES: Object.keys(KIND) };
  if (typeof module !== 'undefined') module.exports = root.Track;
})(typeof self !== 'undefined' ? self : globalThis);
