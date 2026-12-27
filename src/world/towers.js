/* ===== ビル街: 広くて平らな街。真ん中に空中アリーナ、その上に浮かぶ空中庭園 =====
   ・建物は PLAN の表から、点対称に2つずつ建つ。道の幅は約100
   ・外周の四隅に、低めの湾曲ビル
   ・空中庭園(garden)は、アリーナのまわりに浮かぶ三日月形の庭が3層。1層に2つずつ向かい合う。高い所どうしの射線を切る。
     一番下の北側だけ墜落して、アーチのように地面へ突き刺さっている(crash) */
function mkTowers(W, sol, roofs) {
  const P = 200,
    /* x, z, 幅, 奥行, 高さ, 種類(T=巨大 M=高い L=低くて崩せる)、1=点対称の相手を建てない、
       くぐれる穴の一覧 [通り抜ける向き, まん中からのずれ, 幅, 底の高さ, 高さ] */
    PLAN = [
      /* 真ん中のまわり */
      [
        -200,
        -200,
        84,
        84,
        300,
        'T',
        0,
        [
          ['z', 0, 32, 0, 36],
          ['x', 18, 32, 118, 28],
          ['z', 0, 42, 200, 46]
        ]
      ],
      [
        170,
        -200,
        50,
        90,
        205,
        'M',
        0,
        [
          ['x', 16, 32, 54, 28],
          ['x', -10, 32, 126, 36]
        ]
      ],
      [234, -200, 46, 70, 128, 'M', 0, [['x', 16, 32, 54, 28]]],
      [200, 0, 88, 58, 29, 'L'],
      [
        0,
        244,
        96,
        40,
        92,
        'M',
        1,
        [
          ['z', 27, 32, 64, 29],
          ['z', -20, 32, 0, 28]
        ]
      ],
      [0, -247, 92, 36, 64, 'M', 1, [['z', 18, 32, 0, 32]]],
      /* 東西 */
      [372, -36, 56, 50, 74, 'M'],
      [434, 26, 50, 64, 142, 'M', 0, [['z', 0, 32, 88, 36]]],
      [374, 36, 48, 42, 29, 'L'],
      [
        374,
        172,
        52,
        68,
        156,
        'M',
        0,
        [
          ['x', 10, 32, 118, 28],
          ['x', 0, 32, 0, 36]
        ]
      ],
      [436, 158, 46, 66, 88, 'M'],
      [374, -172, 52, 60, 112, 'M', 0, [['x', -12, 32, 54, 28]]],
      [
        436,
        -158,
        46,
        72,
        186,
        'M',
        0,
        [
          ['z', 0, 26, 88, 36],
          ['x', 0, 32, 0, 36]
        ]
      ],
      /* 南北 */
      [34, -426, 54, 58, 150, 'M', 0, [['x', 0, 32, 72, 36]]],
      [-34, -374, 52, 50, 64, 'M'],
      [36, -368, 46, 40, 29, 'L'],
      [168, -374, 60, 52, 104, 'M', 0, [['z', 0, 32, 0, 36]]],
      [160, -434, 54, 46, 34, 'L'],
      [
        -166,
        -376,
        60,
        60,
        132,
        'M',
        0,
        [
          ['x', 2, 32, 61, 27],
          ['z', 0, 32, 0, 27]
        ]
      ],
      [-162, -440, 50, 44, 60, 'M'],
      /* 湾曲ビルの裏 */
      [440, 440, 84, 84, 236, 'M', 0, [['x', 0, 42, 90, 46]]],
      [440, -440, 84, 84, 190, 'M', 0, [['z', 0, 42, 63, 46]]],
      [358, 474, 48, 44, 96, 'M'],
      [474, 358, 44, 48, 134, 'M'],
      [358, -474, 48, 44, 124, 'M'],
      [474, -358, 44, 48, 86, 'M']
    ],
    /* 渡り廊下: 向き, 始まり, 終わり, まん中の線, 床の高さ。これも点対称に2本ずつ */
    SKY = [
      ['x', 242, 348, 182, 119],
      ['x', 257, 348, -184, 55.5],
      ['z', -349, -265, -27, 64],
      ['x', -136, -60, -374, 63],
      ['z', -122, -6, 435, 89],
      ['z', 58, 125, 435, 88.6]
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
  const { PO, NO, UV, CO, wallM, wreck, solidB, bldg } = bldgKit(W, sol, roofs, TRIM);
  for (const [x, z, w, d, h, k, one, cuts = []] of PLAN) {
    const c = k === 'T' ? '#7d8ea3' : pick(tone);
    for (const s of one ? [1] : [1, -1])
      solidB(
        x * s,
        z * s,
        w,
        h,
        d,
        c,
        k !== 'L',
        cuts.map(([a, o, ...q]) => [a, o * s, ...q])
      );
  }
  skyways(W, sol, SKY);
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
    for (let i = 0; i < N; i++) {
      const b = prism(
        [at(r1, i), at(r1, i + 1), at(r2, i + 1), at(r2, i)],
        h,
        n => (n === 1 && i < N - 1) || (n === 3 && i > 0)
      );
      if (h >= SLICK.from) b.sl = { k: SLICK.k };
      sol.push(b);
    }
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
    const rm = (r1 + r2) / 2,
      rh = h >= SLICK.from ? ((r2 - r1) / 2) * SLICK.k : 0;
    if (!rh)
      CURVE.push([
        new T.RingGeometry(r1, r2, N, 1, 0, half * 2)
          .rotateX(-PI / 2)
          .rotateY(mid - half - PI / 2)
          .translate(0, h + 0.02, 0),
        lite
      ]);
    else
      for (const r of [r1, r2])
        CURVE.push([
          new T.CylinderGeometry(rm, r, rh, N, 1, true, mid - half, half * 2).translate(0, h + rh / 2, 0),
          '#' + new T.Color(...SLICK.c).getHexString()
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
  /* 外側の街並み(入れないので当たりなし)。端の壁のすぐ向こうから並べて、街が続いて見えるようにする */
  for (let i = -7; i <= 7; i++)
    for (let j = -7; j <= 7; j++) {
      const r = Math.max(Math.abs(i), Math.abs(j));
      if (r < 3 || rnd() < 0.08) continue;
      const w = 50 + rnd() * 36,
        /* 一番内側の列は、歩ける所にはみ出さないよう外へ寄せる */
        out = q => q * P + (Math.abs(q) === 3 ? Math.sign(q) * 20 : 0),
        h = 45 + rnd() * 70 + (r - 3) * 30 * rnd() + (rnd() < 0.14 ? 120 : 0);
      bldg(out(i), out(j), w, h, 50 + rnd() * 36, pick(tone));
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
/* 窓のあるビルを建てる道具(ビル街と市街地で共用)。solidB=入れて壊せるビル、bldg=外側の入れない街並み。
   PO・NO・UV・CO は窓つきの壁の頂点で、全部建て終わってから1つのメッシュにする */
function bldgKit(W, sol, roofs, TRIM, lights = 0.13) {
  const pick = a => a[(rnd() * a.length) | 0];
  /* 壁: 窓の並び。明かりのついた窓は光らせる */
  const lit = [],
    face = canvas(512, 512, g => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 8; j++) {
        g.fillStyle = '#d4d4d4';
        g.fillRect(0, j * 64, 512, 10);
        for (let i = 0; i < 8; i++) {
          const on = rnd() < lights;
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
  const wallM = detail(
      new T.MeshLambertMaterial({
        map: face,
        vertexColors: true,
        emissive: '#fff',
        emissiveMap: glowT,
        emissiveIntensity: 0.55
      }),
      4
    ),
    wreck = [];
  /* 入れるビル。壊れるように、飾りも升目ごとに切って持たせる(wreck.js) */
  function solidB(x, z, w, h, d, c, tower, cuts) {
    const dark = '#' + new T.Color(c).multiplyScalar(0.5).getHexString(),
      lite = '#' + new T.Color(c).lerp(new T.Color('#fff'), 0.25).getHexString();
    if (h < SLICK.from) roofs.push(V(x, h, z));
    wreck.push(
      mkWreck(W, sol, {
        x,
        z,
        w,
        h,
        d,
        c,
        low: !tower,
        cuts,
        slick: h >= SLICK.from,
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
          /* 穴のふち: 明るい枠と、入口の上の灯り。すぐ上のセルに付ける */
          for (const [ax, o, W0, y0, H] of cuts) {
            const X = ax === 'x',
              n = X ? nz : nx,
              cs = X ? cz : cx,
              D = X ? d : w,
              T0 = [...Array(n).keys()].filter(i => Math.abs((i + 0.5) * cs - D / 2 - o) < W0 / 2),
              J = [...Array(ny).keys()].filter(j => (j + 0.5) * cy > y0 && (j + 0.5) * cy < y0 + H),
              a = T0[0] * cs - D / 2,
              e = (T0[T0.length - 1] + 1) * cs - D / 2,
              lo = J[0] * cy,
              hi = (J[J.length - 1] + 1) * cy,
              up = Math.min(ny - 1, J[J.length - 1] + 1);
            for (const s of [-1, 1]) {
              const ed = X ? (s > 0 ? nx - 1 : 0) : s > 0 ? nz - 1 : 0,
                id = (t, j) => (X ? b.id(ed, j, t) : b.id(t, j, ed)),
                put = (W1, H1, t, y, col, cell, glow) =>
                  L.push([
                    X ? 2.4 : W1,
                    H1,
                    X ? W1 : 2.4,
                    x + (X ? (s * w) / 2 : t),
                    y,
                    z + (X ? t : (s * d) / 2),
                    col,
                    [cell],
                    ...(glow ? [1] : [])
                  ]);
              if (hi < h - 1) {
                put(e - a + 3, 2, (a + e) / 2, hi + 0.9, lite, id(T0[1], up));
                put(e - a - 4, 0.5, (a + e) / 2, hi - 0.3, '#ffd79a', id(T0[1], up), 1);
              }
              if (T0[0] > 0) put(1.8, hi - lo, a - 0.8, (lo + hi) / 2, lite, id(T0[0] - 1, J[0]));
              if (T0[T0.length - 1] < n - 1)
                put(1.8, hi - lo, e + 0.8, (lo + hi) / 2, lite, id(T0[T0.length - 1] + 1, J[0]));
            }
          }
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
  return { PO, NO, UV, CO, walls4, wallM, wreck, solidB, bldg };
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
function arcSolid(sol, r1, r2, a0, a1, n, y0, h, dx = 0, dz = 0) {
  const at = (r, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [Math.sin(a) * r + dx, Math.cos(a) * r + dz];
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
/* 空中庭園: アリーナのまわりに3層。1層に2つずつ向かい合い、層ごとに90度ずらす。下ほど大きい。昇降機か、飛んで上がる
   lift=[半径, まん中からの角度] */
function garden(W, sol, lifts) {
  const G = [],
    E = [],
    F = [],
    /* 生け垣の高さ。一番背の高い機体(20.5)が立ったまま隠れられる */
    HH = 22;
  for (const { mid, HW, r1, r2, c, lift } of [
    { mid: 0, HW: 1.15, r1: 100, r2: 206, c: 92, lift: [87, 0.4] },
    { mid: PI / 2, HW: 1.05, r1: 92, r2: 166, c: 146, lift: [180, 0.34] },
    { mid: -PI / 2, HW: 1.05, r1: 92, r2: 166, c: 146, lift: [180, 0.34] },
    { mid: 0, HW: 0.9, r1: 88, r2: 132, c: 200, lift: [75, -0.45] },
    { mid: PI, HW: 0.9, r1: 88, r2: 132, c: 200, lift: null }
  ]) {
    const a0 = mid - HW,
      a1 = mid + HW,
      w = r2 - r1,
      m = (r1 + r2) / 2,
      /* あずまやの奥行の半分 */
      K = Math.min(18, w * 0.27),
      N = Math.round(HW * 13),
      g = [],
      e = [],
      f = [],
      cyl = (r, h, Y, C, l = g, p = 0) =>
        l.push([new T.CylinderGeometry(r, r, h, N * 2, 1, true, a0 + p, (HW - p) * 2).translate(0, Y, 0), C]),
      ring = (a, b, Y, C, l = g, p = 0) =>
        l.push([
          new T.RingGeometry(a, b, N * 2, 1, 0, (HW - p) * 2)
            .rotateX(-PI / 2)
            .rotateY(a0 + p - PI / 2)
            .translate(0, Y, 0),
          C
        ]),
      at = (r, a) => [Math.sin(a) * r, Math.cos(a) * r],
      box = (X, Y, Z, r, a, y, C, l = g) =>
        l.push([new T.BoxGeometry(X, Y, Z).rotateY(a).translate(Math.sin(a) * r, y, Math.cos(a) * r), C]);
    arcSolid(sol, r1, r2, a0, a1, N, c - 9, c);
    /* 芝、小道、水路 */
    ring(r1, r2, 0, '#6f9a52', f);
    ring(m - 5, m + 5, 0.1, '#cfc6b2', f);
    ring(r1 + 9, r1 + 15, 0.12, '#7fc4d6', f);
    ring(r1 + 8, r1 + 9, 0.14, '#d8d2c4', f);
    ring(r1 + 15, r1 + 16, 0.14, '#d8d2c4', f);
    /* ふちと側面 */
    ring(r1 - 1, r1 + 1.6, 0.9, '#e4dfd2');
    ring(r2 - 1.6, r2 + 1, 0.9, '#e4dfd2');
    cyl(r1 - 0.9, 3, -0.6, '#e4dfd2');
    cyl(r2 + 0.9, 3, -0.6, '#e4dfd2');
    cyl(r1, 9, -4.5, '#8b9097');
    cyl(r2, 9, -4.5, '#8b9097');
    ring(r1, r2, -9, '#4c535c');
    for (const q of [a0, a1]) box(1, 9, w, m, q, -4.5, '#8b9097');
    /* 船底: 下へ細くなる段と、浮かせている青い灯り */
    ring(r1 + 14, r2 - 14, -15, '#3f464f', g, 0.1);
    cyl(r1 + 14, 6, -12, '#59616b', g, 0.1);
    cyl(r2 - 14, 6, -12, '#59616b', g, 0.1);
    arcSolid(sol, r1 + 14, r2 - 14, a0 + 0.1, a1 - 0.1, N, c - 15, c - 9);
    for (let i = 0; i < 5; i++) {
      const [x, z] = at(m, a0 + HW * 2 * ((i + 0.5) / 5)),
        s = w / 76;
      g.push([new T.CylinderGeometry(9 * s, 6.5 * s, 5, 16).translate(x, -17.5, z), '#59616b']);
      /* 噴射口にも当たりを付ける(三人称のカメラが埋まらないように) */
      sol.push({ x0: x - 8 * s, x1: x + 8 * s, z0: z - 8 * s, z1: z + 8 * s, y0: c - 20.6, h: c - 15 });
      e.push([new T.CylinderGeometry(5.4 * s, 5.4 * s, 0.6, 16).translate(x, -20.2, z), '#8fe9ff']);
    }
    cyl(r2 + 1, 0.8, -7, '#ffdca0', e);
    /* 生け垣: 隠れられる高さ。小道の外と内に互い違い */
    for (const [r, a, q] of [
      [m + w * 0.22, -0.72, 0.13],
      [m + w * 0.22, -0.24, 0.13],
      [m + w * 0.22, 0.28, 0.13],
      [m + w * 0.22, 0.76, 0.13],
      [m - w * 0.2, -0.5, 0.15],
      [m - w * 0.2, 0.52, 0.15]
    ]) {
      arcSolid(sol, r - 2.6, r + 2.6, mid + a - q, mid + a + q, 2, c, c + HH);
      for (const R0 of [r - 2.6, r + 2.6])
        g.push([new T.CylinderGeometry(R0, R0, HH, 4, 1, true, mid + a - q, q * 2).translate(0, HH / 2, 0), '#4f7a42']);
      g.push([
        new T.RingGeometry(r - 2.6, r + 2.6, 4, 1, 0, q * 2)
          .rotateX(-PI / 2)
          .rotateY(mid + a - q - PI / 2)
          .translate(0, HH, 0),
        '#6fa056'
      ]);
      for (const d of [-q, q]) box(0.4, HH, 5.2, r, mid + a + d, HH / 2, '#4f7a42');
    }
    /* あずまや: まん中。屋根は上からの射線も切る */
    {
      for (const [dr, da] of [
        [5 - K, -0.1],
        [5 - K, 0.1],
        [K - 5, -0.1],
        [K - 5, 0.1]
      ]) {
        const [x, z] = at(m + dr, mid + da);
        sol.push({ x0: x - 1.6, x1: x + 1.6, z0: z - 1.6, z1: z + 1.6, y0: c, h: c + 26 });
        g.push([new T.BoxGeometry(3.2, 26, 3.2).translate(x, 13, z), '#e4dfd2']);
      }
      arcSolid(sol, m - K, m + K, mid - 0.16, mid + 0.16, 2, c + 26, c + 29);
      for (const [Y, C] of [
        [29, '#b9694a'],
        [26, '#6b5a4c']
      ])
        g.push([
          new T.RingGeometry(m - K, m + K, 4, 1, 0, 0.32)
            .rotateX(-PI / 2)
            .rotateY(mid - 0.16 - PI / 2)
            .translate(0, Y, 0),
          C
        ]);
      for (const r of [m - K, m + K])
        g.push([new T.CylinderGeometry(r, r, 3, 4, 1, true, mid - 0.16, 0.32).translate(0, 27.5, 0), '#a55a3e']);
      for (const d of [-0.16, 0.16]) box(0.4, 3, K * 2, m, mid + d, 27.5, '#a55a3e');
    }
    /* 木 */
    const nt = Math.round(w / 4.5);
    for (let i = 0; i < nt; i++) {
      const o = rnd() < 0.62,
        [x, z] = at(
          o ? r2 - 9 + rnd() * 5 : r1 + 4.5 + rnd() * 2,
          a0 + 0.07 + ((HW * 2 - 0.14) * (i + rnd() * 0.6)) / nt
        ),
        s = 0.8 + rnd() * 0.5;
      g.push([new T.CylinderGeometry(0.5 * s, 0.8 * s, 9 * s, 6).translate(x, 4.5 * s, z), '#6b4f3a']);
      for (const [dx, dy, dz, R0] of [
        [0, 12, 0, 5.2],
        [2.6, 9.6, 1.4, 3.6],
        [-2.2, 10.4, -1.8, 3.8]
      ])
        g.push([
          new T.IcosahedronGeometry(R0 * s, 0).translate(x + dx * s, dy * s, z + dz * s),
          pick3(['#5f9048', '#76a856', '#86ad4c'])
        ]);
    }
    for (const [a, b] of [
      [g, G],
      [e, E],
      [f, F]
    ])
      for (const q of a) b.push([q[0].translate(0, c, 0), q[1]]);
    /* 水路からこぼれる細い滝 */
    for (const a of [-0.7, 0.7]) {
      const [x, z] = at(r1 - 1.4, mid + a);
      const q = new T.Mesh(
        new T.PlaneGeometry(6, c - 2).translate(0, (c - 2) / 2, 0).rotateY(mid + a),
        new T.MeshBasicMaterial({
          color: '#cfeef6',
          transparent: true,
          opacity: 0.34,
          side: T.DoubleSide,
          depthWrite: false
        })
      );
      q.position.set(x, 0, z);
      W.add(q);
    }
    if (lift) {
      const [lx, lz] = at(lift[0], mid + lift[1]);
      mkLift(W, sol, lifts, lx, lz, 21, 0, c);
    }
  }
  crash(sol, G, F);
  const mt = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    fl = mesh(fuse(F), mt);
  fl.castShadow = false;
  W.add(
    mesh(fuse(G), mt),
    fl,
    mesh(fuse(E), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), false)
  );
}
/* 墜落した庭園: 三日月が立ったまま両端から地面に刺さり、アーチになった残骸。
   角度20×奥行5の破片に分けて組み、欠けた所(HOLE)は見た目も当たりも穴になる。折れ目から右は、ずり落ちている */
function crash(sol, G, F) {
  const HW = 1.2,
    r1 = 96,
    r2 = 206,
    NA = 20,
    NR = 5,
    /* 地面に埋まる深さ、立っている場所、後ろへの傾き */
    V0 = 50,
    Z0 = -116,
    S = Math.sin(0.34),
    C = Math.cos(0.34),
    HOLE = new Set(
      [
        [3, 4],
        [4, 4],
        [4, 3],
        [6, 0],
        [8, 4],
        [9, 4],
        [9, 3],
        [10, 4],
        [10, 0],
        [13, 4],
        [13, 3],
        [13, 2],
        [13, 0],
        [14, 4],
        [16, 4],
        [16, 0],
        [17, 2]
      ].map(q => q.join())
    ),
    SLIP = 14,
    dA = (HW * 2) / NA,
    dR = (r2 - r1) / NR,
    /* 庭園の上の点(角度a、半径r、面からの高さn)を、街の位置へ */
    pt = (a, r, n, sl) => {
      const v = r * Math.cos(a) - V0 - (sl ? 11 : 0),
        m = n - (sl ? 8 : 0);
      return [r * Math.sin(a) + (sl ? 5 : 0), v * C + m * S, Z0 - v * S + m * C];
    },
    chunk = (i0, i1, j0, j1, n0, n1, c, sl, q = 0) => {
      const g = new T.BoxGeometry(1, 1, 1, 1, 1, 1),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++)
        p.setXYZ(
          i,
          ...pt(
            -HW + dA * (p.getX(i) < 0 ? i0 : i1),
            r1 + dR * (p.getZ(i) < 0 ? j0 : j1),
            (p.getY(i) < 0 ? n0 : n1) + q,
            sl
          )
        );
      G.push([g, c]);
    };
  for (let i = 0; i < NA; i++)
    for (let j = 0; j < NR; j++) {
      const sl = i >= SLIP,
        q = (rnd() - 0.5) * 3;
      if (HOLE.has(i + ',' + j)) {
        /* 穴に残った鉄骨 */
        for (const e of [0.22, 0.7]) {
          const l = 0.35 + rnd() * 0.6;
          if (rnd() < 0.8) chunk(i + e, i + e + 0.07, j, j + l, -6, -4.6, '#5b4a40', sl);
        }
        if (rnd() < 0.6) chunk(i, i + 0.4 + rnd() * 0.5, j + 0.4, j + 0.47, -6, -4.8, '#5b4a40', sl);
        continue;
      }
      const e = () => 0.02 + rnd() * 0.05,
        [a, b, c, d] = [i + e(), i + 1 - e(), j + e(), j + 1 - e()];
      chunk(a, b, c, d, -9, 0, pick3(['#8b9097', '#7d828a', '#979a9c']), sl, q);
      /* 芝。欠けた所のとなりだけ、はがれて土が見えている */
      const near = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ].some(([u, w]) => HOLE.has(i + u + ',' + (j + w))),
        dirt = near && rnd() < 0.55;
      chunk(a, b, c, d, 0, 0.8, dirt ? '#5e4d3f' : j === 2 ? '#b9b09b' : rnd() < 0.5 ? '#6f9a52' : '#67904c', sl, q);
      if (j > 0 && j < NR - 1 && rnd() < 0.68)
        chunk(a + 0.05, b - 0.05, c, d, -15, -9, pick3(['#59616b', '#4a515a']), sl, q);
      /* ふちの手すり */
      if (j === NR - 1 && rnd() < 0.7) chunk(a, b, d - 0.1, d + 0.02, 0.8, 2.6, '#e4dfd2', sl, q);
      /* 横倒しになった木 */
      if ((j === 1 || j === 3) && rnd() < 0.3) {
        const A = -HW + dA * (i + 0.5),
          r = r1 + dR * (j + 0.5),
          k = 0.9 + rnd() * 0.4,
          o = pt(A, r, 5 * k, sl);
        if (o[1] > 6) {
          G.push([
            new T.CylinderGeometry(0.5 * k, 0.8 * k, 10 * k, 6).rotateX(PI / 2 - 0.34).translate(...o),
            '#5a4636'
          ]);
          G.push([
            new T.IcosahedronGeometry(4.6 * k, 0).translate(...pt(A, r, 12 * k, sl)),
            pick3(['#7d8446', '#8f7f45', '#5f8045'])
          ]);
        }
      }
    }
  /* 消えた噴射口 */
  for (const [i, j] of [
    [2, 2.5],
    [7, 2.5],
    [11.5, 2.5],
    [18, 2.5]
  ])
    G.push([
      new T.CylinderGeometry(12, 8.5, 6, 14)
        .rotateX(PI / 2 - 0.34)
        .translate(...pt(-HW + dA * i, r1 + dR * j, -18, i >= SLIP)),
      '#3a4048'
    ]);
  /* 当たり: 高さ7の段に切り、破片のある所だけを横につなぐ。斜面の途中には立てない(nf) */
  const H = 7,
    X = 8,
    has = (x, y) => {
      for (const sl of [false, true]) {
        const v = y / C + V0 + (sl ? 11 : 0),
          u = x - (sl ? 5 : 0),
          i = Math.floor((Math.atan2(u, v) + HW) / dA),
          j = Math.floor((Math.hypot(u, v) - r1) / dR);
        if (i >= 0 && i < NA && j >= 0 && j < NR && i >= SLIP === sl && !HOLE.has(i + ',' + j)) return sl ? 2 : 1;
      }
      return 0;
    };
  for (let y = 0; y < 160; y += H) {
    let st = null;
    for (let x = -212; x <= 220; x += X) {
      const t = x < 216 ? has(x, y + H / 2) : 0,
        up = t && has(x, y + H * 1.5) ? 1 : 0,
        k = t * 2 + (t ? up : 0);
      if (st && st.k !== k) {
        const v = (y + H / 2) / C,
          z = Z0 - v * S - (st.t === 2 ? 8 : 0) * C - 6 * C;
        sol.push({
          x0: st.x - X / 2,
          x1: x - X / 2,
          z0: z - 8.5,
          z1: z + 7,
          h: y + H,
          ...(y ? { y0: y } : {}),
          ...(st.up ? { nf: 1 } : {})
        });
        st = null;
      }
      if (t && !st) st = { x, k, t, up };
    }
  }
  /* えぐれた地面 */
  for (const [x, z, w, d, r] of [
    [148, -112, 66, 40, 0.2],
    [-146, -114, 70, 42, -0.25],
    [6, -96, 52, 26, 0.1]
  ])
    F.push([
      new T.CircleGeometry(1, 11)
        .rotateX(-PI / 2)
        .scale(w, 1, d)
        .rotateY(r)
        .translate(x, 0.07, z),
      '#4a4440'
    ]);
  /* 落ちた破片。大きい物は隠れられる */
  for (const [x, z, X1, Z1, h, a, l, c, top] of [
    [52, -84, 24, 14, 15, 0.5, 0.2, '#8b9097', 1],
    [-38, -104, 20, 13, 12, -0.5, -0.24, '#7d828a', 1],
    [118, -66, 17, 11, 10, 1.1, 0.22, '#8b9097', 0],
    [-104, -62, 26, 12, 16, 0.25, -0.18, '#8b9097', 1],
    [214, -84, 16, 12, 11, 0.8, 0.3, '#7d828a', 1],
    [-214, -92, 18, 10, 10, -0.7, -0.2, '#8b9097', 0],
    [28, -192, 22, 13, 13, -0.3, 0.2, '#7d828a', 1],
    [-72, -196, 15, 11, 9, 0.9, -0.3, '#6d6f74', 0]
  ]) {
    const p = [
      [-X1 / 2, -Z1 / 2],
      [X1 / 2, -Z1 / 2],
      [X1 / 2, Z1 / 2],
      [-X1 / 2, Z1 / 2]
    ].map(([u, v]) => [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)]);
    sol.push(prism(p, h));
    G.push([
      new T.BoxGeometry(X1, h + 5, Z1)
        .rotateZ(l)
        .rotateY(a)
        .translate(x, h / 2 - 2.5, z),
      c
    ]);
    if (top)
      G.push([
        new T.BoxGeometry(X1, 1, Z1)
          .translate(0, h / 2 + 2.6, 0)
          .rotateZ(l)
          .rotateY(a)
          .translate(x, h / 2 - 2.5, z),
        '#7a8a4c'
      ]);
  }
  /* 細かいがれき。低いので当たりはなし */
  for (let i = 0; i < 64; i++) {
    const s = i % 2 ? 1 : -1,
      o = i % 5 === 0,
      x = o ? (rnd() - 0.5) * 150 : s * (145 + (rnd() - 0.5) * 120),
      z = o ? -100 - rnd() * 80 : -112 + (rnd() - 0.5) * 74;
    G.push([
      new T.BoxGeometry(2 + rnd() * 6, 1.4 + rnd(), 2 + rnd() * 5)
        .rotateZ((rnd() - 0.5) * 0.9)
        .rotateY(rnd() * 3)
        .translate(x, 0.4, z),
      pick3(['#6d6f74', '#4a4440', '#8b9097'])
    ]);
  }
}
const pick3 = a => a[(rnd() * a.length) | 0];
/* 渡り廊下: 床と屋根で空からの射線を切る。中を歩けて、窓の開いた区画から外を撃てる。屋根は滑る。壊れない */
function skyways(W, sol, LS) {
  const L = [],
    E = [],
    RF = [],
    HW = 13,
    IN = 25;
  for (const [ax, a, b, m, y] of LS)
    for (const s of [1, -1]) {
      const X = ax === 'x',
        p0 = Math.min(a * s, b * s),
        p1 = Math.max(a * s, b * s),
        q = m * s,
        len = p1 - p0,
        c = (p0 + p1) / 2,
        n = Math.max(3, Math.round(len / 17) | 1),
        st = len / n,
        /* u=廊下に沿った向き、v=横 */
        put = (l, w, h, d, u, Y, v, col) => l.push([X ? w : d, h, X ? d : w, X ? u : q + v, Y, X ? q + v : u, col]),
        hit = (u0, u1, v0, v1, y0, h, o = {}) =>
          sol.push({
            x0: X ? u0 : q + v0,
            x1: X ? u1 : q + v1,
            z0: X ? q + v0 : u0,
            z1: X ? q + v1 : u1,
            y0,
            h,
            ...o
          });
      put(L, len, 3, HW * 2, c, y - 1.5, 0, '#aab0b4');
      put(L, len, 0.2, 9, c, y + 0.05, 0, '#c98a5c');
      put(L, len, 2, HW * 1.2, c, y - 4, 0, '#59616b');
      put(L, len, 3, HW * 2 + 1.6, c, y + IN + 1.5, 0, '#8b9097');
      put(E, len, 0.4, 1.2, c, y + IN - 0.3, 0, '#ffd79a');
      hit(p0, p1, -HW, HW, y - 5, y);
      const top = y + IN + 3,
        /* 低い渡り廊下は、平らで乗れる屋根 */
        slick = top >= SLICK.from,
        K = slick ? 0.28 : 0;
      hit(
        p0,
        p1,
        -HW - 0.8,
        HW + 0.8,
        y + IN,
        top,
        slick && {
          sl: {
            x0: X ? p0 : q - HW,
            x1: X ? p1 : q + HW,
            z0: X ? q - HW : p0,
            z1: X ? q + HW : p1,
            k: K,
            ax: X ? 'z' : 'x'
          }
        }
      );
      /* 切妻の屋根 */
      const G = new T.BufferGeometry(),
        P = [];
      for (const e of [-1, 1]) {
        const pt = (u, v, Y) => (X ? [u, Y, q + v] : [q + v, Y, u]),
          A = pt(p0, e * (HW + 0.8), top),
          B = pt(p1, e * (HW + 0.8), top),
          C = pt(p1, 0, top + HW * K),
          D = pt(p0, 0, top + HW * K);
        P.push(...A, ...B, ...C, ...A, ...C, ...D);
      }
      G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      RF.push([G, slick ? '#' + new T.Color(...SLICK.c).getHexString() : '#8b9097']);
      for (const e of [-1, 1]) {
        const v = e * (HW - 0.9);
        put(L, len, 5, 1.8, c, y + 2.5, v, '#cdc5b3');
        put(L, len, 1.6, 2, c, y + IN - 0.8, v, '#cdc5b3');
        hit(p0, p1, v - 0.9, v + 0.9, y, y + 5);
        for (let i = 0; i <= n; i++)
          put(L, 1.8, IN, 2.2, clamp(p0 + i * st, p0 + 0.9, p1 - 0.9), y + IN / 2, v, '#59616b');
        /* 1つおきに壁でふさいだ区画。左右で互い違い */
        for (let i = 0; i < n; i++)
          if ((i + (e > 0 ? 1 : 0)) % 2) {
            put(L, st, IN, 1.4, p0 + (i + 0.5) * st, y + IN / 2, v, '#b9a27c');
            hit(p0 + i * st, p0 + (i + 1) * st, v - 0.9, v + 0.9, y, y + IN);
          }
      }
    }
  W.add(
    mesh(boxes(L), new T.MeshLambertMaterial({ vertexColors: true })),
    mesh(fuse(RF), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })),
    mesh(boxes(E), new T.MeshBasicMaterial({ vertexColors: true }), false)
  );
}
