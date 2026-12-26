/* 街 */
const S = 110,
  NB = 5,
  solids = [],
  roofs = [];
/* 中心から端までの長さ。マップごとに maps.js の lim で変わる */
let LIM = 374;
function mkCity(scene, solids, roofs) {
  const road = canvas(1024, 1024, g => {
    const u = 1024 / S,
      r = (x, y, w, h, c) => {
        g.fillStyle = c;
        g.fillRect(x * u, y * u, w * u, h * u);
      };
    r(0, 0, S, S, '#5d5f73');
    r(17, 17, 76, 76, '#b9a49c');
    r(18, 18, 74, 74, '#a8958f');
    g.strokeStyle = '#97857f';
    g.lineWidth = 2;
    for (let i = 18; i < 92; i += 4) {
      g.strokeRect(18 * u, i * u, 74 * u, 0);
      g.strokeRect(i * u, 18 * u, 0, 74 * u);
    }
    for (let i = 22; i < 88; i += 9)
      for (const e of [0, S - 0.35]) {
        r(i, e, 5, 0.35, '#f3e3c8');
        r(e, i, 0.35, 5, '#f3e3c8');
      }
    for (let i = 1; i < 17; i += 2.4)
      for (const a of [11.5, 94.5])
        for (const o of [0, S - 17]) {
          r(i + o, a, 1.2, 4, '#e9dccb');
          r(a, i + o, 4, 1.2, '#e9dccb');
        }
  });
  road.repeat.set(21, 21);
  {
    const G = (S * 21) / 2,
      m = new T.MeshLambertMaterial({ map: road });
    road.repeat.set(1, 1);
    for (const [a, b, c, d] of [
      [-G, G, -G, -400],
      [-G, G, 400, G],
      [-G, -400, -400, 400],
      [400, G, -400, 400]
    ]) {
      const g = new T.PlaneGeometry(b - a, d - c),
        p = g.attributes.position,
        u = g.attributes.uv;
      g.rotateX(-PI / 2);
      g.translate((a + b) / 2, 0, (c + d) / 2);
      for (let i = 0; i < 4; i++) u.setXY(i, (p.getX(i) + S / 2) / S, -(p.getZ(i) + S / 2) / S);
      const o = new T.Mesh(g, m);
      o.receiveShadow = true;
      scene.add(o);
    }
  }
  const P = [],
    N = [],
    U = [],
    C = [],
    roofL = [],
    far = [],
    cols = ['#f0d9c4', '#d99f88', '#c9b8c0', '#8fa3b5', '#e8c793', '#b7818a', '#a9c0bd'];
  const face = (a, b, c, d, n, u, v, k) => {
    for (const [p, s, t] of [
      [a, 0, 0],
      [b, 1, 0],
      [c, 1, 1],
      [a, 0, 0],
      [c, 1, 1],
      [d, 0, 1]
    ]) {
      P.push(...p);
      N.push(...n);
      U.push(s * u, t * v);
      C.push(k.r, k.g, k.b);
    }
  };
  const tower = (x, z, w, d, h, col, solid = true, y = 0) => {
    const a = x - w / 2,
      b = x + w / 2,
      c = z - d / 2,
      e = z + d / 2,
      k = new T.Color(AGE(col, 0.66)),
      u = Math.max(1, Math.round(w / 7.2)) / 4,
      v = Math.max(1, Math.round((h - y) / 7.2)) / 4,
      s = Math.max(1, Math.round(d / 7.2)) / 4;
    face([a, y, e], [b, y, e], [b, h, e], [a, h, e], [0, 0, 1], u, v, k);
    face([b, y, c], [a, y, c], [a, h, c], [b, h, c], [0, 0, -1], u, v, k);
    face([b, y, e], [b, y, c], [b, h, c], [b, h, e], [1, 0, 0], s, v, k);
    face([a, y, c], [a, y, e], [a, h, e], [a, h, c], [-1, 0, 0], s, v, k);
    if (y) roofL.push([w, 0.8, d, x, y + 0.3, z, '#5a5568']);
    roofL.push([w + 0.8, 1.2, d + 0.8, x, h - 0.5, z, k.clone().multiplyScalar(0.72)]);
    if (solid) {
      solids.push(y ? { x0: a, x1: b, z0: c, z1: e, h, y0: y } : { x0: a, x1: b, z0: c, z1: e, h });
      if (h < 56 && w > 18 && d > 18) roofs.push(V(x, h, z));
      else {
        const q = Math.min(w, d);
        roofL.push(
          [q * 0.35, 3, q * 0.3, x - q * 0.2, h + 1.5, z + q * 0.15, '#8f8790'],
          [0.5, 11, 0.5, x + q * 0.3, h + 5, z - q * 0.3, '#c4574a']
        );
      }
    }
  };
  for (let i = -NB; i <= NB; i++)
    for (let j = -NB; j <= NB; j++) {
      const x = i * S,
        z = j * S;
      if (Math.abs(i) <= 3 && Math.abs(j) <= 3) continue;
      const q = rnd(),
        big = 14 + rnd() * Math.max(18, 95 - Math.hypot(i, j) * 9),
        pick = () => cols[(rnd() * cols.length) | 0];
      if (q < 0.25) tower(x, z, 58, 58, 18 + rnd() * 24, pick());
      else if (q < 0.55) for (const s of [-1, 1]) tower(x + s * 18, z, 28, 62, 16 + rnd() * big * 1.3, pick());
      else
        for (const s of [-1, 1])
          for (const t of [-1, 1])
            if (rnd() > 0.12)
              tower(x + s * 18, z + t * 18, 22 + rnd() * 8, 22 + rnd() * 8, 14 + rnd() * big * 1.4, pick());
    }
  /* ---- 戦場。高さは 0=大通り、16=広場、32=街、-46=地下。すべて点対称。
    南北に2本、中央を東西に1本、端から端まで見通せる大通りを通す ---- */
  const K = 1.4,
    L1 = 32,
    L2 = 48,
    tw = (x, z, w, d, y, h, c) => {
      for (const s of [-1, 1]) tower(s * x * K, s * z * K, w * K, d * K, h + 8, c, true, y);
    };
  tw(-92, -96, 24, 26, L1, 62, '#e8c793');
  tw(-14, -98, 26, 24, L1, 52, '#8fa3b5');
  tw(-22, -54, 28, 20, L1, 58, '#c9b8c0');
  tw(-82, -246, 36, 30, L1, 82, '#d99f88');
  tw(78, -244, 38, 32, L1, 90, '#e8c793');
  tw(88, -184, 24, 26, L1, 56, '#8fa3b5');
  tw(-16, -196, 32, 28, L1, 62, '#c9b8c0');
  tw(254, 252, 34, 36, L1, 86, '#8fa3b5');
  tw(188, 250, 34, 40, L1, 66, '#e8c793');
  tw(258, 140, 30, 26, L1, 54, '#d99f88');
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * PI * 2,
      r = 640 + rnd() * 260;
    tower(Math.sin(a) * r, Math.cos(a) * r, 50 + rnd() * 60, 50 + rnd() * 60, 50 + rnd() * 150, '#b98a93', false);
  }
  const g = new T.BufferGeometry();
  for (const [n, a, s] of [
    ['position', P, 3],
    ['normal', N, 3],
    ['uv', U, 2],
    ['color', C, 3]
  ])
    g.setAttribute(n, new T.Float32BufferAttribute(a, s));
  const lit = [];
  for (let i = 0; i < 16; i++) lit.push(rnd() < 0.04);
  const win = (bg, f) =>
    canvas(256, 256, g => {
      g.fillStyle = bg;
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 16; i++) {
        const X = (i % 4) * 64 + 11,
          Y = (i >> 2) * 64 + 13;
        g.fillStyle = f(i);
        g.fillRect(X, Y, 42, 34);
        if (bg === '#fff') {
          g.fillStyle = 'rgba(20,22,24,.85)';
          if ((i * 7) % 5 < 2) {
            g.beginPath();
            g.moveTo(X + 4, Y + 34);
            g.lineTo(X + 12, Y + 8);
            g.lineTo(X + 20, Y + 20);
            g.lineTo(X + 30, Y + 3);
            g.lineTo(X + 38, Y + 34);
            g.fill();
          }
          const q = g.createLinearGradient(0, Y + 34, 0, Y + 64);
          q.addColorStop(0, 'rgba(50,44,38,.45)');
          q.addColorStop(1, 'rgba(50,44,38,0)');
          g.fillStyle = q;
          g.fillRect(X + ((i * 13) % 9), Y + 34, 16 + ((i * 5) % 20), 28);
          if (i % 6 === 1) {
            g.fillStyle = '#8a6f52';
            g.fillRect(X - 2, Y + 8, 46, 7);
            g.fillRect(X - 2, Y + 22, 46, 6);
          }
        }
      }
    });
  const m = new T.MeshLambertMaterial({
    vertexColors: true,
    map: win('#fff', i => (lit[i] ? '#ffe2a0' : '#3f474d')),
    emissive: '#ffb84d',
    emissiveIntensity: 0.75,
    emissiveMap: win('#000', i => (lit[i] ? '#fff' : '#000'))
  });
  scene.add(mesh(g, m), mesh(boxes(roofL)));
  let DIRT;
  const st = [],
    lamp = [],
    pr = [],
    con = '#d8d0cf',
    haz = '#ffc83d',
    dk = '#5b6074',
    stl = '#c86a34',
    box = (x, y, z, w, h, d, c) => {
      x *= K;
      z *= K;
      w *= K;
      d *= K;
      solids.push(
        y
          ? { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: y, h: y + h }
          : { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: y + h }
      );
      st.push([w, h, d, x, y + h / 2, z, AGE(c)]);
    },
    deco = (w, h, d, x, y, z, c, ...q) => st.push([w * K, h, d * K, x * K, y, z * K, AGE(c), ...q]),
    B2 = (x, y, z, w, h, d, c) => {
      for (const s of [-1, 1]) box(s * x, y, s * z, w, h, d, c);
    },
    D2 = (w, h, d, x, y, z, c, ...q) => {
      for (const s of [-1, 1]) deco(w, h, d, s * x, y, s * z, c, ...q);
    };
  /* 地形: 5刻みの升目に高さを塗って、同じ高さの升をまとめて箱にする */
  const CE = 5,
    GN = 112,
    HM = new Float32Array(GN * GN).fill(L1),
    paint = (x0, x1, z0, z1, h) => {
      for (const s of [-1, 1]) {
        const [a, b] = s > 0 ? [x0, x1] : [-x1, -x0],
          [c, d] = s > 0 ? [z0, z1] : [-z1, -z0];
        for (let i = 0; i < GN; i++)
          for (let j = 0; j < GN; j++) {
            const x = (i + 0.5 - GN / 2) * CE,
              z = (j + 0.5 - GN / 2) * CE;
            if (x > a && x < b && z > c && z < d) HM[j * GN + i] = h;
          }
      }
    };
  /* 大通り(幅70)と裏道 */
  paint(110, 160, -280, 280, 0);
  paint(-280, 280, -25, 25, 0);
  paint(-160, 160, 115, 155, 0);
  /* 地下への大穴のまわりは、大通りとつながった低い土地 */
  paint(15, 110, -115, -25, 0);
  paint(160, 250, -110, -25, 0);
  /* 広場。大通りからそのまま跳び乗れる高さ */ paint(160, 280, 25, 110, 16);
  paint(-35, 45, -280, -235, L2);
  paint(-110, -60, -60, -25, 40);
  /* 坂の場所をくり抜く: [軸, 低い側, 高い側, 横の範囲, 低さ, 高さ] */
  const ramps = [
    ['z', -115, -70, -70, -35, 0, L1],
    ['x', -110, -65, -60, -30, 0, L1],
    ['z', -155, -200, 20, 58, 0, L1],
    ['z', -155, -200, -95, -55, 0, L1],
    ['x', 160, 205, -165, -130, 0, L1],
    ['x', 160, 205, 150, 185, 0, L1],
    ['x', 160, 180, 55, 90, 0, 16],
    ['z', 110, 140, 205, 238, 16, L1],
    ['x', -65, -35, -270, -245, L1, L2],
    ['x', 75, 45, -275, -262, L1, L2]
  ];
  for (const [ax, a, b, c, d, lo] of ramps) {
    const p = Math.min(a, b),
      q = Math.max(a, b);
    if (ax === 'x') paint(p, q, c, d, lo);
    else paint(c, d, p, q, lo);
  }
  const TP = [];
  {
    const used = new Uint8Array(GN * GN);
    for (let j = 0; j < GN; j++)
      for (let i = 0; i < GN; i++) {
        const k = j * GN + i,
          h = HM[k];
        if (used[k] || !h) continue;
        let w = 1;
        while (i + w < GN && !used[k + w] && HM[k + w] === h) w++;
        let d = 1;
        for (; j + d < GN; d++) {
          let ok = true;
          for (let q = 0; q < w; q++)
            if (used[k + d * GN + q] || HM[k + d * GN + q] !== h) {
              ok = false;
              break;
            }
          if (!ok) break;
        }
        for (let e = 0; e < d; e++) used.fill(1, k + e * GN, k + e * GN + w);
        const x0 = (i - GN / 2) * CE,
          z0 = (j - GN / 2) * CE;
        solids.push({ x0: x0 * K, x1: (x0 + w * CE) * K, z0: z0 * K, z1: (z0 + d * CE) * K, h });
        TP.push([x0 * K, (x0 + w * CE) * K, z0 * K, (z0 + d * CE) * K, h]);
      }
  }
  for (const [ax, a, b, c, d, lo, hi] of ramps) {
    const n = Math.ceil((hi - lo) / 1.5),
      L = (b - a) / n;
    for (const s of [-1, 1])
      for (let k = 0; k < n; k++) {
        const h = lo + ((hi - lo) * (k + 1)) / n,
          m = s * (a + (k + 0.5) * L) * K,
          q = ((s * (c + d)) / 2) * K,
          W = (d - c) * K,
          l = Math.abs(L) * K;
        solids.push(
          ax === 'x'
            ? { x0: m - l / 2, x1: m + l / 2, z0: q - W / 2, z1: q + W / 2, h }
            : { x0: q - W / 2, x1: q + W / 2, z0: m - l / 2, z1: m + l / 2, h }
        );
        const o = solids[solids.length - 1];
        TP.push([o.x0, o.x1, o.z0, o.z1, h, 1]);
      }
  }
  /* 地形の見た目: 上は舗装、横はコンクリートの擁壁 */
  {
    const P = [],
      N = [],
      U = [],
      C = [],
      top = { 16: '#7f8a62', [L1]: '#8f8a83', 40: '#87837a', [L2]: '#858471' },
      q = (a, b, c, d, n, k, u, v) => {
        for (const [p, s, t] of [
          [a, 0, 0],
          [b, 1, 0],
          [c, 1, 1],
          [a, 0, 0],
          [c, 1, 1],
          [d, 0, 1]
        ]) {
          P.push(...p);
          N.push(...n);
          U.push(u(p), v(p));
          C.push(k.r, k.g, k.b);
        }
      },
      X = p => p[0] / 40,
      Z = p => p[2] / 40,
      Y = p => p[1] / 40;
    for (const [a, b, c, d, h, step] of TP) {
      const k = new T.Color(step ? '#7f7c7a' : top[h] || '#8f8a83'),
        w = new T.Color(step ? '#6b6968' : '#7b7875');
      q([a, h, d], [b, h, d], [b, h, c], [a, h, c], [0, 1, 0], k, X, Z);
      q([a, 0, d], [b, 0, d], [b, h, d], [a, h, d], [0, 0, 1], w, X, Y);
      q([b, 0, c], [a, 0, c], [a, h, c], [b, h, c], [0, 0, -1], w, X, Y);
      q([b, 0, d], [b, 0, c], [b, h, c], [b, h, d], [1, 0, 0], w, Z, Y);
      q([a, 0, c], [a, 0, d], [a, h, d], [a, h, c], [-1, 0, 0], w, Z, Y);
    }
    const g = new T.BufferGeometry();
    for (const [n, a, z] of [
      ['position', P, 3],
      ['normal', N, 3],
      ['uv', U, 2],
      ['color', C, 3]
    ])
      g.setAttribute(n, new T.Float32BufferAttribute(a, z));
    DIRT = canvas(512, 512, g => {
      g.fillStyle = '#f3f1ee';
      g.fillRect(0, 0, 512, 512);
      const cr = (x, y, n) => {
        g.beginPath();
        g.moveTo(x, y);
        let a = rnd() * 6.28;
        for (let i = 0; i < n; i++) {
          a += (rnd() - 0.5) * 1.3;
          x += Math.cos(a) * 16;
          y += Math.sin(a) * 16;
          g.lineTo(x, y);
        }
        g.stroke();
      };
      for (let i = 0; i < 70; i++) {
        const x = rnd() * 512,
          y = rnd() * 512,
          q = 20 + rnd() * 80,
          a = g.createRadialGradient(x, y, 0, x, y, q);
        a.addColorStop(0, `rgba(${['58,50,42', '96,72,50', '70,80,56'][i % 3]},.26)`);
        a.addColorStop(1, 'rgba(60,54,46,0)');
        g.fillStyle = a;
        g.fillRect(x - q, y - q, q * 2, q * 2);
      }
      for (let i = 0; i < 150; i++) {
        const x = rnd() * 512,
          y = rnd() * 512,
          l = 30 + rnd() * 130,
          q = g.createLinearGradient(0, y, 0, y + l);
        q.addColorStop(0, 'rgba(48,42,36,.2)');
        q.addColorStop(1, 'rgba(48,42,36,0)');
        g.fillStyle = q;
        g.fillRect(x, y, 1 + rnd() * 7, l);
      }
      g.strokeStyle = 'rgba(34,30,28,.6)';
      for (let i = 0; i < 16; i++) {
        g.lineWidth = 1 + rnd() * 1.6;
        cr(rnd() * 512, rnd() * 512, (5 + rnd() * 8) | 0);
      }
    });
    const tx = canvas(512, 512, g => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = 'rgba(70,60,70,.35)';
      g.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        g.strokeRect(i * 128, -9, 128, 530);
        g.strokeRect(-9, i * 128, 530, 128);
      }
      for (let i = 0; i < 120; i++) {
        const x = rnd() * 512,
          y = rnd() * 512,
          l = 20 + rnd() * 70,
          q = g.createLinearGradient(0, y, 0, y + l);
        q.addColorStop(0, 'rgba(80,66,70,.16)');
        q.addColorStop(1, 'rgba(80,66,70,0)');
        g.fillStyle = q;
        g.fillRect(x, y, 2 + rnd() * 9, l);
      }
      for (let i = 0; i < 40; i++) {
        const x = rnd() * 512,
          y = rnd() * 512,
          q = 20 + rnd() * 70,
          a = g.createRadialGradient(x, y, 0, x, y, q);
        a.addColorStop(0, `rgba(${['58,52,46', '84,92,62'][i % 2]},.24)`);
        a.addColorStop(1, 'rgba(60,54,46,0)');
        g.fillStyle = a;
        g.fillRect(x - q, y - q, q * 2, q * 2);
      }
      g.strokeStyle = 'rgba(40,36,34,.65)';
      for (let i = 0; i < 12; i++) {
        let x = rnd() * 512,
          y = rnd() * 512,
          a = rnd() * 6.28;
        g.lineWidth = 1 + rnd() * 2;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 9; k++) {
          a += (rnd() - 0.5) * 1.4;
          x += Math.cos(a) * 20;
          y += Math.sin(a) * 20;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    });
    scene.add(mesh(g, new T.MeshLambertMaterial({ vertexColors: true, map: tx })));
  }
  /* 地下鉄: 深さ46。水路の穴と、街の駅入口から入れる */
  const lifts = [],
    H0 = new Float32Array(GN1 * GN1),
    SB = {
      flat: 1,
      fl: -46,
      ce: -8,
      wall: '#8b8f8c',
      floor: '#5f6264',
      roof: '#5a5c5e',
      cov: [
        [-376, 376, -24, 24],
        [-136, 136, -64, 64],
        [152, 224, -112, -64],
        [272, 328, -64, -24]
      ],
      hole: [
        [24, 152, -152, -64],
        [224, 344, -152, -64]
      ]
    },
    UG = dig(scene, solids, H0, SB);
  for (let j = 0; j < 100; j++)
    for (let i = 0, a = -1; i <= 100; i++) {
      const o = i < 100 && UG[j * 100 + i] !== 2;
      if (o && a < 0) a = i;
      if (!o && a >= 0) {
        st.push([(i - a) * 8, 0.3, 8, (a + i) * 4 - 400, 0.02, j * 8 - 396, AGE('#4a4e50')]);
        a = -1;
      }
    }
  {
    const Q = (x, y, z, w, h, d, c) => {
        for (const s of [-1, 1]) {
          solids.push({ x0: s * x - w / 2, x1: s * x + w / 2, z0: s * z - d / 2, z1: s * z + d / 2, y0: y, h: y + h });
          st.push([w, h, d, s * x, y + h / 2, s * z, AGE(c)]);
        }
      },
      tr = '#3f7f8c';
    /* 大穴へ降りる坂: 幅40。走ったまま出入りできる */
    for (const [a, b] of [
      [152, 46],
      [224, 330]
    ]) {
      const n = 23,
        l = (b - a) / n;
      for (let k = 0; k < n - 1; k++)
        Q(a + (k + 0.5) * l, -46, -132, Math.abs(l) + 0.02, 46 - (k + 1) * 2, 40, k % 2 ? '#8d8a86' : '#96928d');
    }
    /* 穴のふちの虎縞 */ for (const [a, b] of [
      [24, 152],
      [224, 344]
    ]) {
      Q((a + b) / 2, 0, -63, b - a, 0.5, 1.6, haz);
      Q((a + b) / 2, 0, -153, b - a, 0.5, 1.6, haz);
    }
    Q(23, 0, -108, 1.6, 0.5, 88, haz);
    Q(345, 0, -108, 1.6, 0.5, 88, haz);
    /* 地下: 柱、線路、止まった電車、身を隠す箱。どれも道の片側に寄せて、見通しを残す */
    for (const x of [-100, -50, 50, 100]) Q(x, -46, -34, 6, 38, 6, '#8b8797');
    Q(-66, -46, -50, 76, 7, 18, '#9a95a5');
    Q(30, -45.5, 14, 46, 14, 11, tr);
    Q(232, -45.5, -14, 46, 14, 11, '#e0a03c');
    Q(318, -45.5, 14, 40, 14, 11, tr);
    Q(-28, -46, -6, 14, 9, 5, con);
    Q(188, -46, -74, 12, 12, 10, '#c4574a');
    Q(100, -46, -84, 10, 20, 12, '#7f93a8');
    Q(48, -46, -100, 16, 9, 5, con);
    Q(300, -46, -80, 14, 9, 5, con);
    Q(258, -46, -92, 10, 20, 10, '#7a9a6a');
    Q(318, -46, -46, 8, 9, 14, con);
    for (const q of [-1, 1]) for (const z of [-3, 3]) deco(376 / K, 0.4, 0.6, (q * 188) / K, -45.7, z / K, '#a9a49a');
    for (const [x, z, w, d] of [
      [0, -60, 250, 1.4],
      [0, 60, 250, 1.4],
      [250, 22.5, 240, 1],
      [-250, 22.5, 240, 1],
      [188, -109, 66, 1.4],
      [-188, 109, 66, 1.4],
      [325, -44, 1.4, 36],
      [-325, 44, 1.4, 36]
    ])
      lamp.push([w, 0.7, d, x, -9, z]);
    lamp.push([752, 0.2, 1, 0, -45.4, -8], [752, 0.2, 1, 0, -45.4, 8]);
    /* 屋上へ上がる昇降機。上がれる屋上は低めの2か所だけ */
    for (const s of [-1, 1]) {
      mkLift(scene, solids, lifts, s * 69 * K, s * -184 * K, 20, 32, 64);
      mkLift(scene, solids, lifts, s * -2 * K, s * -78 * K, 20, 32, 60);
    }
    /* 入れるビル: 2階建て。角の吹き抜けに昇降機 */
    for (const [X, Z, w, d] of [[318, 262, 56, 56]]) {
      const wl = '#97918c',
        e = 29,
        cz = Z - d / 2 + e / 2 + 2,
        cx0 = X - w / 2 + e / 2 + 2;
      for (let n = 1; n <= 2; n++) {
        const y = 32 + n * 32 - 3;
        Q(X + e / 2 + 1, y, Z, w - e - 2, 3, d, '#8f8b8a');
        Q(cx0 - 1, y, Z + e / 2 + 1, e + 2, 3, d - e - 2, '#8f8b8a');
      }
      for (let n = 0; n < 2; n++) {
        const y = 32 + n * 32;
        for (const a of [-1, 1]) for (const b of [-1, 1]) Q(X + a * (w / 2 - 3), y, Z + b * (d / 2 - 3), 6, 29, 6, wl);
        if (n) for (const b of [-1, 1]) Q(X + 6, y, Z + b * (d / 2 - 1.5), w - 26, 7, 3, wl);
        else Q(X + w / 2 - 1.5, y, Z + 6, 3, 29, 18, wl);
        Q(X + 10, y, Z + 6, 12, 9, 5, n % 2 ? '#7d6a55' : '#6d7a70');
      }
      for (const s of [-1, 1]) mkLift(scene, solids, lifts, s * cx0, s * cz, 21, 32, 96);
    }
  }
  for (const q of [-1, 1]) {
    for (const e of [-9, 9]) lamp.push([1.4, 0.2, 555 * K, q * (135 + e) * K, 0.3, 0]);
    lamp.push([555 * K, 0.2, 1.4, 0, 0.3, q * 12 * K]);
  }
  /* 橋: 大通りをまたぐ。下は走り抜けられる(高さ29) */
  const deck = (x, z, w, d) => {
    B2(x, L1 - 3, z, w, 3, d, '#8f8996');
    if (w > d) for (const q of [-1, 1]) D2(w, 1, 1, x, L1 + 0.5, z + q * (d / 2 - 0.5), haz);
    else for (const q of [-1, 1]) D2(1, 1, d, x + q * (w / 2 - 0.5), L1 + 0.5, z, haz);
  };
  deck(135, -215, 50, 22);
  deck(-85, -135, 22, 40);
  deck(-135, -190, 50, 22);
  /* 大通りの遮蔽物: 左右交互。必ず片側が空いていて、真ん中は端まで見通せる */
  const cov = (x, z, w, d, h, c) => {
    B2(x, 0, z, w, h, d, c);
    if (h > 12) D2(w + 0.8, 1, d + 0.8, x, h + 0.2, z, haz);
  };
  cov(118, -245, 10, 14, 20, '#7f93a8');
  cov(152, -180, 10, 16, 20, '#c4574a');
  cov(118, -120, 12, 8, 10, con);
  cov(152, -62, 10, 14, 20, '#7a9a6a');
  cov(119, 52, 12, 14, 20, '#e0a03c');
  cov(152, 98, 12, 8, 10, con);
  cov(118, 150, 10, 14, 20, '#7f93a8');
  cov(152, 205, 12, 14, 20, '#3f7f8c');
  cov(119, 250, 12, 8, 10, con);
  cov(66, 17, 26, 9, 13, '#3f7f8c');
  cov(200, -17, 14, 9, 20, '#c4574a');
  cov(245, 17, 26, 9, 13, '#e0a03c');
  cov(92, -18, 8, 10, 10, con);
  cov(-20, -148, 26, 8, 13, '#8d5548');
  cov(60, -121, 14, 8, 20, '#7f93a8');
  cov(85, -150, 10, 8, 10, con);
  cov(30, -34, 10, 14, 10, con);
  cov(222, -34, 14, 8, 10, con);
  /* 広場: 低い箱と、枯れた噴水 */
  B2(220, 16, 68, 26, 6, 26, '#8f8b88');
  B2(220, 22, 68, 9, 12, 9, '#97918c');
  B2(190, 16, 40, 16, 9, 5, con);
  B2(256, 16, 92, 5, 9, 16, con);
  B2(262, 16, 44, 12, 20, 12, '#7a9a6a');
  B2(184, 16, 100, 14, 9, 5, con);
  /* 倒れたビル: 横倒しの胴を中から走り抜けられる */
  {
    const x = 34,
      z = -219,
      w = 70,
      d = 24;
    B2(x, L1 + 31, z, w, 3, d, '#97918c');
    for (const q of [-1, 1])
      for (const a of [-28, -4, 22])
        B2(x + a + (q > 0 ? 6 : 0), L1, z + q * (d / 2 - 1), q > 0 ? 16 : 14, 31, 2, '#97918c');
    for (let i = 0; i < 8; i++) D2(4, 5, 0.4, x - 32 + i * 9, L1 + 18, z - d / 2 - 0.1, '#3a4046');
  }
  /* ---- 中央の塔。1階は大通りの真ん中、上は2階まで。下を4方向に通り抜けられる ---- */
  {
    const A = Math.abs,
      F2 = 64,
      wl = '#a09a96';
    for (const s of [-1, 1]) {
      box(s * 22.5, L1 - 3, 0, 25, 3, 70, '#8f8b8a');
      box(0, L1 - 3, s * 22.5, 20, 3, 25, '#8f8b8a');
      /* 2階は角を2つ落とした、見晴らし台。壁はほとんどない */ box(s * 22.5, F2 - 3, s * -10, 25, 3, 30, '#8f8b8a');
      box(0, F2 - 3, s * 22.5, 20, 3, 25, '#8f8b8a');
      box(s * 22.5, F2 - 3, s * 30, 25, 3, 10, '#8f8b8a');
      for (const q of [-1, 1]) box(s * 28, 0, q * 31, 7, 29, 6, '#7f7b7c');
      box(s * 31, L1, s * -31, 8, 29, 8, wl);
      box(s * 31, L1, s * 31, 8, 29, 8, wl);
      box(s * 31.5, L1, 0, 3, 9, 16, wl);
      box(0, L1, s * 31.5, 16, 9, 3, wl);
      box(s * 31.5, F2, s * -10, 3, 7, 14, wl);
      for (let k = 0; k < 16; k++) {
        const h = (k + 1) * 2;
        box(
          s * (22 - ((k + 0.5) * 40) / 16),
          L1 + Math.max(0, h - 5),
          s * 15,
          40 / 16,
          Math.min(5, h),
          9,
          k % 2 ? '#8a8686' : '#94908f'
        );
      }
    }
  }
  for (let i = 0; i < 20; i++) {
    const a = rnd() * 6.28,
      q = 22 + rnd() * 11;
    deco(
      0.25,
      7 + rnd() * 9,
      0.25,
      Math.cos(a) * q,
      68 + rnd() * 4,
      Math.sin(a) * q,
      '#7a4a35',
      1,
      (rnd() - 0.5) * 0.9,
      (rnd() - 0.5) * 0.9
    );
  }
  /* 工場: 屋根の穴から出入りできる */
  for (const [x, z] of [
    [186, -256],
    [186, -186],
    [222, -256],
    [222, -186],
    [260, -256],
    [260, -186]
  ])
    B2(x, L1, z, 5, 34, 5, stl);
  B2(204, 66, -221, 42, 3, 76, '#8d5548');
  B2(248, 66, -240, 30, 3, 38, '#8d5548');
  for (const z of [-256, -186]) D2(80, 2, 2, 223, 64, z, stl);
  B2(210, L1, -232, 22, 12, 14, '#3f7f8c');
  B2(246, L1, -206, 12, 20, 12, '#7a9a6a');
  B2(204, L1, -200, 14, 9, 10, '#e0a03c');
  B2(250, L1, -248, 16, 9, 16, '#c4574a');
  B2(230, L1, -140, 14, 9, 5, con);
  B2(262, L1, -128, 12, 20, 12, '#7f93a8');
  B2(186, L1, -122, 16, 9, 5, con);
  /* 街の遮蔽物 */
  B2(-55, L1, -44, 14, 9, 5, con);
  B2(-2, L1, -34, 5, 9, 12, con);
  B2(-50, L1, -215, 18, 12, 12, '#c4574a');
  B2(-45, L1, -172, 12, 9, 5, con);
  B2(5, L1, -168, 5, 9, 14, con);
  B2(-100, L1, -215, 8, 14, 8, '#3f7f8c');
  B2(100, L1, -222, 8, 14, 8, '#e0a03c');
  B2(0, L2, -258, 16, 9, 5, con);
  B2(25, L2, -246, 5, 9, 12, con);
  B2(220, L1, 212, 20, 9, 5, con);
  B2(175, L1, 214, 8, 20, 8, dk);
  B2(258, L1, 205, 8, 9, 16, con);
  B2(190, L1, 130, 14, 9, 5, con);
  B2(222, L1, 262, 12, 20, 12, '#7f93a8');
  /* 端の柵 */
  for (let i = -19; i <= 19; i++)
    for (const q of [-1, 1]) {
      const c = i % 2 ? con : '#c4574a',
        z = q * 275 * K,
        ht = (a, b) => {
          const u = Math.floor(clamp(a / CE + GN / 2, 0, GN - 1)),
            v = Math.floor(clamp(b / CE + GN / 2, 0, GN - 1));
          return HM[v * GN + u] || 0;
        };
      st.push(
        [13.4 * K, 9, 2.4, i * 14 * K, ht(i * 14, q * 270) + 4.5, z, c],
        [2.4, 9, 13.4 * K, z, ht(q * 270, i * 14) + 4.5, i * 14 * K, c]
      );
    }
  for (const q of [-1, 1])
    solids.push(
      { x0: -280 * K, x1: 280 * K, z0: q * 275 * K - 1.5, z1: q * 275 * K + 1.5, h: 41 },
      { z0: -280 * K, z1: 280 * K, x0: q * 275 * K - 1.5, x1: q * 275 * K + 1.5, h: 41 }
    );
  /* 瓦礫、錆びた鉄筋、雑草、壁を伝う蔦 */
  {
    const hAt = (a, b) => HM[Math.floor(b / K / CE + GN / 2) * GN + Math.floor(a / K / CE + GN / 2)];
    for (let n = 0, k = 0; n < 2600 && k < 210; n++) {
      const x = (rnd() - 0.5) * 740,
        z = (rnd() - 0.5) * 740,
        y = hAt(x, z) || 0;
      if (
        !(hAt(x + 5, z) === y && hAt(x - 5, z) === y && hAt(x, z + 5) === y && hAt(x, z - 5) === y) ||
        solids.some(
          b => x > b.x0 - 3 && x < b.x1 + 3 && z > b.z0 - 3 && z < b.z1 + 3 && b.h > y + 0.5 && (b.y0 || 0) < y + 3
        ) ||
        lifts.some(l => Math.abs(x - l.x) < 17 && Math.abs(z - l.z) < 17) ||
        [-8, 0, 8].some(a =>
          [-8, 0, 8].some(b => UG[(((z + b + 400) / 8) | 0) * 100 + (((x + a + 400) / 8) | 0)] === 2)
        )
      )
        continue;
      k++;
      const t = k % 3;
      for (let i = 0; i < (t === 1 ? 7 : 5); i++) {
        const a = rnd() * 6.28,
          q = rnd() * 7,
          s = 0.8 + rnd() * 2.6;
        if (t === 1)
          st.push([
            0.5 + rnd(),
            1.2 + rnd() * 2.4,
            0.5 + rnd(),
            x + Math.cos(a) * q,
            y + 0.8,
            z + Math.sin(a) * q,
            ['#5f6f42', '#6d7a4a', '#4f6040'][i % 3],
            0.15,
            (rnd() - 0.5) * 0.7,
            (rnd() - 0.5) * 0.7
          ]);
        else
          st.push([
            s * 1.5,
            s * 0.8,
            s * 1.2,
            x + Math.cos(a) * q,
            y + s * 0.25,
            z + Math.sin(a) * q,
            ['#8c8781', '#77736e', '#6a5f56'][i % 3],
            0.8,
            (rnd() - 0.5) * 0.8,
            (rnd() - 0.5) * 0.8
          ]);
      }
      if (t === 2) st.push([0.35, 9, 0.35, x, y + 2.5, z, '#7a4a35', 1, rnd() - 0.5, 1 + rnd() * 0.4]);
    }
    for (let n = 0; n < 230; n++) {
      const q = rnd() < 0.5 ? -1 : 1,
        v = rnd() < 0.5,
        e = rnd() < 0.5 ? 110 : 155,
        t = (rnd() - 0.5) * 300,
        o = e === 110 ? 1 : -1,
        a = v ? q * (e - o * 2) : t,
        b = v ? t : q * (e - o * 2),
        a2 = v ? q * (e + o * 2) : t,
        b2 = v ? t : q * (e + o * 2);
      if (!((hAt(a * K, b * K) || 0) >= L1 && !hAt(a2 * K, b2 * K))) continue;
      const h = 4 + rnd() * 13,
        w = 1.5 + rnd() * 4,
        c = ['#56683c', '#64744a', '#475a38'][n % 3],
        p = q * e * K + q * o * 0.25;
      st.push(v ? [0.5, h, w, p, L1 - h / 2 + 0.4, t * K, c] : [w, h, 0.5, t * K, L1 - h / 2 + 0.4, p, c]);
    }
  }
  {
    const g = boxes(st),
      P = g.attributes.position,
      N = g.attributes.normal,
      U = [];
    for (let i = 0; i < P.count; i++) {
      const x = Math.abs(N.getX(i)),
        y = Math.abs(N.getY(i)),
        z = Math.abs(N.getZ(i));
      if (y > x && y > z) U.push(P.getX(i) / 46, P.getZ(i) / 46);
      else if (x > z) U.push(P.getZ(i) / 46, P.getY(i) / 46);
      else U.push(P.getX(i) / 46, P.getY(i) / 46);
    }
    g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    scene.add(mesh(g, new T.MeshLambertMaterial({ vertexColors: true, map: DIRT })));
  }
  {
    const lm = new T.MeshBasicMaterial({ color: '#59d8e6' }),
      lg = [];
    for (const [w, h, d, x, y, z] of lamp) lg.push([w, h, d, x, y, z, '#59d8e6']);
    scene.add(mesh(boxes(lg), lm, false));
  }
  /* 車と街灯。約2倍の大きさ */
  const car = ['#8f8a80', '#7d4a3c', '#4f5f68', '#8a7548', '#55524e'],
    clear = (x, z, y) =>
      !lifts.some(l => Math.abs(x - l.x) < 17 && Math.abs(z - l.z) < 17) &&
      !solids.some(
        b => x > b.x0 - 5 && x < b.x1 + 5 && z > b.z0 - 5 && z < b.z1 + 5 && b.h > y + 0.5 && (b.y0 || 0) < y + 9
      ),
    flat = (x, z) => {
      const h = (a, b) => HM[Math.floor(b / K / CE + GN / 2) * GN + Math.floor(a / K / CE + GN / 2)];
      const m = h(x, z);
      return m && h(x + 6, z) === m && h(x - 6, z) === m && h(x, z + 6) === m && h(x, z - 6) === m ? m : 0;
    };
  for (let n = 0, k = 0; n < 1600 && k < 96; n++) {
    const x = (rnd() - 0.5) * 730,
      z = (rnd() - 0.5) * 730,
      y = flat(x, z);
    if (!y || !clear(x, z, y)) continue;
    k++;
    const c = car[k % 5],
      v = rnd() < 0.5;
    if (k % 4 === 0) {
      pr.push([0.6, 17, 0.6, x, y + 8.5, z, '#4a5068'], [5, 0.6, 1.1, x + 2, y + 17, z, '#8d8778']);
      continue;
    }
    pr.push(
      v ? [4, 2, 9.4, x, y + 1.7, z, c] : [9.4, 2, 4, x, y + 1.7, z, c],
      v ? [3.6, 1.7, 5, x, y + 3.5, z + 0.4, '#35425c', 0.8] : [5, 1.7, 3.6, x + 0.4, y + 3.5, z, '#35425c', 0.8]
    );
  }
  scene.add(mesh(boxes(pr)));
  return { h: H0, top: 0, u: UG, fl: -46, ce: -8, lifts };
}
