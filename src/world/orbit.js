/* 丸い障害物(小惑星)の当たり。{x,y,z,r}。今のマップの分だけが入る */
const balls = [];
/* ===== 宇宙空間: 地面のない戦場。2つに折れた輸送船と、小惑星の帯 =====
   当たりのある物は全部、中心(0,CY,0)に対して点対称(上下はそのまま)に2つずつ置く */
function mkOrbit(W, sol) {
  const CY = 150,
    L = [],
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
  /* 船体の片割れ: 中を通り抜けられる四角い筒。折れ口はギザギザ */
  both(26, 118, (cx, cz, s) => {
    const len = 168,
      w = 100,
      h = 74,
      z = o => cz + s * o,
      X = o => cx + s * o;
    plate(cx, CY - h / 2, cz, w, 7, len);
    for (const [a, b] of [
      [-60, 48],
      [36, 60]
    ])
      plate(cx, CY + h / 2, z(a + b / 2 - 0), w, 7, b);
    /* 横の壁は窓のように開いていて、外と出入りできる */
    for (const q of [-1, 1])
      for (const [a, b] of q > 0
        ? [
            [-84, 34],
            [-12, 40],
            [62, 22]
          ]
        : [
            [-84, 60],
            [18, 66]
          ])
        plate(X(q * (w / 2 - 3.5)), CY, z(a + b / 2), 7, h - 7, b);
    /* 肋骨と、中の明かり */
    for (let o = -70; o <= 80; o += 25) {
      for (const q of [-1, 1]) {
        L.push([3, h - 4, 3.4, X(q * (w / 2 - 8)), CY, z(o), md]);
        glow.push([0.6, 9, 0.8, X(q * (w / 2 - 9.8)), CY + 6, z(o), rnd() < 0.3 ? '#ff6a3c' : '#ffd9a0']);
      }
      L.push([w - 10, 3, 3.4, cx, CY + h / 2 - 5, z(o), md]);
      L.push([w - 10, 2, 3.4, cx, CY - h / 2 + 4.5, z(o), md]);
    }
    /* 折れ口の裂けた骨 */
    for (let i = 0; i < 34; i++) {
      const a = rnd() * PI * 2,
        ex = Math.abs(Math.cos(a)) > 0.7,
        px = ex ? Math.sign(Math.cos(a)) * (w / 2 - 3) : (rnd() - 0.5) * (w - 8),
        py = ex ? (rnd() - 0.5) * (h - 6) : Math.sign(Math.sin(a)) * (h / 2),
        l = 4 + rnd() * 13;
      L.push([
        1 + rnd() * 2.6,
        1 + rnd() * 2.6,
        l,
        X(px),
        CY + py,
        z(-84 - l / 2 + 1),
        rnd() < 0.4 ? or : dk,
        0.7,
        (rnd() - 0.5) * 0.5,
        0
      ]);
    }
    /* 艦橋 */
    const by = CY + h / 2 + 3.5;
    plate(X(-22), by + 15, z(56), 40, 30, 44);
    plate(X(-22), by + 37, z(52), 56, 14, 26);
    for (let i = -3; i < 4; i++) glow.push([5.4, 2.6, 0.4, X(-22 + i * 7.4), by + 38, z(52 - 13.6), '#8fdcff']);
    L.push(
      [1.2, 34, 1.2, X(-36), by + 60, z(58), md],
      [14, 1, 1, X(-36), by + 68, z(58), md],
      [8, 1, 1, X(-36), by + 62, z(58), md]
    );
    glow.push([1.6, 1.6, 1.6, X(-36), by + 78, z(58), '#ff5a4a']);
    /* 船尾の噴射口。片方だけ、まだくすぶっている */
    for (const [ox, oy] of [
      [-26, 14],
      [26, 14],
      [-26, -18],
      [26, -18]
    ]) {
      L.push([24, 24, 16, X(ox), CY + oy, z(91), md, 1], [27, 27, 7, X(ox), CY + oy, z(102), dk]);
      S(X(ox), CY + oy, z(95), 25, 25, 22);
      glow.push([18, 18, 0.6, X(ox), CY + oy, z(105.7), ox * oy > 0 ? '#ff7a2c' : '#26303e']);
    }
    /* 外側の管と箱 */
    for (let i = 0; i < 46; i++) {
      const q = rnd() < 0.5 ? -1 : 1,
        l = 4 + rnd() * 16,
        o = (rnd() - 0.5) * (len - 20);
      if (rnd() < 0.5)
        L.push([
          2 + rnd() * 5,
          1 + rnd() * 2,
          l,
          X((rnd() - 0.5) * (w - 12)),
          CY - h / 2 - 4,
          z(o),
          pick([md, dk, or])
        ]);
      else
        L.push([
          1 + rnd() * 1.4,
          1.5 + rnd() * 5,
          l,
          X(q * (w / 2 + 0.6)),
          CY + (rnd() < 0.5 ? -1 : 1) * (h / 2 - 5 - rnd() * 4),
          z(o),
          pick([md, dk])
        ]);
    }
  });
  /* 船からこぼれたコンテナ。隠れ場所になる */
  const box = ['#b5532e', '#2f5f8f', '#c79a35', '#4d7358', '#8a8f98'];
  for (const [x, y, z, r] of [
    [96, 128, 10, 0],
    [132, 176, 40, 1],
    [150, 120, -40, 1],
    [84, 196, -58, 0],
    [190, 150, -96, 0],
    [120, 88, 92, 1],
    [210, 208, 60, 0],
    [60, 84, -20, 1]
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
    [-170, 214, 30, 76],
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
  for (const [x, y, z, r] of [
    [-470, 210, 190, 44],
    [-330, 90, 430, 40],
    [470, 80, 60, 30],
    [60, 230, 440, 34],
    [330, 60, 250, 26],
    [-120, 40, 470, 28],
    [-150, 150, 130, 46],
    [-250, 90, 40, 34],
    [-290, 200, 190, 40],
    [-96, 236, 210, 24],
    [-190, 262, -40, 27],
    [-120, 66, 190, 28],
    [-330, 150, -70, 30],
    [-214, 178, 268, 22],
    [-60, 60, 290, 32],
    [-300, 52, 290, 38],
    [-130, 60, -30, 19],
    [40, 262, 40, 18],
    [-338, 268, 60, 24]
  ])
    both(x, z, (a, b, s) => {
      balls0.push({ x: a, y, z: b, r });
      rock.push([a, y, b, r, s]);
    });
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
  for (const [x, y, z, r] of rock) mk(x, y, z, r, r > 30 ? 5 : 4);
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
  W.add(mesh(boxes(L)));
  W.add(new T.Mesh(boxes(glow), new T.MeshBasicMaterial({ vertexColors: true })));
  return { h: new Float32Array(GN1 * GN1).fill(-600), top: -590, balls: balls0 };
}
