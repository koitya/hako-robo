/* ===== 複数マップの土台。地面の起伏(GH)と、マップごとの建物・空・重力を入れ替える ===== */
const GS = 8,
  GN1 = 101,
  GH = { on: false, h: null, top: 0, u: null, fl: 0, ce: 0 };
/* 升目(±400)の外は、地形の式をそのまま使う */
const surfH = (x, z) => {
  if (GH.f && (x < -399 || x > 399 || z < -399 || z > 399)) return GH.f(x, z);
  const u = clamp((x + 400) / GS, 0, GN1 - 1.001),
    v = clamp((z + 400) / GS, 0, GN1 - 1.001),
    i = u | 0,
    j = v | 0,
    a = u - i,
    b = v - j,
    h = GH.h,
    k = j * GN1 + i;
  return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + GN1] * (1 - a) + h[k + GN1 + 1] * a) * b;
};
/* 地下の升: 0=なし 1=屋根つき 2=吹き抜け */
const maskAt = (x, z) => (GH.u ? GH.u[clamp(((z + 400) / 8) | 0, 0, 99) * 100 + clamp(((x + 400) / 8) | 0, 0, 99)] : 0);
const groundH = (x, z, y = 1e9) => {
  if (!GH.on) return 0;
  const m = maskAt(x, z);
  if (m === 2) return GH.fl;
  const s = surfH(x, z);
  return m === 1 && y < (GH.ce + s) / 2 ? GH.fl : s;
};
function castG(o, d, max) {
  const top = GH.top;
  let t = 0;
  if (o.y > top) {
    if (d.y >= 0) return max;
    t = (o.y - top) / -d.y;
    if (t >= max) return max;
  } else if (o.y - groundH(o.x, o.z, o.y) < 0.4) t = Math.min(1.5, max);
  let p = t;
  for (let n = 0; n < 500; n++) {
    const y = o.y + d.y * t,
      X = o.x + d.x * t,
      Z = o.z + d.z * t,
      g = y - groundH(X, Z, y);
    if (g < -0.25) {
      let a = p,
        b = t;
      for (let k = 0; k < 7; k++) {
        const m = (a + b) / 2,
          q = o.y + d.y * m;
        if (q < groundH(o.x + d.x * m, o.z + d.z * m, q)) b = m;
        else a = m;
      }
      return b;
    }
    if (t >= max || (d.y >= 0 && y > top)) return max;
    p = t;
    t = Math.min(max, t + clamp(g * 0.6, 1.5, GH.u && y < GH.ce + 20 ? 14 : 30));
  }
  return max;
}
/* 地下を掘る: 升の種類を決め、壁・床・天井の見た目と当たりを作る */
function dig(W, sol, h, O) {
  const u = new Uint8Array(1e4),
    { fl, ce } = O,
    H = (i, j) => h[clamp(j, 0, 100) * GN1 + clamp(i, 0, 100)],
    mn = (i, j) => Math.min(H(i, j), H(i + 1, j), H(i, j + 1), H(i + 1, j + 1)),
    mx = (i, j) => Math.max(H(i, j), H(i + 1, j), H(i, j + 1), H(i + 1, j + 1));
  for (const [L, v] of [
    [O.cov, 1],
    [O.hole, 2]
  ])
    for (const [a, b, c, d] of L)
      for (const s of [-1, 1]) {
        const x0 = s > 0 ? a : -b,
          x1 = s > 0 ? b : -a,
          z0 = s > 0 ? c : -d,
          z1 = s > 0 ? d : -c;
        for (let j = (z0 + 400) / 8; j < (z1 + 400) / 8; j++)
          for (let i = (x0 + 400) / 8; i < (x1 + 400) / 8; i++)
            if (i >= 0 && j >= 0 && i < 100 && j < 100) {
              if (mx(i, j) < fl + 4) continue;
              u[j * 100 + i] = v === 2 || mn(i, j) < ce + (O.flat ? 0 : 12) ? 2 : 1;
            }
      }
  const rects = (f, lim = 99) => {
      const o = [],
        k = new Uint8Array(1e4);
      for (let j = 0; j < 100; j++)
        for (let i = 0; i < 100; i++) {
          const v = f(i, j);
          if (v === null || k[j * 100 + i]) continue;
          let w = 1,
            d = 1;
          while (i + w < 100 && w < lim && !k[j * 100 + i + w] && f(i + w, j) === v) w++;
          for (; j + d < 100 && d < lim; d++) {
            let ok = true;
            for (let q = 0; q < w; q++)
              if (k[(j + d) * 100 + i + q] || f(i + q, j + d) !== v) {
                ok = false;
                break;
              }
            if (!ok) break;
          }
          for (let e = 0; e < d; e++) for (let q = 0; q < w; q++) k[(j + e) * 100 + i + q] = 1;
          o.push([i * 8 - 400, (i + w) * 8 - 400, j * 8 - 400, (j + d) * 8 - 400, v, i, j, w, d]);
        }
      return o;
    },
    M = (i, j) => (i < 0 || j < 0 || i > 99 || j > 99 ? 0 : u[j * 100 + i]);
  const bx = [],
    hv = O.flat ? 99 : 3;
  for (const [a, b, c, d] of rects((i, j) => (M(i, j) ? 1 : null)))
    bx.push([b - a, 1, d - c, (a + b) / 2, fl - 0.5, (c + d) / 2, O.floor]);
  for (const [a, b, c, d] of rects((i, j) => (M(i, j) === 1 ? 1 : null)))
    bx.push([b - a, 1.5, d - c, (a + b) / 2, ce + 0.75, (c + d) / 2, O.roof]);
  for (const [a, b, c, d, , i, j, w, e] of rects((i, j) => (M(i, j) === 1 ? 1 : null), hv)) {
    let m = 1e9;
    for (let q = 0; q < e; q++) for (let p = 0; p < w; p++) m = Math.min(m, mn(i + p, j + q));
    sol.push({ x0: a, x1: b, z0: c, z1: d, y0: ce, h: m - 0.2, roof: 1 });
  }
  for (const [a, b, c, d, v] of rects((i, j) => {
    if (M(i, j)) return null;
    let t = null;
    for (const [p, q] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const m = M(i + p, j + q);
      if (m) t = Math.max(t ?? -1e9, m === 2 ? Math.floor(mn(i, j) * 2) / 2 : Math.min(ce + 1, mn(i, j)));
    }
    return t === null || t < fl + 3 ? null : t;
  }))
    sol.push({ x0: a, x1: b, z0: c, z1: d, y0: fl - 2, h: v });
  /* 壁の面 */ const P = [],
    q4 = (x0, z0, x1, z1, lo, a, b) => {
      if (a <= lo + 0.1 && b <= lo + 0.1) return;
      P.push(x0, lo, z0, x1, lo, z1, x1, b, z1, x0, lo, z0, x1, b, z1, x0, a, z0);
    };
  for (let j = 0; j < 100; j++)
    for (let i = 0; i < 100; i++) {
      const m = M(i, j);
      if (!m) continue;
      const X = i * 8 - 400,
        Z = j * 8 - 400;
      for (const [p, q, a, b] of [
        [1, 0, [1, 1], [1, 0]],
        [-1, 0, [0, 0], [0, 1]],
        [0, 1, [0, 1], [1, 1]],
        [0, -1, [1, 0], [0, 0]]
      ]) {
        const t = M(i + p, j + q);
        if (t === m || t === 2) continue;
        const ha = H(i + a[0], j + a[1]),
          hb = H(i + b[0], j + b[1]),
          x0 = X + a[0] * 8,
          z0 = Z + a[1] * 8,
          x1 = X + b[0] * 8,
          z1 = Z + b[1] * 8;
        if (!t) q4(x0, z0, x1, z1, fl, m === 2 ? ha : Math.min(ce, ha), m === 2 ? hb : Math.min(ce, hb));
        else if (m === 2) q4(x0, z0, x1, z1, ce, ha, hb);
      }
    }
  if (!bx.length) return u;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  W.add(
    mesh(
      fuse([
        [g, O.wall],
        [boxes(bx), 0]
      ]),
      new T.MeshLambertMaterial({ vertexColors: true, map: grimeTex(true), side: T.DoubleSide })
    )
  );
  return u;
}
/* 昇降機 */
function mkLift(W, sol, lifts, x, z, w, lo, hi, c = '#ffc83d') {
  const g = new T.Group();
  g.add(
    mesh(
      boxes([
        [w, 1.6, w, 0, -0.9, 0, '#59606b'],
        [w + 0.3, 0.9, 1.6, 0, -0.4, w / 2 - 0.8, c],
        [w + 0.3, 0.9, 1.6, 0, -0.4, -w / 2 + 0.8, c],
        [1.6, 0.9, w, w / 2 - 0.8, -0.4, 0, c],
        [1.6, 0.9, w, -w / 2 + 0.8, -0.4, 0, c],
        [w * 0.5, 0.3, 2, 0, 0.05, 0, '#e9dccb'],
        [2, 0.3, w * 0.5, 0, 0.05, 0, '#e9dccb']
      ])
    )
  );
  g.add(
    mesh(
      boxes([
        [w + 0.6, 0.5, 0.5, 0, -1.4, w / 2, '#7dffd0'],
        [w + 0.6, 0.5, 0.5, 0, -1.4, -w / 2, '#7dffd0']
      ]),
      new T.MeshBasicMaterial({ color: '#7dffd0' }),
      false
    )
  );
  g.position.set(x, lo, z);
  W.add(g);
  const b = { x0: x - w / 2, x1: x + w / 2, z0: z - w / 2, z1: z + w / 2, y0: lo - 2 || 0.01, h: lo };
  sol.push(b);
  lifts.push({ b, o: g, x, z, lo, hi, y: lo, t: 0, w: 0 });
}
/* 部品をまとめる: [ジオメトリ,色]。色は関数なら高さごと */
function fuse(gs) {
  const P = [],
    N = [],
    C = [],
    U = [],
    k = new T.Color();
  for (const [g0, c] of gs) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    g.computeVertexNormals();
    const p = g.attributes.position,
      n = g.attributes.normal,
      q = g.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        a = Math.abs(n.getX(i)),
        b = Math.abs(n.getY(i)),
        e = Math.abs(n.getZ(i));
      P.push(x, y, z);
      N.push(n.getX(i), n.getY(i), n.getZ(i));
      if (q) C.push(q.getX(i), q.getY(i), q.getZ(i));
      else {
        k.set(typeof c === 'function' ? c(y) : c);
        C.push(k.r, k.g, k.b);
      }
      if (b > a && b > e) U.push(x / 46, z / 46);
      else if (a > e) U.push(z / 46, y / 46);
      else U.push(x / 46, y / 46);
    }
  }
  const g = new T.BufferGeometry();
  for (const [n, a, s] of [
    ['position', P, 3],
    ['normal', N, 3],
    ['color', C, 3],
    ['uv', U, 2]
  ])
    g.setAttribute(n, new T.Float32BufferAttribute(a, s));
  return g;
}
/* 絵の濃淡を、そのまま表面のでこぼことして光らせる(形は増えないので軽い)。k=深さ */
/* 遅いPCでは切る(main.js の fine)。そのPCでは次に開いた時も切ったまま */
const DET = { off: false };
try {
  DET.off = localStorage.getItem('hako-det') === '0';
} catch {}
const detOff = () => {
  DET.off = true;
  try {
    localStorage.setItem('hako-det', '0');
  } catch {}
  scene.traverse(o => {
    if (o.material)
      for (const m of [].concat(o.material))
        if (m.bumpMap) {
          m.bumpMap = null;
          m.needsUpdate = true;
        }
  });
  for (const k in RIG.X.mats)
    if (RIG.X.mats[k].envMap) {
      RIG.X.mats[k].envMap = null;
      RIG.X.mats[k].needsUpdate = true;
    }
};
const detail = (m, k) => {
  if (!DET.off) m.bumpMap = m.map;
  m.bumpScale = k;
  return m;
};
const grimeTex = grid =>
  canvas(512, 512, g => {
    g.fillStyle = '#f4f2ef';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) {
      const x = rnd() * 512,
        y = rnd() * 512,
        q = 20 + rnd() * 70,
        a = g.createRadialGradient(x, y, 0, x, y, q);
      a.addColorStop(0, 'rgba(70,62,54,.2)');
      a.addColorStop(1, 'rgba(60,54,46,0)');
      g.fillStyle = a;
      g.fillRect(x - q, y - q, q * 2, q * 2);
    }
    for (let i = 0; i < 120; i++) {
      const x = rnd() * 512,
        y = rnd() * 512,
        l = 30 + rnd() * 120,
        q = g.createLinearGradient(0, y, 0, y + l);
      q.addColorStop(0, 'rgba(60,46,36,.2)');
      q.addColorStop(1, 'rgba(60,46,36,0)');
      g.fillStyle = q;
      g.fillRect(x, y, 1 + rnd() * 6, l);
    }
    if (!grid) {
      g.strokeStyle = 'rgba(50,34,26,.3)';
      for (let i = 0; i < 26; i++) {
        let x = rnd() * 512,
          y = rnd() * 512;
        g.lineWidth = 1 + rnd() * 2.5;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 7; k++) {
          x += 14 + rnd() * 16;
          y += (rnd() - 0.5) * 14;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      return;
    }
    g.strokeStyle = 'rgba(40,36,34,.35)';
    g.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      g.strokeRect(i * 128, -9, 128, 530);
      g.strokeRect(-9, i * 128, 530, 128);
    }
  });
/* 地形と建物を作る道具。全部、中心で点対称に2つずつ置く */
function mapKit(W, sol, f0, col, tex, rep, O) {
  const f = (x, z) => Math.max(O.fl, f0(x, z)),
    lifts = [];
  const h = new Float32Array(GN1 * GN1);
  let top = 0;
  for (let j = 0; j < GN1; j++)
    for (let i = 0; i < GN1; i++) top = Math.max(top, (h[j * GN1 + i] = f(i * GS - 400, j * GS - 400)));
  /* 升目の外側の高さも、弾の計算で使う一番高い所に入れておく */
  if (O.lim)
    for (let x = -O.lim - 40; x <= O.lim + 40; x += 20)
      for (let z = -O.lim - 40; z <= O.lim + 40; z += 20) top = Math.max(top, f(x, z) + 2);
  const u = dig(W, sol, h, O);
  {
    const ax = [];
    for (let i = -50; i <= 50; i++) ax.push(i * 8);
    /* 歩ける所までは細かく、その先はだんだん粗く */
    let v = 400;
    while (v < (O.lim || 0) + 20) {
      v += O.step || 10;
      ax.push(v);
      ax.unshift(-v);
    }
    for (let s = 14; v < 1500; s *= 1.28) {
      v += s;
      ax.push(v);
      ax.unshift(-v);
    }
    const n = ax.length,
      P = [],
      C = [],
      U = [],
      I = [],
      k = new T.Color();
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = ax[i],
          z = ax[j],
          y = f(x, z),
          sl = Math.hypot(f(x + 4, z) - f(x - 4, z), f(x, z + 4) - f(x, z - 4)) / 8;
        P.push(x, y, z);
        k.set(col(x, z, y, sl));
        C.push(k.r, k.g, k.b);
        U.push(x / rep, z / rep);
      }
    const of = (n - 101) / 2;
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const a = j * n + i,
          ii = i - of,
          jj = j - of;
        if (ii >= 0 && jj >= 0 && ii < 100 && jj < 100 && u[jj * 100 + ii] === 2) continue;
        I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    const g = new T.BufferGeometry();
    for (const [q, a, s] of [
      ['position', P, 3],
      ['color', C, 3],
      ['uv', U, 2]
    ])
      g.setAttribute(q, new T.Float32BufferAttribute(a, s));
    g.setIndex(I);
    g.computeVertexNormals();
    const o = new T.Mesh(g, detail(new T.MeshLambertMaterial({ vertexColors: true, map: tex }), 3));
    o.receiveShadow = true;
    W.add(o);
    W.userData.dirt = { o, n, of };
  }
  const gs = [],
    rs = [],
    bx = [],
    lamp = [],
    gy = (x, z) => f(x, z),
    low = (x, z, w, d) =>
      Math.min(
        gy(x - w / 2, z - d / 2),
        gy(x + w / 2, z - d / 2),
        gy(x - w / 2, z + d / 2),
        gy(x + w / 2, z + d / 2),
        gy(x, z)
      ),
    both = q => {
      for (const s of [-1, 1]) q(s);
    };
  const Y0 = b => (b < 0 ? { y0: b } : {});
  const K = {
    gs,
    rs,
    lamp,
    bx,
    gy,
    both,
    h,
    top,
    lifts,
    ok(x, z, q, m = 9) {
      for (const a of [-1, 0, 1])
        for (const b of [-1, 0, 1]) {
          const X = x + a * q,
            Z = z + b * q;
          if (
            u[clamp(((Z + 400) / 8) | 0, 0, 99) * 100 + clamp(((X + 400) / 8) | 0, 0, 99)] === 2 ||
            Math.abs(f(X, Z) - f(x, z)) > m
          )
            return false;
        }
      return true;
    },
    lift(x, z, w, lo, hi, c) {
      both(s => mkLift(W, sol, lifts, s * x, s * z, w, lo, hi, c));
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          K.D(0.8, hi - lo + 5, 0.8, x + a * (w / 2 + 0.9), (lo + hi) / 2 + 2.5, z + b * (w / 2 + 0.9), '#c9793a');
    },
    /* 階段状の坂: 軸ax、低い端aから高い端bへ */ ramp(ax, a, b, q, w, lo, hi, c) {
      const n = Math.max(1, Math.ceil((hi - lo) / 2)),
        l = (b - a) / n;
      for (let k = 0; k < n; k++) {
        const m = a + (k + 0.5) * l,
          t = lo + ((hi - lo) * (k + 1)) / n,
          H = Math.max(1, Math.min(7, t - lo));
        K.A(
          ax === 'x' ? m : q,
          t - H,
          ax === 'x' ? q : m,
          ax === 'x' ? Math.abs(l) : w,
          H,
          ax === 'x' ? w : Math.abs(l),
          c
        );
      }
    },
    /* 地面から立つ箱。h は中心の地面からの高さ */ B(x, z, w, d, ht, c) {
      both(s => {
        const X = s * x,
          Z = s * z,
          t = gy(x, z) + ht,
          b = low(x, z, w, d) - 3;
        sol.push({ x0: X - w / 2, x1: X + w / 2, z0: Z - d / 2, z1: Z + d / 2, h: t, ...Y0(b) });
        bx.push([w, t - b, d, X, (t + b) / 2, Z, c]);
      });
    },
    /* 浮いた箱。y は底の絶対の高さ */ A(x, y, z, w, ht, d, c) {
      both(s => {
        const X = s * x,
          Z = s * z;
        sol.push({ x0: X - w / 2, x1: X + w / 2, z0: Z - d / 2, z1: Z + d / 2, y0: y, h: y + ht });
        bx.push([w, ht, d, X, y + ht / 2, Z, c]);
      });
    },
    D(w, ht, d, x, y, z, c, tp = 1, rx = 0, rz = 0) {
      both(s => bx.push([w, ht, d, s * x, y, s * z, c, tp, s * rx, s * rz]));
    },
    strips(X, Z, r, t, y0) {
      const n = r > 16 ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const a = -r + ((i + 0.5) * 2 * r) / n,
          e = Math.sqrt(r * r - a * a);
        sol.push({ x0: X + a - r / n, x1: X + a + r / n, z0: Z - e, z1: Z + e, h: t, ...(y0 ? { y0 } : {}) });
      }
    },
    C(x, z, r, ht, c, q = 1, sides = 16) {
      both(s => {
        const t = gy(x, z) + ht,
          b = low(x, z, r * 2, r * 2) - 3,
          g = new T.CylinderGeometry(r * q, r, t - b, sides);
        g.translate(s * x, (t + b) / 2, s * z);
        gs.push([g, c]);
        K.strips(s * x, s * z, ((r * (1 + q)) / 2) * 0.96, t, b < 0 ? b : 0);
      });
    },
    /* 岩。地層の色つき。上は平らで乗れる */ rock(x, z, r, ht, cs, q = 0.86) {
      both(s => {
        const t = gy(x, z) + ht,
          b = low(x, z, r * 2, r * 2) - 3,
          H = t - b,
          g = new T.CylinderGeometry(r * q, r * 1.02, H, 13, Math.max(2, Math.round(H / 11))),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const X = p.getX(i),
            Y = p.getY(i),
            Z = p.getZ(i),
            l = Math.hypot(X, Z);
          if (l < 0.1) continue;
          const n = Math.sin(X * 1.7 + Y * 0.6 + x) * Math.sin(Z * 1.3 - Y * 0.4 + z),
            m = 1 + n * 0.07;
          p.setX(i, X * m * s);
          p.setZ(i, Z * m * s);
          if (Math.abs(Y) < H / 2 - 1) p.setY(i, Y + n * 2);
        }
        g.translate(s * x, (t + b) / 2, s * z);
        rs.push([g, y => cs[Math.floor(Math.abs(y + Math.sin(x) * 4) / 9) % cs.length]]);
        K.strips(s * x, s * z, ((r * (1 + q)) / 2) * 0.97, t, b < 0 ? b : 0);
      });
    },
    /* 横倒しの筒 */ tube(x, z, r, len, ax, lift, c) {
      both(s => {
        const g = new T.CylinderGeometry(r, r, len, 14),
          y = gy(x, z) + lift,
          lw = low(x, z, ax === 'x' ? len : r, ax === 'x' ? r : len) - 3;
        if (ax === 'x') g.rotateZ(PI / 2);
        else g.rotateX(PI / 2);
        g.translate(s * x, y, s * z);
        gs.push([g, c]);
        const w = ax === 'x' ? len : r * 1.8,
          d = ax === 'x' ? r * 1.8 : len;
        sol.push({
          x0: s * x - w / 2,
          x1: s * x + w / 2,
          z0: s * z - d / 2,
          z1: s * z + d / 2,
          h: y + r * 0.95,
          ...Y0(lw)
        });
      });
    },
    L(w, ht, d, x, y, z, c) {
      both(s => lamp.push([w, ht, d, s * x, y, s * z, c]));
    },
    done() {
      gs.push([boxes(bx), 0]);
      W.add(
        mesh(fuse(gs), detail(new T.MeshLambertMaterial({ vertexColors: true, map: grimeTex(true) }), 3)),
        mesh(fuse(rs), detail(new T.MeshLambertMaterial({ vertexColors: true, map: grimeTex(false) }), 5))
      );
      if (lamp.length) W.add(mesh(boxes(lamp), new T.MeshBasicMaterial({ vertexColors: true }), false));
      return { h, f: O.lim ? f : null, top, u: O.cov.length || O.hole.length ? u : null, fl: O.fl, ce: O.ce, lifts };
    }
  };
  return K;
}
const sm = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
