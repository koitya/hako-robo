/* ===== ビル街: 広くて平らな街。真ん中に空中アリーナ、その上に浮かぶ空中庭園 =====
   ・建物は PLAN の表から、点対称に2つずつ建つ。道の幅は約100
   ・外周の四隅に、低めの湾曲ビル。東西に棚田のビル
   ・空中庭園(garden)は、アリーナのまわりに浮かぶ三日月形の庭が2つ。高い所どうしの射線を切る */
function mkTowers(W, sol, roofs) {
  const P = 200,
    /* x, z, 幅, 奥行, 高さ, 種類(T=巨大 M=高い L=低くて崩せる)。種類だけの値は高さで決まる */
    PLAN = [
      [-200, -200, 84, 84, 300, 'T'],
      [200, -200, 78, 78, 205, 'M'],
      [200, 0, 88, 58, 29, 'L'],
      [0, 205, 88, 58, 34, 'L'],
      [400, 112, 62, 176, 142, 'M'],
      [-112, -405, 176, 60, 108, 'M'],
      [118, -405, 88, 58, 29, 'L']
    ],
    TRIM = [],
    LIT = [],
    pick = a => a[(rnd() * a.length) | 0],
    tone = ['#c98a5c', '#b9a27c', '#8fa3a8', '#c4b59a', '#a7705a', '#7f95a8'];
  /* 地面: 区画の歩道、車線、横断歩道 */
  const road = canvas(1024, 1024, g => {
    const U = 1024 / 150,
      P = 150,
      R = (x, y, w, h, c) => {
        g.fillStyle = c;
        g.fillRect(x * U, y * U, w * U, h * U);
      };
    R(0, 0, P, P, '#5b5f68');
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '30,32,38' : '150,152,158'},${0.05 + rnd() * 0.08})`;
      g.fillRect(rnd() * 1024, rnd() * 1024, 2 + rnd() * 6, 2 + rnd() * 6);
    }
    R(27, 27, 96, 96, '#a39c90');
    R(29, 29, 92, 92, '#8e887d');
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) if ((i + j) % 2) R(29 + i * 7.67, 29 + j * 7.67, 7.67, 7.67, '#969085');
    for (let i = 0; i < 6; i++) {
      R(0, 30 + i * 16, 0.5, 9, '#e8dcb4');
      R(P - 0.5, 30 + i * 16, 0.5, 9, '#e8dcb4');
      R(30 + i * 16, 0, 9, 0.5, '#e8dcb4');
      R(30 + i * 16, P - 0.5, 9, 0.5, '#e8dcb4');
    }
    for (let i = 0; i < 5; i++)
      for (const [x, y, w, h] of [
        [2 + i * 5, 20, 2.6, 5],
        [P - 24 + i * 5, 20, 2.6, 5],
        [2 + i * 5, P - 25, 2.6, 5],
        [P - 24 + i * 5, P - 25, 2.6, 5],
        [20, 2 + i * 5, 5, 2.6],
        [20, P - 24 + i * 5, 5, 2.6],
        [P - 25, 2 + i * 5, 5, 2.6],
        [P - 25, P - 24 + i * 5, 5, 2.6]
      ])
        R(x, y, w, h, '#d9d6cf');
  });
  road.repeat.set(17, 17);
  const gnd = new T.Mesh(
    new T.PlaneGeometry(P * 17, P * 17).rotateX(-PI / 2),
    new T.MeshLambertMaterial({ map: road })
  );
  gnd.receiveShadow = true;
  W.add(gnd);
  /* 壁: 窓の並び。明かりのついた窓は光らせる */
  const lit = [],
    face = canvas(512, 512, g => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 8; j++) {
        g.fillStyle = '#d4d4d4';
        g.fillRect(0, j * 64, 512, 10);
        for (let i = 0; i < 8; i++) {
          const on = rnd() < 0.13;
          lit.push(on);
          g.fillStyle = on ? '#ffe2ae' : pick(['#46566a', '#3d4b5e', '#526478']);
          g.fillRect(i * 64 + 9, j * 64 + 17, 46, 36);
          g.fillStyle = 'rgba(255,255,255,.16)';
          g.fillRect(i * 64 + 9, j * 64 + 17, 46, 9);
        }
      }
    }),
    glowT = canvas(512, 512, g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++)
          if (lit[j * 8 + i]) {
            g.fillStyle = '#ffb765';
            g.fillRect(i * 64 + 9, j * 64 + 17, 46, 36);
          }
    });
  const PO = [],
    NO = [],
    UV = [],
    CO = [];
  /* 側面4枚。窓1つはだいたい 8×9 */
  function walls4(x, z, w, h, d, c, y0 = 0) {
    const k = new T.Color(c),
      o = ((rnd() * 8) | 0) / 8;
    for (const [nx, nz, L, D] of [
      [0, 1, w, d],
      [0, -1, w, d],
      [1, 0, d, w],
      [-1, 0, d, w]
    ]) {
      const tx = nz,
        tz = -nx,
        cx = x + (nx * D) / 2,
        cz = z + (nz * D) / 2,
        u = Math.max(1, Math.round(L / 8)) / 8,
        v = Math.max(1, Math.round(h / 9)) / 8,
        q = [
          [-1, 0],
          [1, 0],
          [1, 1],
          [-1, 0],
          [1, 1],
          [-1, 1]
        ];
      for (const [a, b] of q) {
        PO.push(cx + (tx * a * L) / 2, y0 + b * h, cz + (tz * a * L) / 2);
        NO.push(nx, 0, nz);
        UV.push(o + ((a + 1) / 2) * u, o + b * v);
        CO.push(k.r, k.g, k.b);
      }
    }
  }
  const wallM = new T.MeshLambertMaterial({
      map: face,
      vertexColors: true,
      emissive: '#fff',
      emissiveMap: glowT,
      emissiveIntensity: 0.55
    }),
    wreck = [];
  /* 入れるビル。壊れるように、飾りも升目ごとに切って持たせる(wreck.js) */
  function solidB(x, z, w, h, d, c, tower) {
    const dark = '#' + new T.Color(c).multiplyScalar(0.5).getHexString(),
      lite = '#' + new T.Color(c).lerp(new T.Color('#fff'), 0.25).getHexString();
    if (h < 150) roofs.push(V(x, h, z));
    wreck.push(
      mkWreck(W, sol, {
        x,
        z,
        w,
        h,
        d,
        c,
        low: !tower,
        wall: wallM,
        uv: ((rnd() * 8) | 0) / 8,
        trim(b) {
          const L = [],
            [nx, ny, nz] = b.n,
            [cx, cy, cz] = b.c,
            /* 外周の升: [置く x, z, 幅, 奥行, i, l] を e だけ外へ */
            rim = (j0, H, y, t, col) => {
              for (const s of [-1, 1]) {
                for (let i = 0; i < nx; i++)
                  L.push([
                    cx + (i && i < nx - 1 ? 0.02 : t),
                    H,
                    t,
                    b.x0 + (i + 0.5) * cx,
                    y,
                    z + (s * d) / 2,
                    col,
                    [b.id(i, j0, s > 0 ? nz - 1 : 0)]
                  ]);
                for (let l = 0; l < nz; l++)
                  L.push([
                    t,
                    H,
                    cz + (l && l < nz - 1 ? 0.02 : t),
                    x + (s * w) / 2,
                    y,
                    b.z0 + (l + 0.5) * cz,
                    col,
                    [b.id(s > 0 ? nx - 1 : 0, j0, l)]
                  ]);
              }
            };
          rim(ny - 1, 1.5, h - 0.3, 0.8, dark);
          rim(0, 8, 4, 0.7, dark);
          if (!tower) return L;
          /* 縦の柱: 2階ぶんずつ */
          for (const s of [-1, 1])
            for (let q = -2; q < 3; q++)
              for (let j = 0; j < ny; j += 2) {
                const m = Math.min(2, ny - j),
                  X = x + q * (w / 4.6),
                  Z = z + q * (d / 4.6),
                  i = clamp(Math.floor((X - b.x0) / cx), 0, nx - 1),
                  l = clamp(Math.floor((Z - b.z0) / cz), 0, nz - 1),
                  J = [...Array(m)].map((_, e) => j + e),
                  y = (j + m / 2) * cy;
                L.push(
                  [2.2, m * cy, 1.4, X, y, z + (s * d) / 2, dark, J.map(e => b.id(i, e, s > 0 ? nz - 1 : 0))],
                  [1.4, m * cy, 2.2, x + (s * w) / 2, y, Z, dark, J.map(e => b.id(s > 0 ? nx - 1 : 0, e, l))]
                );
              }
          /* 階層の帯と、角の明かり */
          for (let y = 60; y < h; y += 60) {
            const j = Math.min(ny - 1, Math.floor(y / cy));
            rim(j, 3, y, 2.2, lite);
            for (const p of [-1, 1])
              for (const q of [-1, 1])
                L.push([
                  1.8,
                  1.8,
                  1.8,
                  x + p * (w / 2 + 0.9),
                  y + 3,
                  z + q * (d / 2 + 0.9),
                  '#ff5a3c',
                  [b.id(p > 0 ? nx - 1 : 0, j, q > 0 ? nz - 1 : 0)],
                  1
                ]);
          }
          return L;
        }
      })
    );
  }
  /* 外側の、入れない街並み */
  function bldg(x, z, w, h, d, c) {
    const dark = '#' + new T.Color(c).multiplyScalar(0.5).getHexString(),
      lite = '#' + new T.Color(c).lerp(new T.Color('#fff'), 0.25).getHexString();
    walls4(x, z, w, h, d, c);
    TRIM.push([w, 0.6, d, x, h - 0.28, z, lite]);
    /* 屋上の縁と、1階の腰壁。どちらも体が引っかからない薄さ */
    for (const s of [-1, 1]) {
      TRIM.push(
        [w + 0.8, 1.5, 0.8, x, h - 0.3, z + (s * d) / 2, dark],
        [0.8, 1.5, d + 0.8, x + (s * w) / 2, h - 0.3, z, dark]
      );
      TRIM.push([w + 0.7, 8, 0.7, x, 4, z + (s * d) / 2, dark], [0.7, 8, d + 0.7, x + (s * w) / 2, 4, z, dark]);
    }
  }
  for (const [x, z, w, d, h, k] of PLAN) {
    const c = k === 'T' ? '#7d8ea3' : pick(tone);
    for (const s of [1, -1]) solidB(x * s, z * s, w, h, d, c, k !== 'L');
  }
  /* 外周: 扇形に湾曲したビルを四隅に。飛べば越えられる高さで、外が見える */
  const CURVE = [];
  for (const [a, h, c] of [
    [PI / 4, 122, '#7f93ab'],
    [(3 * PI) / 4, 96, '#b0886c'],
    [(5 * PI) / 4, 122, '#7f93ab'],
    [(7 * PI) / 4, 96, '#b0886c']
  ])
    curved(a, 478, 506, 0.27, h, c);
  function curved(mid, r1, r2, half, h, c) {
    const N = 10,
      A = (half * 2) / N,
      k = new T.Color(c),
      dark = '#' + k.clone().multiplyScalar(0.5).getHexString(),
      lite = '#' + k.clone().lerp(new T.Color('#fff'), 0.3).getHexString(),
      at = (r, i) => [Math.sin(mid - half + i * A) * r, Math.cos(mid - half + i * A) * r],
      o = ((rnd() * 8) | 0) / 8,
      v = Math.round(h / 9) / 8,
      cyl = (r, H, y, col) =>
        CURVE.push([new T.CylinderGeometry(r, r, H, N, 1, true, mid - half, half * 2).translate(0, y, 0), col]);
    /* 窓つきの壁: 内側と外側 */
    for (const [r, s] of [
      [r1, -1],
      [r2, 1]
    ]) {
      const u = Math.max(1, Math.round((A * r) / 8)) / 8;
      for (let i = 0; i < N; i++) {
        const [p, q] = s > 0 ? [i, i + 1] : [i + 1, i];
        for (const [e, b] of [
          [p, 0],
          [q, 0],
          [q, 1],
          [p, 0],
          [q, 1],
          [p, 1]
        ]) {
          const [x, z] = at(r, e);
          PO.push(x, b * h, z);
          NO.push((x / r) * s, 0, (z / r) * s);
          UV.push(o + e * u, o + b * v);
          CO.push(k.r, k.g, k.b);
        }
      }
    }
    /* 当たり。となりとの継ぎ目へは押し出さない */
    for (let i = 0; i < N; i++)
      sol.push(
        prism(
          [at(r1, i), at(r1, i + 1), at(r2, i + 1), at(r2, i)],
          h,
          n => (n === 1 && i < N - 1) || (n === 3 && i > 0)
        )
      );
    /* 両端の壁 */
    for (const i of [0, N]) {
      const [x, z] = at((r1 + r2) / 2, i);
      CURVE.push([
        new T.BoxGeometry(0.6, h, r2 - r1)
          .translate(0, h / 2, 0)
          .rotateY(Math.atan2(x, z))
          .translate(x, 0, z),
        dark
      ]);
    }
    /* 屋上、階の帯、1階の腰壁。どれも体が引っかからない薄さ */
    CURVE.push([
      new T.RingGeometry(r1, r2, N, 1, 0, half * 2)
        .rotateX(-PI / 2)
        .rotateY(mid - half - PI / 2)
        .translate(0, h + 0.05, 0),
      lite
    ]);
    for (const [r, s] of [
      [r1, -0.35],
      [r2, 0.35]
    ]) {
      cyl(r + s, 8, 4, dark);
      cyl(r + s, 3, h - 1.5, dark);
      for (let y = 60; y < h - 10; y += 60) cyl(r + s, 3, y, lite);
      /* 走る高さの目安 */
      cyl(r + s, 1.6, 34, '#d98a3a');
      /* 細い縦の柱 */
      for (let i = 0; i <= N; i += 3) {
        const [x, z] = at(r + s, i);
        CURVE.push([
          new T.BoxGeometry(1.6, h, 0.8)
            .translate(0, h / 2, 0)
            .rotateY(Math.atan2(x, z))
            .translate(x, 0, z),
          dark
        ]);
        LIT.push([1.6, 1.6, 1.6, x, h + 0.6, z, '#ff5a3c']);
      }
    }
  }
  W.add(mesh(fuse(CURVE), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
  const lifts = arena(W, sol);
  garden(W, sol, lifts);
  for (const s of [1, -1]) terraces(W, sol, s * 462, s * -112, s);
  /* 外側の街並み(入れないので当たりなし)。端の壁の向こうに見える */
  for (let i = -7; i <= 7; i++)
    for (let j = -7; j <= 7; j++) {
      const r = Math.max(Math.abs(i), Math.abs(j));
      if (r < 4 || rnd() < 0.12) continue;
      const w = 50 + rnd() * 36;
      bldg(
        i * P,
        j * P,
        w,
        45 + rnd() * 60 + (r - 4) * 34 * rnd() + (rnd() < 0.1 ? 130 : 0),
        50 + rnd() * 36,
        pick(tone)
      );
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(PO, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(NO, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(CO, 3));
  W.add(mesh(g, wallM));
  W.add(mesh(boxes(TRIM)));
  W.add(new T.Mesh(boxes(LIT), new T.MeshBasicMaterial({ vertexColors: true })));
  return { lifts, wreck };
}
/* 真ん中の空中アリーナ: 丸い床を高い壁で囲む。内側の壁は途切れず1周つながっていて、ずっと走れる。
   入口は東西の2つ(昇降機つき)。上からも飛び込める。床の下は通り抜けられる */
function arena(W, sol) {
  const N = 16,
    A = (PI * 2) / N,
    Y = 26,
    TOP = 74,
    GT = 22,
    R1 = 56,
    R2 = 60,
    K = 1 / Math.cos(A / 2),
    at = (r, a) => [Math.sin(a) * r * K, Math.cos(a) * r * K],
    G = [],
    /* 影を受ける床 */
    F = [],
    E = [],
    lifts = [],
    cyl = (r, h, y, a, l, n, c) => [
      new T.CylinderGeometry(r * K, r * K, h, n, 1, true, a - A / 2, l).translate(0, y, 0),
      c
    ],
    ring = (a, b, y, c, t = 0, l = PI * 2, n = N) => [
      new T.RingGeometry(a * K, b * K, n, 1, t, l)
        .rotateX(-PI / 2)
        .rotateY(PI / 2 - A / 2)
        .translate(0, y, 0),
      c
    ];
  /* 床 */
  const fl = prism(
    [...Array(N)].map((_, i) => at(R2, (i + 0.5) * A)),
    Y
  );
  fl.y0 = Y - 4;
  sol.push(fl);
  F.push(ring(0.01, R2, Y, '#77808a'));
  G.push(ring(0.01, R2, Y - 4, '#3a4049'), cyl(R2 + 0.3, 4, Y - 2, 0, PI * 2, N, '#4b5562'));
  for (const [r, w, c] of [
    [46, 1.2, '#e8dcb4'],
    [20, 1.2, '#e8dcb4']
  ])
    F.push(ring(r, r + w, Y + 0.08, c));
  /* 壁。入口の上は橋のようにつなぐ */
  for (let i = 0; i < N; i++) {
    const a = i * A,
      gate = i === 4 || i === 12,
      y0 = gate ? Y + GT : Y,
      b = prism(
        [at(R1, a - A / 2), at(R1, a + A / 2), at(R2, a + A / 2), at(R2, a - A / 2)],
        TOP,
        k => k === 1 || k === 3
      );
    b.y0 = y0;
    sol.push(b);
    const c = i % 2 ? '#8d97a3' : '#98a2ad',
      h = TOP - y0,
      y = y0 + h / 2;
    G.push(cyl(R1, h, y, a, A, 1, c), cyl(R2, h, y, a, A, 1, '#6d7783'));
    /* 走る高さの目安になる帯 */
    G.push(cyl(R1 - 0.12, 3, Y + 26, a, A, 1, '#d98a3a'), cyl(R1 - 0.12, 1, Y + 36, a, A, 1, '#5a646f'));
    /* 外側: 角の柱と帯と明かり */
    G.push(
      cyl(R2 + 0.15, 5, TOP - 6, a, A, 1, '#c96f33'),
      cyl(R2 + 0.15, 1.4, TOP - 12, a, A, 1, '#3f4955'),
      cyl(R2 + 0.15, 3, Y + 30, a, A, 1, '#4d5865'),
      [new T.BoxGeometry(3, TOP - Y + 3, 1.6).translate(0, (TOP + Y) / 2 - 0.5, R2 * K).rotateY(a + A / 2), '#515d6a']
    );
    if (!gate && i % 2) E.push([0.9, 11, 0.9, Math.sin(a) * (R2 + 0.3), Y + 17, Math.cos(a) * (R2 + 0.3), '#ffcf8a']);
    if (!gate) G.push(cyl(R1 - 0.12, 2, Y + 1, a, A, 1, '#3a434d'));
    if (gate) {
      const s = i === 4 ? 1 : -1;
      G.push([new T.BoxGeometry(5, 1.6, 24).translate(s * 58, y0 - 0.4, 0), '#e0a03a']);
      for (const q of [-1, 1]) {
        G.push([new T.BoxGeometry(5, GT, 1.4).translate(s * 58, Y + GT / 2, q * 11.9), '#e0a03a']);
        E.push([5.4, GT - 4, 0.5, s * 58, Y + GT / 2, q * 11.1, '#7dffd0']);
      }
      /* 昇降機との渡し */
      mkLift(W, sol, lifts, s * 71.5, 0, 21, 0, Y);
    }
  }
  G.push(ring(R1 - 0.3, R2 + 0.3, TOP + 0.05, '#aab3bd'));
  /* 支える柱 */
  for (let i = 0; i < 8; i++) {
    const [x, z] = at(43, (i + 0.5) * (PI / 4));
    sol.push({ x0: x - 3.5, x1: x + 3.5, z0: z - 3.5, z1: z + 3.5, h: Y - 4 });
    G.push([new T.BoxGeometry(7, Y - 4, 7).translate(x, (Y - 4) / 2, z), '#5b6570']);
    G.push([new T.BoxGeometry(9.5, 2.4, 9.5).translate(x, Y - 5.2, z), '#e0a03a']);
    E.push([0.5, 9, 7.3, x, 11, z, '#ffcf8a']);
  }
  /* 中の低い遮蔽 */
  for (let i = 0; i < 4; i++) {
    const [x, z] = at(31, (i + 0.5) * (PI / 2)),
      w = i % 2 ? 14 : 6,
      d = i % 2 ? 6 : 14;
    sol.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: Y, h: Y + 11 });
    G.push([new T.BoxGeometry(w, 11, d).translate(x, Y + 5.5, z), '#5d6b78']);
    G.push([new T.BoxGeometry(w + 0.5, 1.2, d + 0.5).translate(x, Y + 10.6, z), '#e0a03a']);
  }
  const wm = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    wo = mesh(fuse(G), wm),
    wf = mesh(fuse(F), wm);
  wo.receiveShadow = false;
  wf.castShadow = false;
  W.add(wo, wf);
  W.add(mesh(boxes(E), new T.MeshBasicMaterial({ vertexColors: true }), false));
  const lt = (r, y, c) =>
    W.add(
      mesh(
        new T.CylinderGeometry(r * K, r * K, 0.7, N, 1, true, -A / 2).translate(0, y, 0),
        new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }),
        false
      )
    );
  lt(R1 - 0.25, TOP - 1.5, '#ffe2ae');
  lt(R2 + 0.45, Y - 0.6, '#7dffd0');
  lt(R2 + 0.25, TOP - 1.5, '#ff8a4c');
  return lifts;
}

/* 円の一部を、出っ張りのない四角い柱に分けて当たりにする。a0〜a1=角度、n=分ける数 */
function arcSolid(sol, r1, r2, a0, a1, n, y0, h) {
  const at = (r, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [Math.sin(a) * r, Math.cos(a) * r];
  };
  for (let i = 0; i < n; i++) {
    const b = prism(
      [at(r1, i), at(r1, i + 1), at(r2, i + 1), at(r2, i)],
      h,
      k => (k === 1 && i < n - 1) || (k === 3 && i > 0)
    );
    if (y0) b.y0 = y0;
    sol.push(b);
  }
}
/* 空中庭園: アリーナのまわりに浮かぶ、三日月形の庭が2つ(北は低く、南は高い)。端の昇降機か、飛んで上がる */
function garden(W, sol, lifts) {
  const G = [],
    E = [],
    F = [],
    HW = 1.08,
    N = 14;
  for (const [mid, y] of [
    [PI, 112],
    [0, 130]
  ]) {
    const a0 = mid - HW,
      a1 = mid + HW,
      r1 = 88,
      r2 = 164,
      cyl = (r, h, Y, c, l = G, p = 0) =>
        l.push([new T.CylinderGeometry(r, r, h, N * 2, 1, true, a0 + p, (HW - p) * 2).translate(0, Y, 0), c]),
      ring = (a, b, Y, c, l = G, p = 0) =>
        l.push([
          new T.RingGeometry(a, b, N * 2, 1, 0, (HW - p) * 2)
            .rotateX(-PI / 2)
            .rotateY(a0 + p - PI / 2)
            .translate(0, Y, 0),
          c
        ]),
      at = (r, a) => [Math.sin(a) * r, Math.cos(a) * r],
      box = (w, h, d, r, a, Y, c, l = G) =>
        l.push([new T.BoxGeometry(w, h, d).rotateY(a).translate(Math.sin(a) * r, Y, Math.cos(a) * r), c]);
    arcSolid(sol, r1, r2, a0, a1, N, y - 9, y);
    /* 芝、小道、水路 */
    ring(r1, r2, y, '#6f9a52', F);
    ring(121, 131, y + 0.1, '#cfc6b2', F);
    ring(97, 103, y + 0.12, '#7fc4d6', F);
    ring(96, 97, y + 0.14, '#d8d2c4', F);
    ring(103, 104, y + 0.14, '#d8d2c4', F);
    /* ふちと側面 */
    ring(r1 - 1, r1 + 1.6, y + 0.9, '#e4dfd2');
    ring(r2 - 1.6, r2 + 1, y + 0.9, '#e4dfd2');
    cyl(r1 - 0.9, 3, y - 0.6, '#e4dfd2');
    cyl(r2 + 0.9, 3, y - 0.6, '#e4dfd2');
    cyl(r1, 9, y - 4.5, '#8b9097');
    cyl(r2, 9, y - 4.5, '#8b9097');
    ring(r1, r2, y - 9, '#4c535c');
    /* 船底: 下へ細くなる2段と、浮かせている青い灯り */
    ring(102, 150, y - 15, '#3f464f', G, 0.1);
    cyl(102, 6, y - 12, '#59616b', G, 0.1);
    cyl(150, 6, y - 12, '#59616b', G, 0.1);
    for (const e of [a0, a1])
      (box(r2 - r1, 9, 1, (r1 + r2) / 2, e, y - 4.5, '#8b9097'),
        (G[G.length - 1][0] = new T.BoxGeometry(1, 9, r2 - r1)
          .rotateY(e)
          .translate(Math.sin(e) * 126, y - 4.5, Math.cos(e) * 126)));
    for (let i = 0; i < 5; i++) {
      const [x, z] = at(126, a0 + HW * 2 * ((i + 0.5) / 5));
      G.push([new T.CylinderGeometry(9, 6.5, 5, 16).translate(x, y - 17.5, z), '#59616b']);
      E.push([new T.CylinderGeometry(5.4, 5.4, 0.6, 16).translate(x, y - 20.2, z), '#8fe9ff']);
    }
    cyl(r2 + 1, 0.8, y - 7, '#ffdca0', E);
    /* 生け垣: 隠れられる高さ。小道の外と内に互い違い */
    for (const [r, a, w] of [
      [142, -0.78, 0.13],
      [142, -0.26, 0.13],
      [142, 0.26, 0.13],
      [142, 0.78, 0.13],
      [111, -0.52, 0.15],
      [111, 0.52, 0.15]
    ]) {
      arcSolid(sol, r - 2.6, r + 2.6, mid + a - w, mid + a + w, 2, y, y + 12);
      for (const [R0, h, Y, c] of [
        [r - 2.6, 12, y + 6, '#4f7a42'],
        [r + 2.6, 12, y + 6, '#4f7a42']
      ])
        G.push([new T.CylinderGeometry(R0, R0, h, 4, 1, true, mid + a - w, w * 2).translate(0, Y, 0), c]);
      G.push([
        new T.RingGeometry(r - 2.6, r + 2.6, 4, 1, 0, w * 2)
          .rotateX(-PI / 2)
          .rotateY(mid + a - w - PI / 2)
          .translate(0, y + 12, 0),
        '#6fa056'
      ]);
      for (const e of [-w, w])
        G.push([
          new T.BoxGeometry(0.4, 12, 5.2)
            .rotateY(mid + a + e)
            .translate(Math.sin(mid + a + e) * r, y + 6, Math.cos(mid + a + e) * r),
          '#4f7a42'
        ]);
    }
    /* あずまや: まん中。屋根は上からの射線も切る */
    for (const [dr, da] of [
      [-13, -0.1],
      [-13, 0.1],
      [13, -0.1],
      [13, 0.1]
    ]) {
      const [x, z] = at(126 + dr, mid + da);
      sol.push({ x0: x - 1.6, x1: x + 1.6, z0: z - 1.6, z1: z + 1.6, y0: y, h: y + 26 });
      G.push([new T.BoxGeometry(3.2, 26, 3.2).translate(x, y + 13, z), '#e4dfd2']);
    }
    arcSolid(sol, 108, 144, mid - 0.16, mid + 0.16, 2, y + 26, y + 29);
    for (const [Y, c] of [
      [y + 29, '#b9694a'],
      [y + 26, '#6b5a4c']
    ])
      G.push([
        new T.RingGeometry(108, 144, 4, 1, 0, 0.32)
          .rotateX(-PI / 2)
          .rotateY(mid - 0.16 - PI / 2)
          .translate(0, Y, 0),
        c
      ]);
    for (const r of [108, 144])
      G.push([new T.CylinderGeometry(r, r, 3, 4, 1, true, mid - 0.16, 0.32).translate(0, y + 27.5, 0), '#a55a3e']);
    for (const e of [-0.16, 0.16])
      G.push([
        new T.BoxGeometry(0.4, 3, 36)
          .rotateY(mid + e)
          .translate(Math.sin(mid + e) * 126, y + 27.5, Math.cos(mid + e) * 126),
        '#a55a3e'
      ]);
    /* 木 */
    for (let i = 0; i < 17; i++) {
      const o = rnd() < 0.62,
        [x, z] = at(o ? 152 + rnd() * 7 : 92.5 + rnd() * 2, a0 + 0.07 + ((HW * 2 - 0.14) * (i + rnd() * 0.6)) / 17),
        s = 0.8 + rnd() * 0.5;
      G.push([new T.CylinderGeometry(0.5 * s, 0.8 * s, 9 * s, 6).translate(x, y + 4.5 * s, z), '#6b4f3a']);
      for (const [dx, dy, dz, R0] of [
        [0, 12, 0, 5.2],
        [2.6, 9.6, 1.4, 3.6],
        [-2.2, 10.4, -1.8, 3.8]
      ])
        G.push([
          new T.IcosahedronGeometry(R0 * s, 0).translate(x + dx * s, y + dy * s, z + dz * s),
          pick3(['#5f9048', '#76a856', '#86ad4c'])
        ]);
    }
    /* 水路からこぼれる細い滝 */
    for (const a of [-0.7, 0.7]) {
      const [x, z] = at(r1 - 1.4, mid + a);
      const w = new T.Mesh(
        new T.PlaneGeometry(6, y - 2).translate(0, (y - 2) / 2, 0).rotateY(mid + a),
        new T.MeshBasicMaterial({
          color: '#cfeef6',
          transparent: true,
          opacity: 0.34,
          side: T.DoubleSide,
          depthWrite: false
        })
      );
      w.position.set(x, 0, z);
      W.add(w);
    }
    /* 端の昇降機 */
    const [lx, lz] = at(126, a1 + 0.1);
    mkLift(W, sol, lifts, lx, lz, 21, 0, y);
  }
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    f = mesh(fuse(F), m);
  f.castShadow = false;
  W.add(mesh(fuse(G), m), f, mesh(fuse(E), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), false));
}
const pick3 = a => a[(rnd() * a.length) | 0];
/* 棚田のビル: 半円の段々が、街の真ん中へ向かって下りてくる。田には水が張ってある。裏は壁 */
function terraces(W, sol, x, z, s) {
  const G = [],
    E = [],
    F = [],
    N = 12,
    K = 7;
  for (let k = 0; k < K; k++) {
    const r = 112 - k * 14.5,
      h = 11 + k * 12.5,
      y0 = k ? h - 12.5 : 0,
      /* 段ごとに中心をずらして、自然な形に */
      oz = [0, 5, -4, 6, -3, 3, 0][k],
      t0 = s > 0 ? PI : 0,
      pts = [...Array(N + 1)].map((_, i) => {
        const a = t0 + (PI * i) / N;
        return [x + Math.sin(a) * r, z + oz + Math.cos(a) * r];
      }),
      half = (a, b, Y, c, l) =>
        l.push([
          new T.RingGeometry(Math.max(0.01, a), b, N * 2, 1, 0, PI)
            .rotateX(-PI / 2)
            .rotateY(t0 - PI / 2)
            .translate(x, Y, z + oz),
          c
        ]),
      wall = (R0, H, Y, c, l = G) =>
        l.push([new T.CylinderGeometry(R0, R0, H, N * 2, 1, true, t0, PI).translate(x, Y, z + oz), c]),
      b = prism(pts, h);
    sol.push(b);
    /* 白い壁に窓、上のふちからこぼれる緑、水の張った田 */
    wall(r, h - y0, (h + y0) / 2, k % 2 ? '#d9d2c2' : '#cdc5b3');
    wall(r + 0.35, 2.6, h - 1.1, '#6f9f4a');
    const M = Math.round(r / 3.4);
    for (let i = 0; i < M; i++) {
      const a = t0 + (PI * (i + 0.5)) / M,
        X = x + Math.sin(a) * (r + 0.1),
        Z = z + oz + Math.cos(a) * (r + 0.1),
        q = rnd();
      if (i % 5 !== 2)
        (q < 0.42 ? E : G).push([
          new T.BoxGeometry(6.2, 5.2, 0.8).rotateY(a).translate(X, y0 + 5, Z),
          q < 0.42 ? '#ffd79a' : '#46566a'
        ]);
      /* 垂れ下がるつる */
      if (q > 0.55) {
        const l = 2.5 + rnd() * 5;
        G.push([
          new T.BoxGeometry(2 + rnd() * 3, l, 1.1).rotateY(a + 0.02).translate(X, h - 1.5 - l / 2, Z),
          pick3(['#5f9048', '#76a856', '#6f9f4a'])
        ]);
      }
    }
    half(0, r, h, '#83a857', F);
    if (k < K - 1) half(r - 11.5, r - 2.4, h + 0.12, k % 3 === 1 ? '#a9c766' : '#8cc7d2', F);
    else half(0, r - 3, h + 0.12, '#cfc6b2', F);
    /* 裏の壁 */
    G.push([new T.BoxGeometry(0.8, h - y0, r * 2).translate(x, (h + y0) / 2, z + oz), '#7f8890']);
  }
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    f = mesh(fuse(F), m);
  f.castShadow = false;
  W.add(mesh(fuse(G), m), f, mesh(fuse(E), new T.MeshBasicMaterial({ vertexColors: true }), false));
}
