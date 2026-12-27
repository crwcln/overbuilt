/* Torque, the Overbuilt beetle. Original character, drawn from joints so he can really do the exercises.
   Torque.front({...}) is the talking and reacting view. Torque.side(pose, {...}) is the training view.
   Torque.MOVES holds the keyframes for each exercise. Torque.play(svg, {...}) animates one of them. */
(function (root) {
  // Two tones only: ink (--tb) and the ground showing through (--tg). White eyes. Red is kept for prizes.
  const C = { s: 'var(--tb)', c: 'var(--tg)', w: '#F5F7EC', k: '#0C0E09', r: '#FF4A1C', g: '#FFC629' }, GAP = 5.5;
  const cut = `stroke="var(--tg)" stroke-width="${GAP}" stroke-linejoin="round" paint-order="stroke"`, n = v => Math.round(v * 10) / 10, P = (x, y) => n(x) + ' ' + n(y), rad = Math.PI / 180;
  const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, ln = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const el = (x, y, a, b, f, e = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${f}" ${e}/>`;
  // One limb segment that gets thinner: the outline around two circles, with a cut line around it.
  function seg(a, r, b, q, f = C.s, x = cut.replace(GAP, GAP * 2)) {
    const dx = b[0] - a[0], dy = b[1] - a[1], D = Math.hypot(dx, dy); if (D < Math.abs(r - q) + .1) return el(...(r > q ? a : b), Math.max(r, q), Math.max(r, q), f, x);
    const t = Math.atan2(dy, dx), k = Math.acos((r - q) / D), at = (c, R, s) => P(c[0] + R * Math.cos(t + s), c[1] + R * Math.sin(t + s));
    return p(`M${at(a, r, k)}A${n(r)} ${n(r)} 0 ${k < Math.PI / 2 ? 1 : 0} 1 ${at(a, r, -k)}L${at(b, q, -k)}A${n(q)} ${n(q)} 0 ${k > Math.PI / 2 ? 1 : 0} 1 ${at(b, q, k)}Z`, f, x);
  }
  // Two-bone reach. side picks which way the joint bends. The target is pulled in if it is too far away.
  function bend(a, b, L, M, side) {
    let dx = b[0] - a[0], dy = b[1] - a[1], D = Math.hypot(dx, dy) || .01; const max = (L + M) * .995, min = Math.abs(L - M) + 2, k = D > max ? max / D : D < min ? min / D : 1; dx *= k; dy *= k; D *= k;
    const e = [a[0] + dx, a[1] + dy], q = Math.acos(Math.max(-1, Math.min(1, (L * L + D * D - M * M) / (2 * L * D)))) * side, t = Math.atan2(dy, dx) + q;
    return [[a[0] + L * Math.cos(t), a[1] + L * Math.sin(t)], e];
  }
  let uid = 0;
  const GO = cut.replace(GAP, GAP * 2), ink = d => p(d, C.s, GO), hole = d => p(d, C.c), line = (d, w = 5) => ln(d, C.c, w);
  const boot = (x, y, s) => `<g transform="translate(${P(x, y)}) scale(${s} 1)">${ink('M-17 -14Q-16 -22 -6 -22H8Q17 -20 20 -12Q38 -8 39 8V17H-19Z')}${line('M-19 8H39', 4)}</g>`;
  const fist = (x, y, z, r = 0) => `<g transform="translate(${P(x, y)}) rotate(${n(r)})"><rect x="${n(-z * .54)}" y="${n(-z * .46)}" width="${n(z * 1.08)}" height="${n(z * .92)}" rx="${n(z * .28)}" fill="${C.s}" ${GO}/>${line(`M${n(-z * .18)} ${n(-z * .02)}V${n(z * .28)}M${n(z * .14)} ${n(-z * .02)}V${n(z * .28)}`, n(z * .085))}</g>`;
  /* Front view, box -40 0 480 470. The first Torque, redrawn: same head, plates and stance. */
  function front(o = {}) {
    const { W = 92, A = 42, wear = '', gear = [], mood = 'calm', bar = 0, lift = 0, wing = 0, hop = 0, sq = 0, lean = 0, lid = 0, look = [0, 0], ant = 0 } = o;
    let { hands = [[166 - W, 366], [234 + W, 366]], bends = [1, -1] } = o; if (bar) { const x = W + 34 + lift * 8, y = 236 - lift * 180; hands = [[200 - x, y], [200 + x, y]]; bends = [-1, 1]; }
    const id = 't' + ++uid, X = (s, v) => 200 + s * v, has = g => gear.includes(g), hood = wear === 'hoodie', M = f => f(1) + f(-1);
    const R = W * 1.2 + 12, shell = M(s => `<g transform="rotate(${n(-s * wing * 46)} ${X(s, 12)} 220)">${ink(`M200 206C${n(X(s, R * .86))} 200 ${n(X(s, R * 1.05))} 262 ${n(X(s, R))} 322L${n(X(s, R * 1.04))} 342L${n(X(s, R * .9))} 348C${n(X(s, R * .74))} 378 ${X(s, 40)} 392 200 394Z`)}${wing < .05 ? '' : line(`M${n(X(s, R * .72))} 238C${n(X(s, R * .9))} 262 ${n(X(s, R * .9))} 296 ${n(X(s, R * .84))} 322`, 4.5)}</g>`);
    const legs = M(s => seg([X(s, W * .4), 380], 20 + A * .14, [X(s, W * .5 - 4), 430], 15) + boot(X(s, W * .5), 441, s));
    const torso = `M${n(200 - W)} 264C${n(200 - W)} 226 ${n(200 - W * .5)} 216 200 216S${n(200 + W)} 226 ${n(200 + W)} 264C${n(200 + W)} 322 ${n(200 + W * .8)} 378 ${n(200 + W * .46)} 400Q200 416 ${n(200 - W * .46)} 400C${n(200 - W * .8)} 378 ${n(200 - W)} 322 ${n(200 - W)} 264Z`;
    const pec = M(s => hole(`M${X(s, 4)} 246H${n(X(s, W * .58))}Q${n(X(s, W * .74))} 248 ${n(X(s, W * .72))} 266L${n(X(s, W * .56))} 292Q${n(X(s, W * .3))} 304 ${X(s, 4)} 296Z`) + (wear === 'tank' ? '' : [0, 1, 2].map(i => { const a = W * (.5 - i * .055), b = W * (.45 - i * .055), y = 306 + i * 28; return hole(`M${X(s, 4)} ${y + 2}L${n(X(s, a))} ${y - 3}Q${n(X(s, a + 7))} ${y + 6} ${n(X(s, b + 3))} ${y + 17}Q${n(X(s, b * .5))} ${y + 23} ${X(s, 4)} ${y + 21}Z`); }).join('')));
    const cloth = hood ? line(`M${n(200 - W * .52)} 396L${n(200 - W * .36)} 352H${n(200 + W * .36)}L${n(200 + W * .52)} 396M180 262V306M220 262V296`)
      : wear === 'tank' ? M(s => hole(`M${X(s, 4)} 246H${n(X(s, W * .34))}Q${n(X(s, W * .3))} 284 ${X(s, 4)} 292Z`)) + line(`M${n(200 - W * .62)} 228Q${n(200 - W * .5)} 290 ${n(200 - W * .97)} 300M${n(200 + W * .62)} 228Q${n(200 + W * .5)} 290 ${n(200 + W * .97)} 300`) : pec;
    const belt = wear === 'belt' ? p(`M${n(200 - W * .95)} 330Q200 350 ${n(200 + W * .95)} 330L${n(200 + W * .82)} 370Q200 392 ${n(200 - W * .82)} 370Z`, C.r, GO) + `<rect x="177" y="339" width="46" height="42" rx="5" fill="${C.r}" ${GO}/><rect x="188" y="350" width="24" height="20" rx="2" fill="${C.w}"/>` : '';
    const towel = wear === 'bib' ? p('M150 226Q128 238 130 262L136 330L170 326L172 262Q176 244 190 236Z', C.w, GO) + p('M250 226Q272 238 270 262L266 312L232 308L230 262Q226 244 212 236Z', C.w, GO) + ln('M137 312L169 308M235 291L267 295', C.r, 5) : '';
    const horn = ink('M177 132C178 110 187 100 186 86C164 78 148 50 157 8C164 36 180 54 200 60C214 56 226 46 233 34L230 25L239 26L245 14C252 50 238 78 214 86C213 100 222 110 223 132Z').replace(C.s, has('gold') ? C.g : C.s) + line('M188 95Q200 90 212 95M184 106Q200 100 216 106', 4.5);
    const skull = 'M132 180C132 138 160 116 200 116S268 138 268 180C268 210 262 224 244 234L222 246H178L156 234C138 224 132 210 132 180Z', eY = 178, sh = Math.max(0, Math.min(1, lid)), shut = sh > .85, sq2 = { push: .74, oh: 1.12, cheer: .84, sad: .8 }[mood] ?? 1;
    const eye = s => shut ? ln(`M${X(s, 14)} ${eY + 6}Q${X(s, 32)} ${eY + 14} ${X(s, 50)} ${eY + 3}`, C.w, 6)
      : `<clipPath id="${id}${s < 0 ? 'l' : 'r'}"><path d="M${X(s, 9)} ${eY + 1}L${X(s, 57)} ${eY - 20}Q${X(s, 60)} ${n(eY + 6 * sq2)} ${X(s, 46)} ${n(eY + 18 * sq2)}Q${X(s, 28)} ${n(eY + 27 * sq2)} ${X(s, 15)} ${n(eY + 15 * sq2)}Q${X(s, 9)} ${n(eY + 9 * sq2)} ${X(s, 9)} ${eY + 1}Z"/></clipPath><g clip-path="url(#${id}${s < 0 ? 'l' : 'r'})"><rect x="${s < 0 ? 130 : 200}" y="140" width="70" height="76" fill="${C.w}"/>${el(X(s, 29) + look[0] * 10, eY + 4 + look[1] * 6, 9.5, 10.5, C.k)}${sh > .05 ? `<rect x="${s < 0 ? 130 : 200}" y="140" width="70" height="${n(18 + sh * 46)}" fill="${C.s}"/>` : ''}</g>`;
    const mouth = { cheer: p('M172 214L230 211Q229 230 206 232Q178 233 172 214Z', C.w) + ln('M187 214V229M202 213V231M216 212V229', C.s, 3), push: `<rect x="172" y="212" width="56" height="17" rx="4" fill="${C.w}"/>` + ln('M186 212V229M200 212V229M214 212V229M172 220.5H228', C.s, 3), sleep: ln('M188 221H212', C.w, 5.5), oh: ln('M184 221H216', C.w, 5.5), sad: ln('M180 224Q200 215 220 223', C.w, 5.5) }[mood] || ln('M178 220Q204 226 224 212', C.w, 5.5);
    const an = M(s => { const k = Math.sin(ant + s) * 3; return ink(`M${X(s, 40)} 130L${X(s, 74)} ${n(104 + k)}L${X(s, 104)} ${n(110 + k)}L${X(s, 101)} ${n(117 + k)}L${X(s, 77)} ${n(113 + k)}L${X(s, 50)} 136Z`); });
    const hoodie = hood ? ink('M110 254C92 168 124 94 200 94S308 168 290 254Q200 292 110 254Z') : '';
    const S = s => [X(s, W * .86), 264], arm = M(s => { const i = s > 0 ? 1 : 0, [e, h] = bend(S(s), hands[i], 72, 82, bends[i]), q = S(s), ang = Math.atan2(e[1] - q[1], e[0] - q[0]), nx = -Math.sin(ang) * -s, ny = Math.cos(ang) * -s, m = k => [q[0] + (e[0] - q[0]) * k + nx * A * .2, q[1] + (e[1] - q[1]) * k + ny * A * .2]; return seg(q, A * .62, e, A * .42) + seg(e, A * .46, h, A * .3) + (hood ? '' : line(`M${P(...m(.2))}L${P(...m(.7))}`, A * .13)) + fist(h[0], h[1], A * .86 + 6); });
    const hy = hands[0][1], barb = bar ? ink(`M-24 ${n(hy - 5)}H424V${n(hy + 5)}H-24Z`) + M(s => [[212, 16, 32], [190, 20, 48]].map(([x, w, h]) => `<rect x="${n(200 + s * x - w / 2)}" y="${n(hy - h)}" width="${w}" height="${2 * h}" rx="6" fill="${C.s}" ${GO}/>`).join('')) : '';
    const cape = has('cape') ? p(`M${n(200 - W)} 236L${n(150 - W + Math.sin(ant) * 5)} 440L${n(186 - W)} 426L200 440L${n(214 + W)} 426L${n(250 + W + Math.sin(ant) * 5)} 440L${n(200 + W)} 236Z`, C.r) : '';
    const face = an + horn + ink(skull) + line('M150 134Q142 142 139 152M151 150L160 196', 5) + (has('band') ? p('M137 152Q200 124 263 152L267 168Q200 140 133 168Z', C.w) + ln('M135 160Q200 132 265 160', C.r, 5) : '') + eye(-1) + eye(1) + mouth
      + (has('crown') ? p('M150 124L140 82L164 100L176 72L188 98L210 86L204 116Q176 112 150 124Z', C.g, GO) : '') + (has('shades') && !shut ? p('M130 160L196 172L192 194Q184 208 162 206Q138 203 134 186ZM204 172L270 160L266 186Q262 203 238 206Q216 208 208 194Z', C.w) + p('M137 167L190 177L186 192Q179 201 163 199Q143 196 140 183ZM210 177L263 167L260 183Q257 196 237 199Q221 201 214 192Z', C.k) + ln('M192 178H208', C.w, 6) : '');
    return `<g transform="translate(0 ${n(-hop)}) rotate(${n(lean)} 200 456) translate(200 456) scale(${n((1 + sq * .1) * 100) / 100} ${n((1 - sq * .12) * 100) / 100}) translate(-200 -456)">`
      + cape + shell + legs + ink(torso) + cloth + belt + (bar && lift > .5 ? barb : '') + hoodie + face + towel
      + (has('medal') ? ln('M160 246L200 304L240 246', C.r, 8) + el(200, 314, 21, 21, C.g, GO) + p('M200 301L204 310L213 311L206 317L208 326L200 321L192 326L194 317L187 311L196 310Z', C.k) : '') + (bar && lift <= .5 ? barb : '') + arm + '</g>' + el(200, 461, W + 40, 7, C.k, 'opacity=".18"');
  }

  /* Side view, facing right. World units, floor at y = 280. */
  const FL = 280, LEG = [49, 49], ARM = [46, 46];
  const turn = (h, a, x, y) => { const c = Math.cos(a * rad), s = Math.sin(a * rad); return [h[0] + x * c - y * s, h[1] + x * s + y * c]; };
  function side(q, o = {}) {
    const { gear = [], A = 38, wear = '', blink = 0, ant = 0, mood = q.mood || 'push' } = o, a = q.a || 0, h = q.hip, has = g => gear.includes(g);
    const S = turn(h, a, 2, -90), f = q.foot, f2 = q.foot2 || [f[0] - 12, f[1]], hn = q.hand, h2 = q.hand2 || [hn[0] + 9, hn[1] - (q.prop === 'bar' || q.air ? 0 : 3)], kb = q.knee ?? -1, eb = q.elbow ?? 1;
    const hoodie = wear === 'hoodie';
    const leg = (t, far, b) => { const j = turn(h, a, far ? 6 : -2, -6), [k, e] = bend(j, t, ...LEG, b ?? kb), ang = (far ? q.fa2 ?? q.fa : q.fa) || 0; return seg(j, 24, k, 17) + seg(k, 18, e, 13) + `<g transform="rotate(${n(ang)} ${P(...e)})">${boot(e[0], e[1] + 1, 1)}</g>`; };
    const z = A * .92 + 4, arm = (t, far) => { const j = far ? [S[0] + 5, S[1] + 2] : S, [k, e] = bend(j, t, ...ARM, eb), r = Math.atan2(e[1] - k[1], e[0] - k[0]) / rad - 90; return seg(j, z * .6, k, z * .42) + seg(k, z * .46, e, z * .32) + (far || hoodie ? '' : line(`M${P(j[0] + (k[0] - j[0]) * .15 + 4, j[1] + (k[1] - j[1]) * .15)}L${P(j[0] + (k[0] - j[0]) * .6 + 4, j[1] + (k[1] - j[1]) * .6)}`, 5)) + fist(e[0], e[1], z * .9, r); };
    const H = bend(S, hn, ...ARM, eb)[1], box = (x, y, w, h, r = 4) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${C.s}" ${GO}/>`;
    const bell = (x, y) => box(x - 30, y - 5, 60, 10) + box(x - 38, y - 17, 17, 34, 5) + box(x + 21, y - 17, 17, 34, 5);
    const bag = (x, y) => ln(`M${P(x - 12, y - 24)}Q${P(x, y - 42)} ${P(x + 12, y - 24)}`, C.s, 7) + box(x - 27, y - 28, 54, 58, 13) + line(`M${P(x - 18, y + 6)}H${n(x + 18)}V${n(y + 21)}H${n(x - 18)}Z`, 4);
    const shut = blink > .5 || mood === 'sleep', aw = Math.sin(ant) * 3, hr = n(a > 60 ? -Math.min(34, (a - 60) * 1.1) : a < -60 ? 24 : 0);
    const torso = `<g transform="translate(${P(...h)}) rotate(${n(a)})">`
      + (has('cape') ? p(`M-22 -98L${n(-88 + aw * 3)} 26L-62 18L-46 32L-20 20Z`, C.r) : '')
      + ink('M-10 22C-42 20 -64 4 -72 -22L-82 -30L-75 -44C-74 -78 -58 -106 -30 -120C-16 -84 -10 -30 -10 22Z') + line('M-48 -92C-62 -74 -64 -52 -60 -32')
      + ink(`M-10 -168L-36 ${n(-192 + aw)}L-66 ${n(-186 + aw)}L-63 ${n(-178 + aw)}L-39 ${n(-182 + aw)}L-20 -160Z`)
      + ink('M-22 20C-38 -8 -42 -60 -38 -106C-32 -122 36 -122 46 -104C54 -86 50 -62 44 -44C42 2 24 26 -22 20Z')
      + (hoodie ? line('M42 -26L16 -20L14 4L30 8M22 -92V-62') : wear === 'tank' ? line('M-30 -112Q-14 -72 -36 -56M24 -112Q28 -84 46 -80') : hole('M22 -98H42Q50 -86 45 -70L38 -60Q26 -56 20 -62Q12 -82 22 -98Z') + [[-50, 20, 42], [-26, 17, 40], [-5, 14, 34]].map(([y, w, x]) => hole(`M${x - w} ${y}L${x} ${y - 3}Q${x + 4} ${y + 8} ${x - 3} ${y + 17}L${x - w} ${y + 18}Q${x - w - 5} ${y + 9} ${x - w} ${y}Z`)).join(''))
      + (wear === 'belt' ? p('M-36 -34Q4 -24 47 -38L42 -6Q4 6 -32 -4Z', C.r, GO) : '')
      + (hoodie ? ink('M-40 -98C-52 -146 -32 -188 14 -190L44 -112Q0 -88 -40 -98Z') : '')
      + `<g transform="rotate(${hr} 20 -160)">` + ink('M-2 -160C2 -184 8 -196 10 -210C8 -226 20 -246 44 -254C42 -240 44 -232 52 -226C60 -232 70 -234 72 -242L80 -238L88 -248C94 -222 74 -204 50 -198C44 -186 44 -174 46 -158Z').replace(C.s, has('gold') ? C.g : C.s) + line('M9 -194Q24 -196 40 -190M6 -178Q22 -180 40 -174', 4.5) + '</g>'
      + ink('M-32 -138C-34 -168 -8 -182 18 -180C44 -178 56 -162 56 -142L58 -122Q52 -102 28 -100L6 -98C-14 -100 -30 -114 -32 -138Z')
      + (has('band') ? p('M-30 -156Q12 -176 53 -160L56 -145Q12 -160 -32 -140Z', C.w) + ln('M-31 -148Q12 -168 54 -152', C.r, 4) : '')
      + (shut ? ln('M22 -134L48 -138', C.w, 6) : p('M10 -144L50 -154Q57 -142 54 -130Q42 -120 26 -124Q12 -130 10 -144Z', C.w) + el(41, -138, 7, 9, C.k) + p('M6 -156L54 -166L54 -152L10 -142Z', C.s)) + line('M2 -166L8 -122', 4.5)
      + (has('shades') ? p('M8 -154L62 -150L57 -128Q44 -118 28 -122Q12 -128 8 -154Z', C.w) + p('M15 -147L54 -144L50 -131Q42 -126 30 -128Q18 -133 15 -147Z', C.k) + ln('M10 -148L-28 -144', C.w, 5) : '')
      + (mood === 'push' ? p('M32 -115L56 -118L54 -106L33 -104Z', C.w) + ln('M40 -116V-104M48 -117V-105', C.s, 2.5) : ln('M32 -110L54 -113', C.w, 5))
      + (wear === 'bib' ? p('M-32 -108Q4 -90 42 -106L46 -48L26 -46L20 -86Q-8 -84 -36 -94Z', C.w, GO) + ln('M27 -56L44 -58', C.r, 5) : '') + (has('crown') ? p('M-34 -158L-46 -194L-26 -184L-16 -208L-6 -186L10 -196L6 -170Q-14 -172 -34 -158Z', C.g, GO) : '') + (has('medal') ? ln('M16 -98L34 -64', C.r, 6) + el(36, -56, 12, 12, C.g, GO) : '') + '</g>';
    const back = { chair: box(66, 122, 11, 158) + box(66, 196, 66, 13) + box(121, 209, 11, 71), bar: box(150, q.barY - 4, 112, 9), step: box(228, 247, 104, 33), block: box(20, 238, 72, 42), counter: box(hn[0] - 26, hn[1] + 11, 130, 15) + box(hn[0], hn[1] + 26, 104, FL - hn[1] - 26), wall: box(320, -40, 26, 320) }[q.set] || '';
    const near = q.prop === 'bells' ? bell(...H) : q.prop === 'bell' ? bell(H[0] + 4, H[1]) : q.prop === 'bag' ? bag(H[0] + 6, H[1] + 6) : q.prop === 'towel' ? ln(`M${P(H[0] - 28, H[1] - 4)}Q${P(H[0], H[1] + 8)} ${P(H[0] + 34, H[1] - 4)}`, C.w, 13) : '';
    return back + arm(h2, 1) + leg(f2, 1, q.knee2) + torso + leg(f, 0) + near + arm(hn, 0) + el((h[0] + f[0] + (Math.abs(a) > 50 ? S[0] : f[0])) / 3 + 4, FL + 1, Math.abs(a) > 50 ? 128 : 58, 6, C.k, `opacity="${Math.max(h[1], f[1]) < 215 ? .08 : .18}"`);
  }

  /* Exercise keyframes. t = seconds for one full repeat, k = poses in order, h = how long each pose is held (share). */
  const ST = { hip: [190, 178], a: 0, hand: [214, 164], foot: [190, 262] };
  const pr = (up, o = {}) => { const fx = o.fx ?? 74, fy = o.fy ?? 258, sy = up, L = 184, dy = fy - sy, dx = Math.sqrt(L * L - dy * dy), sx = fx + dx, a = Math.atan2(dx, dy) / rad, hp = [sx - 90 * Math.sin(a * rad), sy + 90 * Math.cos(a * rad)]; return { hip: hp, a, hand: [o.hx ?? fx + 172, o.hy ?? 268], foot: [fx, fy], foot2: [fx - 5, fy], fa: 62, elbow: 1, ...o.x }; };
  const lie = (y, fx = 296) => { const sx = 108, sy = 234, a = -Math.atan2(1, 0) / rad; const h = [sx + Math.sqrt(8100 - (y - sy) ** 2), y]; return { hip: h, a: Math.atan2(sx - h[0], -(sy - h[1])) / rad, hand: [178, 262], foot: [fx, 262], knee: -1, elbow: -1 }; };
  const sq = (d, o) => ({ hip: [190 - 40 * d, 178 + 52 * d], a: 34 * d, hand: [214 + 60 * d, 164 - 6 * d], foot: [190, 262], ...o });
  const hinge = (d, o) => ({ hip: [186 - 30 * d, 180 + 8 * d], a: 6 + 72 * d, hand: [216 + 26 * d, 170 + 66 * d], foot: [188, 262], ...o });
  const sp = (d, o) => ({ hip: [186, 188 + 34 * d], a: 6, hand: [200, 190 + 26 * d], foot: [240, 262], foot2: [112, 258], fa2: 40, knee2: -1, ...o });
  const lift = y => ({ hand: [y > 60 ? 226 : 214, y] });
  const MOVES = {
    pushup: { t: 2.4, k: [pr(190), pr(226)] }, kneepush: { t: 2.4, k: [pr(196, { x: { foot: [70, 256] } }), pr(226)] }, incline: { t: 2.4, k: [pr(150, { fx: 70, hx: 258, hy: 214, x: { set: 'counter' } }), pr(172, { fx: 70, hx: 258, hy: 214, x: { set: 'counter' } })] },
    wall: { t: 2.4, k: [{ ...ST, hip: [204, 180], a: 16, hand: [318, 96], set: 'wall', foot: [176, 262] }, { ...ST, hip: [218, 180], a: 26, hand: [318, 104], set: 'wall', foot: [176, 262] }] },
    feetup: { t: 2.6, k: [pr(196, { fy: 218, fx: 66, x: { set: 'block' } }), pr(228, { fy: 218, fx: 66, x: { set: 'block' } })] },
    pike: { t: 2.6, k: [{ hip: [166, 158], a: 108, hand: [272, 268], foot: [120, 262] }, { hip: [176, 172], a: 114, hand: [282, 268], foot: [120, 262] }] },
    squat: { t: 2.6, k: [sq(0), sq(1)] }, chair: { t: 3, k: [sq(0, { set: 'chair' }), sq(.7, { set: 'chair' })] }, chairbell: { t: 3, k: [sq(0, { set: 'chair', hand: [228, 118], prop: 'bell' }), sq(.7, { set: 'chair', hand: [226, 156], prop: 'bell' })] },
    goblet: { t: 2.8, k: [sq(0, { hand: [228, 118], prop: 'bell' }), sq(1, { hand: [234, 180], prop: 'bell' })] },
    split: { t: 2.8, k: [sp(0), sp(1)] }, splitbell: { t: 2.8, k: [sp(0, { prop: 'bells' }), sp(1, { prop: 'bells' })] }, bulg: { t: 2.8, k: [sp(0, { set: 'block', foot2: [92, 226] }), sp(1, { set: 'block', foot2: [92, 226] })] },
    step: { t: 2.8, k: [{ ...ST, set: 'step', foot: [252, 230], foot2: [190, 262] }, { ...ST, set: 'step', hip: [252, 146], hand: [276, 132], foot: [252, 230], foot2: [238, 230] }] },
    hinge: { t: 2.8, k: [hinge(0, { prop: 'bag' }), hinge(1, { prop: 'bag' })] }, hingebell: { t: 2.8, k: [hinge(0, { prop: 'bells' }), hinge(1, { prop: 'bells' })] },
    bridge: { t: 2.4, k: [lie(246), lie(200)] }, bridge1: { t: 2.4, k: [{ ...lie(246), foot2: [330, 190], knee2: -1, fa2: -60 }, { ...lie(200), foot2: [330, 150], knee2: -1, fa2: -60 }] }, slide: { t: 3, k: [lie(206, 282), lie(228, 330)] },
    row: { t: 2.2, k: [hinge(.8, { prop: 'bag', hand: [250, 236] }), hinge(.8, { prop: 'bag', hand: [208, 186], elbow: 1 })] }, rowbell: { t: 2.2, k: [hinge(.8, { prop: 'bell', hand: [250, 236] }), hinge(.8, { prop: 'bell', hand: [206, 182] })] },
    raise: { t: 3, k: [{ hip: [150, 240], a: 90, hand: [320, 264], foot: [60, 262], fa: 90, air: 1 }, { hip: [150, 238], a: 82, hand: [322, 222], foot: [60, 262], fa: 90, air: 1 }] },
    hang: { t: 3, k: [{ hip: [206, 144], a: 2, hand: [206, -36], foot: [188, 226], foot2: [176, 224], fa: 30, prop: 'bar', set: 'bar', barY: -38 }, { hip: [202, 142], a: -2, hand: [206, -36], foot: [182, 226], foot2: [170, 222], fa: 30, prop: 'bar', set: 'bar', barY: -38 }] },
    pull: { t: 3, k: [{ hip: [206, 144], a: 2, hand: [206, -36], foot: [188, 226], foot2: [176, 224], fa: 30, prop: 'bar', set: 'bar', barY: -38, elbow: -1 }, { hip: [196, 86], a: -8, hand: [206, -36], foot: [172, 162], foot2: [160, 158], fa: 34, prop: 'bar', set: 'bar', barY: -38, elbow: -1 }] },
    knees: { t: 2.6, k: [{ hip: [206, 144], a: 2, hand: [206, -36], foot: [196, 236], fa: 20, prop: 'bar', set: 'bar', barY: -38 }, { hip: [200, 142], a: -8, hand: [206, -36], foot: [262, 172], fa: 0, prop: 'bar', set: 'bar', barY: -38 }] },
    press: { t: 2.4, k: [{ ...ST, hand: [238, 82], prop: 'bells', air: 1 }, { ...ST, hand: [244, 8], prop: 'bells', air: 1 }] }, curl: { t: 2.2, k: [{ ...ST, hand: [214, 172], prop: 'bells' }, { ...ST, hand: [232, 102], prop: 'bells' }] }, curlbag: { t: 2.2, k: [{ ...ST, hand: [214, 168], prop: 'bag' }, { ...ST, hand: [236, 112], prop: 'bag' }] },
    lateral: { t: 2.2, k: [{ ...ST, hand: [214, 172], prop: 'bells' }, { ...ST, hand: [280, 92], prop: 'bells' }] }, out: { t: 2.2, k: [{ ...ST, hand: [230, 112] }, { ...ST, hand: [282, 100] }] },
    floor: { t: 2.4, k: [{ ...lie(246), hand: [128, 172], prop: 'bells', air: 1 }, { ...lie(246), hand: [126, 206], prop: 'bells', air: 1 }] },
    plank: { t: 2.2, k: [pr(226, { hx: 296, hy: 270, x: { elbow: 1 } }), pr(230, { hx: 296, hy: 270, x: { elbow: 1 } })] },
    sideplank: { t: 2.4, k: [pr(212, { hx: 250, hy: 270, x: { hand2: [262, 128], air: 1 } }), pr(216, { hx: 250, hy: 270, x: { hand2: [262, 124], air: 1 } })] },
    bug: { t: 3, k: [{ ...lie(246), hand: [122, 168], hand2: [30, 200], foot: [256, 184], foot2: [292, 238], air: 1 }, { ...lie(246), hand: [30, 200], hand2: [122, 168], foot: [292, 238], foot2: [256, 184], air: 1 }] }, hollow: { t: 2.6, k: [{ ...lie(246), hand: [38, 206], foot: [286, 226], air: 1 }, { ...lie(246), hand: [38, 200], foot: [286, 220], air: 1 }] },
    march: { t: 1, k: [{ ...ST, foot: [190, 262], foot2: [226, 218], hand: [240, 120], hand2: [180, 162] }, { ...ST, foot: [226, 218], foot2: [184, 262], hand: [180, 162], hand2: [240, 120] }] }, carry: { t: 1.3, k: [{ ...ST, foot: [212, 262], foot2: [166, 252], hand: [234, 126], prop: 'bag' }, { ...ST, foot: [166, 252], foot2: [212, 262], hand: [234, 126], prop: 'bag' }] }, carrybell: { t: 1.3, k: [{ ...ST, foot: [212, 262], foot2: [166, 252], hand: [204, 178], prop: 'bells' }, { ...ST, foot: [166, 252], foot2: [212, 262], hand: [204, 178], prop: 'bells' }] },
    towel: { t: 1.6, k: [{ ...ST, hand: [262, 102], prop: 'towel' }, { ...ST, hand: [264, 106], prop: 'towel', a: 2 }] }, box: { t: .8, k: [{ ...ST, a: 4, hand: [282, 88], hand2: [236, 96], foot2: [160, 262] }, { ...ST, a: 8, hand: [236, 96], hand2: [286, 88], foot2: [160, 262] }] },
    climber: { t: .9, k: [pr(192, { x: { foot2: [186, 262] } }), pr(192, { x: { foot: [186, 262], foot2: [74, 258] } })] }, skate: { t: 1.3, k: [{ ...sq(.55), hip: [150, 206], foot: [172, 262], foot2: [120, 240] }, { ...sq(.55), hip: [216, 206], foot: [240, 262], foot2: [184, 240] }] }, calf: { t: 1.8, k: [{ ...ST }, { ...ST, hip: [192, 162], hand: [216, 148], foot: [190, 246], fa: 26 }] },
    thrust: { t: 3, k: [ST, { hip: [170, 226], a: 76, hand: [252, 268], foot: [190, 262] }, pr(192), { hip: [170, 226], a: 76, hand: [252, 268], foot: [190, 262] }] }, burpee: { t: 3.2, k: [{ ...ST, hip: [190, 150], hand: [212, -24], foot: [188, 240], fa: 24, air: 1 }, { hip: [170, 226], a: 76, hand: [252, 268], foot: [190, 262] }, pr(192), { hip: [170, 226], a: 76, hand: [252, 268], foot: [190, 262] }, { ...ST }] },
    reach: { t: 4, k: [ST, { hip: [172, 180], a: 112, hand: [226, 254], foot: [190, 262] }] }, stand: { t: 3, k: [ST, { ...ST, a: 1.5 }] }, dance: { t: .9, k: [{ ...ST, a: -9, hip: [180, 186], hand: [240, 40], hand2: [160, 130], foot2: [214, 244], air: 1, mood: 'calm' }, { ...ST, a: 9, hip: [200, 186], hand: [170, 130], hand2: [250, 44], foot: [206, 262], foot2: [160, 246], air: 1, mood: 'calm' }] },
    one: { t: 2.6, k: [{ ...ST, foot2: [214, 214], hand: [262, 110], hand2: [126, 112], a: -2, air: 1 }, { ...ST, foot2: [212, 212], hand: [262, 104], hand2: [126, 118], a: 3, air: 1 }] }, jump: { t: 1, k: [{ ...sq(.4), hand: [170, 170] }, { ...ST, hip: [190, 130], hand: [222, 0], foot: [186, 222], fa: 26, air: 1, mood: 'calm' }] },
  };
  const EX = { wallpush: 'wall', incpush: 'incline', kneepush: 'kneepush', pushup: 'pushup', slowpush: 'pushup', feetpush: 'feetup', archer: 'pushup', pike: 'pike', closepush: 'pushup', floorpress: 'floor', bench: 'floor', skull: 'floor', dbpress: 'press', ohp: 'press', chestmach: 'out', pallof: 'out', pressdown: 'curl', bagrow: 'row', bbrow: 'row', dbrow: 'rowbell', dbbent: 'rowbell', cablerow: 'out', pulldown: 'press', yraise: 'raise', wpull: 'raise', hang: 'hang', towelhang: 'hang', negpull: 'pull', chin: 'pull', pullup: 'pull', kneeraise: 'knees', chairsquat: 'chair', gobbox: 'chairbell', stepup: 'step', squat: 'squat', legpress: 'squat', backsquat: 'squat', goblet: 'goblet', split: 'split', pistol: 'chair', dbsplit: 'splitbell', bulg: 'bulg', bridge: 'bridge', dbthrust: 'bridge', sbridge: 'bridge1', slide: 'slide', legcurl: 'slide', bagrdl: 'hinge', dbrdl: 'hingebell', deadlift: 'hingebell', deadbug: 'bug', plank: 'plank', sideplank: 'sideplank', hollow: 'hollow', bagcarry: 'carry', suitcase: 'carrybell', farmer: 'carrybell', towelwring: 'towel', bagcurl: 'curlbag', dbcurl: 'curl', lateral: 'lateral', calf: 'calf', march: 'march', box: 'box', climber: 'climber', skater: 'skate', thrust: 'thrust', burpee: 'burpee' };
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, mix = (a, b, k) => a + (b - a) * k;
  const UP = new Set(['bridge', 'bridge1', 'row', 'rowbell', 'raise', 'pull', 'knees', 'press', 'curl', 'curlbag', 'lateral', 'out', 'calf']), EVEN = new Set(['plank', 'sideplank', 'hollow', 'hang', 'stand', 'towel', 'one', 'bug', 'reach']);
  const slow = k => k * k * (3 - 2 * k), drive = k => 1 - (1 - k ** 1.35) ** 3, unit = v => Math.min(1, Math.max(0, v));
  function at(name, phase) { // phase 0..1 round the whole loop
    const m = MOVES[name] || MOVES.stand, N = m.k.length, u = ((phase % 1) + 1) % 1, lift = N === 2 && m.t >= 1.8 && !EVEN.has(name), up = UP.has(name), cutAt = up ? .4 : .6; let i, k;
    if (lift) { i = u < cutAt ? 0 : 1; const q = i ? (u - cutAt) / (1 - cutAt) : u / cutAt; k = (i === 0) === up ? drive(unit(q / .84)) : slow(unit(q / .9)); } else { const f = u * N; i = Math.floor(f); k = ease(unit((f - i - .06) / .88)); }
    const A = m.k[i], B = m.k[(i + 1) % N], o = { ...A };
    const fill = (q, key) => q[key] || (key === 'foot2' ? [q.foot[0] - 12, q.foot[1]] : key === 'hand2' ? [q.hand[0] + 9, q.hand[1] - 3] : null);
    for (const key of ['hip', 'hand', 'foot', 'foot2', 'hand2']) if (A[key] || B[key]) { const a = fill(A, key), b = fill(B, key); o[key] = [mix(a[0], b[0], k), mix(a[1], b[1], k)]; }
    for (const key of ['a', 'fa', 'fa2']) if (A[key] !== undefined || B[key] !== undefined) o[key] = mix(A[key] ?? (key === 'fa2' ? A.fa : 0) ?? 0, B[key] ?? (key === 'fa2' ? B.fa : 0) ?? 0, k);
    return o;
  }
  const boxes = {};
  function box(name) { // tightest frame that holds the whole move
    if (boxes[name]) return boxes[name]; let y = 200, x0 = 400, x1 = 0;
    for (const q of (MOVES[name] || MOVES.stand).k) { const t = turn(q.hip, q.a || 0, 50, -258), u = turn(q.hip, q.a || 0, -66, -192), v = turn(q.hip, q.a || 0, 92, -244); y = Math.min(y, t[1], u[1], v[1], q.hand[1] - 34, (q.hand2 || q.hand)[1] - 24, (q.foot2 || q.foot)[1] - 26); x0 = Math.min(x0, t[0], u[0], q.hip[0] - 72, q.foot[0] - 34, (q.foot2 || q.foot)[0] - 34, q.hand[0] - 30); x1 = Math.max(x1, t[0], u[0], v[0], q.hip[0] + 50, q.foot[0] + 44, q.hand[0] + 36); }
    y -= 8; const w = Math.max(x1 - x0 + 16, 250), c = (x0 + x1) / 2; return boxes[name] = [n(c - w / 2), n(y), n(w), n(298 - y)].join(' ');
  }
  root.Torque = { front, side, at, box, MOVES, EX, C };
})(typeof self !== 'undefined' ? self : globalThis);
