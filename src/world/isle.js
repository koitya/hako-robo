/* ===== 大孤島(バトロワ専用) =====
   一辺2kmの島。ほかのマップの3倍以上の広さで、12機がばらばらに始まる。
   真ん中に管制塔、まわりに街・貯油所・港・陸上戦艦・森・台地が2つずつ(中心で点対称)。
   間の草地にも、岩・小屋・壁を散らして、どこでも身を隠せるようにする */
const ISLE = {
  /* 陸の半径と、海面の高さ */
  r: 940,
  wet: -2,
  y: 5,
  /* 台地 [x, z, 半径, 高さ]。真ん中は平らで、まわりは走って登れる坂 */
  hill: [
    [-330, 330, 210, 58],
    [700, 400, 170, 40],
    [90, -760, 150, 34]
  ],
  town: [470, -260],
  tank: [250, 640],
  port: [800, -120],
  ship: [560, 170],
  wood: [
    [60, -450, 170],
    [-640, 420, 150]
  ],
  /* 道: 点から点へ */
  road: [
    [0, 0, 470, -260],
    [470, -260, 800, -120],
    [0, 0, 250, 640],
    [250, 640, 700, 400],
    [470, -260, 90, -760]
  ]
};
/* 海面の絵 */
const seaTex = () =>
  canvas(512, 512, g => {
    g.fillStyle = '#2f8fa6';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const x = rnd() * 512,
        y = rnd() * 512,
        l = 14 + rnd() * 60;
      g.strokeStyle = rnd() < 0.55 ? `rgba(190,240,245,${0.1 + rnd() * 0.24})` : `rgba(10,60,90,${0.12 + rnd() * 0.2})`;
      g.lineWidth = 1 + rnd() * 3;
      for (const X of [x, x - 512]) {
        g.beginPath();
        g.moveTo(X, y);
        g.quadraticCurveTo(X + l / 2, y - 5 - rnd() * 6, X + l, y);
        g.stroke();
      }
    }
  });
const isleRoad = (x, z) => {
  let m = 1e9;
  for (const s of [-1, 1])
    for (const [a, b, c, d] of ISLE.road) {
      const X = c - a,
        Z = d - b,
        t = clamp(((x * s - a) * X + (z * s - b) * Z) / (X * X + Z * Z), 0, 1);
      m = Math.min(m, Math.hypot(x * s - a - X * t, z * s - b - Z * t));
    }
  return m;
};
function mkIsle(W, sol, roofs) {
  const { hill, town, tank, port, ship, wood, wet } = ISLE,
    /* 平らにならす所 */
    flat = [
      [0, 0, 170],
      [...town, 210],
      [...tank, 170],
      [...port, 160],
      [...ship, 170]
    ];
  const f0 = (x, z) => {
    const r = Math.hypot(x, z),
      e = r + 26 * Math.sin(Math.atan2(Math.abs(x * z), x * x - z * z) * 5);
    let fl = 1,
      h = 0;
    for (const s of [-1, 1]) {
      for (const [a, b, q] of flat) fl = Math.min(fl, sm(q * 0.75, q * 1.25, Math.hypot(x - a * s, z - b * s)));
      for (const [a, b, q, t] of hill) h = Math.max(h, t * (1 - sm(q * 0.42, q, Math.hypot(x - a * s, z - b * s))));
    }
    const w = 7 * (1 + Math.sin(x * 0.011 + z * 0.006) * Math.cos(z * 0.012 - x * 0.005)) * fl;
    return lerp(ISLE.y + Math.max(h, w), -16, sm(ISLE.r - 70, ISLE.r + 45, e));
  };
  const tex = canvas(512, 512, g => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '70,74,44' : rnd() < 0.5 ? '244,238,206' : '120,98,66'},${0.05 + rnd() * 0.13})`;
      g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 10, 1 + rnd() * 3);
    }
  });
  const K = mapKit(
      W,
      sol,
      f0,
      (x, z, y, sl) => {
        if (y < 3.2) return '#d9c693';
        if (sl > 0.42) return '#8d7f66';
        const d = isleRoad(x, z);
        if (d < 15) return '#8a8780';
        const q = new T.Color('#8a9a55').lerp(
          new T.Color('#6f8a48'),
          clamp(0.5 + 0.5 * Math.sin(x * 0.017) * Math.cos(z * 0.014), 0, 1)
        );
        return d < 24 ? q.lerp(new T.Color('#a2936c'), 0.6) : q;
      },
      tex,
      44,
      { lim: 990, step: 17, fl: -18, ce: -16, wall: '#8d7f66', floor: '#8d7f66', roof: '#8d7f66', cov: [], hole: [] }
    ),
    { gy } = K,
    wh = '#d5d2c8',
    gr = '#8f9698',
    dk = '#565d66',
    or = '#c9663a',
    CT = ['#c2553b', '#3f7fa8', '#cf9a3a', '#5a8f6a', '#b9b4a6'],
    pk = a => a[(rnd() * a.length) | 0];
  /* ----- 真ん中: 管制塔。3段の輪と、2基の昇降機 ----- */
  {
    const y = gy(0, 0);
    for (const [x, z] of [
      [34, 34],
      [34, -34]
    ])
      K.A(x, y - 4, z, 16, 128, 16, gr);
    for (const [q, t, w] of [
      [46, 6, 108],
      [92, 6, 92],
      [122, 8, 76]
    ]) {
      /* 真ん中に穴のあいた床 */
      K.A(0, y + q, w / 2 - 14, w, t, 28, wh);
      K.A(w / 2 - 14, y + q, 0, 28, t, w - 56, wh);
      K.D(w + 1.4, 1.6, 2, 0, y + q + t + 0.6, w / 2, or);
      K.D(2, 1.6, w + 1.4, w / 2, y + q + t + 0.6, 0, or);
      K.L(w * 0.8, 0.8, 0.6, 0, y + q + 2, w / 2 + 0.3, '#ffd79a');
    }
    K.A(0, y + 130, 0, 22, 34, 11, dk);
    K.D(2, 60, 2, 0, y + 190, 0, or);
    K.D(40, 3, 3, 0, y + 176, 0, dk);
    K.lift(0, 78, 20, y + 1, y + 52);
    /* 広場の低い壁と、入口の門 */
    for (const [x, z, w, d] of [
      [112, 40, 7, 50],
      [112, -40, 7, 50],
      [54, 116, 56, 7],
      [-54, 116, 56, 7]
    ])
      K.B(x, z, w, d, 20, gr);
    for (const [x, z] of [
      [74, 74],
      [-74, 74]
    ])
      K.B(x, z, 22, 22, 13, CT[2]);
  }
  /* ----- 街: 崩せるビル ----- */
  const TRIM = [],
    bk = bldgKit(W, sol, roofs, TRIM, 0.05),
    tone = ['#b8a98f', '#c2a184', '#9fb0ac', '#cbbfa8', '#ad8f80'];
  for (const [x, z, w, d, h, low, cuts] of [
    [-92, -70, 64, 60, 88, 0, [['x', 0, 32, 0, 36]]],
    [0, -96, 52, 46, 44, 1, []],
    [
      84,
      -78,
      58,
      66,
      124,
      0,
      [
        ['z', 0, 32, 0, 36],
        ['x', 0, 30, 72, 36]
      ]
    ],
    [-104, 40, 50, 74, 58, 0, [['z', 0, 30, 0, 36]]],
    [96, 44, 66, 54, 78, 0, [['x', 0, 32, 0, 36]]],
    [-24, 96, 74, 46, 62, 0, [['z', 0, 32, 0, 36]]],
    [58, 110, 40, 40, 29, 1, []]
  ])
    for (const s of [-1, 1])
      bk.solidB(
        s * (town[0] + x),
        s * (town[1] + z),
        w,
        h + gy(...town),
        d,
        tone[Math.abs((x + z) | 0) % 5],
        !low,
        cuts.map(([a, o, W0, y0, H]) => [a, o * s, W0, y0, H + (y0 ? 0 : gy(...town))])
      );
  if (TRIM.length) W.add(mesh(boxes(TRIM), detail(new T.MeshLambertMaterial({ vertexColors: true }), 2)));
  /* ----- 貯油所: 丸いタンクと配管 ----- */
  {
    const [X, Z] = tank;
    for (const [x, z, r, h] of [
      [-70, -50, 34, 40],
      [20, -64, 34, 40],
      [-56, 48, 30, 52],
      [36, 26, 40, 34],
      [104, -34, 22, 60]
    ]) {
      K.C(X + x, Z + z, r, h, wh, 1, 22);
      K.D(r * 1.2, 1, 3, X + x, gy(X + x, Z + z) + h + 0.4, Z + z, or);
    }
    K.tube(X - 20, Z - 6, 5, 150, 'x', 13, or);
    K.tube(X + 70, Z + 4, 4, 90, 'z', 11, gr);
    K.B(X + 96, Z + 66, 44, 30, 26, CT[4]);
    K.B(X - 116, Z, 26, 54, 22, CT[1]);
  }
  /* ----- 港: コンテナの列と、荷揚げのクレーン ----- */
  {
    const [X, Z] = port;
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        if ((i * 5 + j * 3) % 7 === 0) continue;
        const n = 1 + ((i * 3 + j * 5) % 3);
        K.B(X - 74 + j * 34, Z - 120 + i * 46, 14, 32, n * 12.5, CT[(i + j * 2) % 5]);
      }
    for (const z of [-90, 60]) {
      const y = gy(X + 88, Z + z);
      for (const a of [-16, 16]) for (const b of [-14, 14]) K.A(X + 88 + a, y - 14, Z + z + b, 6, 104, 6, or);
      K.A(X + 88, y + 90, Z + z, 44, 6, 40, or);
      K.A(X + 60, y + 98, Z + z, 190, 5, 10, or);
      K.D(4, 34, 4, X + 88, y + 116, Z + z, dk);
      K.D(10, 8, 12, X + 0, y + 92, Z + z, CT[2]);
    }
  }
  /* ----- 陸上戦艦の残骸 ----- */
  landShip(K, ...ship);
  /* ----- 台地: 上に見張り小屋と、走れる壁 ----- */
  for (const [x, z, , h] of hill) {
    K.B(x, z, 34, 34, 22, gr);
    K.A(x, gy(x, z) + 30, z, 46, 4, 46, or);
    for (const [a, b] of [
      [-18, -18],
      [18, -18],
      [-18, 18],
      [18, 18]
    ])
      K.A(x + a, gy(x, z) + 20, z + b, 3, 12, 3, dk);
    K.B(x + 62, z + 10, 7, 78, 30, wh);
    if (h > 50) K.B(x - 58, z - 30, 90, 7, 30, wh);
  }
  /* ----- 草地に散らす物。まわりが空いている所だけ ----- */
  const spot = (x, z, m) =>
      !sol.some(b => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m) && Math.hypot(x, z) < ISLE.r - 90,
    rk = ['#8a8676', '#79766a', '#9a9482', '#6c6a60'];
  let nr = 0;
  for (let n = 0; n < 1500; n++) {
    const x = (rnd() * 2 - 1) * 900,
      z = rnd() * 900,
      m = 46;
    if (!spot(x, z, m) || isleRoad(x, z) < 34 || Math.hypot(x, z) < 90) continue;
    if (wood.some(([a, b, r]) => Math.hypot(x - a, z - b) < r || Math.hypot(x + a, z + b) < r)) continue;
    const k = rnd();
    if (k < 0.3 && nr < 22) {
      nr++;
      K.rock(x, z, 15 + rnd() * 16, 26 + rnd() * 30, rk, 0.8);
    } else if (k < 0.55) {
      /* 小屋: 屋根に乗れる */
      const w = 30 + rnd() * 16,
        d = 24 + rnd() * 14,
        h = 22 + rnd() * 8;
      K.B(x, z, w, d, h, pk(tone));
      K.D(w + 4, 2, d + 4, x, gy(x, z) + h + 0.2, z, pk(['#a5563f', '#4f6b7a', '#6d6a5e']));
    } else if (k < 0.8) {
      const a = rnd() < 0.5;
      K.B(x, z, a ? 44 : 6, a ? 6 : 44, 21, wh);
      K.B(x + (a ? 19 : 14), z + (a ? 14 : 19), a ? 6 : 26, a ? 26 : 6, 21, gr);
    } else K.B(x, z, 14, 32, 12.5 * (1 + ((rnd() * 2) | 0)), pk(CT));
  }
  const out = K.done();
  /* ----- 森 ----- */
  const L = [],
    clear = (x, z) => spot(x, z, 9) && !L.some(q => Math.hypot(q[0] - x, q[1] - z) < 25);
  for (const [a, b, r] of wood)
    for (let n = 0; n < 420 && L.length < 200; n++) {
      const t = rnd() * PI * 2,
        l = Math.sqrt(rnd()) * r,
        x = a + Math.sin(t) * l,
        z = b + Math.cos(t) * l;
      if (!clear(x, z) || isleRoad(x, z) < 20) continue;
      const s = 0.75 + rnd() * 0.45,
        k = rnd() < 0.3 ? 1 : 0;
      L.push([x, z, s, k], [-x, -z, s, k]);
    }
  for (let n = 0; n < 500 && L.length < 270; n++) {
    const x = (rnd() * 2 - 1) * 860,
      z = rnd() * 860;
    if (clear(x, z) && isleRoad(x, z) > 22) L.push([x, z, 0.7 + rnd() * 0.4, 1], [-x, -z, 0.7 + rnd() * 0.4, 1]);
  }
  const trees = mkTrees(W, sol, L, TREEJ(), gy);
  const G = [];
  for (let n = 0; n < 1500 && G.length < 1000; n++) {
    const x = (rnd() * 2 - 1) * 850,
      z = rnd() * 850;
    if (spot(x, z, 3) && isleRoad(x, z) > 18) {
      const s = 0.8 + rnd() * 0.7;
      G.push([x, z, s], [-x, -z, s]);
    }
  }
  mkGrass(W, G, ['#7d9448', '#6d8a42', '#94a058', '#5f7d3c'], gy);
  /* 海 */
  const wt = seaTex();
  wt.repeat.set(30, 30);
  const sea = new T.Mesh(new T.PlaneGeometry(5200, 5200).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: wt }));
  sea.position.y = wet;
  W.add(sea);
  return { ...out, trees, wreck: bk.wreck };
}
