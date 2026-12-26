/* ===== 各マップの外側に置く、大きな目印 =====
   どれも「空からの射線を切る」「隠れる」「くぐる・上を走る」ための物。点対称に2つずつ置く。
   K は terrain.js の mapKit(荒野・月面) */
/* 市街地: 環状高速。外周の街区のあいだ(中心から495)を一周する高架。ところどころ落ちていて、下をくぐれる */
function cityHighway(W, sol, lifts, st, haz) {
  const H = 44,
    R0 = 495;
  for (const ax of [0, 1])
    for (const s of [1, -1]) {
      const at = (u, v) => (ax ? [s * (R0 + v), s * u] : [s * u, s * (R0 + v)]),
        put = (l, h, w, u, y, v, c, hit = true) => {
          const [x, z] = at(u, v),
            a = ax ? w : l,
            b = ax ? l : w,
            lo = y - h / 2;
          if (hit)
            sol.push({
              x0: x - a / 2,
              x1: x + a / 2,
              z0: z - b / 2,
              z1: z + b / 2,
              h: y + h / 2,
              ...(lo > 0.1 ? { y0: lo } : {})
            });
          st.push([a, h, b, x, y, z, AGE(c)]);
        };
      for (let k = -9; k <= 9; k++) {
        const u = k * 55;
        if (k % 2) {
          put(9, H - 4, 9, u, (H - 4) / 2, 0, '#8b8797');
          put(12, 4, 30, u, H - 5, 0, '#7f7b7c', false);
        }
        /* 落ちた所は、片側が地面へ垂れた坂になる */
        if (k === -6 || k === 3) {
          for (let q = 0; q < 20; q++)
            put(
              2.8,
              3,
              32,
              u - 27.5 + (q + 0.5) * 2.75,
              Math.max(1.4, H - 1.5 - q * 2.2),
              0,
              q % 2 ? '#8f8b8a' : '#98938f'
            );
          for (let q = 0; q < 6; q++) {
            const [x, z] = at(u + 28, -13 + q * 5);
            st.push([0.5, 9 + rnd() * 6, 0.5, x, H - 3, z, '#7a4a35', 1, rnd() - 0.5, rnd() - 0.5]);
          }
          continue;
        }
        put(55.1, 3, 34, u, H - 1.5, 0, '#8f8b8a');
        put(55, 0.2, 0.9, u, H + 0.1, 0, '#d8c79c', false);
        for (const v of [-16, 16]) if (Math.abs(k * 7 + v) % 4) put(55, 6, 2, u, H + 3, v, k % 3 ? '#a09a96' : haz);
        if (k && k % 4 === 0)
          put(16, 11, 6, u + 8, H + 5.5, k % 8 ? 7 : -7, ['#7f93a8', '#c4574a', '#3f7f8c'][Math.abs(k) % 3]);
      }
    }
  for (const s of [-1, 1]) {
    mkLift(W, sol, lifts, s * 465, s * 52, 20, 0, H);
    mkLift(W, sol, lifts, s * -52, s * 465, 20, 0, H);
  }
}
/* 荒野: 峡谷をまたぐ岩のアーチ。R=半径、r=太さ、y0=足元の高さ */
function rockArch(K, sol, x, z, R0, r, y0, cs) {
  K.both(s => {
    const g = new T.TorusGeometry(R0, r, 9, 26, PI),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i),
        Y = p.getY(i),
        Z = p.getZ(i),
        n = Math.sin(X * 0.13 + Y * 0.07) * Math.sin(Y * 0.11 + Z * 0.2);
      p.setXYZ(i, X * (1 + n * 0.05), Y * 0.74 * (1 + n * 0.05), Z * (1.15 + n * 0.16));
    }
    g.translate(s * x, y0, s * z);
    K.rs.push([g, y => cs[Math.floor(Math.abs(y + 400) / 9) % cs.length]]);
    /* 当たり: 曲がりに沿って並べた箱 */
    const N = 24,
      l = (PI * R0) / N;
    for (let i = 0; i < N; i++) {
      const a = (PI * (i + 0.5)) / N,
        S = Math.abs(Math.sin(a)),
        C = Math.abs(Math.cos(a)),
        cx = s * x + Math.cos(a) * R0,
        cy = y0 + Math.sin(a) * R0 * 0.74,
        w = S * l + C * r * 1.8,
        t = C * l * 0.74 + S * r * 1.5;
      sol.push({
        x0: cx - w / 2,
        x1: cx + w / 2,
        z0: s * z - r * 1.05,
        z1: s * z + r * 1.05,
        y0: cy - t / 2,
        h: cy + t / 2
      });
    }
  });
}
/* 荒野: 陸上戦艦の残骸。長さ250。横腹の穴から入って、中を走り抜けられる */
function landShip(K, x, z) {
  const y = K.gy(x, z) - 4,
    hu = '#7a756a',
    h2 = '#625f59',
    rs = '#8b4a3c',
    st = '#4c5054',
    W0 = 78,
    H = 58,
    side = (q, a, b, lo = 0) => K.A(x + (q * W0) / 2, y + lo, z + (a + b) / 2, 6, H - lo, b - a, q > 0 ? hu : h2);
  /* 横の壁。穴は左右で互い違い(穴の上は壁が残る) */
  for (const [q, a, b, lo] of [
    [1, -125, -84],
    [1, -46, 6],
    [1, 44, 125],
    [-1, -125, -106],
    [-1, -68, -22],
    [-1, 16, 58],
    [-1, 96, 125],
    [1, -84, -46, 38],
    [1, 6, 44, 38],
    [-1, -106, -68, 38],
    [-1, -22, 16, 38],
    [-1, 58, 96, 38]
  ])
    side(q, a, b, lo);
  /* 甲板。2か所の穴から光が入る */
  for (const [a, b, q] of [
    [-125, -58, 0],
    [-22, 34, 0],
    [70, 125, 0],
    [-58, -22, 1],
    [34, 70, -1]
  ])
    K.A(x + q * 24, y + H, z + (a + b) / 2, q ? 38 : W0 + 8, 4, b - a, h2);
  /* 中の2階と、上がる坂 */
  K.A(x - 18, y + 27, z + 20, 34, 3, 90, st);
  K.ramp('z', z - 70, z - 25, x - 18, 22, y + 4, y + 30, st);
  for (const a of [-90, -30, 30, 90]) for (const q of [-1, 1]) K.D(3, H, 4, x + q * (W0 / 2 - 5), y + H / 2, z + a, rs);
  for (const a of [-90, 92]) {
    K.A(x, y + H + 4, z + a, 40, 16, 38, hu);
    K.D(34, 4, 30, x, y + H + 21, z + a, st);
    for (const q of [-9, 9])
      K.D(4.4, 4.4, 52, x + q, y + H + 14, z + a + (a < 0 ? -42 : 42), st, 1, a < 0 ? 0.16 : -0.05);
  }
  K.A(x + 8, y + H + 4, z + 4, 34, 34, 40, hu);
  K.A(x + 8, y + H + 38, z + 4, 48, 5, 50, h2);
  K.A(x + 14, y + H + 43, z + 10, 20, 18, 22, hu);
  K.D(20.4, 4, 22.4, x + 14, y + H + 56, z + 10, '#2f3a42');
  K.D(1.6, 40, 1.6, x + 8, y + H + 78, z + 14, rs);
  /* 船首: 斜めに切れ上がる */
  for (let i = 0; i < 5; i++) K.A(x, y + i * 11, z - 128 - i * 6, W0 - i * 10, H + 4 - i * 11, 7, i % 2 ? hu : h2);
  /* はがれた装甲板 */
  K.B(x - 72, z - 44, 6, 34, 24, hu);
  K.B(x + 64, z + 60, 6, 30, 20, h2);
  K.B(x - 66, z + 104, 26, 6, 18, rs);
}
/* 月面: 直径130の電波望遠鏡。皿は斜め上を向き、裏の柱と台のまわりが隠れ場所になる */
function moonDish(K, sol, x, z) {
  const y = K.gy(x, z),
    wh = '#c9ccd2',
    gr = '#8b9099',
    or = '#c9793a',
    R0 = 66,
    cy = y + 82;
  K.C(x, z, 40, 9, gr, 1, 20);
  K.C(x, z, 17, 48, wh, 0.8, 14);
  for (const q of [-1, 1]) K.A(x, y + 44, z + q * 24, 14, 44, 8, gr);
  K.both(s => {
    const M = new T.Matrix4().makeRotationZ(-s * 0.62).setPosition(s * x, cy, s * z),
      pt = Array.from({ length: 9 }, (_, i) => new T.Vector2((i / 8) * R0, (i / 8) ** 2 * 21)),
      put = (g, c) => K.gs.push([g.applyMatrix4(M), c]);
    put(new T.LatheGeometry(pt, 28), '#dfe2e6');
    put(new T.LatheGeometry(pt.map(p => new T.Vector2(p.x, p.y - 3)).reverse(), 28), gr);
    put(new T.TorusGeometry(R0, 1.8, 6, 32).rotateX(PI / 2).translate(0, 20, 0), or);
    put(new T.CylinderGeometry(4, 5, 9, 10).translate(0, 62, 0), or);
    for (let i = 0; i < 3; i++)
      put(
        new T.CylinderGeometry(0.8, 0.8, 72, 6)
          .rotateZ(0.92)
          .translate(29.5, 39.5, 0)
          .rotateY((i / 3) * PI * 2),
        gr
      );
    /* 当たり: 皿を、傾きに沿った板に分ける */
    const N = 11,
      v = V(),
      w = R0 / N + 0.3;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const a = ((i + 0.5) / N) * 2 - 1,
          b = ((j + 0.5) / N) * 2 - 1,
          r = Math.hypot(a, b);
        if (r > 1) continue;
        v.set(a * R0, r * r * 21 - 1, b * R0).applyMatrix4(M);
        sol.push({ x0: v.x - w, x1: v.x + w, z0: v.z - w, z1: v.z + w, y0: v.y - 6, h: v.y + 3 });
      }
  });
  K.lift(x + 58, z + 30, 20, Math.max(K.gy(x + 48, z + 30), K.gy(x + 68, z + 30)) + 1, y + 62);
}
/* 月面: 物資の射出レール。大きな門が並ぶ長い高架。上は走れて、門が空からの射線を切る */
function moonRail(K, x) {
  const { gy } = K,
    gr = '#8b9099',
    wh = '#c9ccd2',
    or = '#c9793a',
    dk = '#4b505b',
    y = Math.max(...[-250, -150, -50, 50, 150].map(q => gy(x, q))) + 30;
  K.A(x, y - 5, -50, 34, 5, 470, gr);
  for (const q of [-1, 1]) {
    K.D(2, 1.4, 470, x + q * 9, y + 0.7, -50, dk);
    K.L(0.8, 0.4, 470, x + q * 14, y + 0.2, -50, '#4fd8e6');
  }
  for (let i = 0; i < 7; i++) {
    const z = -270 + i * 74,
      b = Math.min(gy(x, z) - 4, y - 8);
    K.A(x, b, z, 14, y - 5 - b, 14, dk);
    for (const q of [-1, 1]) {
      K.A(x + q * 25, y - 14, z, 12, 62, 12, wh);
      K.L(0.5, 40, 2, x + q * 18.6, y + 18, z, i % 2 ? '#ffb04a' : '#4fd8e6');
    }
    K.A(x, y + 40, z, 62, 10, 16, i % 3 ? wh : or);
  }
  K.A(x, y + 50, 100, 34, 3, 90, gr);
  K.lift(x - 32, -86, 20, Math.max(gy(x - 42, -86), gy(x - 22, -86)) + 1, y);
  K.A(x - 6, y, -20, 14, 11, 10, or);
  K.A(x + 6, y, 60, 14, 11, 10, '#2f4f86');
  K.A(x - 5, y, -160, 14, 11, 10, or);
}
/* 宇宙空間: 造船ドック。大きな四角い枠が並び、中を飛び抜けられる。中に作りかけの船が1隻。
   O={S:当たりの箱, L:見た目, glow:灯り, plate:外板, CY:高さのまん中} */
function orbitDock(O, cx, cz) {
  const { S, L, glow, plate, CY } = O,
    W0 = 150,
    H = 118,
    LN = 330,
    t = 13,
    md = '#626873',
    or = '#c8702e';
  for (let i = 0; i < 6; i++) {
    const z = cz - LN / 2 + (i * LN) / 5;
    for (const q of [-1, 1]) {
      plate(cx + q * (W0 / 2), CY, z, t, H + t, t);
      plate(cx, CY + q * (H / 2), z, W0 - t, t, t);
      glow.push([1, 26, 1, cx + q * (W0 / 2 - 7), CY, z, i % 2 ? '#ffb04a' : '#8fdcff']);
    }
  }
  /* 枠をつなぐ梁と、日よけの板 */
  for (const q of [-1, 1])
    for (const e of [-1, 1]) {
      S(cx + q * (W0 / 2), CY + e * (H / 2), cz, 8, 8, LN);
      L.push([7, 7, LN, cx + q * (W0 / 2), CY + e * (H / 2), cz, md]);
    }
  for (const [i, q] of [
    [0, 1],
    [2, -1],
    [4, 1],
    [1, 0],
    [3, 0]
  ]) {
    const z = cz - LN / 2 + ((i + 0.5) * LN) / 5;
    if (q) plate(cx + (q * W0) / 4, CY + H / 2, z, W0 / 2 - 8, 5, 50);
    else plate(cx - W0 / 2, CY + (i > 1 ? 16 : -16), z, 5, H / 2, 50);
  }
  /* 作りかけの船: 半分だけ外板が付いている */
  plate(cx, CY - 14, cz - 60, 46, 34, 96);
  plate(cx, CY + 9, cz - 40, 28, 12, 40);
  for (let i = 0; i < 6; i++) {
    const z = cz + 4 + i * 17;
    for (const q of [-1, 1]) L.push([3, 34, 3, cx + q * 21, CY - 14, z, or], [44, 3, 3, cx, CY - 14 + q * 17, z, or]);
  }
  S(cx, CY - 14, cz + 40, 10, 10, 104);
  L.push([9, 9, 104, cx, CY - 14, cz + 40, '#3c414b']);
}
/* 宇宙空間: 折れた船の主砲 */
function orbitGun({ S, L, glow, plate, CY }, cx, cz, s) {
  plate(cx, CY + 30, cz, 70, 46, 70);
  plate(cx, CY + 58, cz, 44, 12, 44);
  for (const q of [-1, 1]) {
    S(cx - s * 90, CY + 30, cz + q * 14, 112, 13, 13);
    L.push(
      [112, 11, 11, cx - s * 90, CY + 30, cz + q * 14, '#626873'],
      [16, 14, 14, cx - s * 140, CY + 30, cz + q * 14, '#c8702e']
    );
    glow.push([0.6, 8, 8, cx - s * 148.6, CY + 30, cz + q * 14, '#26303e']);
  }
}
