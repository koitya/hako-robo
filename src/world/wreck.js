/* ===== 壊れるビル =====
   ビル1棟を、約10m四方・高さ1階ぶんの升目(セル)で持つ。重い攻撃が当たった所のセルが消えて、本当に穴があく。
   ・見た目: 残ったセルの外に出ている面だけを張り直す。無傷の間は壁4枚だけ
   ・当たり: 残ったセルを、階ごとに大きな箱へまとめ直して solids に入れ替える
   ・低いビル(low)は、4割こわすか足元を半分失うと丸ごと崩れ落ちる。高いビルは芯が残り、倒れない(射線切りと壁走りのため)
   ・爆発の場所は2人とも同じ値を受け取るので(popN と beam)、壊れ方も同じになる。運まかせの値は使わない
   ・ラウンドが始まるたびに新品へ戻す(wreckReset) */
const WR = {
  /* 当たった所から、この距離までのセルが消える */
  r: { rocket: 18, frag: 17, gl: 12, ms: 15, drone: 20, charge: 10, dango: 15 },
  /* チャージ砲が貫いて壊す長さ、低いビルが崩れ始める残りの割合、高いビルの芯の厚さ(外からのセル数) */
  deep: 60,
  fall: 0.68,
  core: 2
};
const wrHash = (a, b, c) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/* たくさんの箱を1つの形に。1箱24頂点(BXN 個の数)で、番号から後で消せる。
   一番長い向きの両端の面は、となりの箱とつながって見えないので省く */
const BXV = [
  [0, 0, 1, [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
  [0, 0, -1, [1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]],
  [1, 0, 0, [1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]],
  [-1, 0, 0, [-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]],
  [0, 1, 0, [-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]],
  [0, -1, 0, [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]
];
const BXN = 72;
function boxSet(L) {
  const P = new Float32Array(L.length * BXN),
    N = new Int8Array(L.length * BXN),
    C = new Float32Array(L.length * BXN),
    k = new T.Color();
  let o = 0;
  for (const [w, h, d, x, y, z, c] of L) {
    k.set(c);
    const lx = w > h && w >= d,
      ly = !lx && h >= d;
    for (const [nx, ny, nz, ...v] of BXV) {
      if (lx ? nx : ly ? ny : nz) continue;
      for (const e of [0, 1, 2, 0, 2, 3]) {
        P[o] = x + (v[e][0] * w) / 2;
        P[o + 1] = y + (v[e][1] * h) / 2;
        P[o + 2] = z + (v[e][2] * d) / 2;
        N[o] = nx * 127;
        N[o + 1] = ny * 127;
        N[o + 2] = nz * 127;
        C[o] = k.r;
        C[o + 1] = k.g;
        C[o + 2] = k.b;
        o += 3;
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('normal', new T.BufferAttribute(N, 3, true));
  g.setAttribute('color', new T.BufferAttribute(C, 3));
  return g;
}
/* ビルを1棟つくる。wall=窓の壁の材質、trim=飾りの箱 [w,h,d,x,y,z,色,[付いているセルの番号…],光るか] を返す関数 */
/* cuts=最初から空いている穴 [向き, ずれ, 幅, 底の高さ, 高さ]。向き x なら x の方向へ通り抜けられる。
   slick=屋上を四方へ下がる斜めの屋根にして、乗った機体を滑り落とす(collision.js の slideOff) */
function mkWreck(W, sol, { x, z, w, h, d, c, low, wall, trim, uv, cuts = [], slick }) {
  const nx = Math.max(3, Math.round(w / 10.5)),
    nz = Math.max(3, Math.round(d / 10.5)),
    ny = Math.max(2, Math.round(h / 9)),
    b = {
      x,
      z,
      w,
      h,
      d,
      low,
      n: [nx, ny, nz],
      c: [w / nx, h / ny, d / nz],
      x0: x - w / 2,
      z0: z - d / 2,
      s: new Uint8Array(nx * ny * nz).fill(1),
      left: nx * ny * nz,
      hurt: false,
      down: false,
      uv,
      col: new T.Color(c),
      cut: cuts.length > 0,
      sl: slick ? { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, k: SLICK.k } : null,
      id: (i, j, k) => (j * nz + k) * nx + i
    };
  for (const [ax, o, W0, y0, H] of cuts)
    for (let j = 0; j < ny; j++)
      for (let l = 0; l < nz; l++)
        for (let i = 0; i < nx; i++) {
          const y = (j + 0.5) * b.c[1],
            t = ax === 'x' ? (l + 0.5) * b.c[2] - d / 2 : (i + 0.5) * b.c[0] - w / 2;
          if (y > y0 && y < y0 + H && Math.abs(t - o) < W0 / 2) b.s[b.id(i, j, l)] = 0;
        }
  /* s0=新品の形、full=新品のセルの数 */
  b.s0 = b.s.slice();
  b.left = b.full = b.s.reduce((a, v) => a + v, 0);
  b.box0 = b.box = wreckBoxes(b);
  sol.push(...b.box0);
  b.o = mesh(new T.BufferGeometry(), wall);
  W.add(b.o);
  const L = trim(b),
    A = L.filter(q => !q[8]),
    B = L.filter(q => q[8]);
  b.t = [
    [A, new T.MeshLambertMaterial({ vertexColors: true })],
    [B, new T.MeshBasicMaterial({ vertexColors: true })]
  ]
    .filter(q => q[0].length)
    .map(([l, m], i) => {
      const o = mesh(boxSet(l), m, !i);
      /* 薄い飾りの影は見えないので描かない */
      o.castShadow = false;
      W.add(o);
      return { o, l, p0: o.geometry.attributes.position.array.slice(), off: new Uint8Array(l.length) };
    });
  wreckSkin(b);
  return b;
}
/* 残ったセルの、外に出ている面を張る */
function wreckSkin(b) {
  const [nx, ny, nz] = b.n,
    [cx, cy, cz] = b.c,
    P = [],
    N = [],
    U = [],
    C = [],
    k = b.col,
    s = b.s,
    at = (i, j, l) => i >= 0 && j >= 0 && l >= 0 && i < nx && j < ny && l < nz && s[b.id(i, j, l)],
    top = k.clone().lerp(new T.Color('#fff'), 0.25),
    quad = (a, n, uvs, r, g, l) => {
      for (const e of [0, 1, 2, 0, 2, 3]) {
        P.push(...a[e]);
        N.push(...n);
        U.push(...uvs[e]);
        C.push(r, g, l);
      }
    },
    /* 窓のない、白い所 */
    W4 = [
      [0.006, 0.02],
      [0.006, 0.02],
      [0.006, 0.02],
      [0.006, 0.02]
    ],
    o = b.uv,
    V1 = (y => y)(Math.max(1, Math.round(b.h / 9)) / 8),
    X = i => b.x0 + i * cx,
    Y = j => j * cy,
    Z = l => b.z0 + l * cz,
    /* 側面。t0〜t1 は壁に沿った 0〜1 */
    side = (f, i0, i1, j0, j1, e, out, kk) => {
      const [dx, dz] = f,
        L = dx ? b.d : b.w,
        u = Math.max(1, Math.round(L / 8)) / 8,
        pt = (t, y) => (dx ? [e, y, b.z0 + t * L] : [b.x0 + t * L, y, e]),
        fl = dx > 0 || dz < 0,
        [a, c] = fl ? [i1, i0] : [i0, i1],
        q = [pt(a, j0), pt(c, j0), pt(c, j1), pt(a, j1)],
        uu = t => o + (fl ? 1 - t : t) * u;
      quad(
        q,
        [dx, 0, dz],
        out
          ? [
              [uu(a), o + (j0 / b.h) * V1],
              [uu(c), o + (j0 / b.h) * V1],
              [uu(c), o + (j1 / b.h) * V1],
              [uu(a), o + (j1 / b.h) * V1]
            ]
          : W4,
        ...kk
      );
    },
    K = [k.r, k.g, k.b];
  /* 滑る屋根: 四方のふちから中へ向かって高くなる */
  const RH = (i, l) => (b.sl ? Math.min(i * cx, (nx - i) * cx, l * cz, (nz - l) * cz) * b.sl.k : 0),
    roof = (i, l) => {
      const q = [
          [X(i), b.h + RH(i, l + 1), Z(l + 1)],
          [X(i + 1), b.h + RH(i + 1, l + 1), Z(l + 1)],
          [X(i + 1), b.h + RH(i + 1, l), Z(l)],
          [X(i), b.h + RH(i, l), Z(l)]
        ],
        n = V(...q[2])
          .sub(V(...q[0]))
          .cross(V(...q[3]).sub(V(...q[1])))
          .normalize();
      quad(q, n.toArray(), W4, ...(b.sl ? SLICK.c : [top.r, top.g, top.b]));
    };
  if (!b.hurt && !b.cut) {
    for (const [f, e] of [
      [[1, 0], b.x0 + b.w],
      [[-1, 0], b.x0],
      [[0, 1], b.z0 + b.d],
      [[0, -1], b.z0]
    ])
      side(f, 0, 1, 0, b.h, e, true, K);
    if (b.sl) for (let l = 0; l < nz; l++) for (let i = 0; i < nx; i++) roof(i, l);
    else
      quad(
        [
          [X(0), b.h, Z(nz)],
          [X(nx), b.h, Z(nz)],
          [X(nx), b.h, Z(0)],
          [X(0), b.h, Z(0)]
        ],
        [0, 1, 0],
        W4,
        top.r,
        top.g,
        top.b
      );
  } else
    for (let j = 0; j < ny; j++)
      for (let l = 0; l < nz; l++)
        for (let i = 0; i < nx; i++) {
          if (!s[b.id(i, j, l)]) continue;
          /* 中の断面: 打ちっぱなしのコンクリート。升ごとに少し明るさを変える */
          const q = 0.34 + wrHash(i, j, l) * 0.16,
            I = [q, q * 0.95, q * 0.88];
          for (const [dx, dz] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ]) {
            if (at(i + dx, j, l + dz)) continue;
            const out = dx > 0 ? i === nx - 1 : dx < 0 ? i === 0 : dz > 0 ? l === nz - 1 : l === 0,
              n = dx ? l : i,
              m = dx ? nz : nx;
            side(
              [dx, dz],
              n / m,
              (n + 1) / m,
              Y(j),
              Y(j + 1),
              dx ? X(i + (dx > 0 ? 1 : 0)) : Z(l + (dz > 0 ? 1 : 0)),
              out,
              out ? K : I
            );
          }
          if (j === ny - 1) roof(i, l);
          else if (!at(i, j + 1, l)) {
            const t = [q * 1.35, q * 1.3, q * 1.2];
            quad(
              [
                [X(i), Y(j + 1), Z(l + 1)],
                [X(i + 1), Y(j + 1), Z(l + 1)],
                [X(i + 1), Y(j + 1), Z(l)],
                [X(i), Y(j + 1), Z(l)]
              ],
              [0, 1, 0],
              W4,
              ...t
            );
          }
          if (j && !at(i, j - 1, l))
            quad(
              [
                [X(i), Y(j), Z(l)],
                [X(i + 1), Y(j), Z(l)],
                [X(i + 1), Y(j), Z(l + 1)],
                [X(i), Y(j), Z(l + 1)]
              ],
              [0, -1, 0],
              W4,
              q * 0.7,
              q * 0.68,
              q * 0.64
            );
        }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  b.o.geometry.dispose();
  b.o.geometry = g;
  /* 飾り: 付いていたセルが消えた物を畳む */
  for (const t of b.t) {
    const a = t.o.geometry.attributes.position;
    let ch = false;
    t.l.forEach((q, n) => {
      const off = q[7].some(e => !s[e]) ? 1 : 0;
      if (off === t.off[n]) return;
      t.off[n] = off;
      ch = true;
      if (off) a.array.fill(0, n * BXN, n * BXN + BXN);
      else a.array.set(t.p0.subarray(n * BXN, n * BXN + BXN), n * BXN);
    });
    if (ch) a.needsUpdate = true;
  }
}
/* 残ったセルを箱にまとめる: 階ごとに長方形へ分け、上下で同じ形が続く階はつなぐ */
function wreckBoxes(b) {
  const [nx, ny, nz] = b.n,
    [cx, cy, cz] = b.c,
    out = [];
  let run = [],
    key = '';
  for (let j = 0; j <= ny; j++) {
    let L = [];
    if (j < ny) {
      const u = new Uint8Array(nx * nz);
      for (let l = 0; l < nz; l++)
        for (let i = 0; i < nx; i++) {
          if (u[l * nx + i] || !b.s[b.id(i, j, l)]) continue;
          let a = i,
            e = l;
          while (a + 1 < nx && !u[l * nx + a + 1] && b.s[b.id(a + 1, j, l)]) a++;
          grow: while (e + 1 < nz) {
            for (let q = i; q <= a; q++) if (u[(e + 1) * nx + q] || !b.s[b.id(q, j, e + 1)]) break grow;
            e++;
          }
          for (let r = l; r <= e; r++) for (let q = i; q <= a; q++) u[r * nx + q] = 1;
          L.push([i, a + 1, l, e + 1]);
        }
    }
    const k = j < ny ? L.join('/') : '-';
    if (k === key && j < ny) continue;
    for (const q of run) {
      q.h = j * cy;
      if (j === ny && b.sl) q.sl = b.sl;
    }
    key = k;
    run = L.map(([a, c, l, e]) => {
      const q = { x0: b.x0 + a * cx, x1: b.x0 + c * cx, z0: b.z0 + l * cz, z1: b.z0 + e * cz, h: 0 };
      if (j) q.y0 = j * cy;
      out.push(q);
      return q;
    });
  }
  /* 屋根のふくらみ。弾を止めるだけ */
  if (b.sl) {
    const m = Math.min(b.w, b.d) / 4;
    out.push({
      x0: b.x0 + m,
      x1: b.x0 + b.w - m,
      z0: b.z0 + m,
      z1: b.z0 + b.d - m,
      y0: b.h,
      h: b.h + m * b.sl.k,
      nf: 1
    });
  }
  return out;
}
function wreckSolid(b, L) {
  const S = new Set([...b.box, ...b.box0]);
  let n = 0;
  for (const q of solids) if (!S.has(q)) solids[n++] = q;
  solids.length = n;
  solids.push(...L);
  b.box = L;
}
/* ----- がれき ----- */
const wrRub = (() => {
  const N = 220,
    o = new T.InstancedMesh(
      new T.DodecahedronGeometry(1, 0).scale(1, 0.72, 0.86),
      new T.MeshLambertMaterial({ color: '#fff', flatShading: true }),
      N
    ),
    a = Array.from({ length: N }, () => ({ t: 0, p: V(), v: V(), r: V(), w: V(), s: 1 })),
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    s = V();
  o.castShadow = true;
  o.frustumCulled = false;
  o.count = 0;
  o.setColorAt(0, new T.Color('#fff'));
  scene.add(o);
  let n = 0;
  return {
    put(p, v, z, c) {
      const g = a[(n = (n + 1) % N)];
      g.t = 2.6 + R() * 1.6;
      g.p.copy(p);
      g.v.copy(v);
      g.s = z;
      g.r.set(R() * 6, R() * 6, R() * 6);
      g.w.copy(rv(7));
      o.setColorAt(n, c);
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
      o.count = N;
    },
    clear() {
      for (const g of a) g.t = 0;
    },
    tick(dt) {
      if (!o.count) return;
      let on = 0;
      a.forEach((g, i) => {
        if (g.t > 0) {
          on++;
          g.t -= dt;
          g.v.y -= 95 * dt;
          g.p.addScaledVector(g.v, dt);
          const f = floorAt(g.p.x, g.p.z, g.p.y + 2) + g.s * 0.5;
          if (g.p.y < f) {
            g.p.y = f;
            g.v.y = Math.abs(g.v.y) * 0.24;
            g.v.x *= 0.55;
            g.v.z *= 0.55;
            g.w.multiplyScalar(0.5);
          }
          g.r.addScaledVector(g.w, dt);
        }
        const z = g.t > 0 ? g.s * Math.min(1, g.t * 2.2) : 0;
        o.setMatrixAt(i, m.compose(g.p, q.setFromEuler(e.set(g.r.x, g.r.y, g.r.z)), s.setScalar(z)));
      });
      o.instanceMatrix.needsUpdate = true;
      if (!on) o.count = 0;
    }
  };
})();
const wrFall = [];
/* 壊す側(撃った人。COM の弾は部屋主)だけが決めて、相手へ同じ値を送る */
function wreckBy(k, p, d = null) {
  if (!WR.r[k]) return;
  const q = V(...p.toArray().map(v => Math.round(v * 100) / 100)),
    e = d && V(...d.toArray().map(v => Math.round(v * 1000) / 1000));
  if (wreckHit(q, WR.r[k], e, WR.deep) + horiHit(k, q)) send({ t: 'bk', k, p: q.toArray(), d: e ? e.toArray() : 0 });
}
/* p から d の向きへ len の長さ、半径 r のセルを壊す */
function wreckHit(p, r, d = null, len = 0) {
  const L = WORLD[mapId].wreck;
  if (!L) return 0;
  let all = 0;
  if (!d) len = 0;
  const e = d ? p.clone().addScaledVector(d, len) : p,
    c = V();
  for (const b of L) {
    if (b.down) continue;
    const m = r + 2;
    if (
      Math.max(p.x, e.x) < b.x0 - m ||
      Math.min(p.x, e.x) > b.x0 + b.w + m ||
      Math.max(p.z, e.z) < b.z0 - m ||
      Math.min(p.z, e.z) > b.z0 + b.d + m ||
      Math.min(p.y, e.y) > b.h + m
    )
      continue;
    const [nx, ny, nz] = b.n,
      [cx, cy, cz] = b.c,
      G = [];
    let near = null,
      nd = 1e9;
    const lo = (v, o, s, n) => clamp(Math.floor((v - o) / s), 0, n - 1),
      i0 = lo(Math.min(p.x, e.x) - m, b.x0, cx, nx),
      i1 = lo(Math.max(p.x, e.x) + m, b.x0, cx, nx),
      j0 = lo(Math.min(p.y, e.y) - m, 0, cy, ny),
      j1 = lo(Math.max(p.y, e.y) + m, 0, cy, ny),
      l0 = lo(Math.min(p.z, e.z) - m, b.z0, cz, nz),
      l1 = lo(Math.max(p.z, e.z) + m, b.z0, cz, nz);
    for (let j = j0; j <= j1; j++)
      for (let l = l0; l <= l1; l++)
        for (let i = i0; i <= i1; i++) {
          const n = b.id(i, j, l);
          if (!b.s[n]) continue;
          /* 高いビルの芯は壊れない */
          if (!b.low && Math.min(i, nx - 1 - i, l, nz - 1 - l) >= WR.core) continue;
          c.set(b.x0 + (i + 0.5) * cx, (j + 0.5) * cy, b.z0 + (l + 0.5) * cz);
          const t = d ? clamp(tmp.copy(c).sub(p).dot(d), 0, len) : 0,
            q = tmp
              .copy(p)
              .addScaledVector(d || c, t)
              .distanceTo(c),
            /* ふちをでこぼこに */
            v = q + wrHash(i, j, l) * 4 - 1;
          if (v < r) G.push(n);
          else if (q < nd) {
            nd = q;
            near = n;
          }
        }
    if (!G.length && near !== null && nd < r + 4) G.push(near);
    if (!G.length) continue;
    all += G.length;
    wreckCut(b, G, p);
  }
  return all;
}
function wreckCut(b, G, p) {
  const [nx, ny, nz] = b.n;
  for (const n of G) b.s[n] = 0;
  b.left -= G.length;
  b.hurt = true;
  /* 支えのなくなった小さな塊も落とす */
  const lose = b.low ? wreckLoose(b) : [];
  for (const n of lose) b.s[n] = 0;
  b.left -= lose.length;
  let base = 0;
  for (let n = 0; n < nx * nz; n++) base += b.s[n];
  wreckDust(b, G, p, false);
  if (lose.length) wreckDust(b, lose, null, false);
  if (b.low && (b.left < b.full * WR.fall || base < nx * nz * 0.5)) return wreckDown(b);
  wreckSkin(b);
  wreckSolid(b, wreckBoxes(b));
}
/* 地面につながっていないセル */
function wreckLoose(b) {
  const [nx, ny, nz] = b.n,
    u = new Uint8Array(b.s.length),
    Q = [];
  for (let n = 0; n < nx * nz; n++)
    if (b.s[n]) {
      u[n] = 1;
      Q.push(n);
    }
  while (Q.length) {
    const n = Q.pop(),
      i = n % nx,
      l = ((n / nx) | 0) % nz,
      j = (n / (nx * nz)) | 0;
    for (const [a, c, e] of [
      [i + 1, j, l],
      [i - 1, j, l],
      [i, j + 1, l],
      [i, j - 1, l],
      [i, j, l + 1],
      [i, j, l - 1]
    ]) {
      if (a < 0 || c < 0 || e < 0 || a >= nx || c >= ny || e >= nz) continue;
      const q = b.id(a, c, e);
      if (b.s[q] && !u[q]) {
        u[q] = 1;
        Q.push(q);
      }
    }
  }
  const o = [];
  for (let n = 0; n < b.s.length; n++) if (b.s[n] && !u[n]) o.push(n);
  return o;
}
/* 破片と土煙。p=当たった所(そこから外へ飛ぶ) */
function wreckDust(b, G, p, big) {
  const [nx, , nz] = b.n,
    [cx, cy, cz] = b.c,
    c = V(),
    k = V(),
    step = Math.max(1, Math.ceil(G.length / 34)),
    grey = new T.Color('#8f8a82');
  for (let a = 0; a < G.length; a += step) {
    const n = G[a],
      i = n % nx,
      l = ((n / nx) | 0) % nz,
      j = (n / (nx * nz)) | 0;
    c.set(b.x0 + (i + 0.5) * cx, (j + 0.5) * cy, b.z0 + (l + 0.5) * cz);
    for (let e = 0; e < 2; e++) {
      k.copy(p || c).sub(c);
      if (!p || k.lengthSq() < 1) k.copy(rv(1));
      k.normalize().multiplyScalar(p ? 26 + R() * 34 : 8);
      k.add(rv(12));
      k.y = p ? 8 + R() * 26 : -R() * 14;
      wrRub.put(tmp.copy(c).add(rv(4)), k, 1.1 + R() * 2.4, e ? b.col : grey);
    }
    if (a % (step * 2) === 0)
      emit(puffs, c, rv(p ? 16 : 24), 0.9 + R() * 0.8, 4, big ? 4.5 : 4, '#d8cfc0', '#8f8a84', 4, 1.6);
  }
  const q = p || c;
  from(q, 520, n => {
    hiss('lowpass', 900, 120, 0.55, 0.75 * n);
    tone('sine', 74, 30, 0.5, 0.7 * n);
    for (let e = 0; e < 4; e++)
      setTimeout(() => hiss('bandpass', 500 + R() * 900, 200, 0.09, 0.35 * n), 120 + e * 90 + R() * 60);
  });
}
/* 低いビルが崩れ落ちる: 見た目は地面へ沈め、当たりはすぐに低いがれきへ変える */
function wreckDown(b) {
  const [nx, ny, nz] = b.n;
  wreckSkin(b);
  const g = new T.Group(),
    G = [];
  for (const o of [b.o, ...b.t.map(t => t.o)]) {
    const m = new T.Mesh(o.geometry.clone(), o.material);
    m.castShadow = o.castShadow;
    m.receiveShadow = true;
    m.position.set(-b.x, 0, -b.z);
    g.add(m);
  }
  g.position.set(b.x, 0, b.z);
  WORLD[mapId].g.add(g);
  /* 傾く向きは、足元が多く消えた側 */
  let ax = 0,
    az = 0;
  for (let n = 0; n < nx * nz; n++)
    if (!b.s[n]) {
      ax += (n % nx) / (nx - 1) - 0.5;
      az += ((n / nx) | 0) / (nz - 1) - 0.5;
    }
  const l = Math.hypot(ax, az) || 1;
  wrFall.push({ g, t: 0, b, ax: ax / l, az: az / l, id: mapId });
  for (let n = 0; n < b.s.length; n++) {
    const j = (n / (nx * nz)) | 0,
      keep = !j && b.s[n] && wrHash(n, 3, 7) < 0.62;
    if (b.s[n] && !keep) G.push(n);
    b.s[n] = keep ? 1 : 0;
  }
  b.down = true;
  wreckSkin(b);
  wreckSolid(b, wreckBoxes(b));
  wreckDust(b, G, null, true);
  const c = V(b.x, 4, b.z);
  wave(c, Math.max(b.w, b.d) * 1.1, '#e8dccb');
  from(c, 700, n => {
    tone('sine', 62, 22, 2.0, 1.1 * n);
    hiss('lowpass', 700, 80, 2.2, 1.1 * n);
    for (let e = 0; e < 12; e++)
      setTimeout(
        () => {
          hiss('bandpass', 300 + R() * 900, 140, 0.16, 0.55 * n);
          tone('square', 70 + R() * 40, 34, 0.12, 0.3 * n);
        },
        e * 110 + R() * 70
      );
  });
  const near = c.distanceTo(me.pos);
  if (near < 320) bump(1.8 * (1 - near / 320));
}
function wreckTick(dt) {
  treeTick(dt);
  wrRub.tick(dt);
  for (let i = wrFall.length - 1; i >= 0; i--) {
    const f = wrFall[i],
      b = f.b;
    f.t += dt;
    const e = f.t / 1.5,
      q = e * e;
    f.g.position.set(b.x + Math.sin(f.t * 47) * 0.5, -q * (b.h + 6), b.z + Math.cos(f.t * 41) * 0.5);
    f.g.rotation.set(f.az * q * 0.24, 0, -f.ax * q * 0.24);
    if (R() < dt * 60) {
      const s = R() < 0.5 ? 1 : -1,
        u = R() - 0.5;
      tmp.set(b.x + (R() < 0.5 ? (s * b.w) / 2 : u * b.w), 2, b.z + (R() < 0.5 ? (s * b.d) / 2 : u * b.d));
      emit(puffs, tmp, V(tmp.x - b.x, 10, tmp.z - b.z).multiplyScalar(0.7), 1.2, 4, 5.5, '#d8cfc0', '#8f8a84', 2, 1.8);
    }
    if (f.t > 1.5 || f.id !== mapId) {
      f.g.removeFromParent();
      for (const m of f.g.children) m.geometry.dispose();
      wrFall.splice(i, 1);
    }
  }
}
/* 全部のビルを新品に戻す */
function wreckReset() {
  horiReset();
  wrRub.clear();
  for (const f of wrFall) f.t = 9;
  for (const b of WORLD[mapId].wreck || []) {
    if (!b.hurt) continue;
    b.s.set(b.s0);
    b.left = b.full;
    b.hurt = b.down = false;
    wreckSkin(b);
    wreckSolid(b, b.box0);
  }
}
