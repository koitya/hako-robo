/* ===== 月面: 巨大クレーター基地 =====
   真ん中に直径430・深さ60の丸い穴。内側の壁は走れる。斜めの4方向は長い坂で、底まで走って降りられる。
   穴の上を4本の通路の管が渡り、割れたドームの輪につながる(屋根は道、中は隠れ道、空からの射線切り)。
   穴の外は平らで、ロケットの発射台・電波望遠鏡・射出レール・大きな岩が立つ。全部、中心で点対称 */
const CRATER = {
  R: 215,
  deep: 60,
  /* 坂: 幅の半分と長さ */
  hw: 30,
  len: 170,
  /* ドームの輪の内側と外側 */
  r1: 60,
  r2: 80
};
function mkCrater(W, sol) {
  const { R: R0, deep, hw, len, r1, r2 } = CRATER,
    dent = [
      [410, 110, 38, 10],
      [170, 440, 34, 9],
      [330, -235, 30, 8],
      [40, -500, 32, 8]
    ];
  const f0 = (x, z) => {
    const r = Math.hypot(x, z);
    if (r <= R0) return -deep;
    let up = 0;
    for (const [a, b, q, dp] of dent)
      for (const s of [-1, 1]) {
        const d = Math.hypot(x - a * s, z - b * s) / q;
        if (d < 1.5) up += -dp * (1 - sm(0.2, 1, d)) + 2.2 * Math.exp(-(((d - 1.05) / 0.2) ** 2));
      }
    up +=
      sm(600, 1050, r) * 150 * (0.55 + 0.45 * Math.cos(x * 0.012 + z * 0.007) * Math.cos(z * 0.013 - x * 0.005)) +
      sm(600, 800, r) * 14 * Math.cos(x * 0.05) * Math.cos(z * 0.043);
    let y = lerp(-deep, up, sm(10, 22, r - R0));
    /* 斜めの坂。u=外向き、v=横 */
    const u = (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2 - R0,
      v = Math.abs(Math.abs(x) - Math.abs(z)) * Math.SQRT1_2;
    if (u < len) y = Math.min(y, lerp(-deep + deep * clamp(u / len, 0, 1), up, sm(10, 22, v - hw)));
    return y;
  };
  const dust = canvas(1024, 1024, g => {
    g.fillStyle = '#e4e4e6';
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 7000; i++) {
      g.fillStyle = `rgba(${rnd() < 0.6 ? '60,62,70' : '255,255,255'},${0.06 + rnd() * 0.16})`;
      g.fillRect(rnd() * 1024, rnd() * 1024, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 1024,
        y = rnd() * 1024,
        q = 5 + rnd() * rnd() * 46,
        a = g.createRadialGradient(x, y, q * 0.25, x, y, q);
      a.addColorStop(0, 'rgba(50,52,60,.42)');
      a.addColorStop(0.7, 'rgba(50,52,60,.2)');
      a.addColorStop(0.82, 'rgba(255,255,255,.5)');
      a.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = a;
      g.fillRect(x - q, y - q, q * 2, q * 2);
    }
  });
  const RB = ['#8d9099', '#7f828c', '#989ba3', '#757882'],
    band = y => RB[((Math.floor((y + 200) / 7.5) % 4) + 4) % 4],
    K = mapKit(
      W,
      sol,
      f0,
      (x, z, y, sl) => {
        const r = Math.hypot(x, z),
          a = Math.atan2(x, z);
        if (y < -deep + 1) return new T.Color('#7e8290').lerp(new T.Color('#5f636f'), clamp(r / R0, 0, 1) ** 3);
        /* 穴から飛び散った、明るいすじ */
        const ray = Math.max(0, Math.sin(a * 7 + Math.sin(a * 3) * 2)) ** 4 * (1 - sm(300, 620, r));
        return new T.Color('#a4a7b0')
          .lerp(new T.Color('#d6d8de'), ray * 0.8)
          .lerp(new T.Color('#777a85'), clamp(sl * 1.2, 0, 0.8));
      },
      dust,
      110,
      { lim: 545, fl: -deep, ce: -4, wall: band, floor: '#777', roof: '#777', cov: [], hole: [] }
    ),
    { gy, gs } = K,
    wh = '#d3d5da',
    gr = '#8b9099',
    or = '#d07f36',
    dk = '#4b505b',
    rk = ['#8d9099', '#7f828c', '#989ba3', '#757882'];
  /* 穴の壁。坂の口で切る */
  const wall = (F, B) => cliffWall(K, sol, F, B, 0, { band, cap: '#a9acb5', amp: 1 }),
    at = (r, a) => [Math.sin(a) * r, Math.cos(a) * r],
    gap = Math.asin(hw / R0),
    arc = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
  for (const m of [0, PI / 2]) {
    const L = arc(m - PI / 4 + gap, m + PI / 4 - gap, 7);
    wall(
      L.map(a => at(R0, a)),
      L.map(a => at(R0 + 36, a))
    );
  }
  for (const a of [PI / 4, (3 * PI) / 4])
    for (const s of [-1, 1]) {
      const [ux, uz] = at(1, a),
        p = (u, v) => [ux * u - uz * v * s, uz * u + ux * v * s],
        U = arc(R0 * Math.cos(gap), R0 + len * 0.94, 4);
      wall(
        U.map(u => p(u, hw)),
        U.map(u => p(u, hw + 36))
      );
    }

  /* ===== 真ん中の輪と、割れたドーム ===== */
  /* 円の一部を、当たりつきの厚い板に */
  const ring = (a, b, x0, x1, y0, y1, c, n) => {
    arcSolid(sol, x0, x1, a, b, n, y0, y1);
    const cyl = r => new T.CylinderGeometry(r, r, y1 - y0, n, 1, true, a, b - a).translate(0, (y0 + y1) / 2, 0),
      flip = g => {
        const q = g.toNonIndexed(),
          p = q.attributes.position.array;
        for (let i = 0; i < p.length; i += 9)
          for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];
        return q;
      },
      flat = (y, up) => {
        const P = [];
        for (let i = 0; i < n; i++) {
          const [A, B, C, D] = [
              [x0, i],
              [x1, i],
              [x1, i + 1],
              [x0, i + 1]
            ].map(([r, j]) => {
              const q = at(r, lerp(a, b, j / n));
              return [q[0], y, q[1]];
            }),
            L = up ? [A, B, C, A, C, D] : [A, C, B, A, D, C];
          for (const q of L) P.push(...q);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        return g;
      };
    gs.push([cyl(x1), c], [flip(cyl(x0)), c], [flat(y1, true), c], [flat(y0, false), c]);
    /* 切り口 */
    if (b - a < 6)
      for (const e of [a, b]) {
        const [x, z] = at((x0 + x1) / 2, e);
        gs.push([new T.BoxGeometry(0.3, y1 - y0, x1 - x0).rotateY(e).translate(x, (y0 + y1) / 2, z), c]);
      }
  };
  ring(0, PI * 2, r1, r2, -6, 0, gr, 32);
  ring(0, PI * 2, r2 - 0.4, r2 + 1.2, -7.5, 1.4, or, 32);
  /* 輪を支える、曲がった壁。底では8つの入口になる */
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4;
    ring(a - 0.17, a + 0.17, r1 + 3, r2 - 5, -deep - 2, -6, wh, 3);
    const [x, z] = at(r1 + 2.4, a);
    K.gs.push([new T.BoxGeometry(12, 1.2, 0.8).rotateY(a).translate(x, -deep + 24, z), or]);
  }
  /* 骨組み: 8本の弧。2本は途中で折れている */
  const TOP = 56,
    ribAt = (a, t) => {
      const q = (t * PI) / 2,
        [x, z] = at(Math.cos(q) * (r1 + 5), a);
      return V(x, Math.sin(q) * TOP, z);
    };
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4,
      e = i % 4 === 1 ? 0.45 : 1,
      n = e < 1 ? 4 : 8,
      cv = new T.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, j) => ribAt(a, (e * j) / n)));
    gs.push([new T.TubeGeometry(cv, n * 2, 2, 6), wh]);
    for (let j = 0; j < n; j++) {
      const p = ribAt(a, (e * (j + 0.5)) / n),
        q = ribAt(a, (e * j) / n),
        u = ribAt(a, (e * (j + 1)) / n),
        w = Math.abs(u.x - q.x) / 2 + 1.6,
        d = Math.abs(u.z - q.z) / 2 + 1.6,
        h = Math.abs(u.y - q.y) / 2 + 1.6;
      sol.push({ x0: p.x - w, x1: p.x + w, z0: p.z - d, z1: p.z + d, y0: p.y - h, h: p.y + h });
    }
  }
  ring(0, PI * 2, 4, 13, TOP - 3, TOP + 3, or, 12);
  /* 残ったガラス。薄いので、当たりはない */
  {
    const P = [];
    for (const [i, a, b] of [
      [0, 0, 0.5],
      [0, 0.5, 0.92],
      [2, 0, 0.5],
      [2, 0.25, 0.75],
      [3, 0.5, 0.92],
      [4, 0, 0.5],
      [4, 0.5, 0.92],
      [6, 0, 0.25],
      [6, 0.25, 0.75],
      [7, 0, 0.5]
    ])
      for (let u = 0; u < 3; u++)
        for (let v = 0; v < 3; v++) {
          const g = (p, q) => ribAt(((i + 0.5 + p / 3) * PI) / 4, lerp(a, b, q / 3)),
            [A, B, C, D] = [g(u, v), g(u + 1, v), g(u + 1, v + 1), g(u, v + 1)];
          /* ふちはギザギザに欠けさせる */
          const L = (u + v * 2 + i) % 7 === 3 ? [A, B, D] : [A, B, C, A, C, D];
          for (const q of L) P.push(q.x, q.y, q.z);
        }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    W.add(
      mesh(
        g,
        new T.MeshPhongMaterial({
          color: '#9fd4e8',
          specular: '#ffffff',
          shininess: 90,
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
          side: T.DoubleSide
        }),
        false
      )
    );
  }
  /* 4本の通路の管 */
  skyways(W, sol, [
    ['x', r2 - 3, R0 + 14, 0, 0.4],
    ['z', r2 - 3, R0 + 14, 0, 0.4]
  ]);
  /* 管を支える柱 */
  for (const [x, z] of [
    [R0 - 60, 0],
    [0, R0 - 60]
  ])
    K.A(x, -deep - 1, z, 12, deep - 5, 12, gr);
  /* 穴の底の、背の高さの隠れ場所と岩 */
  for (const [x, z, w, d, h, c] of [
    [128, 52, 30, 12, 15, or],
    [58, -140, 12, 30, 15, '#2f4f86'],
    [-46, -120, 26, 12, 15, wh],
    [150, -66, 12, 26, 15, wh]
  ])
    K.B(x, z, w, d, h, c);
  K.rock(112, 118, 15, 34, rk, 0.8);
  K.rock(-120, 104, 17, 44, rk, 0.8);
  /* 穴のふちの灯り */
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * PI,
      [x, z] = at(R0 + 3, a);
    if (Math.min(Math.abs(Math.sin(2 * a - PI / 2)), 1) < 0.3) continue;
    if (Math.abs(x) < 18 || Math.abs(z) < 18) continue;
    K.D(1.6, 3, 1.6, x, 1.5, z, dk);
    K.L(1.8, 0.8, 1.8, x, 3.2, z, i % 2 ? '#4fd8e6' : '#ffb04a');
  }

  /* ===== 外側 ===== */
  /* 発射台のロケット */
  {
    const x = 296,
      z = -436;
    K.C(x, z, 46, 2.2, gr, 1, 24);
    K.C(x, z, 26, 8, dk, 0.92, 20);
    K.C(x, z, 13, 92, wh, 1, 18);
    K.C(x, z, 13.4, 100, or, 0.98, 18);
    K.C(x, z, 11.5, 124, wh, 0.9, 18);
    K.both(s => gs.push([new T.ConeGeometry(10.6, 30, 18).translate(s * x, 139, s * z), or]));
    for (let i = 0; i < 4; i++) {
      const [a, b] = at(17, (i * PI) / 2 + PI / 4);
      K.D(3, 26, 3, x + a, 18, z + b, or, 0.5);
    }
    K.A(x + 36, 0.5, z, 13, 118, 13, dk);
    for (const y of [40, 74, 106]) K.A(x + 22, y, z, 16, 4, 9, gr);
    for (let y = 12; y < 116; y += 13) K.D(13.6, 1.2, 13.6, x + 36, y, z, or);
    for (const y of [26, 60, 94, 119]) K.L(14, 0.6, 14, x + 36, y, z, '#ff5a3c');
  }
  moonDish(K, sol, 96, -410);
  moonRail(K, 470);
  for (const [x, z, r, h] of [
    [302, -94, 32, 82],
    [396, -168, 36, 112],
    [420, -345, 38, 100],
    [196, -330, 24, 46],
    [300, 104, 30, 64],
    [392, 232, 40, 116],
    [128, 316, 34, 94],
    [262, 430, 38, 88],
    [424, 398, 46, 132],
    [326, 505, 24, 46],
    [80, 492, 30, 66],
    [500, 292, 26, 56]
  ])
    K.rock(x, z, r, h, rk, 0.76);
  /* 居住区の筒と、太陽電池の壁 */
  for (const [x, z, l, ax] of [
    [196, 505, 56, 'x'],
    [372, 30, 54, 'z'],
    [404, -462, 50, 'z']
  ]) {
    K.tube(x, z, 12, l, ax, 11, wh);
    for (const s of [-1, 1])
      K.tube(x + (ax === 'x' ? s * (l / 2 - 5) : 0), z + (ax === 'z' ? s * (l / 2 - 5) : 0), 12.8, 4, ax, 11, or);
    K.L(
      ax === 'x' ? l - 16 : 0.5,
      1.6,
      ax === 'x' ? 0.5 : l - 16,
      x + (ax === 'x' ? 0 : 11.9),
      13,
      z + (ax === 'x' ? 11.9 : 0),
      '#ffe0a0'
    );
  }
  for (const [x, z, v] of [
    [360, 160, 0],
    [214, -284, 1],
    [40, 380, 0],
    [392, -40, 1]
  ]) {
    const y = gy(x, z),
      w = v ? 3 : 46,
      d = v ? 46 : 3;
    K.A(x, y + 4, z, w, 22, d, '#24406e');
    for (const s of [-1, 1]) {
      K.D(v ? 3.8 : 1.2, 23, v ? 1.2 : 3.8, x + (v ? 0 : s * 22.6), y + 15, z + (v ? s * 22.6 : 0), wh);
      K.D(v ? 3.8 : 46, 1.2, v ? 46 : 3.8, x, y + 15 + s * 10.8, z, wh);
      K.A(x + (v ? 0 : s * 14), y - 3, z + (v ? s * 14 : 0), 2.4, 8, 2.4, gr);
    }
    for (let i = -3; i < 4; i++)
      K.D(v ? 3.4 : 0.5, 21, v ? 0.5 : 3.4, x + (v ? 0 : i * 6.4), y + 15, z + (v ? i * 6.4 : 0), '#7f9fd0');
    K.D(v ? 3.4 : 45, 0.5, v ? 45 : 3.4, x, y + 15, z, '#7f9fd0');
  }
  for (const [x, z, w, d, c] of [
    [262, -52, 12, 28, or],
    [60, 268, 28, 12, '#2f4f86'],
    [330, 336, 28, 12, wh],
    [250, -390, 12, 28, wh]
  ])
    K.B(x, z, w, d, 14, c);
  /* 小石 */
  for (let n = 0; n < 200; n++) {
    const x = (rnd() - 0.5) * 1060,
      z = rnd() * 530,
      s = 0.7 + rnd() * 2.2;
    if (sol.some(b => x > b.x0 - 3 && x < b.x1 + 3 && z > b.z0 - 3 && z < b.z1 + 3)) continue;
    K.D(s * 1.5, s, s * 1.2, x, gy(x, z) + s * 0.2, z, rk[n % 4], 0.7, rnd() * 0.6, rnd() * 0.6);
  }
  return K.done();
}
