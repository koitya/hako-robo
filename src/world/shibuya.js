/* ===== 渋谷: 本物の地図データ(shibuya-data.js)から作る街 =====
   大きいビルだけに間引き、大通りを広げてある。建物は斜めの壁なので、当たりは多角柱(prism)。
   店の名前・ロゴ・看板は入れない */
/* 出っ張りのない多角形の柱。e は [外向きx, 外向きz, 距離, 中の継ぎ目か]。継ぎ目の面へは押し出さない */
function prism(ps, h, seam = () => false) {
  const n = ps.length,
    e = [];
  let ar = 0;
  for (let i = 0; i < n; i++) {
    const a = ps[i],
      b = ps[(i + 1) % n];
    ar += a[0] * b[1] - b[0] * a[1];
  }
  const s = Math.sign(ar);
  for (let i = 0; i < n; i++) {
    const a = ps[i],
      b = ps[(i + 1) % n],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      x = ((b[1] - a[1]) / l) * s,
      z = (-(b[0] - a[0]) / l) * s;
    e.push([x, z, x * a[0] + z * a[1], seam(i)]);
  }
  /* 角を切る。とがった角の見えない壁を防ぎ、並んだビルの少しの段差に引っかからず滑れる */
  for (let i = 0; i < n; i++) {
    const p = e[(i + n - 1) % n],
      q = e[i];
    if (p[3] || q[3] || p[0] * q[0] + p[1] * q[1] > 0.7) continue;
    const x = p[0] + q[0],
      z = p[1] + q[1],
      l = Math.hypot(x, z);
    if (l > 0.02) e.push([x / l, z / l, (x * ps[i][0] + z * ps[i][1]) / l, false]);
  }
  const X = ps.map(p => p[0]),
    Z = ps.map(p => p[1]);
  return { x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), h, e };
}
/* 機体は8m級。背丈17の機体に合わせて、本物の寸法の街を丸ごと約2.1倍にする(市街地とビル街の窓や車も同じ縮尺) */
const M8 = 2.1;
/* 大きなメッシュを、歩ける範囲と、その外の東西南北4つに分ける。後ろの区画を描かずに済み、外側は影の計算もしない。
   これより細かく分けると、描く回数が増えて逆に重い */
function tiles(g, size) {
  const out = [];
  for (const o of [...g.children]) {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) continue;
    const G = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry,
      A = G.attributes,
      p = A.position;
    if (p.count < 6000) continue;
    o.updateMatrix();
    const cell = new Map();
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3,
        z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3,
        far = Math.max(Math.abs(x), Math.abs(z)) > size,
        k = far ? 'far' + (Math.abs(x) > Math.abs(z) ? (x > 0 ? 0 : 1) : z > 0 ? 2 : 3) : 'in';
      if (!cell.has(k)) cell.set(k, []);
      cell.get(k).push(i);
    }
    for (const [k, L] of cell) {
      const q = new T.BufferGeometry();
      for (const n in A) {
        const s = A[n].itemSize,
          a = new A[n].array.constructor(L.length * 3 * s);
        L.forEach((i, j) => a.set(A[n].array.subarray(i * s, (i + 3) * s), j * 3 * s));
        q.setAttribute(n, new T.BufferAttribute(a, s, A[n].normalized));
      }
      q.computeBoundingSphere();
      const m = new T.Mesh(q, o.material);
      m.position.copy(o.position);
      m.quaternion.copy(o.quaternion);
      m.scale.copy(o.scale);
      m.castShadow = o.castShadow && k.slice(0, 3) !== 'far';
      m.receiveShadow = o.receiveShadow;
      m.renderOrder = o.renderOrder;
      g.add(m);
      out.push(m);
    }
    g.remove(o);
    o.geometry.dispose();
  }
  return out;
}
function mkShibuya8m(W, sol, roofs) {
  const g = new T.Group(),
    s = [],
    r = [],
    k = M8,
    q = mkShibuya(g, s, r);
  tiles(g, 280);
  /* 絵が大きい街なので、読み方を軽くする */
  g.traverse(o => {
    for (const n of ['map', 'emissiveMap']) if (o.material && o.material[n]) o.material[n].anisotropy = 2;
  });
  g.scale.setScalar(k);
  W.add(g);
  for (const b of s) {
    const o = { x0: b.x0 * k, x1: b.x1 * k, z0: b.z0 * k, z1: b.z1 * k, h: b.h * k };
    if (b.y0 !== undefined) o.y0 = b.y0 * k;
    if (b.e) o.e = b.e.map(e => [e[0], e[1], e[2] * k, e[3]]);
    sol.push(o);
  }
  for (const p of r) roofs.push(p.multiplyScalar(k));
  /* 地面の高さの表は、広げた後の座標で作り直す */
  const N = GN1,
    h = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const u = clamp(((i * GS - 400) / k + 400) / GS, 0, N - 1.001),
        v = clamp(((j * GS - 400) / k + 400) / GS, 0, N - 1.001),
        a = u | 0,
        b = v | 0,
        n = b * N + a,
        p = u - a,
        w = v - b;
      h[j * N + i] =
        k * ((q.h[n] * (1 - p) + q.h[n + 1] * p) * (1 - w) + (q.h[n + N] * (1 - p) + q.h[n + N + 1] * p) * w);
    }
  return { h, top: h.reduce((a, b) => Math.max(a, b), 0) };
}
function mkShibuya(W, sol, roofs) {
  const D = SHIBUYA,
    un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)),
    pick = a => a[(rnd() * a.length) | 0],
    h = Float32Array.from(un(D.gnd), v => v / 10),
    fr = Float32Array.from(un(D.far), v => v / 8 - 4),
    grid = (a, n, st, o, x, z) => {
      const u = clamp((x - o) / st, 0, n - 1.001),
        v = clamp((z - o) / st, 0, n - 1.001),
        i = u | 0,
        j = v | 0,
        k = j * n + i,
        p = u - i,
        q = v - j;
      return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + n] * (1 - p) + a[k + n + 1] * p) * q;
    },
    gy = (x, z) => {
      const r = Math.max(Math.abs(x), Math.abs(z)),
        a = grid(h, 101, 8, -400, x, z);
      return r <= 400 ? a : lerp(a, grid(fr, 49, 32, -768, x, z), clamp((r - 400) / 60, 0, 1));
    };
  /* 地面の絵: 歩道、道、車線、横断歩道、線路 */
  const S = 800,
    asp = '#565a63',
    line = '#d9d6cf',
    paint = (PX, S, cx, cz) =>
      canvas(PX, PX, g => {
        const path = (p, w, c, d) => {
            g.strokeStyle = c;
            g.lineWidth = w;
            g.setLineDash(d || []);
            g.beginPath();
            for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
            g.stroke();
          },
          big = D.road.filter(r => r[0] >= 13),
          small = D.road.filter(r => r[0] < 13);
        g.setTransform(PX / S, 0, 0, PX / S, PX / 2 - (cx * PX) / S, PX / 2 - (cz * PX) / S);
        g.lineCap = g.lineJoin = 'round';
        g.fillStyle = '#928c82';
        g.fillRect(-400, -400, 800, 800);
        g.strokeStyle = 'rgba(70,64,58,.22)';
        g.lineWidth = 0.3;
        for (let i = -400; i <= 400; i += 8) {
          g.beginPath();
          g.moveTo(i, -400);
          g.lineTo(i, 400);
          g.moveTo(-400, i);
          g.lineTo(400, i);
          g.stroke();
        }
        for (const [, p] of small) path(p, 6, '#77756f');
        for (const [w, p] of big) path(p, w + 3, '#b3ada1');
        for (const [w, p] of big) path(p, w - 3.4, '#c9c4b8');
        for (const [w, p] of big) path(p, w - 4, asp);
        const hub = () => {
          g.fillStyle = asp;
          g.beginPath();
          for (const [x, z] of [
            [-45, -68],
            [-20, -76],
            [4, -74],
            [17, -52],
            [15, -36],
            [-4, -20],
            [-34, -18],
            [-46, -42]
          ])
            g.lineTo(x, z);
          g.fill();
        };
        hub();
        g.lineCap = 'butt';
        /* 国道は上り下りの線が重なるので、白い破線だけにする */
        for (const [w, p] of big) {
          if (w > 44) {
            path(p, 0.6, line, [7, 8]);
            continue;
          }
          path(p, 0.3, line, [5, 5]);
        }
        hub();
        for (const [a, b, c, d] of D.cross) {
          const l = Math.hypot(c - a, d - b),
            w = Math.hypot((a + c) / 2 + 14, (b + d) / 2 + 48) < 42 ? 8 : 5;
          g.save();
          g.translate((a + c) / 2, (b + d) / 2);
          g.rotate(Math.atan2(d - b, c - a));
          g.fillStyle = '#eeece6';
          for (let i = -l / 2; i < l / 2 - 0.5; i += 1.9) g.fillRect(i, -w / 2, 0.95, w);
          g.restore();
        }
        /* 線路 */
        g.lineCap = 'round';
        for (const p of D.rail) path(p, 11, '#6f675d');
        g.lineCap = 'butt';
        for (const p of D.rail) path(p, 3.4, '#4d463f', [0.7, 1.1]);
        for (const p of D.rail) for (const s of [-0.75, 0.75]) path(off(p, s), 0.35, '#c7ccd2');
        g.setTransform(1, 0, 0, 1, 0, 0);
        for (let i = 0; i < 9000; i++) {
          g.fillStyle = `rgba(${rnd() < 0.55 ? '30,32,38' : '190,190,190'},${0.04 + rnd() * 0.08})`;
          g.fillRect(rnd() * PX, rnd() * PX, 2 + rnd() * 9, 2 + rnd() * 9);
        }
      });
  /* 折れ線を横へずらす */
  function off(p, s) {
    const o = [],
      n = p.length / 2;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 2,
        b = Math.min(n - 1, i + 1) * 2,
        x = p[b] - p[a],
        z = p[b + 1] - p[a + 1],
        l = Math.hypot(x, z) || 1;
      o.push(p[i * 2] - (z / l) * s, p[i * 2 + 1] + (x / l) * s);
    }
    return o;
  }
  const land = (ax, skip, mat, drop, az = ax, S = 800, cx = 0, cz = 0) => {
    const n = ax.length,
      P = [],
      U = [],
      I = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        P.push(ax[i], gy(ax[i], az[j]) - drop, az[j]);
        U.push((ax[i] - cx) / S + 0.5, 0.5 - (az[j] - cz) / S);
      }
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        if (skip && Math.abs(ax[i] + ax[i + 1]) < 800 && Math.abs(ax[j] + ax[j + 1]) < 800) continue;
        const a = j * n + i;
        I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    const o = new T.Mesh(g, mat);
    o.receiveShadow = true;
    W.add(o);
  };
  land(
    Array.from({ length: 101 }, (_, i) => i * 8 - 400),
    false,
    new T.MeshLambertMaterial({ map: paint(2048, 800, 0, 0) }),
    0
  );
  /* 交差点のまわりだけ、細かい絵を重ねる */
  land(
    Array.from({ length: 27 }, (_, i) => i * 8 - 120),
    false,
    new T.MeshLambertMaterial({
      map: paint(2048, 208, -16, -40),
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    }),
    0,
    Array.from({ length: 27 }, (_, i) => i * 8 - 144),
    208,
    -16,
    -40
  );
  {
    const a = [];
    for (let i = -400; i <= 400; i += 40) a.push(i);
    for (let v = 400, s = 30; v < 2000; s *= 1.35) {
      v += s;
      a.push(v);
      a.unshift(-v);
    }
    land(a, true, new T.MeshLambertMaterial({ color: '#7f7b74' }), 0);
  }
  /* 壁4種類: ガラス張り、四角い窓、横長の窓、小さい窓がぎっしり */
  const LIT = ['#ffe2ac', '#fff3da', '#cfe6ff', '#ffd08a'],
    DIM = ['#4a5d70', '#3e5063', '#5a6f82'],
    faces = [0, 1, 2, 3].map(q => {
      const cell = [];
      for (let i = 0; i < 128; i++) cell.push(rnd() < [0.3, 0.38, 0.5, 0.55][q] ? pick(LIT) : null);
      const draw = em => g => {
        g.fillStyle = em ? '#000' : '#fff';
        g.fillRect(0, 0, 512, 512);
        for (let j = 0; j < 8; j++) {
          if (!em) {
            g.fillStyle = 'rgba(0,0,0,.16)';
            g.fillRect(0, j * 64, 512, 6);
          }
          const n = q === 3 ? 16 : 8;
          for (let i = 0; i < n; i++) {
            const c = cell[q === 2 ? j * 8 + (i >> 2) : (j * n + i) % 128],
              w = 512 / n,
              [x, y, a, b] = [
                [1, 3, w - 2, 58],
                [9, 15, w - 18, 38],
                [0, 20, w, 30],
                [4, 12, w - 8, 40]
              ][q];
            if (em && !c) continue;
            g.fillStyle = c || pick(DIM);
            g.globalAlpha = em ? 0.55 + rnd() * 0.45 : 1;
            g.fillRect(i * w + x, j * 64 + y, a, b);
            g.globalAlpha = 1;
          }
        }
      };
      return [canvas(512, 512, draw(false)), canvas(512, 512, draw(true)), [], [], [], []];
    });
  const P2 = [],
    N2 = [],
    C2 = [],
    k = new T.Color();
  /* 輪に沿って壁を立てる。t があれば窓なしの帯 */
  function wall(r, y0, y1, c, out, t, st = 1) {
    const [P, N, C] = t ? [P2, N2, C2] : faces[st].slice(2),
      UV = faces[st][5],
      n = r.length,
      o = ((rnd() * 8) | 0) / 8,
      v = Math.max(1, Math.round((y1 - y0) / 9)) / 8;
    let ar = 0;
    for (let i = 0; i < n; i++) ar += r[i][0] * r[(i + 1) % n][1] - r[(i + 1) % n][0] * r[i][1];
    const R0 = ar > 0 ? [...r].reverse() : r,
      nm = R0.map((a, i) => {
        const b = R0[(i + 1) % n],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l, l];
      }),
      ex = R0.map((a, i) => {
        const p = nm[(i + n - 1) % n],
          q = nm[i],
          d = Math.max(0.35, 1 + p[0] * q[0] + p[1] * q[1]);
        return [a[0] + ((p[0] + q[0]) / d) * out, a[1] + ((p[1] + q[1]) / d) * out];
      });
    k.set(c);
    for (let i = 0; i < n; i++) {
      const a = ex[i],
        b = ex[(i + 1) % n],
        [x, z, l] = nm[i],
        u = Math.max(1, Math.round(l / 8)) / 8;
      for (const [e, f] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1]
      ]) {
        const q = e ? b : a;
        P.push(q[0], f ? y1 : y0, q[1]);
        N.push(x, 0, z);
        C.push(k.r, k.g, k.b);
        if (!t) UV.push(o + e * u, o + f * v);
      }
    }
    return ex;
  }
  function lid(r, y, c) {
    k.set(c);
    const s = r.map(p => new T.Vector2(p[0], p[1]));
    for (const f of T.ShapeUtils.triangulateShape(s, [])) {
      const [a, b, d] = f.map(i => r[i]),
        w = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      for (const q of w > 0 ? [a, d, b] : [a, b, d]) {
        P2.push(q[0], y, q[1]);
        N2.push(0, 1, 0);
        C2.push(k.r, k.g, k.b);
      }
    }
  }
  const tone = ['#e2ddd2', '#c3c9cc', '#cdb8a2', '#aab6be', '#ece8df', '#b5a496', '#b9c0ba', '#8d9196', '#d8d2c4'],
    glass = ['#9fb4c4', '#acc0cc', '#8ea3b4', '#b3c0c8'],
    shade = (c, v) => '#' + new T.Color(c).multiplyScalar(v).getHexString();
  const front = [];
  for (const [H, q, parts, tag] of D.bl) {
    const r = [];
    for (let i = 0; i < q.length; i += 2) r.push([q[i] / 10, q[i + 1] / 10]);
    const n = r.length,
      gs = r.map(p => gy(...p)),
      lo = Math.min(...gs),
      hi = Math.max(...gs),
      t = lo + H,
      c = tag === 4 ? '#c9ced3' : tag === 5 ? '#1f6f78' : pick(H > 170 ? glass : tone),
      dk = shade(c, 0.45);
    if (tag === 4) {
      /* 窓のない銀色の壁。継ぎ目の線だけ入れる */
      wall(r, lo - 2, t, c, 0, 1);
      for (let y = lo + 5; y < t - 2; y += 4.2) wall(r, y, y + 0.22, '#8f979f', 0.08, 1);
    } else wall(r, lo - 2, t, c, 0, 0, H > 170 ? 0 : pick(H < 40 ? [1, 3, 3, 2] : [1, 2, 3]));
    front.push([r, lo, hi, t, H, tag]);
    lid(r, t, shade(c, 0.85));
    /* 1階の腰壁と屋上の縁。体が引っかからない薄さ */
    wall(r, lo - 2, hi + 4, dk, 0.3, 1);
    wall(r, t - 1.6, t + 0.5, dk, 0.4, 1);
    if (H > 100)
      for (let y = lo + 45; y < t - 20; y += 45)
        lid(wall(r, y, y + 2.4, shade(c, 1.15), 0.5, 1), y + 2.4, shade(c, 1.15));
    for (const p of parts)
      sol.push(
        prism(
          p.map(i => r[i]),
          t,
          i => {
            const d = Math.abs(p[i] - p[(i + 1) % p.length]);
            return d !== 1 && d !== n - 1;
          }
        )
      );
    if (H < 100) {
      const p = parts[0].map(i => r[i]);
      roofs.push(V(p.reduce((a, b) => a + b[0], 0) / p.length, t, p.reduce((a, b) => a + b[1], 0) / p.length));
    }
  }
  /* 外の街並み(入れないので当たりなし) */
  for (const [x, z, w, d, a, H] of D.out) {
    const c = Math.cos(a),
      s = Math.sin(a),
      y = gy(x, z),
      r = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ].map(([i, j]) => [x + (i * w * c) / 2 + (j * d * s) / 2, z - (i * w * s) / 2 + (j * d * c) / 2]),
      q = shade(pick(tone), 0.95);
    wall(r, y - 6, y + H, q, 0, 0, pick([1, 2, 3]));
    lid(r, y + H, shade(q, 0.8));
  }
  const geo = (P, N, C, U) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    if (U) g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    return g;
  };
  for (const [a, b, P, N, C, U] of faces)
    W.add(
      mesh(
        geo(P, N, C, U),
        new T.MeshLambertMaterial({
          map: a,
          vertexColors: true,
          emissive: '#fff',
          emissiveMap: b,
          emissiveIntensity: 0.95
        })
      )
    );
  W.add(mesh(geo(P2, N2, C2)));
  signs(W, D, gy, front, sol);
  return { h, top: h.reduce((a, b) => Math.max(a, b), 0) };
}

/* 看板・大型ビジョン・店の明かり・高架。言葉は一般名詞だけ、絵はこのゲームの物だけ */
function signs(W, D, gy, front, sol) {
  const pick = a => a[(rnd() * a.length) | 0],
    NE = ['#ff2f5e', '#ffcf2e', '#19c8ff', '#28e08a', '#ff7a1a', '#e64bff', '#f4f6ff', '#2b6bff'],
    A = 2048;
  /* 上半分=大型ビジョン8面(512×512)、下=縦看板16枚(128×512)、一番下=横看板16枚(512×128) */
  const robo = (g, x, y, s, c) => {
      const b = (a, e, w, h, k) => {
        g.fillStyle = k;
        g.fillRect(x + a * s, y + e * s, w * s, h * s);
      };
      b(-34, -10, 68, 52, c);
      b(-16, -34, 32, 22, '#f3efe6');
      b(-10, -27, 20, 7, '#12e6d8');
      b(-60, -16, 24, 30, '#f3efe6');
      b(36, -16, 24, 30, '#f3efe6');
      b(-54, 16, 14, 44, '#39424f');
      b(40, 16, 14, 44, '#39424f');
      b(-22, 4, 44, 6, '#20262e');
      b(-22, 16, 44, 6, '#20262e');
      b(-28, 44, 22, 50, '#f3efe6');
      b(6, 44, 22, 50, '#f3efe6');
    },
    at = canvas(A, A, g => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const font = n =>
        (g.font = `900 ${n}px "Noto Sans JP","Hiragino Sans","Yu Gothic","Noto Sans CJK JP",sans-serif`);
      for (let i = 0; i < 8; i++) {
        const x = (i % 4) * 512,
          y = (i >> 2) * 512,
          c = NE[i],
          l = g.createLinearGradient(x, y, x + 512, y + 512);
        l.addColorStop(0, c);
        l.addColorStop(1, NE[(i + 3) % 8]);
        g.save();
        g.beginPath();
        g.rect(x, y, 512, 512);
        g.clip();
        g.fillStyle = l;
        g.fillRect(x, y, 512, 512);
        g.globalAlpha = 0.35;
        for (let k = 0; k < 9; k++) {
          g.fillStyle = k % 2 ? '#fff' : '#101828';
          g.save();
          g.translate(x + k * 74 - 40, y + 256);
          g.rotate(0.5);
          g.fillRect(0, -500, 16 + ((k * 13) % 30), 1000);
          g.restore();
        }
        g.globalAlpha = 1;
        if (i % 2 === 0) robo(g, x + 256, y + 205, 3, ['#1f7f78', '#c8323c', '#2b4f9e', '#d98a1e'][i >> 1]);
        if (i % 2) {
          /* 抽象的な模様だけの画面 */
          g.fillStyle = '#fff';
          for (let q = 0; q < 5; q++) {
            g.globalAlpha = 0.9 - q * 0.16;
            g.lineWidth = 26 - q * 4;
            g.strokeStyle = q % 2 ? NE[(i + q) % 8] : '#fff';
            g.beginPath();
            if (i === 1) g.arc(x + 256, y + 256, 50 + q * 48, 0, 7);
            else if (i === 3)
              for (let k = 0; k <= 16; k++) g.lineTo(x + k * 32, y + 110 + q * 70 + Math.sin(k * 0.8 + q) * 40);
            else g.rect(x + 60 + q * 34, y + 60 + q * 34, 392 - q * 68, 392 - q * 68);
            g.stroke();
          }
          g.globalAlpha = 1;
        }
        g.restore();
      }
      /* 看板: ほとんどは色と印だけ。文字は縦横それぞれ16枚中2枚に絞る */
      const mark = (n, x, y, q, c) => {
        g.fillStyle = g.strokeStyle = c;
        g.lineWidth = q * 0.22;
        g.beginPath();
        if (n === 0) g.arc(x, y, q * 0.8, 0, 7);
        else if (n === 1) g.rect(x - q * 0.7, y - q * 0.7, q * 1.4, q * 1.4);
        else if (n === 2)
          for (let a = 0; a < 10; a++)
            g.lineTo(
              x + Math.sin(a * 0.6283) * q * (a % 2 ? 0.45 : 1),
              y - Math.cos(a * 0.6283) * q * (a % 2 ? 0.45 : 1)
            );
        else for (const a of [0, 2.094, 4.189]) g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q);
        g.closePath();
        n === 0 ? g.stroke() : g.fill();
      };
      const word = { 3: '喫茶', 10: '酒場' },
        wide = { 5: '楽器', 12: '映画' };
      for (let i = 0; i < 16; i++) {
        const c = NE[(i * 3) % 8],
          inv = i % 2 === 0,
          x = i * 128,
          bg = inv ? '#141824' : c,
          fg = inv ? c : 'rgba(255,255,255,.92)',
          X = (i % 4) * 512,
          Y = 1536 + (i >> 2) * 128;
        g.fillStyle = bg;
        g.fillRect(x, 1024, 128, 512);
        g.fillRect(X, Y, 512, 128);
        g.fillStyle = fg;
        if (word[i]) {
          font(96);
          [...word[i]].forEach((k, q) => g.fillText(k, x + 64, 1210 + q * 130));
        } else if (i % 4 === 1) for (let q = 0; q < 4; q++) g.fillRect(x + 14, 1050 + q * 124, 100, 64);
        else if (i % 4 === 2) g.fillRect(x + 48, 1050, 32, 460);
        else {
          mark(i % 4 ? 2 : i % 3, x + 64, 1110, 40, fg);
          g.fillRect(x + 54, 1190, 20, 310);
        }
        g.fillStyle = fg;
        if (wide[i]) {
          font(88);
          g.fillText(wide[i], X + 256, Y + 68);
        } else if (i % 3 === 0) g.fillRect(X + 20, Y + 50, 472, 28);
        else if (i % 3 === 1) {
          mark(i % 4, X + 70, Y + 64, 36, fg);
          g.fillRect(X + 140, Y + 54, 340, 20);
        } else for (let q = 0; q < 6; q++) g.fillRect(X + 20 + q * 80, Y + 28, 60, 72);
      }
      /* 1階の店先: ショーウィンドウと入口 */
      g.fillStyle = '#2b3038';
      g.fillRect(1536, 512, 512, 128);
      for (let i = 0; i < 8; i++) {
        const x = 1536 + i * 64;
        g.fillStyle = ['#ffe9c4', '#fff6e4', '#dcecff', '#ffdca8'][i % 4];
        g.fillRect(x + 4, 522, 56, 112);
        for (let q = 0; q < 5; q++) {
          g.fillStyle = [...NE, '#3a4250', '#6b4b36'][(i * 3 + q * 5) % 10];
          g.globalAlpha = 0.75;
          g.fillRect(x + 8 + ((q * 23) % 44), 572 + ((q * 17) % 34), 8, 634 - 572 - ((q * 17) % 34));
        }
        g.globalAlpha = 1;
      }
      g.fillStyle = '#fff';
      g.fillRect(2030, 700, 18, 16);
      g.fillStyle = '#232830';
      g.fillRect(2030, 716, 18, 16);
    });
  /* 白と黒の無地 */
  at.wrapS = at.wrapT = T.ClampToEdgeWrapping;
  const P = [],
    U = [],
    C = [],
    k = new T.Color(),
    BX = [];
  /* 壁に貼る板。o=下の中央、t=横向き、w×h。cell は [x,y,幅,高さ](px) */
  const quad = (o, tx, tz, w, h, [a, b, c, d], v = 1) => {
      k.setScalar(v);
      for (const [e, f] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1]
      ]) {
        P.push(o[0] + tx * (e - 0.5) * w, o[1] + f * h, o[2] + tz * (e - 0.5) * w);
        U.push((a + 2 + e * (c - 4)) / A, 1 - (b + 2 + (1 - f) * (d - 4)) / A);
        C.push(k.r, k.g, k.b);
      }
    },
    V8 = i => [(i % 4) * 512, (i >> 2) * 512, 512, 512],
    TT = i => [i * 128, 1024, 128, 512],
    YY = i => [(i % 4) * 512, 1536 + (i >> 2) * 128, 512, 128];
  const seg = [];
  for (const [w, p] of D.road)
    if (w >= 7) for (let i = 0; i < p.length - 2; i += 2) seg.push([w, p[i], p[i + 1], p[i + 2], p[i + 3]]);
  const street = (x, z, m = 7) =>
    Math.hypot(x + 14, z + 48) < 48 ||
    seg.some(([w, a, b, c, d]) => {
      if (w < m) return false;
      const l = (c - a) ** 2 + (d - b) ** 2 || 1,
        t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / l, 0, 1);
      return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) < w / 2 + 3;
    });
  const X0 = -12,
    Z0 = -48;
  let vis = 0;
  const inB2 = (x, z) =>
    front.some(([r]) => {
      let c = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++)
        if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0])
          c = !c;
      return c;
    });
  landmarks(W, D, gy, front, quad, V8, TT, YY, BX, sol);
  for (const [r0, lo, , t, H, tag] of front) {
    if (tag) continue;
    let ar = 0;
    r0.forEach((a, i) => {
      const b = r0[(i + 1) % r0.length];
      ar += a[0] * b[1] - b[0] * a[1];
    });
    const r = ar > 0 ? [...r0].reverse() : r0;
    let roofed = false;
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 4.5) return;
      const tx = (b[0] - a[0]) / l,
        tz = (b[1] - a[1]) / l,
        nx = -tz,
        nz = tx,
        mx = (a[0] + b[0]) / 2,
        mz = (a[1] + b[1]) / 2;
      if (!street(mx + nx * 5, mz + nz * 5) || inB2(mx + nx * 2.5, mz + nz * 2.5)) return;
      const D0 = Math.hypot(mx - X0, mz - Z0),
        fc = ((X0 - mx) * nx + (Z0 - mz) * nz) / D0,
        g0 = Math.min(gy(...a), gy(...b)),
        at = (e, o) => [mx + tx * e + nx * o, mz + tz * e + nz * o];
      /* 店の明かり */
      const s = Math.max(1, Math.round(l / 8));
      for (let q = 0; q < s; q++) {
        const [x, z] = at(((q + 0.5) / s - 0.5) * l, 0.5),
          y = gy(x, z);
        quad([x, y + 3.7, z], tx, tz, (l / s) * 0.94, 1.7, YY((rnd() * 16) | 0), 1);
        quad(
          [x, y + 0.2, z],
          tx,
          tz,
          (l / s) * 0.9,
          3.3,
          [1536 + ((rnd() * 7) | 0) * 64, 512, 64, 128],
          pick([0.7, 1])
        );
      }
      /* 交差点に向いた大型ビジョン */
      if (D0 < 90 && fc > 0.55 && l > 11 && H > 18 && vis < 5) {
        const w = Math.min(l * 0.86, 46),
          h = Math.min(t - g0 - 14, w * 0.8, 34);
        const [x, z] = at(0, 0.9),
          y = H > 60 ? g0 + 26 : t - h - 1.5;
        quad([x, y, z], tx, tz, w, h, V8(vis++ % 7), 1.05);
        return;
      }
      /* 袖看板 */
      {
        const n = rnd() < 0.5 ? 1 : 0;
        for (let q = 0; q < n; q++) {
          const e = q ? -l / 2 + 1.2 : l / 2 - 1.2,
            h = clamp((t - g0) * 0.5, 6, 17),
            w = h * 0.25,
            [x, z] = at(e, w / 2 + 0.6),
            y = g0 + 6 + rnd() * Math.max(0, t - g0 - 7 - h),
            c = TT((rnd() * 16) | 0);
          for (const j of [-1, 1]) quad([x + tx * 0.3 * j, y, z + tz * 0.3 * j], -nx * j, -nz * j, w, h, c, 0.85);
        }
        if (rnd() < 0.3 && H < 60) {
          const w = l * 0.8,
            [x, z] = at(0, 0.6);
          quad([x, t - w * 0.25 - 2, z], tx, tz, w, w * 0.25, YY((rnd() * 16) | 0), 0.8);
        }
        /* 屋上の看板 */
        if (!roofed && H < 60 && l > 10 && rnd() < 0.3) {
          roofed = true;
          const w = Math.min(l * 0.85, 26),
            h = w * 0.5,
            [x, z] = at(0, -1.5);
          const c = rnd() < 0.5 ? V8((rnd() * 7) | 0) : YY((rnd() * 16) | 0);
          quad([x, t + 2.5, z], tx, tz, w, c[3] === 512 ? h : w * 0.25, c);
          quad([x - nx * 0.1, t + 2.5, z - nz * 0.1], -tx, -tz, w, c[3] === 512 ? h : w * 0.25, [2034, 718, 12, 12]);
          BX.push(
            [1, 3, 1, x - tx * w * 0.35, t + 1.2, z - tz * w * 0.35, '#2a2f38'],
            [1, 3, 1, x + tx * w * 0.35, t + 1.2, z + tz * w * 0.35, '#2a2f38']
          );
        }
      }
    });
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  W.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: at, vertexColors: true, side: T.FrontSide })));
  W.add(mesh(boxes(BX)));
}

/* 交差点を囲む目印の建物、高架と電車、街路樹。形だけを寄せ、名前とロゴは入れない */
function landmarks(W, D, gy, front, quad, V8, TT, YY, BX, sol) {
  const near = (r, x, z) => {
    let b = 0,
      m = 1e9;
    r.forEach((p, i) => {
      const d = Math.hypot(p[0] - x, p[1] - z);
      if (d < m) {
        m = d;
        b = i;
      }
    });
    return b;
  };
  /* 折れ線に沿って1枚の絵を貼る */
  const strip = (L, o, y, h, [a, b, c, d], v = 1) => {
    const len = L.slice(1).map((p, i) => Math.hypot(p[0] - L[i][0], p[1] - L[i][1])),
      sum = len.reduce((x, y) => x + y, 0);
    let u = 0;
    len.forEach((l, i) => {
      const p = L[i],
        q = L[i + 1],
        tx = (q[0] - p[0]) / l,
        tz = (q[1] - p[1]) / l;
      quad(
        [(p[0] + q[0]) / 2 - tz * o, y, (p[1] + q[1]) / 2 + tx * o],
        tx,
        tz,
        l + 0.3,
        h,
        [a + (u / sum) * c, b, (l / sum) * c + 4, d],
        v
      );
      u += l;
    });
  };
  const path = (r0, A, B) => {
    let ar = 0;
    r0.forEach((a, i) => {
      const b = r0[(i + 1) % r0.length];
      ar += a[0] * b[1] - b[0] * a[1];
    });
    const r = ar > 0 ? [...r0].reverse() : r0,
      go = (a, b) => {
        const o = [];
        for (let i = near(r, ...a), e = near(r, ...b), k = 0; k <= r.length; k++, i = (i + 1) % r.length) {
          o.push(r[i]);
          if (i === e) break;
        }
        return o;
      },
      /* 交差点に近い側を通る方を選ぶ */
      ln = o =>
        o.slice(1).reduce((q, p, i) => q + Math.hypot((p[0] + o[i][0]) / 2 + 12, (p[1] + o[i][1]) / 2 + 48), 0) /
        (o.length - 1),
      f = go(A, B),
      g = go(B, A);
    return ln(f) < ln(g) ? f : g;
  };
  const white = [1536, 512, 512, 128];
  for (const [r, lo, , t, H, tag] of front) {
    if (tag === 1) {
      /* 正面のガラスのビル: 丸い面いっぱいの大画面 */
      const L = path(r, [-42, -91], [-7, -94]);
      strip(L, 0.7, lo + 12, 27, V8(2), 1.05);
      strip(L, 0.6, lo + 0.3, 5, white, 0.95);
      strip(L, 0.7, lo + 7, 1.6, YY(0));
      strip(L, 0.7, lo + 42.5, 1.6, YY(0));
    } else if (tag === 2) {
      /* 駅前のビル: 交差点を向く画面を上下に重ねる */
      const L = path(r, [-58, -39], [-54, 5]);
      const sl = L.slice(1).map((p, i) => Math.hypot(p[0] - L[i][0], p[1] - L[i][1])),
        mi = sl.indexOf(Math.max(...sl)),
        rest = mi < L.length / 2 ? L.slice(mi + 1) : L.slice(0, mi + 1);
      if (rest.length > 1) strip(rest, 0.7, lo + 20, 15, V8(4), 1.05);
      const [a, b] = [L[mi], L[mi + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        tx = (b[0] - a[0]) / l,
        tz = (b[1] - a[1]) / l;
      [
        [0.17, V8(2)],
        [0.5, V8(5)],
        [0.83, V8(6)]
      ].forEach(([k, c]) =>
        quad([a[0] + tx * l * k - tz * 0.7, lo + 22, a[1] + tz * l * k + tx * 0.7], tx, tz, l * 0.3, 10, c, 1.05)
      );
      strip(L, 0.7, lo + 16, 1.6, YY(6));
      strip(L, 0.7, lo + 36.5, 1.6, YY(6));
      strip(L, 0.6, lo + 0.3, 5, white, 0.95);
    } else if (tag === 3) {
      /* 広告で埋まったビル */
      const L = path(r, [14, -68], [38, -58]);
      L.slice(1).forEach((q, i) => {
        const p = L[i],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]),
          tx = (q[0] - p[0]) / l,
          tz = (q[1] - p[1]) / l,
          n = l > 14 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const e = (k + 0.5) / n;
          quad(
            [p[0] + tx * l * e - tz * 0.7, lo + 9, p[1] + tz * l * e + tx * 0.7],
            tx,
            tz,
            (l / n) * 0.92,
            18,
            V8((i * 2 + k + 3) % 7),
            1.02
          );
        }
      });
      strip(L, 0.6, lo + 0.3, 4, white, 0.95);
      strip(L, 0.7, lo + 5.5, 1.2, YY(0));
    } else if (tag === 4) {
      /* 二股の角に立つ銀の円筒 */
      const x = -143.5,
        z = -57,
        h = H + 18,
        o = mesh(
          new T.CylinderGeometry(9, 9, h + 3, 40),
          new T.MeshLambertMaterial({
            color: '#d5d9dd',
            emissive: '#aab4c0',
            emissiveIntensity: 0.4
          })
        );
      o.position.set(x, lo + h / 2 - 1.5, z);
      W.add(o);
      sol.push(
        prism(
          Array.from({ length: 12 }, (_, i) => [x + 9.2 * Math.cos(i * 0.5236), z + 9.2 * Math.sin(i * 0.5236)]),
          lo + h
        )
      );
      for (let y = 5; y < h; y += 4.2) {
        const g = mesh(
          new T.CylinderGeometry(9.08, 9.08, 0.22, 40),
          new T.MeshLambertMaterial({ color: '#8f979f' }),
          false
        );
        g.position.set(x, lo + y, z);
        W.add(g);
      }
      const arc = (A, B) => {
        const o = [];
        for (let a = A; a <= B + 0.01; a += 0.2) o.push([x + 9.25 * Math.cos(a), z - 9.25 * Math.sin(a)]);
        return o;
      };
      /* 上の大きな看板、縦の垂れ幕、入口のひさしと明かり */
      strip(arc(-1.2, 1.2), 0, lo + h - 15, 13, V8(2), 1.05);
      for (const [a, k] of [
        [-0.9, 2],
        [0.5, 6]
      ])
        strip(arc(a, a + 0.4), 0.05, lo + 10, h - 28, TT(k));
      strip(arc(-1.2, 1.2), 0.25, lo + 6, 1.4, YY(0));
      strip(arc(-1.2, 1.2), 0, lo + 0.3, 5, white, 1.05);
      const cap = mesh(new T.CylinderGeometry(10.6, 10.6, 0.8, 40), new T.MeshLambertMaterial({ color: '#eceff1' }));
      cap.position.set(x, lo + 5.1, z);
      W.add(cap);
      /* 左右の翼の広告 */
      const L = path(r, [-184, -34], [-142, -48]),
        M = path(r, [-141, -63], [-166, -73]);
      for (const [Q, a] of [
        [L, [V8(5), V8(1), V8(6)]],
        [M, [V8(3), V8(0), V8(4)]]
      ]) {
        const q = Q.slice(1)
          .map((p, i) => [Q[i], p, Math.hypot(p[0] - Q[i][0], p[1] - Q[i][1])])
          .sort((a, b) => b[2] - a[2])[0];
        const [p, e, l] = q,
          tx = (e[0] - p[0]) / l,
          tz = (e[1] - p[1]) / l,
          n = Math.min(3, Math.max(1, Math.round(l / 11)));
        for (let k = 0; k < n; k++) {
          const f = (k + 0.5) / n;
          quad(
            [p[0] + tx * l * f - tz * 0.6, lo + 10, p[1] + tz * l * f + tx * 0.6],
            tx,
            tz,
            (l / n) * 0.86,
            15,
            a[k],
            1.02
          );
          quad(
            [p[0] + tx * l * f - tz * 0.6, lo + 0.3, p[1] + tz * l * f + tx * 0.6],
            tx,
            tz,
            (l / n) * 0.94,
            5,
            white
          );
        }
      }
    } else if (tag === 5) {
      musicShop(W, path(r, [30, -325], [29, -297]), lo, H);
      /* 交差点から見える南側にも */
      let m = null;
      const e = Math.max(...r.map(p => p[1]));
      r.forEach((p, i) => {
        const q = r[(i + 1) % r.length],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if ((p[1] + q[1]) / 2 > e - 6 && (!m || l > m[2])) m = [p, q, l];
      });
      if (m) musicShop(W, m[0][0] < m[1][0] ? [m[0], m[1]] : [m[1], m[0]], lo, H);
    }
  }
  /* 高架の線路と電車 */
  const Y = gy(45, -44) + 8.5;
  /* 動かない小物はまとめて1つにする */
  const lot = [],
    put = (list, x, y, z, a) => {
      const g = boxes(list);
      g.rotateY(a);
      g.translate(x, y, z);
      lot.push(g);
    };
  for (const [q, parts] of D.deck) {
    const r = [];
    for (let i = 0; i < q.length; i += 2) r.push([q[i] / 10, q[i + 1] / 10]);
    const g = new T.ExtrudeGeometry(new T.Shape(r.map(p => new T.Vector2(p[0], -p[1]))), {
      depth: 1.5,
      bevelEnabled: false
    });
    g.rotateX(-PI / 2);
    g.translate(0, Y - 0.9, 0);
    W.add(mesh(g, new T.MeshLambertMaterial({ color: '#8b9490' })));
    for (const p of parts)
      sol.push({
        ...prism(
          p.map(i => r[i]),
          Y + 0.6,
          i => {
            const d = Math.abs(p[i] - p[(i + 1) % p.length]);
            return d !== 1 && d !== r.length - 1;
          }
        ),
        y0: Y - 0.9
      });
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let k = 8; k < l - 4; k += 18) {
        const X = lerp(a[0], b[0], k / l),
          Z = lerp(a[1], b[1], k / l),
          G = gy(X, Z);
        put([[1.4, Y - G, 1.4, 0, (Y - G) / 2 - 0.5, 0, '#6f7774']], X, G, Z, 0);
      }
    });
  }
  for (const p of D.rail)
    for (let i = 0; i < p.length - 2; i += 2) {
      const X = p[i + 2] - p[i],
        Z = p[i + 3] - p[i + 1],
        l = Math.hypot(X, Z);
      if (l > 0.5)
        put(
          [
            [2.4, 0.1, l, 0, 0, 0, '#4d463f'],
            [0.2, 0.25, l, -0.75, 0.05, 0, '#c7ccd2'],
            [0.2, 0.25, l, 0.75, 0.05, 0, '#c7ccd2']
          ],
          (p[i] + p[i + 2]) / 2,
          Y + 0.65,
          (p[i + 1] + p[i + 3]) / 2,
          Math.atan2(X, Z)
        );
    }
  const big = [...D.rail].sort(
      (a, b) => Math.hypot(b[0] - b.at(-2), b[1] - b.at(-1)) - Math.hypot(a[0] - a.at(-2), a[1] - a.at(-1))
    )[0],
    P = [];
  for (let i = 0; i < big.length - 2; i += 2) {
    const l = Math.hypot(big[i + 2] - big[i], big[i + 3] - big[i + 1]);
    for (let k = 0; k < l; k++) P.push([lerp(big[i], big[i + 2], k / l), lerp(big[i + 1], big[i + 3], k / l)]);
  }
  let s0 = 0;
  P.forEach((p, i) => {
    if (Math.hypot(p[0] - 45, p[1] + 60) < Math.hypot(P[s0][0] - 45, P[s0][1] + 60)) s0 = i;
  });
  for (let c = -4; c <= 4; c++) {
    const a = P[clamp(s0 + c * 20, 0, P.length - 1)],
      b = P[clamp(s0 + c * 20 + 19, 0, P.length - 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 12) continue;
    const g = new T.Group();
    g.add(
      mesh(
        boxes([
          [2.9, 3, 19.2, 0, 2.6, 0, '#dfe3e6'],
          [3, 0.5, 19.2, 0, 1.6, 0, '#2fb0a4'],
          [2.7, 0.3, 19, 0, 4.2, 0, '#9aa2a8']
        ])
      )
    );
    const w = [];
    for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) w.push([0.1, 1, 1.5, s * 1.5, 2.9, k * 2.05, '#fff0cc']);
    g.add(new T.Mesh(boxes(w), new T.MeshBasicMaterial({ vertexColors: true })));
    g.position.set((a[0] + b[0]) / 2, Y + 0.6, (a[1] + b[1]) / 2);
    g.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
    W.add(g);
    const c1 = Math.cos(g.rotation.y),
      s1 = Math.sin(g.rotation.y);
    sol.push({
      ...prism(
        [
          [-1.5, -9.6],
          [1.5, -9.6],
          [1.5, 9.6],
          [-1.5, 9.6]
        ].map(([u, v]) => [g.position.x + u * c1 + v * s1, g.position.z - u * s1 + v * c1]),
        Y + 4.9
      ),
      y0: Y + 0.6
    });
  }
  /* 止まったままの車とバス。背が低いので当たりはなし */
  const car = [],
    CC = ['#f2f2ee', '#1f2329', '#b8bec4', '#c8323c', '#2b4f9e', '#e9b52c', '#3c4a3f'];
  for (const [w, p] of D.road)
    if (w >= 13 && w < 44)
      for (let i = 0; i < p.length - 2; i += 2) {
        const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]),
          tx = (p[i + 2] - p[i]) / l,
          tz = (p[i + 3] - p[i + 1]) / l;
        for (let k = 5; k < l - 3; k += 9) {
          if (rnd() < 0.5) continue;
          const o = (rnd() < 0.5 ? -1 : 1) * Math.min(3.4, w / 2 - 4.5),
            x = p[i] + tx * k - tz * o,
            z = p[i + 1] + tz * k + tx * o;
          if (Math.hypot(x + 14, z + 48) < 40) continue;
          car.push([x, z, Math.atan2(tx, tz), rnd() < 0.12, CC[(rnd() * 7) | 0]]);
        }
      }
  for (const [x, z, a, bus, c] of car)
    put(
      bus
        ? [
            [2.5, 2.7, 10.5, 0, 1.75, 0, c],
            [2.56, 1, 9.6, 0, 2.1, 0, '#232b36']
          ]
        : [
            [1.8, 0.75, 4.4, 0, 0.75, 0, c],
            [1.6, 0.65, 2.3, 0, 1.4, 0.2, '#232b36', 0.85]
          ],
      x,
      gy(x, z),
      z,
      a
    );
  {
    const g = new T.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) {
      const n = lot.reduce((a, q) => a + q.attributes[k].array.length, 0),
        A = new Float32Array(n);
      let o = 0;
      for (const q of lot) {
        A.set(q.attributes[k].array, o);
        o += q.attributes[k].array.length;
      }
      g.setAttribute(k, new T.BufferAttribute(A, 3));
    }
    W.add(mesh(g));
  }
  /* 街路樹 */
  const tr = [],
    n = D.tree.length / 2,
    tm = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 1),
      new T.MeshLambertMaterial({ color: '#4f7a3f', flatShading: true }),
      n * 3
    ),
    m = new T.Matrix4(),
    q0 = new T.Quaternion();
  for (let i = 0; i < n; i++) {
    const x = D.tree[i * 2],
      z = D.tree[i * 2 + 1],
      y = gy(x, z);
    tr.push([0.5, 5, 0.5, x, y + 2.5, z, '#5b4a3a']);
    [
      [0, 6.6, 0, 2.7],
      [1.3, 5.6, 0.7, 1.9],
      [-1.2, 5.8, -0.8, 2]
    ].forEach(([a, b, c, r], k) => tm.setMatrixAt(i * 3 + k, m.compose(V(x + a, y + b, z + c), q0, V(r, r, r))));
  }
  tm.castShadow = true;
  W.add(tm, mesh(boxes(tr)));
}

/* 通り沿いのレコード店。色も絵もこのゲームのオリジナル */
function musicShop(W, L, lo, H) {
  const a = L[0],
    b = L[L.length - 1],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    tx = (b[0] - a[0]) / l,
    tz = (b[1] - a[1]) / l,
    t = canvas(1024, 1536, g => {
      const F = n => (g.font = `900 ${n}px "Noto Sans JP","Hiragino Sans","Yu Gothic","Noto Sans CJK JP",sans-serif`);
      g.fillStyle = '#16606a';
      g.fillRect(0, 0, 1024, 1536);
      /* 音の波 */
      for (let i = 0; i < 26; i++) {
        const h = 60 + 170 * Math.abs(Math.sin(i * 0.9) * Math.sin(i * 0.37 + 1));
        g.fillStyle = i % 2 ? '#2fd0c0' : '#ff8a5c';
        g.fillRect(24 + i * 38, 1080 - h, 26, h);
      }
      /* 巨大なレコード */
      g.translate(512, 560);
      g.fillStyle = '#12151b';
      g.beginPath();
      g.arc(0, 0, 330, 0, 7);
      g.fill();
      for (let r = 140; r < 325; r += 12) {
        g.strokeStyle = r % 36 ? 'rgba(255,255,255,.09)' : 'rgba(255,255,255,.22)';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, r, 0, 7);
        g.stroke();
      }
      for (const q of [0.5, 3.64]) {
        g.fillStyle = 'rgba(255,255,255,.14)';
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, 326, q, q + 0.42);
        g.fill();
      }
      g.fillStyle = '#ff8a5c';
      g.beginPath();
      g.arc(0, 0, 122, 0, 7);
      g.fill();
      g.fillStyle = '#12151b';
      g.beginPath();
      g.arc(0, 0, 14, 0, 7);
      g.fill();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#f7f4ec';
      F(150);
      g.fillText('音盤ビル', 512, 120);
      g.fillStyle = '#12151b';
      g.fillRect(0, 1110, 1024, 190);
      g.fillStyle = '#f7f4ec';
      F(110);
      g.fillText('レコード・楽譜', 512, 1210);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 3 === 1 ? '#dcecff' : '#ffe9c4';
        g.fillRect(12 + i * 127, 1322, 112, 206);
        for (let q = 0; q < 9; q++) {
          g.fillStyle = ['#ff2f5e', '#2b6bff', '#ffcf2e', '#28e08a', '#3a4250'][(i + q * 2) % 5];
          g.fillRect(20 + i * 127 + (q % 3) * 34, 1400 + ((q / 3) | 0) * 38, 28, 28);
        }
      }
    }),
    o = new T.Mesh(new T.PlaneGeometry(l * 0.96, H - 2), new T.MeshBasicMaterial({ map: t }));
  o.position.set((a[0] + b[0]) / 2 - tz * 1.6, lo + (H - 2) / 2 + 0.4, (a[1] + b[1]) / 2 + tx * 1.6);
  o.rotation.y = Math.atan2(-tz, tx);
  W.add(o);
}
