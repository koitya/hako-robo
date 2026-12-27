/* ===== 小さな作業員たち =====
   発射基地と倉庫で働く、箱の人形。跳ねて、手を振って、ロボが降りてくると驚いて飛び上がる。
   背丈は約3.6(ロボは8m級なので、人は1.7mくらいに見える大きさ) */
let folkM = null;
function folkMake(col, cat) {
  /* 部品ごとに1つの形へまとめ、材質は全員で1つ(描く回数を減らす) */
  folkM = folkM || new T.MeshLambertMaterial({ vertexColors: true });
  const g = new T.Group(),
    in1 = new T.Group(),
    part = (L, x = 0, y = 0, z = 0, sh = false) => {
      const o = new T.Mesh(boxes(L), folkM);
      o.position.set(x, y, z);
      o.castShadow = sh;
      in1.add(o);
      return o;
    },
    K = '#1d2027',
    Y = '#ffc93c',
    F = '#f0c39a';
  g.add(in1);
  if (cat) {
    /* 迷い込んだ猫 */
    const L = [
      [0.9, 0.8, 1.6, 0, 0.75, 0, col],
      [0.95, 0.85, 0.8, 0, 1.35, -0.95, col]
    ];
    for (const x of [-0.3, 0.3]) {
      L.push([0.24, 0.4, 0.2, x, 1.9, -0.95, col], [0.12, 0.16, 0.06, x * 0.75, 1.42, -1.37, K]);
      for (const z of [-0.55, 0.55]) L.push([0.24, 0.4, 0.24, x, 0.2, z, '#f4efe4']);
    }
    part(L, 0, 0, 0, true);
    const t = part([[0.18, 1.1, 0.18, 0, 0.5, 0, col]], 0, 1, 0.8);
    return { g, in1, t, cat, ph: R() * 6, sp: 1, y: 0, v: 0, sc: 1, jp: 1 + R() * 3 };
  }
  part(
    [
      [1.15, 1.25, 0.75, 0, 1.55, 0, col],
      [1.19, 0.22, 0.79, 0, 1.5, 0, '#fff3b8']
    ],
    0,
    0,
    0,
    true
  );
  const legs = [-0.28, 0.28].map(x => part([[0.42, 0.95, 0.5, 0, 0.475, 0, '#2f3b55']], x));
  /* 頭は大きめ。ヘルメット */
  const hd = part(
    [
      [1.0, 0.85, 0.95, 0, 0.42, 0, F],
      [1.16, 0.42, 1.12, 0, 0.92, 0, Y],
      [1.0, 0.1, 0.4, 0, 0.76, -0.65, Y],
      [0.13, 0.18, 0.05, -0.22, 0.42, -0.49, K],
      [0.13, 0.18, 0.05, 0.22, 0.42, -0.49, K]
    ],
    0,
    2.2,
    0,
    true
  );
  const arms = [-1, 1].map(s =>
    part(
      [
        [0.32, 1.05, 0.36, 0, -0.45, 0, col],
        [0.34, 0.28, 0.38, 0, -1.05, 0, F]
      ],
      s * 0.72,
      2.05
    )
  );
  return { g, in1, hd, arms, legs, ph: R() * 6, sp: 0.8 + R() * 0.5, y: 0, v: 0, sc: 1, jp: R() * 2 };
}
/* mode: 0=ふだん 1=手を振る 2=大喜び。jump で一斉に飛び上がる */
function folkTick(f, dt, mode = 0) {
  f.ph += dt * f.sp;
  f.jp -= dt;
  if (f.y <= 0 && f.jp <= 0) {
    f.v = mode === 2 ? 9 + R() * 4 : mode === 1 ? 6 : 4 + R() * 2.5;
    f.jp = mode === 2 ? 0.12 + R() * 0.2 : mode === 1 ? 0.35 + R() * 0.5 : 0.6 + R() * 2.4;
    /* 跳ぶ前にしゃがむ */
    f.sc = 0.72;
  }
  f.v -= 26 * dt;
  const was = f.y;
  f.y = Math.max(0, f.y + f.v * dt);
  if (was > 0 && !f.y) {
    f.sc = 0.74;
    f.v = 0;
  }
  if (f.y > 0) f.sc = damp(f.sc, 1.16, 16, dt);
  else f.sc = damp(f.sc, 1, 11, dt);
  f.in1.position.y = f.y;
  f.in1.scale.set(1 / Math.sqrt(f.sc), f.sc, 1 / Math.sqrt(f.sc));
  if (f.cat) {
    f.t.rotation.x = 0.5 + Math.sin(f.ph * 3) * 0.3;
    f.t.rotation.z = Math.sin(f.ph * 2.2) * 0.5;
    return;
  }
  const up = f.y > 0.05 ? 1 : 0,
    w = mode ? 1 : 0;
  f.arms.forEach((a, i) => {
    const s = i ? 1 : -1;
    a.rotation.z = damp(
      a.rotation.z,
      s * (up || mode === 2 ? 2.5 : 0.12) + (w ? s * (1.2 + Math.sin(f.ph * 9 + i) * 0.5) * (mode === 2 ? 0.2 : 1) : 0),
      14,
      dt
    );
    a.rotation.x = up ? 0 : Math.sin(f.ph * 2 + i * PI) * 0.25;
  });
  f.legs.forEach((l, i) => (l.rotation.x = up ? (i ? 0.5 : -0.4) : 0));
  f.hd.rotation.y = Math.sin(f.ph * 0.9) * 0.5;
  f.hd.rotation.z = Math.sin(f.ph * 1.7) * 0.12;
}
const folkJump = (f, v = 12) => {
  if (f.y > 0.2) return;
  f.v = v * (0.8 + R() * 0.4);
  f.sc = 0.62;
  f.y = 0.01;
};
