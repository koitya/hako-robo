/* ===== 市街地: 運河と折れた高速の廃墟 =====
   広い道の街を、一段低い干上がった運河が東西に横切る(深さ28。底を走ると街から見えない)。
   上には南北から来た高速が、真ん中の広場のまわりで輪になりかけて折れている。折れた先は地面まで垂れて、坂になる。
   ビルは一部が欠けた廃墟。中を通り抜けられて、重い攻撃で壊れる(wreck.js)。
   全部、中心で点対称 */
const CANAL = {
  deep: 28,
  hw: 40,
  /* 運河の真ん中の線 */
  z: x => -70 * Math.sin((clamp(x, -1000, 1000) * PI) / 1090),
  /* 街へ上がる坂。x=場所(奥の岸)、hw=幅の半分、len=長さ */
  mouth: [
    { x: 300, hw: 23, len: 92 },
    { x: -92, hw: 23, len: 92 }
  ],
  /* 高速: 路面の高さ、幅の半分、輪の半径、輪の終わりの角度 */
  hi: 62,
  rw: 18,
  R: 165,
  end: 0.96
};
const canalRail = p => p.y > CANAL.hi - 1 && p.y < CANAL.hi + 4 && Math.abs(p.x) < CANAL.rw;

function mkCanal(W, sol, roofs) {
  const { deep, hw, mouth, hi, rw, R: R0, end } = CANAL,
    cz = CANAL.z,
    P = 180;
  /* 地面: 街は高さ0で平ら。岸の急な坂は、壁の部品の中に隠れる */
  const f0 = (x, z) => {
    const d = z - cz(x),
      s = d < 0 ? -1 : 1,
      e = Math.abs(d) - hw;
    if (e <= 0) return -deep;
    let y = lerp(-deep, 0, sm(10, 22, e));
    for (const m of mouth)
      if (e < m.len) y = Math.min(y, lerp(-deep + (deep * e) / m.len, 0, sm(10, 22, Math.abs(x * s - m.x) - m.hw)));
    return y;
  };
  /* 1区画=180。幅64の道と、ひび割れた歩道 */
  const road = canvas(1024, 1024, g => {
    const U = 1024 / P,
      r = (x, y, w, h, c) => {
        g.fillStyle = c;
        g.fillRect(x * U, y * U, w * U, h * U);
      };
    r(0, 0, P, P, '#74767a');
    r(32, 32, 116, 116, '#b3ada0');
    r(34, 34, 112, 112, '#a19b8e');
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 14; j++) if ((i + j) % 2) r(34 + i * 8, 34 + j * 8, 8, 8, '#a9a396');
    for (let i = 0; i < 7; i++) {
      for (const e of [0, P - 0.6]) {
        r(e, 36 + i * 16, 0.6, 9, '#e8dcb4');
        r(36 + i * 16, e, 9, 0.6, '#e8dcb4');
      }
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${rnd() < 0.55 ? '44,44,46' : '190,188,180'},${0.05 + rnd() * 0.09})`;
      g.fillRect(rnd() * 1024, rnd() * 1024, 2 + rnd() * 6, 2 + rnd() * 6);
    }
    g.strokeStyle = 'rgba(40,40,42,.5)';
    for (let i = 0; i < 34; i++) {
      let x = rnd() * 1024,
        y = rnd() * 1024;
      g.lineWidth = 1 + rnd() * 2;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 8; k++) g.lineTo((x += (rnd() - 0.5) * 60), (y += (rnd() - 0.5) * 60));
      g.stroke();
    }
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 1024,
        y = rnd() * 1024,
        q = 10 + rnd() * 34,
        a = g.createRadialGradient(x, y, 0, x, y, q);
      a.addColorStop(0, 'rgba(92,110,62,.5)');
      a.addColorStop(1, 'rgba(92,110,62,0)');
      g.fillStyle = a;
      g.fillRect(x - q, y - q, q * 2, q * 2);
    }
  });
  const band = y => ['#8d897f', '#7c786f', '#6b6860', '#5b5a53'][clamp(Math.floor(-y / 7), 0, 3)],
    K = mapKit(
      W,
      sol,
      f0,
      (x, z, y) => {
        const n = 0.5 + 0.5 * Math.sin(x * 0.021 + 1) * Math.cos(z * 0.017);
        return new T.Color('#ffffff').lerp(
          new T.Color(y < -2 ? '#8a8674' : '#cfd6b4'),
          clamp(n * n * 0.7 + (y < -2 ? 0.4 : 0), 0, 1)
        );
      },
      road,
      P,
      { lim: 560, fl: -deep, ce: -4, wall: band, floor: '#777', roof: '#777', cov: [], hole: [] }
    ),
    { gs } = K,
    dk = '#6f6c66',
    con = '#a29c90',
    rs = '#8b4a3c';
  const flat = (F, y, c, o = 0) => {
    /* F(t)=[左の点, 右の点] の帯 */
    const V0 = [];
    for (let i = 0; i < F.length - 1; i++) {
      const [a, b] = F[i],
        [c1, d] = F[i + 1];
      for (const q of [a, b, d, a, d, c1]) V0.push(q[0], y + o, q[1]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(V0, 3));
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) {
      const p = g.attributes.position.array;
      for (let i = 0; i < p.length; i += 9)
        for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];
    }
    return [g, c];
  };
  /* 運河の底と、真ん中に残った浅い水 */
  {
    const run = w => {
      const L = [];
      for (let x = -900; x <= 900; x += 20)
        L.push([
          [x, cz(x) - w],
          [x, cz(x) + w]
        ]);
      return L;
    };
    gs.push(flat(run(hw + 4), -deep + 0.12, '#8c8572'));
    W.add(
      mesh(flat(run(9), -deep + 0.3)[0], new T.MeshLambertMaterial({ color: '#4d7f86', emissive: '#1d3a40' }), false)
    );
  }
  /* 岸の壁。坂の口で切る */
  const bank = (F, B) => cliffWall(K, sol, F, B, 0, { band, cap: '#99948a', amp: 0.3 });
  {
    const T0 = 36,
      ms = [...mouth].sort((a, b) => a.x - b.x);
    let a = -640;
    for (const [b, c] of [...ms.map(m => [m.x - m.hw, m.x + m.hw]), [640, 0]]) {
      const n = Math.max(1, Math.round((b - a) / 48)),
        F = [],
        B = [];
      for (let i = 0; i <= n; i++) {
        const x = lerp(a, b, i / n);
        F.push([x, cz(x) + hw]);
        B.push([x, cz(x) + hw + T0]);
      }
      bank(F, B);
      a = c;
    }
    for (const m of mouth)
      for (const s of [-1, 1]) {
        const x = m.x + s * m.hw,
          z = cz(x) + hw,
          F = [],
          B = [];
        for (let i = 0; i <= 3; i++) {
          F.push([x, z + (m.len * 0.94 * i) / 3]);
          B.push([x + s * T0, z + (m.len * 0.94 * i) / 3]);
        }
        bank(F, B);
      }
  }
  /* 橋。道ごとに架かる。外側の1本ずつは半分落ちている */
  for (const [x, a, b] of [
    [180, -48, 48],
    [360, -48, -6]
  ]) {
    const z = cz(x);
    K.A(x, -7, z + (a + b) / 2, 60, 7, b - a, '#6d6f74');
    for (const s of [-1, 1]) K.D(2, 2, b - a, x + s * 29, 0.6, z + (a + b) / 2, con);
    for (const s of [-1, 1]) K.A(x + s * 20, -deep - 1, z + (a + b) / 2 - 12, 8, deep - 5, 8, con);
  }
  K.D(56, 5, 34, 360, -deep + 7, cz(360) + 20, '#6d6f74', 1, 0.36, 0.06);

  /* ===== 高速 ===== */
  const lane = [];
  /* 路面の区切り: 真ん中の線の点と向き */
  const seg = (pts, piers) => {
    const F = pts.map(([x, z, tx, tz]) => [
      [x - tz * rw, z + tx * rw],
      [x + tz * rw, z - tx * rw]
    ]);
    for (const s of [-1, 1]) {
      const G = F.map(e => e.map(p => [p[0] * s, p[1] * s]));
      for (let i = 0; i < G.length - 1; i++) {
        const b = prism(
          [G[i][0], G[i + 1][0], G[i + 1][1], G[i][1]],
          hi,
          n => (n === 1 && i < G.length - 2) || (n === 3 && i > 0)
        );
        b.y0 = hi - 8;
        sol.push(b);
      }
      const q = [];
      const box = (u0, u1, y0, y1, c) => {
        /* 帯を箱にする: u は幅の中の位置(0〜1) */
        const L = G.map(([a, b]) => [
            [lerp(a[0], b[0], u0), lerp(a[1], b[1], u0)],
            [lerp(a[0], b[0], u1), lerp(a[1], b[1], u1)]
          ]),
          V0 = [],
          put = (...p) => V0.push(...p.flat());
        for (let i = 0; i < L.length - 1; i++) {
          const [a, b] = L[i],
            [d, e] = L[i + 1],
            v = (p, y) => [p[0], y, p[1]];
          put(v(a, y1), v(d, y1), v(e, y1), v(a, y1), v(e, y1), v(b, y1));
          put(v(a, y0), v(e, y0), v(d, y0), v(a, y0), v(b, y0), v(e, y0));
          put(v(a, y0), v(d, y0), v(d, y1), v(a, y0), v(d, y1), v(a, y1));
          put(v(b, y0), v(e, y1), v(e, y0), v(b, y0), v(b, y1), v(e, y1));
        }
        for (const [[a, b], w] of [
          [L[0], 1],
          [L[L.length - 1], 0]
        ]) {
          const v = (p, y) => [p[0], y, p[1]];
          if (w) put(v(a, y0), v(b, y1), v(b, y0), v(a, y0), v(a, y1), v(b, y1));
          else put(v(a, y0), v(b, y0), v(b, y1), v(a, y0), v(b, y1), v(a, y1));
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(V0, 3));
        q.push([g, c]);
      };
      box(0, 1, hi - 8, hi, '#77797d');
      box(0, 0.035, hi - 9, hi + 1.6, con);
      box(0.965, 1, hi - 9, hi + 1.6, con);
      box(0.49, 0.51, hi, hi + 0.08, '#e8dcb4');
      gs.push(...q);
      for (const u of [0.2, 0.8])
        lane.push(
          flat(
            G.map(([a, b]) => [
              [lerp(a[0], b[0], u - 0.012), lerp(a[1], b[1], u - 0.012)],
              [lerp(a[0], b[0], u + 0.012), lerp(a[1], b[1], u + 0.012)]
            ]),
            hi + 0.16
          )[0]
        );
    }
    for (const [x, z] of piers) {
      K.C(x, z, 5.5, hi - 8, con, 1, 12);
      K.A(x, hi - 14, z, 26, 6, 12, con);
    }
  };
  /* 南北のまっすぐ。途中が落ちていて、跳んで渡る */
  seg(
    [620, 540, 470, 404].map(z => [0, z, 0, -1]),
    [
      [0, 540],
      [0, 440]
    ]
  );
  {
    const L = [];
    for (const z of [344, 290, 230, R0]) L.push([0, z, 0, -1]);
    for (let i = 1; i <= 7; i++) {
      const a = (end * i) / 7;
      L.push([Math.sin(a) * R0, Math.cos(a) * R0, Math.cos(a), -Math.sin(a)]);
    }
    seg(L, [
      [0, 322],
      [0, 214],
      [Math.sin(0.42) * R0, Math.cos(0.42) * R0],
      [Math.sin(0.86) * R0, Math.cos(0.86) * R0]
    ]);
  }
  /* 坂の板。a から b へ(x, z, 高さ)、幅 w。見た目は1枚の板、当たりは細かい段 */
  const slope = (a, b, w) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = Math.hypot(dx, dz),
      H = b[2] - a[2],
      n = Math.ceil(Math.abs(H) / 1.1),
      tx = dx / L,
      tz = dz / L;
    for (const s of [-1, 1]) {
      const at = (u, v) => [s * (a[0] + tx * u - tz * v), s * (a[1] + tz * u + tx * v)];
      for (let i = 0; i < n; i++) {
        const u0 = (L * i) / n,
          u1 = (L * (i + 1)) / n,
          t = a[2] + (H * (i + 0.5)) / n,
          q = prism([at(u0, -w / 2), at(u1, -w / 2), at(u1, w / 2), at(u0, w / 2)], t, () => false);
        if (t > 9) q.y0 = t - 8;
        sol.push(q);
      }
      const g = new T.BoxGeometry(w, 7, Math.hypot(L, H) + 2),
        e = new T.Matrix4().lookAt(V(s * a[0], a[2], s * a[1]), V(s * b[0], b[2], s * b[1]), V(0, 1, 0));
      g.translate(0, -3.5, 0);
      g.applyMatrix4(e.setPosition((s * (a[0] + b[0])) / 2, (a[2] + b[2]) / 2, (s * (a[1] + b[1])) / 2));
      gs.push([g, '#77797d']);
      for (const v of [-1, 1]) {
        const r = new T.BoxGeometry(1.2, 8.6, Math.hypot(L, H) + 2);
        r.translate(v * (w / 2 - 0.5), -3, 0);
        r.applyMatrix4(e);
        gs.push([r, con]);
      }
    }
  };
  /* 折れた先が垂れて、広場まで続く坂 */
  {
    const x = Math.sin(end) * R0,
      z = Math.cos(end) * R0;
    slope([x + Math.cos(end) * 94, z - Math.sin(end) * 94, 0], [x, z, hi], rw * 2);
  }
  /* 街の道から高速へ上がる坂 */
  slope([rw + 13, 548, 0], [rw + 13, 318, hi], 26);

  /* ===== ビル ===== */
  const TRIM = [],
    { PO, NO, UV, CO, wallM, wreck, solidB, bldg } = bldgKit(W, sol, roofs, TRIM, 0.035),
    tone = ['#a39d90', '#b39a80', '#93a09c', '#bdb19c', '#9b8a7e'],
    pk = a => a[(rnd() * a.length) | 0],
    /* x, z, 幅, 奥行, 高さ, L=低くて崩せる, 穴と欠け [通り抜ける向き, ずれ, 幅, 底の高さ, 高さ] */
    PLAN = [
      [
        240,
        66,
        50,
        54,
        88,
        0,
        [
          ['z', 0, 28, 0, 36],
          ['x', 20, 24, 62, 40]
        ]
      ],
      [238, 124, 48, 44, 44, 0, []],
      [
        434,
        78,
        66,
        72,
        132,
        0,
        [
          ['x', 0, 32, 0, 36],
          ['z', -14, 32, 72, 36],
          ['z', 24, 26, 108, 40]
        ]
      ],
      [492, 124, 40, 48, 62, 0, []],
      [
        104,
        262,
        74,
        80,
        98,
        0,
        [
          ['x', 6, 32, 0, 36],
          ['z', 24, 28, 72, 40]
        ]
      ],
      [108, 430, 70, 62, 84, 0, [['z', 0, 32, 0, 36]]],
      [106, 494, 60, 36, 29, 1, []],
      [
        246,
        248,
        64,
        64,
        152,
        0,
        [
          ['z', 0, 32, 54, 36],
          ['x', -18, 28, 126, 40]
        ]
      ],
      [306, 300, 48, 54, 78, 0, [['x', 0, 32, 0, 36]]],
      [308, 236, 42, 40, 29, 1, []],
      [
        264,
        440,
        94,
        72,
        112,
        0,
        [
          ['z', -20, 32, 0, 36],
          ['z', 30, 34, 81, 40]
        ]
      ],
      [300, 494, 50, 32, 58, 0, []],
      [
        434,
        256,
        66,
        84,
        88,
        0,
        [
          ['x', -8, 32, 0, 36],
          ['x', 30, 24, 63, 40]
        ]
      ],
      [492, 300, 40, 56, 138, 0, [['z', 0, 24, 81, 36]]],
      [
        450,
        450,
        94,
        94,
        196,
        0,
        [
          ['x', 0, 42, 90, 46],
          ['z', 30, 36, 162, 40],
          ['z', 0, 32, 0, 36]
        ]
      ],
      [
        -92,
        266,
        84,
        70,
        122,
        0,
        [
          ['x', 0, 32, 0, 36],
          ['x', -14, 32, 63, 36],
          ['z', -28, 28, 99, 40]
        ]
      ],
      [-108, 440, 68, 66, 96, 0, [['z', 14, 32, 63, 36]]],
      [-58, 490, 44, 36, 58, 0, []],
      [-264, 250, 100, 58, 84, 0, [['z', 24, 32, 0, 36]]],
      [-300, 306, 50, 36, 44, 0, []],
      [
        -246,
        442,
        60,
        82,
        164,
        0,
        [
          ['x', 0, 32, 72, 36],
          ['x', 28, 26, 135, 40]
        ]
      ],
      [-306, 416, 40, 44, 78, 0, []],
      [-308, 480, 38, 50, 29, 1, []],
      [
        -436,
        252,
        76,
        68,
        112,
        0,
        [
          ['z', 0, 32, 0, 36],
          ['x', 20, 28, 81, 40]
        ]
      ],
      [-490, 308, 38, 38, 62, 0, []],
      [
        -448,
        446,
        88,
        88,
        140,
        0,
        [
          ['x', 0, 32, 45, 36],
          ['z', 28, 30, 117, 30]
        ]
      ]
    ];
  for (const [x, z, w, d, h, low, cuts] of PLAN) {
    const c = pk(tone);
    for (const s of [1, -1])
      solidB(
        x * s,
        z * s,
        w,
        h,
        d,
        c,
        !low,
        cuts.map(([a, o, ...q]) => [a, o * s, ...q])
      );
  }
  /* 広場と通りの、背の高さの隠れ場所 */
  for (const [x, z, w, d, h, c] of [
    [66, 78, 34, 9, 16, dk],
    [-66, 122, 9, 34, 16, dk],
    [196, 196, 12, 28, 14, '#4f7480'],
    [348, 178, 28, 12, 14, '#a8743a'],
    [-184, 330, 12, 28, 14, rs],
    [-358, 176, 28, 12, 14, '#66764f'],
    [368, 388, 12, 28, 14, '#4f7480'],
    [-20, 392, 28, 12, 14, rs]
  ])
    K.B(x, z, w, d, h, c);
  /* 街灯と、放置された車(見た目だけ。車は低いので踏んで越えられる) */
  for (let n = 0; n < 60; n++) {
    const x = (rnd() - 0.5) * 1040,
      z = rnd() * 520,
      on = q => Math.abs(q - Math.round(q / P) * P) < 27,
      v = on(x);
    if (!v && !on(z)) continue;
    if (gyBad(x, z) || sol.some(b => x > b.x0 - 9 && x < b.x1 + 9 && z > b.z0 - 9 && z < b.z1 + 9 && (b.y0 || 0) < 12))
      continue;
    const c = ['#8f8a80', '#7d4a3c', '#4f5f68', '#8a7548', '#55524e'][n % 5];
    K.D(v ? 4 : 9.4, 2, v ? 9.4 : 4, x, 1.5, z, c);
    K.D(v ? 3.6 : 5, 1.6, v ? 5 : 3.6, x, 3.2, z, '#35425c', 0.8);
  }
  function gyBad(x, z) {
    return [-8, 8].some(a => [-8, 8].some(b => K.gy(x + a, z + b) < -0.5));
  }
  /* 外側の街並み(入れない)。運河の先は空けておく */
  for (let i = -6; i < 6; i++)
    for (let j = -6; j < 6; j++) {
      const x = (i + 0.5) * P,
        z = (j + 0.5) * P;
      if ((Math.abs(x) < 560 && Math.abs(z) < 560) || rnd() < 0.08) continue;
      const w = 56 + rnd() * 44,
        d = 56 + rnd() * 44;
      if (Math.abs(z - cz(x)) < hw + d / 2 + 22) continue;
      bldg(
        x,
        z,
        w,
        40 + rnd() * 70 + (rnd() < 0.16 ? 90 : 0) + (Math.max(Math.abs(x), Math.abs(z)) - 600) * 0.1,
        d,
        pk(tone)
      );
    }
  const g = new T.BufferGeometry();
  for (const [n, a, s] of [
    ['position', PO, 3],
    ['normal', NO, 3],
    ['uv', UV, 2],
    ['color', CO, 3]
  ])
    g.setAttribute(n, new T.Float32BufferAttribute(a, s));
  W.add(mesh(g, wallM), mesh(boxes(TRIM)));
  for (const q of lane) W.add(mesh(q, new T.MeshBasicMaterial({ color: '#59d8e6' }), false));
  return Object.assign(K.done(), { wreck });
}
