/* 組みたての機体の部品。武器を持たせる前に集めておき、色替えで武器まで塗らないようにする */
const inkList = g => {
  const L = [];
  g.hips.traverse(o => o.geometry && o.geometry.userData.run && L.push(o));
  return L;
};
function makeBot(W, K, Y, D, M, EYE, FIRE, TEAM) {
  const root = new T.Group();
  scene.add(root);
  const hips = grp(
    root,
    [
      [3.4, 1.7, 2.4, 0, 0.2, 0, D],
      [1.6, 2.2, 2.8, 0, -0.3, 0, K, 0.8],
      [1.3, 2.4, 0.5, -1.7, -0.6, -1.4, W, 0.8],
      [1.3, 2.4, 0.5, 1.7, -0.6, -1.4, W, 0.8]
    ],
    0,
    8.7,
    0
  );
  const leg = s => {
    const th = grp(
      hips,
      [
        [1.6, 3.6, 1.8, 0, -1.8, 0, M],
        [2.1, 2.6, 2.2, 0, -1.6, -0.1, W, 1.1]
      ],
      s * 1.6,
      -0.2,
      0
    );
    const kn = grp(
      th,
      [
        [1.5, 1.5, 1.7, 0, 0, -0.2, D],
        [1.7, 1.6, 0.7, 0, 0.1, -1.2, Y, 0.7],
        [2.5, 3.6, 2.7, 0, -2.3, 0.1, W, 0.72],
        [1, 2.4, 0.6, 0, -2.1, -1.25, K, 0.7],
        [1.2, 1.8, 1, 0, -1.9, 1.5, D]
      ],
      0,
      -3.8,
      0
    );
    const ft = grp(
      kn,
      [
        [2.3, 1, 4.2, 0, -0.2, -0.5, D, 0.8],
        [2.1, 0.7, 1.6, 0, 0.1, -1.6, Y, 0.7]
      ],
      0,
      -4.1,
      0
    );
    return { th, kn, ft };
  };
  const L = leg(-1),
    Rr = leg(1);
  const torso = grp(
    hips,
    [
      [2.6, 2, 2, 0, 1.5, 0, D],
      [5, 3.3, 3.4, 0, 3.9, -0.1, W, 1.08],
      [4, 1.6, 1.2, 0, 3.7, -1.9, K, 0.8],
      [1.4, 0.8, 0.5, 0, 4.1, -2.5, Y],
      [1.2, 0.7, 0.6, -1.9, 5, -1.7, D],
      [1.2, 0.7, 0.6, 1.9, 5, -1.7, D],
      [3.4, 3.4, 1.6, 0, 4.2, 2.3, D],
      [1.7, 4.6, 1.9, -1.9, 4, 3.4, K, 0.75, 0.18],
      [1.7, 4.6, 1.9, 1.9, 4, 3.4, K, 0.75, 0.18],
      [0.9, 3.4, 0.4, -3, 5.6, 3.6, W, 0.5, 0.5, 0.45],
      [0.9, 3.4, 0.4, 3, 5.6, 3.6, W, 0.5, 0.5, -0.45]
    ],
    0,
    0.6,
    0
  );
  const head = grp(
    torso,
    [
      [1.7, 1.5, 1.9, 0, 0.8, 0, W, 0.78],
      [1.9, 0.5, 1.6, 0, 0.35, -0.35, D],
      [0.35, 1.9, 0.6, 0.95, 1.6, 0.3, Y, 0.5],
      [0.6, 0.7, 2.2, 0, 1.7, 0.1, K, 0.8]
    ],
    0,
    5.7,
    -0.2
  );
  const eye = add(
    head,
    new T.Mesh(new T.BoxGeometry(1.35, 0.32, 0.2), new T.MeshBasicMaterial({ color: EYE })),
    0,
    0.85,
    -0.95
  );
  eye.userData.c = EYE;
  const arm = s => {
    const u = grp(
      torso,
      [
        [2.7, 2.4, 2.9, s * 0.5, 0.3, 0, K, 0.82],
        [2.8, 0.5, 3, s * 0.5, -0.7, 0, W],
        [1.2, 2.6, 1.3, s * 0.2, -1.7, 0, M]
      ],
      s * 3.5,
      4.9,
      0
    );
    const f = grp(
      u,
      [
        [1.2, 1.1, 1.3, 0, 0, 0, D],
        [1.7, 3, 1.9, 0, -1.7, 0, W, 0.8],
        [1.2, 1.1, 1.2, 0, -3.5, 0, D]
      ],
      s * 0.2,
      -3,
      0
    );
    return { u, f };
  };
  const aL = arm(-1),
    aR = arm(1);
  const guns = {},
    mz = glow(FIRE, 9);
  mz.visible = false;
  const G = (k, l, y, f = aR.f) => {
    const g = grp(f, l, 0, -3.6, -0.6),
      m = add(g, new T.Object3D(), 0, y, -0.2),
      q = guns[k] || (guns[k] = { o: [], m: [] });
    q.o.push(g);
    q.m.push(m);
  };
  G(
    'shotgun',
    [
      [1.7, 4, 1.7, 0, -1, 0, D],
      [0.8, 3.6, 0.9, -0.5, -4.2, -0.2, M],
      [0.8, 3.6, 0.9, 0.5, -4.2, -0.2, M],
      [2, 1.5, 1.9, 0, -3, 0.1, Y],
      [1, 1.8, 1.4, 0, 1.6, 0.1, K]
    ],
    -6.2
  );
  G(
    'bounce',
    [
      [1.1, 4.2, 1.7, 0, -1, 0, D],
      [2, 1.6, 2, 0, -1.6, 1.4, K],
      [0.6, 3.4, 0.6, 0, -4.6, -0.2, M],
      [1.1, 1, 1.1, 0, -6, -0.2, Y],
      [0.8, 2, 1.1, 0, 1.8, 0.2, M]
    ],
    -6.8
  );
  G(
    'revolver',
    [
      [0.8, 2.4, 1.1, 0, 0.2, 0.1, D],
      [1.7, 1.8, 1.7, 0, -1.6, 0, M],
      [0.7, 4.4, 0.8, 0, -4.4, -0.3, D],
      [0.9, 0.6, 1, 0, -6.5, -0.3, Y],
      [0.8, 1, 2.2, 0, 0.9, 1.3, K]
    ],
    -7
  );
  G('rifle', [[0.1, 0.1, 0.1, 0, 0, 0, D]], -9.2);
  for (const [k, y] of [
    ['mg', -8.4],
    ['smg', -4.7],
    ['burst', -6.9],
    ['dmr', -10.8],
    ['lmg', -9.6],
    ['auto', -6.4],
    ['beam', -7.6],
    ['gat', -7.2],
    ['coil', -8.6],
    ['needle', -6.2],
    ['arc', -7],
    ['kugi', -5.2],
    ['mori', -9.4],
    ['mute', -6.4],
    ['yumi', -7.6],
    ['futa', -4.4]
  ])
    G(k, [[0.1, 0.1, 0.1, 0, 0, 0, D]], y);
  G('drone', [[0.1, 0.1, 0.1, 0, 0, 0, D]], -3);
  guns.swarm = { o: [], m: [0, 1].map(() => add(torso, new T.Object3D(), 0, 9, 0)) };
  for (const f of [aR.f, aL.f])
    G(
      'uzi',
      [
        [0.9, 3, 1.2, 0, -0.9, 0, D],
        [0.45, 1.4, 0.45, 0, -3, -0.1, M],
        [0.6, 0.9, 2.6, 0, -0.6, 1.6, Y]
      ],
      -3.8,
      f
    );
  G(
    'pistol',
    [
      [0.8, 3.6, 1.1, 0, -1.4, -0.2, W],
      [0.5, 0.8, 0.6, 0, -3.5, -0.2, D],
      [0.7, 1.1, 2, 0, -0.1, 1, D]
    ],
    -4
  );
  G(
    'charge',
    [
      [1.8, 7, 2, 0, -1.6, 0, D],
      [2.6, 1.6, 2.8, 0, -3, 0, K],
      [0.6, 4.4, 2.2, -0.9, -7, 0, W],
      [0.6, 4.4, 2.2, 0.9, -7, 0, W],
      [1.4, 2.2, 2.6, 0, 2.4, 0.2, Y]
    ],
    -9.4
  );
  G(
    'pile',
    [
      [2.6, 5, 3, 0, 0.8, 0.4, K],
      [1.8, 2, 2.2, 0, -2.4, 0.4, D],
      [0.9, 5.4, 0.9, 0, -4.6, 0.4, M, 1],
      [1.3, 1.6, 1.3, 0, -7.6, 0.4, Y, 1.6]
    ],
    -8
  );
  G(
    'hammer',
    [
      [0.9, 3, 0.9, 0, -0.6, 0, D],
      [1.3, 0.8, 1.3, 0, -2.2, 0, Y]
    ],
    -2.6
  );
  G(
    'mini',
    [
      [3, 3.4, 3.2, 0, -0.2, -0.2, K],
      [2.4, 1.2, 2.6, 0, -2.4, -0.2, D],
      [1.2, 3, 1.2, 0, 1.8, 1.6, M],
      [3.2, 0.7, 0.9, 0, 0.4, 1.7, Y]
    ],
    -9
  );
  const barrel = new T.Group(),
    bl = [
      [2.5, 0.6, 2.5, 0, -2.6, 0, Y],
      [2.5, 0.6, 2.5, 0, -5.6, 0, D]
    ];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    bl.push([0.55, 6.4, 0.55, Math.sin(a) * 0.9, -3.2, Math.cos(a) * 0.9, M]);
  }
  barrel.add(mesh(boxes(bl)));
  barrel.position.set(0, -2.6, -0.2);
  guns.mini.o[0].add(barrel);
  G(
    'sniper',
    [
      [0.9, 5.5, 1.4, 0, -1.4, 0, D],
      [0.4, 9.5, 0.4, 0, -8.4, -0.2, M],
      [0.8, 1.2, 0.8, 0, -13, -0.2, Y],
      [0.7, 2.8, 0.7, 0, -1.6, -1.2, K],
      [0.9, 2.4, 1.5, 0, 2, 0.2, W]
    ],
    -13.8
  );
  G(
    'bazooka',
    [
      [2.3, 9, 2.3, 0, -1.6, -0.6, K],
      [2.9, 1.4, 2.9, 0, -6.4, -0.6, Y],
      [2.7, 1.2, 2.7, 0, 2.8, -0.6, D],
      [0.7, 1.4, 1.4, 0, -1, 1.1, D]
    ],
    -7.4
  );
  grp(
    aL.u,
    [
      [0.6, 5.4, 3.6, -1.7, -2.4, 0, W, 0.7],
      [0.7, 3.4, 1.2, -1.8, -2.2, 0, Y, 0.6]
    ],
    0,
    0,
    0
  );
  const blade = grp(aL.f, null, 0, -3.9, 0);
  blade.add(
    mesh(new T.CylinderGeometry(0.75, 0.75, 15, 8).translate(0, -7.5, 0), addM('#ff7a5c', 0.55), false),
    mesh(
      new T.CylinderGeometry(0.32, 0.32, 15, 8).translate(0, -7.5, 0),
      new T.MeshBasicMaterial({ color: '#fff3e6' }),
      false
    )
  );
  blade.visible = false;
  const dag = [aL.f, aR.f].map(f => {
    const g = grp(
      f,
      [
        [0.9, 1.6, 0.9, 0, 0.4, 0, D],
        [2, 0.5, 1, 0, -0.6, 0, Y]
      ],
      0,
      -4,
      0
    );
    g.add(
      mesh(new T.ConeGeometry(0.95, 7, 4).rotateX(PI).translate(0, -4.4, 0), addM('#ffb35c', 0.6), false),
      mesh(
        new T.ConeGeometry(0.5, 6.4, 4).rotateX(PI).translate(0, -4.2, 0),
        new T.MeshBasicMaterial({ color: '#fff3e6' }),
        false
      )
    );
    g.visible = false;
    return g;
  });
  /* 鎖付き鉄球。位置は世界座標なので機体と別に置く */
  const ham = new T.Group(),
    iron = [[5, 5, 5, 0, 0, 0, D]];
  for (const [x, y, z] of [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1]
  ])
    iron.push([x ? 3.4 : 1.5, y ? 3.4 : 1.5, z ? 3.4 : 1.5, x * 3, y * 3, z * 3, Y]);
  const iro = mesh(boxes(iron)),
    links = Array.from({ length: 16 }, (_, i) => {
      const l = mesh(
        new T.BoxGeometry(0.6, 0.6, 1.5),
        new T.MeshLambertMaterial({ color: i % 2 ? '#8b8fa3' : '#5b6074' })
      );
      ham.add(l);
      return l;
    });
  ham.add(iro);
  ham.visible = false;
  scene.add(ham);
  const ball = add(
    aL.f,
    mesh(new T.SphereGeometry(1.2, 10, 8), new T.MeshBasicMaterial({ color: '#ff7a3c' }), false),
    0,
    -4.6,
    0
  );
  ball.visible = false;
  const jets = [-1.9, 1.9].map(x => {
    const g = grp(torso, null, x, 1.7, 3.9),
      a = mesh(
        new T.ConeGeometry(0.85, 7, 10, 1, true).rotateX(PI).translate(0, -3.5, 0),
        addM('#ffb44d', 0.75),
        false
      ),
      b = mesh(new T.ConeGeometry(0.45, 4.4, 8).rotateX(PI).translate(0, -2.2, 0), addM('#fff', 0.9), false),
      s = glow('#ffb050', 5);
    g.add(a, b, s);
    return g;
  });
  const arcG = new T.RingGeometry(9, 19, 28, 1, 0, 2.7),
    arc = mesh(arcG, addM('#ff9b72', 0), false);
  scene.add(arc);

  /* 機体ごとの追加パーツ */
  const kit = {
    std: [],
    fast: [
      grp(
        torso,
        [
          [0.4, 7, 2.6, -3.4, 6.4, 3.8, K, 0.3, 0.5, 0.75],
          [0.4, 7, 2.6, 3.4, 6.4, 3.8, K, 0.3, 0.5, -0.75],
          [0.4, 4.6, 1.8, -3.2, 2.6, 4, Y, 0.3, 0.7, 1.3],
          [0.4, 4.6, 1.8, 3.2, 2.6, 4, Y, 0.3, 0.7, -1.3]
        ],
        0,
        0,
        0
      ),
      grp(head, [[0.3, 3.4, 1.2, 0, 2.6, 0.8, W, 0.2, 0.5]], 0, 0, 0)
    ],
    heavy: [
      grp(
        torso,
        [
          [7.6, 3.6, 1.6, 0, 3.8, -2.2, K, 0.9],
          [3, 2.2, 3.8, -4.9, 6.9, 0, W, 0.8],
          [3, 2.2, 3.8, 4.9, 6.9, 0, W, 0.8],
          [6, 2, 2, 0, 1.2, -1.4, D]
        ],
        0,
        0,
        0
      ),
      grp(
        torso,
        [
          [4.6, 4.4, 3, 0, 4.4, 5, M],
          [5.2, 1, 3.4, 0, 6.4, 5, Y],
          [1.2, 1.2, 3.4, 3.6, 3.2, 3.4, D]
        ],
        0,
        0,
        0
      ),
      ...[L, Rr].map(g =>
        grp(
          g.kn,
          [
            [3.2, 3, 3.2, 0, -2.4, 0, K, 0.85],
            [2.2, 1.2, 1, 0, -0.1, -1.5, W]
          ],
          0,
          0,
          0
        )
      )
    ],
    guard: [
      grp(
        aL.f,
        [
          [0.8, 10, 6.4, -1.6, -2, 0, W, 0.8],
          [0.9, 7.6, 1.4, -1.8, -2, 0, K],
          [1, 1.4, 5, -1.8, -2, 0, K],
          [0.9, 1.6, 1.6, -2.1, -2, 0, Y]
        ],
        0,
        0,
        0
      ),
      grp(torso, [[2, 1.6, 3.4, 3.9, 6.6, 0, K, 0.8]], 0, 0, 0)
    ]
  };
  const wall = mesh(new T.CylinderGeometry(9, 9, 17, 18, 1, true, PI - 1.05, 2.1), addM(FIRE, 0.32), false);
  wall.position.y = 9.5;
  wall.visible = false;
  root.add(wall);
  let setMech = k => {
    const n = k === 'std';
    if (api.oldBody) {
      for (const o of api.oldBody) o.visible = !n;
      for (const o of api.P1) o.visible = n;
      eye.visible = !n;
      api.eye = n ? api.eye2 : eye;
    }
    for (const q in kit) for (const o of kit[q]) o.visible = q === k;
    const f = k === 'heavy' ? 1.1 : k === 'fast' ? 0.94 : 1;
    root.scale.set(k === 'fast' ? 0.86 : f, f, k === 'fast' ? 0.9 : f);
  };
  const api = {};
  const fade = [];
  for (const g of [...kit.heavy, aL.u, aR.u])
    g.traverse(o => {
      if (o.material === MAT) fade.push(o);
    });
  /* ===== 標準機「07式」: 整備しやすさ優先の量産機。胴の前面が丸ごと開く乗降ハッチ、横にずれる大型レンズ、足裏ローラー ===== */
  const oldBody = [];
  root.traverse(o => {
    if (
      o.isMesh &&
      o.material === MAT &&
      !Object.values(guns).some(q =>
        q.o.some(g => {
          let f = o;
          while (f) {
            if (f === g) return true;
            f = f.parent;
          }
          return false;
        })
      ) &&
      !Object.values(kit)
        .flat()
        .some(g => {
          let f = o;
          while (f) {
            if (f === g) return true;
            f = f.parent;
          }
          return false;
        }) &&
      !dag.some(g => o.parent === g)
    )
      oldBody.push(o);
  });
  const mute = (c, k) => '#' + new T.Color(c).lerp(new T.Color('#6d6f70'), k).getHexString();
  K = mute(K, 0.26);
  W = mute(W, 0.13);
  const P1 = [],
    pt1 = (p, l) => {
      const o = mesh(real(l), REAL);
      p.add(o);
      P1.push(o);
      return o;
    },
    dk = '#2c313d',
    st = '#9aa0ac',
    ch = '#c9ced6',
    rb = '#1b1c22',
    hz = '#f0b62e',
    gl = '#0f1a26',
    st1 = (...a) => {
      const o = stick(...a);
      P1.push(o);
      return o;
    };
  const gls = new T.MeshStandardMaterial({
    color: gl,
    roughness: 0.12,
    metalness: 0.5,
    emissive: '#164a55',
    emissiveIntensity: 0.8
  });
  /* 跳弾ガン: 作業用リベット銃を改造したような、ドラム弾倉の銃 */
  for (const o of guns.bounce.o[0].children) if (o.isMesh) o.visible = false;
  guns.bounce.o[0].add(
    mesh(
      real([
        ['b', 1.05, 4.0, 1.5, 0, -1.1, 0, dk, 0.16],
        ['c', 1.15, 1.15, 0.9, 0, -1.5, 1.45, K, 'x', 16],
        ['c', 0.5, 0.5, 1.06, 0, -1.5, 1.45, hz, 'x', 8],
        ['c', 0.36, 0.36, 3.4, 0, -4.4, -0.25, st, 'y', 12],
        ...[0, 1, 2, 3, 4].map(i => ['c', 0.52, 0.52, 0.16, 0, -3.3 - i * 0.42, -0.25, rb, 'y', 12]),
        ['c', 0.5, 0.42, 0.8, 0, -6.1, -0.25, dk, 'y', 12],
        ['c', 0.18, 0.18, 2.6, 0, -3.9, 0.5, ch, 'y', 8],
        ['b', 0.5, 1.4, 0.5, 0, -0.9, -1.0, rb, 0.08],
        ['c', 0.2, 0.2, 0.9, 0, -1.2, -1.15, gl, 'y', 8],
        ['b', 0.7, 1.7, 1.1, 0, 1.4, 0.2, W, 0.14],
        [
          't',
          [
            [0.5, 0.4, 0.9],
            [0.9, -0.6, 1.6],
            [0.6, -1.2, 1.9]
          ],
          0.1,
          '#7a2f2a'
        ]
      ]),
      REAL
    )
  );
  /* ===== ほかの3機: 高速「13」、重装「22」、ガード「04」。骨組みは共通で、外装と目が違う ===== */
  const SETS = { guard: [] },
    EYES = {},
    put3 = (s, p, o) => {
      p.add(o);
      SETS[s].push(o);
      return o;
    },
    pt = (s, p, l) => put3(s, p, mesh(real(l), REAL)),
    sk = (s, ...a) => {
      const o = stick(...a);
      SETS[s].push(o);
      return o;
    },
    lit = (s, p, g, c, x, y, z) => {
      const o = new T.Mesh(g, new T.MeshBasicMaterial({ color: c }));
      o.position.set(x, y, z);
      o.userData.c = c;
      return put3(s, p, o);
    },
    num3 = (t, c) =>
      decal('n' + t + c, 256, 160, g => {
        g.fillStyle = c;
        g.font = '900 150px "Dela Gothic One",Impact,sans-serif';
        g.textAlign = 'center';
        g.fillText(t, 128, 132);
        chip(g, 256, 160, 50);
      }),
    S2 = [-1, 1],
    hand = (c, z = 0) => [
      ['b', 1.05, 0.75, 1.05, 0, -3.7, z, st, 0.14],
      ['b', 0.28, 0.9, 0.3, -0.33, -4.4, -0.42, c, 0.07],
      ['b', 0.28, 0.9, 0.3, 0.33, -4.4, -0.42, c, 0.07],
      ['b', 0.32, 0.75, 0.32, 0, -4.25, 0.45, c, 0.07]
    ];
  /* ---- ガード機: 機動隊と装甲車。左肩だけ巨大な装甲、覗き窓つきの大盾、青い回転灯 ---- */
  {
    const s = 'guard',
      NV = '#' + new T.Color(K).lerp(new T.Color('#1d2c48'), 0.62).getHexString(),
      lt = '#c9cfd8',
      bu = '#3f86ff';
    pt(s, hips, [
      ['b', 2.8, 1.6, 2.4, 0, 0.2, 0, dk, 0.2],
      ['c', 1.0, 1.0, 4.8, 0, -0.2, 0, st, 'x', 16],
      ['b', 1.7, 2.1, 0.45, 0, -0.6, -1.5, NV, 0.14, 1.15, 0.16],
      ['b', 1.1, 0.3, 0.2, 0, -0.5, -1.82, W, 0.05],
      ['b', 1.4, 2.6, 0.45, -1.85, -0.8, -1.25, NV, 0.14, 1.1, 0.2, 0.1],
      ['b', 1.4, 2.6, 0.45, 1.85, -0.8, -1.25, NV, 0.14, 1.1, 0.2, -0.1],
      ['b', 0.45, 2.7, 2.3, -2.75, -0.8, 0, NV, 0.14, 1.1, 0, 0, -0.1],
      ['b', 0.45, 2.7, 2.3, 2.75, -0.8, 0, NV, 0.14, 1.1, 0, 0, 0.1],
      ['b', 3.0, 2.2, 0.45, 0, -0.5, 1.5, NV, 0.14, 1.1, -0.16],
      ['b', 1.0, 0.9, 0.8, -1.2, 0.3, 1.9, dk, 0.1],
      ['b', 1.0, 0.9, 0.8, 1.2, 0.3, 1.9, dk, 0.1]
    ]);
    sk(s, hips, num3('04', '#e9edf2'), 1.1, 0.7, 0, -0.65, 1.86, 0, -0.16);
    for (const [g, q] of [
      [L, -1],
      [Rr, 1]
    ]) {
      pt(s, g.th, [
        ['b', 1.15, 3.6, 1.3, 0, -1.8, 0, dk, 0.14],
        ['b', 1.9, 2.7, 2.3, q * 0.25, -1.4, 0, NV, 0.3, 0.94],
        ['b', 0.3, 1.7, 1.5, q * 1.3, -1.4, 0, W, 0.08],
        ['c', 0.28, 0.28, 1.5, 0, -1.7, -1.35, gl, 'y', 10],
        ['c', 0.17, 0.17, 1.6, 0, -3, -1.2, ch, 'y', 8]
      ]);
      pt(s, g.kn, [
        ['c', 0.95, 0.95, 1.8, 0, 0, 0, st, 'x', 16],
        ['c', 0.34, 0.34, 2.4, 0, 0, 0, hz, 'x', 6],
        ['b', 1.8, 1.6, 0.7, 0, 0.15, -1.15, lt, 0.3, 0.8, -0.1],
        ['b', 2.1, 3.0, 2.2, 0, -2.25, 0.12, NV, 0.28, 0.78],
        ['b', 1.75, 3.2, 0.4, 0, -2.1, -1.25, lt, 0.16, 1.12, 0.03],
        ['b', 1.8, 0.4, 0.14, 0, -1.5, -1.5, NV, 0.04],
        ['b', 1.6, 0.16, 0.14, 0, -3.1, -1.46, hz, 0.03],
        ['b', 0.5, 2.0, 1.2, q * 1.05, -2.2, 0, dk, 0.1],
        /* ふくらはぎの車輪 */ ['c', 1.05, 1.05, 0.8, q * 1.2, -2.4, 1.55, rb, 'x', 18],
        ['c', 0.6, 0.6, 0.9, q * 1.22, -2.4, 1.55, st, 'x', 10],
        ['c', 0.22, 0.22, 1.0, q * 1.24, -2.4, 1.55, hz, 'x', 6],
        ['b', 1.0, 0.3, 2.0, q * 1.2, -1.1, 1.4, NV, 0.1, 0.8, 0.2]
      ]);
      sk(s, g.kn, DTXT('機動 04', '#2b3340'), 1.3, 0.26, 0, -2.35, -1.48, PI, 0.03);
      pt(s, g.ft, [
        ['c', 0.62, 0.62, 1.5, 0, 0.45, 0.15, st, 'x', 14],
        ['b', 2.1, 0.8, 3.0, 0, -0.1, -0.4, dk, 0.2],
        ['b', 2.35, 0.85, 1.7, 0, -0.18, -1.75, NV, 0.26, 0.84],
        ['b', 2.4, 0.3, 0.5, 0, -0.42, -2.5, lt, 0.1],
        ['b', 2.1, 0.75, 1.1, 0, -0.15, 1.25, NV, 0.2, 0.86],
        ...S2.flatMap(e => [
          ['c', 0.5, 0.5, 0.42, e * 1.15, -0.18, -1.1, rb, 'x', 14],
          ['c', 0.5, 0.5, 0.42, e * 1.15, -0.18, 0.85, rb, 'x', 14]
        ])
      ]);
    }
    pt(s, torso, [
      ...[0, 1, 2, 3].map(i => [
        'c',
        1.35 - i * 0.03,
        1.35 - i * 0.03,
        0.26,
        0,
        0.35 + i * 0.42,
        0,
        i % 2 ? dk : rb,
        'y',
        14
      ]),
      ['c', 1.0, 1.0, 1.9, 0, 1, 0, rb, 'y', 12],
      ['b', 4.9, 1.1, 3.2, 0, 2.4, 0, dk, 0.25, 1.1],
      ['b', 5.5, 3.0, 3.5, 0, 4.1, 0.1, NV, 0.34, 0.94],
      ['b', 5.6, 0.42, 3.6, 0, 3.3, 0.1, W, 0.08],
      /* 装甲車の顔: 傾いた前面、金網の窓、バンパー */ ['b', 4.3, 2.4, 0.9, 0, 4.4, -1.95, NV, 0.26, 0.84, 0.18],
      ['b', 3.1, 1.0, 0.3, 0, 4.95, -2.3, rb, 0.1, 0.95, 0.18],
      ...[0, 1, 2, 3, 4, 5, 6].map(i => ['c', 0.05, 0.05, 1.1, -1.35 + i * 0.45, 4.95, -2.5, st, 'y', 6, [0.18, 0, 0]]),
      ['c', 0.05, 0.05, 3.0, 0, 4.75, -2.52, st, 'x', 6],
      ['c', 0.05, 0.05, 3.0, 0, 5.15, -2.46, st, 'x', 6],
      ['b', 5.1, 0.75, 0.8, 0, 2.75, -2.15, dk, 0.2],
      ['b', 0.4, 1.1, 0.3, -1.7, 2.8, -2.6, hz, 0.08],
      ['b', 0.4, 1.1, 0.3, 1.7, 2.8, -2.6, hz, 0.08],
      ['c', 0.1, 0.1, 3.6, 0, 3.55, -2.75, st, 'x', 8],
      ...S2.map(e => ['c', 0.4, 0.4, 0.4, e * 2.15, 3.6, -1.95, dk, 'z', 12]),
      /* 首を守る襟 */ ['b', 3.9, 1.3, 0.45, 0, 5.9, 1.5, NV, 0.16, 0.9, -0.12],
      ['b', 0.45, 1.2, 2.4, -1.95, 5.8, 0.4, NV, 0.14, 0.85],
      ['b', 0.45, 1.2, 2.4, 1.95, 5.8, 0.4, NV, 0.14, 0.85],
      /* 背面: はしご、予備タイヤ、排気 */ ['b', 4.2, 3.2, 1.2, 0, 4.1, 2.3, dk, 0.22],
      ['c', 1.3, 1.3, 0.7, 0.7, 4.2, 3.2, rb, 'z', 20],
      ['c', 0.7, 0.7, 0.8, 0.7, 4.2, 3.22, st, 'z', 10],
      ['c', 0.2, 0.2, 0.95, 0.7, 4.2, 3.25, hz, 'z', 6],
      ...S2.map(e => ['c', 0.08, 0.08, 3.0, -1.35 + e * 0.4, 4.1, 3.1, st, 'y', 6]),
      ...[0, 1, 2, 3].map(i => ['c', 0.07, 0.07, 0.8, -1.35, 3.0 + i * 0.7, 3.1, st, 'x', 6]),
      ['c', 0.55, 0.7, 0.8, -1.8, 1.9, 2.8, rb, 'y', 12],
      ['c', 0.55, 0.7, 0.8, 1.8, 1.9, 2.8, rb, 'y', 12],
      [
        't',
        [
          [1.4, 1.9, -0.9],
          [2.4, 2.2, -0.4],
          [2.5, 2.6, 1],
          [1.7, 3, 2]
        ],
        0.16,
        rb
      ],
      ['c', 0.05, 0.04, 3.2, 2.2, 7.2, 2.2, st, 'y', 6, [0.1, 0, -0.08]]
    ]);
    sk(s, torso, DTXT('機動警備 04', '#2b3340'), 2.6, 0.42, 0, 3.32, -2.57 - 0.0, PI).visible = false;
    sk(s, torso, num3('04', '#e9edf2'), 1.0, 0.62, 0, 2.78, -2.57, PI);
    for (const e of S2) {
      sk(s, torso, DTXT('機動警備隊', '#2b3340'), 2.4, 0.4, e * 2.82, 3.3, 0.1, (e * PI) / 2);
      lit(s, torso, new T.CircleGeometry(0.3, 14), '#ffe9b8', e * 2.15, 3.6, -2.17).rotation.y = PI;
    }
    pt(s, head, [
      ['c', 1.0, 1.1, 0.4, 0, 0.1, 0.1, dk, 'y', 16],
      ['c', 1.2, 1.3, 1.1, 0, 0.75, 0.15, NV, 'y', 16],
      ['c', 0.55, 1.2, 0.55, 0, 1.57, 0.15, NV, 'y', 16],
      ['c', 1.42, 1.46, 0.18, 0, 0.95, 0.1, W, 'y', 16],
      ['b', 2.0, 0.9, 0.9, 0, 0.6, -0.75, rb, 0.16],
      ['b', 0.36, 0.9, 1.3, -1.2, 0.6, -0.2, dk, 0.1],
      ['b', 0.36, 0.9, 1.3, 1.2, 0.6, -0.2, dk, 0.1],
      ['b', 1.2, 0.3, 0.6, 0, 0.12, -1.0, lt, 0.1],
      ['b', 2.3, 0.24, 0.7, 0, 1.92, 0.15, dk, 0.07]
    ]);
    {
      const g = new T.CylinderGeometry(1.42, 1.42, 0.95, 14, 1, true, PI - 0.95, 1.9),
        v = new T.Mesh(
          g,
          new T.MeshStandardMaterial({
            color: '#9fc4d8',
            roughness: 0.1,
            metalness: 0.3,
            transparent: true,
            opacity: 0.3,
            side: T.DoubleSide,
            depthWrite: false
          })
        );
      v.position.set(0, 0.55, 0.02);
      put3(s, head, v);
    }
    EYES.guard = lit(s, head, new T.BoxGeometry(1.5, 0.17, 0.2), EYE, 0, 0.78, -1.15);
    {
      const o = new T.Mesh(new T.BoxGeometry(1.0, 0.1, 0.2), EYES.guard.material);
      o.position.set(0, 0.45, -1.15);
      put3(s, head, o);
    }
    api.blue = S2.map(e => lit(s, head, new T.CylinderGeometry(0.32, 0.34, 0.42, 12), bu, e * 0.7, 2.24, 0.15));
    for (const [g, q] of [
      [aL, -1],
      [aR, 1]
    ]) {
      const big = q < 0;
      pt(s, g.u, [
        ['c', 0.85, 0.85, 1.7, q * -0.1, 0, 0, st, 'x', 14],
        ['b', 1.15, 2.4, 1.2, q * 0.25, -1.7, 0, dk, 0.14],
        ['b', 0.5, 1.7, 1.6, q * 0.85, -1.65, 0, NV, 0.16],
        ['c', 0.16, 0.16, 2.2, q * 0.25, -1.9, -0.8, ch, 'y', 8],
        ...(big
          ? [
              /* 巨大な左肩 */ ['b', 3.3, 3.9, 4.7, -1.35, 0.75, 0, NV, 0.55, 0.82],
              ['b', 0.45, 3.0, 3.7, -3.0, 0.55, 0, lt, 0.18, 0.86, 0, 0, -0.05],
              ['b', 0.3, 0.5, 3.9, -3.2, -0.55, 0, W, 0.1],
              ['b', 2.6, 0.5, 3.9, -1.2, 2.75, 0, lt, 0.18, 0.86],
              ['b', 2.9, 0.4, 4.4, -1.35, -1.25, 0, hz, 0.1],
              ...S2.flatMap(e => [
                ['c', 0.24, 0.24, 0.3, -3.2, 1.5, e * 1.3, st, 'x', 8],
                ['c', 0.24, 0.24, 0.3, -3.2, 0.1, e * 1.3, st, 'x', 8]
              ]),
              ['c', 0.5, 0.5, 0.4, -1.4, 0.9, -2.35, dk, 'z', 14]
            ]
          : [
              ['c', 1.4, 1.4, 1.5, 0.65, 0.2, 0, NV, 'x', 18],
              ['c', 1.46, 1.46, 0.34, 0.98, 0.2, 0, W, 'x', 18],
              ['b', 1.6, 0.4, 2.3, 0.7, 1.45, 0, NV, 0.14, 0.8]
            ])
      ]);
      pt(s, g.f, [
        ['c', 0.75, 0.75, 1.5, 0, 0, 0, st, 'x', 14],
        ['c', 0.36, 0.36, 1.7, 0, 0, 0, hz, 'x', 6],
        ['b', 1.75, 2.7, 1.95, 0, -1.75, 0, NV, 0.28, 0.86],
        ['b', 1.8, 0.4, 2.0, 0, -2.4, 0, W, 0.08, 0.98],
        ['b', 1.1, 1.5, 0.3, 0, -1.5, -1.0, dk, 0.08],
        ['c', 0.66, 0.66, 0.35, 0, -3.25, 0, dk, 'y', 12],
        ...hand(dk)
      ]);
    }
    sk(s, aL.u, num3('04', '#2b3340'), 2.6, 1.62, -3.27, 0.85, 0, -PI / 2, 0, 0);
    lit(s, aL.u, new T.CylinderGeometry(0.34, 0.34, 0.1, 14).rotateX(PI / 2), '#ffe9b8', -1.4, 0.9, -2.56);
    /* 大盾。構えると正面に回り、上下の縁が伸びて光る */
    const sg = (api.shield = new T.Group());
    put3(s, root, sg);
    sg.add(
      mesh(
        real([
          ['b', 3.4, 9.4, 0.5, 0, 0, 0, NV, 0.14],
          ...S2.flatMap(e => [
            ['b', 1.9, 8.9, 0.45, e * 2.5, 0, 0.36, NV, 0.14, 1, 0, e * -0.38],
            ['b', 0.3, 8.6, 0.5, e * 3.3, 0, 0.72, lt, 0.08, 1, 0, e * -0.38],
            ['b', 0.24, 9.0, 0.62, e * 1.66, 0, 0.02, dk, 0.05],
            ...[-3.4, -0.6, 3.4].map(y => ['c', 0.16, 0.16, 0.3, e * 2.4, y, 0.02, st, 'z', 8])
          ]),
          ['b', 3.1, 1.7, 0.36, 0, 2.6, -0.2, dk, 0.12],
          ['b', 3.44, 1.0, 0.1, 0, -0.6, -0.27, W, 0.02],
          ['b', 0.7, 2.2, 0.5, 0, 0, 0.55, dk, 0.1],
          ['c', 0.2, 0.2, 2.2, 0, 0, 1.0, st, 'x', 8],
          ['b', 3.44, 0.26, 0.1, 0, -3.9, -0.27, hz, 0.02]
        ]),
        REAL
      )
    );
    {
      const o = new T.Mesh(new T.BoxGeometry(2.6, 1.15, 0.12), gls);
      o.position.set(0, 2.6, -0.4);
      sg.add(o);
    }
    stick(sg, DTXT('機動警備', '#2b3340'), 2.8, 0.62, 0, -0.6, -0.335, PI);
    stick(sg, num3('04', '#e9edf2'), 2.0, 1.25, 0, -2.4, -0.27, PI);
    api.ext = S2.map(e => {
      const g = new T.Group();
      g.add(
        mesh(
          real([
            ['b', 3.1, 2.0, 0.34, 0, 0, 0.1, lt, 0.12],
            ...S2.map(k => ['b', 1.6, 1.8, 0.32, k * 2.4, 0, 0.44, lt, 0.1, 1, 0, k * -0.38])
          ]),
          REAL
        )
      );
      const l = new T.Mesh(new T.BoxGeometry(3.0, 0.2, 0.42), addM(FIRE, 0.9));
      l.position.set(0, e * 1.0, 0.1);
      g.add(l);
      for (const k of S2) {
        const m = new T.Mesh(new T.BoxGeometry(1.6, 0.2, 0.4), l.material);
        m.position.set(k * 2.4, e * 0.92, 0.44);
        m.rotation.y = k * -0.38;
        g.add(m);
      }
      g.userData.e = e;
      g.userData.l = l;
      sg.add(g);
      return g;
    });
    api.disk = sg.clone();
    api.disk.visible = false;
    scene.add(api.disk);
  }
  api.sp = 0;
  api.wo = 0;
  api.gd = 0;
  api.eyes = EYES;
  /* 機体の入れ替え。骨格ごと切り替えて、武器は新しい腕に付け替える */
  const old = { hips, L, Rr, torso, head, aL, aR, jets },
    rigs = {},
    G0 = [];
  for (const k in guns) guns[k].o.forEach((o, i) => G0.push([o, i ? 'aL' : 'aR', o.position.clone(), 1]));
  G0.push(
    [blade, 'aL', blade.position.clone()],
    [dag[0], 'aL', dag[0].position.clone()],
    [dag[1], 'aR', dag[1].position.clone()],
    [ball, 'aL', ball.position.clone()]
  );
  for (const o of oldBody) o.visible = false;
  eye.visible = false;
  for (const q in kit) for (const o of kit[q]) o.visible = false;
  aL.u.position.x = -3.7;
  aR.u.position.x = 3.7;
  jets.forEach((g, i) => g.position.set(i ? 1.8 : -1.8, 1.5, 2.8));
  const GA = RIG.arms(TEAM);
  for (const k in GA)
    if (guns[k])
      guns[k].o.forEach((o, i) => {
        for (const c of o.children) if (c.isMesh) c.visible = false;
        o.add(i ? GA[k].clone() : GA[k]);
      });
  blade.add(GA.hilt);
  for (const k of ['katana', 'uchi', 'bass', 'spear', 'saw']) {
    GA[k].userData.mel = k;
    /* 反りのある刀は、刃を振る向き(外側)、峰を自分の側にする */
    if (k === 'katana' || k === 'uchi') GA[k].rotation.y = PI;
    blade.add(GA[k]);
  }
  api.sawC = GA.saw.userData.x;
  GA.saw.userData.x = 0;
  for (const g of dag) {
    for (const c of g.children) if (c.isMesh && c.material === MAT) c.visible = false;
    const h = GA.hilt.clone();
    h.scale.setScalar(0.8);
    g.add(h);
    /* こぶしの中を柄が通るように、刃は親指の側へ出す(ナックルはそのまま) */
    for (const c of g.children) c.rotation.x = 1.15;
    const q = GA.knuckle.clone();
    q.userData.mel = 'knuckle';
    g.add(q);
  }
  iro.geometry = new T.BufferGeometry();
  iro.add(GA.iron);
  api.SH = GA.n_shell;
  api.GN = {};
  for (const k in LOB) {
    const o = (api.GN[k] = new T.Group()),
      q = GA.n_shell.clone();
    q.scale.setScalar(k === 'ms' ? 1.25 : 0.95);
    o.add(q);
    const l = glow('#ffb060', k === 'ms' ? 6 : 4);
    l.material.opacity = 0.6;
    o.add(l);
  }
  for (const k of NK) {
    const o = (api.GN[k] = new T.Group());
    o.add(GA['n_' + k]);
    const l = glow(NADES[k].color, 4.2);
    l.material.opacity = 0.55;
    o.add(l);
  }
  api.BG = {};
  ball.geometry = new T.BufferGeometry();
  for (const k of NK) {
    const o = (api.BG[k] = GA['n_' + k].clone());
    o.scale.setScalar(0.95);
    o.rotation.x = -PI / 2;
    ball.add(o);
  }
  api.spike = GA.pile.userData.x;
  {
    const o = (api.dr = new T.Group()),
      q = GA.drone.clone();
    q.rotation.x = PI / 2;
    o.add(q);
    o.scale.setScalar(1.25);
    o.visible = false;
    scene.add(o);
    const bk = (api.bk = new T.Group()),
      k2 = GA.drone.clone();
    k2.rotation.x = PI / 2;
    bk.add(k2);
    const l = glow(TEAM ? '#ff4a2a' : '#3ff0dc', 5);
    l.position.set(0, 0.6, 1.5);
    o.add(l);
  }
  {
    const q = RIG.mini();
    for (const o of [...guns.mini.o[0].children]) if (o !== barrel && o.isMesh) o.visible = false;
    for (const o of barrel.children) o.visible = false;
    guns.mini.o[0].add(q.a);
    barrel.add(q.b);
    barrel.position.set(0, -1.5, 0);
  }
  setMech = k => {
    let g = null;
    const dg = k === 'dango';
    if (dg || RIG.kinds.includes(k)) {
      g = rigs[k];
      if (!g) {
        g = rigs[k] = RIG.build(dg ? 'std' : k, TEAM, EYE);
        g.ink0 = inkList(g);
        if (k === 'quad') {
          g.hy += 2.5;
          g.dk = 0.4;
          for (const q of g.quad) {
            q.z = q.z * 0.84 + Math.sign(q.z) * 1.5;
            q.q.z = q.z;
          }
        }
        root.add(g.hips);
        if (k === 'heavy') {
          api.belt = beltMake(26);
          g.torso.add(...api.belt);
          api.fade = g.fade;
        }
      }
    }
    /* パージする機体は、殻と中身を先に用意しておく */
    if (MECHS[k] && MECHS[k].pg && !g.shell && !g.wt) g.wt = setTimeout(() => purgeWarm(api, k), 500);
    for (const q in rigs) rigs[q].hips.visible = rigs[q] === g && !dg;
    /* 団子: 骨組みは隠したまま使い、見た目と銃口は dango.js の物にする */
    if (dg && !api.dg) {
      api.dg = DANGO.make(TEAM);
      root.add(api.dg.root);
      api.dg.jets = g.flames.filter(f => !f.userData.sole).slice(0, 2);
      api.dg.jets.forEach((f, i) => {
        api.dg.tail.add(f);
        f.position.set(i ? 1.7 : -1.7, 2.2, 3.4);
        f.rotation.set(-0.9, 0, 0);
      });
    }
    if (api.dg) api.dg.root.visible = dg;
    /* 団子の連装機関砲。形は背中の砲なので、ここでは銃口だけ持つ */
    if (!guns.cannon) guns.cannon = { o: [], m: guns.rifle.m9 || guns.rifle.m };
    for (const q in guns) {
      const u = guns[q];
      if (dg) {
        u.m9 = u.m9 || u.m;
        u.m = api.dg.guns.map(o => o.m);
      } else if (u.m9) {
        u.m = u.m9;
        u.m9 = null;
      }
    }
    old.hips.visible = !g;
    root.scale.setScalar(k === 'heavy' ? 1.15 : k === 'heavyN' ? 1.08 : 1);
    if (k === 'saihyo' && !api.anc) {
      api.anc = RIG.anchor(TEAM);
      blade.add(api.anc);
    }
    if (k === 'kishi' && !api.swd) {
      api.swd = RIG.sword(TEAM);
      blade.add(api.swd);
    }
    /* 近接の見た目: 砕氷は錨の槍、騎士は長剣、ほかは普通の刃 */
    if (api.anc || api.swd) {
      const w = k === 'saihyo' ? api.anc : k === 'kishi' ? api.swd : null;
      for (const c of blade.children) c.visible = c === api.anc || c === api.swd ? c === w : !w;
    }
    const c = g || old;
    for (const n of ['hips', 'L', 'Rr', 'torso', 'head', 'aL', 'aR']) api[n] = c[n];
    api.jets = dg ? api.dg.jets : g ? g.flames : old.jets;
    api.rig = g;
    api.eye = dg ? api.dg.eye : g ? g.eye : EYES.guard;
    api.lens = g && !dg && g.lens;
    for (const o of SETS.guard) o.visible = !g;
    for (const [o, a, p, w] of G0) {
      api[a].f.add(o);
      const z = k === 'heavy' ? 1.22 : k === 'lady' || k === 'fast' ? 0.92 : k === 'quad' || k === 'drone' ? 1.08 : 1;
      o.scale.setScalar(g ? z : 1);
      if (g) o.position.set((a === 'aL' ? -1 : 1) * g.hand[0], g.hand[1] - (w ? 0 : 0.35), w ? -0.55 : 0);
      else o.position.copy(p);
      o.quaternion.identity();
      o.userData.p0 = o.position.clone();
    }
    if (g) {
      g.sv = null;
      g.hw = null;
      g.ik = 0;
    }
    if (k === 'heavy' && g) {
      api.sub.forEach((o, i) => {
        g.torso.add(o.u);
        o.u.position.set(i ? 1.95 : -1.95, 1.7, -2.35);
      });
      for (const q in guns) {
        if (q === 'mini' || q === 'swarm') continue;
        guns[q].o.forEach((o, i) => {
          const near = false;
          if (near) {
            (q === 'uzi' && i ? api.sub[0] : api.sub[1]).f.add(o);
            o.position.set(0, -2.9, -0.35);
            o.scale.setScalar(0.92);
          } else {
            g.aL.f.add(o);
            o.position.x = -Math.abs(o.position.x);
          }
        });
      }
      api.sub[0].f.add(ball);
      ball.position.set(0, -3.9, 0);
    }
    if (k === 'guard' && g)
      api.blue.forEach((o, i) => {
        g.head.add(o);
        o.position.set(i ? 0.62 : -0.62, 2.3, 0.1);
        o.visible = true;
      });
    if (k === 'drone' && g) {
      g.torso.add(api.bk);
      api.bk.position.set(0, 5.55, 3.75);
      api.bk.rotation.x = 0.3;
      api.bk.scale.setScalar(0.92);
    }
    guns.swarm.m.forEach((o, i) => {
      (g && g.quad ? g.torso : api.torso).add(o);
      o.position.set(i ? 3.4 : -3.4, 7.2, 2.9);
    });
    api.sk = undefined;
    api.ink(k);
  };
  /* 色替え(iro.js)を、今の機体に塗る。前と同じ色なら何もしない */
  api.ink = (k = api.inkK) => {
    api.inkK = k;
    const g = rigs[k === 'dango' ? 'std' : k],
      dg = k === 'dango';
    if (!g || (dg && !api.dg)) return;
    const c = IRO.of(TEAM, k),
      key = JSON.stringify(c),
      L = dg ? [api.dg.root] : g.ink0,
      own = dg ? api.dg : g;
    if (own.inked === undefined) own.inked = 'null';
    const P = dg ? DANGO.PAL[TEAM ? 1 : 0] : RIGX.PAL[k][TEAM];
    if (own.inked !== key) {
      own.inked = key;
      for (const o of L) {
        IRO.paint(o, P, c);
        SKN.put(o, c, P);
      }
      const e = own.eye,
        m = e && (e.userData.m0 || e.material);
      if (e && e.userData.c && m) {
        e.userData.c1 = e.userData.c1 || e.userData.c;
        e.userData.c = (c && c[3]) || e.userData.c1;
        m.color.set(e.userData.c);
      }
      /* 飛び散る殻は、次に使う時に新しい色で切り出し直す */
      if (g.shell) g.shell = null;
      if (g.wt) g.wt = 0;
    }
    /* 機体に付いて回る、専用の武器と重装の隠し腕 */
    for (const [o, q] of [[api.anc, 'saihyo'], [api.swd, 'kishi'], ...(api.sub || []).map(o => [o.u, 'heavy'])])
      if (o && q === k && o.inked !== key) {
        o.inked = key;
        IRO.paint(o, P, c);
        SKN.put(o, c, P);
      }
  };
  api.fade = [];
  const set0 = setMech;
  api.rigs = rigs;
  /* 見せずに骨組みだけ作っておく */
  api.ready = k => {
    if (rigs[k]) return;
    const g = (rigs[k] = RIG.build(k, TEAM, EYE));
    g.ink0 = inkList(g);
    g.hips.visible = false;
    root.add(g.hips);
  };
  api.sub = RIG.subs(TEAM);
  Object.assign(api, {
    barrel,
    root,
    hips,
    L,
    Rr,
    torso,
    head,
    aL,
    aR,
    mz,
    mzT: 0,
    alt: 0,
    guns,
    dag,
    ham,
    iro,
    links,
    ball,
    wall,
    setMech,
    blade,
    arc,
    foot: 1,
    puff: 0
  });
  setMech('std');
  api.fk = '';
  api.setMech = cusWrap(api, root, mz, ball, rigs, set0);
  return api;
}
const my = makeBot('#f4ead8', '#1f8a86', '#ffc83d', '#39415a', '#7d8499', '#aefff2', '#7ffff0', 0),
  op = makeBot('#e9dcc9', '#e8662a', '#5b3a8c', '#3b3140', '#857b86', '#ff5038', '#ffb070', 1);
op.root.visible = false;
