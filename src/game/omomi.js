/* ===== 重み =====
   速さや当たりは変えずに、体の動きだけに重さを出す。
   ・急に動き出す・止まる・向きを変えると、体が一拍遅れて傾き、少し行き過ぎてから戻る(重い機体ほど大きく、ゆっくり)
   ・撃たれると、弾の来た向きと反対へのけぞる。重い攻撃ほど大きい
   ・一歩ごとに、足元の土煙とカメラの沈み */
const OMO = { lean: 0.0011, max: 0.21, k: 95, c: 10.5, hit: 2.6, dip: 0.5 };
const omoKg = m => clamp(Math.sqrt((MECHS[m.mech] || MECHS.std).hp / 125), 0.8, 1.45);
const omA = V(),
  omQ = new T.Quaternion();
let omoDip = 0,
  omoDv = 0;
/* 姿勢の最後に、足元を軸に体ごと傾ける(B.root の向きは毎コマ作り直されるので、重ねるだけでよい) */
function omoPose(B, m, dt) {
  const o = (B.om = B.om || { x: 0, z: 0, vx: 0, vz: 0, px: 0, pz: 0, ax: 0, az: 0 }),
    v = m.vel;
  if (!v || dt <= 0) return;
  mizuTick(B, m, dt);
  const w = omoKg(m),
    off = m.up || m.wr || m.mel || m.fm || m.dead || m === hm || m.mech === 'dango' || MP.zero;
  /* 速さの変わり方。瞬間の跳びは丸める */
  const ax = clamp((v.x - o.px) / Math.max(dt, 0.008), -420, 420),
    az = clamp((v.z - o.pz) / Math.max(dt, 0.008), -420, 420);
  o.px = v.x;
  o.pz = v.z;
  o.ax = damp(o.ax, off ? 0 : ax, 14, dt);
  o.az = damp(o.az, off ? 0 : az, 14, dt);
  const s = Math.min(1, OMO.max / (Math.hypot(o.ax, o.az) * OMO.lean * w + 1e-6)),
    k = OMO.k / w,
    c = OMO.c / Math.sqrt(w);
  for (let i = 0; i < 2; i++) {
    const h = dt / 2;
    o.vx += ((o.ax * OMO.lean * w * s - o.x) * k - o.vx * c) * h;
    o.vz += ((o.az * OMO.lean * w * s - o.z) * k - o.vz * c) * h;
    o.x += o.vx * h;
    o.z += o.vz * h;
  }
  const l = Math.hypot(o.x, o.z),
    a = Math.min(l, 0.32) * (1 - 0.7 * (m.ads || 0));
  if (off || a < 0.002) return;
  B.root.quaternion.premultiply(omQ.setFromAxisAngle(omA.set(o.z / l, 0, -o.x / l), a));
}
/* 撃たれた時ののけぞり。d=弾の向き、a=ダメージ */
function omoHit(B, m, d, a) {
  const o = B && B.om;
  if (!o || !(a > 0)) return;
  const p = Math.min(1.7, 0.22 + a * 0.03) * OMO.hit * (0.6 / omoKg(m) + 0.4),
    l = Math.hypot(d.x, d.z) || 1;
  o.vx = clamp(o.vx + (d.x / l) * p, -4.5, 4.5);
  o.vz = clamp(o.vz + (d.z / l) * p, -4.5, 4.5);
  if (a > 14) m.crouch = Math.max(m.crouch || 0, 0.45);
}
/* 足が地面についた瞬間(pose.js の stepSnd から) */
function omoStep(m, mine, sp) {
  if (inWet(m.pos)) wadeStep(m, mine);
  const w = omoKg(m),
    f = clamp(sp / 60, 0.4, 1.5);
  if (mine) omoDv -= 5.2 * w * f * (calm ? 0.2 : 1);
  const p = m.pos;
  if (!m.ground || MP.zero || inWet(p) || (!mine && p.distanceTo(cam.position) > 220)) return;
  for (let i = 0; i < 5; i++) {
    const a = R() * PI * 2;
    emit(
      puffs,
      tmp.set(p.x + Math.sin(a) * 2, p.y + 0.6, p.z + Math.cos(a) * 2),
      V(Math.sin(a) * 13 * w, 2 + R() * 3, Math.cos(a) * 13 * w),
      0.45 + R() * 0.25,
      0.9 * w,
      1.3,
      MP.dust || '#c4baa8',
      '#8b867d',
      0,
      2.5
    );
  }
}
/* カメラの沈み(visual-effects.js から) */
function omoCam(dt) {
  if (me.mel || !me.ground) omoDv *= Math.exp(-9 * dt);
  omoDv += (-omoDip * 190 - omoDv * 17) * dt;
  omoDip = clamp(omoDip + omoDv * dt, -OMO.dip, OMO.dip);
  if (!FPV.live() && !photo) cam.position.y += omoDip * (1 - 0.8 * me.ads);
}
