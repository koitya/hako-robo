/* ===== 壁走り・壁蹴り =====
   空中で W を押したまま壁に触れると張り付いて走る。約2秒でずり落ちる。走っている間にスペースで、壁と反対側の斜め上へ跳ぶ。
   エネルギーは使わない。me.wr={n:壁の外向き, d:走る向き, t:経過秒} がある間だけ走っている */
const WALL = {
  /* 速さ、走れる秒数、ずり落ち始める秒、蹴って離れる速さ、蹴って上がる速さ */
  v: 116,
  time: 2.2,
  slip: 1.4,
  out: 82,
  up: 58
};
/* 体のすぐ横にある、体より高い壁を探す。r=届く距離 */
function wallAt(p, r) {
  let g = r,
    w = null;
  for (const b of solids) {
    if (b.h < p.y + 12 || (b.y0 || 0) > p.y + 3 || !inB(b, p.x, p.z, 4 + r)) continue;
    let m = -1e9,
      x = 0,
      z = 0,
      seam = false;
    const f = (d, nx, nz, s) => {
      if (d > m) {
        m = d;
        x = nx;
        z = nz;
        seam = !!s;
      }
    };
    if (b.e) for (const e of b.e) f(e[0] * p.x + e[1] * p.z - e[2], e[0], e[1], e[3]);
    else {
      f(b.x0 - p.x, -1, 0);
      f(p.x - b.x1, 1, 0);
      f(b.z0 - p.z, 0, -1);
      f(p.z - b.z1, 0, 1);
    }
    if (!seam && m > 0 && m - 4 < g) {
      g = m - 4;
      w = { x, z, g };
    }
  }
  return w;
}
/* 壁を走っている間は true。その間は、いつもの走りや飛行の計算をしない */
function wallRun(dt, fz, ok) {
  const p = me.pos,
    v = me.vel,
    sp0 = !!key.Space;
  me.wk = Math.max(0, (me.wk || 0) - dt);
  if (me.ground) me.wl = null;
  let w = me.wr;
  if (!ok || me.ground || fz <= 0) {
    me.wr = null;
    return false;
  }
  if (!w) {
    if (sp0 || me.fall || me.wk > 0 || me.air < 0.12) return false;
    const h = wallAt(p, 1.2);
    /* 同じ壁を続けて走って、どこまでも登れないようにする */
    if (!h || (me.wl && me.wl.x * h.x + me.wl.z * h.z > 0.7)) return false;
    const fx = -Math.sin(me.yaw),
      fzz = -Math.cos(me.yaw),
      s = Math.sign(-h.z * fx + h.x * fzz) || 1,
      a = (-h.z * fx + h.x * fzz) * s;
    /* 壁に正面からぶつかる時や、壁から離れていく時は張り付かない */
    if (a < 0.45 || v.x * h.x + v.z * h.z > 14) return false;
    w = me.wr = { n: V(h.x, 0, h.z), d: V(-h.z * s, 0, h.x * s), t: 0 };
    me.wl = w.n;
    v.y = clamp(v.y, -10, 34);
    me.boost = false;
    bump(0.4);
    hiss('lowpass', 1400, 160, 0.25, 0.6);
    tone('sine', 110, 45, 0.2, 0.5);
  }
  w.t += dt;
  const h = wallAt(p, 5);
  if (!h || w.t > WALL.time || w.n.x * h.x + w.n.z * h.z < 0.85) {
    /* 壁が終わったか、角か、時間切れ。勢いは残したまま離れる */
    me.wr = null;
    return false;
  }
  /* 曲がった壁では、向きを壁に合わせていく */
  const s = Math.sign(-h.z * w.d.x + h.x * w.d.z) || 1;
  w.n.set(h.x, 0, h.z);
  w.d.set(-h.z * s, 0, h.x * s);
  if (sp0) {
    /* 壁蹴り */
    const f = Math.max(60, v.x * w.d.x + v.z * w.d.z) * 0.8;
    v.copy(w.d).multiplyScalar(f).addScaledVector(w.n, WALL.out);
    v.y = WALL.up * Math.sqrt(MECHS[me.mech].jump);
    me.wr = null;
    me.wk = 0.4;
    fovK = 1.2;
    bump(0.7);
    hiss('bandpass', 300, 2200, 0.35, 0.7);
    tone('sine', 130, 40, 0.28, 0.6);
    for (let i = 0; i < 16; i++)
      emit(
        puffs,
        tmp
          .copy(p)
          .addScaledVector(h, -3.5)
          .setY(p.y + 2)
          .add(rv(3)),
        V(h.x * 26, 6, h.z * 26).add(rv(22)),
        0.5 + R() * 0.4,
        1.6,
        1.5,
        '#c4baa8',
        '#8b867d',
        0,
        3
      );
    return true;
  }
  const k = Math.min(1.12, Math.max(0.85, dspd())),
    a = damp(v.x * w.d.x + v.z * w.d.z, WALL.v * k, 5, dt),
    /* 隙間があれば壁へ寄せる */
    q = clamp(h.g * 12, 0, 30);
  v.x = w.d.x * a - h.x * q;
  v.z = w.d.z * a - h.z * q;
  v.y = damp(v.y, w.t < WALL.slip ? 0 : -34, w.t < WALL.slip ? 2.6 : 3.2, dt);
  if (R() < dt * 45)
    emit(
      puffs,
      tmp
        .copy(p)
        .addScaledVector(h, -3.6)
        .setY(p.y + 1.5)
        .add(rv(1.5)),
      V(h.x * 10 - v.x * 0.15, 3, h.z * 10 - v.z * 0.15).add(rv(8)),
      0.4 + R() * 0.3,
      1.1,
      1.4,
      '#c4baa8',
      '#8b867d',
      0,
      2.5
    );
  return true;
}
/* 見た目: 足を壁に着けて走る。地面を走る時の脚の動きを使い、体ごと壁と反対側へ傾ける。自分にも相手にも使う */
const wqA = V(),
  wqQ = new T.Quaternion();
function pose(B, m, dt, mv, fx, fz) {
  const w = m.wr;
  if (w) {
    const g = m.ground,
      b = m.boost;
    m.ground = true;
    m.boost = m.mech === 'fast' || m.mech === 'lady';
    pose0(B, m, dt, mv, fx, fz);
    m.ground = g;
    m.boost = b;
    B.wn = (B.wn || V()).copy(w.n);
  } else pose0(B, m, dt, mv, fx, fz);
  B.ww = damp(B.ww || 0, w ? 1 : 0, 11, dt);
  if (B.ww < 0.01 || !B.wn) return;
  wqA.set(B.wn.z, 0, -B.wn.x);
  B.root.quaternion.premultiply(wqQ.setFromAxisAngle(wqA, 0.5 * B.ww));
  B.root.position.addScaledVector(B.wn, -2.6 * B.ww);
}
/* カメラの傾き。壁と反対側へ少しだけ */
let wallTilt = 0;
function wallCam(dt) {
  const w = me.wr,
    s = w ? w.n.x * Math.cos(me.yaw) - w.n.z * Math.sin(me.yaw) : 0;
  wallTilt = damp(wallTilt, -s * (calm ? 0.03 : FPV.live() ? 0.15 : 0.08), 8, dt);
  if (Math.abs(wallTilt) > 0.001) cam.rotateZ(wallTilt);
}
