/* ===== ジャングル =====
   大木の森を、浅い川がS字に流れる。真ん中に石の遺跡と橋。両わきに、歩いて登れる丘。
   木の幹と岩で射線が切れ、草で足元が隠れる。木は倒せる(tree.js)。全部、中心で点対称 */
const JUNGLE = {
  cx: z => 96 * Math.sin((clamp(z, -900, 900) * PI) / 460),
  w: 34,
  wet: -3.2,
  hill: [
    [330, -250, 150, 46],
    [-300, -40, 105, 26],
    [360, 330, 120, 30]
  ],
  /* 開けた所 [x, z, 半径]。木を置かない */
  open: [
    [190, 160, 62],
    [-150, 330, 56],
    [250, -60, 48]
  ]
};
function mkJungle(W, sol) {
  const { cx, w: rw, hill, open } = JUNGLE;
  const f0 = (x, z) => {
    const r = Math.abs(x - cx(z)),
      bed = -8.5 * (1 - sm(rw * 0.45, rw + 16, r));
    let h = 0;
    for (const [a, b, q, t] of hill)
      for (const s of [-1, 1]) {
        const d = Math.hypot(x - a * s, z - b * s);
        h = Math.max(h, t * (1 - sm(q * 0.3, q, d)));
      }
    const b = 1.6 * (1 + Math.sin(x * 0.021 + z * 0.013) * Math.cos(z * 0.024 - x * 0.009)) * sm(rw + 10, rw + 60, r),
      R0 = Math.hypot(x, z),
      far = sm(600, 1050, R0) * 120 * (1.1 + Math.cos(x * 0.008 + z * 0.003) * Math.cos(z * 0.01));
    return h * sm(rw + 14, rw + 60, r) + b * sm(70, 110, R0) + far + bed;
  };
  const tex = canvas(512, 512, g => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3400; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '60,70,40' : rnd() < 0.5 ? '240,236,200' : '110,82,50'},${0.06 + rnd() * 0.13})`;
      const s = 2 + rnd() * 9;
      g.fillRect(rnd() * 512, rnd() * 512, s, 1 + rnd() * 3);
    }
  });
  const K = mapKit(
      W,
      sol,
      f0,
      (x, z, y, sl) => {
        const q = new T.Color(sl > 0.6 ? '#6d5a3c' : '#5f7a3c'),
          r = Math.abs(x - cx(z));
        if (y < 0.6 && r < rw + 26) return q.lerp(new T.Color('#8a7450'), clamp((rw + 26 - r) / 24, 0, 1));
        return q.lerp(new T.Color('#46652f'), clamp(0.4 + 0.45 * Math.sin(x * 0.026) * Math.cos(z * 0.019), 0, 1));
      },
      tex,
      44,
      { lim: 545, fl: -14, ce: -12, wall: '#6d5a3c', floor: '#6d5a3c', roof: '#6d5a3c', cov: [], hole: [] }
    ),
    { gy } = K,
    st = '#8b8c78',
    s2 = '#75776a',
    ms = '#6a7d4c';
  /* 川 */
  {
    const P = [];
    for (let z = -900; z < 900; z += 20) {
      const e = (q, o) => [cx(q) + o, JUNGLE.wet, q],
        r = rw + 20;
      P.push(...e(z, -r), ...e(z + 20, -r), ...e(z, r), ...e(z, r), ...e(z + 20, -r), ...e(z + 20, r));
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    const m = mesh(
      g,
      new T.MeshStandardMaterial({
        color: '#4f7a72',
        roughness: 0.18,
        metalness: 0.25,
        transparent: true,
        opacity: 0.78
      }),
      false
    );
    m.receiveShadow = true;
    W.add(m);
  }
  /* 真ん中の遺跡: 川をまたぐ石の橋と、両岸の段々の神殿。下は川、中は通り抜けられる */
  {
    for (const s of [-1, 1]) {
      const b = { x0: -62, x1: 62, z0: -15, z1: 15, y0: 9, h: 14 };
      if (s < 0) continue;
      sol.push(b);
      K.bx.push([124, 5, 30, 0, 11.5, 0, st]);
      for (const z of [-14, 14]) K.bx.push([124, 2.4, 2, 0, 15.2, z, s2]);
    }
    for (const x of [22, 52]) K.B(x, 0, 8, 26, 9 - gy(x, 0), s2);
    K.ramp('x', 104, 62, 0, 26, 0, 14, st);
    /* 神殿: 3段。1段目の中が四角い広間で、4方向に口がある */
    const X = 138,
      Z = -96;
    for (const [a, b] of [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1]
    ])
      K.A(X + a * 32, -2, Z + b * 32, 36, 32, 36, st);
    K.A(X, 26, Z, 100, 8, 100, st);
    K.A(X, 34, Z, 74, 20, 74, s2);
    K.A(X, 54, Z, 46, 18, 46, st);
    for (const [a, b] of [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1]
    ]) {
      K.D(3, 34, 3, X + a * 52, 17, Z + b * 14, s2);
      K.A(X + a * 16, 72, Z + b * 16, 9, 16, 9, s2);
    }
    K.D(100.6, 3, 100.6, X, 29, Z, ms);
    K.D(74.6, 2.4, 74.6, X, 48, Z, ms);
    K.L(4, 1, 4, X, 25.4, Z, '#ffcf7a');
    /* 外から2段目へ上がる坂 */
    K.ramp('x', X + 128, X + 50, Z, 24, 0, 34, st);
  }
  /* 墜ちた輸送機: 真っ二つの胴。中を通れる */
  {
    const x = 210,
      z = 236,
      c = '#8a9284',
      y = gy(x, z);
    for (const q of [-1, 1]) {
      K.A(x - 34, y - 2, z + q * 15, 72, 25, 5, c);
      K.A(x + 62, y - 2, z + 20 + q * 15, 52, 21, 5, c);
    }
    K.A(x - 34, y + 23, z, 72, 5, 35, c);
    K.A(x + 62, y + 19, z + 20, 52, 5, 35, c);
    K.D(38, 3, 96, x - 40, y + 27, z + 10, '#7a8276', 0.8, 0.04, 0.05);
    K.D(8, 34, 20, x + 84, y + 34, z + 20, '#c9663a', 0.5, 0.1, 0);
    for (let i = 0; i < 6; i++) K.D(1, 3, 35.4, x - 64 + i * 12, y + 16, z, '#6c7368');
    K.D(16, 1, 30, x + 14, y + 3, z + 4, '#5e645b', 1, 0.3, 0.4);
  }
  /* 岩 */
  const rk = ['#7d7f6a', '#6c6f5d', '#8d8d76', '#62664f'];
  for (const [x, z, r, h] of [
    [70, 150, 20, 34],
    [300, 60, 26, 46],
    [120, 330, 22, 38],
    [-60, 210, 17, 26],
    [410, -90, 30, 58],
    [210, -200, 20, 30],
    [450, 180, 24, 44],
    [60, -330, 24, 42],
    [300, 460, 28, 50],
    [470, 420, 26, 40],
    [-130, 440, 24, 44],
    [170, -430, 22, 34],
    [420, -420, 34, 62]
  ])
    K.rock(x, z, r, h, rk, 0.82);
  /* 倒れた大木(低い隠れ場所) */
  for (const [x, z, a, l] of [
    [140, 60, 'x', 54],
    [-90, 130, 'z', 48],
    [340, 220, 'z', 56],
    [40, 420, 'x', 50],
    [250, 350, 'x', 44]
  ])
    K.tube(x, z, 5, l, a, 3.6, '#5a4631');
  const out = K.done();
  /* 木と草。同じ所に重ねない */
  const L = [],
    G = [],
    clear = (x, z, m) =>
      !sol.some(b => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m) &&
      Math.abs(x - cx(z)) > rw + 6 &&
      !open.some(([a, b, r]) => Math.hypot(x - a, z - b) < r || Math.hypot(x + a, z + b) < r);
  const old = sol.length;
  for (let n = 0; n < 2600 && L.length < 400; n++) {
    const x = rnd() * 1080 - 540,
      z = rnd() * 540;
    if (!clear(x, z, 11) || L.some(q => Math.hypot(q[0] - x, q[1] - z) < 24)) continue;
    if (Math.abs(z) < 14) continue;
    const s = 0.8 + rnd() * 0.5,
      k = rnd() < 0.26 ? 1 : 0;
    L.push([x, z, s, k], [-x, -z, s, k]);
  }
  /* 端の外にも森を続ける(当たりは届かない所) */
  for (let i = 0; i < 120; i++) {
    const a = rnd() * PI * 2,
      r = 590 + rnd() * 190,
      q = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
    L.push([(Math.sin(a) * r) / q, (Math.cos(a) * r) / q, 1 + rnd() * 0.5, 0]);
  }
  const trees = mkTrees(W, sol, L, TREEJ(), gy);
  /* 端の外の当たりは捨てる */
  for (let i = sol.length - 1; i >= old; i--)
    if (Math.abs(sol[i].x0) > 560 || Math.abs(sol[i].z0) > 560) sol.splice(i, 1);
  for (let n = 0; n < 2600 && G.length < 900; n++) {
    const x = rnd() * 1080 - 540,
      z = rnd() * 540;
    if (!sol.slice(0, old).some(b => x > b.x0 - 3 && x < b.x1 + 3 && z > b.z0 - 3 && z < b.z1 + 3) && gy(x, z) > -1.5) {
      const s = 0.75 + rnd() * 0.75;
      G.push([x, z, s], [-x, -z, s]);
    }
  }
  mkGrass(W, G, ['#5d8a3a', '#4a7a35', '#77a048', '#3d6a30'], gy);
  return { ...out, trees };
}
