/* ===== 宇宙のステージ 2つ =====
   grave=艦の墓場: 折れた戦艦が6隻(3隻ずつ点対称)。船の腹は空洞で、端から端まで飛び抜けられる
   fort=岩の要塞: 中がくりぬかれた大きな小惑星。殻の穴から出入りし、真ん中の塔のまわりで戦う */
const GRAVE = {
  /* [中心x, y, z, 長さの向き(x か z), 長さ, 幅, 高さ, 折れ目(-1〜1。なければ 9)] */
  ship: [
    [210, 150, 60, 'z', 300, 74, 66, 0.12],
    [80, 236, 300, 'x', 260, 62, 54, 9],
    [330, 78, -190, 'x', 250, 66, 58, -0.2],
    [130, 90, -270, 'z', 210, 60, 52, 9],
    [420, 232, 90, 'z', 230, 60, 52, 0.2],
    [60, 66, 150, 'x', 170, 54, 48, 9]
  ],
  wall: 7
};
function mkGrave(W, sol) {
  const CY = 150,
    K = spaceKit(W, sol, CY),
    { L, glow, rock, balls0, both, hull, dk, md, or, pick, S, plate, mk, farBelt } = K,
    t = GRAVE.wall;
  const ship = (cx, cy, cz, ax, len, w, h, br, s) => {
    /* u=長さの向き v=横。箱を、船の向きに合わせて置く */
    const at = (u, y, v) => (ax === 'z' ? [cx + v * s, cy + y, cz + u * s] : [cx + u * s, cy + y, cz + v * s]),
      sz = (a, b, c) => (ax === 'z' ? [c, b, a] : [a, b, c]),
      pl = (u, y, v, a, b, c) => plate(...at(u, y, v), ...sz(a, b, c)),
      bx = (u, y, v, a, b, c, col) => {
        S(...at(u, y, v), ...sz(a, b, c));
        L.push([...sz(a, b, c), ...at(u, y, v), col]);
      },
      dx = (u, y, v, a, b, c, col) => L.push([...sz(a, b, c), ...at(u, y, v), col]),
      n = 6,
      sl = len / n;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * sl - len / 2,
        q = u / (len / 2),
        /* 折れ目の区画は、天井と片側がない。ずれて傾いたように、少し下げる */
        cut = br < 2 && Math.abs(q - br) < 1.05 / n,
        dy = br < 2 && q > br ? -9 : 0,
        k = 1 - Math.max(0, Math.abs(q) - 0.45) * 0.42,
        W1 = w * k,
        H1 = h * k,
        /* 横穴: 1つおきに、左右のどちらかの壁を抜く */
        gap = i % 2 === 1 ? (i % 4 === 1 ? 1 : -1) : 0;
      pl(u, dy - H1 / 2, 0, sl, t, W1);
      if (!cut) pl(u, dy + H1 / 2, 0, sl, t, W1);
      for (const e of [1, -1]) {
        if (cut && e > 0) continue;
        if (gap === e) {
          pl(u - sl * 0.38, dy, (e * W1) / 2, sl * 0.24, H1, t);
          pl(u + sl * 0.38, dy, (e * W1) / 2, sl * 0.24, H1, t);
        } else pl(u, dy, (e * W1) / 2, sl, H1, t);
      }
      /* 中の肋骨と、非常灯 */
      for (const e of [1, -1]) {
        dx(u - sl / 2 + 2, dy, e * (W1 / 2 - t / 2 - 1.4), 3, H1 - t, 2.8, md);
        glow.push([
          ...sz(sl * 0.5, 0.7, 0.5),
          ...at(u, dy + H1 * 0.28, e * (W1 / 2 - t / 2 - 0.4)),
          cut ? '#ff5b3a' : '#ff9a4a'
        ]);
      }
      dx(u - sl / 2 + 2, dy - H1 / 2 + t / 2 + 1, 0, 3, 2, W1 - t, md);
      /* 外の管と、めくれた板 */
      if (!cut) dx(u, dy + H1 / 2 + t / 2 + 1.6, W1 * 0.28, sl * 0.94, 2.6, 2.6, pick([md, or, dk]));
      if (cut)
        for (let j = 0; j < 14; j++) {
          const g = 5 + rnd() * 12;
          L.push([
            g,
            0.7 + rnd(),
            3 + rnd() * 6,
            ...at(u + (rnd() - 0.5) * sl, dy + H1 / 2 + (rnd() - 0.6) * 16, (rnd() - 0.2) * W1),
            pick([...hull, or]),
            1,
            rnd() * 3,
            rnd() * 3
          ]);
        }
    }
    /* 艦橋 */
    const b = -len * 0.2;
    bx(b, h / 2 + 15, 0, 46, 24, w * 0.5, '#8f949d');
    bx(b - 4, h / 2 + 33, 0, 26, 14, w * 0.34, '#a9adb3');
    dx(b - 4, h / 2 + 52, 0, 2.4, 26, 2.4, dk);
    dx(b - 4, h / 2 + 60, 0, 1.6, 1.6, 22, dk);
    glow.push([...sz(0.6, 2.2, w * 0.3), ...at(b + 9.4, h / 2 + 34, 0), '#ffcf8a']);
    /* 主砲 */
    for (const [u, y] of [
      [len * 0.2, h * 0.47 + 7],
      [len * 0.34, h * 0.42 + 6]
    ]) {
      bx(u, y, 0, 22, 10, 22, '#7b828d');
      for (const v of [-5, 0, 5]) dx(u + 21, y + 1, v, 30, 2.6, 2.6, dk);
    }
    /* 後ろの大きな噴射口(消えている) */
    for (const v of [-0.27, 0.27]) {
      const g = new T.CylinderGeometry(8, 12, 24, 14, 1, true),
        o = new T.Mesh(g, noz);
      o.position.set(...at(-len / 2 - 10, 0, v * w));
      if (ax === 'z') o.rotation.x = (s * PI) / 2;
      else o.rotation.z = (-s * PI) / 2;
      W.add(o);
    }
  };
  const noz = new T.MeshLambertMaterial({ color: '#3a3f49', side: T.DoubleSide });
  for (const [x, y, z, a, l, w, h, b] of GRAVE.ship) both(x, z, (p, q, s) => ship(p, y, q, a, l, w, h, b, s));
  /* 真ん中: 壊れた動力炉。まだ赤く脈打つ球と、割れた輪 */
  balls0.push({ x: 0, y: CY, z: 0, r: 33 });
  const core = new T.Mesh(new T.IcosahedronGeometry(31, 3), new T.MeshBasicMaterial({ color: '#ff7a3a' }));
  core.position.set(0, CY, 0);
  W.add(core);
  const lg = glow0('#ff8a4a', 0.75);
  lg.position.set(0, CY, 0);
  lg.scale.set(190, 190, 1);
  W.add(lg);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * PI * 2 + 0.16,
      r = 82;
    if (i % 10 === 3 || i % 10 === 4) continue;
    plate(Math.sin(a) * r, CY, Math.cos(a) * r, 15 + Math.abs(Math.cos(a)) * 9, 20, 15 + Math.abs(Math.sin(a)) * 9);
  }
  for (const [y, d] of [
    [CY + 62, 1],
    [CY - 62, -1]
  ])
    both(0, 0, (a, b, s) => {
      if (s < 0) return;
      plate(0, y, 0, 44, 10, 44);
      S(0, y + d * 14, 0, 18, 20, 18);
      L.push([18, 20, 18, 0, y + d * 14, 0, dk], [26, 3, 26, 0, y + d * 6, 0, or]);
    });
  /* 隠れ場所になる、ちぎれた外板と荷 */
  for (const [x, y, z, a, b, c] of [
    [120, 110, -120, 44, 6, 38],
    [-20, 90, 190, 34, 40, 6],
    [150, 214, -60, 8, 44, 46],
    [300, 210, 170, 40, 6, 52],
    [420, 150, 60, 10, 60, 50],
    [90, 60, 100, 46, 30, 8],
    [-90, 262, 130, 50, 7, 40],
    [420, 230, 240, 44, 44, 9],
    [230, 60, 330, 54, 9, 44]
  ])
    both(x, z, (p, q) => plate(p, y, q, a, b, c));
  for (const [x, y, z, r] of [
    [450, 90, 330, 38],
    [-170, 60, 420, 34],
    [470, 262, -40, 30],
    [-330, 210, 380, 32],
    [170, 262, -190, 22]
  ])
    both(x, z, (a, b, s) => {
      balls0.push({ x: a, y, z: b, r });
      rock.push([a, y, b, r, s]);
    });
  rock.forEach(([x, y, z, r], i) => (balls0[i + balls0.length - rock.length].o = mk(x, y, z, r, r > 30 ? 5 : 4)));
  farBelt();
  for (let i = 0; i < 260; i++) {
    const g = 0.8 + rnd() ** 2 * 6;
    L.push([
      g,
      g * (0.15 + rnd()),
      g * (0.5 + rnd()),
      (rnd() - 0.5) * 620,
      CY + (rnd() - 0.5) * 220,
      (rnd() - 0.5) * 620,
      pick([dk, md, ...hull, or]),
      1,
      rnd() * 3,
      rnd() * 3
    ]);
  }
  W.add(mesh(boxes(L), detail(new T.MeshLambertMaterial({ vertexColors: true, map: grimeTex(true) }), 3)));
  W.add(new T.Mesh(boxes(glow), new T.MeshBasicMaterial({ vertexColors: true })));
  return { h: new Float32Array(GN1 * GN1).fill(-600), top: -590, balls: balls0 };
}
/* ----- 岩の要塞 ----- */
const FORT = { r: 205, t: 24, lon: 20, lat: 10 };
function mkFort(W, sol) {
  const CY = 150,
    { L, glow, rock, balls0, both, hull, dk, md, or, pick, S, plate, mk, farBelt } = spaceKit(W, sol, CY),
    { r: R0, t, lon: NO, lat: NA } = FORT,
    /* 殻の穴。点対称になるよう、半周ぶんを決めて反対側へ写す */
    open = new Set();
  for (const [i, j] of [
    [4, 0],
    [5, 0],
    [4, 1],
    [5, 1],
    [6, 5],
    [7, 5],
    [6, 6],
    [3, 5],
    [3, 6],
    [2, 6],
    [5, 8],
    [4, 8],
    [8, 2],
    [8, 3],
    [1, 2],
    [1, 3]
  ])
    for (const q of [0, NO / 2]) open.add(i + ',' + ((((j + q) % NO) + NO) % NO));
  const wob = (x, y, z) =>
      1 +
      0.05 * Math.sin(x * 4.1) * Math.sin(y * 3.7 + 1) * Math.cos(z * 4.1) +
      0.022 * Math.sin(y * 11) * Math.cos(x * 9) * Math.cos(z * 9),
    at = (r, i, j) => {
      const a = (i / NA) * PI,
        b = (j / NO) * PI * 2,
        x = Math.sin(a) * Math.sin(b),
        y = Math.cos(a),
        z = Math.sin(a) * Math.cos(b),
        /* 裏表とも、左右の点対称をくずさない揺れ */
        k = r * wob(Math.abs(x) + x * 0, y, Math.abs(z));
      return [x * k, CY + y * k * 0.96, z * k];
    },
    P = [],
    C = [],
    k = new T.Color(),
    tri = (a, b, c, n, col) => {
      const u = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        w = V(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      k.set(col).multiplyScalar(0.95 + rnd() * 0.1);
      for (const q of u.cross(w).dot(n) > 0 ? [a, b, c] : [a, c, b]) {
        P.push(...q);
        C.push(k.r, k.g, k.b);
      }
    },
    quad = (a, b, c, d, n, col) => {
      tri(a, b, c, n, col);
      tri(a, c, d, n, col);
    },
    solid = (i, j) => i >= 0 && i < NA && !open.has(i + ',' + (((j % NO) + NO) % NO)),
    D = 4,
    rk = ['#8a8178', '#857c73', '#90867a', '#817970'],
    ri2 = ['#7b878f', '#76828b', '#828e95'];
  for (let i = 0; i < NA; i++)
    for (let j = 0; j < NO; j++) {
      if (!solid(i, j)) continue;
      const m = at(1, i + 0.5, j + 0.5),
        n = V(m[0], m[1] - CY, m[2]),
        ni = n.clone().negate();
      for (let a = 0; a < D; a++)
        for (let b = 0; b < D; b++) {
          const q = r => [
            at(r, i + a / D, j + b / D),
            at(r, i + a / D, j + (b + 1) / D),
            at(r, i + (a + 1) / D, j + (b + 1) / D),
            at(r, i + (a + 1) / D, j + b / D)
          ];
          quad(...q(R0 + t / 2), n, pick(rk));
          quad(...q(R0 - t / 2), ni, pick(ri2));
        }
      /* 穴のふち */
      for (const [di, dj, f] of [
        [-1, 0, u => [i, j + u]],
        [1, 0, u => [i + 1, j + u]],
        [0, -1, u => [i + u, j]],
        [0, 1, u => [i + u, j + 1]]
      ]) {
        if (solid(i + di, j + dj) || i + di < 0 || i + di >= NA) continue;
        const c0 = at(1, i + 0.5 + di, j + 0.5 + dj),
          e = V(c0[0] - m[0], c0[1] - m[1], c0[2] - m[2]);
        for (let a = 0; a < D; a++)
          quad(
            at(R0 + t / 2, ...f(a / D)),
            at(R0 + t / 2, ...f((a + 1) / D)),
            at(R0 - t / 2, ...f((a + 1) / D)),
            at(R0 - t / 2, ...f(a / D)),
            e,
            '#c8702e'
          );
      }
      /* 当たり: 4つに割った箱 */
      const N2 = i < 2 || i > NA - 3 ? 1 : 2;
      for (let a = 0; a < 2; a++)
        for (let b = 0; b < N2; b++) {
          const c = [
              at(R0, i + a / 2, j + b / N2),
              at(R0, i + a / 2, j + (b + 1) / N2),
              at(R0, i + (a + 1) / 2, j + (b + 1) / N2),
              at(R0, i + (a + 1) / 2, j + b / N2)
            ],
            lo = [0, 1, 2].map(q => Math.min(...c.map(p => p[q]))),
            hi = [0, 1, 2].map(q => Math.max(...c.map(p => p[q]))),
            z = [0, 1, 2].map(q => (lo[q] + hi[q]) / 2),
            nn = V(z[0], z[1] - CY, z[2]).normalize(),
            w = [0, 1, 2].map(
              q => (hi[q] - lo[q]) * (1 - 0.45 * Math.abs(nn.getComponent(q))) + t * Math.abs(nn.getComponent(q)) * 0.85
            );
          S(...z, ...w.map(v => Math.max(v, 8)));
        }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  W.add(
    mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: T.DoubleSide }))
  );
  /* 中: 上下を貫く塔と、4方向の腕、段ちがいの足場 */
  plate(0, CY, 0, 40, 210, 40);
  for (const y of [-64, 0, 64]) {
    plate(0, CY + y, 0, 74, 12, 74);
    for (const e of [1, -1])
      for (const [a, b] of [
        [38, 0.8],
        [0.8, 38]
      ])
        glow.push(
          a > 1 ? [38, 1.6, 0.8, 0, CY + y, e * 37.6, '#7fe6ff'] : [0.8, 1.6, 38, e * 37.6, CY + y, 0, '#7fe6ff']
        );
  }
  both(0, 0, (a, b, s) => {
    plate(s * 100, CY + 32, 0, 126, 16, 18);
    plate(0, CY - 32, s * 100, 18, 16, 126);
    plate(s * 74, CY - 66, s * 74, 46, 8, 46);
    plate(-s * 78, CY + 70, s * 78, 46, 8, 46);
    plate(s * 118, CY - 20, s * 44, 10, 50, 40);
    plate(s * 52, CY + 18, -s * 112, 40, 50, 10);
    S(s * 74, CY - 50, s * 74, 14, 24, 14);
    L.push([14, 24, 14, s * 74, CY - 50, s * 74, or]);
    S(-s * 78, CY + 86, s * 78, 14, 24, 14);
    L.push([14, 24, 14, -s * 78, CY + 86, s * 78, or]);
    for (let i = 0; i < 4; i++)
      glow.push(
        [10, 0.8, 1, s * (56 + i * 26), CY + 40.4, 9.4, '#ffd08a'],
        [1, 0.8, 10, 9.4, CY - 23.6, s * (56 + i * 26), '#ffd08a']
      );
  });
  /* 塔の窓 */
  for (let y = -90; y <= 90; y += 15)
    for (const e of [1, -1])
      for (const q of [-10, 0, 10])
        if (rnd() < 0.7)
          glow.push([4, 3, 0.8, q, CY + y, e * 20.8, '#ffe2a8'], [0.8, 3, 4, e * 20.8, CY + y, q, '#ffe2a8']);
  /* 外: 殻の上の砲台と、まわりの岩 */
  const top = [
    [0, CY + 205, 0],
    [0, CY - 205, 0]
  ];
  for (const [x, y, z] of top) {
    const e = y > CY ? 1 : -1;
    plate(x, y + e * 8, z, 60, 18, 60);
    plate(x, y + e * 26, z, 30, 20, 30);
    for (const q of [-7, 7]) L.push([6, 6, 74, q, y + e * 28, 38, dk], [8, 8, 8, q, y + e * 28, 76, or]);
  }
  for (const [x, y, z, r] of [
    [330, 190, 120, 40],
    [390, 110, 60, 28],
    [300, 90, 230, 34],
    [380, 240, -80, 32],
    [250, 250, 290, 36],
    [60, 210, 380, 38],
    [-90, 110, 360, 30],
    [450, 160, 300, 34],
    [200, 50, 420, 30],
    [470, 60, -140, 30],
    [320, 40, -40, 24],
    [110, 270, 250, 22]
  ])
    both(x, z, (a, b, s) => {
      balls0.push({ x: a, y, z: b, r });
      rock.push([a, y, b, r, s]);
    });
  rock.forEach(([x, y, z, r], i) => (balls0[i + balls0.length - rock.length].o = mk(x, y, z, r, r > 30 ? 5 : 4)));
  /* 港から伸びる桟橋 */
  both(0, 0, (a, b, s) => {
    plate(s * 290, CY - 16, -s * 60, 110, 8, 26);
    plate(s * 330, CY + 2, -s * 60, 20, 28, 20);
  });
  farBelt();
  W.add(mesh(boxes(L), detail(new T.MeshLambertMaterial({ vertexColors: true, map: grimeTex(true) }), 3)));
  W.add(new T.Mesh(boxes(glow), new T.MeshBasicMaterial({ vertexColors: true })));
  return { h: new Float32Array(GN1 * GN1).fill(-600), top: -590, balls: balls0 };
}
