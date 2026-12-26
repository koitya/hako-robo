/* 機体工房のデータ: 骨、部品、読み込みの検査、お手本。
   座標は前が +z、上が +y、機体の左が +x。腕と脚の部品は、その骨の真ん中を原点にして骨に沿わせて置く */
const BONES = [
  ['head', '頭'],
  ['torso', '胴'],
  ['hips', '腰'],
  ['uarm', '上腕'],
  ['farm', '前腕と手'],
  ['thigh', '太もも'],
  ['shin', 'すね'],
  ['foot', '足']
];
const LIMB = ['uarm', 'farm', 'thigh', 'shin', 'foot'];
const JOINTS = {
  neck: '首',
  waist: '腰と胴の間',
  shoulder: '肩',
  elbow: 'ひじ',
  wrist: '手首',
  hip: '股',
  knee: 'ひざ',
  ankle: '足首'
};
const J0 = {
  neck: [0, 15.9, 0.35],
  waist: [0, 11.2, 0],
  shoulder: [3.1, 14.3, 0],
  elbow: [4, 11, -0.3],
  wrist: [4.1, 7.9, 0.75],
  hip: [1.75, 10, 0],
  knee: [2.3, 6.2, 0.95],
  ankle: [2.75, 1.7, -0.55]
};
/* 動かすと一緒に動く、先の関節 */
const TAIL = {
  hip: ['waist', 'neck', 'shoulder', 'elbow', 'wrist'],
  waist: ['neck', 'shoulder', 'elbow', 'wrist'],
  shoulder: ['elbow', 'wrist'],
  elbow: ['wrist'],
  wrist: [],
  neck: [],
  knee: [],
  ankle: []
};
const QUAL = { paint: '塗装', metal: '金属', matte: 'つや消し', glow: '光る', glass: 'ガラス' };
/* 部品の種類。s は大きさ(曲面と手は倍率) */
const TYPES = {
  curve: {
    n: '曲面',
    s: [1, 1, 1],
    x: {
      ax: 'z',
      bul: 0.45,
      S: [
        [1.8, 0, 0, 0.1, 0.1, 2],
        [1.0, 0, 0, 0.6, 0.5, 2.2],
        [-0.2, 0, 0, 0.8, 0.65, 2.2],
        [-1.6, 0, 0.1, 0.45, 0.4, 2],
        [-2.8, 0, 0.3, 0.06, 0.06, 2]
      ]
    }
  },
  box: { n: '箱', s: [1.6, 1.6, 1.6], x: { bv: 0.15, tx: 1, tz: 1, sh: 0 } },
  cyl: { n: '筒', s: [1.2, 1.8, 1.2], x: { tp: 1 } },
  cone: { n: '円すい', of: 'cyl', s: [1.2, 1.8, 1.2], x: { tp: 0 } },
  ball: { n: '球', s: [1.4, 1.4, 1.4], x: {} },
  ring: { n: '輪', s: [1.6, 1.6, 1.6], x: { tk: 0.15 } },
  nozzle: { n: '噴射口', s: [1, 1.1, 1], x: {} },
  pipe: {
    n: 'パイプ',
    s: [1, 1, 1],
    x: {
      tk: 0.14,
      P: [
        [0, 1.2, 0],
        [0.6, 0.4, 0.4],
        [0.6, -0.5, 0.4],
        [0, -1.2, 0]
      ]
    }
  },
  lamp: { n: 'ライト', of: 'box', s: [0.9, 0.18, 0.18], c: '#ffb84a', q: 'glow', x: { bv: 0.05, tx: 1, tz: 1, sh: 0 } },
  hand: { n: '手', s: [1, 1, 1], c: '#2a2d35', q: 'matte', x: {} }
};
const PMAX = 220;

/* ===== 骨の位置 ===== */
const v3 = a => V(...a);
function segM(a, b) {
  const y = v3(a).sub(v3(b)).normalize(),
    x = V(1, 0, 0).addScaledVector(y, -y.x).normalize(),
    z = x.clone().cross(y);
  return new T.Matrix4().makeBasis(x, y, z).setPosition(v3(a).add(v3(b)).multiplyScalar(0.5));
}
const BSEG = { uarm: ['shoulder', 'elbow'], farm: ['elbow', 'wrist'], thigh: ['hip', 'knee'], shin: ['knee', 'ankle'] };
/* 骨の行列。腕と脚は、元の長さより伸ばすと部品も骨に沿って伸びる */
function boneM(b, J) {
  const T1 = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
  if (BSEG[b]) {
    const [p, q] = BSEG[b],
      k = v3(J[p]).distanceTo(v3(J[q])) / v3(J0[p]).distanceTo(v3(J0[q]));
    return segM(J[p], J[q]).multiply(new T.Matrix4().makeScale(1, k, 1));
  }
  if (b === 'foot') return T1(J.ankle[0], J.ankle[1] - J0.ankle[1], J.ankle[2] - J0.ankle[2]);
  const j = { head: 'neck', torso: 'waist', hips: 'hip' }[b];
  return T1(0, J[j][1] - J0[j][1], J[j][2] - J0[j][2]);
}

/* ===== 検査。人からもらったデータも、必ずここを通す ===== */
const fnum = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.round(clamp(v, a, b) * 1000) / 1000 : d);
const fvec = (v, a, b, d) => (Array.isArray(v) ? d.map((q, i) => fnum(v[i], a, b, q)) : [...d]);
const fcol = (c, d) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : d);
function cleanPart(p) {
  if (!p || typeof p !== 'object' || !Object.hasOwn(TYPES, p.t) || TYPES[p.t].of) return null;
  const D = TYPES[p.t],
    o = {
      n: String(p.n || D.n).slice(0, 16),
      t: p.t,
      b: BONES.some(b => b[0] === p.b) ? p.b : 'torso',
      m: ['both', 'L', 'R'].includes(p.m) ? p.m : 'both',
      p: fvec(p.p, -40, 40, [0, 0, 0]),
      r: fvec(p.r, -360, 360, [0, 0, 0]),
      s: fvec(p.s, 0.02, 40, D.s),
      c: fcol(p.c, D.c || '#8a4038'),
      q: Object.hasOwn(QUAL, p.q) ? p.q : D.q || 'paint'
    };
  /* かご(kobo-shape.js) */
  const g = KAGO.clean(p.g);
  if (g) o.g = g;
  if (p.t === 'curve') {
    if (!Array.isArray(p.S) || p.S.length < 2) return null;
    o.ax = p.ax === 'y' ? 'y' : 'z';
    o.bul = fnum(p.bul, 0, 1, 0.45);
    o.S = p.S.slice(0, 24).map(q => fvec(q, -40, 40, [0, 0, 0, 0.5, 0.5, 2]));
    for (const q of o.S) {
      q[3] = Math.max(0.02, q[3]);
      q[4] = Math.max(0.02, q[4]);
      q[5] = clamp(q[5], 1.2, 6);
    }
    if (Array.isArray(p.bn))
      o.bn = p.bn
        .slice(0, 6)
        .map(q => [fnum(q && q[0], 0, 0.98, 0.5), fnum(q && q[1], 0.002, 0.3, 0.01), fcol(q && q[2], '#2a2b30')]);
  }
  if (p.t === 'box') {
    o.bv = fnum(p.bv, 0.01, 1, 0.15);
    o.tx = fnum(p.tx, 0.02, 2, 1);
    o.tz = fnum(p.tz, 0.02, 2, 1);
    o.sh = fnum(p.sh, -10, 10, 0);
  }
  if (p.t === 'cyl') o.tp = fnum(p.tp, 0, 2, 1);
  if (p.t === 'ring') o.tk = fnum(p.tk, 0.02, 1, 0.15);
  if (p.t === 'pipe') {
    if (!Array.isArray(p.P) || p.P.length < 2) return null;
    o.tk = fnum(p.tk, 0.02, 2, 0.14);
    o.P = p.P.slice(0, 16).map(q => fvec(q, -40, 40, [0, 0, 0]));
  }
  return o;
}
function cleanMech(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.parts)) return null;
  const j = {};
  for (const k in J0) j[k] = fvec(d.j && d.j[k], -40, 40, J0[k]);
  return {
    v: 2,
    name: String(d.name || '名無し').slice(0, 16),
    j,
    parts: d.parts.slice(0, PMAX).map(cleanPart).filter(Boolean)
  };
}

/* ===== お手本 ===== */
const HAND = { t: 'hand', n: '手', b: 'farm', p: [0, -2.45, 0], s: [1.08, 1.08, 1.08] };
const blank = () => cleanMech({ name: '新しい機体', parts: [HAND] });
/* 急襲型の形(前のエディタで決めた物) */
const RAID_SHAPE = {
  e: {
    head: { y: -0.37 },
    foot: { d: { 3: [-0.153, -0.076, 0.044, -0.076, 0.044], 4: [-0.234, 0, -0.082, 0, -0.082] } },
    thigh: {
      d: {
        0: [0.407, -0.546, 0, 0.207, 0],
        1: [0.158, -0.437, -0.312, 0.17, 0.312],
        2: [-0.362, -0.283, -0.103, -0.018, 0.103],
        3: [0.049, -0.323, 0.018, -0.054, 0.018]
      }
    },
    shin: {
      d: { 0: [0.231, -0.27, 0.004, 0, 0], 1: [0.146, -0.103, -0.006, 0.103, -0.006], 2: [0.218, -0.003, 0, -0.003, 0] }
    },
    chest: {
      d: {
        0: [-0.346, 0, 0.148, 0, 0],
        1: [-1.024, 0, -0.43, 0.491, 0.722],
        2: [-1.536, 0, -0.809, -0.394, 0.809],
        3: [-0.191, 0, 0, -0.251, 0]
      }
    },
    shoulder: {
      d: {
        0: [-0.891, 0.339, 0.067, 0, 0],
        2: [-0.219, -0.16, 0, 0.16, 0],
        3: [-0.043, -0.145, 0, 0.145, 0],
        5: [1.397, 0.713, -0.43, 0, 0]
      }
    },
    waistF: {
      d: {
        0: [0.219, 0, 0.018, 0.479, 0.018],
        1: [-0.052, 0, 0, -0.136, 0],
        2: [0.15, 0, 0, -0.064, 0],
        3: [0.028, 0, 0.306, 0, 0]
      }
    },
    cannon: { x: -0.57 },
    waistS: {
      d: {
        0: [2.218, -1.173, -0.115, 0, 0],
        1: [0.644, 0, -0.132, 0, 0.132],
        2: [-0.315, 0, -0.104, 0, 0.527],
        3: [-0.669, 0.029, -0.501, 0.029, 0.097],
        4: [-1.228, -0.309, -0.35, 0, 0]
      },
      x: 0.04
    },
    crest: { d: { 3: [0.149, 0, -0.249, 0, 0] } },
    ridge: {
      d: { 0: [-1.03, 0, 0.507, 0, 0], 2: [-0.161, 0, 0.097, 0.429, 0.097], 3: [-0.031, 0, 0, 0.389, 0] },
      y: -0.59
    },
    uparm: { d: { 0: [0.687, 0.132, 0, -0.132, 0] } },
    forearm: { d: { 2: [0.671, -0.163, 0, -0.163, 0] } },
    knee: {
      d: {
        0: [0.761, 0.021, -0.464, 0, 0],
        1: [0.624, 0.055, 0, 0.317, 0],
        2: [0.608, 0.053, 0.085, 0.172, 0.085],
        3: [0.388, 0, 0.005, 0, 0.005]
      }
    }
  },
  c: ['#59302c', '#e2d6bb', '#7f8a8c', '#ffb84a']
};
/* 急襲型を部品に分ける。前のエディタの手直し(v1)があれば、重ねてから分ける */
function fromRaid(v1 = RAID_SHAPE) {
  const C0 = ['#8a4038', '#e2d6bb', '#7f8a8c', '#ffb84a'],
    c = C0.map((q, i) => fcol(v1 && Array.isArray(v1.c) && v1.c[i], q)),
    e = {};
  for (const k in (v1 && v1.e) || {}) {
    const q = v1.e[k];
    if (!q || typeof q !== 'object') continue;
    const o = (e[k] = {});
    for (const f of 'klwh') if (q[f] !== undefined) o[f] = fnum(q[f], 0.1, 4, 1);
    for (const f of 'xyz') if (q[f] !== undefined) o[f] = fnum(q[f], -10, 10, 0);
    if (q.r !== undefined) o.r = fnum(q.r, 0, 1, 0.45);
    if (q.d && typeof q.d === 'object') {
      o.d = {};
      for (const i in q.d) if (/^\d$/.test(i)) o.d[i] = fvec(q.d[i], -20, 20, [0, 0, 0, 0, 0]);
    }
  }
  const D = { e, c };
  RIGX.raid = D;
  RIGX.raidReg = {};
  window.RAID_BARE = false;
  const root = MODEL.raid(),
    reg = RIGX.raidReg.list,
    parts = [],
    DK = '#2a2b30',
    F = new T.Matrix4().makeScale(-1, 1, 1);
  root.updateMatrixWorld(true);
  const NAME = {
    head: ['head', '頭'],
    crest: ['head', 'とさか'],
    socket: ['head', '目のふち'],
    chest: ['torso', '胸'],
    belly: ['torso', '腹'],
    ridge: ['torso', '中央の峰'],
    collar: ['torso', '襟'],
    vent0: ['torso', '吸気口1'],
    vent1: ['torso', '吸気口2'],
    vent2: ['torso', '吸気口3'],
    shoulder: ['torso', '肩'],
    shoulderK: ['torso', '肩の飾り'],
    booster: ['torso', '加速器'],
    fin: ['torso', '加速器の羽'],
    pelvis: ['hips', '腰'],
    waistF: ['hips', '前の装甲'],
    waistS: ['hips', '横の装甲'],
    uparm: ['uarm', '二の腕'],
    forearm: ['farm', '前腕'],
    forearmK: ['farm', '腕の飾り'],
    cannon: ['farm', '砲'],
    thigh: ['thigh', '太もも'],
    shin: ['shin', 'すね'],
    knee: ['shin', 'ひざの峰'],
    foot: ['foot', '足'],
    sole: ['foot', '靴底']
  };
  const MID = ['head', 'crest', 'chest', 'belly', 'ridge', 'pelvis', 'waistF'];
  const put = (o, b, M) => {
    const p = V(),
      q = new T.Quaternion(),
      s = V();
    boneM(b, J0).invert().multiply(M).decompose(p, q, s);
    const r = new T.Euler().setFromQuaternion(q);
    parts.push({ ...o, b, p: p.toArray(), r: [r.x, r.y, r.z].map(a => (a * 180) / PI), s: o.s || s.toArray() });
  };
  const uneven = id => !!(e[id + '+'] || e[id + '-']);
  for (const o of reg) {
    const [b, n] = NAME[o.id];
    if (o.s < 0 && !uneven(o.id)) continue;
    const E = MODEL.raidE(D, o.id, o.s),
      S = MODEL.raidS(o.S, E, 1),
      M = o.o.matrixWorld.clone();
    if (o.s < 0) M.premultiply(F).multiply(F);
    put(
      {
        t: 'curve',
        n,
        m: MID.includes(o.id) ? 'L' : uneven(o.id) ? (o.s > 0 ? 'L' : 'R') : 'both',
        ax: o.ax,
        bul: E.r ?? 0.45,
        S,
        c: o.m.c,
        q: o.m.c === DK ? 'matte' : 'paint',
        bn: o.bands.map(([a, w, k]) => [a, w, k ? k.c : DK])
      },
      b,
      M
    );
  }
  /* 曲面でない部品。on=親の部品(手直しで動いた分もついていく) */
  const at = (x, y, z, rx = 0, ry = 0, rz = 0) =>
      new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z),
    on = (id, s, M) =>
      reg
        .find(o => o.id === id && o.s === s)
        .f[1].matrixWorld.clone()
        .multiply(M);
  const eq = (o, b, M, s) => put({ m: 'both', q: 'matte', c: DK, ...o, s }, b, M);
  eq({ t: 'cyl', n: '首', tp: 0.8, m: 'L' }, 'head', at(0, 15.95, 0.35), [1.5, 0.6, 1.5]);
  eq(
    {
      t: 'curve',
      n: '目',
      ax: 'z',
      c: c[3],
      q: 'glow',
      S: [
        [1.25, 0.09, -0.05, 0.03, 0.03, 2],
        [0.95, 0.2, 0, 0.16, 0.06, 2],
        [0.4, 0.33, 0.1, 0.15, 0.07, 2],
        [0, 0.36, 0.16, 0.04, 0.03, 2]
      ]
    },
    'head',
    on('head', 1, at(0.4, 16.62, 0.5)),
    [1, 1, 1]
  );
  for (let i = 0; i < 5; i++)
    eq(
      {
        t: 'ring',
        n: '腹の輪' + (i + 1),
        tk: 0.17,
        m: 'L',
        q: i % 2 ? 'metal' : 'matte',
        c: i % 2 ? '#8b9099' : '#17181c'
      },
      'torso',
      at(0, 11.2 + i * 0.3, 0),
      [2.3, 2.3, 2.3]
    );
  for (let i = 0; i < 3; i++)
    eq(
      { t: 'box', n: '胸の光' + (i + 1), c: c[3], q: 'glow', bv: 0.02 },
      'torso',
      on('chest', 1, at(1.88 - i * 0.03, 14.13 - i * 0.42, 1.75, 0, -0.36)),
      [0.2, 0.05, 0.9]
    );
  eq(
    {
      t: 'pipe',
      n: '腹のホース',
      tk: 0.15,
      c: '#17181c',
      P: [
        [0.8, 12.9, 1.3],
        [1.45, 12.1, 1.15],
        [1.2, 11.3, 0.7]
      ]
    },
    'torso',
    at(0, 0, 0),
    [1, 1, 1]
  );
  eq({ t: 'nozzle', n: '背中の噴射口' }, 'torso', at(0.75, 12.75, -1.9, 0.55), [1.1, 1.1, 1.1]);
  eq({ t: 'box', n: '加速器の留め具', bv: 0.1 }, 'torso', at(1.3, 14.6, -2.1), [0.5, 0.7, 1.6]);
  eq({ t: 'nozzle', n: '加速器の噴射口' }, 'torso', on('booster', 1, at(0, -3.4, 0)), [1.36, 1.2, 1.36]);
  for (const x of [1, -1])
    eq({ t: 'nozzle', n: 'すその噴射口' }, 'shin', on('shin', 1, at(x * 0.55, -2.2, -1.75, 0.5)), [0.9, 1, 0.9]);
  eq({ t: 'cyl', n: '砲口', tp: 1, c: '#17181c' }, 'farm', on('cannon', 1, at(0, -3.02, 0)), [0.8, 0.1, 0.8]);
  parts.push(HAND);
  return cleanMech({ name: '急襲型', parts });
}
/* 貼り付けた文字やファイルから機体を取り出す */
function parseMech(t) {
  t = String(t).slice(0, 2e6);
  const i = t.indexOf('{');
  if (i < 0) return null;
  let d;
  try {
    d = JSON.parse(t.slice(i, t.lastIndexOf('}') + 1));
  } catch {
    return null;
  }
  if (d && d.parts) return cleanMech(d);
  if (d && d.e && d.c) return fromRaid(d);
  return null;
}
