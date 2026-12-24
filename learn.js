'use strict';
{
const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches, main = $('main');
const KEY = 'btms-learn-v1'; let done = {}, vals = {}, best = {}, score = { ok: 0, all: 0 };
const restore = d => { if (!d) return; done = d.done || {}; vals = d.vals || {}; best = d.best || {}; score = d.score || score; };
const state = () => ({ done, vals, best, score }); let saveT; const store = () => { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(state())); } catch { } }, save = () => { clearTimeout(saveT); saveT = setTimeout(store, 400); }; addEventListener('pagehide', store);
if (location.protocol === 'file:') $('sim').href = 'index.html';
let L = null, p, r, W = 0, base = null, playing = false, tween = null, clean = null, clock = 0;

// ---------- 目次 ----------
function nav(id) {
  const n = LESSONS.filter(l => done[l.id]).length;
  $('side').innerHTML = `<div>クイズ正解 ${n} / ${LESSONS.length}章</div><div id="prog"><i style="width:${n / LESSONS.length * 100}%"></i></div>` + PARTS.map((t, i) => `<b>${t}</b>` + LESSONS.filter(l => l.part === i).map(l => `<a href="#${l.id}"${l.id === id ? ' aria-current="page"' : ''}><span>${l.t}</span>${done[l.id] ? '<span aria-label="正解済み">✓</span>' : ''}</a>`).join('')).join('');
  const cur = $('side').querySelector('[aria-current]'); if (cur) $('side').scrollTop = Math.max(0, cur.offsetTop - $('side').clientHeight * .7);
  for (const a of $('top').children) { const h = a.getAttribute('href').slice(1); a.toggleAttribute('aria-current', false); if (h === id || (a.dataset.tab && LESSONS.some(l => l.id === id))) a.setAttribute('aria-current', 'page'); }
}
const jump = id => `<div class="jump"><select id="jump" aria-label="章を選ぶ">${PARTS.map((t, i) => `<optgroup label="${t}">${LESSONS.filter(l => l.part === i).map(l => `<option value="${l.id}"${l.id === id ? ' selected' : ''}>${done[l.id] ? '✓ ' : ''}${l.t}</option>`).join('')}</optgroup>`).join('')}</select></div>`;
const field = (u, v, pre = 'c') => u.opt ? `<div class="f${Object.values(u.opt).join('').length < 5 ? ' in' : ''}"><span style="font-size:15px" id="${pre}l${u.k}">${u.n}</span><div class="opt" role="group" aria-labelledby="${pre}l${u.k}">${Object.entries(u.opt).map(([k, t]) => `<button data-o="${u.k}" data-v="${k}" aria-pressed="${+k === v}">${t}</button>`).join('')}</div></div>`
  : `<div class="f"><label for="${pre}${u.k}"><span id="${pre}l${u.k}">${u.n}</span><span class="u"><input type="number" id="${pre}n${u.k}" data-p="${u.k}" min="${u.a}" max="${u.b}" step="${u.st}" value="${v}" aria-labelledby="${pre}l${u.k}">${u.u}</span></label><input type="range" id="${pre}${u.k}" data-p="${u.k}" min="${u.a}" max="${u.b}" step="${u.st}" value="${v}"></div>`;

// ---------- 章 ----------
function lesson(l) {
  L = l; p = { ...l.p }; for (const u of l.ui) { const v = vals[l.id]?.[u.k]; if (typeof v === 'number' && (u.opt ? v in u.opt : v >= u.a && v <= u.b)) p[u.k] = v; } base = null; tween = null; playing = !!l.play && !still; const i = LESSONS.indexOf(l), nx = LESSONS[i + 1], pv = LESSONS[i - 1];
  main.innerHTML = jump(l.id) + `<h1>${l.t}</h1><p class="lead">${l.lead}</p>
  <div class="lab"><div class="fig">${l.tries.length ? `<div class="row tries">${l.tries.map((t, i) => `<button data-try="${i}">${t[0]}</button>`).join('')}<button data-reset>はじめに戻す</button></div>` : ''}<svg id="fig" role="img" aria-label="${l.t}の図"></svg></div>
  <div class="ctl"><h2>動かしてみる</h2><p class="note" style="margin-bottom:6px">${/class="grab"/.test(l.draw(l.p, l.calc(l.p), 700).s) ? '図の黒いつまみもドラッグできます。' : '値を変えると図がすぐ変わります。'}</p>${l.play ? `<button id="play" aria-pressed="${playing}">${playing ? '止める' : '動かす'}</button>` : ''}${l.ui.map(u => field(u, p[u.k])).join('')}<button id="hold" aria-pressed="false">今の値を残して比べる</button></div></div>
  <div class="read" id="read"></div><div class="eq" id="eq"></div>
  <div class="two"><section class="sheet"><h2>押さえておくこと</h2><ul>${l.pts.map(t => `<li>${t}</li>`).join('')}</ul><h2 style="margin-top:18px">実務では</h2><p>${l.real}</p></section><section class="sheet quiz" id="quiz"></section></div>
  <details class="sheet"><summary>もう一歩くわしく(計算の前提)</summary><p style="margin-top:8px;max-width:56em">${l.deep}</p></details>
  <div class="go">${pv ? `<a class="btn" href="#${pv.id}">前へ: ${pv.t}</a>` : '<span></span>'}${nx ? `<a class="btn main" href="#${nx.id}">次へ: ${nx.t}</a>` : '<a class="btn main" href="#mission">次へ: 設計ミッション</a>'}</div>`;
  quiz(l); const ro = new ResizeObserver(() => { const w = $('fig')?.clientWidth; if (w && Math.abs(w - W) > 1) { W = w; draw(); } }); ro.observe($('fig')); clean = () => { ro.disconnect(); L = null; W = 0; };
  W = $('fig').clientWidth; draw();
}
function quiz(l) {
  const [q, opt, a, why] = l.quiz; $('quiz').innerHTML = `<h2>たしかめる</h2><p>${q}</p>${opt.map((t, i) => `<button data-q="${i}">${t}</button>`).join('')}<div class="ans" aria-live="polite"></div>`;
  $('quiz').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; const ok = +b.dataset.q === a; b.classList.add(ok ? 'yes' : 'no'); if (ok) { $('quiz').querySelectorAll('button').forEach(x => { x.disabled = true; }); done[l.id] = 1; save(); nav(l.id); } else b.disabled = true; $('quiz').lastElementChild.innerHTML = ok ? `<b>正解。</b>${why}` : '<b>おしい。</b>上の図で条件を再現して、もう一度選んでみてください。'; };
}
function draw() {
  if (!L || !W) return; r = L.calc(p); const d = L.draw(p, r, W), e = $('fig'); e.setAttribute('viewBox', `0 0 ${W} ${d.h}`); e.style.height = d.h + 'px'; e.innerHTML = d.s; dashes = null;
  const R = L.read(p, r); $('read').innerHTML = R.map(([k, v, bad]) => { const b = base?.find(q => q[0] === k); return `<div class="${bad ? 'bad' : ''}"><span>${k}</span><b>${v}</b>${b ? `<span>残した値 ${b[1]}</span>` : ''}</div>`; }).join(''); $('eq').innerHTML = L.eq(p, r);
  if (L.tick) L.tick(e, W, p, r, clock);
}
function sync() { main.querySelectorAll('[data-p]').forEach(e => { const v = p[e.dataset.p]; if ((e !== document.activeElement || e.type === 'range') && +e.value !== v) e.value = +v.toFixed(3); }); main.querySelectorAll('[data-o]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === p[b.dataset.o])); }
const put = (k, v) => { const u = L.ui.find(u => u.k === k); if (!u) return; p[k] = u.opt ? v : +(Math.round(clamp(v, u.a, u.b) / u.st) * u.st).toFixed(4); if (!u.opt) p[k] = clamp(p[k], u.a, u.b); keep(); };
const keep = () => { vals[L.id] = { ...p }; save(); };
const stopPlay = () => { if (playing) { playing = false; $('play').textContent = '動かす'; $('play').setAttribute('aria-pressed', false); } };
function go(to) { const from = { ...p }; for (const u of L.ui) if (u.opt && u.k in to) p[u.k] = to[u.k]; if (still) { Object.assign(p, to); draw(); sync(); keep(); return; } tween = { from, to, t: 0 }; }
main.addEventListener('input', e => { const k = e.target.dataset?.p; if (!L || !k || e.target.value === '') return; tween = null; if (L.play?.k === k) stopPlay(); put(k, +e.target.value); draw(); sync(); });
main.addEventListener('change', e => { if (e.target.id === 'jump') location.hash = e.target.value; else if (L) sync(); });
main.addEventListener('click', e => { if (!L) return; const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.o) { tween = null; put(d.o, +d.v); draw(); sync(); } else if (d.try) { go(L.tries[+d.try][1]); } else if ('reset' in d) { go(L.p); }
  else if (b.id === 'hold') { base = base ? null : L.read(p, r); b.setAttribute('aria-pressed', !!base); b.textContent = base ? '比較をやめる' : '今の値を残して比べる'; draw(); }
  else if (b.id === 'play') { playing = !playing; b.textContent = playing ? '止める' : '動かす'; b.setAttribute('aria-pressed', playing); if (playing && p[L.play.k] >= L.play.end) p[L.play.k] = 0; } });
let drag = null;
main.addEventListener('pointerdown', e => { const g = e.target.closest?.('.grab'); if (!g || !L) return; e.preventDefault(); const k = g.dataset.d; tween = null; if (L.play?.k === k) stopPlay(); drag = { k, sx: +g.dataset.sx, sy: +g.dataset.sy, x: e.clientX, y: e.clientY, v: p[k], id: e.pointerId }; try { $('fig').setPointerCapture(e.pointerId); } catch { } });
main.addEventListener('pointermove', e => { if (!drag || !L || e.pointerId !== drag.id) return; put(drag.k, drag.v + (e.clientX - drag.x) * drag.sx + (e.clientY - drag.y) * drag.sy); draw(); sync(); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { drag = null; });
main.addEventListener('touchstart', e => { if (e.target.closest?.('.grab')) e.preventDefault(); }, { passive: false });

// ---------- アニメーション ----------
let dashes = null, last = 0; const off = [];
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt;
  if (L && W) {
    if (tween) { tween.t = Math.min(1, tween.t + dt / .7); const s = tween.t * tween.t * (3 - 2 * tween.t); for (const u of L.ui) if (!u.opt && u.k in tween.to) p[u.k] = lerp(tween.from[u.k], tween.to[u.k], s); if (tween.t === 1) { for (const k in tween.to) p[k] = tween.to[k]; tween = null; keep(); } draw(); sync(); }
    else if (playing && !drag) { const q = L.play; p[q.k] += dt * q.rate; if (p[q.k] > q.end) p[q.k] = 0; draw(); sync(); }
    if (!still) { dashes ??= [...$('fig').querySelectorAll('.dash')]; dashes.forEach((e, i) => { off[i] = ((off[i] || 0) - dt * +e.dataset.v) % 240; e.style.strokeDashoffset = off[i]; }); if (L.tick) L.tick($('fig'), W, p, r, clock); }
  }
  requestAnimationFrame(loop);
}

// ---------- 設計ミッション ----------
let mi = 0;
function mission() {
  let v, log = [], T, hint = 0; const HINT = [['直列が多いと、下流のモジュールに熱い水が届きます。', '並べ方で圧損と温度差がどう動くか、上の行と見比べてください。温度はコンプレッサとポンプの両方に効きます。'], ['ファンの電力は風量の3乗、コンプレッサは回転とともに効率が落ちます。', '電気を使わない改善から先に。ホースを太く、放熱材を良くすれば、機械を弱められます。'], ['機械を全部強くしても、熱抵抗が残ります。', '放熱材、流路の高さ、並べ方の3つで「セルから水まで」を短くしてから、機械を最大にします。']];
  const page = () => { const m = MISSIONS[mi]; v = { ...m.start }; log = []; hint = 0;
    main.innerHTML = `<h1>設計ミッション</h1><p class="lead">学んだことを使って、条件を満たす冷却システムを設計します。シミュレータと同じ計算で判定します。</p><div class="row" style="margin-top:14px">${MISSIONS.map((q, i) => `<button data-m="${i}" aria-pressed="${i === mi}">${best['m' + i] ? '✓ ' : ''}${q.t}</button>`).join('')}</div>
    <div class="lab" style="border-radius:4px"><div class="fig"><h2>${m.d}</h2><div id="goals"></div><p id="verdict" class="lead" aria-live="polite" style="margin-top:8px"></p><div class="row" style="margin-top:10px"><button id="hint">ヒントを見る</button><span id="hints" class="note" style="flex:1 1 260px"></span></div></div><div class="ctl"><h2>設計を変える</h2>${m.ui.map(k => { const q = MUI[k]; return field(typeof q[1] === 'object' ? { k, n: q[0], opt: q[1] } : { k, n: q[0], a: q[1], b: q[2], st: q[3], u: q[4] }, v[k], 'm'); }).join('')}<button id="again">最初の設計に戻す</button></div></div>
    <section class="sheet" style="margin-top:16px"><h2>試した設計</h2><p class="note">新しい順に8件。どの変更が何に効いたかを見比べられます。</p><div class="scroll"><table style="white-space:nowrap"><thead><tr>${m.ui.map(k => `<th>${MUI[k][0]}</th>`).join('')}${m.goals.map(g => `<th>${g[0]}</th>`).join('')}</tr></thead><tbody id="log"></tbody></table></div></section>`; run(true); };
  const run = rec => { const m = MISSIONS[mi], res = chargeRun({ ...m.base, ...v }, m.min), g = m.goals.map(q => [q[0], q[1](res), q[2], q[3]]), ok = g.every(q => q[1] <= q[2]);
    $('goals').innerHTML = g.map(([n, x, lim, u]) => `<div class="goal ${x <= lim ? '' : 'bad'}"><div><span>${n}</span><span><b class="v">${f(x)}</b> ${u} <span class="note">目標 ${lim} 以下、${x <= lim ? '達成' : `あと ${f(x - lim)}`}</span></span></div><i><u style="width:${clamp(x / lim / 1.6, 0, 1) * 100}%"></u><s style="left:${100 / 1.6}%"></s></i></div>`).join('');
    $('verdict').innerHTML = ok ? '<b>すべて達成しました。</b>どこまで余裕を増やせるか、続けて試せます。' : ''; if (ok && !best['m' + mi]) { best['m' + mi] = 1; save(); main.querySelector(`[data-m="${mi}"]`).textContent = '✓ ' + m.t; }
    if (rec) { log.unshift([m.ui.map(k => typeof MUI[k][1] === 'object' ? MUI[k][1][v[k]] : v[k] + ' ' + MUI[k][4]), g]); log.length = Math.min(8, log.length); $('log').innerHTML = log.map(q => `<tr>${q[0].map(t => `<td>${t}</td>`).join('')}${q[1].map(t => `<td style="${t[1] <= t[2] ? '' : 'color:var(--red);font-weight:700'}">${f(t[1])} ${t[3]}</td>`).join('')}</tr>`).join(''); } };
  const inp = e => { const k = e.target.dataset.p; if (!k || e.target.value === '') return; v[k] = clamp(+e.target.value, MUI[k][1], MUI[k][2]); main.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== e.target) x.value = v[k]; }); clearTimeout(T); T = setTimeout(() => run(false), 60); };
  const chg = e => { if (e.target.dataset.p) { clearTimeout(T); run(true); } };
  const clk = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { mi = +b.dataset.m; page(); } else if (b.dataset.o) { v[b.dataset.o] = +b.dataset.v; main.querySelectorAll(`[data-o="${b.dataset.o}"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); run(true); } else if (b.id === 'again') page(); else if (b.id === 'hint') { hint = Math.min(2, hint + 1); $('hints').textContent = HINT[mi].slice(0, hint).join(' '); b.textContent = hint < 2 ? 'もう1つヒント' : 'ヒントは以上'; b.disabled = hint >= 2; } };
  main.addEventListener('input', inp); main.addEventListener('change', chg); main.addEventListener('click', clk); clean = () => { clearTimeout(T); main.removeEventListener('input', inp); main.removeEventListener('change', chg); main.removeEventListener('click', clk); }; page();
}

// ---------- 故障診断 ----------
let normal, prevF = -1;
function diagnose() {
  normal ??= chargeRun({}, 15); let k, wrong, fin;
  const page = () => { do k = Math.floor(Math.random() * FAULTS.length); while (k === prevF); prevF = k; wrong = 0; fin = false; const x = chargeRun({}, 15, FAULTS[k][1]);
    main.innerHTML = `<h1>故障診断</h1><p class="lead">急速充電を始めて15分。どこか1か所が故障しています。正常時の値と見比べて、原因を当ててください。</p><p class="note" style="margin-top:6px">${score.all ? `これまで${score.all}問中、一度で正解 ${score.ok}問` : 'ポンプ、ファン、コンプレッサへの指令は正常時と同じです。'}</p>
    <div class="lab" style="border-radius:4px"><div class="fig"><h2>計器の値</h2><div class="scroll"><table><thead><tr><th>計器</th><th style="text-align:right">正常</th><th style="text-align:right">いま</th><th style="width:34%">正常との比</th></tr></thead><tbody>${GAUGE.map(([n, fn, u, d]) => { const a = fn(normal), b = fn(x), q = a ? b / a : 1, big = Math.abs(q - 1) > .15; return `<tr><td>${n}</td><td class="r">${f(a, d)} ${u}</td><td class="r"><b>${f(b, d)} ${u}</b></td><td><div style="position:relative;height:16px;margin-top:4px;background:var(--zone)"><div style="position:absolute;inset:0 auto 0 0;width:${clamp(q / 3, 0, 1) * 100}%;background:${big ? 'var(--red)' : 'var(--off)'}"></div><div style="position:absolute;left:33.3%;top:-4px;bottom:-4px;width:2px;background:var(--ink)"></div></div></td></tr>`; }).join('')}</tbody></table></div><p class="note" style="margin-top:8px">縦線が正常値。右端は3倍以上です。赤は15%以上の変化。変化した所が必ずしも原因とは限りません。</p></div>
    <div class="ctl quiz"><h2>故障はどれ?</h2>${FAULTS.map((q, i) => `<button data-f="${i}">${q[0]}</button>`).join('')}<div class="ans" id="fa" aria-live="polite"></div></div></div>
    <section class="sheet" style="margin-top:16px"><h2>考え方の順番</h2><ul><li>まず水の流れ。流量が減ったなら、圧損が突出した部品があるか、全体が一様に下がったかを見ます。</li><li>流れが正常なら水温。水が温かければ、冷やす側(チラー、冷媒、ファン)を疑います。</li><li>水も冷たいのに電池が熱ければ、セルから水までの熱の通り道です。</li></ul></section>`; };
  const clk = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'next') return page(); if (!b.dataset.f || fin) return; const i = +b.dataset.f, ok = i === k; b.classList.add(ok ? 'yes' : 'no'); b.disabled = true;
    if (ok) { fin = true; score.all++; if (!wrong) score.ok++; save(); main.querySelectorAll('[data-f]').forEach(x => { x.disabled = true; }); $('fa').innerHTML = `<b>正解。</b>${FAULTS[k][2]}<br><button id="next" class="main" style="margin-top:10px">次の問題へ</button>`; } else { wrong++; $('fa').innerHTML = `<b>違います。</b>「${FAULTS[i][0]}」なら、こうなるはずです。${FAULTS[i][2]}`; } };
  main.addEventListener('click', clk); clean = () => main.removeEventListener('click', clk); page();
}

// ---------- 復習テスト ----------
function review() {
  let Q, i, miss; const name = l => `<a href="#${l.id}">${l.t}</a>`;
  const start = () => { Q = LESSONS.map(l => [Math.random() + (done[l.id] ? 0 : -.3), l]).sort((a, b) => a[0] - b[0]).slice(0, 10).map(q => q[1]); i = 0; miss = []; page(); };
  const page = () => { if (i >= Q.length) { const n = 10 - miss.length; if (n > (best.review || 0)) { best.review = n; save(); } main.innerHTML = `<h1>10問中 ${n}問正解</h1><p class="lead">${miss.length ? '次の章を見直すと、抜けている所が埋まります。' : '全問正解です。設計ミッションと故障診断で、使える知識にしていきましょう。'}</p>${miss.length ? `<section class="sheet" style="margin-top:16px"><ul>${miss.map(l => `<li>${name(l)}: ${l.quiz[3]}</li>`).join('')}</ul></section>` : ''}<div class="go"><button id="re" class="main">もう一度、別の10問</button></div>`; return; }
    const l = Q[i], o = l.quiz[1].map((t, k) => [Math.random(), t, k]).sort((a, b) => a[0] - b[0]); main.innerHTML = `<h1>復習テスト</h1><p class="lead">全章から10問。まだ正解していない章が出やすくなっています。${best.review ? `最高は${best.review}問です。` : ''}</p><section class="sheet quiz" style="margin-top:16px;max-width:760px"><h2>${i + 1}問目 / 10問</h2><p style="font-size:18px">${l.quiz[0]}</p>${o.map(q => `<button data-r="${q[2]}">${q[1]}</button>`).join('')}<div class="ans" aria-live="polite"></div></section>`; };
  const clk = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 're') return start(); if (b.id === 'nq') { i++; return page(); } if (!b.dataset.r) return; const l = Q[i], a = l.quiz[2], ok = +b.dataset.r === a; main.querySelectorAll('[data-r]').forEach(x => { x.disabled = true; if (+x.dataset.r === a) x.classList.add('yes'); }); if (ok) { done[l.id] = 1; save(); nav('review'); } else { b.classList.add('no'); miss.push(l); }
    main.querySelector('.ans').innerHTML = `<b>${ok ? '正解。' : '違います。'}</b>${l.quiz[3]}<br><button id="nq" class="main" style="margin-top:10px;width:auto">${i < 9 ? '次の問題' : '結果を見る'}</button>`; $('nq').focus(); };
  main.addEventListener('click', clk); clean = () => main.removeEventListener('click', clk); start();
}
// ---------- 資料 ----------
function reference() {
  const U = [['圧力', [['kPa', 1], ['bar', .01], ['水柱 m', .10197], ['psi', .145038]], 20], ['流量', [['L/min', 1], ['m³/h', .06], ['L/s', 1 / 60], ['米gal/min', .264172]], 12], ['熱', [['kW', 1], ['kcal/h', 859.845], ['BTU/h', 3412.14]], 7]], name = id => LESSONS.find(l => l.id === id).t;
  main.innerHTML = `<h1>資料</h1><section class="sheet" style="margin-top:14px"><h2>困ったときの見どころ</h2><table class="stack"><thead><tr><th>症状</th><th>考えられる原因</th><th>どこを見るか</th><th>関係する章</th></tr></thead><tbody>${SYM.map(q => `<tr><td><b>${q[0]}</b></td><td>${q[1]}</td><td>${q[2]}</td><td><a href="#${q[3]}">${name(q[3])}</a></td></tr>`).join('')}</tbody></table></section>
  <section class="sheet" style="margin-top:16px"><h2>単位換算</h2><p class="note">どの欄に入れても、ほかの欄が変わります。</p>${U.map(([n, u, v], i) => `<h3>${n}</h3><div class="uc">${u.map(([t, k], j) => `<label for="u${i}${j}">${t}<input class="txt" type="number" step="any" id="u${i}${j}" data-u="${i}" data-k="${k}" value="${+(v * k).toPrecision(5)}"></label>`).join('')}</div>`).join('')}<h3>ホースの流速</h3><div class="uc"><label for="hq">流量 L/min<input class="txt" type="number" id="hq" value="12"></label><label for="hd">内径 mm<input class="txt" type="number" id="hd" value="18"></label><label>流速<b id="hv" style="display:block;font-size:22px;color:var(--ink);line-height:44px"></b></label></div></section>
  <section class="sheet" style="margin-top:16px"><h2>式のまとめ</h2><table><tbody>${FORM.map(q => `<tr><td>${q[0]}</td><td><b>${q[1]}</b></td><td><a href="#${q[2]}">図で見る</a></td></tr>`).join('')}</tbody></table></section>
  <section class="sheet" style="margin-top:16px"><h2>用語集</h2><input class="txt" id="gs" type="search" placeholder="用語や説明で探す" aria-label="用語を探す"><table class="stack" style="margin-top:8px"><tbody id="gl"></tbody></table></section>`;
  const gl = () => { const q = $('gs').value.trim().toLowerCase(), a = GLOSS.filter(g => (g[0] + g[1]).toLowerCase().includes(q)); $('gl').innerHTML = a.length ? a.map(g => `<tr><td><b>${g[0]}</b></td><td>${g[1]}</td><td><a href="#${g[2]}">${name(g[2])}</a></td></tr>`).join('') : '<tr><td>見つかりません。短い言葉で試してください。</td></tr>'; };
  const hv = () => { const d = +$('hd').value / 1000; $('hv').textContent = d > 0 ? f(+$('hq').value / 6e4 / (Math.PI * d * d / 4), 2) + ' m/s' : '−'; };
  const inp = e => { const d = e.target.dataset; if (d.u) { const b = +e.target.value / +d.k; main.querySelectorAll(`[data-u="${d.u}"]`).forEach(x => { if (x !== e.target) x.value = +(b * +x.dataset.k).toPrecision(5); }); } else if (e.target.id === 'gs') gl(); else hv(); };
  main.addEventListener('input', inp); clean = () => main.removeEventListener('input', inp); gl(); hv();
}
// ---------- 画面の切り替え ----------
function route(first) { clean?.(); clean = null; L = null; const id = location.hash.slice(1), l = LESSONS.find(l => l.id === id); ({ mission, diagnose, reference, review })[id]?.() ?? 0; if (!['mission', 'diagnose', 'reference', 'review'].includes(id)) lesson(l || LESSONS[0]); nav(L ? L.id : id); if (first !== true) { scrollTo(0, 0); main.focus({ preventScroll: true }); } }
const boot = d => { let q = d; if (!q?.done) try { q = JSON.parse(localStorage.getItem(KEY)); } catch { } restore(q); route(true); addEventListener('hashchange', route); requestAnimationFrame(t => { last = t; loop(t); }); };
const hot = self.claude?.hot; hot?.snapshot?.(state); hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
