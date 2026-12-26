/* ===== カスタム機の武器と操作 ===== */
/* 装備を枠に並べる: 1 メイン、2 サブ、3 肩、4 近接、5 グレネード */
function cusKit() {
  MECHS.cus = Object.assign(CUS.mech(CUS.mine()), my.cu && my.bo === CUS.mine() ? { bh: my.cu.tall } : {});
  const w = CUS.load(CUS.mine().p);
  me.cs = 1;
  me.chip = CUS.mine().chip || 'wire';
  if (me.chip === 'decoy') decoyReady(true);
  me.disc = w.disc;
  me.slots = [w.a, w.c || 'none', w.s || 'none', w.mel, 'nade'];
  me.hd = 0;
  me.wep = w.a;
  me.sm = w.c === w.a && !w.disc ? [] : null;
  me.s2 = w.disc && w.c ? { k: w.c, mag: WEAPONS[w.c].mag, cool: 0, rel: 0, tr: 0, spin: 0 } : null;
}
/* 円盤のサブ武器: 右クリックで、メインとは別に撃つ */
function subFire(dt, lk, ml) {
  const S = me.s2,
    k = S.k,
    w = WEAPONS[k],
    on = !!btn.r && me.slot < 2 && !lk && !ml && playing;
  if (on && !S.o) S.tr = 0.2;
  S.o = on;
  S.tr -= dt;
  S.cool -= dt;
  if (!on) S.fo = 0;
  S.ht = (S.ht || 0) - dt;
  if (w.heat && !S.rel && S.ht <= 0 && S.mag < w.mag) {
    S.hr = (S.hr || 0) + dt * 7;
    if (S.hr >= 1) {
      S.hr = 0;
      S.mag++;
    }
  }
  if (S.rel > 0) {
    S.rel -= dt;
    if (S.rel <= 0) {
      S.rel = 0;
      S.mag = w.mag;
      tone('square', 400, 700, 0.08, 0.12);
    }
  }
  S.spin = w.spin ? clamp(S.spin + (on && !S.rel && S.mag > 0 ? dt / w.spin : -dt / 1.1), 0, 1) : 0;
  if (!(w.semi ? S.tr > 0 || S.bq > 0 : on) || S.cool > 0 || S.rel > 0 || me.hush > 0) return;
  S.tr = 0;
  const o = [me.wep, me.cool, me.rel, me.mags[k], me.spin, me.ads, me.lockT];
  me.wep = k;
  me.hq = 0.45;
  me.cool = S.cool;
  me.rel = 0;
  me.mags[k] = S.mag;
  me.spin = S.spin;
  me.ads = 0;
  me.lockT = 0;
  const bq = me.bq,
    fo = me.fo;
  me.bq = S.bq || 0;
  me.fo = S.fo || 0;
  my.pickS = 'left';
  fire();
  my.pickS = null;
  S.bq = me.bq;
  S.fo = me.fo;
  S.ht = 0.55;
  me.bq = bq;
  me.fo = fo;
  S.cool = me.cool;
  S.mag = me.mags[k];
  S.rel = me.rel;
  [me.wep, me.cool, me.rel, me.mags[k], me.spin, me.ads, me.lockT] = o;
}
/* 山なりの弾: 飛び方を決めて撃つ。gv は重力の倍率 */
function lobV(k, m, aim) {
  const L = LOB[k],
    G = 64 * MP.g * L.gv,
    dx = aim.x - m.x,
    dz = aim.z - m.z,
    d = Math.hypot(dx, dz) || 1,
    h = aim.y - m.y;
  /* 重力がない所では、まっすぐ飛ぶ */
  if (!G)
    return V(dx, h, dz)
      .normalize()
      .multiplyScalar(L.v || 200);
  if (k === 'gl') {
    const t = Math.min(1.1, m.distanceTo(aim) / L.v);
    return V(dx, h + 0.5 * G * t * t * 0.85, dz)
      .normalize()
      .multiplyScalar(L.v);
  }
  const e = clamp(d, 24, 430);
  let best = null;
  for (const q of [1.8, 1.15, 0.7, 0.38]) {
    const n = e * q - h;
    if (n <= 1) continue;
    const v2 = (G * e * e * (1 + q * q)) / (2 * n),
      v = Math.sqrt(v2),
      c = 1 / Math.sqrt(1 + q * q),
      vy = v * c * q,
      top = (vy * vy) / (2 * G);
    if (v > 330) continue;
    best = V((dx / d) * v * c, vy, (dz / d) * v * c);
    if (cast(m, best.clone().normalize(), Math.min(top * 1.1, 70)) > Math.min(top * 1.1, 70) - 2) break;
  }
  return (
    best ||
    V(dx / d, 1, dz / d)
      .normalize()
      .multiplyScalar(150)
  );
}
const lobK = { launcher: 'gl', mortar: 'ms' };
/* 同じ武器を両方に積んだ時も、使っている側の銃口から出す */
function cuM(b, k) {
  const q = b.guns[k],
    sl = b.pickS || (b.cu.disc ? (b === my && me.slot < 2 ? 'right' : null) : b.cu.last),
    l = q.m.filter((m, i) => !sl || (q.o[i] && q.o[i].userData.sl === sl));
  return l.length ? l : q.m;
}
const kickC = (m, k) => {
  const q = m.parent && m.parent.userData;
  if (q && q.rz !== undefined) q.k = Math.min(0.9, q.k + (WEAPONS[k].rate > 0.3 ? 0.8 : 0.25));
};
function muz(b, k) {
  b.root.updateMatrixWorld(true);
  const mo = (b.cu ? cuM(b, k) : b.guns[k].m)[0];
  if (b.cu) kickC(mo, k);
  const m = mo.getWorldPosition(V()),
    c = V(0, 12, 0).applyQuaternion(b.root.quaternion).add(b.root.position),
    e = m.clone().sub(c),
    l = e.length();
  e.normalize();
  const w = cast(c, e, l);
  return w < l ? c.addScaledVector(e, Math.max(0, w - 1)) : m;
}
function lobFire(k, aim) {
  const q = lobK[k],
    m = muz(my, k),
    v = lobV(q, m, aim);
  spawnN(q, ++nid, m, v, true);
  send({ t: 'n', k: q, i: nid, p: m.toArray(), v: v.toArray() });
  const d = v.clone().normalize();
  for (let i = 0; i < 8; i++)
    emit(
      puffs,
      tmp.copy(m).addScaledVector(d, R() * 3),
      d
        .clone()
        .multiplyScalar(30 + R() * 50)
        .add(rv(12)),
      0.25 + R() * 0.3,
      0.8,
      1.6,
      i % 3 ? '#e9e6de' : '#ffd89a',
      '#8f9496',
      0,
      2.6
    );
}
/* 照準の先(着弾の予測線にも使う) */
