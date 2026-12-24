// node lessons.test.js で実行。全章を操作範囲の端まで動かし、数値の破綻と説明文の数字を確かめる
const assert = require('assert'), M = require('./model.js'), X = require('./lessons.js'), near = (a, b, t, m) => assert(Math.abs(a - b) <= t, `${m}: ${a} (期待 ${b}±${t})`);
const by = id => X.LESSONS.find(l => l.id === id), run = (id, o) => { const l = by(id); return l.calc({ ...l.p, ...o }); };
let n = 0; for (const l of X.LESSONS) {
  const cases = [{}, ...l.tries.map(t => t[1])]; for (const u of l.ui) for (const v of u.opt ? Object.keys(u.opt).map(Number) : [u.a, u.b, (u.a + u.b) / 2]) { cases.push({ [u.k]: v }); for (const w of l.ui) if (w !== u && !w.opt) cases.push({ [u.k]: v, [w.k]: w.a }, { [u.k]: v, [w.k]: w.b }); }
  for (const c of cases) { const p = { ...l.p, ...c }, r = l.calc(p); for (const W of [320, 480, 700, 860]) { const d = l.draw(p, r, W), s = d.s + l.eq(p, r) + JSON.stringify(l.read(p, r)); assert(!/NaN|undefined|Infinity|height="-|width="-/.test(s), `${l.id} ${JSON.stringify(p)} W${W}: ${(s.match(/.{60}(NaN|undefined|Infinity|height="-|width="-).{20}/) || [])[0]}`); n++; } }
  assert(l.quiz[1][l.quiz[2]] && l.lead && l.real && l.deep, l.id);
}
console.log('図の描画', n, '通り');
// 本文で述べた数字の裏取り
near(run('heat', { P: 200 }).Q / run('heat', { P: 100 }).Q, 4, .01, '電力2倍で発熱4倍');
near(run('carry', { Q: 1, V: 10 }).dT, 1.7, .1, '1kWを10L/minで1.7K'); near(12 * run('carry', {}).c * 5, 3.5, .1, '12L/min 5Kで3.5kW');
{ const a = run('loss', { D: 20, Q: 15 }), b = run('loss', { D: 10, Q: 15 }), c = run('loss', { Q: 2, D: 20 }), d = run('loss', { Q: 2, D: 10 }); console.log('内径半分', (b.dp / a.dp).toFixed(1), '層流', (d.dp / c.dp).toFixed(1)); near(d.dp / c.dp, 16, .5, '層流16倍'); assert(b.dp / a.dp > 16 && b.dp / a.dp < 31); }
{ const a = run('pump', { N: 100 }), b = run('pump', { N: 50 }); console.log('回転半分: 流量', (b.Q / a.Q).toFixed(2), '圧力', (b.P / a.P).toFixed(2), '電力', (b.W / a.W).toFixed(3)); near(b.W / a.W, .125, .02, '電力8分の1'); }
{ const k = run('series', { m: 0 }).keq / run('series', { m: 1 }).keq; console.log('直列/並列の抵抗比', k.toFixed(2)); near(k, 6.7, .3, '6〜7分の1'); }
{ const a = run('channel', { H: 2 }), b = run('channel', { H: 1 }), s1 = run('channel', { s: 2 }), s2 = run('channel', { s: 4 }); console.log('流路半分: 圧損', (b.dp / a.dp).toFixed(1), 'h', (b.h / a.h).toFixed(2), '直列2倍', (s2.dp / s1.dp).toFixed(1)); near(b.dp / a.dp, 8.2, 1, '約8倍'); near(b.h / a.h, 2.1, .2, '約2倍'); near(s2.dp / s1.dp, 4.2, .4, '約2乗'); }
for (const o of [{}, { z: 1 }, { Dh: 22 }, { H: 1.5 }, { Q: 30 }, { Dh: 10, z: 1 }, { Dh: 10 }]) { const r = run('uneven', o); console.log('偏流', JSON.stringify(o), r.min.toFixed(2), r.max.toFixed(2)); near(r.q.reduce((a, b) => a + b), o.Q || 16, .01, '流量の合計'); }
assert(run('uneven', { z: 1 }).min > run('uneven', {}).min && run('uneven', { Dh: 22 }).min > run('uneven', {}).min && run('uneven', { Q: 30 }).min < run('uneven', {}).min);
for (const l of ['hx']) for (const m of [0, 1]) { const r = run(l, { mode: m }); near(r.H[40], r.To, .3, '分布と効率の一致'); } assert(run('hx', { mode: 1, UA: 4 }).q > run('hx', { mode: 0, UA: 4 }).q);
assert(!run('tank', by('tank').tries[0][1]).cav && run('tank', by('tank').tries[1][1]).cav && !run('tank', by('tank').tries[2][1]).cav);
near(X.tsat(.35), 3.5, 1.5, '沸点'); near(M.satAt('hv', 5) - M.satAt('hl', 5), 160, 6, '蒸発熱'); console.log('COP', [[5, 48], [5, 68], [-12, 48], [8, 35]].map(q => X.cycleOf(...q).COP.toFixed(2)).join(' '), '切替外気', run('choose', {}).sw, run('choose', { Tw: 35 }).sw);
{ const e = o => { const r = run('uneven', o); return r.max - r.min; }; near(e({ z: 1 }) / e({}), .5, .12, '反対側で偏り約半分'); }
{ const v = T => run('coolant', { T }).mu; console.log('粘度 −15/25', (v(-15) / v(25)).toFixed(1), '濃度40/50 圧損', (run('coolant', { c: 40, T: 25 }).dp / run('coolant', { c: 50, T: 25 }).dp).toFixed(2)); assert(v(-15) / v(25) > 3); for (const T of [-15, 0, 25, 60]) for (const Q of [4, 12, 24]) { let o = 0; for (const c of [30, 40, 50, 60]) { const d = run('coolant', { c, T, Q }).dp; assert(d > o, `濃いほど圧損が増える T${T} Q${Q} c${c}`); o = d; } } }
for (const s of [0, 1, 2]) for (const m of [1, 0]) { const r = run('day', { s, m }), c = {}; for (const q of r.R) c[q.k] = (c[q.k] || 0) + .5; console.log('1日', s, m, '最高', r.max.toFixed(1), 'kWh', r.kWh.toFixed(2), JSON.stringify(c)); }
near(run('htlt', { m: 1, T2: 50, Ta: 35 }).A2 / run('htlt', { m: 1, T2: 65, Ta: 35 }).A2, 2, .01, 'HT水温');
// ミッションは開始時に未達、かつ解がある
const ok = (m, o) => m.goals.map(g => +g[1](X.chargeRun({ ...m.base, ...m.start, ...o }, m.min)).toFixed(2));
const SOL = [{ series: 2, chH: 2, pumpL: 80, comp: 7000 }, { chH: 2, hose: 22, pumpL: 100, comp: 5000, fan: 85, tim: 6 }, { series: 1, chH: 1.5, tim: 6, pumpL: 100, comp: 9000, fan: 100 }];
X.MISSIONS.forEach((m, i) => { const a = ok(m, {}), b = ok(m, SOL[i]); console.log(m.t, '開始', a.join(' '), '解', b.join(' '), '目標', m.goals.map(g => g[2]).join(' ')); assert(m.goals.some((g, j) => a[j] > g[2]), '開始時に達成済み'); assert(m.goals.every((g, j) => b[j] <= g[2]), '解なし'); });
const N = X.chargeRun({}, 15); console.log(X.GAUGE.map(g => g[0]).join(' | ')); console.log('正常', X.GAUGE.map(g => g[1](N).toFixed(2)).join(' ')); for (const q of X.FAULTS) console.log(q[0], X.GAUGE.map(g => g[1](X.chargeRun({}, 15, q[1])).toFixed(2)).join(' '));
for (const g of [...X.GLOSS, ...X.SYM, ...X.FORM]) assert(by(g[g.length - 1]), g[0]); console.log('OK');
