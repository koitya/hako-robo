/* ===== 荒野: 大峡谷 =====
   平らで広い谷底が、S字に南北を貫く。両側は高さ90の崖(まっすぐな壁なので走れる)、その上は平らな台地。
   台地へは、脇の谷(長い坂)と崩れた坂を走って登れる。岩の橋と折れた鉄橋が、空からの射線を切る。
   真ん中には、谷をふさぐように倒れた陸上戦艦。横腹の穴から中を通り抜けられる。
   全部、中心で点対称。右側(x が大きい方)だけを決めて、左は回して作る */
const CANYON = {
  top: 90,
  /* 谷の真ん中の線 */
  cx: z => 112 * Math.sin((clamp(z, -900, 900) * PI) / 545),
  /* 真ん中の線から崖までの横の幅。q=1 が右の崖 */
  w: (q, z) => 126 + 64 * Math.exp(-((z / 120) ** 2)) + 14 * Math.cos(z * 0.0118) + 11 * Math.sin(q * z * 0.023 + 1),
  /* 右の崖を割る脇道: z=入口、k=傾き、hw=幅の半分、len=登りきるまでの長さ */
  side: [
    { z: -176, k: -0.14, hw: 42, len: 330 },
    { z: 318, k: 0.1, hw: 36, len: 165 }
  ]
};
CANYON.wall = z => CANYON.cx(z) + CANYON.w(1, z);
/* 崖の向き。横の距離に掛けると、崖の面からまっすぐ測った距離になる */
CANYON.cos = z => 1 / Math.hypot(1, (CANYON.wall(z + 1) - CANYON.wall(z - 1)) / 2);
const canyonRoad = p => Math.abs(p.x - CANYON.cx(p.z)) < 25 && p.y < 4;

function mkCanyon(W, sol) {
  const { top, cx, side } = CANYON,
    vz = (v, x) => v.z + v.k * (x - CANYON.wall(v.z));
  /* 地面の高さ。崖の所の急な坂は、壁の部品(厚さ36)の中に隠れる */
  const f0 = (x, z) => {
    const s = x < cx(z) ? -1 : 1,
      X = x * s,
      Z = z * s,
      d = X - CANYON.wall(Z);
    if (d <= 0) return 0;
    let near = d,
      cut = 1e9;
    for (const v of side) {
      const e = Math.abs(Z - vz(v, X)) - v.hw;
      if (d > v.len + 90) continue;
      near = Math.min(near, Math.max(e, d - v.len));
      const up = (top * Math.min(d, v.len)) / v.len;
      cut = Math.min(cut, lerp(up, top, sm(12, 24, e)));
    }
    const hill = Math.max(0, 7 * Math.cos(X * 0.013 + Z * 0.008) + 6 * Math.cos(X * 0.006 - Z * 0.017) - 1);
    const r = Math.hypot(x, z),
      far = sm(620, 1100, r) * 110 * (1.1 + Math.cos(x * 0.009 + z * 0.004) * Math.cos(z * 0.011 - x * 0.003)),
      up = top - 0.3 + hill * sm(40, 150, near) + far * sm(20, 160, d);
    return Math.min(up * sm(12, 24, d * CANYON.cos(Z)), cut < top ? cut : 1e9);
  };
  const sand = canvas(512, 512, g => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '130,86,50' : '255,240,214'},${0.08 + rnd() * 0.14})`;
      g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 4, 1 + rnd() * 2);
    }
    g.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = 'rgba(150,98,56,.13)';
      g.beginPath();
      for (let x = 0; x <= 512; x += 16)
        g.lineTo(x, i * 20 + Math.sin((x / 512) * PI * 4) * 6 + Math.sin((x / 512) * PI * 6) * 3);
      g.stroke();
    }
  });
  const RB = ['#b0693f', '#9a5733', '#c58a57', '#8c4c2e', '#d09c68', '#a45e39', '#b97a4a'],
    band = y => RB[(((Math.floor(y / 7.5) % 7) + 7) % 7) | 0],
    O = { lim: 545, fl: -8, ce: -4, wall: band, floor: '#8a6a4c', roof: '#6e4d36', cov: [], hole: [] };
  const K = mapKit(
      W,
      sol,
      f0,
      (x, z, y, sl) => {
        if (sl > 0.8) return band(y);
        const q = new T.Color('#dcae78');
        if (y < 3) {
          /* 谷底: 崖の近くは赤く、真ん中は明るい */
          const d = Math.abs(x - cx(z)) / 150;
          return q.lerp(new T.Color('#b97a4a'), clamp(d * d * 0.8, 0, 0.75));
        }
        return q.lerp(new T.Color('#c0824e'), clamp(0.35 + 0.35 * Math.sin(x * 0.02) * Math.cos(z * 0.017), 0, 1));
      },
      sand,
      60,
      O
    ),
    { gy, bx } = K;
  const rk = ['#b0693f', '#9a5733', '#c58a57', '#8c4c2e', '#d09c68'],
    st = '#5c5f60',
    rs = '#8b4a3c',
    ct = ['#4f7480', '#a8743a', '#8b4a3c', '#66764f'];

  const cliff = (F, B, t) => cliffWall(K, sol, F, B, t, { band, cap: '#d8a871' });
  /* 右の崖の、z=a から z=b までの点。o=前へのせり出し、T=厚さ */
  const face = (a, b, o, T0) => {
    const n = Math.max(1, Math.round(Math.abs(b - a) / 44)),
      F = [],
      B = [];
    for (let i = 0; i <= n; i++) {
      const z = lerp(a, b, i / n),
        x = CANYON.wall(z),
        t = (CANYON.wall(z + 1) - CANYON.wall(z - 1)) / 2,
        l = Math.hypot(1, t);
      F.push([x - o / l, z + (o * t) / l]);
      B.push([x + (T0 - o) / l, z - ((T0 - o) * t) / l]);
    }
    return [F, B];
  };
  /* 脇道の口の角(t=-1 手前, 1 奥) */
  const mouth = (v, t) => {
    let z = v.z + t * v.hw;
    for (let i = 0; i < 20; i++) z = vz(v, CANYON.wall(z)) + t * v.hw;
    return z;
  };
  const cuts = side.map(v => [mouth(v, -1), mouth(v, 1)]);
  let z0 = -640;
  for (const [a, b] of [...cuts, [640, 0]]) {
    cliff(...face(z0, a, 0, 36), top);
    z0 = b;
  }
  side.forEach((v, i) => {
    for (const t of [-1, 1]) {
      const x0 = CANYON.wall(cuts[i][t < 0 ? 0 : 1]),
        x1 = CANYON.wall(v.z) + v.len * 0.95,
        n = Math.round((x1 - x0) / 44),
        F = [],
        B = [];
      for (let j = 0; j <= n; j++) {
        const x = lerp(x0, x1, j / n);
        F.push([x, vz(v, x) + t * v.hw]);
        B.push([x, vz(v, x) + t * (v.hw + 36)]);
      }
      cliff(F, B, top);
    }
  });
  /* 崖の中ほどの棚。登る途中の足場と、谷底からの射線切り */
  for (const [a, b, t] of [
    [92, 214, 44],
    [-430, -300, 52],
    [440, 545, 36]
  ])
    cliff(...face(a, b, 30, 32), t);

  /* 谷底の古い道路。走るとダッシュの消費が少ない */
  {
    const strip = (o, w, y) => {
        const P = [];
        for (let z = -780; z < 780; z += 12) {
          const c = q => [cx(q) + o - w / 2, y, q],
            e = q => [cx(q) + o + w / 2, y, q];
          P.push(...c(z), ...c(z + 12), ...e(z), ...e(z), ...c(z + 12), ...e(z + 12));
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        return g;
      },
      glow = [-14, 14].map(o => strip(o, 0.8, 0.42));
    K.gs.push([strip(0, 50, 0.22), '#6f665b'], [strip(-23, 1, 0.34), '#d8c39a'], [strip(23, 1, 0.34), '#d8c39a']);
    for (const g of glow) W.add(mesh(g, new T.MeshBasicMaterial({ color: '#3fb8c4' }), false));
  }

  /* 岩の橋: 台地どうしをつなぐ。下はアーチ */
  {
    const z = 236,
      a = cx(z) - CANYON.w(-1, z) - 14,
      b = cx(z) + CANYON.w(1, z) + 14,
      n = 18,
      hw = 23,
      under = u => top - 15 - 52 * Math.abs(u) ** 2.6;
    K.both(s => {
      const P = [],
        C = [],
        k = new T.Color(),
        ring = i => {
          const u = (i / n) * 2 - 1,
            x = lerp(a, b, i / n) * s,
            y = under(u),
            e = 1.6 + 1.4 * Math.sin(i * 1.9),
            Z = z * s,
            m = (y + top) / 2;
          return [
            [x, top, Z - hw],
            [x, top, Z + hw],
            [x, m, Z + hw - 0.6 * e],
            [x, y + 5, Z + hw - 1.4 * e],
            [x, y, Z + hw * 0.62],
            [x, y, Z - hw * 0.62],
            [x, y + 5, Z - hw + 1.4 * e],
            [x, m, Z - hw + 0.6 * e]
          ];
        };
      for (let i = 0; i < n; i++) {
        const A = ring(i),
          B = ring(i + 1);
        for (let j = 0; j < 8; j++) {
          const q = [A[j], B[j], B[(j + 1) % 8], A[(j + 1) % 8]];
          k.set(j ? band((q[0][1] + q[2][1]) / 2) : '#d8a871');
          for (const e of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
            P.push(...q[e]);
            C.push(k.r, k.g, k.b);
          }
        }
        const x0 = lerp(a, b, i / n) * s,
          x1 = lerp(a, b, (i + 1) / n) * s,
          u = ((i + 0.5) / n) * 2 - 1;
        sol.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: z * s - hw, z1: z * s + hw, y0: under(u), h: top });
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      K.rs.push([g, 0]);
    });
  }
  /* 折れた鉄橋: 真ん中が落ちて、谷底に転がっている。すき間は跳んで渡れる */
  {
    const z = -424,
      a = cx(z) - CANYON.w(-1, z) - 6,
      b = cx(z) + CANYON.w(1, z) + 6,
      m = cx(z),
      deck = (x0, x1) => {
        K.A((x0 + x1) / 2, top - 4, z, x1 - x0, 4, 24, st);
        for (const q of [-1, 1]) {
          K.A((x0 + x1) / 2, top - 14, z + q * 9, x1 - x0, 10, 3, rs);
          K.D(x1 - x0, 1.4, 1.2, (x0 + x1) / 2, top + 5, z + q * 11.4, rs);
          for (let x = x0 + 4; x < x1; x += 13) K.D(1, 5, 1, x, top + 2.5, z + q * 11.4, rs);
        }
      };
    deck(a, m - 34);
    deck(m + 30, b);
    for (const x of [m - 62, m + 58]) {
      for (const q of [-1, 1]) K.A(x, 0, z + q * 8, 7, top - 14, 5, rs);
      for (const y of [22, 48]) K.A(x, y, z, 5, 4, 14, rs);
    }
    K.B(m - 4, z + 26, 58, 22, 11, st);
    K.D(58, 9, 3, m - 4, 15, z + 16, rs, 1, 0.2, 0.05);
  }

  /* 谷底に立つ岩の柱。道の両側に大きく間を空けて置く: [z, 真ん中からのずれ, 太さ, 高さ] */
  for (const [z, o, r, h] of [
    [126, -92, 25, 72],
    [176, 74, 19, 46],
    [318, -66, 27, 82],
    [368, 78, 18, 40],
    [486, -84, 24, 64],
    [500, 62, 15, 26]
  ])
    K.rock(cx(z) + o, z, r, h, rk, 0.84);

  /* 台地の岩山。大きく、間は広く */
  for (const [x, z, r, h] of [
    [312, -404, 56, 96],
    [182, -326, 28, 46],
    [478, -330, 34, 70],
    [330, -36, 48, 104],
    [478, -70, 28, 46],
    [470, 118, 38, 66],
    [306, 154, 26, 40],
    [486, 268, 40, 92],
    [360, 470, 46, 100],
    [500, 430, 26, 40],
    [176, -508, 34, 72]
  ])
    K.rock(x, z, r, h, rk, 0.84);
  for (const [x, z, r, h] of [
    [392, -474, 13, 18],
    [250, -470, 14, 20],
    [396, -300, 14, 20],
    [404, 40, 14, 20],
    [262, -92, 13, 18],
    [396, 190, 14, 20],
    [286, 420, 13, 18],
    [440, 360, 13, 18]
  ])
    K.rock(x, z, r, h, rk, 0.7);
  /* 脇道の上をまたぐ岩のアーチ */
  {
    const v = side[0],
      x = CANYON.wall(v.z) + 196;
    rockSpan(K, sol, x, vz(v, x), v.hw + 14, 13, 44, top - 6, rk);
  }

  /* 台地の採掘場の倉庫。両端が開いていて、走り抜けられる */
  {
    const x = 262,
      z = -258 - 24,
      y = gy(x, z) - 1;
    for (const q of [-1, 1]) {
      K.A(x - 30, y, z + q * 28, 32, 36, 4, '#9a8f7c');
      K.A(x + 28, y, z + q * 28, 36, 36, 4, '#9a8f7c');
      K.A(x - 1, y + 24, z + q * 28, 26, 12, 4, '#9a8f7c');
    }
    K.A(x, y + 36, z, 100, 4, 64, rs);
    for (const a of [-34, 0, 34]) K.D(4, 3, 60, x + a, y + 41, z, st);
    K.B(x + 26, z + 8, 26, 12, 13, ct[0]);
    K.B(x - 66, z - 26, 12, 26, 13, ct[1]);
  }
  /* 積み荷。見晴らしのよい所の、背の高さの隠れ場所 */
  for (const [x, z, w, d, h, c] of [
    [cx(60) + 108, 60, 12, 28, 14, 2],
    [cx(268) + 40, 268, 28, 12, 14, 0],
    [cx(430) - 30, 430, 12, 28, 14, 3],
    [410, 420, 28, 12, 14, 1],
    [420, -180 - 60, 12, 28, 14, 3]
  ])
    K.B(x, z, w, d, h, ct[c]);

  /* 真ん中の陸上戦艦。landShip は縦向きに作るので、横へ倒して1隻だけ置く */
  {
    const ox = 17,
      A = (x, y, z, w, ht, d, c) => {
        const X = z + ox,
          Z = -x;
        sol.push({ x0: X - d / 2, x1: X + d / 2, z0: Z - w / 2, z1: Z + w / 2, y0: y, h: y + ht });
        bx.push([d, ht, w, X, y + ht / 2, Z, c]);
      };
    landShip(
      {
        gy: () => 0,
        A,
        B: (x, z, w, d, ht, c) => A(x, -3, z, w, ht + 3, d, c),
        D: (w, ht, d, x, y, z, c, tp = 1, rx = 0, rz = 0) => bx.push([d, ht, w, z + ox, y, -x, c, tp, rz, -rx]),
        ramp(ax, a, b, q, w, lo, hi, c) {
          const n = Math.ceil((hi - lo) / 2),
            l = (b - a) / n;
          for (let k = 0; k < n; k++) {
            const t = lo + ((hi - lo) * (k + 1)) / n,
              H = clamp(t - lo, 1, 7);
            A(q, t - H, a + (k + 0.5) * l, w, H, Math.abs(l), c);
          }
        }
      },
      0,
      0
    );
  }

  /* 小石と枯れ草(見た目だけ) */
  for (let n = 0; n < 170; n++) {
    const x = (rnd() - 0.5) * 1040,
      z = (rnd() - 0.5) * 1040,
      y = gy(x, z);
    if (
      canyonRoad({ x, y, z }) ||
      Math.abs(gy(x + 5, z) - gy(x - 5, z)) > 4 ||
      sol.some(b => x > b.x0 - 4 && x < b.x1 + 4 && z > b.z0 - 4 && z < b.z1 + 4)
    )
      continue;
    if (n % 2)
      for (let i = 0; i < 5; i++)
        K.D(0.5, 3 + rnd() * 3, 0.5, x + rnd() * 5, y + 1, z + rnd() * 5, '#8a7a48', 0.1, rnd() - 0.5, rnd() - 0.5);
    else {
      const s = 1 + rnd() * 2.2;
      K.D(s * 1.5, s, s * 1.2, x, y + s * 0.2, z, rk[n % 5], 0.7, rnd() * 0.5, rnd() * 0.5);
    }
  }
  return K.done();
}
/* 岩のアーチ。z の向きにまたぐ。R0=幅の半分、r=太さ、H=高さ、y0=足元 */
function rockSpan(K, sol, x, z, R0, r, H, y0, cs) {
  K.both(s => {
    const g = new T.TorusGeometry(R0, r, 9, 24, PI),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i),
        Y = p.getY(i),
        Z = p.getZ(i),
        n = Math.sin(X * 0.13 + Y * 0.07) * Math.sin(Y * 0.11 + Z * 0.2);
      p.setXYZ(i, X * (1 + n * 0.05), (Y * H * (1 + n * 0.05)) / R0, Z * (1.15 + n * 0.16));
    }
    g.rotateY(PI / 2);
    g.translate(s * x, y0, s * z);
    K.rs.push([g, y => cs[Math.floor(Math.abs(y + 400) / 9) % cs.length]]);
    const N = 18,
      l = (PI * R0) / N,
      q = H / R0;
    for (let i = 0; i < N; i++) {
      const a = (PI * (i + 0.5)) / N,
        S = Math.sin(a),
        C = Math.abs(Math.cos(a)),
        cz = s * z + Math.cos(a) * R0,
        cy = y0 + S * H,
        w = S * l + C * r * 1.8,
        t = C * l * q + S * r * 1.5;
      sol.push({
        x0: s * x - r * 1.05,
        x1: s * x + r * 1.05,
        z0: cz - w / 2,
        z1: cz + w / 2,
        y0: cy - t / 2,
        h: cy + t / 2
      });
    }
  });
}
/* 崖や岸の壁。まっすぐな面なので走れる。F=前の縁の点、B=奥の縁の点(右側だけ渡すと、点対称に2つ作る)、t=上の高さ、
   band=高さごとの色、cap=上の面の色、amp=でこぼこの強さ。見た目のでこぼこは、当たりの面より内側へだけへこませる */
function cliffWall(K, sol, F, B, t, { band, cap, amp = 1 }) {
  const { gy } = K,
    /* 足元ほど暗く(日の当たりにくい所) */
    shade = (y, lo) =>
      '#' + new T.Color(band(y)).multiplyScalar(lerp(0.6, 1, clamp((y - lo - 3) / 26, 0, 1))).getHexString();
  for (const s of [-1, 1]) {
    const f = F.map(p => [p[0] * s, p[1] * s]),
      b = B.map(p => [p[0] * s, p[1] * s]),
      n = f.length - 1,
      P = [],
      C = [],
      k = new T.Color(),
      quad = (a, b2, c, d, col, out) => {
        /* 外向きになる順で貼る */
        const u = tv(b2, a),
          v = tv(d, a),
          N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
          L = N[0] * out[0] + N[1] * out[1] + N[2] * out[2] > 0 ? [a, b2, c, a, c, d] : [a, c, b2, a, d, c];
        k.set(col);
        for (const q of L) {
          P.push(...q);
          C.push(k.r, k.g, k.b);
        }
      };
    const tv = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
    /* 地面より低い所から立つ壁(運河)は、底の高さも決める */
    const lowest = Math.min(...F.map(q => gy(q[0], q[1])));
    for (let i = 0; i < n; i++) {
      const q = prism([f[i], f[i + 1], b[i + 1], b[i]], t, j => (j === 1 && i < n - 1) || (j === 3 && i > 0));
      if (lowest < 0) q.y0 = lowest - 3;
      sol.push(q);
    }
    /* 端の面も含めて一周する */
    const path = [b[0], ...f, b[n]];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i],
        e = path[i + 1],
        j = clamp(i - 1, 0, n - 1),
        mx = (f[j][0] + f[j + 1][0] + b[j][0] + b[j + 1][0]) / 4,
        mz = (f[j][1] + f[j + 1][1] + b[j][1] + b[j + 1][1]) / 4,
        l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1;
      let nx = (e[1] - a[1]) / l,
        nz = -(e[0] - a[0]) / l;
      if (nx * ((a[0] + e[0]) / 2 - mx) + nz * ((a[1] + e[1]) / 2 - mz) < 0) {
        nx = -nx;
        nz = -nz;
      }
      const m = Math.max(1, Math.round(l / 9)),
        base = Math.min(gy(a[0], a[1]), gy(e[0], e[1])) - 3,
        /* 段は決まった高さで切る(地層がまっすぐ通って見えるように) */
        ys = [base];
      for (let q = Math.floor(base / 7.5) + 1; q * 7.5 < t - 2; q++) ys.push(q * 7.5);
      ys.push(t);
      const rows = ys.length - 1,
        at = (u, r) => {
          const x = lerp(a[0], e[0], u / m),
            z = lerp(a[1], e[1], u / m),
            y = ys[r],
            X = x * s,
            Z = z * s,
            /* 縦の溝と、横の硬い層 */
            g =
              r === rows || u === 0 || u === m
                ? 0
                : amp *
                  (1.1 * (0.5 + 0.5 * Math.sin(X * 0.21 + Z * 0.27)) +
                    0.9 * (0.5 + 0.5 * Math.sin(ys[r] * 0.32 + X * 0.03)));
          return [x - nx * g, y, z - nz * g];
        };
      for (let u = 0; u < m; u++)
        for (let r = 0; r < rows; r++)
          quad(at(u, r), at(u + 1, r), at(u + 1, r + 1), at(u, r + 1), shade((ys[r] + ys[r + 1]) / 2, base), [
            nx,
            0,
            nz
          ]);
    }
    for (let i = 0; i < n; i++)
      quad(
        [f[i][0], t, f[i][1]],
        [f[i + 1][0], t, f[i + 1][1]],
        [b[i + 1][0], t, b[i + 1][1]],
        [b[i][0], t, b[i][1]],
        cap,
        [0, 1, 0]
      );
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    K.rs.push([g, 0]);
  }
}
