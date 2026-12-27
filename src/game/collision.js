/* 当たり判定 */
function rayBox(o, d, b, max) {
  /* 毎コマ何万回も呼ぶので、配列を作らず1軸ずつ調べる */
  let t0 = 0,
    t1 = max,
    u,
    w;
  if (Math.abs(d.x) < 1e-6) {
    if (o.x < b.x0 || o.x > b.x1) return -1;
  } else {
    u = (b.x0 - o.x) / d.x;
    w = (b.x1 - o.x) / d.x;
    t0 = Math.max(t0, Math.min(u, w));
    t1 = Math.min(t1, Math.max(u, w));
    if (t0 > t1) return -1;
  }
  if (Math.abs(d.z) < 1e-6) {
    if (o.z < b.z0 || o.z > b.z1) return -1;
  } else {
    u = (b.z0 - o.z) / d.z;
    w = (b.z1 - o.z) / d.z;
    t0 = Math.max(t0, Math.min(u, w));
    t1 = Math.min(t1, Math.max(u, w));
    if (t0 > t1) return -1;
  }
  if (Math.abs(d.y) < 1e-6) {
    if (o.y < (b.y0 || 0) || o.y > b.h) return -1;
  } else {
    u = ((b.y0 || 0) - o.y) / d.y;
    w = (b.h - o.y) / d.y;
    t0 = Math.max(t0, Math.min(u, w));
    t1 = Math.min(t1, Math.max(u, w));
    if (t0 > t1) return -1;
  }
  /* 斜めの壁を持つ柱(prism) */
  if (b.e)
    for (const [x, z, c] of b.e) {
      const v = x * d.x + z * d.z,
        s = c - x * o.x - z * o.z;
      if (Math.abs(v) < 1e-6) {
        if (s < 0) return -1;
        continue;
      }
      if (v > 0) t1 = Math.min(t1, s / v);
      else t0 = Math.max(t0, s / v);
      if (t0 > t1) return -1;
    }
  return t0;
}
function cast(o, d, max) {
  let t = max,
    f = null;
  if (GH.on) t = castG(o, d, t);
  else if (d.y < 0) {
    const g = -o.y / d.y;
    if (g > 0 && g < t) t = g;
  }
  for (const b of solids) {
    const h = rayBox(o, d, b, t);
    if (h >= 0 && h < t) t = h;
  }
  for (const b of balls) {
    const h = rayBall(o, d, b, t);
    if (h >= 0) t = h;
  }
  return t;
}
/* 当たり判定の大きさ [横の半分, 奥行きの半分, 高さ]。見えている体(武器は除く)に合わせてある。
   カスタム機は、組んだ時に体を測った値(MECHS.cus.hb。custom.js の bodySize) */
const HB = {
    std: [6, 5, 17.5],
    fast: [6, 5.8, 17],
    heavy: [8.8, 6.6, 20],
    guard: [7.6, 5.6, 17.5],
    quad: [7.6, 7.8, 18.5],
    drone: [6, 5, 19],
    grunt: [6.2, 5, 16.8],
    diver: [6, 5.4, 17],
    raid: [6, 5.6, 16.8],
    saihyo: [6.8, 6.2, 19.5],
    dango: [7.6, 9, 13.6],
    kishi: [6, 5.6, 17.8],
    kou: [6.6, 5.6, 18.6],
    iwato: [6.6, 5.6, 18.2],
    tomosi: [5.8, 5, 19],
    kuwa: [6.8, 5.6, 17.4]
  },
  HB0 = [6, 5, 17.2],
  bodyBox = f => {
    if (f.mech === 'drone' && f.drn) return [6, 5, 13];
    if (!isC(f.mech)) return HB[f.mech] || HB0;
    const B = f === me ? my : f === ri ? op : null;
    return (B && B.cu && B.cu.hb) || MECHS[f.mech].hb || HB0;
  };
const fbox0 = f => {
  const [w, d, h] = bodyBox(f),
    c = Math.abs(Math.cos(f.yaw || 0)),
    s = Math.abs(Math.sin(f.yaw || 0)),
    X = w * c + d * s,
    Z = w * s + d * c;
  return { x0: f.pos.x - X, x1: f.pos.x + X, y0: f.pos.y, h: f.pos.y + h, z0: f.pos.z - Z, z1: f.pos.z + Z };
};
/* 宇宙空間で体を倒している時は、倒れた体を囲む箱にする */
const fbox = f => {
  /* 団子: 壁に張り付いている時は、壁の面に沿った箱 */
  if (f.mech === 'dango' && f.dg && f.dg.n) {
    const n = f.dg.n,
      X = Math.abs(n.x) * 6.3 + Math.abs(n.z) * 8,
      Z = Math.abs(n.z) * 6.3 + Math.abs(n.x) * 8,
      x = f.pos.x + n.x * 2.3,
      z = f.pos.z + n.z * 2.3;
    return { x0: x - X, x1: x + X, y0: f.pos.y, h: f.pos.y + 17, z0: z - Z, z1: z + Z };
  }
  const u = f.up;
  if (!u) return fbox0(f);
  const [x, z, h2] = bodyBox(f),
    h = h2 / 2,
    c = f.pos.y + h,
    e = (a, t) => Math.abs(a) * h + t * Math.sqrt(Math.max(0, 1 - a * a)),
    X = e(u.x, x),
    Y = e(u.y, z),
    Z = e(u.z, z);
  return { x0: f.pos.x - X, x1: f.pos.x + X, y0: c - Y, h: c + Y, z0: f.pos.z - Z, z1: f.pos.z + Z };
};
/* 光線と機体。立っている時は、機体の向きに合わせて回した箱で調べる(横を向いた肩や背中が、はみ出さないように) */
const rbO = V(),
  rbD = V();
function rayBody(o, d, f, max) {
  if (f.up || !f.yaw || (f.mech === 'dango' && f.dg && f.dg.n)) return rayBox(o, d, fbox(f), max);
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw),
    x = o.x - f.pos.x,
    z = o.z - f.pos.z,
    [w, e, h] = bodyBox(f);
  rbO.set(x * c - z * s, o.y - f.pos.y, x * s + z * c);
  rbD.set(d.x * c - d.z * s, d.y, d.x * s + d.z * c);
  return rayBox(rbO, rbD, { x0: -w, x1: w, y0: 0, h, z0: -e, z1: e }, max);
}
function castMe(o, d, max) {
  const h = me.dead ? -1 : rayBody(o, d, me, max),
    q = AB[0].f,
    r = q ? rayBody(o, d, q, h >= 0 ? h : max) : -1;
  if (r >= 0 && r < (h >= 0 ? h : max)) return { t: r, f: q };
  return h >= 0 ? { t: h, f: me } : { t: max, f: null };
}
function castFoe(o, d, max) {
  let t = max,
    f = null;
  for (const e of foes)
    if (e.alive) {
      const h = rayBody(o, d, e, t);
      if (h >= 0 && h < t) {
        t = h;
        f = e;
      }
    }
  return { t, f };
}
/* 上から見て、q だけ太らせた柱の中にいるか。となりの柱との継ぎ目は太らせない */
const inB = (b, x, z, q) => {
  if (x <= b.x0 - q || x >= b.x1 + q || z <= b.z0 - q || z >= b.z1 + q) return false;
  if (b.e) for (const e of b.e) if (e[0] * x + e[1] * z >= e[2] + (e[3] ? 0.05 : q)) return false;
  return true;
};
const over = (b, p, q) => inB(b, p.x, p.z, q);
/* 斜めの柱で、一番近い面と、そこまでの深さ */
function sideOf(b, p, q) {
  let n = null,
    m = 1e9;
  for (const e of b.e) {
    const d = e[2] + q - e[0] * p.x - e[1] * p.z;
    if (!e[3] && d < m) {
      m = d;
      n = e;
    }
  }
  return [n, m];
}
/* 高いビルの滑る屋根: k=屋根の傾き、from=これより高いビル、c=屋根の色、滑る速さは v0 から始まって a ずつ速くなり v1 まで */
/* 滑る屋根の、一番近いふち [外向き x, z, ふちまでの長さ]。ax があれば、その向きのふちだけ見る */
function slEdge(b, x, z) {
  let r = null;
  const f = (d, nx, nz) => {
    if (!r || d < r[2]) r = [nx, nz, d];
  };
  if (b.e) for (const e of b.e) e[3] || f(e[2] - e[0] * x - e[1] * z, e[0], e[1]);
  else {
    const s = b.sl;
    if (s.ax !== 'z') {
      f(x - s.x0, -1, 0);
      f(s.x1 - x, 1, 0);
    }
    if (s.ax !== 'x') {
      f(z - s.z0, 0, -1);
      f(s.z1 - z, 0, 1);
    }
  }
  return r;
}
const slTop = (b, x, z) => b.h + Math.max(0, slEdge(b, x, z)[2]) * b.sl.k;
/* 滑る屋根に立っている間、ふちへ向かってだんだん速く滑らせる。小刻みに跳んでも勢いは残る。q.slk=滑っている秒数 */
function slideOff(q, p, vel, dt, on) {
  if (on)
    for (const b of solids)
      if (b.sl && b.h < p.y + 1.5 && inB(b, p.x, p.z, 4) && Math.abs(p.y - slTop(b, p.x, p.z)) < 1.5) {
        const [x, z] = slEdge(b, p.x, p.z),
          v = Math.min(SLICK.v1, SLICK.v0 + SLICK.a * (q.slk = (q.slk || 0) + dt));
        p.x += x * v * dt;
        p.z += z * v * dt;
        q.sln = [x, z, Math.max(v, 62)];
        return true;
      }
  q.slk = Math.max(0, (q.slk || 0) - dt * 0.7);
  /* ふちから出た瞬間は、滑っていた勢いで外へ放り出す(その場で歩いて戻れないように) */
  if (q.sln && !on) {
    const [x, z, s] = q.sln,
      a = vel.x * x + vel.z * z;
    if (vel.y < 12 && a < s) {
      vel.x += x * (s - a);
      vel.z += z * (s - a);
      p.x += x * 2;
      p.z += z * 2;
    }
  }
  q.sln = null;
  return false;
}
function floorAt(x, z, y, q = 4) {
  let h = groundH(x, z, y);
  /* nf=急な斜面の途中。足場にしない */
  for (const b of solids)
    if (b.h <= y + 2.5 && !b.nf && (b.h > h || b.sl || b.sp) && inB(b, x, z, q)) {
      /* sp=坂の上の面 [a, b, c](高さ = ax+bz+c)。海上コースの走路 */
      const t = b.sl ? slTop(b, x, z) : b.sp ? b.sp[0] * x + b.sp[1] * z + b.sp[2] : b.h;
      if (t > h && t <= y + 2.5) h = t;
    }
  return h;
}
const blocks = (b, p, q, ht) => p.y < b.h - 2.5 && p.y + ht > (b.y0 || 0) + (b.y0 ? 0 : -1) && over(b, p, q);
/* すでにめり込んでいたら、一番近い面へ押し出す(遠い面へ飛ばさない) */
function unstick(p, q, ht) {
  for (const b of solids)
    if (blocks(b, p, q, ht)) {
      if (b.e) {
        const [n, m] = sideOf(b, p, q),
          up = b.h - p.y;
        if (up < 4.5 && up < m) p.y = b.h;
        else if (n) {
          p.x += n[0] * (m + 0.01);
          p.z += n[1] * (m + 0.01);
        }
        continue;
      }
      const a = p.x - b.x0 + q,
        c = b.x1 + q - p.x,
        d = p.z - b.z0 + q,
        e = b.z1 + q - p.z,
        m = Math.min(a, c, d, e),
        dn = b.y0 ? p.y + ht - b.y0 : 99,
        up = b.h - p.y;
      /* 頭や足が少し当たっただけなら上下に逃がす */ if (dn < 4.5 && dn < m && p.y >= dn) {
        p.y -= dn + 0.01;
        continue;
      }
      if (up < 4.5 && up < m && !b.nf) {
        p.y = b.h;
        continue;
      }
      if (m === a) p.x -= a + 0.01;
      else if (m === c) p.x += c + 0.01;
      else if (m === d) p.z -= d + 0.01;
      else p.z += e + 0.01;
    }
}
/* v を渡すと、斜めの壁では壁に向かう勢いだけを消して、壁沿いに滑らせる(k は跳ね返り)。
   斜めの壁に当たった時は true を返さず、walls.n に向きを残す */
function walls(p, ax, q = 4, ht = 17, v = null, k = 0) {
  let hit = false;
  for (const b of solids)
    if (blocks(b, p, q, ht)) {
      if (b.e) {
        const [n, m] = sideOf(b, p, q);
        if (!n || m > 7) continue;
        p.x += n[0] * (m + 0.01);
        p.z += n[1] * (m + 0.01);
        walls.n = n;
        if (v) {
          const s = v.x * n[0] + v.z * n[1];
          if (s < 0) {
            v.x -= n[0] * s * (1 + k);
            v.z -= n[1] * s * (1 + k);
          }
        }
        continue;
      }
      const lo = b[ax + '0'] - q,
        hi = b[ax + '1'] + q,
        l = p[ax] - lo,
        h = hi - p[ax];
      if (Math.min(l, h) > 7) continue;
      p[ax] = l < h ? lo - 0.01 : hi + 0.01;
      hit = true;
    }
  return hit;
}
function cliff(p, ox, oz, v) {
  if (!GH.on) return false;
  const g = groundH(p.x, p.z, p.y),
    d = Math.hypot(p.x - ox, p.z - oz);
  if (d < 1e-4 || g < p.y + 0.25 || g - groundH(ox, oz, p.y) < 1.7 * d) return false;
  const t = (x, z) => {
    const h = groundH(x, z, p.y);
    return h < p.y + 0.25 || h - groundH(ox, oz, p.y) < 1.7 * Math.hypot(x - ox, z - oz);
  };
  if (Math.abs(p.x - ox) > 1e-4 && t(p.x, oz)) {
    p.z = oz;
    v.z *= 0.2;
  } else if (Math.abs(p.z - oz) > 1e-4 && t(ox, p.z)) {
    p.x = ox;
    v.x *= 0.2;
  } else {
    p.x = ox;
    p.z = oz;
    v.x *= 0.2;
    v.z *= 0.2;
  }
  return true;
}
/* エレベーター: 誰かが乗ると上がり、降りて少し経つと戻る */
function stepLifts(dt) {
  const L = WORLD[mapId].lifts;
  if (!L) return;
  const A = [me, ...(net.on ? [ri] : [])];
  for (const l of L) {
    const b = l.b,
      on = A.some(
        q =>
          !q.dead &&
          q.alive !== false &&
          q.pos.x > b.x0 - 2 &&
          q.pos.x < b.x1 + 2 &&
          q.pos.z > b.z0 - 2 &&
          q.pos.z < b.z1 + 2 &&
          q.pos.y > l.y - 3.5 &&
          q.pos.y < l.y + 4
      ),
      und = A.some(
        q =>
          !q.dead &&
          q.pos.x > b.x0 - 5 &&
          q.pos.x < b.x1 + 5 &&
          q.pos.z > b.z0 - 5 &&
          q.pos.z < b.z1 + 5 &&
          q.pos.y < l.y - 4 &&
          q.pos.y > l.y - 26
      );
    l.t = on ? 1.6 : l.t - dt;
    l.w = on ? (l.w || 0) + dt : 0;
    const up = l.t > 0 && (l.w > 0.25 || l.y > l.lo + 1),
      o = l.y;
    l.y = clamp(l.y + (up ? 46 : -60) * dt, l.lo, l.hi);
    if (o === l.lo && l.y > o)
      from(V(l.x, l.y, l.z), 220, n => {
        tone('sine', 90, 210, 0.5, 0.35 * n);
        hiss('bandpass', 300, 900, 0.5, 0.2 * n);
      });
    /* 真下で待つ人がいる時は、すり抜けて降りてくる */ const gh = und && !up && l.y > l.lo + 0.1;
    b.h = gh ? -900 : l.y;
    b.y0 = gh ? -902 : l.y - 2;
    if (b.y0 === 0) b.y0 = 0.01;
    l.o.position.y = l.y;
    for (const q of [me, COM.on ? COM : null])
      if (q) {
        const p = q === me ? me.pos : COM.p,
          g = q === me ? me.ground : COM.g;
        if (p && g && p.x > b.x0 - 4 && p.x < b.x1 + 4 && p.z > b.z0 - 4 && p.z < b.z1 + 4 && Math.abs(p.y - o) < 1.6)
          p.y = l.y;
      }
  }
}
const resetLifts = () => {
  const L = WORLD[mapId] && WORLD[mapId].lifts;
  if (L)
    for (const l of L) {
      l.y = l.lo;
      l.t = 0;
      l.w = 0;
      l.b.h = l.y;
      l.b.y0 = l.y - 2 || 0.01;
      l.o.position.y = l.y;
    }
};
onMap.push(resetLifts);
/* 天井: 頭が当たる高さ */
function ceilAt(p, y, q, ht) {
  let c = 1e9;
  for (const b of solids) if (b.y0 && b.y0 >= y + ht - 0.6 && b.y0 < c && over(b, p, q)) c = b.y0;
  return c;
}
