/* ===== 海上コース(レース専用) =====
   海の上を1周する長い走路。真ん中の線を SEA.P の点で決め、なめらかにつないで、約14mごとの板(SEA_S)に切る。
   場所はすべて「点の番号」で書く(5.5 = 5番と6番の真ん中)。1区間は約250m。
   gap=床が抜けている所、wall=高い壁(走れる)、roof=屋根、box=積んだコンテナ、gate=順番に通る門。
   動く仕掛け(ob)と加速の床(pad)は、当たりも動きも src/game/race.js */
const SEA = {
  step: 14,
  w: 32,
  /* x, 高さ, z, 幅の半分 */
  P: [
    [-480, 50, 780, 38],
    [-160, 50, 790, 38],
    [180, 50, 780, 38],
    [500, 54, 740, 34],
    [740, 60, 580, 34],
    [810, 64, 330, 30],
    [800, 64, 80, 30],
    [780, 64, -170, 30],
    [740, 60, -420, 30],
    [580, 60, -650, 32],
    [320, 60, -760, 22],
    [40, 60, -770, 22],
    [-220, 70, -740, 32],
    [-480, 110, -700, 34],
    [-720, 106, -520, 40],
    [-800, 72, -260, 44],
    [-760, 46, 10, 40],
    [-600, 46, 230, 36],
    [-330, 46, 310, 38],
    [-40, 46, 300, 38],
    [230, 50, 305, 34],
    [380, 56, 420, 34],
    [230, 60, 540, 32],
    [-60, 60, 545, 32],
    [-340, 56, 540, 32],
    [-620, 52, 520, 34],
    [-790, 50, 640, 34],
    [-700, 50, 765, 36]
  ],
  gap: [
    [5.35, 5.75],
    [6.1, 6.5],
    [10.25, 10.66],
    [10.76, 11.2],
    [12.2, 12.42],
    [12.68, 12.9],
    [13.2, 13.4],
    [23.95, 24.3]
  ],
  /* 始まり、終わり、左の高さ、右の高さ */
  wall: [
    [3, 5, 0, 44],
    [7, 9, 40, 40],
    [9, 10.1, 0, 40],
    [10.1, 11.4, 64, 64],
    [13.7, 15, 0, 34],
    [16.9, 18, 0, 30],
    [20, 22, 40, 0],
    [25, 27.3, 38, 0]
  ],
  roof: [[7.15, 8.75]],
  gate: [2.6, 4.2, 5.2, 6.8, 8.9, 10.15, 11.45, 12.98, 13.8, 15.1, 16.4, 17.9, 19.4, 21, 22.6, 24.5, 26, 0.62],
  start: 0.42,
  /* 場所, 横のずれ(左が+) */
  pad: [
    [1.15, 12],
    [1.75, -14],
    [3.1, 0],
    [4.9, 12],
    [6.75, 0],
    [8.8, -10],
    [10.02, 0],
    [11.6, 0],
    [14.25, 16],
    [14.7, -16],
    [15.35, 0],
    [17.6, 14],
    [21.6, -12],
    [22.3, 0],
    [23.75, 0],
    [25, 8],
    [27.4, 0]
  ],
  /* 跳ね上げる床。幅いっぱい */
  jump: [5.26, 6.01, 10.16, 10.67, 12.11, 12.59, 13.11, 23.86],
  /* 動く仕掛け: p=横から突き出す柱、r=回る腕、d=落ちてくる板 */
  ob: [
    { t: 'p', u: 7.35, s: 1, h: 0 },
    { t: 'p', u: 7.62, s: -1, h: 0.35 },
    { t: 'p', u: 7.89, s: 1, h: 0.7 },
    { t: 'p', u: 8.16, s: -1, h: 0.1 },
    { t: 'p', u: 8.43, s: 1, h: 0.5 },
    { t: 'r', u: 16.1, s: 1, h: 0 },
    { t: 'r', u: 16.75, s: -1, h: 0.4 },
    { t: 'r', u: 17.3, s: 1, h: 0.2 },
    { t: 'd', u: 22.85, s: 1, h: 0 },
    { t: 'd', u: 23.2, s: -1, h: 0.5 },
    { t: 'd', u: 23.52, s: 1, h: 0.25 }
  ],
  /* コンテナの山: 場所, 横のずれ, 段数, 色 */
  box: [
    [14.45, 22, 2, 0],
    [14.45, -26, 2, 1],
    [14.95, 0, 2, 2],
    [15.4, 26, 2, 3],
    [15.4, -26, 2, 0],
    [15.8, 4, 2, 1],
    [18.15, 20, 2, 2],
    [18.4, -18, 3, 3],
    [18.68, 14, 2, 0],
    [18.68, 32, 3, 1],
    [18.95, -10, 3, 2],
    [18.95, -30, 2, 3],
    [19.2, 22, 2, 1],
    [19.75, -14, 2, 0]
  ]
};
/* 走路の1枚ずつ: 位置 x,y,z・進む向き tx,tz・左の向き nx,nz・幅 w・番号 u・始まりからの長さ s */
const SEA_S = (() => {
  const P = SEA.P,
    n = P.length,
    at = (u, k) => {
      const i = Math.floor(u),
        f = u - i,
        [a, b, c, d] = [-1, 0, 1, 2].map(q => P[(i + q + n) % n][k]);
      if (k === 3) return lerp(b, c, f * f * (3 - 2 * f));
      return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
    },
    L = [];
  let l = 0,
    x = at(0, 0),
    z = at(0, 2),
    next = 0;
  for (let u = 0; u < n; u += 0.002) {
    const X = at(u, 0),
      Z = at(u, 2);
    l += Math.hypot(X - x, Z - z);
    x = X;
    z = Z;
    if (l >= next) {
      L.push({ x, y: at(u, 1), z, w: at(u, 3), u, s: l });
      next += SEA.step;
    }
  }
  if (l - L[L.length - 1].s < 6) L.pop();
  SEA.len = l;
  L.forEach((a, i) => {
    const p = L[(i + L.length - 1) % L.length],
      q = L[(i + 1) % L.length],
      d = Math.hypot(q.x - p.x, q.z - p.z);
    a.tx = (q.x - p.x) / d;
    a.tz = (q.z - p.z) / d;
    a.nx = a.tz;
    a.nz = -a.tx;
  });
  return L;
})();
/* 番号 u の所。o=横のずれ(左が+) */
function seaAt(u, o = 0) {
  const L = SEA_S,
    n = SEA.P.length;
  u = ((u % n) + n) % n;
  let i = Math.min(L.length - 1, Math.floor((u / n) * L.length));
  while (i > 0 && L[i].u > u) i--;
  while (i < L.length - 1 && L[i + 1].u <= u) i++;
  const a = L[i],
    b = L[(i + 1) % L.length],
    f = clamp((u - a.u) / ((b.u > a.u ? b.u : n) - a.u), 0, 1),
    q = { i: i + f };
  for (const k of ['x', 'y', 'z', 'w', 'tx', 'tz', 'nx', 'nz']) q[k] = lerp(a[k], b[k], f);
  q.x += q.nx * o;
  q.z += q.nz * o;
  q.yaw = Math.atan2(-q.tx, -q.tz);
  return q;
}
const seaGap = u => SEA.gap.some(([a, b]) => u >= a && u < b),
  seaWall = (u, side) => {
    const w = SEA.wall.find(q => u >= q[0] && u < q[1]);
    return w ? w[side ? 2 : 3] : 0;
  };
/* 海面の絵(海上コースと大孤島) */
const seaTex = () =>
  canvas(512, 512, g => {
    g.fillStyle = '#2f8fa6';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const x = rnd() * 512,
        y = rnd() * 512,
        l = 14 + rnd() * 60;
      g.strokeStyle = rnd() < 0.55 ? `rgba(190,240,245,${0.1 + rnd() * 0.24})` : `rgba(10,60,90,${0.12 + rnd() * 0.2})`;
      g.lineWidth = 1 + rnd() * 3;
      for (const X of [x, x - 512]) {
        g.beginPath();
        g.moveTo(X, y);
        g.quadraticCurveTo(X + l / 2, y - 5 - rnd() * 6, X + l, y);
        g.stroke();
      }
    }
  });
function mkSea(W, sol) {
  const S = SEA_S,
    n = S.length,
    { P: PP } = SEA,
    COL = { deck: '#b9c2cc', dk2: '#a7b1bd', line: '#f4efe4', side: '#4b5666', rim: '#ff7a3c', wall: '#d8dde3' },
    CT = ['#d2573a', '#3f87b5', '#e0a63c', '#5b9a72'],
    /* 前後で分けて、後ろの区画を描かずに済ませる */
    NC = 12,
    ch = Array.from({ length: NC }, () => ({ L: [], G: [] })),
    of = i => ch[Math.floor(((((i % n) + n) % n) / n) * NC)],
    quad = (L, a, b, c, d, col) => L.push([a, b, c, d, col]),
    /* 向きの付いた箱 */
    bx = (L, x, y, z, hx, hy, hz, yaw, col, tp = 1) => {
      const c = Math.cos(yaw),
        s = Math.sin(yaw),
        p = (a, b, e) => {
          const k = b > 0 ? tp : 1,
            X = a * hx * k,
            Z = e * hz * k;
          return [x + X * c + Z * s, y + b * hy, z - X * s + Z * c];
        };
      quad(L, p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), col);
      quad(L, p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), col);
      for (const [a, e, b, f] of [
        [-1, 1, 1, 1],
        [1, 1, 1, -1],
        [1, -1, -1, -1],
        [-1, -1, -1, 1]
      ])
        quad(L, p(a, -1, e), p(b, -1, f), p(b, 1, f), p(a, 1, e), col);
    },
    e = (q, o, y) => [q.x + q.nx * o, q.y + y, q.z + q.nz * o];
  /* 走路と壁 */
  for (let i = 0; i < n; i++) {
    const a = S[i],
      b = S[(i + 1) % n],
      { L, G } = of(i),
      gp = seaGap(a.u),
      A = (o, y = 0) => e(a, o, y),
      B = (o, y = 0) => e(b, o, y),
      xz = p => [p[0], p[2]];
    if (!gp) {
      const q = prism(
        [xz(A(a.w)), xz(B(b.w)), xz(B(-b.w)), xz(A(-a.w))],
        Math.min(a.y, b.y),
        j => (j === 1 && !seaGap(b.u)) || (j === 3 && !seaGap(S[(i + n - 1) % n].u))
      );
      q.y0 = Math.min(a.y, b.y) - 8;
      /* 坂: 上の面を平面の式で持つ(collision.js の floorAt) */
      const l = Math.hypot(b.x - a.x, b.z - a.z),
        g = (b.y - a.y) / l;
      if (Math.abs(b.y - a.y) > 0.05) q.sp = [a.tx * g, a.tz * g, a.y - (a.tx * a.x + a.tz * a.z) * g];
      sol.push(q);
      /* 床: 3列に塗り分ける */
      const alt = (i >> 1) % 2,
        m = [-1, -0.34, 0.34, 1];
      for (let k = 0; k < 3; k++)
        quad(
          L,
          A(m[k] * a.w),
          B(m[k] * b.w),
          B(m[k + 1] * b.w),
          A(m[k + 1] * a.w),
          k === 1 && alt ? COL.dk2 : COL.deck
        );
      if (i % 3 === 0)
        for (const s of [-0.34, 0.34])
          quad(
            L,
            A(s * a.w - 0.7, 0.12),
            B(s * b.w - 0.7, 0.12),
            B(s * b.w + 0.7, 0.12),
            A(s * a.w + 0.7, 0.12),
            COL.line
          );
      quad(L, A(a.w - 6, -8), B(b.w - 6, -8), B(-b.w + 6, -8), A(-a.w + 6, -8), COL.side);
      for (const s of [1, -1]) {
        const [p, q2] = s > 0 ? [B, A] : [A, B],
          [wp, wq] = s > 0 ? [b.w, a.w] : [a.w, b.w];
        quad(L, p(s * (wp - 6), -8), q2(s * (wq - 6), -8), q2(s * (wq + 3), -1), p(s * (wp + 3), -1), COL.side);
      }
      /* 抜けた床の手前と向こうの、黄色い縁 */
      if (seaGap(b.u) || seaGap(S[(i + n - 1) % n].u)) {
        const f = seaGap(b.u) ? 0.7 : 0,
          mix = (o, t, y) => {
            const p = A(o * a.w, y),
              r = B(o * b.w, y);
            return p.map((v, k) => lerp(v, r[k], t));
          };
        for (let k = -5; k < 5; k++)
          quad(
            L,
            mix(k / 5, f, 0.16),
            mix(k / 5, f + 0.3, 0.16),
            mix((k + 1) / 5, f + 0.3, 0.16),
            mix((k + 1) / 5, f, 0.16),
            k & 1 ? '#ffc93c' : '#2b313c'
          );
        const z = seaGap(b.u) ? B : A,
          w = seaGap(b.u) ? b.w : a.w;
        const y = seaGap(b.u) ? [-w, w] : [w, -w];
        quad(L, z(y[0], -8), z(y[1], -8), z(y[1], 0), z(y[0], 0), COL.side);
      }
    }
    for (const s of [1, -1]) {
      const H = seaWall(a.u, s > 0),
        h = H || (gp ? 0 : 4);
      if (!h) continue;
      const t = H ? 5 : 3,
        u0 = s * a.w,
        u1 = s * b.w,
        v0 = s * (a.w + t),
        v1 = s * (b.w + t),
        lo = gp ? -26 : -1;
      const q = prism([xz(A(u0)), xz(B(u1)), xz(B(v1)), xz(A(v0))], Math.max(a.y, b.y) + h, j => j === 1 || j === 3);
      q.y0 = Math.min(a.y, b.y) + lo - 6;
      sol.push(q);
      const F = (p, r, x, y, c, LL = L) => (s > 0 ? quad(LL, r, p, x, y, c) : quad(LL, p, r, y, x, c));
      if (H) {
        /* 走れる壁: 3段の板と光る線 */
        const m = [lo, H * 0.32, H * 0.38, H * 0.9, H];
        for (let k = 0; k < 4; k++)
          F(
            A(u0, m[k]),
            B(u1, m[k]),
            A(u0, m[k + 1]),
            B(u1, m[k + 1]),
            k === 1 ? COL.rim : k === 3 ? COL.side : i % 4 ? COL.wall : '#c3cad2'
          );
        F(B(v1, lo), A(v0, lo), B(v1, H), A(v0, H), '#8e99a8');
        F(
          A(u0 - s * 0.15, H * 0.62),
          B(u1 - s * 0.15, H * 0.62),
          A(u0 - s * 0.15, H * 0.62 + 1.4),
          B(u1 - s * 0.15, H * 0.62 + 1.4),
          i % 2 ? '#7fe9ff' : '#d9fbff',
          G
        );
      } else {
        F(A(u0, -1), B(u1, -1), A(u0, h), B(u1, h), i % 2 ? COL.rim : COL.line);
        F(B(v1, -1), A(v0, -1), B(v1, h), A(v0, h), COL.side);
      }
      s > 0
        ? quad(L, A(u0, h), A(v0, h), B(v1, h), B(u1, h), H ? COL.side : COL.line)
        : quad(L, A(v0, h), A(u0, h), B(u1, h), B(v1, h), H ? COL.side : COL.line);
    }
    /* 屋根: 梁と、すき間から入る光 */
    if (SEA.roof.some(([p, q]) => a.u >= p && a.u < q)) {
      const q = prism(
        [xz(A(a.w)), xz(B(b.w)), xz(B(-b.w)), xz(A(-a.w))],
        Math.max(a.y, b.y) + 46,
        j => j === 1 || j === 3
      );
      q.y0 = Math.min(a.y, b.y) + 40;
      sol.push(q);
      quad(L, A(-a.w - 5, 40), A(a.w + 5, 40), B(b.w + 5, 40), B(-b.w - 5, 40), i % 2 ? '#5d6878' : '#6b7787');
      quad(L, A(-a.w - 5, 46), B(-b.w - 5, 46), B(b.w + 5, 46), A(a.w + 5, 46), '#a7b1bd');
      if (i % 2) quad(G, A(-9, 39.7), A(9, 39.7), B(9, 39.7), B(-9, 39.7), '#fff3d0');
    }
    /* 海まで届く柱 */
    if (i % 7 === 0 && !gp) {
      const yw = Math.atan2(-a.tx, -a.tz);
      for (const s of [1, -1]) {
        const p = A(s * (a.w - 12));
        bx(L, p[0], (a.y - 8) / 2 - 2, p[2], 4, (a.y - 8) / 2 + 2, 5, yw, '#7c8796', 0.8);
      }
      bx(L, a.x, a.y - 11, a.z, a.w - 4, 3, 5, yw, '#5f6b7b');
    }
  }
  /* コンテナの山 */
  for (const [u, o, k, c] of SEA.box) {
    const q = seaAt(u, o),
      { L } = of(q.i),
      cs = Math.cos(q.yaw),
      sn = Math.sin(q.yaw),
      p = (a, b) => [q.x + a * cs + b * sn, q.z - a * sn + b * cs];
    for (let j = 0; j < k; j++) {
      const c2 = CT[(c + j) % 4];
      bx(L, q.x, q.y + 6 + j * 12, q.z, 6.4, 5.8, 15, q.yaw, c2);
      for (let r = -4; r <= 4; r++) {
        const [x, z] = p(0, r * 3.2);
        bx(L, x, q.y + 6 + j * 12, z, 6.7, 4.8, 0.5, q.yaw, c2);
      }
    }
    const b = prism([p(-6.7, -15), p(6.7, -15), p(6.7, 15), p(-6.7, 15)], q.y + k * 12);
    b.y0 = q.y - 1;
    sol.push(b);
  }
  /* 加速の床と、跳ね上げる床 */
  for (const [u, o] of [...SEA.pad, ...SEA.jump.map(v => [v, null])]) {
    const jp = o === null,
      N = jp ? 5 : 1;
    for (let c = 0; c < N; c++)
      for (let k = 0; k < 4; k++) {
        const w = PP[Math.floor(u)][3],
          q = seaAt(u + k * 0.022, jp ? ((c - 2) * w) / 2.6 : o),
          { G } = of(q.i),
          z = (a, b) => [q.x + q.nx * a + q.tx * b, q.y + 0.35, q.z + q.nz * a + q.tz * b],
          col = jp ? '#ff7ad0' : '#48f0ff',
          h = jp ? 5 : 10;
        quad(G, z(0, 6), z(h, 0), z(h, -2.6), z(0, 3.4), col);
        quad(G, z(0, 6), z(0, 3.4), z(-h, -2.6), z(-h, 0), col);
      }
  }
  /* 門の枠。最後の門(出発点)だけ大きい */
  SEA.gate.forEach((u, i) => {
    const q = seaAt(u),
      { L, G } = of(q.i),
      last = i === SEA.gate.length - 1,
      h = last ? 60 : 44,
      in7 = SEA.roof.some(([a, b]) => u >= a && u < b);
    if (in7) return;
    for (const s of [1, -1]) {
      const x = q.x + q.nx * s * (q.w + 5),
        z = q.z + q.nz * s * (q.w + 5);
      bx(L, x, q.y + h / 2 - 4, z, 2.6, h / 2 + 4, 3.4, q.yaw, last ? COL.rim : '#5d6878');
      bx(G, x - q.nx * s * 2.8, q.y + h / 2, z - q.nz * s * 2.8, 0.4, h / 2 - 4, 1, q.yaw, '#ffe08a');
    }
    bx(L, q.x, q.y + h, q.z, q.w + 8, last ? 7 : 3, 4, q.yaw, last ? '#2b313c' : '#5d6878');
    if (last)
      for (let k = 0; k < 24; k++)
        for (const r of [0, 1])
          for (const f of [-1, 1])
            if ((k + r) % 2) {
              const o = (k - 11.5) * 3.3;
              bx(
                L,
                q.x + q.nx * o - q.tx * f * 4.1,
                q.y + h - 2 + r * 4,
                q.z + q.nz * o - q.tz * f * 4.1,
                1.65,
                2,
                0.2,
                q.yaw,
                COL.line
              );
            }
  });
  {
    /* 出発の白黒の線 */
    for (let k = 0; k < 20; k++)
      for (const r of [0, 1]) {
        const g = seaAt(0.62, (k - 9.5) * 3.7);
        bx(
          of(g.i).L,
          g.x + g.tx * (r * 3.7 - 2),
          g.y + 0.1,
          g.z + g.tz * (r * 3.7 - 2),
          1.85,
          0.12,
          1.85,
          g.yaw,
          (k + r) % 2 ? '#f4efe4' : '#2b313c'
        );
      }
  }
  /* まわりの景色: 観客席、灯台、荷揚げのクレーン、貨物船、島 */
  const D = [],
    DG = [];
  for (let k = 0; k < 7; k++) {
    const x = -420 + k * 96;
    for (let r = 0; r < 5; r++) bx(D, x, 42 + r * 9, 862 + r * 10, 44, 4.5, 6, 0, r % 2 ? '#e9e4d8' : '#c9d2dc');
    bx(D, x, 20, 886, 44, 20, 28, 0, '#8e99a8');
    bx(D, x, 108, 884, 46, 1.6, 34, 0, '#ff7a3c');
    for (const s of [-1, 1]) bx(D, x + s * 40, 74, 912, 2, 34, 2, 0, '#5d6878');
    for (let i = 0; i < 26; i++)
      bx(
        D,
        x - 40 + rnd() * 80,
        48.5 + (i % 5) * 9,
        860 + (i % 5) * 10,
        1,
        1.9,
        0.9,
        0,
        ['#ff7a3c', '#3f87b5', '#f4efe4', '#ffc93c'][i % 4]
      );
  }
  const crane = (x, z, y) => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) bx(D, x + a * 26, 70, z + b * 16, 3.4, 70, 3.4, y, '#d2573a');
    bx(D, x, 142, z, 32, 4, 20, y, '#d2573a');
    const c = Math.cos(y),
      s = Math.sin(y);
    bx(D, x + s * 70, 150, z + c * 70, 5, 4, 130, y, '#e8764f');
    bx(D, x, 172, z, 3, 22, 3, y, '#d2573a');
    bx(D, x + s * 120, 128, z + c * 120, 8, 5, 12, y, '#ffc93c');
    bx(D, x + s * 120, 141, z + c * 120, 0.6, 8, 0.6, y, '#2b313c');
  };
  crane(-150, 60, 2.6);
  crane(330, -120, 0.4);
  crane(520, -330, 3.6);
  const ship = (x, z, y, L0) => {
    const c = Math.cos(y),
      s = Math.sin(y),
      at = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    bx(D, x, 12, z, 30, 14, L0, y, '#38465a');
    bx(D, x, 27, z, 31, 1.2, L0 + 1, y, '#d2573a');
    const [bX, bZ] = at(0, -L0 + 20);
    bx(D, bX, 50, bZ, 24, 24, 12, y, '#e9e4d8');
    bx(DG, bX, 64, bZ, 24.4, 2, 12.4, y, '#ffe9a8');
    for (let i = 0; i * 34 < L0 * 2 - 90; i++)
      for (let k = -2; k < 2; k++)
        for (let j = 0; j < 1 + ((i * 3 + k * 5 + 30) % 3); j++) {
          const [X, Z] = at(k * 14 + 7, -L0 + 60 + i * 34);
          bx(D, X, 34 + j * 12, Z, 6.4, 5.8, 15, y, CT[(i + j + k + 8) % 4]);
        }
  };
  ship(60, -330, 1.2, 150);
  ship(-420, -160, 0.5, 120);
  ship(1180, 300, 0.1, 190);
  ship(-1250, -300, 2.9, 190);
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * PI * 2 + rnd() * 0.15,
      r = 1350 + rnd() * 420,
      h = 60 + rnd() * 190,
      w = 110 + rnd() * 200;
    bx(D, Math.sin(a) * r, h * 0.3 - 8, Math.cos(a) * r, w, h * 0.34, w * 0.8, rnd() * 3, '#8a9a86', 0.62);
    bx(D, Math.sin(a) * r, h * 0.78 - 8, Math.cos(a) * r, w * 0.55, h * 0.3, w * 0.44, rnd() * 3, '#6f8a70', 0.4);
  }
  /* 灯台 */
  bx(D, -20, 14, -520, 40, 22, 34, 0.3, '#8d8a80', 0.7);
  for (let k = 0; k < 5; k++)
    bx(D, -20, 48 + k * 24, -520, 11 - k, 12, 11 - k, 0.3, k % 2 ? '#d2573a' : '#f4efe4', 0.94);
  bx(DG, -20, 162, -520, 6, 5, 6, 0.3, '#fff0b8');
  bx(D, -20, 170, -520, 9, 2, 9, 0.3, '#2b313c', 0.4);
  const build = L => {
      const p = [],
        c = [],
        k = new T.Color(),
        uv = [],
        U = new T.Vector3(),
        Q = new T.Vector3();
      for (const [a, b, d, f, col] of L) {
        k.set(col);
        for (const v of [a, b, d, a, d, f]) {
          p.push(...v);
          c.push(k.r, k.g, k.b);
        }
        U.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(Q.set(f[0] - a[0], f[1] - a[1], f[2] - a[2]));
        const flat = Math.abs(U.y) > Math.max(Math.abs(U.x), Math.abs(U.z)),
          sx = Math.abs(U.x) > Math.abs(U.z);
        for (const v of [a, b, d, a, d, f])
          uv.push(flat ? v[0] / 46 : (sx ? v[2] : v[0]) / 46, (flat ? v[2] : v[1]) / 46);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      return g;
    },
    M = detail(new T.MeshLambertMaterial({ vertexColors: true, map: grimeTex(true), side: T.DoubleSide }), 2),
    MG = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { L, G } of ch) {
    W.add(mesh(build(L), M));
    if (G.length) W.add(mesh(build(G), MG, false));
  }
  W.add(mesh(build(D), M, false), mesh(build(DG), MG, false));
  /* 海 */
  const wt = seaTex();
  wt.repeat.set(34, 34);
  const sea = new T.Mesh(new T.PlaneGeometry(5200, 5200).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: wt }));
  sea.receiveShadow = false;
  W.add(sea);
  /* 動く仕掛けの見た目 */
  const ob = SEA.ob.map(o => {
    const q = seaAt(o.u),
      g = new T.Group(),
      L = [],
      G = [];
    let half;
    if (o.t === 'p') {
      half = [q.w * 0.62, 11, 9];
      bx(L, 0, 0, 0, half[0], half[1], half[2], 0, '#e0a63c');
      for (let k = -3; k < 4; k++) bx(L, k * 5, 0, 0, 1.2, half[1] + 0.2, half[2] + 0.2, 0, '#2b313c');
      bx(L, -o.s * half[0], 0, 0, 1.6, half[1] + 1.4, half[2] + 1.4, 0, '#d2573a');
    } else if (o.t === 'r') {
      half = [q.w * 0.92, 2.6, 2.6];
      bx(L, 0, 0, 0, half[0], half[1], half[2], 0, '#e0a63c');
      for (let k = -4; k <= 4; k += 2)
        bx(L, (k * half[0]) / 4.6, 0, 0, 2, half[1] + 0.25, half[2] + 0.25, 0, '#2b313c');
      for (const s of [-1, 1]) bx(L, s * half[0], 0, 0, 3.4, 3.6, 3.6, 0, '#d2573a');
      bx(L, 0, 2, 0, 5, 7, 5, 0, '#5d6878');
      bx(G, 0, 9.4, 0, 2.6, 1, 2.6, 0, '#ff5b3a');
    } else {
      half = [q.w * 0.5, 13, 5];
      bx(L, 0, 0, 0, half[0], half[1], half[2], 0, '#8e99a8');
      bx(L, 0, -half[1] + 2.4, 0, half[0] + 0.5, 2.6, half[2] + 0.5, 0, '#d2573a');
      bx(L, 0, 4, 0, half[0] + 0.3, 1.4, half[2] + 0.3, 0, '#ffc93c');
      /* 支える門 */
      const D2 = [];
      for (const s of [1, -1])
        bx(D2, q.x + q.nx * s * (q.w + 5), q.y + 26, q.z + q.nz * s * (q.w + 5), 3.4, 32, 6, q.yaw, '#5d6878');
      bx(D2, q.x, q.y + 60, q.z, q.w + 8, 4, 7, q.yaw, '#5d6878');
      W.add(mesh(build(D2), M));
    }
    g.add(mesh(build(L), M));
    if (G.length) g.add(mesh(build(G), MG, false));
    g.rotation.y = q.yaw;
    W.add(g);
    return { ...o, q, g, half, p: V(), yaw: q.yaw };
  });
  return {
    ob,
    sea: wt,
    gates: SEA.gate.map(u => {
      const q = seaAt(u);
      return [q.x, q.y + 9, q.z, q.yaw].map(v => Math.round(v * 100) / 100);
    })
  };
}
