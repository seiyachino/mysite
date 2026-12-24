// node model.test.js で実行
const assert = require('assert'), M = require('./model.js');
const run = (over, Tb, min, Tc) => {
  const p = { ...M.DEFAULTS, ...over }, s = M.newState(Tb, Tc); let o, h;
  for (let i = 0; i < min * 60; i++) { if (i % 10 === 0) h = M.hydraulics(p, s); o = M.step(p, s, h, 1); if (p.auto) M.autoControl(p, s, o); }
  h = M.hydraulics(p, s); o = M.step(p, s, h, 0); return { p, s, o, h };
};
const show = (n, r) => console.log(n.padEnd(14), 'T', r.o.Tmax.toFixed(1), 'dT', (r.o.Tmax - r.o.Tmin).toFixed(1), 'QL', r.h.QL.toFixed(1), 'QH', r.h.QH.toFixed(1), 'gen', r.o.Qgen | 0, 'bat', r.o.Qbat | 0,
  'ch', r.o.cy.Qch | 0, 'lt', r.o.Qlt | 0, 'ht', r.o.Qht | 0, 'Te/Tc', r.o.cy.Te?.toFixed(1), r.o.cy.Tc?.toFixed(1), 'W', r.o.cy.W | 0, r.o.cy.flags.join(), 'mot', r.s.Tmot.toFixed(0), 'TL', r.s.TL.toFixed(1), r.h.eL.map(e => e[0] + ':' + e[1].toFixed(1)).join(' '));
const sum = e => e.reduce((a, b) => a + b[1], 0), near = (a, b, t, m) => assert(Math.abs(a - b) <= t, `${m}: ${a} vs ${b}`);
const D = { mode: 'drive', power: 25, speed: 100, cabin: 1 };
const cases = {
  '急速充電': run({}, 30, 25), '定常巡航': run({ ...D, pumpL: 60, comp: 3000 }, 30, 300), 'ラジエータ': run({ ...D, x: 0, comp: 0, Tamb: 10, cabin: 0 }, 30, 300),
  '併用': run({ ...D, x: 50 }, 30, 300), '登坂': run({ ...D, power: 90, speed: 60, pumpH: 90 }, 30, 120), '排熱回収': run({ ...D, link: true, y: 0, comp: 0, cabin: 0, Tamb: -10 }, -5, 60),
  '8直列': run({ series: 8 }, 30, 25), 'ポンプ停止': run({ pumpL: 0 }, 30, 10), '自動・冬': run({ ...D, auto: true, Tamb: -10, cabin: 0 }, -10, 120), '自動・充電': run({ auto: true }, 30, 25),
};
for (const k in cases) {
  const r = cases[k], { h, o } = r; show(k, r);
  if (r.p.link) near(h.headL + h.headH, sum(h.eL) + sum(h.eH), .02, k + ' 圧力収支');
  else { if (h.QL) near(h.headL, sum(h.eL), .02, k + ' LT圧力収支'); near(h.headH, sum(h.eH), .02, k + ' HT圧力収支'); }
  if (o.cy.on && !o.cy.flags.includes('highP')) near(o.cy.Qc, o.cy.Qch + o.cy.Qev + o.cy.W * .9, 60, k + ' 冷凍サイクル熱収支');
  assert(r.s.Tm.every(Number.isFinite));
}
for (const k of ['定常巡航', 'ラジエータ', '併用']) { const { o, p } = cases[k]; near(o.Qgen - o.Qbat, 6 * ((o.Tmax + o.Tmin) / 2 - p.Tamb), 60, k + ' 定常熱収支'); near(o.Qbat, o.cy.Qch + o.Qlt, 40, k + ' LT熱収支'); }
assert(cases['8直列'].h.QL < cases['急速充電'].h.QL && cases['ポンプ停止'].h.QL === 0);
let t = Date.now(); for (let i = 0; i < 200; i++) M.hydraulics(cases['併用'].p, cases['併用'].s); console.log('hydraulics ms', (Date.now() - t) / 200);
t = Date.now(); for (let i = 0; i < 500; i++) M.step(cases['併用'].p, cases['併用'].s, cases['併用'].h, 0); console.log('step ms', (Date.now() - t) / 500);
console.log('OK');
