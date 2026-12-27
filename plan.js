/* Overbuilt training engine. Pure functions, no page code. Runs in the browser and in Node. */
(function (root) {
  // Each build: how the word is set, how the beetle looks, and how the sets are written.
  const GOALS = {
    cut:      { name: 'Lean',          line: 'Strong and fit, always moving.',     wdth: 62,  wght: 800, body: 84,  arm: 30, wear: '',       main: [3, 8, 12, 60],  acc: [2, 12, 15, 45], finish: 8,  why: 'Short breaks and a fast finish.' },
    buff:     { name: 'Big',           line: 'More muscle you can see.',           wdth: 150, wght: 900, body: 114, arm: 52, wear: 'tank',   main: [4, 6, 10, 120], acc: [3, 10, 15, 75], finish: 0,  why: 'Lots of rounds, with extra arm moves.' },
    sleeper:  { name: 'Secretly strong', line: 'Looks normal. Lifts like a truck.', wdth: 100, wght: 560, body: 94,  arm: 38, wear: 'hoodie', main: [4, 4, 6, 150],  acc: [3, 6, 8, 90],   finish: 0,  why: 'A few hard ones, a strong grip and long breaks.' },
    stronger: { name: 'Strong',        line: 'Pick up heavy things.',              wdth: 124, wght: 900, body: 104, arm: 47, wear: 'belt',   main: [5, 3, 5, 180],  acc: [3, 6, 8, 120],  finish: 0,  why: 'Very hard moves, very long breaks.' },
    engine:   { name: 'Never tired',   line: 'Keep going when others stop.',       wdth: 84,  wght: 750, body: 88,  arm: 33, wear: 'bib',    main: [3, 10, 12, 45], acc: [2, 12, 15, 30], finish: 12, why: 'Tiny breaks and lots of moving.' },
  };
  const EQUIP = { bar: 'A pull-up bar', db: 'Dumbbells', gym: 'A gym' };
  const AVOID = { k: 'Knees', s: 'Shoulders', w: 'Wrists', b: 'Back' };
  // Parts a person can ask to work more. pats: which kinds of moves. ids: only these moves, when the kind is too broad.
  const ARM = ['closepush', 'bagcurl', 'dbcurl', 'skull', 'pressdown'], SHO = ['pike', 'dbpress', 'ohp', 'lateral'];
  const FOCUS = {
    arms: { name: 'Arms', on: 'arms', pats: ['arms'], ids: ARM, up: 1 }, abs: { name: 'Abs', on: 'abs', pats: ['core'] }, legs: { name: 'Legs', on: 'legs', pats: ['calf', 'squat', 'hinge'], low: 1 },
    bottom: { name: 'Bottom', on: 'bottom', pats: ['hinge'], low: 1 }, chest: { name: 'Chest', on: 'chest', pats: ['push'], not: SHO, up: 1 }, back: { name: 'Back', on: 'back', pats: ['pull'], up: 1 }, shoulders: { name: 'Shoulders', on: 'shoulders', pats: ['arms', 'push'], ids: SHO, up: 1 },
  };
  const works = (k, id) => { const f = FOCUS[k], x = BY[id]; return f.pats.includes(x.pat) && (!f.ids || f.ids.includes(id)) && !f.not?.includes(id); };
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // id | name | pattern | equipment | easiest level | hardest level | joints it loads | unit (r reps, e reps each side, t seconds, u seconds each side) | cue
  const X = `
wallpush|Push off the wall|push|none|1|1||r|Hands on the wall. Lean in, push out.
incpush|Push-up on the counter|push|none|1|2|w|r|Hands on a counter that can’t move. Chest goes to the edge.
kneepush|Push-up on your knees|push|none|2|2|w|r|Knees on the floor. Stay flat like a board.
pushup|Push-up|push|none|3|3|ws|r|Stay flat like a board. Chest goes near the floor.
slowpush|Super slow push-up|push|none|3|4|ws|r|Count to three going down. Then push up.
feetpush|Push-up with feet up high|push|none|4|5|ws|r|Feet on a strong step. Tummy tight.
archer|One-side push-up|push|none|5|5|ws|e|Lean onto one hand. The other arm stays long.
pike|Upside-down V push-up|push|none|3|5|ws|r|Bottom up high. Head goes toward the floor in front of your hands.
floorpress|Lie down, push dumbbells up|push|db|1|5||r|Elbows touch the floor softly. Push up.
dbpress|Push dumbbells over your head|push|db|2|5|s|r|Squeeze your bottom so your back stays straight.
chestmach|Chest push machine|push|gym|1|5||r|Keep your back on the pad.
bench|Bench press|push|gym|3|5|s|r|Bar to your chest, then up. Ask someone to watch you.
ohp|Push the bar over your head|push|gym|3|5|sb|r|Tummy tight. Push straight up.
bagrow|Backpack pull|pull|none|1|5|b|r|Fill a backpack with books. Pull it to your hip.
yraise|Lie down, lift your arms|pull|none|1|3||r|Tummy on the floor, thumbs up. Lift your arms.
wpull|Lie down, squeeze elbows back|pull|none|1|5||r|Tummy on the floor. Pull your elbows to your sides and squeeze.
hang|Hang from the bar|pull|bar|1|2|s|t|Hold tight. Pull your shoulders down a little.
negpull|Slow drop from the bar|pull|bar|2|3|s|r|Step up to the top. Count to five on the way down.
chin|Chin-up|pull|bar|3|5|s|r|Palms face you. Chin goes over the bar.
pullup|Pull-up|pull|bar|4|5|s|r|Palms face away. No swinging.
dbrow|Pull one dumbbell|pull|db|1|5||e|One hand on a chair. Pull the dumbbell to your hip.
dbbent|Bend over, pull dumbbells|pull|db|2|5|b|r|Bend forward and stay there. Pull to your hips.
pulldown|Pull-down machine|pull|gym|1|5||r|Pull the bar to the top of your chest.
cablerow|Sit and pull machine|pull|gym|1|5||r|Sit tall. Pull to your tummy.
bbrow|Bend over, pull the bar|pull|gym|3|5|b|r|Back flat. If you start to swing, use less weight.
chairsquat|Sit down, stand up|squat|none|1|5||r|Touch the seat softly, then stand up tall.
stepup|Step up on a stair|squat|none|1|2|k|e|Use the bottom stair. Push with the top foot.
squat|Squat|squat|none|1|2|k|r|Sit back like there’s a chair. Feet stay flat.
split|Lunge in place|squat|none|2|4|k|e|One foot in front. Drop straight down.
bulg|Lunge with back foot on a chair|squat|none|4|5|k|e|Back foot on a chair by a wall. Drop straight down.
pistol|Sit down, stand up on one leg|squat|none|5|5|k|e|One foot off the floor. Sit slowly.
gobbox|Sit and stand with a dumbbell|squat|db|1|5||r|Hug the dumbbell. Touch the seat and stand.
goblet|Squat holding a dumbbell|squat|db|2|5|k|r|Hug the dumbbell. Sit down low.
dbsplit|Lunge holding dumbbells|squat|db|3|5|k|e|Arms hang down. Drop straight down.
legpress|Leg push machine|squat|gym|1|5|k|r|Stop before your bottom lifts off the seat.
backsquat|Squat with the bar|squat|gym|3|5|kb|r|Set the safety bars first. Tummy tight.
bridge|Lie down, lift your hips|hinge|none|1|2||r|Push your heels down. Squeeze at the top.
sbridge|Lift your hips on one leg|hinge|none|2|5||e|Keep your hips level.
bagrdl|Bow with a backpack|hinge|none|1|4|b|r|Hug the bag. Push your bottom back, keep your back flat.
slide|Slide your heels out|hinge|none|4|5||r|Wear socks on a smooth floor. Hips stay up.
dbthrust|Lift your hips with a dumbbell|hinge|db|1|5||r|Shoulders on the couch, dumbbell on your hips.
dbrdl|Bow with dumbbells|hinge|db|2|5|b|r|Push your bottom back. Dumbbells slide down your legs.
legcurl|Leg curl machine|hinge|gym|1|5||r|Go back slowly every time.
deadlift|Pick the bar up off the floor|hinge|gym|3|5|b|r|Back flat. Push the floor away with your feet.
deadbug|Upside-down bug|core|none|1|3||e|Lower the opposite arm and leg. Back stays on the floor.
plank|Hold like a board|core|none|1|3||t|Elbows down. Hold flat and still.
sideplank|Hold on one side|core|none|2|4|s|u|Elbow under your shoulder. Lift your hips.
hollow|Banana hold|core|none|3|5||t|Back on the floor, arms and legs up. Bend your knees if it’s hard.
kneeraise|Hang and lift your knees|core|bar|3|5|s|r|Pull your knees up. No swinging.
pallof|Push out and hold steady|core|gym|1|5||e|Push straight out. Don’t let it turn you.
bagcarry|Hug a backpack and walk|carry|none|1|5|b|t|Heavy bag, small steps, stand tall.
towelwring|Twist a towel hard|carry|none|1|5||t|Twist as hard as you can and hold.
towelhang|Hang from a towel|carry|bar|3|5|s|t|Two towels over the bar, one in each hand.
suitcase|Walk with one dumbbell|carry|db|1|5||u|Hold it on one side. Don’t lean.
farmer|Walk with heavy weights|carry|gym|1|5||t|Heavy in both hands. Stand tall.
closepush|Push-up, hands close|arms|none|3|5|ws|r|Hands under your chest. Elbows touch your sides.
bagcurl|Backpack curl|arms|none|1|5||r|Hold the top handle. Lift with your arms only.
calf|Tiptoes on one foot|calf|none|1|5||e|Up high, then all the way down.
dbcurl|Dumbbell curl|arms|db|1|5||r|Elbows stay by your sides.
lateral|Lift dumbbells to the side|arms|db|1|5|s|r|Lift to your shoulders and stop.
skull|Lie down, bend your elbows|arms|db|2|5||r|Lie down. Only your hands and forearms move.
pressdown|Push the handle down|arms|gym|1|5||r|Elbows stay still. Push all the way down.
march|March on the spot|engine|none|1|2||t|Knees up high. Swing your arms.
box|Punch the air|engine|none|1|5||t|Light feet. Breathe out on each punch.
climber|Run in push-up position|engine|none|2|4|ws|t|Hands down. Run your knees in.
skater|Skate side to side|engine|none|3|5|k|t|Step or hop to the side. Land softly.
thrust|Hands down, feet back, stand up|engine|none|3|4|w|t|You can step instead of jumping.
burpee|Down, back, up, jump|engine|none|5|5|kws|t|Slow is fine. Keep going.
`.trim().split('\n').map(l => { const [id, name, pat, eq, lo, hi, joints, unit, cue] = l.split('|'); return { id, name, pat, eq, lo: +lo, hi: +hi, joints, unit, cue }; });
  const BY = Object.fromEntries(X.map(x => [x.id, x]));

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const tier = (n, cuts) => cuts.reduce((t, c) => t + (n >= c ? 1 : 0), 1);
  // Overbuilt's own 1 to 5 starting scale. It places people on an exercise ladder. It is not a medical norm.
  function score(t) {
    return {
      push: t.pushKnee ? (t.push >= 12 ? 2 : 1) : tier(t.push, [1, 10, 20, 35]),
      legs: tier(t.legs, [20, 30, 40, 50]),
      core: tier(t.core, [20, 45, 90, 150]),
      engine: tier(t.engine, [6, 12, 18, 24]),
      reach: clamp(t.reach || 1, 1, 5),
    };
  }
  const guess = exp => { const n = { new: 1, some: 3, years: 4 }[exp] || 1; return { push: n, legs: n, core: n, engine: n, reach: 3 }; };
  function levels(p, sc, adj) {
    const a = adj || 0, f = n => clamp(Math.round(n + a), 1, 5);
    const pull = sc.pull || Math.min(sc.push, { new: 2, some: 4, years: 5 }[p.exp] || 2); // no fair pulling test without a bar
    return { push: f(sc.push), pull: f(pull), squat: f(sc.legs), hinge: f(sc.legs), calf: f(sc.legs), core: f(sc.core), engine: f(sc.engine), arms: f(sc.push), carry: f(sc.core) };
  }

  const FULL = [['Full body A', ['squat', 'push', 'pull', 'core', 'hinge', '+']], ['Full body B', ['hinge', 'pull', 'push', 'core', 'squat', '+']], ['Full body C', ['push', 'squat', 'pull', 'hinge', 'core', '+']]];
  const UP = ['Upper body', ['push', 'pull', 'push', 'pull', '+', 'core']], LOW = ['Lower body', ['squat', 'hinge', 'squat', 'core', 'hinge', '+']], ENG = ['Engine day', ['squat', 'push', 'pull', 'core']];
  const SPLIT = { 2: FULL.slice(0, 2), 3: FULL, 4: [UP, LOW, UP, LOW], 5: [UP, LOW, ENG, UP, LOW] };

  function options(pat, p) {
    const own = new Set(['none', ...(p.equip || [])]); if (own.has('gym')) { own.add('db'); own.add('bar'); }
    return X.filter(x => x.pat === pat && own.has(x.eq) && ![...(p.avoid || [])].some(j => x.joints.includes(j)));
  }
  function pick(pat, p, lv, today, week) {
    const load = p.goal === 'cut' || p.goal === 'engine' ? 2 : 4, w = { none: 0, bar: 2, db: load, gym: load + 1 };
    return options(pat, p).filter(x => !today.has(x.id)).map((x, i) => {
      const off = lv < x.lo ? x.lo - lv : lv > x.hi ? lv - x.hi : 0;
      return { x, s: off * (lv < x.lo ? -9 : -6) - (x.hi - x.lo) * .5 + w[x.eq] - (week.get(x.id) || 0) * 3 + (x.lo === lv ? 1 : 0) - i * .01 };
    }).sort((a, b) => b.s - a.s)[0]?.x;
  }
  function dose(x, g, p, main) {
    let [sets, lo, hi, rest] = main ? GOALS[g].main : GOALS[g].acc;
    const careful = p.exp === 'new' || p.age === 'u18' || p.age === '60';
    if (careful && lo < 6) { lo = 6; hi = 8; rest = Math.min(rest, 120); }
    else if (x.eq === 'none' && lo < 5) { lo = 5; hi = 8; }
    if (p.exp === 'new') sets = Math.min(sets, 3);
    if (x.unit === 't' || x.unit === 'u') { lo = 20; hi = 40; rest = Math.min(rest, 60); }
    return { sets, lo, hi, rest };
  }
  const setSecs = i => { const u = BY[i.ex].unit, m = (i.lo + i.hi) / 2; return (u === 't' ? m : u === 'u' ? m * 2 : u === 'e' ? m * 7 : m * 4) + 10; };
  const WARM = 4;
  const minutes = s => Math.round(WARM + s.items.reduce((t, i) => t + i.sets * (setSecs(i) + i.rest), 0) / 60 + s.finish);

  const build = (p, lv, swaps) => aim(safe(draft(p, lv, swaps), p), p, lv, swaps || {});
  function draft(p, lv, swaps) {
    swaps = swaps || {};
    const days = [...p.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)), week = new Map(), g = GOALS[p.goal];
    const extra = { buff: 'arms', sleeper: 'carry', stronger: 'carry' }[p.goal] || 'arms';
    return SPLIT[clamp(days.length, 2, 5)].map(([name, pats], n) => {
      const today = new Set(), items = [];
      let list = pats.map(s => s === '+' ? extra : s);
      if (p.goal === 'sleeper') list = [...list.slice(0, 3), 'carry', ...list.slice(3).filter(s => s !== 'carry')];
      if (p.goal === 'buff' && name !== 'Engine day') list = [...list.slice(0, 4), 'arms', ...list.slice(4)];
      list.forEach((pat, k) => {
        const slot = n + '-' + k, sw = BY[swaps[slot]];
        const ok = sw && sw.pat === pat && !today.has(sw.id) && options(pat, p).includes(sw);
        const x = ok ? sw : pick(pat, p, lv[pat], today, week);
        if (!x || x.lo > lv[pat]) return; // skip a slot rather than hand out something too hard
        today.add(x.id); week.set(x.id, (week.get(x.id) || 0) + 1);
        const main = k < 3 && !['core', 'arms', 'carry'].includes(pat);
        items.push({ slot, ex: x.id, pat, main, ...dose(x, p.goal, p, main) });
      });
      const s = { n, day: days[n], name, items, finish: 0, moves: [] };
      s.finish = name === 'Engine day' ? Math.max(8, g.finish) : g.finish;
      if (p.mins <= 20) s.finish = Math.min(s.finish, 6);
      if (p.exp === 'new') s.finish = Math.min(s.finish, 8);
      if (s.finish) s.moves = options('engine', p).map(x => ({ x, d: lv.engine < x.lo ? x.lo - lv.engine : lv.engine > x.hi ? lv.engine - x.hi : 0 })).sort((a, b) => a.d - b.d).slice(0, 3).map(o => o.x.id);
      // Fit the time given: trim sets first, then the last exercise. Never fewer than three exercises.
      let guard = 60;
      while (minutes(s) > p.mins && guard--) {
        const fat = [...s.items].reverse().find(i => i.sets > (i.main ? 3 : 2));
        const heavy = p.goal === 'stronger' || p.goal === 'sleeper';
        if (fat && !(heavy && fat.main && s.items.length > 4)) fat.sets--;
        else if (s.items.length > 3) s.items.pop();
        else { const r = s.items.find(i => i.sets > 2) || null; if (r) r.sets--; else if (s.finish > 4) s.finish--; else { const q = s.items.reduce((a, b) => a.rest > b.rest ? a : b); if (q.rest > 30) q.rest -= 15; else break; } }
      }
      s.name = TITLE[s.name] || s.name; return s;
    });
  }
  /* Limits, so no plan asks for too much. These are Overbuilt's own careful numbers, not a medical rule.
     Rounds per week for each body area, and rounds in one workout. */
  function limit(p) { const careful = p.age === 'u18' || p.age === '60'; const w = { new: 9, some: 12, years: 16 }[p.exp] || 9, d = { new: 14, some: 19, years: 23 }[p.exp] || 14; return { week: careful ? Math.min(w, 10) : w, day: careful ? Math.min(d, 15) : d }; }
  function safe(plan, p) {
    const L = limit(p), total = s => s.items.reduce((a, i) => a + i.sets, 0), area = a => plan.reduce((t, s) => t + s.items.reduce((x, i) => x + (i.pat === a ? i.sets : 0), 0), 0);
    const trim = (items, from) => { const i = [...items].sort((a, b) => !!a.focus - !!b.focus || b.sets - a.sets || (a.main ? 1 : -1))[0]; if (!i) return false; if (i.sets > 2) { i.sets--; return true; } const s = from || plan.find(q => q.items.includes(i)); if (s.items.length > 3) { s.items.splice(s.items.lastIndexOf([...items].reverse().find(q => !q.focus) || items[items.length - 1]), 1); return true; } if (i.sets > 1) { i.sets--; return true; } return false; };
    for (const a of ['push', 'pull', 'squat', 'hinge', 'core', 'arms', 'carry', 'calf']) for (let g = 40; area(a) > L.week && g--;) if (!trim(plan.flatMap(s => s.items.filter(i => i.pat === a)))) break;
    for (const s of plan) for (let g = 40; total(s) > L.day && g--;) if (!trim(s.items, s)) break;
    return plan;
  }
  /* Extra work for the parts they picked. It is paid for with shorter rests first, then rounds from other moves, so
     workouts don't get longer and no limit above is broken. Every other area keeps at least two thirds of its rounds. */
  function aim(plan, p, lv, swaps) {
    const F = (p.focus || []).filter(k => Object.hasOwn(FOCUS, k)).slice(0, 3); if (!F.length) return plan;
    const L = limit(p), most = { new: 3, some: 4, years: 5 }[p.exp] || 3, brief = p.goal === 'stronger' || p.goal === 'sleeper' ? 90 : 60, mine = i => F.some(k => works(k, i.ex)), total = s => s.items.reduce((a, i) => a + i.sets, 0), area = a => plan.reduce((t, s) => t + s.items.reduce((x, i) => x + (i.pat === a ? i.sets : 0), 0), 0), rounds = k => partRounds(plan)[k];
    const first = Object.fromEntries(['push', 'pull', 'squat', 'hinge', 'core', 'carry'].map(a => [a, Math.ceil(area(a) * .67)])), want = Object.fromEntries(F.map(k => [k, Math.max(rounds(k) + 3, Math.ceil(rounds(k) * 1.5))]));
    const fit = (s, k) => { const names = new Set(s.items.map(i => i.ex)), used = new Map(); plan.forEach(q => q.items.forEach(i => used.set(i.ex, (used.get(i.ex) || 0) + 1)));
      const fits = x => x && works(k, x.id) && !names.has(x.id) && x.lo <= lv[x.pat] && options(x.pat, p).includes(x), taken = new Set(s.items.map(i => i.slot)), slot = [s.n + '-90', s.n + '-91'].find(q => !taken.has(q)); if (!slot) return null;
      const sw = BY[swaps[slot]], x = fits(sw) ? sw : FOCUS[k].pats.flatMap(a => options(a, p)).filter(fits).map(x => ({ x, s: -(used.get(x.id) || 0) * 3 + (x.eq === 'none' ? 0 : 2) - Math.max(0, lv[x.pat] - x.hi) - (area(x.pat) + 2 > L.week ? 50 : 0) })).sort((a, b) => b.s - a.s)[0]?.x;
      return x && { slot, ex: x.id, pat: x.pat, main: false, focus: k, ...dose(x, p.goal, p, false), sets: 2 }; };
    const pay = (s, late) => { const slow = !late && [...s.items].sort((a, b) => b.rest - a.rest)[0]; if (slow && slow.rest > brief) { slow.rest = Math.max(brief, slow.rest - 15); return true; }
      const give = s.items.filter(i => !mine(i) && area(i.pat) > (first[i.pat] || 0) && (i.sets > 2 || !i.main)).sort((a, b) => b.sets - a.sets || a.main - b.main), g = give.find(i => i.sets > 2); if (g) { g.sets--; return true; }
      const out = give.reverse().find(i => area(i.pat) - i.sets >= (first[i.pat] || 0)); if (out && s.items.length > 3) { s.items.splice(s.items.indexOf(out), 1); return true; } if (give.length) { const q = give.find(i => i.sets > 1); if (q) { q.sets--; return true; } } if (s.finish > 5) { s.finish--; return true; } return false; };
    const add = (s, k) => { const was = JSON.stringify([s.items, s.finish]), time = Math.max(p.mins, minutes(s)), have = s.items.filter(i => works(k, i.ex) && area(i.pat) < L.week).sort((a, b) => a.sets - b.sets)[0], extra = have && have.sets < 3 ? null : fit(s, k);
      if (extra) s.items.splice(Math.min(3, s.items.length), 0, extra); else if (have && have.sets < most) have.sets++; else return false;
      let ok = !s.items.some(i => area(i.pat) > L.week); for (let g = 60; ok && (minutes(s) > time || total(s) > L.day);) ok = g-- > 0 && pay(s, minutes(s) <= time); if (!ok) [s.items, s.finish] = JSON.parse(was); return ok; };
    for (let g = 0; g < 8; g++) for (const k of F) if (rounds(k) < want[k]) { const f = FOCUS[k], here = s => s.items.reduce((a, i) => a + (works(k, i.ex) ? i.sets : 0), 0), days = plan.filter(s => !(s.name === TITLE['Upper body'] && f.low) && !(s.name === TITLE['Lower body'] && f.up)).sort((a, b) => here(a) - here(b)); days.some(s => add(s, k)); }
    return plan;
  }
  // A gentler version for sore days, back-to-back days and coming back after a break.
  function gentle(s) { const r = { ...s, finish: s.finish ? Math.max(3, Math.round(s.finish / 2)) : 0, items: s.items.slice(0, 5).map(i => ({ ...i, sets: Math.max(1, i.sets - 1), rest: Math.max(i.rest, 60) })) }; r.mins = minutes(r); return r; }
  // Four-week block: settle in, add reps, add a set, ease off and retest.
  const WEEKS = [
    { name: 'Easy start', note: 'Stop each round when you could still do two more.' },
    { name: 'One more', note: 'Same moves. Do one more each time.' },
    { name: 'The big week', note: 'One extra round on your first move.' },
    { name: 'Easy week', note: 'Fewer rounds. Then see how much stronger you got.' },
  ];
  function inWeek(s, wk) {
    const items = s.items.map((i, k) => { const u = BY[i.ex].unit, hold = u === 't' || u === 'u', add = wk === 1 || wk === 2 ? (hold ? 5 : 1) : 0;
      return { ...i, lo: i.lo + add, hi: i.hi + add, sets: wk === 2 && k === 0 ? i.sets + 1 : wk === 3 ? Math.max(1, i.sets - 1) : i.sets }; });
    const r = { ...s, items }; r.mins = minutes(r); return r;
  }
  const target = i => { const u = BY[i.ex].unit; return `${i.lo} to ${i.hi}` + (u === 't' || u === 'u' ? ' seconds' : ' times') + (u === 'e' || u === 'u' ? ' on each side' : ''); };
  // Rounds a week that work each part.
  const partRounds = plan => Object.fromEntries(Object.keys(FOCUS).map(k => [k, plan.reduce((t, s) => t + s.items.reduce((a, i) => a + (works(k, i.ex) ? i.sets : 0), 0), 0)]));
  const TITLE = { 'Full body A': 'Whole body 1', 'Full body B': 'Whole body 2', 'Full body C': 'Whole body 3', 'Upper body': 'Arms and back', 'Lower body': 'Legs', 'Engine day': 'Heart and lungs' };
  const alternatives = (item, p, s) => options(item.pat, p).filter(x => x.id !== item.ex && !s.items.some(i => i.ex === x.id));

  // Calendar file with a weekly repeating event and an alert before each workout.
  const pad = n => String(n).padStart(2, '0');
  const stamp = d => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  function nextOn(day, time, now) { const [h, m] = time.split(':').map(Number), d = new Date(now); d.setHours(h, m, 0, 0); d.setDate(d.getDate() + ((day - d.getDay() + 7) % 7)); if (d <= now) d.setDate(d.getDate() + 7); return d; }
  const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  function ics(sessions, time, lead, now) {
    const utc = now.toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Overbuilt//Plan//EN', 'CALSCALE:GREGORIAN'];
    for (const s of sessions) {
      const a = nextOn(s.day, time, now), b = new Date(+a + (s.mins || minutes(s)) * 6e4);
      L.push('BEGIN:VEVENT', `UID:overbuilt-day${s.day}@overbuilt.app`, 'DTSTAMP:' + utc, 'DTSTART:' + stamp(a), 'DTEND:' + stamp(b), 'RRULE:FREQ=WEEKLY;BYDAY=' + BYDAY[s.day], `SUMMARY:Overbuilt: ${s.name}`,
        'DESCRIPTION:' + s.items.map(i => BY[i.ex].name.replace(/,/g, '\\,')).join('\\, '), 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:Workout time in ${lead} minutes. Torque is waiting.`, `TRIGGER:-PT${lead}M`, 'END:VALARM', 'END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return L.flatMap(l => { const o = []; while (new TextEncoder().encode(l).length > 74) { let k = 70; while (new TextEncoder().encode(l.slice(0, k)).length > 73) k--; o.push(l.slice(0, k)); l = ' ' + l.slice(k); } o.push(l); return o; }).join('\r\n') + '\r\n';
  }
  function gcal(s, time, now) { const a = nextOn(s.day, time, now), b = new Date(+a + (s.mins || minutes(s)) * 6e4);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Overbuilt: ' + s.name) + '&dates=' + stamp(a) + '/' + stamp(b) + '&recur=' + encodeURIComponent('RRULE:FREQ=WEEKLY;BYDAY=' + BYDAY[s.day]) + '&details=' + encodeURIComponent(s.items.map(i => BY[i.ex].name).join(', ')); }

  const api = { FOCUS, works, partRounds, GOALS, EQUIP, AVOID, DAYS, BY, X, WEEKS, limit, gentle, score, guess, levels, build, inWeek, minutes, target, alternatives, options, ics, gcal, nextOn };
  if (typeof module !== 'undefined') module.exports = api; else root.OB = api;
})(typeof self !== 'undefined' ? self : this);
