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
  /* とがった角は、太らせた時に見えない壁が長く伸びるので、角で切る */
  for (let i = 0; i < n; i++) {
    const p = e[(i + n - 1) % n],
      q = e[i];
    if (p[0] * q[0] + p[1] * q[1] > -0.2) continue;
    const x = p[0] + q[0],
      z = p[1] + q[1],
      l = Math.hypot(x, z);
    if (l > 0.02) e.push([x / l, z / l, (x * ps[i][0] + z * ps[i][1]) / l, p[3] || q[3]]);
  }
  const X = ps.map(p => p[0]),
    Z = ps.map(p => p[1]);
  return { x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), h, e };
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
    PX = 3072,
    asp = '#565a63',
    line = '#d9d6cf',
    tex = canvas(PX, PX, g => {
      const path = (p, w, c, d) => {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.setLineDash(d || []);
          g.beginPath();
          for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
          g.stroke();
        },
        big = D.road.filter(r => r[0] >= 26),
        small = D.road.filter(r => r[0] < 26);
      g.setTransform(PX / S, 0, 0, PX / S, PX / 2, PX / 2);
      g.lineCap = g.lineJoin = 'round';
      g.fillStyle = '#928c82';
      g.fillRect(-400, -400, S, S);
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
      for (const [, p] of small) path(p, 9, '#77756f');
      for (const [w, p] of big) path(p, w + 3, '#b3ada1');
      for (const [w, p] of big) path(p, w - 5, '#c9c4b8');
      for (const [w, p] of big) path(p, w - 6, asp);
      /* 駅前とスクランブル交差点 */
      g.fillStyle = asp;
      g.beginPath();
      g.arc(-20, -36, 42, 0, 7);
      g.fill();
      g.lineCap = 'butt';
      /* 国道は上り下りの線が重なるので、白い破線だけにする */
      for (const [w, p] of big) {
        if (w > 44) {
          path(p, 0.6, line, [7, 8]);
          continue;
        }
        if (w > 36) for (const s of [-1, 1]) path(off(p, s * (w / 4 - 1)), 0.5, line, [7, 8]);
        path(p, 0.6, '#e8c25a');
      }
      /* 交差点の中の線を消してから、横断歩道を描く */
      const zeb = (x, z, a, l, w) => {
        g.save();
        g.translate(x, z);
        g.rotate(a);
        g.fillStyle = line;
        for (let i = -l / 2; i < l / 2 - 1; i += 4) g.fillRect(i, -w / 2, 2.1, w);
        g.restore();
      };
      g.fillStyle = asp;
      g.beginPath();
      g.arc(-20, -36, 39, 0, 7);
      g.fill();
      for (const [x, z, a, l] of [
        [-20, -36, 0.72, 62],
        [-20, -36, -0.72, 62],
        [-20, -70, 0.06, 40],
        [-20, -3, -0.1, 40],
        [-54, -36, 1.5, 40],
        [14, -36, 1.62, 40]
      ])
        zeb(x, z, a, l, 9);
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
  const land = (ax, skip, mat, drop) => {
    const n = ax.length,
      P = [],
      U = [],
      I = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        P.push(ax[i], gy(ax[i], ax[j]) - drop, ax[j]);
        U.push(ax[i] / S + 0.5, 0.5 - ax[j] / S);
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
    new T.MeshLambertMaterial({ map: tex }),
    0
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
  /* 壁: 窓の並び。一部だけ明かりがつく */
  const lit = [],
    face = canvas(512, 512, g => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 8; j++) {
        g.fillStyle = '#d0d0d0';
        g.fillRect(0, j * 64, 512, 8);
        for (let i = 0; i < 8; i++) {
          const on = rnd() < 0.12;
          lit.push(on);
          g.fillStyle = on ? '#ffe6b8' : pick(['#46586c', '#3c4c60', '#54697d']);
          g.fillRect(i * 64 + 5, j * 64 + 14, 54, 42);
          g.fillStyle = 'rgba(255,255,255,.18)';
          g.fillRect(i * 64 + 5, j * 64 + 14, 54, 10);
        }
      }
    }),
    glowT = canvas(512, 512, g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = '#ffb765';
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) if (lit[j * 8 + i]) g.fillRect(i * 64 + 5, j * 64 + 14, 54, 42);
    });
  const PO = [],
    NO = [],
    UV = [],
    CO = [],
    P2 = [],
    N2 = [],
    C2 = [],
    k = new T.Color();
  /* 輪に沿って壁を立てる。t があれば窓なしの帯 */
  function wall(r, y0, y1, c, out, t) {
    const [P, N, C] = t ? [P2, N2, C2] : [PO, NO, CO],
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
  const tone = ['#c9c2b4', '#a9b3ba', '#b99c84', '#8fa0ac', '#d2cbbf', '#a08d80', '#9aa89f'],
    glass = ['#7f97ab', '#8ca4b4', '#6f8598', '#94a3ad'],
    shade = (c, v) => '#' + new T.Color(c).multiplyScalar(v).getHexString();
  for (const [H, q, parts] of D.bl) {
    const r = [];
    for (let i = 0; i < q.length; i += 2) r.push([q[i] / 10, q[i + 1] / 10]);
    const n = r.length,
      gs = r.map(p => gy(...p)),
      lo = Math.min(...gs),
      hi = Math.max(...gs),
      t = lo + H,
      c = pick(H > 170 ? glass : tone),
      dk = shade(c, 0.45);
    wall(r, lo - 2, t, c, 0);
    lid(r, t, shade(c, 0.85));
    /* 1階の腰壁と屋上の縁。体が引っかからない薄さ */
    wall(r, lo - 2, hi + 7, dk, 0.3, 1);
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
    wall(r, y - 6, y + H, q, 0);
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
  W.add(
    mesh(
      geo(PO, NO, CO, UV),
      new T.MeshLambertMaterial({
        map: face,
        vertexColors: true,
        emissive: '#fff',
        emissiveMap: glowT,
        emissiveIntensity: 0.55
      })
    ),
    mesh(geo(P2, N2, C2))
  );
  return { h, top: h.reduce((a, b) => Math.max(a, b), 0) };
}
