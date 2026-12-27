/* ===== 隼の C: 変形 =====
   人型 ⇄ 飛行形態。飛行形態は、見ている方へ自動で前へ飛び続ける。速いが、急には曲がれない。撃つこともできる。
   近接を押すと、変形を解きながらそのまま斬り込む。エネルギーが切れるか、壁に強くぶつかると人型へ戻る。
   m.fm=飛行形態かどうか、m.fd=飛んでいる向き、B.fw=変形の進み具合(0〜1)。飛行中は受けるダメージが df 倍 */
const HAYA = { v: 122, fast: 155, turn: 2.3, use: 15, use2: 30, cool: 8, min: 16, df: 1.15, time: 0.34 };
function hayaSet(m, on) {
  if (!!m.fm === on) return;
  m.fm = on;
  if (on) m.fd = V(-Math.sin(m.yaw), 0.25, -Math.cos(m.yaw)).normalize();
  else m.up = null;
  const snd = n => {
    tone('square', on ? 260 : 620, on ? 720 : 240, 0.09, 0.2 * n);
    setTimeout(() => tone('square', on ? 420 : 380, on ? 980 : 160, 0.08, 0.2 * n), 110);
    hiss('bandpass', on ? 500 : 2400, on ? 3000 : 400, 0.36, 0.45 * n);
    tone('sine', 90, 45, 0.3, 0.4 * n);
  };
  if (m === me) snd(1);
  else from(m.pos, 260, snd);
}
function hayaSkill(lk) {
  const c = !!key.KeyC,
    hit = c && !me.fk && !lk && !HV();
  me.fk = c;
  if (!MECHS[me.mech].haya) {
    me.fm = false;
    return;
  }
  if (me.fm && (me.dead || me.stun > 0 || me.over || me.wire)) return hayaEnd(1.4);
  if (me.fm && atkQ && W0().type === 'melee') return hayaEnd(0.25);
  if (!hit || me.mel || me.pgt > 0) return;
  if (me.fm) return hayaEnd(HAYA.cool);
  if ((me.fcd || 0) > 0 || me.over || me.gauge < HAYA.min) {
    tone('square', 200, 150, 0.1, 0.12);
    return;
  }
  hayaSet(me, true);
  me.fs = me.fv = 0;
  if (me.ground) me.vel.y = Math.max(me.vel.y, 34);
  me.ground = false;
  me.wr = null;
  fovK = 1.4;
  bump(0.5);
}
function hayaEnd(cd) {
  hayaSet(me, false);
  /* 人型に戻ったら、満タンまで貯まるまで変形できない */
  me.fcd = Math.max(cd, HAYA.cool);
}
/* 飛行中の動き。使うエネルギー(毎秒)を返す。人型なら -1 */
function hayaMove(dt, v, shift, brake) {
  if (!me.fm) return -1;
  const d = me.fd;
  tmp.set(-Math.sin(me.yaw) * Math.cos(me.pitch), Math.sin(me.pitch), -Math.cos(me.yaw) * Math.cos(me.pitch));
  const a = d.angleTo(tmp);
  if (a > 0.001) d.lerp(tmp, Math.min(1, (HAYA.turn * dt) / a)).normalize();
  /* 前の速さと比べて、壁に正面からぶつかったかを見る */
  if (me.fs && Math.hypot(v.x, v.y, v.z) < me.fs * 0.42) {
    me.fs = 0;
    bump(1);
    hiss('lowpass', 900, 120, 0.3, 0.8);
    hayaEnd(1.2);
    return 0;
  }
  const s = shift && me.gauge > 4 ? HAYA.fast : brake ? HAYA.v * 0.55 : HAYA.v;
  me.fv = damp(me.fv || Math.max(60, v.length()), s, 2.6, dt);
  v.copy(d).multiplyScalar(me.fv);
  me.fs = me.fv;
  me.boost = true;
  me.tb = shift ? 0.1 : 0;
  fovK = Math.max(fovK, shift ? 1.35 : 0.8);
  return shift ? HAYA.use2 : HAYA.use;
}
/* 見た目: 骨を飛行の姿勢へ寄せ、機首と翼を開き、体を飛ぶ向きへ倒す。kinks は順番: 脚と腕 → 機首 → 翼 */
const hyQ = new T.Quaternion(),
  hyR = new T.Quaternion(),
  hyM = new T.Matrix4(),
  hyX = V(),
  hyY = V(),
  hyZ = V(),
  hyE = new T.Euler();
const hyPart = (w, a, b) => {
  const t = clamp((w - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
function hayaDraw(B, m, dt) {
  const g = B.rig,
    on = !!m.fm && !m.dead;
  if (!g || !g.drop || !g.drop.WL) return;
  /* 一定の速さで進み、ぴたっと止まる */
  B.fw = clamp((B.fw || 0) + (on ? dt : -dt) / HAYA.time, 0, 1);
  const w = B.fw,
    D = g.drop,
    n = hyPart(w, 0.2, 0.85),
    k = hyPart(w, 0.35, 1);
  /* 機首: 背中から、頭の上を回って前へ */
  const S = D.S,
    p0 = S.userData.p0 || (S.userData.p0 = S.position.clone()),
    py = 15.4 - 11;
  S.rotation.set(-PI * n, 0, 0);
  hyX.set(0, py, 1.5);
  S.position.copy(p0).sub(hyX).applyQuaternion(S.quaternion).add(hyX);
  S.position.z -= 0.1 * n;
  S.position.y -= 1.0 * n;
  for (const [q, s] of [
    [D.WL, -1],
    [D.WR, 1]
  ]) {
    const u = q.userData.p0 || (q.userData.p0 = q.position.clone());
    q.rotation.set(0, 0, s * (0.1 + 0.95 * k));
    hyX.set(s * 1.5, 14.5 - 11, 1.9);
    q.position.copy(u).sub(hyX).applyQuaternion(q.quaternion).add(hyX);
  }
  if (w <= 0) {
    if (!MP.zero && m.up && !m.boost) m.up = null;
    return;
  }
  const b = hyPart(w, 0, 0.6),
    to = (o, x, y = 0, z = 0) => o.quaternion.slerp(hyQ.setFromEuler(hyE.set(x, y, z)), b);
  to(g.hips, 0);
  to(g.torso, 0);
  to(g.head, 0.3);
  g.hips.position.x *= 1 - b;
  g.hips.position.z *= 1 - b;
  g.hips.position.y = lerp(g.hips.position.y, g.h, b);
  for (const [L, s] of [
    [g.L, -1],
    [g.Rr, 1]
  ]) {
    /* 太ももを腹へ引き上げ、すねを後ろへ折り返す。すねがそのまま推進器になる */
    to(L.th, 2.75, 0, s * -0.02);
    to(L.kn, -2.78);
    to(L.ft, -1.2);
  }
  for (const [A, s] of [
    [g.aL, -1],
    [g.aR, 1]
  ]) {
    /* 腕は脇に畳む。銃は前を向く */
    to(A.u, -0.35, 0, s * 0.02);
    to(A.f, 3.05);
  }
  const G = B.guns[m.wep];
  if (G)
    for (const o of G.o)
      if (o.userData.p0) {
        o.position.lerp(o.userData.p0, b);
        o.quaternion.slerp(hyQ.identity(), b);
      }
  /* 体を倒す: 体の上を飛ぶ向きへ、腹を下へ。曲がる時は内側へ傾ける */
  const f = m === me ? me.fd || camDir : hyY.copy(m.vel).normalize();
  if (m !== me && m.vel.length() < 12) f.set(-Math.sin(m.yaw), 0, -Math.cos(m.yaw));
  hyY.copy(f).normalize();
  hyX.set(Math.cos(m.yaw), 0, -Math.sin(m.yaw));
  hyX.addScaledVector(hyY, -hyX.dot(hyY)).normalize();
  hyZ.crossVectors(hyX, hyY);
  hyQ.setFromRotationMatrix(hyM.makeBasis(hyX, hyY, hyZ));
  const y = Math.atan2(-hyY.x, -hyY.z),
    dy = Math.atan2(Math.sin(y - (B.fy === undefined ? y : B.fy)), Math.cos(y - (B.fy === undefined ? y : B.fy)));
  B.fy = y;
  B.fr = damp(B.fr || 0, clamp(dt > 0 ? dy / dt : 0, -2.2, 2.2) * 0.42, 6, dt);
  hyQ.premultiply(hyR.setFromAxisAngle(hyY, B.fr));
  B.root.quaternion.slerp(hyQ, hyPart(w, 0.05, 0.9));
  m.up = (m.up || V()).set(0, 1, 0).applyQuaternion(B.root.quaternion);
  B.root.position
    .copy(m.pos)
    .setY(m.pos.y + 9)
    .addScaledVector(m.up, -9);
  /* 翼の先から引く雲 */
  if (w > 0.9 && B.root.visible && R() < dt * 70)
    for (const s of [-1, 1])
      emit(
        puffs,
        hyZ.set(s * 9.5, 10.5, 2).applyMatrix4(B.root.matrixWorld),
        rv(2),
        0.35,
        0.5,
        1,
        '#ffffff',
        '#bfe6ff',
        0,
        1
      );
}
