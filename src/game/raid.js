/* ===== 急襲型: 使い捨ての装備 =====
   両腕に1発きりの砲(C)、背中に加速器。使い切った物から切り離し、そのたびに身軽になる。
   m.rd = { c: 残りの砲(2→0。左から撃つ), b: 加速器の残り(1→0、0で切り離し) } */
const RAID = { fuel: 11, slow: 0.9, can: 0.07, boo: 0.14, dash: 1.42, gap: 0.55 };
const raidNew = m => (m.rd = MECHS[m.mech] && MECHS[m.mech].raid ? { c: 2, b: 1 } : null);
/* 足の速さの倍率。全部捨てると 1.18 */
const raidK = m => (m.rd ? RAID.slow + (2 - m.rd.c) * RAID.can + (m.rd.b > 0 ? 0 : RAID.boo) : 1),
  raidD = m => (m.rd && m.rd.b > 0 ? RAID.dash : 1) * raidK(m);
/* 部品: 0=右の砲 1=左の砲 2=加速器。付いているか */
const raidHas = (rd, i) => (i === 0 ? rd.c > 0 : i === 1 ? rd.c > 1 : rd.b > 0),
  raidNode = (B, i) => B.rig && B.rig.drop && B.rig.drop[['R', 'L', 'B'][i]];
function raidMuzzle(B, i) {
  const n = raidNode(B, i);
  B.root.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(n || B.root);
  return b.getCenter(V());
}
function raidSkill(dt, lk) {
  if (!MECHS[me.mech].raid) {
    me.rd = null;
    me.rk = !!key.KeyC;
    return;
  }
  if (!me.rd) raidNew(me);
  const rd = me.rd,
    c = !!key.KeyC,
    hit = c && !me.rk && !lk;
  me.rk = c;
  me.rcd = Math.max(0, (me.rcd || 0) - dt);
  if (rd.b > 0 && me.boost && !lk) {
    rd.b = Math.max(0, rd.b - dt / RAID.fuel);
    if (!rd.b) raidShed();
  }
  if (!hit) return;
  if (me.rcd > 0) return;
  if (rd.c > 0) {
    const o = cam.position,
      w = cast(o, camDir, 900),
      h = castFoe(o, camDir, w),
      aim = o.clone().addScaledVector(camDir, h.f ? h.t + 2 : Math.max(w, camDist + 26)),
      i = rd.c - 1,
      p = raidMuzzle(my, i);
    shoot(my, 'bazooka', aim, false, 1, false, null, p);
    if (net.on) send({ t: 'f', k: 'bazooka', a: aim.toArray(), r: 1 });
    SND.bazooka(1);
    rd.c--;
    me.rcd = RAID.gap;
    me.recoil = 2;
    bump(1);
    me.vel.addScaledVector(camDir, -26);
  } else if (rd.b > 0) {
    rd.b = 0;
    raidShed();
  } else tone('square', 200, 150, 0.1, 0.12);
}
function raidShed() {
  hiss('highpass', 3200, 700, 0.3, 0.6);
  tone('square', 220, 60, 0.2, 0.4);
  bump(0.8);
  fovK = Math.max(fovK, 1.2);
}
/* 見た目: 使い終わった物を消し、同じ形の抜け殻を落とす */
const husks = [];
function raidDraw(dt) {
  for (const [m, B] of [
    [me, my],
    [ri, op]
  ]) {
    for (let i = 0; i < 3; i++) {
      const n = raidNode(B, i);
      if (!n) continue;
      const has = !m.rd || raidHas(m.rd, i);
      if (n.visible && !has && B.root.visible && !m.dead && !(m.cloak > 0.5)) {
        n.updateWorldMatrix(true, true);
        const o = new T.Group(),
          c = new T.Box3().setFromObject(n).getCenter(V()),
          k = n.clone(true);
        o.position.copy(c);
        n.matrixWorld.decompose(k.position, k.quaternion, k.scale);
        k.position.sub(c);
        o.add(k);
        scene.add(o);
        husks.push({
          o,
          t: 2.4,
          v: m.vel
            .clone()
            .multiplyScalar(0.45)
            .add(V(Math.sin(m.yaw) * 22, 16, Math.cos(m.yaw) * 22))
            .add(rv(6)),
          w: rv(3.2)
        });
        for (let e = 0; e < 14; e++) emit(puffs, c, rv(26), 0.4, 1, 1.6, '#e9e6de', '#8f9496', 0, 2.6);
        if (m === ri) from(c, 260, q => hiss('highpass', 3200, 700, 0.3, 0.5 * q));
      }
      n.visible = has;
    }
  }
  for (let i = husks.length - 1; i >= 0; i--) {
    const h = husks[i];
    h.t -= dt;
    if (h.t <= 0 || husks.length > 8) {
      scene.remove(h.o);
      husks.splice(i, 1);
      continue;
    }
    if (!MP.zero) h.v.y -= TUNE.gravity * dt;
    h.o.position.addScaledVector(h.v, dt);
    const g = MP.zero ? -1e9 : floorAt(h.o.position.x, h.o.position.z, h.o.position.y + 3) + 1.1;
    if (h.o.position.y < g) {
      h.o.position.y = g;
      h.v.y = Math.abs(h.v.y) * 0.3;
      h.v.x *= 0.6;
      h.v.z *= 0.6;
      h.w.multiplyScalar(0.55);
    }
    h.o.rotation.x += h.w.x * dt;
    h.o.rotation.y += h.w.y * dt;
    h.o.rotation.z += h.w.z * dt;
    h.o.scale.setScalar(Math.min(1, h.t * 3));
  }
}
/* 通信: 砲の残り + 加速器の残り(0〜100)×4 */
const raidOut = m => (m.rd ? m.rd.c + Math.ceil(m.rd.b * 100) * 4 : 0),
  raidIn = (m, v) => {
    if (!MECHS[m.mech] || !MECHS[m.mech].raid) return void (m.rd = null);
    const q = clamp(num(v, 402), 0, 402) | 0;
    m.rd = { c: Math.min(2, q & 3), b: clamp((q >> 2) / 100, 0, 1) };
  };
