/* 丸い障害物(小惑星)の当たり。{x,y,z,r}。今のマップの分だけが入る */
const balls = [];
/* 宇宙のステージで共用する道具: 当たりの箱、外板、小惑星、遠くの帯 */
function spaceKit(W, sol, CY = 150) {
  const L = [],
    glow = [],
    rock = [],
    balls0 = [],
    both = (x, z, f) => [1, -1].forEach(s => f(x * s, z * s, s)),
    hull = ['#a9adb3', '#9b9fa7', '#b5b7ba', '#8f949d'],
    dk = '#3c414b',
    md = '#626873',
    or = '#c8702e',
    pick = a => a[(rnd() * a.length) | 0];
  /* 当たりのある箱。x,y,z は中心 */
  const S = (x, y, z, w, h, d) =>
    sol.push({ x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, h: y + h / 2, z0: z - d / 2, z1: z + d / 2 });
  /* 外板: 1枚の板を、少しずつ色と厚みの違うパネルに割る */
  function plate(x, y, z, w, h, d) {
    S(x, y, z, w, h, d);
    L.push([w - 0.6, h - 0.6, d - 0.6, x, y, z, dk]);
    const t = w < h && w < d ? 0 : h < d ? 1 : 2,
      D = [w, h, d],
      [a, b] = [0, 1, 2].filter(i => i !== t),
      na = Math.max(1, Math.round(D[a] / 15)),
      nb = Math.max(1, Math.round(D[b] / 15));
    for (let i = 0; i < na; i++)
      for (let j = 0; j < nb; j++) {
        if (rnd() < 0.05) continue;
        const s = [0, 0, 0],
          c = [x, y, z];
        s[a] = D[a] / na - 0.45;
        s[b] = D[b] / nb - 0.45;
        s[t] = D[t] + rnd() * 0.7;
        c[a] += ((i + 0.5) / na - 0.5) * D[a];
        c[b] += ((j + 0.5) / nb - 0.5) * D[b];
        L.push([...s, ...c, rnd() < 0.05 ? or : pick(hull)]);
      }
  }
  const RM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  const mk = (x, y, z, r, det) => {
    const g = new T.IcosahedronGeometry(1, det),
      p = g.attributes.position,
      c = [],
      a = rnd() * 9,
      e = rnd() * 9,
      q = V(),
      cut = Array.from({ length: 5 }, () => [V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), 0.3 + rnd() * 0.3]),
      b = new T.Color(pick(['#7d776f', '#6d6a69', '#867b6c'])),
      k = new T.Color();
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i);
      let h =
          1 +
          0.1 * Math.sin(q.x * 3.1 + a) * Math.sin(q.y * 2.7 + e) +
          0.05 * Math.sin(q.x * 7 + q.z * 6 + a) +
          0.025 * Math.sin(q.y * 15 + q.x * 13 + e),
        pit = 0;
      /* くぼみ */
      for (const [n, w] of cut) {
        const d = Math.acos(clamp(q.dot(n), -1, 1)) / w;
        if (d < 1) {
          h -= 0.13 * (1 - d * d);
          pit = 1 - d;
        } else if (d < 1.25) h += 0.03 * (1.25 - d) * 4;
      }
      q.multiplyScalar(h * r);
      p.setXYZ(i, q.x, q.y, q.z);
      k.copy(b).multiplyScalar(0.86 + 0.2 * Math.sin(q.x * 0.35 + q.y * 0.5 + a) * Math.sin(q.z * 0.4) - pit * 0.22);
      c.push(k.r, k.g, k.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.computeVertexNormals();
    const o = mesh(g, RM);
    o.position.set(x, y, z);
    W.add(o);
    return o;
  };
  const farBelt = () => {
    /* 遠くの帯(当たりなし) */
    const far = new T.InstancedMesh(
        new T.DodecahedronGeometry(1, 1),
        new T.MeshStandardMaterial({ color: '#7b756e', roughness: 1, flatShading: true, fog: false }),
        420
      ),
      M4 = new T.Matrix4(),
      Q = new T.Quaternion();
    for (let i = 0; i < 420; i++) {
      const a = rnd() * PI * 2,
        d = 700 + rnd() * 900,
        r = 3 + rnd() ** 3 * 42;
      M4.compose(
        V(Math.cos(a) * d, CY + (rnd() - 0.5) * 190 + Math.sin(a * 2) * 90, Math.sin(a) * d),
        Q.setFromEuler(new T.Euler(rnd() * 6, rnd() * 6, 0)),
        V(r, r * (0.6 + rnd() * 0.5), r * (0.7 + rnd() * 0.5))
      );
      far.setMatrixAt(i, M4);
    }
    W.add(far);
  };
  return { L, glow, rock, balls0, both, hull, dk, md, or, pick, S, plate, mk, farBelt };
}
/* ===== 宇宙空間: 地面のない戦場。真ん中で折れた筒形の宇宙都市と、小惑星の帯 =====
   当たりのある物は全部、中心(0,CY,0)に対して点対称(上下はそのまま)に2つずつ置く */
function mkOrbit(W, sol) {
  const CY = 150,
    { L, glow, rock, balls0, both, hull, dk, md, or, pick, S, plate, mk, farBelt } = spaceKit(W, sol, CY);
  /* 真ん中で折れた、筒形の宇宙都市 */
  const gs = [];
  both(0, 0, (a, b, s) => colony(W, { S, L, glow, gs, CY, pick }, s));
  /* 筒の壁にめり込む物は置かない */
  const free = (x, y, z, r) => {
    const q = Math.abs(z),
      d = Math.hypot(x - COLONY.x * Math.sign(z || 1), y - CY),
      R9 = COLONY.r + 8;
    return q + r < 14 || q - r > COLONY.z1 + 12 || d - r > R9;
  };
  /* こぼれたコンテナ。隠れ場所になる */
  const box = ['#b5532e', '#2f5f8f', '#c79a35', '#4d7358', '#8a8f98'];
  for (const [x, y, z, r] of [
    [30, 120, 6, 1],
    [-46, 186, 2, 0],
    [196, 176, 40, 1],
    [214, 116, 128, 0],
    [186, 220, 190, 1],
    [190, 150, -96, 0],
    [230, 208, 60, 0],
    [176, 80, -30, 1],
    [90, 150, 300, 1],
    [10, 196, 318, 0]
  ])
    both(x, z, (a, b, s) => {
      const w = r ? 34 : 15,
        d = r ? 15 : 34,
        c = pick(box);
      S(a, y, b, w, 15, d);
      L.push([w, 15, d, a, y, b, c]);
      for (let i = -4; i < 5; i++)
        r ? L.push([1.2, 13, d + 0.8, a + i * 3.7, y, b, c]) : L.push([w + 0.8, 13, 1.2, a, y, b + i * 3.7, c]);
      for (const q of [-1, 1])
        L.push(r ? [1.4, 15.8, d + 1.2, a + q * 16.8, y, b, dk] : [w + 1.2, 15.8, 1.4, a, y, b + q * 16.8, dk]);
    });
  /* 太陽電池の板。薄くて広い盾 */
  for (const [x, y, z, w] of [
    [-226, 214, 30, 76],
    [250, 96, 130, 64]
  ])
    both(x, z, (a, b) => {
      S(a, y, b, w, 40, 2.4);
      L.push([w, 40, 1.2, a, y, b, '#8d929b'], [w + 14, 2.4, 2.4, a, y, b, md]);
      for (let i = 0; i < w / 8 - 0.5; i++)
        for (let j = 0; j < 5; j++)
          if (rnd() > 0.12)
            L.push([7.2, 7.2, 2.2, a - w / 2 + 4 + i * 8, y - 16 + j * 8, b, rnd() < 0.5 ? '#1f3a68' : '#28487c']);
    });
  const O = { S, L, glow, plate, CY };
  both(-420, -60, (a, b) => orbitDock(O, a, b));
  both(190, -400, (a, b, s) => orbitGun(O, a, b, s));
  /* 小惑星 */
  /* 筒の両わきに岩のかたまりを作り、岩づたいに回り込めるようにする */
  for (const [x, y, z, r] of [
    [-470, 210, 190, 44],
    [-330, 90, 430, 40],
    [470, 80, 60, 30],
    [60, 230, 440, 34],
    [330, 60, 250, 26],
    [-120, 40, 470, 28],
    [-190, 262, -40, 27],
    /* かたまり1: 右 */
    [230, 166, 206, 44],
    [286, 118, 150, 34],
    [262, 226, 130, 30],
    [214, 84, 236, 28],
    [300, 196, 262, 32],
    /* かたまり2: 左 */
    [-214, 150, 96, 44],
    [-262, 92, 150, 36],
    [-238, 214, 170, 34],
    [-300, 160, 60, 30],
    [-196, 70, 210, 28],
    [-318, 232, 120, 26],
    /* かたまり3: 筒の先 */
    [-90, 120, 352, 40],
    [-30, 196, 380, 32],
    [-176, 190, 340, 34],
    [150, 90, 350, 36],
    [-300, 52, 290, 38],
    [-338, 268, 60, 24],
    /* 切れ目の近くの小さい岩 */
    [104, 210, 4, 13],
    [-88, 92, 2, 12]
  ])
    if (free(x, y, z, r) && free(-x, y, -z, r))
      both(x, z, (a, b, s) => {
        balls0.push({ x: a, y, z: b, r });
        rock.push([a, y, b, r, s]);
      });
  rock.forEach(([x, y, z, r], i) => (balls0[i].o = mk(x, y, z, r, r > 30 ? 5 : 4)));
  farBelt();
  /* 細かい破片 */
  for (let i = 0; i < 150; i++) {
    const a = (rnd() - 0.5) * 120,
      s = 0.6 + rnd() ** 2 * 5;
    L.push([
      s,
      s * (0.2 + rnd()),
      s * (0.5 + rnd()),
      a + (rnd() - 0.5) * 90,
      CY + (rnd() - 0.5) * 130,
      (rnd() - 0.5) * 90,
      pick([dk, md, ...hull, or]),
      1,
      rnd() * 3,
      rnd() * 3
    ]);
  }
  W.add(
    mesh(
      fuse([[boxes(L), 0], ...gs]),
      detail(new T.MeshLambertMaterial({ vertexColors: true, map: grimeTex(true) }), 3)
    )
  );
  W.add(new T.Mesh(boxes(glow), new T.MeshBasicMaterial({ vertexColors: true })));
  return { h: new Float32Array(GN1 * GN1).fill(-600), top: -590, balls: balls0 };
}
/* 折れた筒形の都市の片割れ。軸は z の向き。S=当たりの箱(中心と大きさ)、L=箱の見た目、gs=形の見た目(fuse 用)。
   外周を60度ずつ、陸の帯3本(1本は真下)と、開いた窓の帯3本に分ける。窓の帯から中と外を出入りできる */
const COLONY = { r: 118, t: 7, z0: 34, z1: 262, x: 34 };
function colony(W, { S, L, glow, gs, CY, pick }, s) {
  const { r: R0, t, z0, z1, x: X0 } = COLONY,
    cx = X0 * s,
    N = 72,
    st = (PI * 2) / N,
    hull = ['#a9adb3', '#9b9fa7', '#b5b7ba', '#8f949d'],
    land = ['#6f8a56', '#7d9460', '#5f7a50', '#a08f68', '#8a8f86'],
    /* i 番目の角度。0=真下。+x 側へ回る */
    at = (r, a, z) => [cx + Math.sin(a) * r * s, CY - Math.cos(a) * r, z * s],
    isLand = i => (((i + 6) % 24) + 24) % 24 < 12,
    /* 折れ口のギザギザ */
    cut = Array.from({ length: N }, (_, i) => z0 + 7 + 15 * Math.sin(i * 1.7) * Math.sin(i * 0.61 + 1) + rnd() * 9),
    P = [],
    C = [],
    k = new T.Color(),
    quad = (a, b, c, d, col, inn) => {
      const u = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        v = V(d[0] - a[0], d[1] - a[1], d[2] - a[2]),
        n = u.cross(v),
        m = V((a[0] + c[0]) / 2 - cx, (a[1] + c[1]) / 2 - CY, 0),
        ok = typeof inn === 'object' ? n.dot(inn) > 0 : n.dot(m) > 0 !== inn;
      k.set(col);
      for (const q of ok ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) {
        P.push(...q);
        C.push(k.r, k.g, k.b);
      }
    };
  /* 曲がった板: 角度 a0〜a1、z は b0〜b1。当たりは、見た目の面からはみ出しにくい小さめの箱 */
  const arcS = (r, a0, a1, th, b0, b1) => {
    const am = (a0 + a1) / 2,
      [x, y, z] = at(r + th / 2, am, (b0 + b1) / 2),
      l = (a1 - a0) * r,
      c = Math.abs(Math.cos(am)),
      q = Math.abs(Math.sin(am));
    S(x, y, z, Math.max(3, l * c + th * q * (0.4 + 0.6 * q)), Math.max(3, l * q + th * c * (0.4 + 0.6 * c)), b1 - b0);
  };
  for (let i = 0; i < N; i++) {
    const a = (i - 0.5) * st,
      b = (i + 0.5) * st;
    if (!isLand(i)) continue;
    arcS(R0, a, b, t, cut[i], z1);
    const m = 15;
    for (let j = 0; j < m; j++) {
      const p = lerp(cut[i], z1, j / m),
        q = lerp(cut[i], z1, (j + 1) / m),
        /* 内側は畑と町、外側は外板 */
        g = land[(Math.floor(i / 3) * 5 + Math.floor(j / 2) * 3 + ((i / 3) | 0) * j) % 5];
      quad(at(R0, a, p), at(R0, b, p), at(R0, b, q), at(R0, a, q), g, true);
      quad(
        at(R0 + t, a, p),
        at(R0 + t, b, p),
        at(R0 + t, b, q),
        at(R0 + t, a, q),
        rnd() < 0.05 ? '#c8702e' : pick(hull),
        false
      );
    }
    quad(at(R0, a, cut[i]), at(R0, b, cut[i]), at(R0 + t, b, cut[i]), at(R0 + t, a, cut[i]), '#3c414b', V(0, 0, -s));
    /* 帯のふち */
    for (const [e, w] of [
      [a, i - 1],
      [b, i + 1]
    ])
      if (!isLand((w + N) % N))
        quad(
          at(R0, e, cut[i]),
          at(R0 + t, e, cut[i]),
          at(R0 + t, e, z1),
          at(R0, e, z1),
          '#626873',
          V(Math.cos(e) * s, Math.sin(e), 0).multiplyScalar(w < i ? -1 : 1)
        );
  }
  /* 窓の帯に残った、輪の骨 */
  for (const z of [86, 142, 198, 250])
    for (let i = 0; i < 36; i++) {
      const a = (i - 0.25) * st * 2,
        b = a + st * 2;
      if (isLand(Math.round((a + b) / 2 / st)) || (z < 90 && i % 5 === 2)) continue;
      arcS(R0, a, b, 5, z - 3, z + 3);
      const f = (r, e, y) => at(r, e, y);
      for (const [r, inn] of [
        [R0, true],
        [R0 + 5, false]
      ])
        quad(f(r, a, z - 3), f(r, b, z - 3), f(r, b, z + 3), f(r, a, z + 3), '#626873', inn);
      for (const y of [-3, 3])
        quad(f(R0, a, z + y), f(R0, b, z + y), f(R0 + 5, b, z + y), f(R0 + 5, a, z + y), '#55595f', V(0, 0, y * s));
    }
  /* 奥のふた。真ん中に、通り抜けられる丸い港 */
  const hole = 40,
    out = R0 + t;
  for (let i = 0; i < N; i++) {
    const a = (i - 0.5) * st,
      b = (i + 0.5) * st;
    for (let j = 0; j < 5; j++) {
      const p = lerp(hole, out, j / 5),
        q = lerp(hole, out, (j + 1) / 5);
      for (const [z, d] of [
        [z1, -1],
        [z1 + 8, 1]
      ])
        quad(at(p, a, z), at(p, b, z), at(q, b, z), at(q, a, z), j === 0 ? '#c8702e' : pick(hull), V(0, 0, d * s));
    }
    quad(at(hole, a, z1), at(hole, b, z1), at(hole, b, z1 + 8), at(hole, a, z1 + 8), '#c8702e', true);
    quad(at(out, a, z1), at(out, b, z1), at(out, b, z1 + 8), at(out, a, z1 + 8), '#626873', false);
  }
  for (let y = -out + 5; y < out; y += 10) {
    const w = Math.sqrt(Math.max(0, out * out - y * y)),
      h = Math.abs(y) < hole ? Math.sqrt(hole * hole - y * y) : 0;
    if (w < 4) continue;
    if (!h) S(cx, CY + y, (z1 + 4) * s, w * 2, 10, 8);
    else for (const q of [-1, 1]) S(cx + (q * (w + h)) / 2, CY + y, (z1 + 4) * s, w - h, 10, 8);
  }
  for (let i = 0; i < 12; i++) {
    const [x, y, z] = at(hole + 4, (i / 12) * PI * 2, z1 + 8.6);
    glow.push([2.4, 2.4, 0.8, x, y, z, i % 2 ? '#ffb04a' : '#8fdcff']);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  gs.push([g, 0]);

  /* 軸を通る、昼の明かりの棒。先は折れている */
  S(cx, CY, 172 * s, 7, 7, 176);
  L.push([5, 5, 176, cx, CY, 172 * s, '#626873']);
  for (let i = 0; i < 7; i++) if (i !== 2) glow.push([6.4, 6.4, 18, cx, CY, (96 + i * 25) * s, '#fff0cf']);

  /* 真下の陸に残った町。平らな床の上に、ビルが並ぶ */
  const fl = CY - R0 + 16;
  S(cx, fl - 4, 154 * s, 112, 8, 212);
  L.push([112, 8, 212, cx, fl - 4, 154 * s, '#7c7a72'], [22, 0.5, 208, cx, fl + 0.2, 154 * s, '#54565c']);
  for (let i = 0; i < 12; i++) L.push([0.9, 0.3, 9, cx, fl + 0.6, (60 + i * 17) * s, '#e8dcb4']);
  const K = bldgKit(W, [], [], [], 0.1);
  for (const [x, z, w, h, d, c] of [
    [-33, 82, 26, 46, 34, '#a39d90'],
    [34, 98, 28, 66, 36, '#93a09c'],
    [-34, 138, 28, 30, 34, '#b39a80'],
    [33, 156, 26, 38, 34, '#bdb19c'],
    [-33, 194, 28, 74, 36, '#93a09c'],
    [34, 214, 28, 50, 38, '#a39d90']
  ]) {
    S(cx + x * s, fl + h / 2, z * s, w, h, d);
    K.walls4(cx + x * s, z * s, w, h, d, c, fl);
    L.push([w + 0.8, 1.6, d + 0.8, cx + x * s, fl + h, z * s, '#6f6c66']);
  }
  const q = new T.BufferGeometry();
  for (const [n, a, m] of [
    ['position', K.PO, 3],
    ['normal', K.NO, 3],
    ['uv', K.UV, 2],
    ['color', K.CO, 3]
  ])
    q.setAttribute(n, new T.Float32BufferAttribute(a, m));
  W.add(mesh(q, K.wallM));
  /* 折れ口に垂れた骨 */
  for (let i = 0; i < 40; i++) {
    const a = rnd() * PI * 2;
    if (!isLand(Math.round(a / st) % N)) continue;
    const [x, y, z] = at(R0 + 3, a, z0 + 2 - rnd() * 6),
      l = 8 + rnd() * 16;
    L.push([
      1 + rnd() * 2,
      1 + rnd() * 2,
      l,
      x,
      y,
      z,
      rnd() < 0.4 ? '#c8702e' : '#3c414b',
      0.7,
      (rnd() - 0.5) * 0.6,
      0
    ]);
  }
}
