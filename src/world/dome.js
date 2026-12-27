/* ===== 競技場(球技用) =====
   四方の壁は走れる。両端の中央にゴール。床の上に、跳び乗れる低い台が4つ */
const DOME = { x: 112, z: 152, h: 120 };
function mkDome(W, sol) {
  const { x: X, z: Z, h: H } = DOME,
    gw = BALLG.w,
    gh = BALLG.h,
    L = [],
    gl = [],
    S = (x, y, z, w, h, d, c, see = true) => {
      sol.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: y - h / 2, h: y + h / 2 });
      if (see) L.push([w, h, d, x, y, z, c]);
    },
    wall = '#a3b1c4',
    t = 12;
  for (const s of [-1, 1]) {
    S(s * (X + t / 2), H / 2, 0, t, H, Z * 2 + 90, wall);
    /* 端の壁は、ゴールの穴を残して3枚 */
    const w = X - gw;
    for (const q of [-1, 1]) S(q * (gw + w / 2), H / 2, s * (Z + t / 2), w, H, t, wall);
    S(0, (H + gh) / 2, s * (Z + t / 2), gw * 2, H - gh, t, wall);
    /* ゴールの奥 */
    const c = s > 0 ? '#ffc93c' : '#ff5b3a';
    S(0, gh / 2, s * (Z + 40), gw * 2, gh, 4, '#2b313c');
    S(0, gh + 2, s * (Z + 26), gw * 2, 4, 30, '#2b313c');
    for (const q of [-1, 1]) S(q * (gw + 2), gh / 2, s * (Z + 27), 4, gh, 28, '#2b313c');
    for (const [a, b, e, f] of [
      [gw * 2 + 6, 3, 0, gh + 1.5],
      [3, gh, gw + 1.5, gh / 2],
      [3, gh, -gw - 1.5, gh / 2]
    ])
      gl.push([a, b, 2, e, f, s * (Z - 0.6), c]);
    L.push([gw * 2, 0.4, 26, 0, 0.25, s * (Z + 14), c]);
    /* 観客席の灯り。壁の上 */
    for (let i = -7; i <= 7; i++) gl.push([1.2, 5, 10, s * (X - 0.4), H - 12, i * 19, i % 3 ? '#4d6b92' : '#bfe0ff']);
    for (let i = 0; i < 3; i++) {
      gl.push([0.8, 0.9, Z * 2, s * (X - 0.3), 26 + i * 26, 0, i % 2 ? '#2f4a6a' : '#7cc4ff']);
      L.push([1.6, 5, Z * 2, s * (X - 0.6), 14 + i * 26, 0, '#cfd8e4']);
    }
    for (const q of [-1, 1]) {
      S(q * 70, 6, s * 62, 30, 12, 30, '#c3ccd8');
      gl.push([30.4, 1, 30.4, q * 70, 11.2, s * 62, '#ffb04a']);
    }
  }
  /* 天井の骨と灯り */
  for (let i = -3; i <= 3; i++) {
    L.push([X * 2, 5, 4, 0, H + 6, i * 44, '#7d8a9c']);
    gl.push([60, 1, 3, -50, H + 3, i * 44, '#e6f1ff'], [60, 1, 3, 50, H + 3, i * 44, '#e6f1ff']);
  }
  /* 床と線 */
  const f = [[X * 2, 0.3, Z * 2, 0, 0, 0, '#5f9a80']];
  for (let i = -5; i <= 5; i += 2) f.push([X * 2, 0.34, 27.6, 0, 0.01, i * 27.6, '#6cab8e']);
  f.push([X * 2, 0.5, 2, 0, 0.02, 0, '#f4efe4']);
  for (const s of [-1, 1])
    f.push([X * 2, 0.5, 1.4, 0, 0.02, s * 96, '#f4efe4'], [1.4, 0.5, Z * 2, s * (X - 6), 0.02, 0, '#f4efe4']);
  L.push(...f);
  const g = detail(new T.MeshLambertMaterial({ vertexColors: true, map: grimeTex(true) }), 3);
  W.add(mesh(boxes(L), g));
  W.add(mesh(boxes(gl), new T.MeshBasicMaterial({ vertexColors: true }), false));
  const c = new T.Mesh(
    new T.RingGeometry(27, 28.6, 64).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: '#f4efe4' })
  );
  c.position.y = 0.4;
  W.add(c);
}
const BALLG = { w: 52, h: 56 };
