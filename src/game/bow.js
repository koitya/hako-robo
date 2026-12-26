/* ===== 砕氷の C: 砕氷前進 =====
   船首の盾を前に構え、正面の弾を弾きながら、向いている方へ一直線に突っ込む。横と後ろは守れない。
   m.bow = { t: 残り秒, d: 向き }。弾を減らす計算は部屋主(online.js の judge)がする */
const BOW = { time: 1.25, v: 165, cool: 8, cut: 0.25, hit: 15, turn: 0.9 };
const bowOn = m => !!(m.bow && m.bow.t > 0);
function bowStart(m, d) {
  m.bow = { t: BOW.time, d: d.clone().normalize(), hit: false };
}
function bowSkill(dt, lk) {
  if (!MECHS[me.mech].bow) {
    me.bow = null;
    me.kb = !!key.KeyC;
    return;
  }
  const c = !!key.KeyC,
    hit = c && !me.kb && !lk && !me.mel && !(me.stun > 0) && !me.wr;
  me.kb = c;
  me.wcd = Math.max(0, (me.wcd || 0) - dt);
  if (me.bow && ((me.bow.t -= dt) <= 0 || me.dead || me.stun > 0)) me.bow = null;
  if (!hit || me.bow) return;
  if (me.wcd > 0) return tone('square', 200, 150, 0.1, 0.12);
  bowStart(me, V(-Math.sin(me.yaw), me.ground ? 0 : clamp(Math.sin(me.pitch), -0.7, 0.6), -Math.cos(me.yaw)));
  me.wcd = BOW.cool;
  fovK = 1.4;
  bump(0.9);
  hiss('bandpass', 260, 2600, 0.6, 0.9);
  tone('sawtooth', 70, 210, 0.5, 0.4);
  tone('sine', 55, 40, 0.7, 0.6);
}
/* 突進中の動き。true を返した時は、ふつうの移動をしない */
function bowMove(dt, v) {
  const b = me.bow;
  if (!bowOn(me)) return false;
  /* 曲がれるのは少しだけ */
  const y = Math.atan2(-b.d.x, -b.d.z),
    q = clamp(Math.atan2(Math.sin(me.yaw - y), Math.cos(me.yaw - y)), -BOW.turn * dt, BOW.turn * dt),
    h = Math.hypot(b.d.x, b.d.z);
  b.d.x = -Math.sin(y + q) * h;
  b.d.z = -Math.cos(y + q) * h;
  const k = Math.min(1, (BOW.time - b.t) / 0.12) * (b.t < 0.2 ? 0.55 + b.t * 2.25 : 1);
  v.copy(b.d).multiplyScalar(BOW.v * k);
  me.boost = true;
  me.tb = 0;
  if (!b.hit && ri.alive && net.on) {
    tmp.copy(ri.pos).sub(me.pos);
    if (tmp.length() < BOW.hit && tmp.normalize().dot(b.d) > 0.2) {
      b.hit = true;
      claim('ram', 1, b.d.clone());
      spark(ri, ri.pos.clone().setY(ri.pos.y + 9));
      b.t = Math.min(b.t, 0.12);
      bump(1.2);
      stop = Math.max(stop, 0.09);
    }
  }
  return true;
}
/* 盾を肩から前へ回す。背中の錨は、手に持っている間は消す */
const bowP = V(4.6, 0, 0),
  bowQ = new T.Quaternion(),
  bowE = new T.Euler();
function bowDraw(dt) {
  for (const [m, B] of [
    [me, my],
    [ri, op]
  ]) {
    const d = B.rig && B.rig.drop;
    if (!d || !d.S || !d.A) continue;
    B.bw = damp(B.bw || 0, bowOn(m) ? 1 : 0, bowOn(m) ? 22 : 7, dt);
    const n = d.S,
      p0 = n.userData.p0 || (n.userData.p0 = n.position.clone());
    /* 肩の軸。機体の左は -x */
    bowP.set(-4.4, p0.y + 3.6, 0);
    bowQ.setFromEuler(bowE.set(-0.3 * B.bw, -1.35 * B.bw, 0));
    n.quaternion.copy(bowQ);
    n.position.copy(p0).sub(bowP).applyQuaternion(bowQ).add(bowP);
    n.position.z -= 4.2 * B.bw;
    n.position.x += 2.6 * B.bw;
    d.A.visible = m.wep !== 'blade';
    if (bowOn(m) && B.root.visible && R() < dt * 90) {
      const s = R() < 0.5 ? -1 : 1,
        y = m.yaw;
      tmp.set(
        m.pos.x - Math.sin(y) * 7 + Math.cos(y) * s * 2,
        m.pos.y + 3 + R() * 13,
        m.pos.z - Math.cos(y) * 7 - Math.sin(y) * s * 2
      );
      emit(
        bits,
        tmp,
        V(Math.cos(y) * s * 60 + Math.sin(y) * 30, 14 + R() * 20, -Math.sin(y) * s * 60 + Math.cos(y) * 30),
        0.5,
        0.7 + R() * 1.4,
        0,
        '#dff8ff',
        '#8feaff',
        60
      );
    }
  }
}
