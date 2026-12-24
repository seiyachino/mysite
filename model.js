// 電池冷却シミュレーションの計算モデル(画面に依存しない)
// 流量 L/min、圧力 kPa、温度 ℃、熱量 W。物性表は CoolProp で生成(R1234yf / エチレングリコール水溶液)
const REF={"sat":{"T0":-20,"dT":2,"p":[150.86,163.39,176.72,190.88,205.88,221.79,238.61,256.4,275.18,295.0,315.88,337.87,361.0,385.31,410.84,437.63,465.72,495.14,525.94,558.16,591.84,627.02,663.74,702.05,742.0,783.62,826.96,872.07,918.99,967.78,1018.5,1071.1,1125.8,1182.5,1241.3,1302.3,1365.6,1431.1,1498.9,1569.1,1641.8,1717.0,1794.8,1875.3,1958.5,2044.5,2133.3,2225.2,2320.1,2418.1,2519.5,2624.2,2732.6,2844.6,2960.6,3080.8],"hl":[174.55,177.05,179.55,182.07,184.59,187.13,189.68,192.24,194.82,197.4,200.0,202.61,205.23,207.87,210.52,213.18,215.86,218.55,221.26,223.98,226.71,229.47,232.24,235.02,237.83,240.65,243.49,246.35,249.23,252.13,255.05,257.99,260.96,263.96,266.97,270.02,273.1,276.2,279.34,282.52,285.73,288.98,292.27,295.61,299.0,302.45,305.96,309.54,313.2,316.95,320.8,324.79,328.93,333.29,337.94,343.04],"hv":[350.14,351.49,352.84,354.19,355.53,356.87,358.2,359.53,360.85,362.17,363.48,364.79,366.08,367.37,368.65,369.93,371.19,372.44,373.68,374.92,376.14,377.34,378.54,379.71,380.88,382.03,383.16,384.27,385.36,386.43,387.48,388.51,389.51,390.49,391.43,392.34,393.22,394.07,394.87,395.63,396.35,397.01,397.62,398.17,398.64,399.04,399.36,399.57,399.67,399.63,399.43,399.04,398.4,397.43,396.0,393.84],"h1":[354.39,355.78,357.16,358.54,359.92,361.29,362.66,364.03,365.39,366.75,368.1,369.44,370.78,372.11,373.44,374.75,376.06,377.36,378.65,379.93,381.2,382.46,383.71,384.95,386.17,387.38,388.57,389.75,390.91,392.05,393.18,394.29,395.37,396.44,397.48,398.49,399.48,400.44,401.37,402.27,403.14,403.96,404.75,405.5,406.2,406.85,407.45,407.99,408.46,408.87,409.21,409.46,409.63,409.69,409.65,409.48],"rho1":[8.491,9.157,9.863,10.61,11.4,12.24,13.13,14.06,15.05,16.09,17.19,18.34,19.56,20.84,22.18,23.6,25.08,26.65,28.29,30.01,31.82,33.72,35.71,37.8,39.99,42.29,44.7,47.23,49.89,52.67,55.6,58.67,61.89,65.27,68.83,72.57,76.5,80.64,84.99,89.59,94.43,99.54,104.9,110.7,116.7,123.1,130.0,137.2,145.0,153.3,162.1,171.7,181.9,193.0,205.0,218.1]},"te0":-20,"tc0":0,"d":5,"w":[[13.37,16.42,19.37,22.21,24.93,27.56,30.08,32.49,34.81,37.02,39.14,41.16,43.08,44.91,46.64,48.28,49.83,51.3,52.7],[9.848,12.9,15.85,18.68,21.41,24.03,26.55,28.96,31.28,33.49,35.61,37.63,39.55,41.37,43.1,44.74,46.3,47.76,49.16],[6.451,9.506,12.45,15.29,18.02,20.64,23.16,25.57,27.89,30.1,32.22,34.24,36.16,37.99,39.72,41.36,42.91,44.38,45.78],[3.17,6.228,9.175,12.01,14.74,17.37,19.89,22.31,24.63,26.84,28.96,30.98,32.91,34.73,36.47,38.11,39.67,41.14,42.54],[0,3.061,6.012,8.853,11.59,14.22,16.74,19.16,21.48,23.71,25.83,27.85,29.78,31.61,33.35,35.0,36.56,38.04,39.44],[0,0,2.955,5.801,8.54,11.17,13.7,16.13,18.46,20.68,22.81,24.84,26.77,28.61,30.35,32.01,33.57,35.05,36.47],[0,0,0,2.852,5.596,8.235,10.77,13.2,15.53,17.77,19.9,21.93,23.87,25.72,27.47,29.13,30.7,32.19,33.61],[0,0,0,0,2.751,5.396,7.937,10.38,12.71,14.95,17.09,19.13,21.08,22.93,24.69,26.35,27.93,29.43,30.86],[0,0,0,0,0,2.652,5.2,7.645,9.99,12.23,14.38,16.43,18.38,20.24,22.01,23.68,25.27,26.78,28.21],[0,0,0,0,0,0,2.555,5.008,7.359,9.611,11.77,13.82,15.78,17.65,19.42,21.11,22.7,24.22,25.66],[0,0,0,0,0,0,0,2.46,4.819,7.078,9.239,11.3,13.27,15.15,16.93,18.62,20.23,21.75,23.2],[0,0,0,0,0,0,0,0,2.366,4.633,6.802,8.873,10.85,12.73,14.52,16.22,17.84,19.37,20.83],[0,0,0,0,0,0,0,0,0,2.274,4.449,6.529,8.512,10.4,12.2,13.91,15.53,17.07,18.54]]};
const LLC={"rho":[[1047.0,1047.0,1045.0,1042.0,1038.0,1034.0,1029.0,1023.0,1017.0,1011.0,1004.0,997.0,989.4],[1067.0,1064.0,1060.0,1056.0,1052.0,1047.0,1041.0,1035.0,1029.0,1022.0,1015.0,1008.0,1000.0],[1082.0,1079.0,1075.0,1070.0,1065.0,1059.0,1053.0,1047.0,1040.0,1034.0,1026.0,1019.0,1012.0],[1096.0,1092.0,1088.0,1083.0,1077.0,1071.0,1065.0,1058.0,1051.0,1043.0,1036.0,1028.0,1021.0]],"cp":[[3627.0,3627.0,3658.0,3689.0,3718.0,3747.0,3775.0,3803.0,3829.0,3854.0,3878.0,3900.0,3922.0],[3344.0,3390.0,3434.0,3477.0,3519.0,3559.0,3598.0,3635.0,3670.0,3703.0,3734.0,3763.0,3789.0],[3087.0,3146.0,3203.0,3258.0,3312.0,3364.0,3413.0,3459.0,3503.0,3544.0,3582.0,3616.0,3646.0],[2828.0,2898.0,2967.0,3034.0,3098.0,3159.0,3218.0,3272.0,3323.0,3369.0,3410.0,3446.0,3476.0]],"mu":[[0.006508,0.006508,0.004298,0.002983,0.002166,0.001639,0.001286,0.001041,0.000866,0.0007371,0.0006388,0.0005613,0.0004977],[0.015,0.009051,0.005811,0.003947,0.002819,0.002106,0.001635,0.001312,0.001082,0.0009116,0.00078,0.0006738,0.0005844],[0.02218,0.01278,0.00793,0.005257,0.003693,0.002729,0.002103,0.001678,0.001375,0.001148,0.0009685,0.0008195,0.00069],[0.03354,0.01825,0.01087,0.007011,0.004845,0.003549,0.002725,0.002171,0.001775,0.001474,0.001229,0.001018,0.0008291]],"k":[[0.4362,0.4362,0.4459,0.4555,0.4649,0.4741,0.483,0.4917,0.5002,0.5084,0.5162,0.5238,0.5311],[0.3945,0.4022,0.4099,0.4176,0.4253,0.4329,0.4405,0.448,0.4553,0.4626,0.4697,0.4766,0.4833],[0.3647,0.3707,0.3768,0.383,0.3891,0.3953,0.4015,0.4077,0.4138,0.4198,0.4257,0.4315,0.4371],[0.338,0.3425,0.3472,0.3519,0.3567,0.3614,0.3662,0.3709,0.3756,0.3802,0.3847,0.3891,0.3933]]};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const at = (arr, i) => { i = clamp(i, 0, arr.length - 1); const k = Math.min(arr.length - 2, Math.floor(i)); return lerp(arr[k], arr[k + 1], i - k); };

// ---------- 物性 ----------
const satAt = (key, T) => at(REF.sat[key], (T - REF.sat.T0) / REF.sat.dT);
const isenWork = (Te, Tc) => { // 等エントロピー圧縮仕事 kJ/kg(過熱度5K吸入)
  const i = clamp((Te - REF.te0) / REF.d, 0, REF.w.length - 1), k = Math.min(REF.w.length - 2, Math.floor(i)), j = (Tc - REF.tc0) / REF.d;
  return Math.max(0, lerp(at(REF.w[k], j), at(REF.w[k + 1], j), i - k));
};
const llc = (key, conc, T) => { // 濃度は 30..60 vol/mass% の線形補間、粘度は対数補間
  const c = clamp((conc - 30) / 10, 0, 3), k = Math.min(2, Math.floor(c)), j = (T + 20) / 10, t = LLC[key];
  if (key !== 'mu') return lerp(at(t[k], j), at(t[k + 1], j), c - k);
  const l = r => { const q = clamp(j, 0, r.length - 1), n = Math.min(r.length - 2, Math.floor(q)); return lerp(Math.log(r[n]), Math.log(r[n + 1]), q - n); };
  return Math.exp(lerp(l(t[k]), l(t[k + 1]), c - k));
};

// ---------- 初期値と固定諸元 ----------
const DEFAULTS = {
  mode: 'charge', power: 150, speed: 100, Tamb: 35, auto: false,
  pumpL: 80, pumpH: 40, comp: 7000, fan: 80, heater: 0, x: 100, y: 100, link: false, exv: true, cabin: 1,
  series: 2, chH: 2, tim: 2, hose: 18, conc: 50, fillL: 70, fillH: 70,
};
const FIX = {
  modules: 8, chW: 0.020, chN: 6, chL: 1.2, modCap: 50e3, modA: 0.31, rCell: 0.003, timT: 0.002, // 電池・プレート
  packV: 400, packR: 0.060, hoseL: 6, hoseH: 5, volL: 3, volH: 3, tank: 2, dead: 85, pumpK: 0.10,
  qMin: 0.05, TeMin: -10, TcMax: 85, Vd: 34e-6,
};

// ---------- 圧力損失 ----------
const lamF = a => 96 * (1 - 1.3553 * a + 1.9467 * a ** 2 - 1.7012 * a ** 3 + 0.9564 * a ** 4 - 0.2537 * a ** 5);
const lamNu = a => 8.235 * (1 - 2.0421 * a + 3.0853 * a ** 2 - 2.4765 * a ** 3 + 1.0578 * a ** 4 - 0.1861 * a ** 5);
const blend = Re => clamp((Re - 2300) / 1700, 0, 1);
const friction = (Re, fRe) => {
  if (Re < 1e-6) return 0;
  const lam = fRe / Re, b = blend(Re), tur = b ? (-1.8 * Math.log10(6.9 / Re)) ** -2 : 0;
  return lerp(lam, tur, b);
};
function hoseDrop(p, Q, L, T) {
  const D = p.hose / 1000, V = Q / 6e4 / (Math.PI * D * D / 4), rho = llc('rho', p.conc, T), Re = rho * V * D / llc('mu', p.conc, T);
  return { dp: (friction(Re, 64) * L / D + L * 1.0) * rho * V * V / 2000, V, Re }; // 曲がり等は1mあたりK=1.0
}
function plate(p, Q, T) { // 電池冷却プレート(矩形流路、上面片側から受熱)
  const S = p.series, P = FIX.modules / S, H = p.chH / 1000, W = FIX.chW, a = Math.min(H, W) / Math.max(H, W), Dh = 2 * W * H / (W + H);
  const rho = llc('rho', p.conc, T), mu = llc('mu', p.conc, T), k = llc('k', p.conc, T), cp = llc('cp', p.conc, T);
  const V = Q / 6e4 / (P * FIX.chN * W * H), Re = rho * V * Dh / mu, Pr = mu * cp / k, b = blend(Re), f = friction(Re, lamF(a));
  const dp = (f * FIX.chL * S / Dh + 4 * S + 1.5) * rho * V * V / 2000;
  let Nu = lamNu(a);
  if (b) { const g = f / 8; Nu = lerp(Nu, g * (Re - 1000) * Pr / (1 + 12.7 * Math.sqrt(g) * (Pr ** (2 / 3) - 1)), b); }
  const h = Nu * k / Dh, area = FIX.chN * W * FIX.chL;
  const rth = FIX.rCell / FIX.modA + FIX.timT / p.tim / FIX.modA + 1 / (h * area); // K/W(モジュール1個)
  return { dp, V, Re, h, UA: 1 / rth };
}
const part = (dpRef, qRef, Q, mu) => dpRef * (Q / qRef) ** 1.75 * (mu / 0.0021) ** 0.25; // 2.1mPa・s = 50% 40℃
const split = (fa, fb, Q, va, vb) => { // 並列分岐: 両経路の圧損が一致する流量配分
  if (va < 0.02) return 0; if (vb < 0.02) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 22; i++) { const s = (lo + hi) / 2; fa(s * Q) > fb((1 - s) * Q) ? hi = s : lo = s; }
  return (lo + hi) / 2;
};
function sideL(p, Q, T, Tb) { // LT側の全要素(流れ順)
  const mu = llc('mu', p.conc, T), h = hoseDrop(p, Q, FIX.hoseL / 2, T).dp, x = p.x / 100;
  const fa = q => part(14, 12, q, mu) + 2 * (q / 12) ** 2 / x ** 2, fb = q => part(10, 12, q, mu) + 2 * (q / 12) ** 2 / (1 - x) ** 2;
  const s = split(fa, fb, Q, x, 1 - x), br = s > 0 ? fa(s * Q) : fb((1 - s) * Q);
  return { s, e: [['hoseL1', h], ['heater', part(3, 12, Q, mu)], ['battery', plate(p, Q, Tb).dp], ['v4L', part(1.5, 12, Q, mu)], ['hoseL2', h], ['branchL', br], ['resL', part(.4, 12, Q, mu)]] };
}
function sideH(p, Q, T) {
  const mu = llc('mu', p.conc, T), h = hoseDrop(p, Q, FIX.hoseH / 2, T).dp, y = p.y / 100;
  const fa = q => part(9, 10, q, mu) + 1.5 * (q / 10) ** 2 / y ** 2, fb = q => part(1, 10, q, mu) + 1.5 * (q / 10) ** 2 / (1 - y) ** 2;
  const s = split(fa, fb, Q, y, 1 - y), br = s > 0 ? fa(s * Q) : fb((1 - s) * Q);
  return { s, e: [['hoseH1', h], ['inverter', part(9, 10, Q, mu)], ['motor', part(11, 10, Q, mu)], ['v4H', part(1.2, 10, Q, mu)], ['hoseH2', h], ['branchH', br], ['resH', part(.4, 10, Q, mu)]] };
}
const sum = e => e.reduce((a, b) => a + b[1], 0);
const aer = fill => clamp((fill - 5) / 15, 0.05, 1); // 液面低下によるエア噛み(20%未満で揚程低下)
const pumpHead = (speed, fill, Q) => speed < 1 ? 0 : FIX.dead * (speed / 100) ** 2 * aer(fill) - FIX.pumpK * Q * Q;
function solveQ(head, drop) {
  if (head(1e-4) <= 0) return 0;
  let lo = 0, hi = 45;
  for (let i = 0; i < 26; i++) { const q = (lo + hi) / 2; head(q) > drop(q) ? lo = q : hi = q; }
  return (lo + hi) / 2;
}
function hydraulics(p, s) {
  const hL = q => pumpHead(p.pumpL, p.fillL, q), hH = q => pumpHead(p.pumpH, p.fillH, q);
  const Tb = s.TbC ?? s.TL, dL = q => sum(sideL(p, q, s.TL, Tb).e), dH = q => sum(sideH(p, q, s.TH).e);
  let QL, QH;
  if (p.link) QL = QH = solveQ(q => hL(q) + hH(q), q => dL(q) + dH(q));
  else { QL = solveQ(hL, dL); QH = solveQ(hH, dH); }
  const L = sideL(p, QL, s.TL, Tb), H = sideH(p, QH, s.TH);
  const pw = (q, d) => q * Math.max(0, d) / 60 / 0.35; // ポンプ電力 W(総合効率35%)
  return { QL, QH, sL: L.s, sH: H.s, eL: L.e, eH: H.e, headL: QL ? hL(QL) : hL(0), headH: QH ? hH(QH) : hH(0), hL, hH, dL, dH,
    WL: p.pumpL < 1 ? 0 : 5 * p.pumpL / 100 + pw(QL, hL(QL)), WH: p.pumpH < 1 ? 0 : 5 * p.pumpH / 100 + pw(QH, hH(QH)) };
}

// ---------- 冷凍サイクル ----------
const eps = (UA, C) => C > 0 ? 1 - Math.exp(-UA / C) : 0;
function cycle(p, air, Tair, TcIn, Cc) {
  const off = { on: false, Te: null, Tc: null, m: 0, Qch: 0, Qev: 0, Qc: 0, W: 0, duty: 0, flags: [] };
  if (p.comp < 500) return off;
  const eCh = p.exv ? eps(900, Cc) * Cc : 0, dem = p.cabin * 1000;
  if (!eCh && !dem) return { ...off, flags: ['noload'] };
  const Gc = eps(1500 * (air.m / 1.5) ** 0.5, air.C) * air.C;
  const load = Te => ({ ch: Math.max(0, eCh * (TcIn - Te)), ev: clamp(300 * (27 - Te), 0, dem) });
  const at2 = (Te, Tc) => {
    const PR = satAt('p', Tc) / satAt('p', Te), ev = clamp(0.95 - 0.045 * (PR - 1), 0.3, 0.95);
    const m = satAt('rho1', Te) * FIX.Vd * p.comp / 60 * ev, w = isenWork(Te, Tc) / 0.65, h1 = satAt('h1', Te), h4 = satAt('hl', Tc - 5);
    return { m, h1, h2: h1 + w, h4, W: m * w * 1000, Qe: m * (h1 - h4) * 1000, Qc: m * (h1 + w - h4) * 1000, PR };
  };
  const evalTe = Te => {
    let lo = Math.max(Te + 3, 5), hi = FIX.TcMax;
    for (let i = 0; i < 22; i++) { const Tc = (lo + hi) / 2; at2(Te, Tc).Qc > Gc * (Tc - Tair) ? lo = Tc : hi = Tc; }
    return { Tc: (lo + hi) / 2, ...at2(Te, (lo + hi) / 2) };
  };
  let lo = FIX.TeMin, hi = 40, Te, r, duty = 1; const flags = [];
  r = evalTe(lo); let l = load(lo);
  if (r.Qe > l.ch + l.ev) { duty = (l.ch + l.ev) / r.Qe; Te = lo; flags.push('lowP'); }
  else {
    for (let i = 0; i < 22; i++) { Te = (lo + hi) / 2; r = evalTe(Te); l = load(Te); r.Qe > l.ch + l.ev ? hi = Te : lo = Te; }
  }
  if (r.Tc > FIX.TcMax - 1) { duty *= 0.4; flags.push('highP'); l = { ch: l.ch * .4, ev: l.ev * .4 }; } // 高圧保護
  return { on: true, Te, Tc: r.Tc, Pe: satAt('p', Te), Pc: satAt('p', r.Tc), h1: r.h1, h2: r.h2, h4: r.h4, PR: r.PR, m: r.m * duty, W: r.W * duty / 0.9, Qch: l.ch, Qev: l.ev, Qc: r.Qc * duty, duty, flags };
}

// ---------- 熱 ----------
const newState = (Tb, Tc = Tb) => ({ t: 0, Tm: Array(8).fill(Tb), TL: Tc, TH: Tc, Tinv: Tc, Tmot: Tc, pump: 0 });
function airflow(p) {
  const ram = p.mode === 'drive' ? 0.12 * p.speed / 3.6 : 0, v = Math.max(0.12, Math.hypot(ram, 3.2 * p.fan / 100)), m = 1.15 * 0.45 * v;
  return { v, m, C: m * 1006, W: 500 * (p.fan / 100) ** 3 };
}
function batteryHeat(p, Tm) { // モジュール1個の発熱 W
  const drive = p.mode === 'drive', I = p.power / (drive ? 0.92 : 1) * 1000 / FIX.packV;
  const r = FIX.packR * clamp(Math.exp(1900 * (1 / (Tm + 273.15) - 1 / 298.15)), 0.6, 4);
  return I * I * r / FIX.modules;
}
// 1ステップ進め、結果(表示用)を返す。dt=0 なら評価のみ
function step(p, s, hy, dt) {
  const cL = llc('rho', p.conc, s.TL) * llc('cp', p.conc, s.TL) / 6e4, cH = llc('rho', p.conc, s.TH) * llc('cp', p.conc, s.TH) / 6e4;
  const CL = hy.QL * cL, CH = hy.QH * cH, flowL = hy.QL > FIX.qMin, flowH = hy.QH > FIX.qMin, o = { T: {} }, T = o.T, air = airflow(p);
  // LT側: タンク→ポンプ→ヒータ→電池
  T.L0 = s.TL; o.Qheat = flowL ? p.heater * 1000 : 0;
  T.L1 = T.L0 + (flowL ? o.Qheat / CL : 0);
  const S = p.series, P = FIX.modules / S, TbC = (T.L1 + (T.L2 ?? T.L1)) / 2, pl = plate(p, hy.QL, s.TbC ?? T.L1);
  let Tc = T.L1; o.Tstage = [Tc]; o.Qbat = 0; o.Qgen = 0; const q = Array(8).fill(0), gen = s.Tm.map(t => batteryHeat(p, t));
  for (let k = 0; k < S; k++) {
    let qs = 0;
    if (flowL) for (let j = 0; j < P; j++) { const i = k * P + j, C = CL / P; q[i] = eps(pl.UA, C) * C * (s.Tm[i] - Tc); qs += q[i]; }
    if (flowL) Tc += qs / CL; o.Tstage.push(Tc); o.Qbat += qs;
  }
  T.L2 = Tc; o.Qgen = gen.reduce((a, b) => a + b, 0); s.TbC = (T.L1 + T.L2) / 2;
  // HT側: タンク→ポンプ→インバータ→モータ
  const pw = p.mode === 'drive' ? p.power * 1000 : 0; o.Ginv = pw * 0.025; o.Gmot = pw * 0.055;
  T.H0 = s.TH; const fq = Math.min(1.3, (hy.QH / 10) ** 0.6);
  o.Qinv = flowH ? eps(260 * fq, CH) * CH * (s.Tinv - T.H0) : 0; T.H1 = T.H0 + (flowH ? o.Qinv / CH : 0);
  o.Qmot = flowH ? eps(320 * fq, CH) * CH * (s.Tmot - T.H1) : 0; T.H2 = T.H1 + (flowH ? o.Qmot / CH : 0);
  // 四方弁: 直結時は戻り先が入れ替わる
  T.L3 = p.link ? T.H2 : T.L2; T.H3 = p.link ? T.L2 : T.H2;
  // 前面: LTラジエータ → コンデンサ → HTラジエータ の順に外気が通る
  const qRad = hy.QL * (1 - hy.sL), Crad = qRad * cL, Cch = hy.QL * hy.sL * cL;
  const hx = (UA0, Cw, qw, Tw, Ta) => { // クロスフロー(両流体非混合)
    if (qw < FIX.qMin) return 0;
    const Cmin = Math.min(Cw, air.C), Cr = Cmin / Math.max(Cw, air.C), N = UA0 * (air.m / 1.5) ** 0.5 * Math.min(1.2, (qw / 10) ** 0.25) / Cmin;
    return (1 - Math.exp(N ** 0.22 / Cr * (Math.exp(-Cr * N ** 0.78) - 1))) * Cmin * (Tw - Ta);
  };
  o.Qlt = hx(750, Crad, qRad, T.L3, p.Tamb); T.a0 = p.Tamb; T.a1 = T.a0 + o.Qlt / air.C;
  const cy = o.cy = cycle(p, air, T.a1, T.L3, Cch > cL * FIX.qMin ? Cch : 0);
  T.a2 = T.a1 + cy.Qc / air.C;
  const qh = hy.QH * hy.sH; o.Qht = hx(1000, qh * cH, qh, T.H3, T.a2); T.a3 = T.a2 + o.Qht / air.C;
  T.Lrad = T.L3 - (Crad > cL * FIX.qMin ? o.Qlt / Crad : 0); T.Lch = T.L3 - (Cch > cL * FIX.qMin ? cy.Qch / Cch : 0);
  T.Hrad = T.H3 - (qh > FIX.qMin ? o.Qht / (qh * cH) : 0);
  T.L4 = flowL ? hy.sL * T.Lch + (1 - hy.sL) * T.Lrad : s.TL; T.H4 = flowH ? hy.sH * T.Hrad + (1 - hy.sH) * T.H3 : s.TH;
  Object.assign(o, { plate: pl, air, hose: hoseDrop(p, hy.QL, 1, s.TL), hoseHt: hoseDrop(p, hy.QH, 1, s.TH), CL, CH, q });
  o.Tmax = Math.max(...s.Tm); o.Tmin = Math.min(...s.Tm); o.Waux = hy.WL + hy.WH + cy.W + air.W + o.Qheat;
  if (dt) {
    const ua = 6 / 8; // パック外皮から外気へ
    s.Tm = s.Tm.map((t, i) => t + dt * (gen[i] - q[i] - ua * (t - p.Tamb)) / FIX.modCap);
    s.TL += (T.L4 - s.TL) * (1 - Math.exp(-dt * hy.QL / 60 / (FIX.volL + FIX.tank * p.fillL / 100)));
    s.TH += (T.H4 - s.TH) * (1 - Math.exp(-dt * hy.QH / 60 / (FIX.volH + FIX.tank * p.fillH / 100)));
    s.Tinv += dt * (o.Ginv - o.Qinv - 2 * (s.Tinv - p.Tamb)) / 6000;
    s.Tmot += dt * (o.Gmot - o.Qmot - 5 * (s.Tmot - p.Tamb)) / 40000;
    if (!flowL) s.TL += dt * (p.Tamb - s.TL) / 3600;
    if (!flowH) s.TH += dt * (p.Tamb - s.TH) / 3600;
    s.t += dt;
  }
  return o;
}
// ---------- 自動制御(狙い 25〜32℃) ----------
function autoControl(p, s, o) {
  const T = o.Tmax, m = s.ctl = s.ctl === 'cool' ? (T < 27 ? 'hold' : 'cool') : s.ctl === 'warm' ? (T > 20 ? 'hold' : 'warm') : T > 31 ? 'cool' : T < 14 ? 'warm' : 'hold';
  const go = (k, v, r = 0.1) => { p[k] = Math.round((p[k] + (v - p[k]) * r) * 10) / 10; };
  const hot = Math.max(s.Tinv - 45, s.Tmot - 55, 0);
  p.link = false; p.heater = 0; p.exv = m === 'cool';
  go('pumpH', p.mode === 'drive' ? clamp(35 + hot * 3, 35, 100) : 15); p.y = s.TH > 45 ? 100 : s.TH < 38 ? 0 : p.y;
  if (m === 'cool') {
    const amb = p.Tamb < T - 13; p.x = amb ? 0 : 100;
    go('pumpL', clamp(50 + (T - 28) * 6, 50, 100)); go('comp', amb && !p.cabin ? 0 : clamp(1500 + (T - 27) * 700, 1500, 8500)); go('fan', clamp(35 + (T - 28) * 5, 35, 100));
  } else if (m === 'warm') {
    p.x = 100; p.link = s.TH > T + 6; if (p.link) p.y = 0; p.heater = p.link ? 2 : 5; go('pumpL', 70); go('comp', p.cabin ? 2000 : 0); go('fan', p.cabin ? 30 : 0);
  } else { p.x = 100; go('pumpL', 30); go('comp', p.cabin ? 2000 : 0); go('fan', clamp(20 + hot * 4, p.cabin ? 40 : 20, 100)); }
}
if (typeof module !== 'undefined') module.exports = { DEFAULTS, FIX, friction, isenWork, batteryHeat, REF, lerp, hydraulics, step, newState, autoControl, cycle, satAt, llc, plate, clamp };
