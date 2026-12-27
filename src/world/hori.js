/* ===== 地面のクレーターと、砕ける岩 =====
   ビルのない場所の地形破壊。起伏のある地面(荒野・月面)は爆発でえぐれ、小さい小惑星は2発で砕ける。
   ビル(wreck.js)と同じ知らせ(bk)で送るので、2人とも同じ形になる。運まかせの値は使わない。ラウンドごとに元へ戻す */
const HORI = {
  r: { rocket: 19, frag: 18, gl: 13, ms: 17, drone: 24, charge: 13, dango: 17 },
  deep: 0.34,
  max: 13,
  rock: 36,
  need: 2
};
/* p を中心に、半径 r、深さ r*deep のおわんを掘る */
function digAt(p, r) {
  const w = WORLD[mapId],
    G = w.dirt;
  if (!G || Math.abs(p.x) > 385 || Math.abs(p.z) > 385) return 0;
  const gy = groundH(p.x, p.z);
  if (Math.abs(p.y - gy) > r * 0.75) return 0;
  /* 地下室の上は掘らない(天井がないので) */
  if (GH.u && maskAt(p.x, p.z) > 0) return 0;
  if (!G.h0) {
    G.h0 = w.h.slice();
    G.p0 = G.o.geometry.attributes.position.array.slice();
    G.c0 = G.o.geometry.attributes.color.array.slice();
  }
  const P = G.o.geometry.attributes.position,
    C = G.o.geometry.attributes.color,
    i0 = Math.max(1, Math.floor((p.x - r * 1.5 + 400) / GS)),
    i1 = Math.min(GN1 - 2, Math.ceil((p.x + r * 1.5 + 400) / GS)),
    j0 = Math.max(1, Math.floor((p.z - r * 1.5 + 400) / GS)),
    j1 = Math.min(GN1 - 2, Math.ceil((p.z + r * 1.5 + 400) / GS));
  let n = 0;
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const x = i * GS - 400,
        z = j * GS - 400,
        q = Math.hypot(x - p.x, z - p.z) / r,
        k = j * GN1 + i;
      if (q > 1.5 || (GH.u && maskAt(x, z) > 0)) continue;
      /* 建物の足元は残す */
      if (solids.some(b => (b.y0 || 0) < gy + 3 && b.h > gy - 1 && inB(b, x, z, 7))) continue;
      const d = q < 1 ? -(1 - q * q) * r * HORI.deep : (1.5 - q) * 2 * (q - 1) * r * 0.32;
      let y = w.h[k] + d;
      y = Math.max(y, G.h0[k] - HORI.max);
      if (y === w.h[k]) continue;
      w.h[k] = y;
      const v = (j + G.of) * G.n + i + G.of;
      P.setY(v, y);
      const s = q < 1 ? 0.4 + q * 0.35 : 1.14;
      C.setXYZ(v, C.getX(v) * s, C.getY(v) * s, C.getZ(v) * s);
      n++;
    }
  if (!n) return 0;
  G.hurt = true;
  P.needsUpdate = C.needsUpdate = true;
  digNorm(G, i0 - 1, i1 + 1, j0 - 1, j1 + 1);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * PI * 2;
    emit(
      i % 3 ? puffs : bits,
      tmp.set(p.x, gy + 1, p.z),
      V(Math.sin(a) * (18 + (i % 5) * 9), 26 + (i % 7) * 8, Math.cos(a) * (18 + (i % 5) * 9)),
      0.9,
      1.9,
      1.6,
      '#b7a78c',
      '#7d7264',
      i % 3 ? 10 : 80,
      1.6
    );
  }
  return n;
}
function digNorm(G, i0, i1, j0, j1) {
  const g = G.o.geometry,
    P = g.attributes.position,
    N = g.attributes.normal,
    v = V();
  for (let j = Math.max(0, j0); j <= Math.min(GN1 - 1, j1); j++)
    for (let i = Math.max(0, i0); i <= Math.min(GN1 - 1, i1); i++) {
      const k = (j + G.of) * G.n + i + G.of;
      v.set(P.getY(k - 1) - P.getY(k + 1), GS * 2, P.getY(k - G.n) - P.getY(k + G.n)).normalize();
      N.setXYZ(k, v.x, v.y, v.z);
    }
  N.needsUpdate = true;
}
/* 小さい小惑星: 当たるたびに震え、2発で砕ける */
function rockAt(p, r) {
  let n = 0;
  for (const b of balls) {
    if (!b.o || b.r > HORI.rock || b.dead) continue;
    if (Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z) > b.r + r * 0.6) continue;
    n++;
    b.hits = (b.hits || 0) + 1;
    b.o.scale.setScalar(1 - 0.06 * b.hits);
    const c = V(b.x, b.y, b.z),
      dead = b.hits >= HORI.need;
    for (let i = 0; i < (dead ? 46 : 16); i++)
      emit(
        i % 3 ? bits : puffs,
        tmp.copy(c).add(rv(b.r * 0.8)),
        rv(dead ? 60 : 30),
        1.2,
        1.4 + R() * (dead ? 3.4 : 1),
        1.2,
        '#8f877c',
        '#5f5a54',
        0,
        0.6
      );
    if (dead) {
      b.dead = true;
      b.y0 = b.y;
      /* 当たりを、だれも届かない所へ動かす */
      b.y = -99999;
      b.o.visible = false;
      from(c, 700, v => {
        SMP.play('low', v, 0.6);
        hiss('lowpass', 900, 70, 0.9, 0.8 * v);
      });
    }
  }
  return n;
}
const horiHit = (k, p) => (HORI.r[k] ? digAt(p, HORI.r[k]) + rockAt(p, HORI.r[k]) + treeHit(p, HORI.r[k] * 1.1) : 0);
function horiReset() {
  treeReset();
  const w = WORLD[mapId],
    G = w.dirt;
  if (G && G.hurt) {
    w.h.set(G.h0);
    const g = G.o.geometry;
    g.attributes.position.array.set(G.p0);
    g.attributes.color.array.set(G.c0);
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    digNorm(G, 0, GN1 - 1, 0, GN1 - 1);
    G.hurt = false;
  }
  for (const b of w.balls || [])
    if (b.hits) {
      b.hits = 0;
      b.o.scale.setScalar(1);
      if (b.dead) {
        b.dead = false;
        b.y = b.y0;
        b.o.visible = true;
      }
    }
}
