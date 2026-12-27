/* ===== 雪山の基地 =====
   真ん中の雪山をくり抜いた基地。東西の太いトンネルと南北の細いトンネルが、中の大きな格納庫で交わる。
   山は歩いて登れて、中ほどの棚と頂上の電波塔から見下ろせる。外は雪原と針葉樹、砲台、倉庫。中心で点対称 */
const YAMA = { r0: 262, r1: 158, r2: 104, r3: 52, mid: 66, top: 122, ce: 44 };
function mkYama(W, sol) {
  const { r0, r1, r2, r3, mid, top, ce } = YAMA;
  const f0 = (x, z) => {
    const r = Math.hypot(x, z * 1.06),
      a = Math.atan2(Math.abs(x), Math.abs(z) + 0.001),
      e = 10 * Math.sin(a * 6) * sm(r1, r0, r),
      up =
        r > r1
          ? mid * (1 - (r - r1 - e * 0.4) / (r0 - r1))
          : r > r2
            ? mid
            : r > r3
              ? mid + ((top - mid) * (r2 - r)) / (r2 - r3)
              : top,
      hill =
        Math.max(0, 5 * Math.cos(x * 0.012 + z * 0.016) + 4 * Math.cos(x * 0.019 - z * 0.008) - 2) *
        sm(r0 + 20, r0 + 110, r),
      far =
        sm(610, 1060, Math.hypot(x, z)) *
        230 *
        (1.1 + Math.cos(x * 0.01 + z * 0.004) * Math.cos(z * 0.012 - x * 0.002));
    let h = Math.max(clamp(up, 0, top), hill) + far;
    /* 四隅の尾根 */
    for (const [a1, b1, q, t] of [
      [430, 410, 130, 54],
      [-440, 380, 120, 44]
    ])
      for (const s of [-1, 1]) h = Math.max(h, t * (1 - sm(q * 0.25, q, Math.hypot(x - a1 * s, z - b1 * s))));
    return h;
  };
  const tex = canvas(512, 512, g => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(120,140,170,${0.03 + rnd() * 0.07})`;
      g.fillRect(rnd() * 512, rnd() * 512, 4 + rnd() * 26, 1 + rnd() * 2);
    }
  });
  const O = {
    lim: 545,
    fl: 0,
    ce,
    wall: '#5c6470',
    floor: '#59606b',
    roof: '#474e59',
    /* 東西のトンネル、南北のトンネル、格納庫 */
    cov: [
      [-264, 264, -32, 32],
      [-24, 24, -264, 264],
      [-88, 88, -72, 72]
    ],
    hole: []
  };
  const K = mapKit(
      W,
      sol,
      f0,
      (x, z, y, sl) => {
        const q = new T.Color('#e9eff6');
        if (sl > 0.75) return q.lerp(new T.Color('#69717d'), clamp((sl - 0.75) * 3, 0, 0.9));
        return q.lerp(new T.Color('#c6d3e4'), clamp(0.35 + 0.4 * Math.sin(x * 0.02 + 1) * Math.cos(z * 0.017), 0, 1));
      },
      tex,
      70,
      O
    ),
    { gy } = K,
    C1 = '#7b8490',
    C2 = '#5f6874',
    Y = '#e0a52e',
    G = '#59685a',
    rk = ['#747c88', '#666e7a', '#8a929e', '#5b636f'];
  /* トンネルの口: 太い枠と、開いた大扉 */
  {
    let x = 262;
    while (x > 120 && gy(x, 0) < ce + 14) x -= 4;
    for (const q of [-1, 1]) {
      K.A(x + 5, 0, q * 36, 14, ce + 12, 12, C2);
      K.A(x + 13, 0, q * 42, 5, ce - 4, 22, G);
      K.D(1, 30, 3, x + 15.8, 20, q * 42, Y, 1, 0.5, 0);
    }
    K.A(x + 5, ce - 1, 0, 14, 15, 84, C2);
    K.D(1.4, 3, 60, x + 12.4, ce + 3, 0, Y);
    for (const q of [-22, 0, 22]) K.L(1.6, 1.4, 9, x + 12.6, ce + 8, q, '#ffd98a');
    for (let i = 0; i < 4; i++) for (const q of [-30, 30]) K.L(16, 0.8, 0.8, 110 + i * 32, 30, q, '#9fe6ff');
    /* 南北の口 */
    let z = 262;
    while (z > 120 && gy(0, z) < ce + 14) z -= 4;
    for (const q of [-1, 1]) K.A(q * 28, 0, z + 4, 10, ce + 10, 12, C2);
    K.A(0, ce - 1, z + 4, 66, 13, 12, C2);
    K.L(26, 1.4, 1.2, 0, ce + 5, z + 10.6, '#ffd98a');
  }
  /* 格納庫: 柱、足場、整備台、積み荷。高い天井の明かり */
  for (const [x, z] of [
    [60, 48],
    [-60, 48]
  ])
    K.A(x, 0, z, 10, ce, 10, C1);
  K.A(74, 18, 0, 20, 3, 88, C1);
  K.A(74, 0, 54, 18, 18, 24, C2);
  K.ramp('z', -16, -44, 74, 18, 0, 0.1, C2);
  for (const z of [-34, 0, 34]) K.L(44, 0.8, 3, 0, ce - 0.6, z, '#eaf6ff');
  K.A(34, 0, -54, 24, 14, 16, G);
  K.A(-30, 0, -52, 14, 10, 14, '#a5563a');
  K.D(172, 0.3, 2, 0, 0.2, 33, Y);
  /* 山の棚の砲台と、頂上の電波塔 */
  const gun = (x, z, a) => {
    const y = gy(x, z);
    K.B(x, z, 30, 30, 8, C2);
    K.A(x, y + 8, z, 20, 11, 20, G);
    for (const q of [-4, 4]) {
      const l = 34;
      K.D(
        a === 'x' ? l : 3,
        3,
        a === 'x' ? 3 : l,
        x + (a === 'x' ? l / 2 + 8 : q),
        y + 15.5,
        z + (a === 'x' ? q : l / 2 + 8),
        C1
      );
    }
    K.D(21, 2, 21, x, y + 17, z, Y);
  };
  gun(92, 92, 'z');
  gun(330, -190, 'x');
  gun(-250, 330, 'z');
  K.bx.push([26, 10, 26, 0, top + 5, 0, C2]);
  sol.push({ x0: -13, x1: 13, z0: -13, z1: 13, h: top + 10 });
  K.bx.push([7, 74, 7, 0, top + 46, 0, C1, 0.4], [40, 2, 2, 0, top + 58, 0, C1], [2, 2, 28, 0, top + 68, 0, C1]);
  sol.push({ x0: -3, x1: 3, z0: -3, z1: 3, y0: top + 10, h: top + 82 });
  K.lamp.push([3, 3, 3, 0, top + 84, 0, '#ff5a4a']);
  /* 外の倉庫: かまぼこ屋根。両端が開いていて通り抜けられる */
  for (const [x, z] of [
    [350, 60],
    [-120, 390]
  ]) {
    const y = gy(x, z) - 1;
    for (const q of [-1, 1]) K.A(x + q * 28, y, z, 5, 32, 84, G);
    K.A(x, y + 32, z, 61, 5, 86, C2);
    K.D(44, 7, 85, x, y + 39, z, G, 0.62);
    for (const q of [-1, 1]) K.L(50, 1, 1, x, y + 30, z + q * 43.4, '#ffd98a');
  }
  /* 土のうと積み荷、壊れた壁 */
  for (const [x, z, w, d, h, c] of [
    [300, 130, 14, 34, 16, C1],
    [330, -60, 34, 12, 15, G],
    [180, 330, 14, 30, 16, C2],
    [60, 340, 34, 12, 16, C1],
    [-60, 300, 12, 28, 15, '#a5563a'],
    [430, -110, 14, 34, 18, C2],
    [230, 440, 34, 14, 16, G],
    [430, 210, 30, 14, 16, '#a5563a'],
    [-330, 250, 14, 30, 16, C1],
    [90, 460, 14, 30, 18, C2]
  ])
    K.B(x, z, w, d, h, c);
  for (const [x, z, r, h] of [
    [260, 250, 24, 46],
    [-220, 220, 22, 40],
    [420, 310, 26, 60],
    [470, -20, 24, 48],
    [30, 500, 26, 50],
    [-360, 470, 28, 56],
    [330, -330, 26, 52],
    [190, -300, 18, 30]
  ])
    K.rock(x, z, r, h, rk, 0.8);
  const out = K.done(),
    L = [],
    old = sol.length;
  for (let n = 0; n < 2600 && L.length < 230; n++) {
    const x = rnd() * 1080 - 540,
      z = rnd() * 540,
      r = Math.hypot(x, z);
    if (r < 285 || Math.abs(z) < 14 || Math.sin(x * 0.013 + 2) * Math.cos(z * 0.015) < -0.12) continue;
    if (sol.some(b => x > b.x0 - 13 && x < b.x1 + 13 && z > b.z0 - 13 && z < b.z1 + 13)) continue;
    if (L.some(q => Math.hypot(q[0] - x, q[1] - z) < 24)) continue;
    const s = 0.8 + rnd() * 0.6;
    L.push([x, z, s, 0], [-x, -z, s, 0]);
  }
  for (let i = 0; i < 110; i++) {
    const a = rnd() * PI * 2,
      r = 590 + rnd() * 190,
      q = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
    L.push([(Math.sin(a) * r) / q, (Math.cos(a) * r) / q, 1 + rnd() * 0.5, 0]);
  }
  const trees = mkTrees(W, sol, L, TREEY(), gy);
  for (let i = sol.length - 1; i >= old; i--)
    if (Math.abs(sol[i].x0) > 560 || Math.abs(sol[i].z0) > 560) sol.splice(i, 1);
  return { ...out, trees };
}
