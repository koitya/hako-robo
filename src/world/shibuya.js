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
  /* 壁4種類: ガラス張り、四角い窓、横長の窓、小さい窓がぎっしり */
  const LIT = ['#ffe2ac', '#fff3da', '#cfe6ff', '#ffd08a'],
    DIM = ['#26344a', '#1f2b3f', '#2f4058'],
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
  const tone = ['#c9c2b4', '#a9b3ba', '#b99c84', '#8fa0ac', '#d2cbbf', '#a08d80', '#9aa89f'],
    glass = ['#7f97ab', '#8ca4b4', '#6f8598', '#94a3ad'],
    shade = (c, v) => '#' + new T.Color(c).multiplyScalar(v).getHexString();
  const front = [];
  const RL = D.rail;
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
    wall(r, lo - 2, t, c, 0, 0, H > 170 ? 0 : pick(H < 40 ? [1, 3, 3, 2] : [1, 2, 3]));
    front.push([r, lo, hi, t, H]);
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
          emissiveIntensity: 0.9
        })
      )
    );
  W.add(mesh(geo(P2, N2, C2)));
  signs(W, D, gy, front, RL);
  return { h, top: h.reduce((a, b) => Math.max(a, b), 0) };
}

/* 看板・大型ビジョン・店の明かり・高架。言葉は一般名詞だけ、絵はこのゲームの物だけ */
function signs(W, D, gy, front, RL) {
  const pick = a => a[(rnd() * a.length) | 0],
    NE = ['#ff2f5e', '#ffcf2e', '#19c8ff', '#28e08a', '#ff7a1a', '#e64bff', '#f4f6ff', '#2b6bff'],
    TX = [
      'カラオケ',
      'ラーメン',
      '居酒屋',
      '喫茶',
      '古着',
      '焼肉',
      '寿司',
      '眼鏡',
      '楽器',
      '映画館',
      '書店',
      '靴',
      '美容室',
      '遊技場',
      '酒場',
      '薬局'
    ],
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
        if (i % 2 === 0) robo(g, x + 256, y + 190, 2.5, ['#1f7f78', '#c8323c', '#2b4f9e', '#d98a1e'][i >> 1]);
        g.fillStyle = '#fff';
        g.strokeStyle = '#0d1220';
        g.lineWidth = 18;
        g.lineJoin = 'round';
        const t = ['出撃', '市街戦', '箱ロボ', '開戦', '最大出力', '急降下', '整備中', '合言葉'][i];
        font(t.length > 3 ? 112 : 150);
        g.strokeText(t, x + 256, y + (i % 2 ? 256 : 440));
        g.fillText(t, x + 256, y + (i % 2 ? 256 : 440));
        g.restore();
      }
      for (let i = 0; i < 16; i++) {
        const c = NE[i % 8],
          inv = i % 3 === 0,
          x = i * 128,
          t = TX[i];
        g.fillStyle = inv ? '#10131c' : c;
        g.fillRect(x, 1024, 128, 512);
        g.fillStyle = inv ? c : ['#ffcf2e', '#f4f6ff', '#28e08a'].includes(c) ? '#141821' : '#fff';
        const n = Math.min(108, 470 / t.length);
        font(n);
        [...t].forEach((k, q) =>
          g.fillText(k === 'ー' ? '｜' : k, x + 64, 1024 + 256 + (q - (t.length - 1) / 2) * n * 1.05)
        );
        const X = (i % 4) * 512,
          Y = 1536 + (i >> 2) * 128;
        g.fillStyle = inv ? c : '#10131c';
        g.fillRect(X, Y, 512, 128);
        g.fillStyle = inv ? '#fff' : c;
        font(92);
        g.fillText(t, X + 256, Y + 68);
      }
    });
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
    if (w >= 26) for (let i = 0; i < p.length - 2; i += 2) seg.push([w, p[i], p[i + 1], p[i + 2], p[i + 3]]);
  const street = (x, z) =>
    seg.some(([w, a, b, c, d]) => {
      const l = (c - a) ** 2 + (d - b) ** 2 || 1,
        t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / l, 0, 1);
      return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t) < w / 2 + 4;
    });
  const X0 = -20,
    Z0 = -36;
  let vis = 0;
  for (const [r0, lo, , t, H] of front) {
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
      if (l < 7) return;
      const tx = (b[0] - a[0]) / l,
        tz = (b[1] - a[1]) / l,
        nx = -tz,
        nz = tx,
        mx = (a[0] + b[0]) / 2,
        mz = (a[1] + b[1]) / 2;
      if (!street(mx + nx * 9, mz + nz * 9)) return;
      const D0 = Math.hypot(mx - X0, mz - Z0),
        fc = ((X0 - mx) * nx + (Z0 - mz) * nz) / D0,
        g0 = Math.min(gy(...a), gy(...b)),
        at = (e, o) => [mx + tx * e + nx * o, mz + tz * e + nz * o];
      /* 店の明かり */
      const s = Math.max(1, Math.round(l / 14));
      for (let q = 0; q < s; q++) {
        const [x, z] = at(((q + 0.5) / s - 0.5) * l, 0.5),
          y = gy(x, z);
        quad([x, y + 6.2, z], tx, tz, (l / s) * 0.94, 3.2, YY((rnd() * 16) | 0), 1);
        quad([x, y + 0.4, z], tx, tz, (l / s) * 0.9, 5.4, [20, 1030, 60, 8], pick([0.7, 1, 1.2]));
      }
      /* 交差点に向いた大型ビジョン */
      if (D0 < 135 && fc > 0.55 && l > 11 && H > 18 && vis < 9) {
        const w = Math.min(l * 0.86, 46),
          h = Math.min(t - g0 - 14, w * 0.8, 34);
        const [x, z] = at(0, 0.9),
          y = H > 60 ? g0 + 26 : t - h - 1.5;
        quad([x, y, z], tx, tz, w, h, V8(vis++ % 8), 1.05);
        return;
      }
      /* 袖看板 */
      if (D0 < 330) {
        const n = H > 90 ? 1 : 1 + ((rnd() * 2) | 0);
        for (let q = 0; q < n; q++) {
          const e = q ? -l / 2 + 1.2 : l / 2 - 1.2,
            h = clamp((t - g0) * 0.5, 9, 26),
            w = h * 0.25,
            [x, z] = at(e, w / 2 + 0.6),
            y = g0 + 11 + rnd() * Math.max(0, t - g0 - 12 - h),
            c = TT((rnd() * 16) | 0);
          for (const j of [-1, 1]) quad([x + tx * 0.3 * j, y, z + tz * 0.3 * j], -nx * j, -nz * j, w, h, c);
        }
        if (rnd() < 0.55 && H < 60) {
          const w = l * 0.8,
            [x, z] = at(0, 0.6);
          quad([x, t - w * 0.25 - 2, z], tx, tz, w, w * 0.25, YY((rnd() * 16) | 0));
        }
        /* 屋上の看板 */
        if (!roofed && H < 60 && l > 10 && rnd() < 0.5) {
          roofed = true;
          const w = Math.min(l * 0.85, 26),
            h = w * 0.5,
            [x, z] = at(0, -1.5);
          const c = rnd() < 0.5 ? V8((rnd() * 8) | 0) : YY((rnd() * 16) | 0);
          quad([x, t + 2.5, z], tx, tz, w, c[3] === 512 ? h : w * 0.25, c);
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
  W.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: at, vertexColors: true, side: T.DoubleSide })));
  W.add(mesh(boxes(BX)));
}
