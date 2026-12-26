/* ===== 機体工房の「かご」。工房(kobo/)とゲームの両方で使う =====
   部品を箱形のかごで包み、角の点を動かすと中の形も一緒に歪む。
   g = { a: 段を並べる向き 'x'|'y'|'z', sm: 1ならなめらか, L: [[段の位置0〜1, 角4つ×[x,y,z]], ...] }
   角の座標は、元の形を包む箱の真ん中を0、端を±1とした値 */
const KAGO = (() => {
  const AX = { x: 0, y: 1, z: 2 },
    /* 段の向き以外の2つの軸 */
    BC = a => [0, 1, 2].filter(i => i !== AX[a]),
    SG = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ];
  const level = (a, u) => {
    const [b, c] = BC(a);
    return [
      u,
      SG.map(s => {
        const p = [0, 0, 0];
        p[AX[a]] = u * 2 - 1;
        p[b] = s[0];
        p[c] = s[1];
        return p;
      })
    ];
  };
  const fresh = (a = 'y', sm = 1) => ({ a, sm, L: [level(a, 0), level(a, 1)] });
  /* 段 u での角4つ */
  function corners(g, u) {
    const L = g.L,
      n = L.length;
    let i = 0;
    while (i < n - 2 && u > L[i + 1][0]) i++;
    const t = (u - L[i][0]) / Math.max(1e-6, L[i + 1][0] - L[i][0]),
      at = j => L[Math.max(0, Math.min(n - 1, j))];
    return [0, 1, 2, 3].map(k =>
      [0, 1, 2].map(q => {
        const B = at(i)[1][k][q],
          C = at(i + 1)[1][k][q];
        if (!g.sm || n < 3 || t < 0 || t > 1) return B + (C - B) * t;
        /* 端の外側は、まっすぐ延ばした所にあるとみなす */
        const A = i > 0 ? at(i - 1)[1][k][q] : 2 * B - C,
          D = i < n - 2 ? at(i + 2)[1][k][q] : 2 * C - B;
        return 0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t);
      })
    );
  }
  function point(g, n) {
    const [b, c] = BC(g.a),
      P = corners(g, (n[AX[g.a]] + 1) / 2),
      x = (n[b] + 1) / 2,
      y = (n[c] + 1) / 2,
      w = [(1 - x) * (1 - y), x * (1 - y), x * y, (1 - x) * y];
    return [0, 1, 2].map(q => P[0][q] * w[0] + P[1][q] * w[1] + P[2][q] * w[2] + P[3][q] * w[3]);
  }
  /* 長い三角形を割って、曲げられる細かさにする */
  function tess(geo, step) {
    const N = ['position', 'uv', 'color'].filter(k => geo.attributes[k]),
      Z = N.map(k => geo.attributes[k].itemSize),
      out = N.map(() => []),
      rd = i => N.map((k, a) => Array.from({ length: Z[a] }, (_, q) => geo.attributes[k].array[i * Z[a] + q])),
      mid = (p, q) => p.map((v, a) => v.map((x, k) => (x + q[a][k]) / 2)),
      len = (p, q) => Math.max(...[0, 1, 2].map(k => Math.abs(p[0][k] - q[0][k]) / step[k]));
    let left = 24000;
    for (let i = 0; i < geo.attributes.position.count; i += 3) {
      const st = [[rd(i), rd(i + 1), rd(i + 2)]];
      while (st.length) {
        const [a, b, c] = st.pop(),
          l = [len(a, b), len(b, c), len(c, a)],
          m = Math.max(...l);
        if (m <= 1 || left < 0) {
          for (const v of [a, b, c]) v.forEach((q, k) => out[k].push(...q));
          continue;
        }
        left--;
        if (m === l[0]) {
          const q = mid(a, b);
          st.push([a, q, c], [q, b, c]);
        } else if (m === l[1]) {
          const q = mid(b, c);
          st.push([a, b, q], [a, q, c]);
        } else {
          const q = mid(c, a);
          st.push([a, b, q], [q, b, c]);
        }
      }
    }
    const g = new T.BufferGeometry();
    N.forEach((k, a) => g.setAttribute(k, new T.Float32BufferAttribute(out[a], Z[a])));
    return g;
  }
  /* 角度の浅い所だけ、面のつなぎ目をなめらかに見せる */
  function smooth(geo, crease = 0.62) {
    geo.computeVertexNormals();
    const p = geo.attributes.position.array,
      n = geo.attributes.normal.array,
      M = new Map(),
      K = i => [0, 1, 2].map(k => Math.round(p[i + k] * 500)).join();
    for (let i = 0; i < p.length; i += 3) {
      const k = K(i);
      M.has(k) ? M.get(k).push(i) : M.set(k, [i]);
    }
    const o = new Float32Array(n.length);
    for (const l of M.values())
      for (const i of l) {
        let x = 0,
          y = 0,
          z = 0;
        for (const j of l)
          if (n[i] * n[j] + n[i + 1] * n[j + 1] + n[i + 2] * n[j + 2] > crease) {
            x += n[j];
            y += n[j + 1];
            z += n[j + 2];
          }
        const d = Math.hypot(x, y, z) || 1;
        o[i] = x / d;
        o[i + 1] = y / d;
        o[i + 2] = z / d;
      }
    geo.setAttribute('normal', new T.Float32BufferAttribute(o, 3));
    return geo;
  }
  /* 組の中の形を全部包む箱。中の行列は root から見た物 */
  function bounds(root) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(),
      b = new T.Box3(),
      l = [];
    root.traverse(o => {
      if (!o.isMesh) return;
      const m = inv.clone().multiply(o.matrixWorld);
      o.geometry.computeBoundingBox();
      b.union(o.geometry.boundingBox.clone().applyMatrix4(m));
      l.push([o, m]);
    });
    const c = b.getCenter(V()),
      h = b.getSize(V()).multiplyScalar(0.5);
    for (const k of ['x', 'y', 'z']) h[k] = Math.max(h[k], 0.02);
    return { c, h, l };
  }
  /* root の中を、かごに合わせて歪める。形は root の直下へ焼き直す */
  function bend(root, g) {
    const { c, h, l } = bounds(root),
      C = c.toArray(),
      S = h.toArray(),
      n = 3 + g.L.length * 3,
      made = [];
    for (const [o, m] of l) {
      let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      q.applyMatrix4(m);
      q = tess(
        q,
        S.map((v, k) => (k === AX[g.a] ? (v * 2) / n : (v * 2) / 4))
      );
      const p = q.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const v = point(
          g,
          [0, 1, 2].map(k => (p.array[i * 3 + k] - C[k]) / S[k])
        );
        p.setXYZ(i, ...v.map((x, k) => x * S[k] + C[k]));
      }
      made.push(new T.Mesh(smooth(q), o.material));
    }
    for (const [o] of l) o.geometry.dispose();
    root.clear();
    for (const o of made) root.add(o);
    return { c, h };
  }
  /* 段を足す・消す・検査する */
  const add = (g, i) => {
    const u = (g.L[i][0] + g.L[i + 1][0]) / 2;
    g.L.splice(i + 1, 0, [u, corners(g, u)]);
  };
  function clean(g) {
    if (!g || typeof g !== 'object' || !Array.isArray(g.L) || g.L.length < 2 || g.L.length > 9) return null;
    const num = (v, a, b, d) =>
        typeof v === 'number' && isFinite(v) ? Math.round(Math.max(a, Math.min(b, v)) * 1000) / 1000 : d,
      a = Object.hasOwn(AX, g.a) ? g.a : 'y',
      L = [];
    for (const [i, q] of g.L.entries()) {
      if (!Array.isArray(q) || !Array.isArray(q[1]) || q[1].length !== 4) return null;
      const u = i === 0 ? 0 : i === g.L.length - 1 ? 1 : num(q[0], 0, 1, 0.5);
      if (i && u <= L[i - 1][0]) return null;
      const d = level(a, u)[1];
      L.push([u, q[1].map((p, k) => d[k].map((v, n) => num(p && p[n], -20, 20, v)))]);
    }
    return { a, sm: g.sm ? 1 : 0, L };
  }
  return { fresh, corners, point, bounds, bend, add, clean, SG, AX, BC };
})();
