/* ===== ビル街: 平らな地面と広い道に、大きなビルだけ。細かい物は置かない =====
   1区画150。下の表は点対称に自動で2つずつ置かれる。
   T=越えられない巨大ビル M=高いビル(飛んでもまず越えられない) L=低くて乗れる _=空き地 */
function mkTowers(W, sol, roofs) {
  const P = 150,
    PLAN = ['M L M _ M', 'L T _ M T', 'M L _ L M'].map(r => r.split(' ')),
    TRIM = [],
    LIT = [],
    pick = a => a[(rnd() * a.length) | 0],
    tone = ['#c98a5c', '#b9a27c', '#8fa3a8', '#c4b59a', '#a7705a', '#7f95a8'];
  /* 地面: 区画の歩道、車線、横断歩道 */
  const road = canvas(1024, 1024, g => {
    const U = 1024 / P,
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
  road.repeat.set(21, 21);
  const gnd = new T.Mesh(
    new T.PlaneGeometry(P * 21, P * 21).rotateX(-PI / 2),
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
  function bldg(x, z, w, h, d, c, real, tower) {
    const dark = '#' + new T.Color(c).multiplyScalar(0.5).getHexString(),
      lite = '#' + new T.Color(c).lerp(new T.Color('#fff'), 0.25).getHexString();
    walls4(x, z, w, h, d, c);
    if (real) {
      sol.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h });
      if (h < 150) roofs.push(V(x, h, z));
    }
    TRIM.push([w, 0.6, d, x, h - 0.28, z, lite]);
    /* 屋上の縁と、1階の腰壁。どちらも体が引っかからない薄さ */
    for (const s of [-1, 1]) {
      TRIM.push(
        [w + 0.8, 1.5, 0.8, x, h - 0.3, z + (s * d) / 2, dark],
        [0.8, 1.5, d + 0.8, x + (s * w) / 2, h - 0.3, z, dark]
      );
      TRIM.push([w + 0.7, 8, 0.7, x, 4, z + (s * d) / 2, dark], [0.7, 8, d + 0.7, x + (s * w) / 2, 4, z, dark]);
    }
    if (!tower) return;
    /* 巨大ビル: 縦の柱、階層の帯、角の明かり */
    for (const s of [-1, 1])
      for (let i = -2; i < 3; i++) {
        TRIM.push(
          [2.2, h, 1.4, x + i * (w / 4.6), h / 2, z + (s * d) / 2, dark],
          [1.4, h, 2.2, x + (s * w) / 2, h / 2, z + i * (d / 4.6), dark]
        );
      }
    for (let y = 60; y < h; y += 60) {
      TRIM.push([w + 2.2, 3, d + 2.2, x, y, z, lite]);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          LIT.push([1.8, 1.8, 1.8, x + a * (w / 2 + 0.9), y + 3, z + b * (d / 2 + 0.9), '#ff5a3c']);
    }
  }
  const seen = new Set();
  PLAN.forEach((r, j) =>
    r.forEach((k, i) => {
      const x = (i - 2) * P,
        z = (j - 2) * P;
      if (k === '_' || seen.has(x + ',' + z)) return;
      const c = pick(tone),
        w = k === 'L' ? 88 : k === 'M' ? 76 : 84,
        d = k === 'L' ? 58 : k === 'M' ? 76 : 84,
        h = k === 'L' ? 24 + ((rnd() * 3) | 0) * 5 : k === 'M' ? 196 + ((rnd() * 4) | 0) * 18 : 378;
      for (const s of [1, -1]) {
        seen.add(x * s + ',' + z * s);
        bldg(x * s, z * s, w, h, d, k === 'T' ? '#7d8ea3' : c, true, k !== 'L');
      }
    })
  );
  /* 外側の街並み(入れないので当たりなし)。端の壁の向こうに見える */
  for (let i = -7; i <= 7; i++)
    for (let j = -7; j <= 7; j++) {
      const r = Math.max(Math.abs(i), Math.abs(j));
      if (r < 3 || rnd() < 0.12) continue;
      const w = 50 + rnd() * 36;
      bldg(
        i * P,
        j * P,
        w,
        45 + rnd() * 60 + (r - 3) * 34 * rnd() + (rnd() < 0.1 ? 130 : 0),
        50 + rnd() * 36,
        pick(tone),
        false,
        false
      );
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(PO, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(NO, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(CO, 3));
  W.add(
    mesh(
      g,
      new T.MeshLambertMaterial({
        map: face,
        vertexColors: true,
        emissive: '#fff',
        emissiveMap: glowT,
        emissiveIntensity: 0.55
      })
    )
  );
  W.add(mesh(boxes(TRIM)));
  W.add(new T.Mesh(boxes(LIT), new T.MeshBasicMaterial({ vertexColors: true })));
}
