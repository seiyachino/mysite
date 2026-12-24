'use strict';
{
const $ = id => document.getElementById(id), f1 = v => (Math.abs(v) < .05 ? 0 : v).toFixed(1).replace('-', '−'), kw = v => f1(v / 1000), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
// ---------- 操作できる量 ----------
const SPEC = {
  power: ['電池の出力', 0, 250, 5, 'kW'], speed: ['車速', 0, 160, 5, 'km/h'], Tamb: ['外気温', -15, 45, 1, '℃'], cabin: ['室内冷房の負荷', 0, 6, .5, 'kW'],
  pumpL: ['LTポンプ回転', 0, 100, 1, '%', 1], pumpH: ['HTポンプ回転', 0, 100, 1, '%', 1], comp: ['コンプレッサ回転', 0, 9000, 100, 'rpm', 1], fan: ['ファン風量', 0, 100, 1, '%', 1], heater: ['ヒータ出力', 0, 7, .5, 'kW', 1],
  x: ['チラー側の開度', 0, 100, 1, '%', 1], y: ['ラジエータ側の開度', 0, 100, 1, '%', 1], chH: ['流路の高さ', 1, 5, .1, 'mm'], tim: ['放熱材の熱伝導率', .5, 6, .1, 'W/mK'],
  hose: ['ホース内径', 8, 25, 1, 'mm'], conc: ['LLC濃度', 30, 60, 1, '%'], fillL: ['LTタンク液量', 0, 100, 1, '%'], fillH: ['HTタンク液量', 0, 100, 1, '%'],
};
const SER = { 1: '8並列', 2: '2直列×4並列', 4: '4直列×2並列', 8: '8直列' };
const pr = (k, u = 'kPa') => () => f1(-(dpOf(k))) + ' ' + u;
const COMP = {
  battery: ['電池パック', '下面の冷却プレートに冷却水を流して冷やします。直列を増やすと流速と熱伝達は上がりますが、圧損が急に増え、下流のモジュールほど熱くなります。', ['chH', 'tim'], () => [['圧損', pr('battery')()], ['発熱', kw(o.Qgen) + ' kW'], ['冷却水への放熱', kw(o.Qbat) + ' kW'], ['入口 → 出口', f1(o.T.L1) + ' → ' + f1(o.T.L2) + ' ℃'], ['流路の流速', o.plate.V.toFixed(2) + ' m/s'], ['レイノルズ数', reT(o.plate.Re)], ['熱伝達率', Math.round(o.plate.h) + ' W/m²K']]],
  pumpL: ['LTポンプ', '電池側の冷却水を回します。流量を増やすと電池は冷えますが、圧損は流量のおよそ2乗で増えます。', ['pumpL'], () => pumpR('L')],
  pumpH: ['HTポンプ', 'インバータとモータ側の冷却水を回します。', ['pumpH'], () => pumpR('H')],
  resL: ['LTリザーバタンク', '冷却水の膨張を吸収し、エアを抜き、ポンプ入口の圧力を保ちます。20%を切るとエアを吸って揚程が落ちます。', ['fillL'], () => [['水温', f1(o.T.L0) + ' ℃'], ['圧損', pr('resL')()]]],
  resH: ['HTリザーバタンク', '駆動系側のタンクです。20%を切るとエアを吸って揚程が落ちます。', ['fillH'], () => [['水温', f1(o.T.H0) + ' ℃'], ['圧損', pr('resH')()]]],
  heater: ['水加熱ヒータ', '寒いときに冷却水を温め、電池を昇温します。', ['heater'], () => [['圧損', pr('heater')()], ['入口 → 出口', f1(o.T.L0) + ' → ' + f1(o.T.L1) + ' ℃']]],
  valve3: ['三方弁', '電池から戻った水を、チラーとLTラジエータに振り分けます。両方に分けると並列になり、圧損は下がります。', ['x'], () => [['チラー側流量', f1(hy.QL * hy.sL) + ' L/min'], ['ラジエータ側流量', f1(hy.QL * (1 - hy.sL)) + ' L/min'], ['並列部の圧損', pr('branchL')()]]],
  thermo: ['HT三方弁', '水温に応じて、HTラジエータを通すかバイパスするかを切り替えます。', ['y'], () => [['ラジエータ側流量', f1(hy.QH * hy.sH) + ' L/min'], ['バイパス流量', f1(hy.QH * (1 - hy.sH)) + ' L/min'], ['並列部の圧損', pr('branchH')()]]],
  v4: ['四方弁', '独立ではLTとHTが別々に回ります。直結にすると1本の回路になり、モータの排熱で電池を温められます。', [], () => [['接続', p.link ? 'LT・HT直結' : 'LT・HT独立'], ['圧損 LT側', pr('v4L')()], ['圧損 HT側', pr('v4H')()]]],
  chiller: ['チラー', '冷媒が蒸発する熱で冷却水を冷やす熱交換器。外気より低い水温にできます。', ['x'], () => [['冷却能力', kw(o.cy.Qch) + ' kW'], ['流量', f1(hy.QL * hy.sL) + ' L/min'], ['圧損', hy.sL ? pr('branchL')() : '流れなし'], ['水 入口 → 出口', f1(o.T.L3) + ' → ' + f1(o.T.Lch) + ' ℃']]],
  radL: ['LTラジエータ', '走行風とファンで電池側の水を冷やします。外気が水温より高いと、逆に温めてしまいます。', ['x', 'fan'], () => [['放熱', kw(o.Qlt) + ' kW'], ['流量', f1(hy.QL * (1 - hy.sL)) + ' L/min'], ['圧損', hy.sL < 1 ? pr('branchL')() : '流れなし']]],
  radH: ['HTラジエータ', 'モータとインバータの熱を外気へ捨てます。コンデンサの後ろにあるため、冷凍サイクルが働くと吸い込む空気が熱くなります。', ['y', 'fan'], () => [['放熱', kw(o.Qht) + ' kW'], ['吸込み空気', f1(o.T.a2) + ' ℃'], ['流量', f1(hy.QH * hy.sH) + ' L/min'], ['圧損', hy.sH ? pr('branchH')() : '流れなし']]],
  cond: ['コンデンサ', '高温高圧の冷媒を外気で冷やして液に戻します。風量が足りないと高圧が上がり、コンプレッサの電力が増えます。', ['fan'], () => [['放熱', kw(o.Qcond) + ' kW'], ['凝縮温度', o.cy.on ? f1(o.cy.Tc) + ' ℃' : '停止中'], ['吸込み空気', f1(o.T.a1) + ' ℃']]],
  comp: ['コンプレッサ', '冷媒を圧縮して循環させます。回転を上げるほど冷えますが、効率は下がります。', ['comp'], () => o.cy.on ? [['電力', kw(o.cy.W) + ' kW'], ['成績係数 COP', ((o.cy.Qch + o.cy.Qev) / o.cy.W).toFixed(2)], ['吸入 → 吐出', (o.cy.Pe / 1000).toFixed(2) + ' → ' + (o.cy.Pc / 1000).toFixed(2) + ' MPa'], ['圧縮比', o.cy.PR.toFixed(1)], ['冷媒流量', (o.cy.m * 3600).toFixed(0) + ' kg/h']] : [['状態', '停止中']]],
  evap: ['室内エバポレータ', '室内の冷房。チラーと冷媒を取り合うので、負荷が増えると電池へ回せる冷却能力が減ります。', ['cabin'], () => [['冷房能力', kw(o.cy.Qev) + ' kW']]],
  exv: ['チラー用膨張弁', '冷媒を減圧して低温にします。閉じるとチラーは冷えません。', [], () => [['状態', p.exv ? '開' : '閉'], ['蒸発温度', o.cy.on && p.exv ? f1(o.cy.Te) + ' ℃' : '−']]],
  fan: ['ファン', '前面の3つの熱交換器に風を通します。', ['fan'], () => [['風速', f1(o.air.v) + ' m/s'], ['電力', Math.round(o.air.W) + ' W'], ['出口空気', f1(o.T.a3) + ' ℃']]],
  inverter: ['インバータ', '出力の2.5%が熱になる想定です。', ['pumpH'], () => [['発熱', kw(o.Ginv) + ' kW'], ['温度', f1(s.Tinv) + ' ℃'], ['圧損', pr('inverter')()]]],
  motor: ['モータ', '出力の5.5%が熱になる想定です。', ['pumpH'], () => [['発熱', kw(o.Gmot) + ' kW'], ['温度', f1(s.Tmot) + ' ℃'], ['圧損', pr('motor')()]]],
  hose: ['配管と冷却水', '細いホースと濃いLLCは圧損を増やします。水温が低いほど粘度が上がり、さらに流れにくくなります。', ['hose', 'conc'], () => [['LT配管の圧損', f1(-(dpOf('hoseL1') + dpOf('hoseL2'))) + ' kPa'], ['HT配管の圧損', f1(-(dpOf('hoseH1') + dpOf('hoseH2'))) + ' kPa'], ['LT流速', o.hose.V.toFixed(2) + ' m/s'], ['レイノルズ数 LT', reT(o.hose.Re)], ['粘度 LT', (llc('mu', p.conc, s.TL) * 1000).toFixed(1) + ' mPa·s']]],
};
const reT = r => Math.round(r) + (r < 2300 ? '(層流)' : r < 4000 ? '(遷移)' : '(乱流)');
const pumpR = z => [['流量', f1(hy['Q' + z]) + ' L/min'], ['吐出圧(揚程)', f1(hy['head' + z]) + ' kPa'], ['電力', Math.round(hy['W' + z]) + ' W']];
const NAME = { hoseL1: '配管(往き)', hoseL2: '配管(戻り)', hoseH1: '配管(往き)', hoseH2: '配管(戻り)', v4L: '四方弁', v4H: '四方弁', branchH: '', branchL: '' };
const LINK = { hoseL1: 'hose', hoseL2: 'hose', hoseH1: 'hose', hoseH2: 'hose', v4L: 'v4', v4H: 'v4', branchL: 'valve3', branchH: 'thermo' };
const nm = k => k === 'branchL' ? (hy.sL >= 1 ? 'チラー+三方弁' : hy.sL <= 0 ? 'LTラジ+三方弁' : 'チラー∥LTラジ') : k === 'branchH' ? (hy.sH >= 1 ? 'HTラジ+三方弁' : hy.sH <= 0 ? 'バイパス+弁' : 'HTラジ∥バイパス') : NAME[k] || COMP[k][0];

// ---------- シナリオと流路 ----------
const D = DEFAULTS, SCEN = {
  '夏の急速充電': [{ ...D }, 32, 32], '高速巡航': [{ ...D, mode: 'drive', power: 25, speed: 100, Tamb: 25, x: 0, comp: 2500, exv: false, pumpL: 60, pumpH: 40, fan: 30 }, 30, 32],
  '夏の登坂': [{ ...D, mode: 'drive', power: 90, speed: 60, comp: 5000, pumpH: 80, cabin: 2 }, 34, 42], '冬の始動': [{ ...D, mode: 'drive', power: 25, speed: 60, Tamb: -10, comp: 0, cabin: 0, fan: 0, exv: false, link: true, y: 0, pumpL: 70, pumpH: 50 }, -5, -5],
};
const ac = () => p.cabin ? Math.min(Math.max(p.comp, 2000), 3000) : 0;
const MODES = {
  'チラー冷却': () => ({ link: false, x: 100, exv: true, comp: Math.max(p.comp, 5000), fan: Math.max(p.fan, 60), heater: 0, y: 100 }),
  'ラジエータ冷却': () => ({ link: false, x: 0, exv: false, comp: ac(), fan: Math.max(p.fan, 60), heater: 0, y: 100 }),
  '併用': () => ({ link: false, x: 50, exv: true, comp: Math.max(p.comp, 5000), fan: Math.max(p.fan, 60), heater: 0, y: 100 }),
  '排熱で暖機': () => ({ link: true, x: 100, y: 0, exv: false, comp: ac(), heater: 0, pumpL: Math.max(p.pumpL, 50), pumpH: Math.max(p.pumpH, 50) }),
  'ヒータ暖機': () => ({ link: false, x: 100, exv: false, comp: ac(), heater: 5, pumpL: Math.max(p.pumpL, 60) }),
};
const modeNow = () => p.link ? '排熱で暖機' : p.heater > 0 ? 'ヒータ暖機' : p.x <= 1 ? 'ラジエータ冷却' : p.x < 99 ? '併用' : p.exv && p.comp >= 500 ? 'チラー冷却' : '';

// ---------- 状態 ----------
let p = { ...D }, s = newState(32), hy, o, sel = 'battery', paint = '温度', rate = 10, hist = [], tick = 0, base = null, scen = '夏の急速充電'; const undo = [];
const dpOf = k => { const e = [...hy.eL, ...hy.eH].find(e => e[0] === k); return e ? e[1] : 0; };
const evalNow = () => { hy = hydraulics(p, s); o = step(p, s, hy, 0); o.Qcond = o.cy.Qc; };
const mark = () => { undo.push(JSON.stringify([p, scen])); if (undo.length > 60) undo.shift(); $('undo').disabled = false; };
const put = (k, v) => { const c = SPEC[k]; v = Math.round(clamp(v, c[1], c[2]) / c[3]) * c[3]; p[k] = +v.toFixed(2); if (c[5]) p.auto = false; dirty = true; };
let dirty = true;
function advance(sec) {
  let n = 0; while (sec > 0) { const dt = Math.min(1, sec); if (n++ % 10 === 0) hy = hydraulics(p, s); const r = step(p, s, hy, dt); if (p.auto) autoControl(p, s, r); sec -= dt;
    if (s.t - (hist.at(-1)?.[0] ?? -99) >= 5) { hist.push([s.t, r.Tmax, r.T.L0, r.T.H0]); if (hist.length > 1600) hist.splice(0, 400); } }
}
function load(name) { const [q, a, b] = SCEN[name]; p = { ...q }; s = newState(a, b); hist = []; scen = name; dirty = true; }

// ---------- 色 ----------
const mix = (st, v) => { v = clamp(v, st[0][0], st.at(-1)[0]); const i = Math.max(1, st.findIndex(q => q[0] >= v)), [a, A] = st[i - 1], [b, B] = st[i], t = (v - a) / (b - a); return 'rgb(' + A.map((c, j) => Math.round(lerp(c, B[j], t))) + ')'; };
const TS = [[-10, [20, 60, 170]], [10, [47, 128, 222]], [28, [140, 158, 170]], [45, [233, 120, 45]], [70, [200, 24, 20]]], PS = [[0, [190, 160, 220]], [85, [62, 20, 112]]], RS = [[0, [130, 190, 190]], [2500, [0, 78, 86]]];
const tc = t => mix(TS, t), pc = v => mix(PS, v), rc = v => mix(RS, v);

// ---------- 回路図 ----------
const PIPE = [ // id, 点列, 流量, 温度, 圧力ノード(要素の出口)
  ['La', '290,670 372,670', () => hy.QL, 'L4', 'branchL'], ['Lb', '408,670 485,670', () => hy.QL, 'L0', 'resL'], ['Lc', '540,670 612,670', () => hy.QL, 'L0', 'pumpL'],
  ['Ld', '680,670 890,670', () => hy.QL, 'L1', 'heater'], ['Le', '890,500 800,500 800,362', () => hy.QL, 'L2', 'battery'], ['Lf', '778,340 740,340 740,500 642,500', () => hy.QL, 'L3', '4L'],
  ['Lg', '600,500 528,500', () => hy.QL * hy.sL, 'L3', '4L'], ['Lh', '412,500 290,500 290,670', () => hy.QL * hy.sL, 'Lch', 'branchL'],
  ['Li', '620,520 620,590 200,590', () => hy.QL * (1 - hy.sL), 'L3', '4L'], ['Lj', '200,632 230,632 230,670 290,670', () => hy.QL * (1 - hy.sL), 'Lrad', 'branchL'],
  ['Ha', '200,130 240,130 240,80 320,80', () => hy.QH * hy.sH, 'Hrad', 'branchH'], ['Hb', '320,80 402,80', () => hy.QH, 'H4', 'branchH'], ['Hc', '438,80 525,80', () => hy.QH, 'H0', 'resH'],
  ['Hd', '580,80 660,80', () => hy.QH, 'H0', 'pumpH'], ['He', '750,80 835,80', () => hy.QH, 'H1', 'inverter'], ['Hf', '905,80 1000,80 1000,340 822,340', () => hy.QH, 'H2', 'motor'],
  ['Hg', '800,318 800,220 342,220', () => hy.QH, 'H3', '4H'], ['Hh', '298,220 240,220 240,175 200,175', () => hy.QH * hy.sH, 'H3', '4H'], ['Hi', '320,198 320,80', () => hy.QH * (1 - hy.sH), 'H3', 'branchH'],
  ['Ra', '600,300 230,300 230,328 200,328', 'on', 'hot', 1], ['Rb', '200,375 290,375', 'on', 'liq', 1], ['Rc', '290,375 330,375', 'ev', 'liq', 1], ['Rd', '360,375 412,375', 'ev', 'cold', 0], ['Re', '528,375 600,375', 'ev', 'gas', 0],
  ['Rf', '290,375 290,432 330,432', 'ch', 'liq', 1], ['Rg', '360,432 435,432 435,472', 'ch', 'cold', 0], ['Rh', '505,472 505,432 600,432 600,375', 'ch', 'gas', 0], ['Ri', '600,375 600,330', 'on', 'gas', 0],
];
const pipe = (id, pts, ref) => `<g class="${ref ? 'ref' : ''}" data-c="${ref ? 'comp' : 'hose'}"><polyline class="cas" points="${pts}"/><polyline class="pip" id="p${id}" points="${pts}"/><polyline class="dsh" id="d${id}" points="${pts}"/></g>`;
const T = (x, y, t, c = '', id = '') => `<text x="${x}" y="${y}" class="${c}"${id ? ` id="${id}"` : ''}>${t}</text>`;
const comp = (id, x, y, body, k) => `<g data-c="${id}"${k ? ` data-k="${k}" role="slider"` : ' role="button"'} tabindex="0" aria-label="${COMP[id][0]}" transform="translate(${x} ${y})">${body}</g>`;
const gauge = (k, r) => `<circle class="trk" r="${r}" pathLength="360" stroke-dasharray="270 90" transform="rotate(135)"/><circle class="arc" id="g${k}" r="${r}" pathLength="360" stroke-dasharray="0 360" transform="rotate(135)"/>`;
const pumpI = (id, x, y) => comp(id, x, y, `<circle r="40" fill="transparent"/>${gauge(id, 36)}<circle class="body" r="27"/><g id="r${id}"><path class="solid" d="M0-20C9-13 9-5 0 0C10-3 16 3 17 11C8 16 2 10 0 0C-1 10-8 15-17 11C-16 2-10-3 0 0C-9-5-9-13 0-20Z"/></g>`, id);
const fins = (w, h) => { let d = ''; for (let x = 8; x < w; x += 9) d += `M${x} 4V${h - 4}`; return `<path d="${d}" stroke="var(--line)" stroke-width="2"/>`; };
const rad = (id, y, h) => comp(id, 60, y, `<rect class="body" width="140" height="${h}" rx="3"/>${fins(140, h)}<rect x="6" y="${h / 2 - 25}" width="128" height="50" rx="3" fill="var(--metal)"/>${T(70, h / 2 - 5, COMP[id][0], 'n c')}${T(70, h / 2 + 15, '', 'c', 't' + id)}`);
const tank = (id, x, y, k) => comp(id, x, y, `<rect x="-30" y="-58" width="60" height="98" fill="transparent"/><path class="body" d="M-26-34H-9V-44H9V-34H26V26Q26 32 20 32H-20Q-26 32-26 26Z"/><rect class="solid" x="-13" y="-52" width="26" height="9" rx="2"/><rect id="l${id}" x="-23" width="46" fill="#2f80de"/><path d="M26-20h-8M26-2h-8M26 16h-8" class="ico" stroke-width="1.5"/>`, k);
const v3 = (id, x, y, k) => comp(id, x, y, `${gauge(id, 31)}<circle class="body" r="22"/><g id="n${id}"></g>`, k);
function drawDia() {
  const mods = [...Array(8)].map((_, i) => `<g id="m${i}"><rect width="58" height="78" rx="4" stroke="var(--ink)" stroke-width="1.5"/><text x="29" y="32" class="c" style="fill:#fff;font-weight:700;font-size:18px;stroke:rgba(0,0,0,.45);stroke-width:3px;paint-order:stroke"></text></g>`).join('');
  $('dia').innerHTML = `<rect class="zone" x="222" y="14" width="796" height="234" rx="6"/><rect class="zone" x="222" y="266" width="500" height="190" rx="6"/><path class="zone" d="M228 474H1210Q1216 474 1216 480V754Q1216 760 1210 760H228Q222 760 222 754V480Q222 474 228 474Z"/>
  ${T(1006, 34, 'HT回路(駆動系)', 'n e')}${T(712, 446, '冷凍サイクル', 'n e')}${T(1206, 751, 'LT回路(電池)', 'n e')}
  <path id="air" d="M72 768V50H188V768Z" fill="light-dark(#cfe0ea,#2b3a44)"/><path id="aird" d="M95 768V70M130 768V70M165 768V70" class="dsh" style="stroke:light-dark(#7f9fb2,#7a96a6)"/>
  ${PIPE.map(q => pipe(q[0], q[1], q[0][0] === 'R')).join('')}
  ${comp('fan', 130, 48, `<circle r="44" fill="transparent"/>${gauge('fan', 40)}<circle class="body" r="32"/><g id="rfan"><path class="solid" d="M0 0C-10-8-9-24 2-27C10-20 8-8 0 0C8-10 24-9 27 2C20 10 8 8 0 0C10 8 9 24-2 27C-10 20-8 8 0 0C-8 10-24 9-27-2C-20-10-8-8 0 0Z"/></g>`, 'fan')}
  ${rad('radH', 108, 88)}${rad('cond', 308, 88)}${rad('radL', 568, 88)}
  ${T(130, 716, '', 'c n', 'a0')}${T(130, 486, '', 'c', 'a1')}${T(130, 256, '', 'c', 'a2')}
  ${tank('resH', 420, 80, 'fillH')}${T(420, 134, 'リザタン', 'n c')}${T(420, 154, '', 'c', 'tresH')}
  ${pumpI('pumpH', 552, 80)}${T(552, 142, 'HTポンプ', 'n c')}${T(552, 162, '', 'c', 'tpumpH')}${T(552, 181, '', 'c m', 'upumpH')}
  ${comp('inverter', 660, 46, `<rect class="body" width="90" height="68" rx="4"/><path class="ico" d="M14 50L76 16M18 22h16M18 29h16M54 46q5-9 10 0t10 0"/>`)}${T(705, 136, 'インバータ', 'n c')}${T(705, 156, '', 'c', 'tinverter')}${T(705, 175, '', 'c m', 'uinverter')}
  ${comp('motor', 870, 80, `<path class="solid" d="M-30 34h60v8h-60z"/><circle class="body" r="36"/><circle class="ico" r="25" stroke-dasharray="8 5"/>${T(0, 7, 'M', 'n c')}`)}${T(870, 142, 'モータ', 'n c')}${T(870, 162, '', 'c', 'tmotor')}${T(870, 181, '', 'c m', 'umotor')}
  ${v3('thermo', 320, 220, 'y')}${T(352, 184, 'HT三方弁', 'n')}${T(352, 203, '', '', 'tthermo')}
  ${comp('comp', 600, 300, `<circle r="40" fill="transparent"/>${gauge('comp', 36)}<circle class="body" r="27"/><path class="ico" d="M-20-15L20-7M-20 15L20 7"/>`, 'comp')}${T(645, 318, 'コンプ', 'n')}${T(645, 338, '', '', 'tcomp')}${T(645, 357, '', 'm', 'ucomp')}
  ${comp('evap', 412, 346, `<rect class="body" width="116" height="56" rx="4"/>${T(58, 24, '室内エバポ', 'n c')}${T(58, 44, '', 'c', 'tevap')}`, 'cabin')}
  <g transform="translate(345 375)"><path class="body" d="M-15-10L15 10V-10L-15 10Z"/></g>
  ${comp('exv', 345, 432, `<rect x="-24" y="-20" width="48" height="40" fill="transparent"/><path class="body" id="exvb" d="M-15-10L15 10V-10L-15 10Z"/>`)}${T(345, 409, '膨張弁', 'c m')}
  ${comp('chiller', 412, 472, `<rect class="body" width="116" height="58" rx="4"/>${T(58, 25, 'チラー', 'n c')}${T(58, 46, '', 'c', 'tchiller')}`)}${T(470, 552, '', 'c m', 'uchiller')}
  ${v3('valve3', 620, 500, 'x')}${T(655, 536, '三方弁', 'n')}${T(655, 555, '', '', 'tvalve3')}
  ${comp('v4', 800, 340, `<circle class="body" r="28"/><g id="nv4"></g>`)}${T(836, 372, '四方弁', 'n')}${T(836, 392, '', '', 'tv4')}
  ${tank('resL', 390, 670, 'fillL')}${T(390, 724, 'リザタン', 'n c')}${T(390, 744, '', 'c', 'tresL')}
  ${pumpI('pumpL', 512, 670)}${T(512, 731, 'LTポンプ', 'n c')}${T(512, 750, '', 'c', 'tpumpL')}${T(512, 624, '', 'c m', 'upumpL')}
  ${comp('heater', 612, 645, `<rect class="body" width="68" height="50" rx="4"/><path class="ico" id="hz" d="M8 25h7l5-13 9 26 9-26 9 26 5-13h8"/>`, 'heater')}${T(646, 724, 'ヒータ', 'n c')}${T(646, 744, '', 'c', 'theater')}
  <g data-c="battery" tabindex="0" role="button" aria-label="電池パック"><rect class="body" x="868" y="450" width="336" height="272" rx="10"/><g id="hdr"></g><g id="str"></g>${mods}</g>${T(1204, 420, '電池パック', 'n e')}${T(1204, 441, '', 'e', 'tbattery')}
  <g id="sec" data-c="battery" data-k="chH" role="slider" tabindex="0" aria-label="冷却プレート流路の高さ"></g>`;
  layoutPack();
}
let packKey = '';
function layoutPack() { // モジュールの並びと、プレート内の流路
  if (packKey === p.series + '') return; packKey = p.series + '';
  const X = i => 896 + (i >> 1) * 75, Y = i => i % 2 ? 484 : 590, S = p.series, mv = (i, x, y) => $('m' + i).setAttribute('transform', `translate(${x} ${y})`);
  // 位置 c列・r行(0=下)。流れ順 k に対し配置を決める
  const pos = {}; const strands = [];
  if (S === 1) for (let c = 0; c < 4; c++) for (const r of [0, 1]) { const i = c * 2 + r; pos[i] = [c, r]; const x = 896 + c * 75, y = (r ? 484 : 590) + 58; strands.push(`${x - 9},698 ${x - 9},${y} ${x + 66 - 2},${y} ${x + 66 - 2},472`); }
  else { const P = 8 / S, cols = S / 2;
    for (let j = 0; j < P; j++) { let d = '';
      for (let c = 0; c < cols; c++) { const col = j * cols + c, x = 896 + col * 75 + 29, up = c % 2 === 0;
        for (const n of [0, 1]) pos[(c * 2 + n) * P + j] = [col, up ? n : 1 - n];
        d += up ? (c ? '' : `${x},698 `) + `${x},476 ` : `${x},476 ${x},686 `; if (c < cols - 1) d += up ? `${x + 75},476 ` : `${x + 75},686 `; }
      if (cols > 1) { const x = 896 + (j * cols + cols - 1) * 75 + 67; d += `${x},686 ${x},472`; } else d = d.replace(/476 $/, '472');
      strands.push(d.trim()); } }
  for (let i = 0; i < 8; i++) mv(i, 896 + pos[i][0] * 75, pos[i][1] ? 484 : 590);
  const line = (id, d) => `<polyline class="pip" id="${id}" points="${d}" style="stroke-width:9"/><polyline class="dsh" data-s="${id[0]}" points="${d}" style="stroke-width:3"/>`;
  $('hdr').innerHTML = line('hin', '868,670 878,670 878,704 ' + strands.map(q => +q.split(',')[0]).at(-1) + ',704') + line('jout', strands.map(q => +q.split(' ').at(-1).split(',')[0]).at(-1) + ',466 878,466 878,500 868,500');
  $('str').innerHTML = strands.map((q, i) => line('k' + i, q)).join('');
  for (let i = 0; i < 8; i++) { // 流路はモジュールの下を通る。モジュール内は点線で示す
    const r = $('m' + i).querySelector('rect'); r.setAttribute('height', 90); r.setAttribute('width', 58); }
}
const dir = (a, on) => { const r = a * Math.PI / 180; return `<path class="${on ? 'solid' : ''}" d="M0 0L${Math.cos(r + 1.6) * 6} ${Math.sin(r + 1.6) * 6}L${Math.cos(r) * 19} ${Math.sin(r) * 19}L${Math.cos(r - 1.6) * 6} ${Math.sin(r - 1.6) * 6}Z" fill="var(--off)"/>`; };
const vel = {}, off = {};
function paintDia() {
  layoutPack(); const temp = paint === '温度', c = o.cy, N = nodes();
  const RT = c.on ? { hot: c.Tc + Math.max(0, c.h2 - satAt('hv', c.Tc)) / 1.25, liq: c.Tc - 5, cold: c.Te, gas: c.Te + 5 } : null;
  const show = (id, q, col) => { $('p' + id).style.stroke = q > .05 ? col : 'var(--off)'; $('d' + id).style.display = q > .05 ? '' : 'none'; vel['d' + id] = q; };
  for (const [id, , q, t, n] of PIPE) {
    if (id[0] === 'R') { const on = c.on && (q === 'on' || (q === 'ev' ? c.Qev : c.Qch) > 1); show(id, on ? 8 * c.duty + p.comp / 1500 : 0, on ? temp ? tc(RT[t]) : rc(n ? c.Pc : c.Pe) : ''); }
    else show(id, q(), temp ? tc(o.T[t]) : pc(N[n]));
  }
  const live = hy.QL > .05, S = p.series, kc = live ? temp ? tc((o.T.L1 + o.T.L2) / 2) : pc((N.heater + N.battery) / 2) : 'var(--off)';
  $('hin').style.stroke = live ? temp ? tc(o.T.L1) : pc(N.heater) : 'var(--off)'; $('jout').style.stroke = live ? temp ? tc(o.T.L2) : pc(N.battery) : 'var(--off)';
  $('str').querySelectorAll('.pip').forEach(e => e.style.stroke = kc); $('dia').querySelectorAll('[data-s]').forEach(e => e.style.display = live ? '' : 'none');
  for (let i = 0; i < 8; i++) { const g = $('m' + i), r = g.firstChild, x = g.lastChild; r.style.fill = tc(s.Tm[i]); r.style.fillOpacity = .9; x.textContent = f1(s.Tm[i]); }
  const g = (id, v) => $('g' + id).setAttribute('stroke-dasharray', v * 270 + ' 360');
  g('pumpL', p.pumpL / 100); g('pumpH', p.pumpH / 100); g('comp', p.comp / 9000); g('fan', p.fan / 100); g('valve3', p.x / 100); g('thermo', p.y / 100);
  for (const [id, v] of [['resL', p.fillL], ['resH', p.fillH]]) { const e = $('l' + id), h = v / 100 * 58; e.setAttribute('y', 29 - h); e.setAttribute('height', h); }
  $('nvalve3').innerHTML = dir(0, false) + dir(180, p.x >= 2) + dir(90, p.x <= 98); $('nthermo').innerHTML = dir(0, false) + dir(180, p.y >= 2) + dir(270, p.y <= 98);
  $('nv4').innerHTML = p.link ? '<path class="ico" stroke-width="5" d="M0 25V6M0-6V-25M25 0H-25"/>' : '<path class="ico" stroke-width="5" d="M0 25Q-2 2-25 0M0-25Q2-2 25 0"/>';
  $('hz').style.stroke = p.heater ? 'var(--red)' : ''; $('exvb').style.fill = p.exv ? 'var(--ink)' : '';
  const dp = k => '−' + f1(dpOf(k)) + ' kPa', t = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  t('a0', '外気 ' + p.Tamb + '℃'); t('a1', '風 ' + f1(o.T.a1) + '℃'); t('a2', '風 ' + f1(o.T.a2) + '℃');
  t('tradL', hy.sL < 1 && live ? `${kw(o.Qlt)}kW ${dp('branchL')}` : '流れなし'); t('tradH', hy.sH > 0 && hy.QH > .05 ? `${kw(o.Qht)}kW ${dp('branchH')}` : '流れなし'); t('tcond', c.on ? `${kw(c.Qc)} kW` : '停止');
  t('tresL', `${f1(o.T.L0)}℃`); t('tresH', `${f1(o.T.H0)}℃`);
  t('tpumpL', `+${f1(hy.headL)} kPa`); t('tpumpH', `+${f1(hy.headH)} kPa`); t('upumpL', `${f1(hy.QL)} L/min`); t('upumpH', `${f1(hy.QH)} L/min`);
  t('tinverter', dp('inverter')); t('uinverter', f1(s.Tinv) + '℃'); t('tmotor', dp('motor')); t('umotor', f1(s.Tmot) + '℃'); t('theater', p.heater ? `${p.heater}kW ${dp('heater')}` : dp('heater'));
  t('tthermo', p.y >= 99 ? 'ラジエータへ' : p.y <= 1 ? 'バイパス' : `ラジ ${Math.round(p.y)}%`); t('tvalve3', p.x >= 99 ? 'チラーへ' : p.x <= 1 ? 'ラジへ' : `チラー${Math.round(p.x)}%`);
  t('tcomp', p.comp >= 500 ? Math.round(p.comp) + 'rpm' : '停止'); t('ucomp', c.on ? kw(c.W) + ' kW' : ''); t('tevap', kw(c.Qev) + ' kW'); t('tchiller', kw(c.Qch) + ' kW'); t('uchiller', hy.sL > 0 && live ? dp('branchL') : '流れなし');
  t('tv4', p.link ? 'LT・HT直結' : 'LT・HT独立'); t('tbattery', `${SER[S]}  ${dp('battery')}  発熱 ${kw(o.Qgen)} kW`);
  section();
  document.querySelectorAll('#dia [data-c]').forEach(e => e.classList.toggle('on', e.dataset.c === sel && e.id !== 'sec'));
  document.querySelectorAll('#dia [data-k]').forEach(e => { const k = e.dataset.k, q = SPEC[k]; for (const [a, v] of [['min', q[1]], ['max', q[2]], ['now', p[k]], ['text', p[k] + q[4]]]) e.setAttribute('aria-value' + a, v); });
}
function section() { // 冷却プレート流路の断面(高さをドラッグ)
  const h = p.chH * 15, y = 178, col = hy.QL > .05 ? tc((o.T.L1 + o.T.L2) / 2) : 'var(--off)', n = Math.max(1, Math.round(p.chH * 1.3)), arrows = [...Array(n)].map((_, i) => { const yy = y + h * (i + .5) / n, u = 1 - (2 * (i + .5) / n - 1) ** 2, L = 12 + 70 * Math.min(1, o.plate.V * 2.2) * (n > 1 ? .4 + .6 * u : 1); return `<path d="M1052 ${yy}h${L}m-6-4l6 4l-6 4" fill="none" stroke="#fff" stroke-width="2.5"/>`; }).join('');
  const html = `<rect x="1024" y="20" width="204" height="352" fill="transparent"/>${T(1036, 34, 'プレート流路の断面', 'n')}${T(1036, 54, '上下にドラッグ', 'm')}
  <rect x="1036" y="68" width="180" height="86" fill="${tc(o.Tmax)}" stroke="var(--ink)" stroke-width="1.5"/><text x="1126" y="117" class="c" style="fill:#fff;font-weight:700">セル</text>
  <rect x="1036" y="154" width="180" height="12" fill="var(--off)"/><rect x="1036" y="166" width="180" height="${h + 24}" fill="var(--metal)" stroke="var(--ink)" stroke-width="1.5"/>
  <rect x="1046" y="${y}" width="160" height="${h}" fill="${col}"/>${hy.QL > .05 ? arrows : ''}
  <rect x="1106" y="${y + h - 3}" width="40" height="7" rx="3" fill="var(--sheet)" stroke="var(--ink)" stroke-width="2"/>
  ${T(1036, y + h + 36, `高さ ${f1(p.chH)} mm`, 'n')}${T(1036, y + h + 56, `流速 ${o.plate.V.toFixed(2)} m/s`)}${T(1036, y + h + 76, `h ${Math.round(o.plate.h)} W/m²K`)}`;
  if ($('sec')._h !== html) $('sec').innerHTML = $('sec')._h = html;
}
function seq() { // 流れる順の [要素, 圧力変化]
  const L = hy.eL.map(e => [e[0], -e[1]]), H = hy.eH.map(e => [e[0], -e[1]]), pl = ['pumpL', hy.headL], ph = ['pumpH', hy.headH];
  return p.link ? [[pl, ...L.slice(0, 4), ...H.slice(4), ph, ...H.slice(0, 4), ...L.slice(4)]] : [[pl, ...L], [ph, ...H]];
}
function nodes() { const N = {}; for (const q of seq()) { let P = 0; for (const [k, d] of q) N[k] = P += d; } N['4L'] = p.link ? N.v4H : N.v4L; N['4H'] = p.link ? N.v4L : N.v4H; return N; }

// ---------- 数値と説明 ----------
function kpis() {
  const k = [['電池の最高温度', o.Tmax, '℃'], ['モジュール間の温度差', o.Tmax - o.Tmin, 'K'], ['電池の冷却水流量', hy.QL, 'L/min'], ['LT回路の全圧損', hy.eL.reduce((a, b) => a + b[1], 0), 'kPa'], ['電池の放熱', o.Qbat / 1000, 'kW'], ['補機の消費電力', o.Waux / 1000, 'kW']];
  const rise = (o.Qgen - o.Qbat - 6 * ((o.Tmax + o.Tmin) / 2 - p.Tamb)) / 400e3 * 60;
  $('kpi').innerHTML = k.map(([n, v, u], i) => `<div class="${!i && o.Tmax > 45 ? 'hot' : ''}"><span>${n}</span><b>${f1(v)}<i>${u}</i></b><em>${base ? '基準比 ' + (v - base[i] >= .05 ? '+' : '') + f1(v - base[i]) : !i ? (Math.abs(rise) < .02 ? 'ほぼ一定' : `毎分 ${rise > 0 ? '+' : '−'}${Math.abs(rise).toFixed(2)}℃`) : ''}</em></div>`).join('');
  kpis.v = k.map(q => q[1]);
}
function words() {
  const L = ['リザタン', 'LTポンプ', p.heater ? 'ヒータ(加熱中)' : 'ヒータ(素通り)', '電池'], a = hy.sL >= 1 ? 'チラー' : hy.sL <= 0 ? 'LTラジエータ' : `チラー${Math.round(hy.sL * 100)}%とLTラジエータ${Math.round(100 - hy.sL * 100)}%`, b = hy.sH >= 1 ? 'HTラジエータ' : hy.sH <= 0 ? 'バイパス' : `HTラジエータ${Math.round(hy.sH * 100)}%とバイパス`;
  $('path').innerHTML = p.link ? `<b>直結の流れ</b> ${[...L, b, 'HTポンプ', 'インバータ', 'モータ', a].join(' → ')} → 戻る` : `<b>LTの流れ</b> ${[...L, a].join(' → ')} → 戻る<br><b>HTの流れ</b> リザタン → HTポンプ → インバータ → モータ → ${b} → 戻る`;
  const w = [], c = o.cy, inn = o.T.L3;
  if (o.Tmax > 45) w.push(`電池が${f1(o.Tmax)}℃です。劣化と出力制限の目安45℃を超えています。`);
  if (o.Tmax - o.Tmin > 5) w.push('モジュール間の温度差が5Kを超えています。並列を増やすか流量を上げてください。');
  if (hy.QL < .05) w.push('LT側に冷却水が流れていません。'); else if (hy.QL < 3) w.push('LT側の流量が少なすぎます。流路の高さ、直列数、ホース径を確認してください。');
  if (hy.QH < .05 && p.mode === 'drive') w.push('HT側に冷却水が流れていません。');
  if (p.fillL < 20 || p.fillH < 20) w.push('リザタンの液量不足でポンプがエアを吸い、揚程が落ちています。');
  if (s.Tinv > 75) w.push(`インバータが${f1(s.Tinv)}℃です。HTポンプかファンを上げてください。`);
  if (hy.sL < 1 && hy.QL > .05 && o.Qlt < -50) w.push(`LTラジエータが外気から${kw(-o.Qlt)}kWの熱を受け取っています。水温が外気より低いので、チラー側へ切り替えると効率的です。`);
  if (c.flags.includes('lowP')) w.push('冷やす相手の熱が少なく、コンプレッサが低圧保護で断続運転しています。回転を下げられます。');
  if (c.flags.includes('highP')) w.push('高圧保護が働き、冷却能力が落ちています。ファン風量を上げてください。');
  if (c.flags.includes('noload')) w.push('冷媒の行き先がなく、コンプレッサは空運転になるため止めています。');
  if (p.heater && c.Qch > 100) w.push('ヒータで温めた水をチラーで冷やしています。どちらかを止めてください。');
  if (o.Tmin < 10 && o.Tmax < 15) w.push(`電池が${f1(o.Tmin)}℃と冷えています。内部抵抗が高く、充電も遅くなります。`);
  $('warn').innerHTML = w.length ? w.map(t => `<li>${t}</li>`).join('') : '<li class="ok">注意する点はありません。</li>';
}
function fall() {
  const Q = seq(), all = Q.map(q => { let P = 0; return q.map(([k, d]) => { const a = P; P += d; return [k, d, a, P]; }); }), mx = Math.max(10, ...all.flat().map(q => Math.max(q[2], q[3]))), mn = Math.min(0, ...all.flat().map(q => q[3])), R = mx - mn;
  const html = all.map((q, i) => `<div class="loop"><h3>${p.link ? '直結回路' : i ? 'HT回路' : 'LT回路'} ${f1(i ? hy.QH : hy.QL)} L/min、全圧損 ${f1(q.reduce((a, b) => a + Math.max(0, -b[1]), 0))} kPa</h3>${q.map(([k, d, a, b]) => { const c = LINK[k] || k; return `<div class="w ${d > 0 ? 'up' : ''} ${c === sel ? 'sel' : ''}"><button data-go="${c}">${nm(k)}</button><i><i style="left:${(Math.min(a, b) - mn) / R * 100}%;width:${Math.abs(d) / R * 100}%"></i></i><b>${d > 0 ? '+' : '−'}${f1(Math.abs(d))} kPa</b></div>`; }).join('')}</div>`).join('');
  if (!$('fall').matches(':focus-within')) $('fall').innerHTML = html; else { const t = document.createElement('div'); t.innerHTML = html; const A = $('fall').querySelectorAll('.w'), B = t.querySelectorAll('.w'); if (A.length === B.length) A.forEach((e, i) => { e.className = B[i].className; e.children[1].innerHTML = B[i].children[1].innerHTML; e.children[2].textContent = B[i].children[2].textContent; }); else $('fall').innerHTML = html; }
}

// ---------- グラフ ----------
const ptr = {}; // 各グラフ上のポインタ位置
function frame(id, x0, x1, y0, y1, xt, yt, xl, yl, fy = v => v) {
  const e = $(id), W = e.clientWidth || 600, H = 290, L = 48, R = 14, Tp = 26, B = 40, X = v => L + (v - x0) / (x1 - x0) * (W - L - R), Y = v => H - B - (fy(v) - fy(y0)) / (fy(y1) - fy(y0)) * (H - B - Tp);
  const g = `<g class="ax">${yt.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" opacity=".6"/><text x="${L - 7}" y="${Y(v) + 4}" class="e">${v}</text>`).join('')}${xt.map(([v, t]) => `<text x="${X(v)}" y="${H - B + 18}" class="c">${t}</text>`).join('')}<text x="${W - R}" y="${H - 5}" class="e">${xl}</text><text x="0" y="14">${yl}</text></g>`;
  return { e, W, H, L, R, Tp, B, X, Y, g, inv: x => x0 + (x - L) / (W - L - R) * (x1 - x0) };
}
const ticks = (a, b, n) => { const r = (b - a) / n, m = 10 ** Math.floor(Math.log10(r)), st = [1, 2, 5, 10].find(k => k * m >= r) * m, q = []; for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) q.push(+v.toFixed(6)); return q; };
const poly = (pts, c, w = 2, x = '') => `<polyline points="${pts.map(q => q.map(v => v.toFixed(1)).join()).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${x}/>`;
const tipBox = (F, x, y, lines) => { const w = Math.max(...lines.map(l => [...l].reduce((a, c) => a + (c > '\u00ff' ? 14 : 8), 0))) + 18, h = lines.length * 19 + 10, bx = x + w + 14 > F.W ? x - w - 10 : x + 10, by = clamp(y - h / 2, 2, F.H - h - 2); return `<g pointer-events="none"><rect x="${bx}" y="${by}" width="${w}" height="${h}" rx="3" fill="var(--ink)"/>${lines.map((l, i) => `<text x="${bx + 9}" y="${by + 20 + i * 19}" style="fill:var(--bg);font-size:14px">${l}</text>`).join('')}</g>`; };
function drawPQ() {
  const set = p.link ? [['直結', q => hy.hL(q) + hy.hH(q), q => hy.dL(q) + hy.dH(q), hy.QL, 'var(--s1)']] : [['LT', hy.hL, hy.dL, hy.QL, 'var(--s1)'], ['HT', hy.hH, hy.dH, hy.QH, 'var(--s2)']];
  $('pqkey').innerHTML = set.map(q => `<span style="--c:${q[4]}">${q[0]}回路</span>`).join('') + '<small>右下がりがポンプ、右上がりが流路抵抗</small>';
  const ym = p.link ? 180 : 90, xm = 26, F = frame('pq', 0, xm, 0, ym, ticks(0, xm, 6).map(v => [v, v]), ticks(0, ym, 5), '流量 L/min', '圧力 kPa'); let g = F.g;
  for (const [n, h, d, q, c] of set) {
    const A = [], B = []; for (let i = 0; i <= 40; i++) { const x = i / 40 * xm + 1e-4, a = h(x), b = d(x); if (a >= 0) A.push([F.X(x), F.Y(a)]); if (b <= ym) B.push([F.X(x), F.Y(b)]); }
    g += poly(A, c, 2) + poly(B, c, 2, 'stroke-dasharray="7 4"') + (q > .05 ? `<circle cx="${F.X(q)}" cy="${F.Y(h(q))}" r="6" fill="${c}" stroke="var(--sheet)" stroke-width="2"/><text x="${F.X(q)}" y="${F.Y(h(q)) - 12}" class="c" style="font-weight:700">${n} ${f1(q)}</text>` : '');
  }
  const m = ptr.pq; if (m && m[0] > F.L) { const q = clamp(F.inv(m[0]), 0.1, xm); g += `<line x1="${m[0]}" x2="${m[0]}" y1="${F.Tp}" y2="${F.H - F.B}" stroke="var(--mute)"/>` + tipBox(F, m[0], m[1], [`${f1(q)} L/min`, ...set.map(w => `${w[0]} 抵抗 ${f1(w[2](q))} kPa`), ...set.map(w => `${w[0]} ポンプ ${f1(Math.max(0, w[1](q)))} kPa`)]); }
  F.e.innerHTML = g;
}
function drawPH() {
  const F = frame('ph', 170, 490, .1, 4, [200, 250, 300, 350, 400, 450].map(v => [v, v]), [.1, .2, .5, 1, 2, 4], '比エンタルピー kJ/kg', '圧力 MPa(対数)', Math.log10), c = o.cy, S = REF.sat, pt = (h, P) => [F.X(h), F.Y(P / 1000)];
  let g = F.g + poly([...S.p.map((P, i) => pt(S.hl[i], P)), pt(369, 3382), ...S.p.map((P, i) => pt(S.hv[i], P)).reverse()], 'var(--mute)', 2);
  $('phn').textContent = c.on ? `R1234yf。蒸発 ${f1(c.Te)}℃、凝縮 ${f1(c.Tc)}℃、COP ${((c.Qch + c.Qev) / c.W).toFixed(2)}。山形の線は飽和線です。` : 'R1234yf。コンプレッサは停止中です。山形の線は飽和線です。';
  if (c.on) {
    const q = [pt(c.h1, c.Pe), pt(c.h2, c.Pc), pt(c.h4, c.Pc), pt(c.h4, c.Pe)];
    g += `<polygon points="${q.join(' ')}" fill="var(--s1)" fill-opacity=".12" stroke="var(--s1)" stroke-width="3" stroke-linejoin="round"/>` + q.map(a => `<circle cx="${a[0]}" cy="${a[1]}" r="4.5" fill="var(--s1)" stroke="var(--sheet)" stroke-width="2"/>`).join('');
    const mid = (a, b) => (a[0] + b[0]) / 2; g += T(mid(q[1], q[2]), q[1][1] - 9, `凝縮 ${kw(c.Qc)} kW`, 'c') + T(mid(q[0], q[3]), q[0][1] + 19, `蒸発 ${kw(c.Qch + c.Qev)} kW`, 'c') + T(Math.max(q[0][0], q[1][0]) + 8, (q[0][1] + q[1][1]) / 2, '圧縮') + T(q[2][0] - 7, (q[0][1] + q[1][1]) / 2, '膨張', 'e');
    const m = ptr.ph; if (m) { const i = q.map((a, j) => [Math.hypot(a[0] - m[0], a[1] - m[1]), j]).sort((a, b) => a[0] - b[0])[0][1]; g += tipBox(F, ...q[i], [['圧縮機入口', '圧縮機出口', 'コンデンサ出口', '膨張弁出口'][i], `${[c.h1, c.h2, c.h4, c.h4][i].toFixed(0)} kJ/kg`, `${([c.Pe, c.Pc, c.Pc, c.Pe][i] / 1000).toFixed(2)} MPa`]); }
  }
  F.e.innerHTML = g;
}
const TR = [['電池(最高)', 'var(--s2)'], ['LT冷却水', 'var(--s1)'], ['HT冷却水', 'var(--s3)']]; $('trkey').innerHTML = TR.map(q => `<span style="--c:${q[1]}">${q[0]}</span>`).join('');
function drawTR() {
  const t1 = Math.max(600, s.t), t0 = Math.max(0, t1 - 3600), h = [...hist.filter(q => q[0] >= t0), [s.t, o.Tmax, o.T.L0, o.T.H0]], v = h.flatMap(q => q.slice(1)), lo = Math.floor(Math.min(...v, 45) / 10) * 10, hi = Math.ceil((Math.max(...v, 45) + 1) / 10) * 10;
  const F = frame('tr', t0, t1, lo, hi, ticks(t0 / 60, t1 / 60, F_n()).map(m => [m * 60, m + '分']), ticks(lo, hi, 5), '経過時間', '温度 ℃'); let g = F.g;
  g += `<line x1="${F.L}" x2="${F.W - F.R}" y1="${F.Y(45)}" y2="${F.Y(45)}" stroke="var(--red)" stroke-dasharray="3 4"/>${T(F.L + 6, F.Y(45) - 6, '電池の目安上限 45℃', 'm')}`;
  TR.forEach((q, i) => { g += poly(h.map(r => [F.X(r[0]), F.Y(r[i + 1])]), q[1], 2); });
  const m = ptr.tr; if (m && h.length > 1) { const t = F.inv(m[0]), r = h.reduce((a, b) => Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a), x = F.X(r[0]); g += `<line x1="${x}" x2="${x}" y1="${F.Tp}" y2="${F.H - F.B}" stroke="var(--mute)"/>` + TR.map((q, i) => `<circle cx="${x}" cy="${F.Y(r[i + 1])}" r="4.5" fill="${q[1]}" stroke="var(--sheet)" stroke-width="2"/>`).join('') + tipBox(F, x, m[1], [`${(r[0] / 60).toFixed(1)}分`, ...TR.map((q, i) => `${q[0]} ${f1(r[i + 1])}℃`)]); }
  F.e.innerHTML = g;
}
const F_n = () => ($('tr').clientWidth || 600) < 500 ? 4 : 8;
for (const id of ['pq', 'ph', 'tr']) { $(id).addEventListener('pointermove', e => { const r = $(id).getBoundingClientRect(); ptr[id] = [e.clientX - r.left, e.clientY - r.top]; charts(); }); $(id).addEventListener('pointerleave', () => { delete ptr[id]; charts(); }); }
const charts = () => { drawPQ(); drawPH(); drawTR(); };

// ---------- 操作パネル ----------
const field = (k, pre) => { const q = SPEC[k]; return `<div class="f"><label for="${pre}${k}"><span id="${pre}l${k}">${q[0]}</span><span class="u"><input type="number" data-p="${k}" id="${pre}n${k}" min="${q[1]}" max="${q[2]}" step="${q[3]}" aria-labelledby="${pre}l${k}">${q[4]}</span></label><input type="range" data-p="${k}" id="${pre}${k}" min="${q[1]}" max="${q[2]}" step="${q[3]}"></div>`; };
const seg = (id, items, cur) => { const e = $(id); if (!e.children.length) e.innerHTML = items.map(t => `<button data-v="${t}">${t}</button>`).join(''); for (const b of e.children) b.setAttribute('aria-pressed', b.dataset.v === cur); };
$('pick').innerHTML = Object.keys(COMP).map(k => `<option value="${k}">${COMP[k][0]}</option>`).join('');
function select(k) {
  sel = k; $('pick').value = k; $('desc').textContent = COMP[k][1];
  $('insp').innerHTML = (k === 'battery' ? `<div class="row" style="margin:8px 0" id="ser">${Object.entries(SER).map(([v, t]) => `<button data-ser="${v}">${t}</button>`).join('')}</div>` : k === 'v4' ? '<div class="seg" style="margin:8px 0" id="lk"><button data-link="0">独立</button><button data-link="1">直結</button></div>' : k === 'exv' ? '<div class="seg" style="margin:8px 0"><button data-exv="1">開</button><button data-exv="0">閉</button></div>' : '') + COMP[k][2].map(q => field(q, 'i')).join('');
  dirty = true;
}
$('cond').innerHTML = ['power', 'speed', 'Tamb', 'cabin'].map(k => field(k, 'c')).join('');
function sync() {
  document.querySelectorAll('[data-p]').forEach(e => { if (e !== document.activeElement || e.type === 'range') if (+e.value !== p[e.dataset.p]) e.value = p[e.dataset.p]; });
  $('clpower').textContent = p.mode === 'charge' ? '充電電力' : '駆動出力'; for (const k of ['cspeed', 'cnspeed']) $(k).disabled = p.mode === 'charge';
  document.querySelectorAll('[data-ser]').forEach(e => e.setAttribute('aria-pressed', +e.dataset.ser === p.series)); document.querySelectorAll('[data-link]').forEach(e => e.setAttribute('aria-pressed', !!+e.dataset.link === p.link)); document.querySelectorAll('[data-exv]').forEach(e => e.setAttribute('aria-pressed', !!+e.dataset.exv === p.exv));
  seg('modes', Object.keys(MODES), modeNow()); seg('use', ['走行', '急速充電'], p.mode === 'drive' ? '走行' : '急速充電'); seg('scen', Object.keys(SCEN), scen); seg('paint', ['温度', '圧力'], paint); seg('rate', ['停止', '1倍', '10倍', '60倍'], rate ? rate + '倍' : '停止');
  $('auto').setAttribute('aria-pressed', p.auto); $('auto').textContent = p.auto ? '自動制御 入' : '自動制御 切'; $('base').setAttribute('aria-pressed', !!base); $('base').textContent = base ? '比較をやめる' : '今の値を基準に比較';
  $('clock').textContent = `経過 ${Math.floor(s.t / 60)}分${String(Math.floor(s.t % 60)).padStart(2, '0')}秒`;
  $('read').innerHTML = COMP[sel][3]().map(q => `<dt>${q[0]}</dt><dd>${q[1]}</dd>`).join('');
  const w = paint === '温度' ? [tc, -10, 70, '−10℃', '70℃'] : [pc, 0, 85, '0 kPa', '85 kPa'], gr = [...Array(17)].map((_, i) => w[0](w[1] + (w[2] - w[1]) * i / 16));
  const sc = `<span class="row" style="font-size:14px">${w[3]}<i style="width:110px;height:12px;background:linear-gradient(90deg,${gr})"></i>${w[4]}</span>`; if ($('scale')._h !== sc) $('scale').innerHTML = $('scale')._h = sc;
}
const pressed = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { fn(b.dataset.v); dirty = true; } });
pressed('modes', v => { mark(); p.auto = false; Object.assign(p, MODES[v]()); }); pressed('scen', v => { mark(); load(v); }); pressed('paint', v => { paint = v; }); pressed('rate', v => { rate = v === '停止' ? 0 : parseInt(v); });
pressed('use', v => { if ((p.mode === 'drive') === (v === '走行')) return; mark(); p.mode = v === '走行' ? 'drive' : 'charge'; p.power = v === '走行' ? 25 : 150; });
$('auto').onclick = () => { mark(); p.auto = !p.auto; dirty = true; }; $('skip').onclick = () => { advance(600); dirty = true; };
$('base').onclick = () => { base = base ? null : kpis.v; dirty = true; };
$('undo').onclick = () => { [p, scen] = JSON.parse(undo.pop()); $('undo').disabled = !undo.length; dirty = true; };
$('pick').onchange = e => select(e.target.value);
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'), a = e.target.closest('[data-ser],[data-link],[data-exv]'); if (g) select(g.dataset.go); if (a) { mark(); const d = a.dataset; if (d.ser) p.series = +d.ser; if (d.link) { p.link = !!+d.link; p.auto = false; } if (d.exv) { p.exv = !!+d.exv; p.auto = false; } dirty = true; } });
let fresh = true; const arm = () => { if (fresh) { mark(); fresh = false; } };
document.addEventListener('input', e => { const k = e.target.dataset.p; if (!k || e.target.value === '') return; arm(); put(k, +e.target.value); });
document.addEventListener('change', () => { fresh = true; });
document.addEventListener('focusout', () => { dirty = true; });
// 図の直接操作: 上下(または左右)ドラッグで値、クリックで選択・切替
let drag = null; const dia = $('dia');
const toggle = c => { if (c !== 'v4' && c !== 'exv') return; mark(); p.auto = false; const k = c === 'v4' ? 'link' : 'exv'; p[k] = !p[k]; };
dia.addEventListener('pointerdown', e => { const g = e.target.closest('[data-c]'); if (!g) return; const k = g.dataset.k; if (g.dataset.c !== sel) select(g.dataset.c);
  if (k) { drag = { k, x: e.clientX, y: e.clientY, v: p[k], on: false, id: e.pointerId, s: k === 'chH' ? -1 : 1 }; try { dia.setPointerCapture(e.pointerId); } catch { } } });
dia.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const d = (drag.y - e.clientY) * drag.s + (e.clientX - drag.x); if (!drag.on) { if (Math.abs(d) < 4) return; drag.on = true; mark(); } const q = SPEC[drag.k]; put(drag.k, drag.v + d / 170 * (q[2] - q[1])); });
for (const t of ['pointerup', 'pointercancel']) dia.addEventListener(t, () => { drag = null; });
dia.addEventListener('click', e => { const g = e.target.closest('[data-c]'); if (g) { toggle(g.dataset.c); dirty = true; } });
dia.addEventListener('keydown', e => { const g = e.target.closest('[data-c]'); if (!g) return; const k = g.dataset.k, a = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (k && a) { e.preventDefault(); if (sel !== g.dataset.c) select(g.dataset.c); mark(); put(k, p[k] + a * Math.max(SPEC[k][3], (SPEC[k][2] - SPEC[k][1]) / 20)); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(g.dataset.c); toggle(g.dataset.c); } });

// ---------- 保存と復元 ----------
const state = () => ({ p, s, sel, paint, rate, scen, base, hist: hist.slice(-720) });
function restore(d) { if (!d?.p) return; p = { ...D }; for (const k in D) if (typeof d.p[k] === typeof D[k]) p[k] = d.p[k]; if (d.s?.Tm?.length === 8) s = d.s; hist = d.hist || []; if (COMP[d.sel]) sel = d.sel; paint = d.paint || paint; rate = d.rate ?? rate; scen = d.scen; base = d.base || null; }
let saved = 0; const keep = () => { try { localStorage.setItem('btms-v1', JSON.stringify(state())); } catch { } };
// ---------- 描画ループ ----------
let last = 0, slow = 0, charted = 0;
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (rate) advance(dt * rate);
  if (dirty || now - slow > 120) { slow = now; evalNow(); paintDia(); kpis(); sync(); if (dirty || now - charted > 300) { charted = now; words(); fall(); charts(); } dirty = false; }
  if (!still) {
    for (const id in vel) if (vel[id]) { off[id] = ((off[id] || 0) - dt * (12 + vel[id] * 9)) % 312; $(id).style.strokeDashoffset = off[id]; }
    if (hy.QL) { off.s = ((off.s || 0) - dt * (12 + hy.QL * 9)) % 312; off.t = ((off.t || 0) - dt * (12 + hy.QL * p.series / 8 * 22)) % 312; dia.querySelectorAll('[data-s]').forEach(e => { e.style.strokeDashoffset = e.dataset.s === 'k' ? off.t : off.s; }); }
    off.a = ((off.a || 0) - dt * o.air.v * 45) % 312; $('aird').style.strokeDashoffset = off.a;
    for (const [id, v] of [['pumpL', p.pumpL * 5], ['pumpH', p.pumpH * 5], ['fan', p.fan * 7]]) { off[id] = ((off[id] || 0) + dt * v) % 360; $('r' + id).setAttribute('transform', `rotate(${off[id]})`); }
  }
  if (now - saved > 3000) { saved = now; keep(); }
  requestAnimationFrame(loop);
}
const hot = self.claude?.hot;
function boot(d) {
  let q = d; if (!q?.p) try { q = JSON.parse(localStorage.getItem('btms-v1')); } catch { }
  if (q?.p) restore(q); else { load('夏の急速充電'); advance(300); }
  evalNow(); drawDia(); select(sel); requestAnimationFrame(t => { last = t; loop(t); });
}
hot?.snapshot?.(state); new ResizeObserver(() => { if (o) charts(); }).observe($('tr'));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
