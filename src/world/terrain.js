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
      v += 10;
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
    const o = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, map: tex }));
    o.receiveShadow = true;
    W.add(o);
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
        mesh(fuse(gs), new T.MeshLambertMaterial({ vertexColors: true, map: grimeTex(true) })),
        mesh(fuse(rs), new T.MeshLambertMaterial({ vertexColors: true, map: grimeTex(false) }))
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

/* ---- 宇宙: 高い丘と深いクレーター。クレーターの壁の奥に地下基地 ---- */
function mkMoon(W, sol) {
  const cx = z => 16 * Math.sin(z * 0.012),
    HT = 112,
    cr = [
      [-60, -330, 30, 14, 5],
      [330, -60, 40, 18, 7],
      [-330, -330, 34, 14, 5],
      [345, 110, 24, 9, 4]
    ].flatMap(([x, z, ...q]) => [
      [x, z, ...q],
      [-x, -z, ...q]
    ]);
  const f = (x, z) => {
    let y = 28 + 4 * Math.cos(x * 0.021 + z * 0.013) + 3 * Math.cos(x * 0.013 - z * 0.027);
    const r = Math.hypot(x, z);
    for (const [a, b, R0, dp, rim] of cr) {
      const d = Math.hypot(x - a, z - b) / R0;
      if (d > 1.9) continue;
      if (d < 1.02) y -= dp * (1 - sm(0.28, 1.02, d));
      y += rim * Math.exp(-(((d - 1.06) / 0.23) ** 2));
    }
    y +=
      sm(600, 1050, r) * 150 * (0.55 + 0.45 * Math.cos(x * 0.012 + z * 0.007) * Math.cos(z * 0.013 - x * 0.005)) +
      sm(600, 800, r) * 14 * Math.cos(x * 0.05) * Math.cos(z * 0.043);
    for (const s of [-1, 1]) {
      y = lerp(HT, y, sm(26, 150, Math.hypot(x * s + 170, z * s + 200)));
      y = lerp(HT, y, sm(26, 146, Math.hypot(x * s - 140, z * s + 200)));
    }
    const t = Math.abs(z),
      lv = lerp(-64, 24, sm(120, 365, t));
    y = lerp(Math.min(y, lv), y, sm(24, 76, Math.abs(x - cx(z))));
    return lerp(-64, y, sm(60, 152, r));
  };
  const dust = canvas(512, 512, g => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
      g.fillStyle = `rgba(${rnd() < 0.6 ? '50,52,60' : '255,255,255'},${0.06 + rnd() * 0.16})`;
      g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    for (let i = 0; i < 44; i++) {
      const x = rnd() * 512,
        y = rnd() * 512,
        q = 4 + rnd() * 22,
        a = g.createRadialGradient(x, y, q * 0.3, x, y, q);
      a.addColorStop(0, 'rgba(40,42,50,.3)');
      a.addColorStop(0.75, 'rgba(40,42,50,.12)');
      a.addColorStop(0.85, 'rgba(255,255,255,.25)');
      a.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = a;
      g.fillRect(x - q, y - q, q * 2, q * 2);
    }
  });
  const O = {
    lim: 545,
    fl: -64,
    ce: -4,
    wall: '#8b9099',
    floor: '#6f747e',
    roof: '#6a6f7a',
    cov: [
      [40, 136, -40, 8],
      [136, 296, -72, 56],
      [192, 232, 56, 200]
    ],
    hole: [
      [232, 280, -72, -32],
      [168, 224, 0, 48],
      [256, 296, -240, -72],
      [192, 232, 200, 240]
    ]
  };
  const K = mapKit(
      W,
      sol,
      f,
      (x, z, y, sl) =>
        new T.Color('#8f9097')
          .lerp(new T.Color('#5f616b'), clamp(sl * 0.8, 0, 1))
          .lerp(new T.Color('#b4b6bc'), clamp((y - 26) / 80, 0, 1) * 0.6),
      dust,
      90,
      O
    ),
    { gy } = K;
  const rk = ['#74767f', '#666871', '#81838b', '#5b5d66'],
    wh = '#c9ccd2',
    gr = '#8b9099',
    or = '#c9793a',
    bl = '#2f4f86',
    dk = '#4b505b';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    K.lamp.push([1.6, 0.5, 1.6, Math.sin(a) * 27, -63.7, Math.cos(a) * 27, '#ffb04a']);
  }
  /* クレーターの塔: 底から地表、その上へ。地表の高さで岸と橋がつながる */
  {
    const x = 52,
      z = -22,
      y = -64;
    for (const a of [-13, 13]) for (const b of [-13, 13]) K.A(x + a, y, z + b, 4, 139, 4, gr);
    for (const [h, ox, oz, w, d] of [
      [40, 6, 6, 44, 34],
      [86, 0, 0, 42, 40],
      [132, -6, 4, 44, 40]
    ]) {
      K.A(x + ox, y + h, z + oz, w, 3, d, wh);
      for (const q of [-1, 1]) K.L(w, 0.5, 0.5, x + ox, y + h + 1.5, z + oz + q * (d / 2 + 0.2), '#ffb04a');
    }
    K.A(x + 16, y + 43, z + 12, 3, 11, 14, or);
    K.A(x + 4, y + 89, z + 17, 18, 10, 3, or);
    K.A(x - 4, y + 135, z - 12, 14, 11, 4, or);
    K.D(1.2, 44, 1.2, x + 13, y + 158, z + 13, gr);
    K.L(2, 2, 2, x + 13, y + 180, z + 13, '#ff5a4a');
    K.lift(x - 31, z, 20, -64, 25);
    K.A(118, 22, z, 92, 3, 18, gr);
    K.L(92, 0.4, 0.8, 118, 25.1, z, '#4fd8e6');
  }
  /* 丘の頂上どうしを結ぶ渡り廊下と、谷底から一気に上がる昇降機 */
  K.A(-15, HT - 4, -200, 262, 4, 24, gr);
  for (const q of [-1, 1]) K.L(262, 0.6, 1, -15, HT + 0.1, -200 + q * 8, '#4fd8e6');
  for (const a of [-75, 50]) {
    const b = gy(a, -200);
    K.A(a, Math.min(b - 6, -1), -200, 10, HT - 4 - Math.min(b - 6, -1), 10, dk);
    K.D(20, 4, 28, a, HT - 6, -200, dk);
  }
  for (const [a, q] of [
    [-110, 1],
    [-60, -1],
    [24, 1],
    [74, -1]
  ])
    K.A(a, HT, -200 + q * 10.5, 20, 13, 3, or);
  {
    const lx = cx(-177);
    K.lift(lx, -177, 20, Math.max(gy(lx - 9, -177), gy(lx + 9, -177), gy(lx, -168)) + 1, HT);
  }
  for (const [x, z] of [
    [-172, -186],
    [146, -214]
  ]) {
    K.B(x, z, 22, 3, 14, wh);
    K.B(x + 14, z + 18, 3, 16, 11, or);
  }
  /* 外側: 電波望遠鏡、射出レール、岩 */
  moonDish(K, sol, -445, -330);
  moonRail(K, 470);
  for (const [x, z, r, h] of [
    [-300, -470, 34, 66],
    [180, -490, 30, 74],
    [440, -470, 36, 80],
    [-60, -450, 20, 34]
  ])
    K.rock(x, z, r, h, rk, 0.74);
  /* 地下基地: 大きな格納庫。奥に中2階、天井の穴と昇降機 */
  K.A(285, -35, -8, 22, 3, 128, wh);
  K.A(216, -35, -14, 118, 3, 16, gr);
  K.ramp('z', 50, -6, 150, 14, -64, -32, gr);
  for (const q of [-1, 1]) K.L(118, 0.4, 0.5, 216, -31.9, -14 + q * 8.2, '#4fd8e6');
  K.lift(248, -43, 21, -64, Math.max(gy(240, -32), gy(256, -32)));
  K.lift(203, 211, 21, -64, Math.max(gy(188, 204), gy(188, 220)));
  /* 発進路: 幅40の坂。地表から格納庫まで走って降りられる */ K.ramp(
    'z',
    -72,
    -236,
    276,
    40,
    -64,
    gy(262, -242) - 1.5,
    gr
  );
  for (const q of [-1, 1])
    for (let i = 0; i < 9; i++) K.L(0.6, 1.6, 1.6, 276 + q * 19.4, -54 + i * 9.4, -84 - i * 17, '#4fd8e6');
  for (const [x, z] of [
    [160, -56],
    [232, -56],
    [232, 40]
  ])
    K.A(x, -64, z, 8, 60, 8, dk);
  K.A(196, -64, -52, 30, 13, 12, or);
  K.A(270, -64, 24, 14, 24, 20, wh);
  K.A(240, -64, 8, 12, 12, 24, or);
  K.A(172, -64, -34, 12, 9, 14, wh);
  K.A(282, -32, 30, 14, 9, 4, or);
  K.A(204, -64, 110, 14, 9, 5, or);
  K.A(222, -64, 160, 14, 9, 5, or);
  K.A(280, -32, -40, 14, 9, 4, or);
  for (const [x, z, w, d] of [
    [88, -16, 80, 1.6],
    [188, -60, 84, 1.6],
    [212, 130, 1.6, 130],
    [216, 48, 140, 1.6],
    [144, -8, 1.6, 110],
    [288, -8, 1.6, 110]
  ])
    K.L(w, 0.8, d, x, -5.4, z, '#dfeaff');
  for (const q of [-40.2, 8.2]) K.L(90, 1.2, 0.4, 90, -50, q, '#ffb04a');
  /* ロケット、居住区、ドーム */
  {
    const x = 318,
      z = -318,
      y = gy(x, z);
    K.C(x, z, 26, 5, gr, 1, 20);
    K.C(x, z, 11, 104, wh, 1, 18);
    K.both(s => {
      const g = new T.ConeGeometry(11, 30, 18);
      g.translate(s * x, y + 119, s * z);
      K.gs.push([g, or]);
    });
    for (const [a, b] of [
      [14, 0],
      [-14, 0],
      [0, 14],
      [0, -14]
    ])
      K.B(x + a, z + b, a ? 9 : 3, a ? 3 : 9, 26, or);
    for (const h of [34, 70]) K.D(23, 3, 23, x, y + h, z, dk);
  }
  for (const [x, z, r, l, a] of [
    [-290, -8, 13, 56, 'z'],
    [330, -190, 12, 60, 'z'],
    [-190, -66, 12, 54, 'x']
  ]) {
    K.tube(x, z, r, l, a, 8, wh);
    const y = gy(x, z);
    for (const q of [-1, 1]) {
      K.D(
        a === 'x' ? 3 : r * 2.1,
        r * 2.1,
        a === 'x' ? r * 2.1 : 3,
        x + (a === 'x' ? q * l * 0.3 : 0),
        y + 8,
        z + (a === 'x' ? 0 : q * l * 0.3),
        or
      );
      K.L(
        a === 'x' ? 8 : 0.4,
        3,
        a === 'x' ? 0.4 : 8,
        x + (a === 'x' ? 0 : q * r),
        y + 11,
        z + (a === 'x' ? q * r : 0),
        '#ffe2a0'
      );
    }
  }
  {
    const x = -318,
      z = 84,
      r = 36,
      y = gy(x, z) - 4;
    K.both(s => {
      const g = new T.SphereGeometry(r, 18, 8, 0, PI * 2, 0, PI / 2);
      g.translate(s * x, y, s * z);
      K.gs.push([g, wh]);
      for (const [a, b] of [
        [0, 0.3],
        [0.3, 0.55],
        [0.55, 0.78],
        [0.78, 0.95]
      ])
        K.strips(s * x, s * z, r * Math.sqrt(1 - ((a + b) / 2) ** 2), y + r * b);
    });
    K.D(78, 2, 3, x, y + 4, z, or);
    K.D(3, 2, 78, x, y + 4, z, or);
  }
  for (const [x, z, v] of [
    [170, -84, 0],
    [232, -96, 1],
    [-150, -40, 0],
    [-200, 8, 1],
    [-270, -262, 0],
    [-320, -120, 1],
    [336, 10, 1],
    [300, -120, 0],
    [-250, -90, 0],
    [40, -352, 0]
  ]) {
    if (!K.ok(x, z, 17, 10)) continue;
    const y = gy(x, z),
      w = v ? 3 : 38,
      d = v ? 38 : 3;
    K.B(x, z, w, d, 24, bl);
    for (let i = 0; i <= 4; i++)
      K.D(v ? 3.4 : 0.7, 24, v ? 0.7 : 3.4, x + (v ? 0 : -19 + i * 9.5), y + 12, z + (v ? -19 + i * 9.5 : 0), wh);
    for (const h of [8, 16, 24]) K.D(v ? 3.4 : 38, 0.7, v ? 38 : 3.4, x, y + h, z, wh);
  }
  for (const [x, z, r, h] of [
    [-34, -40, 11, 20],
    [-20, 42, 10, 16],
    [16, -120, 10, 15],
    [-14, -262, 12, 18]
  ])
    K.rock(x, z, r, h, rk, 0.7);
  for (const [x, z, r, h] of [
    [-140, 30, 24, 50],
    [252, -120, 22, 48],
    [-340, -230, 26, 60],
    [340, -250, 24, 50],
    [-240, -320, 22, 40],
    [180, -350, 18, 30]
  ])
    if (K.ok(x, z, r * 0.7, 26)) K.rock(x, z, r, h, rk, 0.76);
  for (const [x, z, r, h] of [
    [-240, -100, 10, 14],
    [-110, -340, 12, 14],
    [270, -160, 10, 13],
    [-290, -60, 11, 14],
    [230, -330, 13, 16],
    [360, 40, 12, 15],
    [-170, -90, 9, 13],
    [90, -330, 11, 14],
    [140, -70, 10, 13]
  ])
    if (K.ok(x, z, r, 16)) K.rock(x, z, r, h, rk, 0.6);
  for (const [x, z, w, d, h, c] of [
    [-350, -60, 12, 26, 13, or],
    [-226, -30, 22, 12, 13, gr],
    [262, -290, 26, 12, 13, wh],
    [180, -60, 12, 26, 13, or]
  ])
    if (K.ok(x, z, 14, 12)) K.B(x, z, w, d, h, c);
  for (let n = 0; n < 160; n++) {
    const x = (rnd() - 0.5) * 740,
      z = (rnd() - 0.5) * 740,
      s = 0.8 + rnd() * 2.6;
    if (!K.ok(x, z, 4, 6) || sol.some(b => !b.roof && x > b.x0 - 3 && x < b.x1 + 3 && z > b.z0 - 3 && z < b.z1 + 3))
      continue;
    K.D(s * 1.5, s, s * 1.2, x, gy(x, z) + s * 0.2, z, rk[n % 4], 0.65, rnd() * 0.6, rnd() * 0.6);
  }
  for (let i = -5; i <= 5; i++)
    for (const [x, z] of [
      [i * 108, 556],
      [556, i * 108]
    ]) {
      const y = gy(x, z);
      K.D(1, 14, 1, x, y + 6, z, gr);
      K.L(1.8, 1.8, 1.8, x, y + 14, z, '#ff5a4a');
    }
  return K.done();
}
