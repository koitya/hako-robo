/* ===== 出撃の演出 =====
   前半=格納庫の俯瞰(3D) → 操縦席の起動(2Dの重ね描き)と射出路(3D) → 本物の街へ飛び出して着地。
   1ラウンド目は全部、2ラウンド目からは操縦席から始めて少し速く流す。長さは online.js の round() が全員に配る */
const LAUNCH = (() => {
  const c = document.createElement('canvas');
  c.id = 'lc';
  c.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(c, $('hud'));
  const main = c.getContext('2d'),
    mk = () => {
      const q = document.createElement('canvas');
      return [q, q.getContext('2d')];
    };
  const [off, og] = mk(),
    [mid, mg] = mk(),
    [low, lg] = mk(),
    [bl, bg] = mk();
  /* 射出の後半は、この重ね描きを3Dの画面へ写し、その手前に自分の腕と銃を出す */
  const tex = new T.CanvasTexture(c);
  tex.generateMipmaps = false;
  tex.minFilter = T.LinearFilter;
  tex.premultiplyAlpha = true;
  const flat = new T.Scene(),
    fcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    fq = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: { t: { value: tex } },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: 'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}',
        transparent: true,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false
      })
    );
  fq.frustumCulled = false;
  flat.add(fq);
  let g = main,
    W = 0,
    H = 0,
    U = 1,
    D = 1,
    TL = [],
    HR = 10,
    LW = 0,
    LH = 0,
    m = null,
    on = false,
    T0 = 0,
    quick2 = false,
    ei = 0,
    S = null,
    sv = null,
    mv = 'grip',
    roll = 0,
    home = null,
    fly = null,
    rdy = false,
    HX = 0;
  /* 場面の切り替わり(秒)。CUT=操縦席へ、LAY=タイルが敷き終わる、SY=同期、LS0=射出の基準、GATE=隔壁、BX=街が見え始める、END=戦闘開始 */
  const CUT = 9.6,
    LAY = 3.95,
    SY = 4.25,
    HS = 2.6,
    GATE = [6.62, 6.94, 7.26],
    LS0 = 3.5,
    BX = 8.25,
    END = 10.4,
    /* ARM=色が付いて、自分の腕と銃が上がってくる */ ARM = 5.9,
    FULL = CUT + END,
    SHORT = (END - 0.1) / 1.25;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    sp = (t, a, b) => cl((t - a) / (b - a)),
    out = x => 1 - Math.pow(1 - x, 4),
    inn = x => x * x * x,
    io = x => (x < 0.5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2),
    sm = x => x * x * (3 - 2 * x),
    back = x => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2),
    lp = (a, b, k) => a + (b - a) * k,
    rn = i => {
      const s = Math.sin(i * 127.1 + 311.7) * 43758.5;
      return s - Math.floor(s);
    };
  const INK = '#e9f4f2',
    CY = '#5fe3d2',
    AM = '#ffb238',
    BG = '#050608';
  const mir = p => p.map(([x, y]) => [-x, y]).reverse();
  const A1 = [
      [0.08, -0.95],
      [0.62, -0.62],
      [0.62, -0.2],
      [0.08, -0.5]
    ],
    A2 = [
      [0.72, -0.55],
      [0.9, -0.42],
      [0.9, 0.34],
      [0.5, 0.72],
      [0.5, 0.42],
      [0.72, 0.2]
    ],
    A3 = [
      [0.08, -0.3],
      [0.5, -0.06],
      [0.5, 0.16],
      [0.2, 0.34],
      [0.2, 0.95],
      [0.08, 1]
    ];
  const H1 = [
      [0.1, -0.9],
      [0.5, -0.9],
      [0.5, -0.5],
      [0.1, -0.5]
    ],
    H2 = [
      [0.6, -0.7],
      [1, -0.45],
      [1, 0.05],
      [0.6, 0.05]
    ],
    H3 = [
      [0.1, -0.38],
      [0.48, -0.38],
      [0.48, 0.2],
      [0.1, 0.36]
    ],
    H4 = [
      [0.58, 0.18],
      [1, 0.18],
      [0.86, 0.62],
      [0.4, 0.9],
      [0.1, 0.9],
      [0.1, 0.52]
    ];
  const G1 = [
      [0.08, -0.95],
      [0.82, -0.7],
      [0.82, -0.36],
      [0.08, -0.56]
    ],
    G2 = [
      [0.08, -0.4],
      [0.82, -0.2],
      [0.82, 0.34],
      [0.5, 0.7],
      [0.5, 0.08],
      [0.08, -0.06]
    ],
    G3 = [
      [0.08, 0.12],
      [0.36, 0.2],
      [0.36, 0.78],
      [0.08, 1]
    ];
  const L1 = [
      [0.05, -1],
      [0.32, -0.52],
      [0.05, -0.12]
    ],
    L2 = [
      [0.42, -0.7],
      [0.95, -0.1],
      [0.5, 0.56],
      [0.3, 0.32],
      [0.6, -0.08],
      [0.3, -0.4]
    ],
    L3 = [
      [0.05, 0.06],
      [0.27, 0.34],
      [0.05, 1]
    ];
  const Q1 = [
      [0.2, -0.34],
      [0.66, -0.95],
      [1, -0.72],
      [0.42, -0.12]
    ],
    flip = p => p.map(([x, y]) => [x, -y]).reverse(),
    D1 = (x, y, k) => [
      [x, y - 0.62 * k],
      [x + 0.46 * k, y + 0.38 * k],
      [x, y + 0.12 * k],
      [x - 0.46 * k, y + 0.38 * k]
    ];
  const K1 = (i, k = 0) => {
    const a = (i * Math.PI) / 3 - Math.PI / 2,
      b = a + Math.PI / 3,
      q = 0.09,
      f = (t, l) => [
        Math.cos(t) * l + Math.cos((a + b) / 2) * (q + k),
        Math.sin(t) * l + Math.sin((a + b) / 2) * (q + k)
      ];
    return [f(a, 0.34), f(a, 0.92), f(b, 0.92), f(b, 0.34)];
  };
  /* 機体ごとのマークと色、吊り具の幅 w、足の固定具の位置 l、点検の動き v */
  const MK = {
    std: { c: CY, w: 5.7, v: ['grip', 'peek'], p: [A1, mir(A1), A2, mir(A2), A3, mir(A3)] },
    fast: {
      c: '#ff6a4d',
      w: 4.9,
      v: ['ripple', 'sink'],
      p: [
        [
          [-0.95, -0.35],
          [0.35, -0.75],
          [1, -0.95],
          [0.2, -0.4]
        ],
        [
          [-1, 0.08],
          [0.2, -0.28],
          [0.9, -0.42],
          [0.1, 0.1]
        ],
        [
          [-0.8, 0.5],
          [0.1, 0.22],
          [0.72, 0.1],
          [0, 0.56]
        ],
        [
          [-0.5, 0.92],
          [0, 0.68],
          [0.45, 0.6],
          [-0.05, 0.95]
        ]
      ]
    },
    heavy: { c: AM, w: 7.6, l: 5.6, v: ['barrel', 'sink'], p: [H1, mir(H1), H2, mir(H2), H3, mir(H3), H4, mir(H4)] },
    guard: { c: '#5b9dff', w: 6.6, l: 5, v: ['shield', 'peek'], p: [G1, mir(G1), G2, mir(G2), G3, mir(G3)] },
    lady: { c: '#ff8fa6', w: 3.4, l: 4.2, v: ['ripple', 'peek'], p: [L1, mir(L1), L2, mir(L2), L3, mir(L3)] },
    quad: {
      c: '#d8c27a',
      w: 6.4,
      l: 10.4,
      v: ['sink', 'turn'],
      p: [
        Q1,
        mir(Q1),
        flip(Q1),
        flip(mir(Q1)),
        [
          [0, -0.24],
          [0.24, 0],
          [0, 0.24],
          [-0.24, 0]
        ]
      ]
    },
    drone: {
      c: '#a9c46c',
      w: 5.6,
      v: ['bit', 'grip'],
      p: [
        D1(0, -0.36, 0.95),
        D1(-0.58, 0.56, 0.7),
        D1(0.58, 0.56, 0.7),
        [
          [-0.3, 0.12],
          [0, -0.02],
          [0.3, 0.12],
          [0, 0.24]
        ]
      ]
    },
    ace: {
      c: '#7ec4e8',
      w: 6,
      v: ['grip', 'peek'],
      p: [
        [
          [-0.06, -1],
          [0.06, -1],
          [0.2, 0.95],
          [-0.2, 0.95]
        ],
        ...(p => [p, mir(p)])([
          [0.24, -0.5],
          [1, -0.92],
          [0.62, -0.1],
          [0.28, 0.2]
        ]),
        ...(p => [p, mir(p)])([
          [0.3, 0.36],
          [0.72, 0.1],
          [0.5, 0.72]
        ])
      ]
    },
    edge: {
      c: '#8fa8ff',
      w: 5.2,
      v: ['grip', 'ripple'],
      p: [-0.55, 0, 0.55].map(x => [
        [x + 0.1, -0.95],
        [x + 0.34, -0.3],
        [x - 0.06, 0.95],
        [x - 0.24, 0.1]
      ])
    },
    proto: {
      c: '#c8d0d6',
      w: 5.4,
      v: ['ripple', 'grip'],
      p: [
        [
          [-0.9, -0.9],
          [-0.1, -0.9],
          [-0.1, -0.55],
          [-0.55, -0.55],
          [-0.55, 0.9],
          [-0.9, 0.9]
        ],
        [
          [0.1, -0.3],
          [0.5, -0.3],
          [0.5, 0.1],
          [0.1, 0.1]
        ],
        [
          [0.62, 0.22],
          [0.92, 0.22],
          [0.92, 0.9],
          [-0.4, 0.9],
          [-0.4, 0.6],
          [0.62, 0.6]
        ]
      ]
    },
    patrol: {
      c: '#ffcf4a',
      w: 6,
      v: ['grip', 'peek'],
      p: [
        [
          [-0.3, -0.35],
          [0.3, -0.35],
          [0.42, 0.3],
          [-0.42, 0.3]
        ],
        [
          [-0.75, 0.42],
          [0.75, 0.42],
          [0.75, 0.75],
          [-0.75, 0.75]
        ],
        ...[-0.9, 0, 0.9].map(a => [
          [Math.sin(a) * 0.55 - 0.06, 0.1 - Math.cos(a) * 0.62],
          [Math.sin(a) * 0.55 + 0.06, 0.1 - Math.cos(a) * 0.62],
          [Math.sin(a) * 1 + 0.06, 0.1 - Math.cos(a) * 1.05],
          [Math.sin(a) * 1 - 0.06, 0.1 - Math.cos(a) * 1.05]
        ])
      ]
    },
    grunt: { c: '#8dffb0', w: 6.9, l: 5.2, v: ['sink', 'peek'], p: [G2, mir(G2), H1, mir(H1), H4, mir(H4)] },
    chief: {
      c: '#ff8a6a',
      w: 6.8,
      l: 5.2,
      v: ['sink', 'grip'],
      p: [
        ...(p => [p, mir(p)])([
          [0.3, -1],
          [0.95, -0.45],
          [0.9, 0.25],
          [0.35, 0.62],
          [0.62, 0.1],
          [0.64, -0.4]
        ]),
        [
          [0, -0.3],
          [0.26, 0.06],
          [0, 0.42],
          [-0.26, 0.06]
        ],
        [
          [-0.5, 0.74],
          [0.5, 0.74],
          [0.36, 0.96],
          [-0.36, 0.96]
        ]
      ]
    },
    diver: {
      c: '#4fd0c0',
      w: 6.8,
      l: 5.2,
      v: ['sink', 'peek'],
      p: [
        [
          [-0.95, -0.1],
          [-0.35, -0.6],
          [0.45, -0.45],
          [0.7, -0.08],
          [0.2, 0.16],
          [-0.5, 0.16]
        ],
        [
          [0.76, -0.1],
          [1, -0.42],
          [1, 0.26]
        ],
        [
          [-0.8, 0.4],
          [0.8, 0.4],
          [0.6, 0.58],
          [-0.6, 0.58]
        ],
        [
          [-0.45, 0.72],
          [0.45, 0.72],
          [0.3, 0.88],
          [-0.3, 0.88]
        ]
      ]
    },
    /* 開いた翼と、細い機首 */
    haya: {
      c: '#ffa24a',
      w: 6,
      l: 4.4,
      v: ['slash', 'peek'],
      p: [
        [
          [0, -1],
          [0.16, -0.3],
          [0.1, 0.5],
          [0, 0.62],
          [-0.1, 0.5],
          [-0.16, -0.3]
        ],
        ...(p => [p, mir(p)])([
          [0.24, -0.34],
          [1.12, 0.36],
          [0.98, 0.5],
          [0.22, 0.16]
        ]),
        ...(p => [p, mir(p)])([
          [0.2, 0.32],
          [0.62, 0.66],
          [0.5, 0.92],
          [0.16, 0.62]
        ])
      ]
    },
    /* 割り符: 1枚の札が、ぎざぎざに2つへ割れている */
    wari: {
      c: '#cdea4a',
      w: 6,
      l: 4.6,
      v: ['slash', 'peek'],
      p: [
        [
          [-0.72, -0.95],
          [0.0, -0.95],
          [-0.22, -0.5],
          [0.06, -0.1],
          [-0.24, 0.35],
          [-0.04, 0.88],
          [-0.72, 0.88]
        ],
        [
          [0.2, -0.88],
          [0.76, -0.88],
          [0.76, 0.95],
          [0.16, 0.95],
          [-0.04, 0.42],
          [0.26, -0.04],
          [-0.02, -0.44]
        ],
        [
          [-0.58, -0.4],
          [-0.4, -0.4],
          [-0.4, 0.4],
          [-0.58, 0.4]
        ],
        [
          [0.44, -0.34],
          [0.62, -0.34],
          [0.62, 0.46],
          [0.44, 0.46]
        ]
      ]
    },
    /* 盾の形を、稜線と帯で割ったもの */
    /* 椿: 5枚の花びらと、下に落ちる影 */
    tsubaki: {
      c: '#ff6f61',
      w: 5,
      l: 4.6,
      v: ['slash', 'peek'],
      p: [
        [
          [-0.2, -0.98],
          [0.2, -0.98],
          [0.42, -0.5],
          [0, -0.14],
          [-0.42, -0.5]
        ],
        ...(p => [p, mir(p)])([
          [0.52, -0.6],
          [0.94, -0.46],
          [0.96, 0.0],
          [0.5, 0.2],
          [0.12, -0.08]
        ]),
        ...(p => [p, mir(p)])([
          [0.1, 0.1],
          [0.5, 0.36],
          [0.62, 0.8],
          [0.24, 0.94],
          [0.05, 0.6]
        ])
      ]
    },
    /* 夜釉: 月のように曲がった刃と、まっすぐ伸びる糸 */
    yoru: {
      c: '#7dffc8',
      w: 5,
      l: 4.6,
      v: ['slash', 'grip'],
      p: [
        [
          [-0.2, -0.98],
          [-0.72, -0.5],
          [-0.86, 0.08],
          [-0.62, 0.62],
          [-0.1, 0.96],
          [-0.36, 0.44],
          [-0.44, 0.02],
          [-0.36, -0.46]
        ],
        [
          [0.86, -0.92],
          [0.96, -0.82],
          [-0.02, 0.16],
          [-0.12, 0.06]
        ],
        [
          [0.02, 0.0],
          [0.3, 0.28],
          [0.1, 0.36],
          [-0.18, 0.08]
        ]
      ]
    },
    /* 深海: 平たい殻と、熱を探す目 */
    /* 箱の中に、流れる形 */
    kou: {
      c: '#ff8a5a',
      w: 5,
      l: 4.6,
      v: ['slash', 'peek'],
      p: [
        ...(p => [p, mir(p)])([
          [0.18, -0.95],
          [0.9, -0.95],
          [0.9, 0.3],
          [0.62, 0.55],
          [0.62, -0.66],
          [0.18, -0.66]
        ]),
        [
          [0, -0.45],
          [0.36, 0.1],
          [0, 0.98],
          [-0.36, 0.1]
        ]
      ]
    },
    /* 岩戸: 傾いた厚板と、3つの窓 */
    iwato: {
      c: '#e8b46a',
      w: 6,
      l: 4.8,
      v: ['grip', 'peek'],
      p: [
        [
          [-0.95, -0.7],
          [0.95, -0.7],
          [0.6, 0.2],
          [-0.6, 0.2]
        ],
        ...[-0.6, 0, 0.6].map(x => [
          [x - 0.2, 0.4],
          [x + 0.2, 0.4],
          [x + 0.2, 0.75],
          [x - 0.2, 0.75]
        ])
      ]
    },
    /* 灯火: 灯台と、左右へ伸びる光 */
    tomosi: {
      c: '#ffd977',
      w: 4.6,
      l: 4,
      v: ['slash', 'peek'],
      p: [
        [
          [-0.42, -0.95],
          [0.42, -0.95],
          [0.2, 0.2],
          [-0.2, 0.2]
        ],
        [
          [-0.3, 0.34],
          [0.3, 0.34],
          [0, 0.98]
        ],
        ...(p => [p, mir(p)])([
          [0.42, 0.36],
          [1.05, 0.1],
          [1.05, 0.86],
          [0.42, 0.56]
        ])
      ]
    },
    /* 黒鍬: 鍬の刃と柄 */
    kuwa: {
      c: '#f0b83a',
      w: 6,
      l: 4.8,
      v: ['grip', 'peek'],
      p: [
        [
          [-0.95, -0.2],
          [0.95, -0.2],
          [0.7, -0.95],
          [-0.7, -0.95]
        ],
        [
          [-0.16, -0.06],
          [0.16, -0.06],
          [0.16, 0.95],
          [-0.16, 0.95]
        ],
        ...(p => [p, mir(p)])([
          [0.34, -0.06],
          [0.72, -0.06],
          [0.34, 0.42]
        ])
      ]
    },
    shinkai: {
      c: '#ffd45a',
      w: 5,
      l: 4.6,
      v: ['slash', 'peek'],
      p: [
        ...(p => [p, mir(p)])([
          [0.05, -0.8],
          [0.62, -0.66],
          [1.0, -0.2],
          [0.5, -0.3],
          [0.05, -0.36]
        ]),
        [
          [0, -0.14],
          [0.34, 0.1],
          [0, 0.34],
          [-0.34, 0.1]
        ],
        ...(p => [p, mir(p)])([
          [0.86, 0.02],
          [0.62, 0.62],
          [0.12, 0.96],
          [0.4, 0.44]
        ])
      ]
    },
    /* 轟: 真ん中の振動板と、左右へ広がる音の波 */
    todoro: {
      c: '#7dffd0',
      w: 5,
      l: 4.6,
      v: ['slash', 'grip'],
      p: [
        [
          [0, -0.42],
          [0.3, -0.3],
          [0.42, 0],
          [0.3, 0.3],
          [0, 0.42],
          [-0.3, 0.3],
          [-0.42, 0],
          [-0.3, -0.3]
        ],
        ...(p => [p, mir(p)])([
          [0.42, -0.62],
          [0.56, -0.7],
          [0.76, 0],
          [0.56, 0.7],
          [0.42, 0.62],
          [0.6, 0]
        ]),
        ...(p => [p, mir(p)])([
          [0.68, -0.88],
          [0.8, -0.96],
          [1.06, 0],
          [0.8, 0.96],
          [0.68, 0.88],
          [0.92, 0]
        ])
      ]
    },
    kishi: {
      c: '#c9d6ea',
      w: 6,
      l: 4.8,
      v: ['slash', 'grip'],
      p: [
        ...(p => [p, mir(p)])([
          [0.06, -0.95],
          [0.44, -0.86],
          [0.84, -0.92],
          [0.86, -0.36],
          [0.06, -0.2]
        ]),
        ...(p => [p, mir(p)])([
          [0.06, -0.08],
          [0.85, -0.24],
          [0.72, 0.3],
          [0.4, 0.72],
          [0.06, 0.98]
        ])
      ]
    },
    saihyo: {
      c: '#8feaff',
      w: 5.2,
      l: 4.6,
      v: ['slash', 'peek'],
      p: [
        [
          [0.0, -1.0],
          [0.62, 0.2],
          [0.36, 0.92],
          [0.1, 0.4]
        ],
        [
          [-0.1, -0.72],
          [-0.02, 0.44],
          [-0.3, 0.86],
          [-0.52, 0.1]
        ],
        [
          [0.76, -0.62],
          [0.98, 0.1],
          [0.74, 0.8],
          [0.72, 0.0]
        ]
      ]
    },
    dango: {
      c: '#ffb347',
      w: 7.4,
      l: 8.4,
      v: ['sink'],
      p: [
        ...[0, 1, 2].map(i => {
          const a = -0.62 + i * 0.44,
            w = [0.62, 0.86, 0.8][i];
          return [
            [-w, a + 0.16],
            [-w * 0.6, a - 0.12],
            [w * 0.6, a - 0.12],
            [w, a + 0.16],
            [w * 0.7, a + 0.24],
            [-w * 0.7, a + 0.24]
          ];
        }),
        [
          [-0.42, 0.7],
          [0.42, 0.7],
          [0.2, 0.94],
          [-0.2, 0.94]
        ]
      ]
    },
    raid: {
      c: '#ff9a6a',
      w: 5.4,
      l: 4.6,
      v: ['slash', 'peek'],
      p: [
        ...(p => [p, mir(p)])([
          [0.06, -0.95],
          [0.34, -0.2],
          [0.3, 0.5],
          [0.06, 0.75]
        ]),
        ...(p => [p, mir(p)])([
          [0.44, -0.5],
          [0.95, 0.62],
          [0.62, 0.5],
          [0.42, 0.1]
        ])
      ]
    },
    belle: {
      c: '#9dffc4',
      w: 4.6,
      l: 4.2,
      v: ['ripple', 'peek'],
      p: [
        [
          [-0.16, -0.95],
          [0.16, -0.95],
          [0.2, -0.62],
          [-0.2, -0.62]
        ],
        ...(p => [p, mir(p)])([
          [0.04, -0.5],
          [0.36, -0.3],
          [0.5, 0.24],
          [0.86, 0.56],
          [0.44, 0.62],
          [0.04, 0.4]
        ]),
        [
          [0, 0.56],
          [0.17, 0.74],
          [0, 0.95],
          [-0.17, 0.74]
        ]
      ]
    },
    cus: { c: CY, w: 6, v: ['grip'], p: [0, 1, 2, 3, 4, 5].map(i => K1(i, i === 1 ? 0.14 : 0)) }
  };
  const lum = h => {
    const q = new T.Color(h);
    return q.r * 0.3 + q.g * 0.6 + q.b * 0.1;
  };
  function setup() {
    const k = me.mech in MK ? me.mech : 'std',
      q = MK[k];
    m = { ...q, k, n: MECHS[k].name };
    if (k === 'cus') {
      const b = CUS.mine(),
        n = my.cu;
      m.n = b.name || 'カスタム';
      m.c = [b.c[2], b.c[1], b.c[0]].find(x => lum(x) > 0.16) || CY;
      m.w = Math.max(4, Math.min(8, MECHS.cus.bw * 0.95));
      m.l = b.p.legs === 'quad' ? 10.4 : b.p.legs === 'heavy' ? 5.6 : n.rig.custom ? 6.4 : 4.7;
      m.v = n.arms.length
        ? [
            ...(n.fing && n.fing.G.parent && inTree(n.fing.G) && b.p.left !== 'shield' && b.p.right !== 'uzi'
              ? ['grip', 'ripple']
              : ['sink']),
            ...(b.p.right !== 'none' ? ['peek'] : [])
          ]
        : ['turn', 'sink'];
    }
    mv = m.v[(R() * m.v.length) | 0];
  }
  const inTree = o => {
    while (o && o !== my.root) o = o.parent;
    return !!o;
  };
  /* 目の位置。目のない頭(カスタムの一部)は、頭の前あたりで代わりにする */
  const eyeP = v => {
    const o = my.eye;
    if (!o || !inTree(o)) return parts().head.localToWorld(v.set(0, 1.1, -1.3));
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    o.updateWorldMatrix(true, false);
    return o.localToWorld(v.copy(o.geometry.boundingSphere.center));
  };
  const parts = () => {
    const n = my.cu && me.mech === 'cus' ? my.cu : null,
      g = my.rig;
    return n
      ? { aL: n.arms[0], aR: n.arms[1], head: n.head, torso: n.torso, fing: n.fing, rigs: n.rigs, ps: n.pi }
      : { aL: my.aL, aR: my.aR, head: my.head, torso: my.torso, fing: g.fing, rigs: [g], ps: [g] };
  };

  /* ================= 前半: 俯瞰 ================= */
  let vc,
    hem,
    key,
    rim,
    war,
    tun,
    rails,
    tl,
    ceil,
    mouth,
    sled,
    folk,
    folkT = 0,
    sl,
    locks,
    crane,
    claw,
    cr,
    ey,
    pf,
    sk,
    jl;
  const lamp = (p, w, h, d, x, y, z, col) => {
      const o = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: '#000', fog: true }));
      o.position.set(x, y, z);
      o.userData.c = new T.Color(col);
      p.add(o);
      return o;
    },
    lit = (o, k) => o.material.color.copy(o.userData.c).multiplyScalar(k),
    Bx = (l, p = S) => {
      const o = mesh(boxes(l));
      p.add(o);
      return o;
    };
  function stage() {
    S = new T.Scene();
    S.background = new T.Color('#06080b');
    S.fog = new T.Fog('#06080b', 90, 330);
    vc = new T.PerspectiveCamera(38, 16 / 9, 0.5, 700);
    hem = new T.HemisphereLight('#a9c0dc', '#20242e', 0.2);
    S.add(hem);
    key = new T.SpotLight('#ffeccc', 0, 170, 0.62, 0.55, 1.6);
    key.position.set(-20, 68, -26);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.3;
    S.add(key, key.target);
    rim = new T.PointLight('#5fe3d2', 0, 95, 1.6);
    war = new T.PointLight('#ff9a3c', 0, 95, 1.6);
    tun = new T.PointLight('#ffb85a', 0, 120, 1.5);
    rim.position.set(26, 22, 26);
    war.position.set(-27, 16, 14);
    tun.position.set(0, 16, -78);
    S.add(rim, war, tun);

    {
      const B = [],
        b = (...q) => B.push(q);
      b(96, 2, 140, 0, -3, 6, '#39424f');
      for (let i = -4; i <= 4; i++) if (i) b(0.3, 0.1, 140, i * 10.5, -1.95, 6, '#262d38');
      for (let i = 0; i < 13; i++) b(96, 0.1, 0.3, 0, -1.94, -58 + i * 10.5, '#262d38');
      /* 発射の溝と床板 */ b(20, 1, 300, 0, -2.1, -110, '#232a34');
      for (const x of [-1, 1]) {
        b(1.6, 1.6, 300, x * 7, -1.5, -110, '#59657a');
        b(0.5, 2, 300, x * 10.4, -1.6, -110, '#8a90a6');
        for (let i = 0; i < 26; i++) b(2, 0.24, 3, x * 13, -1.9, -58 + i * 4.6, i % 2 ? '#b98a2c' : '#23222e');
      }
      for (let i = 0; i < 40; i++) b(11, 0.5, 1.1, 0, -1.7, 36 - i * 7.4, '#3d4858');
      for (const x of [-1, 1]) {
        b(2, 80, 140, x * 48, 36, 6, '#2a3340');
        for (let i = 0; i < 7; i++) {
          b(3, 80, 3, x * 46, 36, -56 + i * 21, '#3b4654');
          b(1.2, 1.2, 140, x * 45, 14 + i * 8, 6, i % 3 ? '#4a5666' : '#9a5a34');
        }
        /* 作業通路と人 */ b(9, 0.8, 120, x * 30, 15, 8, '#59657a');
        b(0.3, 2.2, 120, x * 25.6, 17, 8, '#b98a2c');
        for (let i = 0; i < 8; i++) b(1.2, 17, 1.2, x * 33, 6, -46 + i * 15, '#8a5434');
        b(7, 5, 9, x * 37, 0.6, -26, '#4a5672');
        b(6, 4, 6, x * 37, 5, -26, '#c86a34');
        b(8, 3, 8, x * 38, -0.4, 30, '#59657a');
      }
      b(96, 80, 2, 0, 36, 76, '#2a3340');
      /* 正面の壁と射出口 */ b(31, 80, 4, -32.5, 36, -64, '#2f3946');
      b(31, 80, 4, 32.5, 36, -64, '#2f3946');
      b(34, 48, 4, 0, 56, -64, '#2f3946');
      b(38, 3, 5, 0, 33, -63, '#c86a34');
      for (const x of [-1, 1]) b(3, 36, 5, x * 18.5, 15, -63, '#c86a34');
      for (const x of [-1, 1]) b(2, 34, 240, x * 18, 15, -186, '#1f2731');
      b(36, 2, 240, 0, 33, -186, '#1f2731');
      for (let i = 0; i < 10; i++) {
        const z = -80 - i * 22;
        for (const x of [-1, 1]) b(2.4, 34, 2.4, x * 16.6, 15, z, '#4a5666');
        b(36, 2.4, 2.4, 0, 31, z, '#4a5666');
      }
      for (let i = 0; i < 5; i++) b(96, 2, 2, 0, 70, -50 + i * 26, '#39455f');
      Bx(B);
    }
    rails = [-1, 1].map(x => lamp(S, 0.5, 0.3, 300, x * 4.6, -1.4, -110, CY));
    tl = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => lamp(S, 22, 0.7, 0.7, 0, 29.4, -80 - i * 22, i % 4 ? '#5e7282' : AM));
    ceil = [0, 1, 2, 3, 4].map(i => [-26, 26].map(x => lamp(S, 14, 0.6, 3, x, 69, -50 + i * 26, '#fff2d8')));
    mouth = [-1, 1].map(x => lamp(S, 0.6, 30, 0.6, x * 16.6, 14, -60.6, AM));
    /* 働く人たち。[x, 足元の高さ, z, 色] */
    folk = [
      [27.6, 15.4, -12, '#e8782c'],
      [27.6, 15.4, -7, '#4a86c8'],
      [27.6, 15.4, 14, '#e8782c'],
      [-27.6, 15.4, -10, '#4a86c8'],
      [-27.6, 15.4, 12, '#e8782c'],
      [17.5, -2.2, -20, '#e8ecf4'],
      [-17.5, -2.2, -16, '#e8782c'],
      [-18.5, -2.2, 8, '#e8ecf4'],
      [18, -2.2, 12, '#4a86c8'],
      [21, -2.2, 14.5, '#e8782c']
    ].map(([x, y, z, c]) => {
      const f = folkMake(c);
      f.g.position.set(x, y, z);
      f.g.rotation.y = Math.atan2(x, z);
      S.add(f.g);
      return f;
    });
    {
      const f = folkMake(R() < 0.5 ? '#e0913a' : '#3a3d46', true);
      f.g.position.set(-15.5, -2.2, 22);
      f.g.rotation.y = -0.7;
      S.add(f.g);
      folk.cat = f;
      folk.push(f);
    }
    /* 滑走台 */
    sled = new T.Group();
    S.add(sled);
    Bx(
      [
        [15, 1.3, 17, 0, -0.75, 0, '#4d596b'],
        [12.6, 0.3, 14.4, 0, -0.1, 0, '#2c343f'],
        [15.6, 0.7, 2, 0, -0.5, -9, '#b98a2c'],
        [15.6, 0.7, 2, 0, -0.5, 9, '#b98a2c'],
        [4, 2.2, 5, 0, -0.4, 11.5, '#8a5434'],
        ...[-1, 1].flatMap(x => [
          [1.3, 1.6, 15, x * 7.4, -0.3, 0, '#6d798c'],
          [2.4, 1, 3, x * 7, -0.9, -6.5, '#23222e'],
          [2.4, 1, 3, x * 7, -0.9, 6.5, '#23222e']
        ])
      ],
      sled
    );
    sl = [-1, 1].flatMap(x => [-6, -2, 2, 6].map(z => lamp(sled, 0.35, 0.35, 1.6, x * 8.2, 0.2, z, AM)));
    locks = [-1, 1].map(x => {
      const o = new T.Group();
      sled.add(o);
      Bx(
        [
          [4.4, 1.5, 5.4, x * 2.4, 0.95, 0, '#c86a34'],
          [1, 2.3, 6, x * 0.4, 1.3, 0, '#8a90a6'],
          [1.5, 0.8, 1.4, -x * 0.4, 2, -1.7, '#d5d9df'],
          [1.5, 0.8, 1.4, -x * 0.4, 2, 1.7, '#d5d9df'],
          [3.4, 0.5, 0.7, x * 2.6, 1.95, 0, '#b98a2c']
        ],
        o
      );
      return o;
    });
    /* 吊り上げ機 */
    crane = new T.Group();
    S.add(crane);
    Bx(
      [
        [34, 3, 6, 0, 31, 2, '#59657a'],
        [36, 1, 1.4, 0, 33, -0.4, '#b98a2c'],
        [6, 5, 8, 0, 34, 2, '#c86a34'],
        [1, 60, 1, -10, 64, 2, '#8a90a6'],
        [1, 60, 1, 10, 64, 2, '#8a90a6']
      ],
      crane
    );
    claw = [-1, 1].map(x => {
      const o = new T.Group();
      crane.add(o);
      Bx(
        [
          [2, 17, 2.4, x * 3.2, 22, 2, '#6d798c'],
          [1.2, 9, 1.4, x * 3.2, 17, 0.4, '#d5d9df'],
          [4.4, 1.8, 2.4, x * 1.6, 14, 2, '#c86a34'],
          [1.2, 4.4, 5.2, -x * 0.4, 13.6, 1, '#8a90a6'],
          [2.6, 2.6, 2.6, x * 3.2, 30, 2, '#23222e']
        ],
        o
      );
      return o;
    });
    cr = [-1, 1].map(x => lamp(crane, 1, 1, 0.5, x * 14, 31, -1.3, '#ff4b36'));
    /* 光と煙 */
    ey = [glow('#ffffff', 1), glow('#ffffff', 1)];
    S.add(...ey);
    pf = [...Array(46)].map(() => {
      const o = new T.Sprite(
        new T.SpriteMaterial({ map: glowTex, color: '#b9c4cf', transparent: true, depthWrite: false, opacity: 0 })
      );
      S.add(o);
      return o;
    });
    sk = [...Array(54)].map((_, i) => {
      const o = glow(i % 3 ? '#ffb45a' : '#fff2cc', 0.5);
      S.add(o);
      return o;
    });
    jl = new T.PointLight('#ffb060', 0, 45, 1.6);
    S.add(jl);
  }
  const bump2 = (t, a, b, c2, d) => sm(sp(t, a, b)) * (1 - sm(sp(t, c2, d)));
  const io2 = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    PUFF = t => sm(sp(t, 4.98, 5.03)) * (1 - sp(t, 5.1, 5.28)) + 0.55 * sm(sp(t, 5.3, 5.33)) * (1 - sp(t, 5.36, 5.46));
  /* 手のひらを自分の顔に向けて、目の前に持ってくる。前腕のひねりは機体ごとに計算して決める */
  const HAND = [1.0, -0.34, 1.92];
  function palm(q) {
    const { aL, fing } = q,
      o = [aL.u.rotation.clone(), aL.f.rotation.clone()],
      e = V(),
      h = V(),
      n = V(),
      qq = new T.Quaternion();
    let b = -9;
    roll = 0;
    eyeP(e);
    aL.u.rotation.set(HAND[0], 0, HAND[1]);
    for (let r = -2.4; r <= 2.4; r += 0.15) {
      aL.f.rotation.set(HAND[2], r, 0);
      fing.G.updateWorldMatrix(true, false);
      fing.G.getWorldPosition(h);
      n.set(-1, 0, 0).applyQuaternion(fing.G.getWorldQuaternion(qq));
      const d = n.dot(e.clone().sub(h).normalize()) - Math.abs(r) * 0.04;
      if (d > b) {
        b = d;
        roll = r;
      }
    }
    aL.u.rotation.copy(o[0]);
    aL.f.rotation.copy(o[1]);
    aL.u.updateWorldMatrix(false, true);
  }
  function mech(t, dt) {
    const k = m.k;
    hm.mech = k;
    hm.yaw = hm.face = 0;
    hm.sl = 'right';
    hm.bare = false;
    hm.side = k !== 'heavy' && k !== 'quad' ? 1 : 0;
    hm.ads = hm.recoil = hm.sw = hm.rel = 0;
    hm.wep = k === 'cus' ? MECHS.cus.gun : k === 'drone' ? kit.far : MECHS[k].gun;
    const h = t < 2.7 ? lp(36, 0.05, sm(sp(t, 0.1, 2.45))) : 0.05,
      a = io2(sp(t, 5.95, 6.75)) * (1 - io2(sp(t, 8.05, 8.75))),
      lk = sm(sp(t, 6.05, 6.6)) * (1 - sm(sp(t, 8.1, 8.6))),
      dn = 1 - sm(sp(t, 5.6, 5.95));
    hm.pos.set(Math.sin(t * 2.1) * 0.25 * (1 - sp(t, 1.6, 2.6)), h, 0);
    const dip = mv === 'sink' ? bump2(t, 6.1, 6.8, 7.1, 7.8) + 0.35 * bump2(t, 7.75, 7.95, 8, 8.3) : 0;
    hm.crouch = bump2(t, 2.45, 2.58, 2.62, 3.2) * 0.42 + dip * 0.95;
    hm.guard = mv === 'shield' && t > 6.1 && t < 8.1;
    let q = parts();
    if (sv) {
      for (const [o, x] of sv) o.rotation.copy(x);
      sv = null;
    }
    pose(my, hm, dt, false, 0, 0);
    my.root.visible = true;
    my.wall.visible = false;
    q = parts();
    sv = [q.aL && q.aL.u, q.aL && q.aL.f, q.aR && q.aR.u, q.aR && q.aR.f, q.head, q.torso]
      .filter(Boolean)
      .map(o => [o, o.rotation.clone()]);
    for (const r of q.rigs) RIG.show(r, true);
    const { aL, aR, head, torso, fing } = q;
    head.rotation.x -= 0.34 * dn;
    torso.rotation.x -= dn * 0.06;
    if (mv === 'grip' || mv === 'ripple') {
      if (roll === null) palm(q);
      head.rotation.x -= 0.24 * lk;
      head.rotation.y += 0.4 * lk;
      torso.rotation.y += lk * 0.06;
      aL.u.rotation.set(lp(aL.u.rotation.x, HAND[0], a), lp(aL.u.rotation.y, 0, a), lp(aL.u.rotation.z, HAND[1], a));
      aL.f.rotation.set(lp(aL.f.rotation.x, HAND[2], a), lp(aL.f.rotation.y, roll, a), lp(aL.f.rotation.z, 0, a));
      const op = sm(sp(t, 6.2, 6.75)),
        end = sm(sp(t, 8.2, 8.6));
      if (mv === 'grip') fing.set(1 - op + sp(t, 6.95, 7.5) - 0.62 * sm(sp(t, 7.8, 8.1)) + 0.62 * end);
      else
        fing.set(
          [0, 1, 2, 3, 4].map(i => {
            const s = i === 4 ? 7.52 : 6.86 + i * 0.15;
            return cl(1 - op + sm(sp(t, s, s + 0.2)) - sm(sp(t, 7.72 + i * 0.05, 7.95 + i * 0.05)) * (1 - end));
          })
        );
    } else if (fing) fing.set(1);
    if (mv === 'peek' && aR) {
      head.rotation.x -= 0.2 * lk;
      head.rotation.y -= 0.44 * lk;
      aR.u.rotation.x += 0.5 * a;
      aR.f.rotation.x += 1.15 * a;
      aR.f.rotation.y += (0.5 * bump2(t, 6.8, 7.1, 7.35, 7.6) - 0.35 * bump2(t, 7.4, 7.65, 7.8, 8.05)) * a;
    }
    if (k === 'heavy') {
      my.barrel.rotation.y = mv === 'barrel' ? (io2(sp(t, 6.5, 8.1)) * Math.PI * 4) / 3 : 0;
      if (mv === 'barrel') {
        head.rotation.y -= 0.42 * lk;
        head.rotation.x -= 0.2 * lk;
      }
    }
    if (mv === 'shield') {
      head.rotation.y += 0.36 * lk;
      head.rotation.x -= 0.1 * lk;
    }
    if (mv === 'turn') torso.rotation.y += 0.5 * bump2(t, 6.1, 6.6, 6.75, 7.2) - 0.5 * bump2(t, 6.85, 7.35, 7.5, 8);
    if (my.bk && k === 'drone') {
      if (mv === 'bit') {
        const y = bump2(t, 6.1, 6.7, 7.6, 8.3);
        my.bk.position.set(0, 5.55 + y * 3.2, 3.75 + Math.sin(t * 3) * 0.12 * y);
        my.bk.rotation.y = y * 0.5 * Math.sin((t - 6.1) * 2);
        head.rotation.x += 0.25 * lk;
      }
    }
    const sw = (d, x) =>
        bump2(t, 4.05 + d, 4.25 + d, 4.33 + d, 4.5 + d) * x - bump2(t, 4.4 + d, 4.6 + d, 4.68 + d, 4.85 + d) * x,
      p2 = PUFF(t);
    let ni = 0;
    for (const r of q.rigs)
      for (const o of r.piv) {
        ni++;
        o.quaternion.copy(o.userData.q);
        o.rotateX(sw((ni % 3) * 0.05, 0.3));
        o.rotateZ(sw(0.09 + (ni % 2) * 0.04, 0.12));
      }
    my.jets.forEach((o, i) => {
      o.visible = p2 > 0.02 && !o.userData.sole;
      const n = p2 * ((k === 'std' ? 0.85 : 0.4) + 0.07 * Math.sin(t * 70 + i * 2));
      o.scale.set(0.75, Math.max(0.01, n), 0.75);
    });
    for (const g2 of q.ps) RIG.pist(g2);
  }
  function stage3(t) {
    const on = [0.25, 0.5, 0.72, 0.9, 1.05];
    ceil.forEach((q, i) =>
      q.forEach(o => lit(o, t > on[i] ? (t < on[i] + 0.07 ? 1.6 : t < on[i] + 0.12 ? 0.2 : 1) : 0.02))
    );
    /* 作業員: 着地で驚いて跳び上がり、点検中は手を振り、発進の時は大喜び */
    {
      const d = clamp(t - folkT, 0, 0.05);
      if (t < folkT) folkT = 0;
      folk.forEach((f, i) => {
        if (folkT < 2.47 && t >= 2.47) folkJump(f, 13);
        folkTick(f, d, t > 7.9 ? 2 : t > 4 && i % 3 === 1 ? 1 : 0);
      });
      folkT = t;
    }
    const amb = on.filter(a => t > a).length / 5;
    hem.intensity = 0.25 + amb * 1.25;
    key.intensity = amb * 7200;
    key.target.position.set(0, 6, 0);
    rim.intensity = amb * 900;
    war.intensity = amb * 1100;
    const rl = sp(t, 3.1, 3.9);
    rails.forEach(o => lit(o, 0.05 + rl * 0.95));
    tl.forEach((o, i) => lit(o, t > 8.0 + i * 0.07 ? 1 : 0.05));
    tun.intensity = 400 * sp(t, 8, 8.3);
    mouth.forEach(o => lit(o, t > 8 ? 1 : t > 2.4 ? (Math.sin(t * 14) > 0 ? 1 : 0.1) : 0.05));
    /* 吊り上げ機: 降ろす → 開く → 上へ退く */
    const hy = hm.pos.y,
      op = sm(sp(t, 3.25, 3.65)),
      up = sm(sp(t, 3.5, 4.6));
    crane.position.set(hm.pos.x * (1 - up), hy + up * 46, 0);
    claw.forEach((o, i) => (o.position.x = (i ? 1 : -1) * (m.w + op * 5)));
    cr.forEach(o => lit(o, Math.sin(t * 11) > 0 ? 1 : 0.1));
    const lk = t < 3.2 ? back(sp(t, 2.8, 3.05)) : 1;
    locks.forEach(
      (o, i) => (o.position.x = (i ? 1 : -1) * lp(Math.max(11.5, (m.l || 0) + 3), m.l || 4.7, cl(lk, 0, 1.05)))
    );
    sl.forEach((o, i) => {
      o.userData.c.set(t > 8.3 ? CY : AM);
      lit(o, t > 3.05 + (i % 4) * 0.06 ? 1 : 0.08);
    });
    const p = hm.pos;
    pf.forEach((o, i) => {
      const s = i < 26 ? 2.45 : i < 36 ? 2.98 : 3.3,
        k = (t - s - rn(i) * 0.12) / (1.1 + rn(i + 9) * 0.8);
      if (k < 0 || k > 1) {
        o.visible = false;
        return;
      }
      o.visible = true;
      const a = i * 2.4,
        r = i < 26 ? 6 + out(k) * 13 : 7 + out(k) * 6,
        x = i < 26 ? Math.cos(a) * r : (i % 2 ? 1 : -1) * (i < 36 ? r : m.w + k * 5),
        z = i < 26 ? Math.sin(a) * r : (rn(i + 3) - 0.5) * (i < 36 ? 8 : 4);
      o.position.set(x, i < 36 ? 0.4 + k * 2.4 : 15 + k * 6, z);
      o.scale.setScalar(3 + k * 7);
      o.material.opacity = 0.34 * (1 - k) * Math.min(1, k * 8);
    });
    sk.forEach((o, i) => {
      const s = i < 36 ? 2.98 : 3.27,
        k = t - s - rn(i) * 0.1,
        l = 0.35 + rn(i + 5) * 0.4;
      if (k < 0 || k > l) {
        o.visible = false;
        return;
      }
      o.visible = true;
      const q = i % 2 ? 1 : -1,
        vx = q * (6 + rn(i + 1) * 18),
        vy = 8 + rn(i + 2) * 16,
        vz = (rn(i + 4) - 0.5) * 26,
        b = i < 36 ? [q * 5, 1.6, 0] : [q * m.w, 14, 0];
      o.position.set(b[0] + vx * k, Math.max(0, b[1] + vy * k - 28 * k * k), b[2] + vz * k);
      o.scale.setScalar(0.9 * (1 - k / l) + 0.2);
    });
    /* 目が点く */
    const e = eyeP(V()),
      bt = t < 5.72 ? 0 : t < 5.79 ? 1.2 : t < 5.88 ? 0.1 : 1,
      fl = t > 5.88 ? Math.exp(-(t - 5.88) * 2.6) : 0,
      dv = sp(t, 8.7, CUT);
    (my.eye.userData.m0 || my.eye.material).color.set(my.eye.userData.c).multiplyScalar(0.08 + bt * (0.92 + fl));
    /* カメラ: 真上寄り → 固定具 → 俯瞰で回りながら点検 → 頭へ飛び込む */
    let P,
      K,
      fv = 38;
    if (t < 2.72) {
      const k = sm(sp(t, 0, 2.72));
      P = V(lp(30, 20, k), lp(66, 46, k), lp(-26, -38, k));
      K = V(0, lp(22, 7, k), -2);
      fv = lp(44, 38, k);
    } else if (t < 3.72) {
      const k = sp(t, 2.72, 3.72);
      P = V(lp(-19, -16, k), lp(21, 19, k), lp(-24, -25.5, k));
      K = V(0, 3.2, 0);
      fv = 36;
    } else if (t < 5.5) {
      const k = sp(t, 3.72, 5.5);
      P = V(lp(15, 12.5, k), lp(25, 23, k), lp(21, 19, k));
      K = V(0, lp(10.5, 11.2, k), 2);
      if (m.w > 6.2) P.multiplyScalar(1.25);
      fv = 36;
    } else {
      /* 点検: 手や銃を見る時は寄る。脚や旋回は全身が入る距離のまま */ const k = sm(sp(t, 5.5, 7.1)),
        q = parts(),
        hand = (mv === 'grip' || mv === 'ripple') && q.fing,
        h = hand
          ? q.fing.G.getWorldPosition(V())
          : (mv === 'peek' || mv === 'barrel') && q.aR
            ? q.aR.f.getWorldPosition(V())
            : null,
        right = mv === 'peek' || mv === 'barrel',
        far = lp(
          mv === 'sink' || mv === 'turn' ? 38 : 34,
          hand
            ? m.w < 4
              ? 14
              : 18
            : mv === 'peek'
              ? 24
              : mv === 'barrel'
                ? 37
                : mv === 'sink' || mv === 'turn'
                  ? 34
                  : 29,
          k
        );
      K = V(0, mv === 'sink' || mv === 'turn' ? 9 : 11.5, 0);
      if (h) K.lerp(e.clone().lerp(h, mv === 'barrel' ? 0.95 : 0.5), k);
      P = K.clone().add(
        V(right ? 0.42 : -0.4, 0.72, -0.72)
          .normalize()
          .multiplyScalar(far)
      );
      fv = 35;
    }
    /* 大きな機体は、少し引いて見せる */
    P.sub(K)
      .multiplyScalar({ dango: 1.32, quad: 1.18, heavy: 1.14 }[m.k] || 1)
      .add(K);
    jl.intensity = PUFF(t) * 260;
    jl.position.set(0, 9, 9);
    if (dv > 0) {
      const k = io(dv) * 0.999;
      P.lerp(e.clone().add(V(0, 0.15, -1.3)), k);
      K.lerp(e, sm(sp(dv, 0, 0.5)));
      fv = lp(fv, 56, k);
    }
    const s =
      (1 - sp(t, 2.47, 2.9)) * (t > 2.47 ? 1 : 0) * 0.55 +
      (t > 2.98 && t < 3.2 ? 0.22 * (1 - sp(t, 2.98, 3.2)) : 0) +
      PUFF(t) * 0.12;
    P.x += Math.sin(t * 91) * s;
    P.y += Math.sin(t * 77) * s;
    vc.position.copy(P);
    vc.fov = fv;
    vc.near = dv > 0.6 ? 0.05 : 0.5;
    vc.updateProjectionMatrix();
    vc.lookAt(K);
    const d = P.clone().sub(e).normalize();
    ey.forEach((o, i) => {
      o.position.copy(e).addScaledVector(d, 1.2);
      o.material.color.set(i ? '#ffffff' : my.eye.userData.c);
      const g2 = dv > 0 ? 0.12 * (1 - dv) : fl * 0.9;
      o.visible = g2 > 0.02;
      o.material.opacity = g2;
      o.scale.set((i ? 3 : 14) * (fl + 0.3), (i ? 1.6 : 1.2) * (fl + 0.3), 1);
    });
    main.clearRect(0, 0, W, H);
    const bk = Math.max(1 - sp(t, 0.05, 0.35), sp(t, CUT - 0.22, CUT - 0.03));
    if (bk > 0) {
      main.globalAlpha = bk;
      main.fillStyle = BG;
      main.fillRect(0, 0, W, H);
      main.globalAlpha = 1;
    }
  }

  /* ================= 後半: 操縦席 ================= */
  /* 六角形のタイル。1〜5枚のかたまりで入る。順番はだいたい中心から */
  function tiles() {
    HR = W / 33;
    const dx = HR * 1.5,
      dy = HR * Math.sqrt(3),
      L = [],
      N = Math.ceil(W / dx) + 1,
      K = Math.ceil(H / dy) + 1,
      at = {};
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= K; j++) {
        const x = i * dx - HR * 0.25,
          y = (j + (i % 2 ? 0.5 : 0)) * dy - HR * 0.2;
        at[i + ',' + j] = L.length;
        L.push({
          i,
          j,
          x,
          y,
          d: Math.hypot(x / W - 0.5, (y / H - 0.47) * 0.72) / 0.6,
          g: -1,
          r: rn(i * 37.3 + j * 11.9)
        });
      }
    let gi = 0;
    const nb = o =>
      (o.i % 2
        ? [
            [0, -1],
            [0, 1],
            [1, 0],
            [1, 1],
            [-1, 0],
            [-1, 1]
          ]
        : [
            [0, -1],
            [0, 1],
            [1, -1],
            [1, 0],
            [-1, -1],
            [-1, 0]
          ]
      )
        .map(([a, b]) => L[at[o.i + a + ',' + (o.j + b)]])
        .filter(Boolean);
    [...L]
      .sort((a, b) => a.r - b.r)
      .forEach(o => {
        if (o.g >= 0) return;
        gi++;
        const q = rn(gi * 3.1),
          n = q > 0.9 ? 5 : q > 0.72 ? 3 : q > 0.45 ? 2 : 1,
          late = rn(gi * 9.7) > 0.93 ? 0.45 : 0,
          tm = Math.max(2, 2.02 + o.d * 0.95 + (rn(gi * 5.3) - 0.5) * 0.5 + late),
          G = [o];
        let cur = o;
        o.g = gi;
        while (G.length < n) {
          const w = nb(cur).filter(z => z.g < 0);
          if (!w.length) break;
          cur = w[(rn(gi * 1.7 + G.length) * w.length) | 0];
          cur.g = gi;
          G.push(cur);
        }
        G.forEach((z, i) => {
          z.at = Math.min(LAY - 0.25, tm + i * 0.028);
          z.sx = (rn(gi * 2.2) - 0.5) * 0.16;
          z.sy = (rn(gi * 4.4) - 0.5) * 0.1;
          z.k = rn(gi * 7.7);
        });
      });
    TL = L;
  }
  const hex = (p, x, y, r) => {
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      p[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    p.closePath();
  };
  function size() {
    W = innerWidth;
    H = innerHeight;
    D = Math.min(1.5, devicePixelRatio || 1, Math.max(1, 1920 / W));
    tex.dispose();
    U = Math.min(W / 640, H / 360);
    for (const q of [c, off, mid]) {
      q.width = W * D;
      q.height = H * D;
    }
    for (const q of [main, og, mg]) q.setTransform(D, 0, 0, D, 0, 0);
    LW = low.width = 104;
    LH = low.height = 58;
    bl.width = 160;
    bl.height = 90;
    vc.aspect = W / H;
    tiles();
  }
  const poly = (p, s = 1, x = 0, y = 0) => {
    g.beginPath();
    p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * s, y + b * s));
    g.closePath();
  };
  const txt = (s, x, y, z, col, al = 'left', f = '"Dela Gothic One",sans-serif') => {
    g.font = z * U + 'px ' + f;
    g.textAlign = al;
    g.fillStyle = col;
    g.fillText(s, x, y);
  };
  /* ===== 射出路(3D) =====
     カメラは -z へ進む。出口の先には本物の街を先に描いておくので、開いた扉からそのまま見える */
  const TZ = 78,
    TW = 13,
    TH = 27,
    GZ = [-20, -38, -56],
    GO = LS0 + 4.35,
    XT = BX + 0.12;
  let tube = null;
  function mkTube() {
    const S3 = new T.Scene(),
      cm = new T.PerspectiveCamera(79, 16 / 9, 0.3, 400),
      L = [],
      B = [],
      C = [],
      gl = (l, c) => {
        const o = mesh(boxes(l), new T.MeshBasicMaterial({ color: c }), false);
        S3.add(o);
        return o;
      },
      z0 = 34,
      len = z0 + TZ,
      zc = (z0 - TZ) / 2;
    S3.fog = new T.Fog('#0b1016', 30, 210);
    S3.add(new T.HemisphereLight('#b6cbe0', '#3a3027', 0.75));
    /* 床・天井・壁 */
    L.push([TW * 2 + 4, 2, len, 0, -1, zc, '#2a323b'], [TW * 2 + 4, 2, len, 0, TH + 1, zc, '#1a2028']);
    L.push([TW * 2 + 4, TH + 4, 2, 0, TH / 2, z0, '#1c232b']);
    for (const q of [-1, 1]) {
      L.push(
        [2, TH, len, q * (TW + 1), TH / 2, zc, '#313b46'],
        [1.2, 3, len, q * (TW - 0.6), 1.5, zc, '#20272f'],
        [2.4, 2.4, len, q * (TW - 1), TH - 1, zc, '#262e37'],
        /* 足を乗せて走るレール */
        [2.2, 0.9, len, q * 3.4, 0.45, zc, '#59646f'],
        [0.7, 0.5, len, q * 5.6, 0.25, zc, '#171c22']
      );
      for (const y of [18.5, 20.2]) L.push([0.7, 0.7, len, q * (TW - 0.5), y, zc, y > 19 ? '#7d5a3a' : '#4d5a66']);
      C.push([0.35, 0.3, len, q * 5.6, 0.6, zc, '#fff'], [0.3, 0.45, len, q * (TW - 0.1), 11.5, zc, '#fff']);
    }
    for (let z = z0 - 4, i = 0; z > -TZ; z -= 8, i++) {
      /* 肋骨と、その間の壁板・天井灯 */
      const big = i % 4 === 0,
        w = big ? 2.4 : 1.4,
        k = big ? '#b3772c' : '#46525e';
      for (const q of [-1, 1]) {
        L.push([w, TH, w, q * (TW - w / 2 + 0.3), TH / 2, z, k]);
        L.push([0.5, 6.4, 5.2, q * (TW - 0.1), 7.2, z - 4, i % 3 ? '#3b4753' : '#4a4038']);
        L.push([0.4, 1.1, 3.6, q * (TW - 0.45), 14.6, z - 4, '#20272f']);
        B.push([1.1, 0.35, 4.6, q * 6.4, TH - 0.35, z - 4, '#fff']);
      }
      L.push([TW * 2, w, w, 0, TH - w / 2, z, k]);
      L.push([TW * 2, 0.16, 0.5, 0, 0.06, z, '#11161b']);
    }
    S3.add(mesh(boxes(L), undefined, false));
    gl(B, '#ffe1b0');
    const cy = gl(C, CY);
    /* 出口の縁の明かりと、外からの光 */
    const rim2 = gl(
      [
        [0.8, TH, 0.8, -TW + 0.4, TH / 2, -TZ + 0.4, '#fff'],
        [0.8, TH, 0.8, TW - 0.4, TH / 2, -TZ + 0.4, '#fff'],
        [TW * 2, 0.8, 0.8, 0, TH - 0.4, -TZ + 0.4, '#fff']
      ],
      '#fff0d2'
    );
    const halo = glow0('#ffdca6');
    halo.position.set(0, TH / 2, -TZ - 6);
    halo.scale.set(TW * 5, TH * 3, 1);
    S3.add(halo);
    const warm = [10, -26, -62].map((z, i) => {
      const o = new T.PointLight(i === 2 ? '#ffdfb0' : '#ffc889', 260, 70, 1.4);
      o.position.set(0, TH - 5, z);
      S3.add(o);
      return o;
    });
    const alarm = new T.PointLight('#ff5a3c', 0, 46, 1.4);
    S3.add(alarm);
    /* 隔壁: 左右に割れて壁の中へ入る */
    const gates = GZ.map((z, n) => {
      const hz = [],
        fr = [],
        P = [-1, 1].map(q => {
          const l = [
            [TW, TH - 2, 2.2, (q * TW) / 2, TH / 2 - 0.5, 0, '#38434f'],
            [TW * 0.62, 7, 0.7, q * TW * 0.56, 21, 1.2, '#4a5866'],
            [TW * 0.62, 7, 0.7, q * TW * 0.56, 5.4, 1.2, '#4a5866'],
            [1.6, TH - 3, 0.9, q * 1.1, TH / 2 - 0.5, 1.2, '#232b34'],
            [TW, 4.2, 0.8, (q * TW) / 2, 13.2, 1.25, '#e0a03a']
          ];
          for (let i = 0; i < 5; i++) l.push([0.9, 4.24, 0.84, q * (1.6 + i * 2.6), 13.2, 1.28, '#1b1f26', 1, 0, -0.5]);
          for (let i = 0; i < 4; i++) l.push([TW * 0.42, 0.4, 0.4, q * TW * 0.56, 3.4 + i * 1.3, 1.6, '#1a2129']);
          const o = mesh(boxes(l), undefined, false);
          o.position.z = z;
          S3.add(o);
          return o;
        });
      for (const q of [-1, 1]) {
        fr.push([1.6, TH, 4.4, q * (TW - 0.5), TH / 2, z, '#5b6875']);
        hz.push([0.5, 5, 0.6, q * (TW - 1.6), 17, z + 2.4, '#fff']);
      }
      fr.push([TW * 2, 1.8, 4.4, 0, TH - 0.6, z, '#5b6875']);
      S3.add(mesh(boxes(fr), undefined, false));
      return { P, lamp: gl(hz, '#ff5a3c') };
    });
    return { S3, cm, gates, halo, warm, alarm, cy, rim2 };
  }
  /* 進んだ距離。扉が全部開いてから一気に加速する */
  const runAt = b => {
    const t = cl((b - GO) / (XT - GO), 0, 3);
    return TZ * t * t;
  };
  /* over=true なら、描き終わった街の手前に重ねる */
  function drawTube(b, over) {
    const q = tube || (tube = mkTube()),
      x = runAt(b);
    if (x > TZ + 2) return;
    const sh = calm ? 0 : sp(b, GO, GO + 0.15) * 0.16,
      gk = calm ? 0 : GATE.reduce((a, y) => a + (b > y && b < y + 0.3 ? 1 - (b - y) / 0.3 : 0), 0) * 0.12;
    q.gates.forEach((o, i) => {
      const k = io(sp(b, GATE[i], GATE[i] + 0.34));
      o.P[0].position.x = -k * (TW + 1.5);
      o.P[1].position.x = k * (TW + 1.5);
      o.P[0].visible = o.P[1].visible = k < 1;
      o.lamp.material.color.set(b > GATE[i] ? CY : '#ff5a3c');
    });
    const nx = GATE.findIndex(y => b < y);
    q.alarm.intensity = nx < 0 ? 0 : 120 * (0.55 + 0.45 * Math.sin(b * 9));
    q.alarm.position.set(0, 20, (nx < 0 ? 0 : GZ[nx]) + 6);
    q.cy.material.color.set(CY).multiplyScalar(0.35 + 0.65 * sp(b, SY + 0.6, SY + 1.4));
    q.halo.material.opacity = 0.75 * (1 - sp(x, TZ * 0.1, TZ * 0.85));
    q.cm.aspect = innerWidth / innerHeight;
    q.cm.fov = over ? cam.fov : lp(62, 96, FPV.on ? 0.5 : 0.8);
    q.cm.updateProjectionMatrix();
    q.cm.position.set(Math.sin(b * 83) * (sh + gk), 13.6 + Math.sin(b * 1.9) * 0.05 + Math.cos(b * 97) * (sh + gk), -x);
    q.cm.rotation.set(home ? me.pitch : 0, home ? me.yaw - home.yaw : 0, 0, 'YXZ');
    q.S3.background = over ? null : Q0C;
    ren.autoClear = !over;
    if (over) ren.clearDepth();
    const u = ren.shadowMap.autoUpdate;
    ren.shadowMap.autoUpdate = false;
    ren.render(q.S3, q.cm);
    ren.shadowMap.autoUpdate = u;
    ren.autoClear = true;
  }
  const Q0C = new T.Color('#ffe9c6');
  const OUT = 1.5;
  function mark(t, m) {
    if (t < 0.15 || t > 2.35) return;
    const x = W / 2,
      y = H * 0.45,
      s = H * 0.25;
    const rr = out(sp(t, 0.15, 1)),
      ro = io(sp(t, OUT, OUT + 0.5));
    if (ro < 1) {
      g.strokeStyle = m.c;
      g.globalAlpha = 0.7;
      g.lineWidth = 1.4 * U;
      const a0 = -Math.PI / 2 + t * 0.5,
        L = rr * Math.PI * 1.5;
      g.beginPath();
      g.arc(x, y, s * (1.52 + ro * 0.12), a0 + L * ro, a0 + L);
      g.stroke();
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * 6.283 - t * 0.25,
          q = i % 6 ? 1.62 : 1.56;
        if (i / 48 > rr || i / 48 < ro) continue;
        g.beginPath();
        g.moveTo(x + Math.cos(a) * s * q, y + Math.sin(a) * s * q);
        g.lineTo(x + Math.cos(a) * s * 1.7, y + Math.sin(a) * s * 1.7);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    m.p.forEach((p, i) => {
      const d = 0.2 + i * 0.055,
        e0 = OUT + 0.04 + i * 0.045,
        tr = out(sp(t, d, d + 0.55)),
        f = out(sp(t, d + 0.38, d + 0.8)),
        w = out(sp(t, d + 0.5, d + 1)),
        of = io(sp(t, e0, e0 + 0.3)),
        ow = io(sp(t, e0 + 0.07, e0 + 0.38)),
        ol = inn(sp(t, e0 + 0.16, e0 + 0.5)),
        cx = p.reduce((a, q) => a + q[0], 0) / p.length,
        cy = p.reduce((a, q) => a + q[1], 0) / p.length;
      if (ol >= 1) return;
      const e = (1 - back(sp(t, d, d + 0.7))) * 0.9 + ol * 0.55,
        X = x + cx * e * s,
        Y = y + cy * e * s,
        P = s * 4;
      g.strokeStyle = of > 0 ? m.c : INK;
      g.lineWidth = 1.8 * U;
      if (f < 1 || of > 0) {
        g.setLineDash(of > 0 ? [P * (1 - ol) * 0.95, P] : [P * tr, P]);
        g.lineDashOffset = of > 0 ? -P * ol * 0.5 : 0;
        poly(p, s, X, Y);
        g.stroke();
        g.setLineDash([]);
        g.lineDashOffset = 0;
      }
      for (const [k, o, col] of [
        [f, ow, m.c],
        [w, of, i % 3 === 2 ? m.c : INK]
      ])
        if (k > 0 && o < 1) {
          g.save();
          poly(p, s, X, Y);
          g.clip();
          g.fillStyle = col;
          const B = s * 2.6;
          g.translate(x, y);
          g.rotate(-0.5);
          g.fillRect(-B + B * 2 * o, -B, Math.max(0, B * 2 * k - B * 2 * o), B * 2);
          g.restore();
        }
    });
    const a = sp(t, 0.75, 1.2);
    if (a > 0) {
      HX = Math.max(W * 0.09, ([...m.n].length * Math.min(38, 330 / [...m.n].length) * U) / 2 + W * 0.02);
      const q = out(sp(t, 0.75, 1.35)),
        z = io(sp(t, OUT, OUT + 0.42)),
        ch = [...m.n];
      g.save();
      g.beginPath();
      g.rect(0, H * 0.8, W, H * 0.2);
      g.clip();
      g.globalAlpha = a;
      ch.forEach((k, i) =>
        txt(
          k,
          W / 2 + (i - (ch.length - 1) / 2) * lp(2.1, 1, q) * Math.min(38, 330 / ch.length) * U,
          H * 0.93 + io(cl(z * 1.5 - i * 0.3)) * H * 0.16,
          Math.min(26, 300 / ch.length),
          INK,
          'center'
        )
      );
      g.restore();
      g.fillStyle = m.c;
      const lw = W * 0.2 * q * (1 - z);
      g.fillRect(W / 2 - HX - W * 0.2 * q, H * 0.9, lw, 2 * U);
      g.fillRect(W / 2 + HX + W * 0.2 * q - lw, H * 0.9, lw, 2 * U);
    }
  }
  /* 映像の3段階: off=本来 / mid=くっきり・白黒 / low=粗い・白黒・走査線 */
  function grade(b) {
    mg.globalCompositeOperation = 'source-over';
    mg.globalAlpha = 1;
    mg.drawImage(off, 0, 0, W, H);
    mg.globalCompositeOperation = 'saturation';
    mg.fillStyle = '#808080';
    mg.fillRect(0, 0, W, H);
    mg.globalCompositeOperation = 'multiply';
    mg.fillStyle = '#a3b3a4';
    mg.fillRect(0, 0, W, H);
    mg.globalCompositeOperation = 'source-over';
    lg.imageSmoothingEnabled = true;
    lg.drawImage(mid, 0, 0, LW, LH);
    lg.globalCompositeOperation = 'lighter';
    lg.globalAlpha = 0.75;
    lg.drawImage(mid, 0, 0, LW, LH);
    lg.globalAlpha = 1;
    lg.globalCompositeOperation = 'source-over';
    lg.globalAlpha = 0.1;
    for (let i = 0; i < 26; i++) {
      lg.fillStyle = i % 2 ? '#fff' : '#000';
      lg.fillRect(
        (rn(i + Math.floor(b * 18) * 0.37) * LW) | 0,
        (rn(i * 3 + Math.floor(b * 18) * 0.91) * LH) | 0,
        6 + rn(i) * 16,
        1
      );
    }
    lg.globalAlpha = 1;
  }
  function bloom(a) {
    bg.globalCompositeOperation = 'source-over';
    bg.drawImage(off, 0, 0, 160, 90);
    bg.globalCompositeOperation = 'multiply';
    bg.drawImage(bl, 0, 0);
    main.save();
    main.globalCompositeOperation = 'lighter';
    main.globalAlpha = a;
    main.drawImage(bl, 0, 0, W, H);
    main.restore();
  }
  const lowTo = (x = 0, y = 0) => {
    main.imageSmoothingEnabled = false;
    main.drawImage(low, x, y, W, H);
    main.imageSmoothingEnabled = true;
    main.fillStyle = 'rgba(0,0,0,.24)';
    for (let i = 0; i < H; i += 3 * U) main.fillRect(0, i, W, 1.2 * U);
  };
  function load(b) {
    const gp = 1 - sp(b, LAY + 0.1, LAY + 0.35) * 0.0,
      done = [];
    main.lineWidth = U;
    for (const q of TL) {
      const k = b - q.at;
      if (k < 0) continue;
      let a = 1,
        sh = 0;
      if (k < 0.05) {
        a = 0.34;
        sh = 1;
      } else if (k < 0.085 + q.k * 0.05) continue;
      else if (k < 0.17 + q.k * 0.09) {
        a = 0.55;
        sh = 0.22;
      } else if (q.k > 0.8 && k < 0.22 + q.k * 0.12) a = 0.12;
      else {
        done.push(q);
        continue;
      }
      main.save();
      main.beginPath();
      hex(main, q.x, q.y, HR * 0.95);
      main.clip();
      main.globalAlpha = a;
      main.imageSmoothingEnabled = false;
      main.drawImage(low, q.sx * W * sh, q.sy * H * sh, W, H);
      main.restore();
      if (k < 0.1) {
        main.globalAlpha = 0.55 * (1 - k / 0.1);
        main.strokeStyle = '#b9c4c8';
        main.beginPath();
        hex(main, q.x, q.y, HR * 0.9);
        main.stroke();
        main.globalAlpha = 1;
      }
    }
    if (done.length) {
      main.save();
      main.beginPath();
      for (const q of done) hex(main, q.x, q.y, HR * 0.955);
      main.clip();
      lowTo();
      main.restore();
    }
    /* 同期: 中心から2つの波。1つ目でくっきり、2つ目で色が入る */
    const w1 = sp(b, SY, SY + 0.85) * 1.5,
      w2 = sp(b, SY + 0.5, SY + 1.3) * 1.5;
    for (const [w, im, col] of [
      [w1, mid, '#dfe9e6'],
      [w2, off, m.c]
    ]) {
      if (w <= 0) continue;
      main.save();
      main.beginPath();
      let e = [];
      for (const q of TL) {
        const k = w - q.d - (q.r - 0.5) * 0.16;
        if (k > 0) {
          hex(main, q.x, q.y, HR * 1.03);
          if (k < 0.13) e.push([q, k / 0.13]);
        }
      }
      main.clip();
      main.drawImage(im, 0, 0, W, H);
      main.restore();
      for (const [q, k] of e) {
        main.globalAlpha = (1 - k) * 0.8;
        main.strokeStyle = col;
        main.lineWidth = 1.6 * U;
        main.beginPath();
        hex(main, q.x, q.y, HR * lp(0.5, 0.95, k));
        main.stroke();
        main.globalAlpha = (1 - k) * 0.2;
        main.fillStyle = col;
        main.fill();
        main.globalAlpha = 1;
      }
    }
  }
  function hud(b, m, fo) {
    const t = b - HS,
      L = b - LS0,
      o = out(sp(t, 2.95, 3.35)) * fo;
    if (o <= 0) return;
    const ld = io(sp(t, 3, 4.05)),
      v = sp(L, 4.35, 4.9),
      j = v * 3 * U;
    g.save();
    g.globalAlpha = o;
    g.translate(Math.sin(b * 91) * j, Math.sin(b * 77) * j);
    for (const q of [-1, 1]) {
      const R = H * 0.31;
      for (let k = 0; k < 3; k++) {
        const val = cl([ld, ld * 0.82 + Math.sin(t * 3) * 0.03, io(sp(t, 3.2, 4.25))][k]),
          a0 = q < 0 ? Math.PI * 0.72 : Math.PI * 0.28,
          dir = q < 0 ? 1 : -1,
          r = R - k * 9 * U + W * 0.06,
          X = W / 2 + q * W * 0.04;
        g.lineWidth = 5 * U;
        g.strokeStyle = '#ffffff22';
        g.beginPath();
        g.arc(X, H * 0.47, r, Math.min(a0, a0 + dir * 1.76), Math.max(a0, a0 + dir * 1.76));
        g.stroke();
        g.strokeStyle = k === 1 ? AM : m.c;
        const e = a0 + dir * 1.76 * val * o;
        g.beginPath();
        g.arc(X, H * 0.47, r, Math.min(a0, e), Math.max(a0, e));
        g.stroke();
      }
    }
    for (let i = 0; i < 14; i++) {
      const h = (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7 + t * 5))) * ld,
        h2 = Math.abs(Math.sin(i * 2.3 - t * 4)) * ld,
        y = H * 0.72 - i * H * 0.028;
      g.fillStyle = h > 0.8 ? AM : m.c;
      g.fillRect(W * 0.035, y, W * 0.1 * h, H * 0.015);
      g.fillRect(W * 0.965 - W * 0.1 * h2, y, W * 0.1 * h2, H * 0.015);
    }
    g.strokeStyle = m.c;
    g.lineWidth = 2 * U;
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const x = W * 0.36 + (i * W * 0.28) / 60,
        y = H * 0.13 + Math.sin(i * 0.5 + t * 9) * Math.sin(i * 0.13 + t * 2) * H * 0.035 * ld;
      g[i ? 'lineTo' : 'moveTo'](x, y);
    }
    g.stroke();
    const k = 1.9 - 0.9 * back(sp(t, 3.1, 3.7)),
      s = H * 0.075 * k;
    g.strokeStyle = INK;
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(W / 2, H * 0.47);
      g.rotate((i * Math.PI) / 2 + (1 - sp(t, 3.1, 3.7)) * 1.2);
      g.beginPath();
      g.moveTo(s, s * 0.45);
      g.lineTo(s, s);
      g.lineTo(s * 0.45, s);
      g.stroke();
      g.restore();
    }
    txt(String(Math.round(ld * 100)).padStart(3, '0'), W * 0.965, H * 0.2, 28, INK, 'right');
    txt('出力', W * 0.965, H * 0.25, 15, INK, 'right', 'sans-serif');
    for (let i = 0; i < 3; i++) {
      const a = GATE[i],
        on = b > a,
        go = L > 4.35,
        x = W / 2 + (i - 1) * W * 0.075,
        r = W * 0.025 * (on ? lp(1.35, 1, out(sp(b, a, a + 0.3))) : 1);
      g.strokeStyle = go ? CY : AM;
      g.lineWidth = 2 * U;
      g.beginPath();
      hex(g, x, H * 0.86, r);
      g.stroke();
      if (on) {
        g.fillStyle = go ? CY : AM;
        g.beginPath();
        hex(g, x, H * 0.86, r * 0.74);
        g.fill();
      }
    }
    g.restore();
    const f = sp(L, 4.32, 4.42) * (1 - sp(L, 5, 5.2));
    if (f > 0) {
      g.globalAlpha = f;
      txt('射出', W / 2, H * 0.52, lp(76, 54, out(sp(L, 4.32, 4.7))), INK, 'center');
      g.globalAlpha = 1;
    }
  }
  function cock(b) {
    g = main;
    g.clearRect(0, 0, W, H);
    const fo = 1 - sp(b, BX + 0.3, BX + 0.75);
    if (b < ARM) {
      g.fillStyle = BG;
      g.fillRect(0, 0, W, H);
      if (b > 1.95) {
        /* 起動中の映像も、同じ3Dの射出路を写して使う */
        drawTube(b, false);
        og.drawImage(ren.domElement, 0, 0, W, H);
        grade(b);
        load(b);
        if (b > SY + 0.9) bloom(0.3 * sp(b, SY + 0.9, SY + 1.3) * (1 - sp(b, SY + 1.3, ARM - 0.02)));
      }
    }
    const wh = sp(b, XT - 0.14, XT) * (1 - sp(b, XT, XT + 0.5));
    if (wh > 0) {
      g.globalAlpha = wh * 0.55;
      g.fillStyle = '#fff6e6';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
    if (fo > 0) {
      hud(b, m, fo);
    }
    mark(b, m);
    const f = sp(b, 1.18, 1.22) * (1 - sp(b, 1.22, 1.5));
    if (f > 0) {
      g.globalAlpha = f * 0.35;
      g.fillStyle = m.c;
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
  }
  /* ================= 音 ================= */
  const clunk = (v, f = 90) => {
      tone('square', f, f * 0.45, 0.12, 0.16 * v);
      hiss('lowpass', 1400, 120, 0.16, 0.4 * v);
    },
    servo = (a, b, d, v = 0.05) => {
      tone('sawtooth', a, b, d, v);
      hiss('bandpass', a * 6, b * 6, d, v * 0.9);
    },
    bigHit = v => {
      tone('sine', 95, 26, 0.6, 0.9 * v);
      hiss('lowpass', 1800, 70, 0.6, 0.7 * v);
      tone('square', 160, 40, 0.14, 0.2 * v);
    };
  const SA = [
    ...[0.25, 0.5, 0.72, 0.9, 1.05].map(t => [t, () => clunk(0.6, 140)]),
    [
      0.12,
      () => {
        tone('sawtooth', 58, 46, 2.3, 0.1);
        hiss('bandpass', 260, 180, 2.3, 0.16);
      }
    ],
    [2.46, () => bigHit(1)],
    [2.8, () => servo(210, 120, 0.2)],
    [
      2.98,
      () => {
        clunk(1.4, 70);
        hiss('highpass', 5200, 1800, 0.35, 0.3);
      }
    ],
    [
      3.28,
      () => {
        clunk(1, 110);
        servo(140, 260, 0.5);
      }
    ],
    [4.05, () => servo(260, 340, 0.2)],
    [4.4, () => servo(340, 240, 0.2)],
    [
      4.98,
      () => {
        hiss('lowpass', 1500, 200, 0.35, 0.7);
        tone('sine', 90, 40, 0.3, 0.5);
      }
    ],
    [
      5.3,
      () => {
        hiss('lowpass', 1300, 200, 0.22, 0.45);
        tone('sine', 80, 40, 0.2, 0.3);
      }
    ],
    [
      5.72,
      () => {
        tone('sine', 420, 1500, 0.3, 0.16);
        tone('triangle', 1500, 1500, 0.5, 0.06);
      }
    ],
    [5.98, () => servo(170, 230, 0.65, 0.06)],
    [6.9, () => servo(mv === 'barrel' ? 120 : 240, mv === 'barrel' ? 190 : 200, mv === 'barrel' ? 1.1 : 0.55, 0.07)],
    [7.5, () => clunk(mv === 'grip' || mv === 'ripple' ? 0.7 : 0.35, 170)],
    [8.1, () => servo(230, 160, 0.55, 0.05)],
    [8.75, () => hiss('bandpass', 200, 2600, 0.85, 0.5)]
  ]
    .sort((a, b) => a[0] - b[0])
    .map(([t, f]) => [t, f]);
  const SB = [
    [
      0.2,
      () => {
        hiss('bandpass', 500, 3800, 0.8, 0.22);
        tone('sine', 180, 720, 0.85, 0.12);
      }
    ],
    [
      1.18,
      () => {
        bigHit(0.6);
        tone('triangle', 1240, 1240, 0.6, 0.14);
        tone('triangle', 1860, 1860, 0.5, 0.08);
      }
    ],
    [
      1.52,
      () => {
        hiss('bandpass', 3600, 400, 0.5, 0.2);
        tone('sine', 760, 190, 0.45, 0.1);
      }
    ],
    ...[...Array(20)].map((_, i) => [
      2.02 + i * 0.086 + rn(i) * 0.05,
      () => {
        tone('square', 1500 + rn(i + 3) * 1700, 900, 0.03, 0.045);
        if (i % 4 === 0) hiss('highpass', 4000, 3000, 0.04, 0.12);
      }
    ]),
    [
      SY,
      () => {
        tone('sine', 140, 560, 1.1, 0.2);
        hiss('bandpass', 400, 3000, 1.1, 0.2);
      }
    ],
    [
      SY + 1.25,
      () => {
        tone('triangle', 880, 880, 0.3, 0.14);
        tone('triangle', 1320, 1320, 0.45, 0.12);
      }
    ],
    [5.6, () => servo(90, 330, 1.05, 0.07)],
    ...GATE.map((t, i) => [
      t,
      () => {
        clunk(1.5, 80 + i * 14);
        tone('square', 520 + i * 130, 520 + i * 130, 0.09, 0.12);
        hiss('lowpass', 900, 200, 0.3, 0.5);
      }
    ]),
    [
      LS0 + 4.35,
      () => {
        bigHit(1.5);
        tone('sawtooth', 70, 320, 0.9, 0.3);
        hiss('bandpass', 260, 3200, 1.1, 1);
      }
    ],
    [
      BX + 0.2,
      () => {
        hiss('highpass', 1200, 5200, 0.7, 0.6);
        tone('sine', 240, 60, 0.8, 0.4);
      }
    ]
  ]
    .sort((a, b) => a[0] - b[0])
    .map(([t, f]) => [t + CUT, f]);
  const EV = [...SA, ...SB];
  /* ================= 街へ飛び出す ================= */
  /* 開始位置の後ろの高い所から、建物に当たらない道を探す */
  /* 真後ろから、まっすぐ前へ。道が取れない時だけ真上から降りる */
  function route() {
    const s = launchRoute(home.p, home.yaw);
    if (s) return s;
    const h = home.p.clone();
    if (MP.zero) return h.addScaledVector(V(Math.sin(home.yaw), 0, Math.cos(home.yaw)), 20);
    return h.setY(h.y + cl(ceilAt(h, h.y, 4, 17) - h.y - 18, 0, 60));
  }
  /* 格納庫の姿勢から、自分の操作する姿勢へ戻す。腕と銃を見せ始める前に1度だけ */
  function ready() {
    rdy = true;
    if (sv) {
      for (const [o, x] of sv) o.rotation.copy(x);
      sv = null;
    }
    for (const r of parts().rigs) RIG.show(r, false);
    my.jets.forEach(o => (o.visible = true));
    scene.add(my.root, my.ham);
    skin(my, null);
    hm.side = 0;
    hm.guard = false;
  }
  function out3(b, dt) {
    if (!rdy) ready();
    if (!fly) fly = route();
    const k = sp(b, BX - 0.05, END - 0.12),
      z = k * (2 - k),
      o = me.pos.clone();
    me.pos.copy(fly).lerp(home.p, z);
    /* 高さは保ったまままっすぐ飛び、最後だけ着地に向けて下げる */
    me.pos.y = lerp(fly.y, home.p.y, sm(sp(k, 0.55, 1)));
    if (dt > 0) me.vel.copy(me.pos).sub(o).divideScalar(dt).clampLength(0, 215);
    me.ground = k >= 1 && !MP.zero;
    me.boost = b > GO && k < 0.93;
    me.jet = k > 0.6 && k < 1;
    me.tb = b > GO && k < 0.4 ? 0.2 : 0;
    time += dt;
    pose(my, me, dt, false, 0, 0);
    if (MP.zero) {
      me.th = (me.th || V()).set(-Math.sin(home.yaw), 0, -Math.cos(home.yaw));
      me.pw = k < 0.8 ? 1 : 0;
      BURN(my, me, dt);
    }
    camera(dt);
    /* 一人称ならそのまま。後ろからの視点なら、腕を下げてから機体の後ろへ引く */
    const w = 1 - sm(sp(b, BX + 0.75, BX + 1.5));
    if (w > 0 && !FPV.live()) {
      tmp.set(me.pos.x, me.pos.y + 15, me.pos.z).addScaledVector(camDir, 3);
      cam.position.lerp(tmp, w);
      my.root.visible = w < 0.55;
    }
    cam.fov = lerp(cam.fov, 96, w * (FPV.live() ? 0.5 : 0.8));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  /* ----- 前もって一度描いておく -----
     街の絵・影・射出路・自分の腕は、初めて描く時に準備で固まる。飛び出す瞬間に重ならないよう、
     出撃の最初の暗い間に1コマ1つずつ済ませる。描いた物は、すぐ上から格納庫で塗りつぶされる */
  let warmQ = [],
    warmK = '';
  const wcam = new T.PerspectiveCamera(75, 16 / 9, 1, 3000);
  function warmUp() {
    const k = [mapId, my.mech || me.mech, me.mech, ri.mech, net.on].join();
    if (k === warmK) return;
    warmK = k;
    const city = a => () => {
      const p = my.root.parent,
        q = [my.root.visible, op.root.visible],
        sp0 = sun.target.position.clone(),
        sp1 = sun.position.clone();
      scene.add(my.root);
      my.root.visible = true;
      if (net.on) op.root.visible = true;
      sun.target.position.copy(home.p);
      sun.position.copy(home.p).addScaledVector(sunDir, 420);
      sun.target.updateMatrixWorld();
      wcam.position.set(home.p.x, home.p.y + 20, home.p.z);
      wcam.rotation.set(-0.1, home.yaw + a, 0, 'YXZ');
      wcam.updateMatrixWorld();
      ren.render(scene, wcam);
      sun.target.position.copy(sp0);
      sun.position.copy(sp1);
      [my.root.visible, op.root.visible] = q;
      if (p) p.add(my.root);
    };
    warmQ = [
      () => COM.on && !NG.n && !MP.zero && navInit(),
      city(0),
      () => drawTube(ARM, false),
      () => ((tex.needsUpdate = true), ren.render(flat, fcam)),
      () => FPV.draw(0.01),
      city(PI * 0.5),
      city(PI),
      city(-PI * 0.5)
    ];
  }
  /* ================= 進行 ================= */
  let lone = false;
  const at = () => (quick2 ? CUT + 0.1 + T0 * 1.25 : T0);
  function start(sec, alone = false) {
    if (on) stop();
    lone = alone;
    if (!S) stage();
    on = true;
    T0 = 0;
    ei = 0;
    roll = null;
    fly = null;
    rdy = false;
    me.zj = false;
    quick2 = sec < FULL - 2;
    home = { p: me.pos.clone(), yaw: me.yaw };
    /* 選んだ機体の体がまだ組まれていなければ、ここで組む */ pose(my, me, 0.001, false, 0, 0);
    setup();
    size();
    c.style.display = 'block';
    document.body.classList.add('launch');
    warmUp();
    if (quick2) while (ei < EV.length && EV[ei][0] < CUT) ei++;
  }
  function stop() {
    if (!on) return;
    on = false;
    c.style.display = 'none';
    document.body.classList.remove('launch');
    main.clearRect(0, 0, W, H);
    if (sv) {
      for (const [o, x] of sv) o.rotation.copy(x);
      sv = null;
    }
    for (const r of parts().rigs) RIG.show(r, false);
    my.jets.forEach(o => (o.visible = true));
    hm.side = 0;
    hm.guard = false;
    hm.pos.set(0, 0, 0);
    if (my.bk && me.mech === 'drone') {
      my.bk.position.set(0, 5.55, 3.75);
      my.bk.rotation.y = 0;
    }
    if (my.root.parent === S) scene.add(my.root, my.ham);
    if (home) {
      me.pos.copy(home.p);
      me.vel.set(0, 0, 0);
      me.ground = !MP.zero;
      me.pw = 0;
      me.boost = me.jet = false;
      me.tb = 0;
      if (fly && fly.distanceTo(home.p) > 8 && (net.on || lone) && !MP.zero) {
        wave(tmp.copy(me.pos).setY(me.pos.y + 1), 24, '#ffe0b0');
        bump(0.8);
      }
    }
  }
  /* true を返した時は、いつもの更新や描画をしない */
  function tick(dt) {
    if (!on) return false;
    /* lone=的の練習。審判がいないので、最後まで流れたら自分で終わる */
    if (lone ? net.on || at() >= CUT + END : !net.on || ref.phase !== 'count') {
      stop();
      return false;
    }
    T0 += dt;
    const t = at();
    /* 射出路の中は、前の方だけ見回せる。街へ出るにつれて自由になる */
    const lim = lp(0.55, Math.PI, sp(t - CUT, XT, END - 0.4));
    if (lim < 3) {
      me.yaw = cl(me.yaw, home.yaw - lim, home.yaw + lim);
      me.pitch = cl(me.pitch, -0.4 - lim * 0.2, 0.4 + lim * 0.2);
    }
    while (ei < EV.length && EV[ei][0] <= t) {
      if (t - EV[ei][0] < 0.3) EV[ei][1]();
      ei++;
    }
    if (t < CUT) {
      if (my.root.parent !== S) S.add(my.root);
      mech(t, dt);
      return true;
    }
    if (t - CUT >= ARM) {
      out3(t - CUT, dt);
      document.body.classList.toggle('launch', t - CUT < END - 0.5);
    } else time += dt;
    return true;
  }
  function draw() {
    if (!on) return false;
    const t = at();
    if (warmQ.length && T0 > 0) warmQ.shift()();
    if (t < CUT) {
      stage3(t);
      ren.render(S, vc);
      return true;
    }
    cock(t - CUT);
    c.style.display = t - CUT < ARM ? 'block' : 'none';
    /* ここから先は、いつもの街の描画に射出路と計器を重ねる(over) */
    if (t - CUT >= ARM) return false;
    return true;
  }
  /* 腕の構え上げ。後ろからの視点の人は、街に出たら下げる */
  const rise = () => {
    const b = at() - CUT;
    return sm(sp(b, ARM + 0.1, ARM + 0.75)) * (FPV.on ? 1 : 1 - sm(sp(b, BX + 0.45, BX + 0.75)));
  };
  /* 射出路の中で、街が見える範囲 [x, y, 幅, 高さ](画面の左下から)。見えない間は []、外へ出たら null。
     街を画面全部に描くと重いので、出口の形だけ描く */
  const mV = V();
  function outlet() {
    const b = at() - CUT;
    if (!on || b < ARM || b > XT - 0.06) return null;
    if (!tube || b < GATE[GATE.length - 1]) return [];
    const q = tube.cm,
      B = [1, 1, -1, -1];
    q.position.set(0, 13.6, -runAt(b));
    q.rotation.set(me.pitch, me.yaw - home.yaw, 0, 'YXZ');
    q.updateMatrixWorld();
    for (const x of [-TW, TW])
      for (const y of [0, TH]) {
        mV.set(x, y, -TZ).applyMatrix4(q.matrixWorldInverse);
        if (mV.z > -1) return null;
        mV.applyMatrix4(q.projectionMatrix);
        B[0] = Math.min(B[0], mV.x);
        B[1] = Math.min(B[1], mV.y);
        B[2] = Math.max(B[2], mV.x);
        B[3] = Math.max(B[3], mV.y);
      }
    const e = 0.06,
      [x0, y0, x1, y1] = B.map((v, i) => cl((v + (i < 2 ? -e : e)) * 0.5 + 0.5, 0, 1));
    return [x0 * innerWidth, y0 * innerHeight, (x1 - x0) * innerWidth, (y1 - y0) * innerHeight];
  }
  let texN = 0;
  function over() {
    const b = at() - CUT;
    if (!on || b < ARM || b > END - 0.3) return;
    if (b < XT + 0.1) drawTube(b, true);
    if (b > BX + 0.78) return;
    /* 計器の絵を毎コマ送り直すのは重い。街へ出た後は3コマに1回だけ */
    if (b < XT || ++texN % 3 === 0) tex.needsUpdate = true;
    ren.autoClear = false;
    ren.render(flat, fcam);
    ren.autoClear = true;
  }
  addEventListener('resize', () => on && size());
  return {
    MK,
    FULL,
    SHORT,
    start,
    stop,
    tick,
    draw,
    over,
    outlet,
    rise,
    get on() {
      return on;
    },
    get out() {
      return !!fly;
    },
    get t() {
      return at();
    },
    set mv(v) {
      mv = v;
      roll = null;
    },
    get mv() {
      return mv;
    }
  };
})();
