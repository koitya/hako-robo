/* ===== 団子の動き: 転がり(地面で Shift)、体当たり(C)、壁歩き =====
   me.dg = { b:球か, r:Shiftで転がり中, c:体当たりの残り秒, f:体当たり中か, o:開いた直後の弱点の残り秒, cd:Cの待ち,
             n:張り付いた壁の外向き(null=地面), h:壁の上で頭が向く方, k:壁にすぐ張り付き直さない秒, m:壁の上へ乗り越える途中 } */
const DG = {
  /* 体当たり: 速さ、続く秒、待ち時間、届く距離 */
  v: 158,
  time: 1.3,
  cool: 7,
  reach: 15,
  /* 転がる速さ(普通のダッシュに対する倍率)、曲がりやすさ、壁での跳ね返り */
  top: 1.12,
  turn: 2.5,
  bounce: 0.72,
  /* 開いた直後に腹が見えている秒 */
  open: 0.6,
  /* 壁を歩く速さ、壁から飛び降りる速さ */
  wall: 30,
  off: 58,
  /* ダメージの倍率: 球 / 歩いている時の殻 / 腹(下から) / 開いた直後 */
  ball: 0.3,
  shell: 0.8,
  belly: 1.35,
  weak: 1.7
};
const dgNew = () => ({ b: false, r: false, c: 0, f: false, o: 0, cd: 0, n: null, h: V(0, 1, 0), k: 0, m: null }),
  isD = m => m.mech === 'dango',
  /* 丸まっている間は撃てない */
  dgShut = m => isD(m) && !!m.dg && m.dg.b;
/* 当たった時のダメージの倍率。d=弾の進む向き。返り値は [倍率, 印(1=弾いた 2=弱点)] */
function dgHurt(m, d, blast) {
  const g = m.dg;
  if (!isD(m) || !g) return [1, 0];
  if (g.b) return [blast ? 0.55 : DG.ball, 1];
  if (g.o > 0) return [DG.weak, 2];
  const u = g.n ? d.x * g.n.x + d.z * g.n.z : d.y;
  return u > 0.3 ? [DG.belly, 2] : [DG.shell, 0];
}
/* 近くの壁を全部さがす: 外向きの面と、すき間 g */
function dgWalls(p, r) {
  const out = [];
  for (const b of solids) {
    if (b.h < p.y + 10 || (b.y0 || 0) > p.y + 5 || !inB(b, p.x, p.z, 4 + r)) continue;
    let m = -1e9,
      x = 0,
      z = 0,
      s = false;
    const f = (d, a, c, e) => {
      if (d > m) {
        m = d;
        x = a;
        z = c;
        s = !!e;
      }
    };
    if (b.e) for (const e of b.e) f(e[0] * p.x + e[1] * p.z - e[2], e[0], e[1], e[3]);
    else {
      f(b.x0 - p.x, -1, 0);
      f(p.x - b.x1, 1, 0);
      f(b.z0 - p.z, 0, -1);
      f(p.z - b.z1, 0, 1);
    }
    if (!s && m > 0) out.push({ x, z, g: m - 4, b });
  }
  return out.sort((a, b) => a.g - b.g);
}
const dgF = V(),
  dgR = V(),
  dgM = V(),
  dgQ = new T.Quaternion();
function dgOff(d, k) {
  d.n = d.m = d.cf = null;
  d.k = k;
}
/* 丸まる・開く */
function dgBall(d, on) {
  if (d.b === on) return;
  d.b = on;
  if (on) {
    d.o = 0;
    tone('sawtooth', 150, 70, 0.16, 0.22);
    hiss('bandpass', 900, 300, 0.16, 0.4);
  } else {
    d.o = DG.open;
    d.r = d.f = false;
    d.c = 0;
    tone('sawtooth', 80, 190, 0.18, 0.2);
    hiss('bandpass', 400, 1500, 0.18, 0.35);
  }
}
/* 移動。団子の動きをした時は使ったエネルギー(0以上)、いつもの動きに任せる時は -1 を返す */
function dangoMove(dt, v, fx, fz, mv, shift, free) {
  if (!isD(me)) {
    me.dg = null;
    return -1;
  }
  const d = me.dg || (me.dg = dgNew()),
    p = me.pos,
    c = !!key.KeyC,
    hit = c && !d.kc,
    sp = !!key.Space,
    jump = sp && !d.ks,
    sy = Math.sin(me.yaw),
    cy = Math.cos(me.yaw),
    dx = -sy * fz + cy * fx,
    dz = -cy * fz - sy * fx;
  d.kc = c;
  d.ks = sp;
  d.o = Math.max(0, d.o - dt);
  d.k = Math.max(0, d.k - dt);
  d.cd = Math.max(0, d.cd - dt);
  me.wr = null;
  if (busy() || me.mel || me.chg > 0) {
    dgBall(d, false);
    d.pv = null;
    if (busy() && !frozen()) dgOff(d, 0.6);
    if (!d.n) return -1;
    v.set(0, 0, 0);
    return 0;
  }
  /* ---- 体当たり ---- */
  if (hit && !d.c) {
    if (d.cd > 0) nope();
    else {
      const a = me.ground ? 0 : clamp(Math.sin(me.pitch), -0.8, 0.5);
      v.set(-sy, a, -cy).multiplyScalar(DG.v);
      if (d.n && v.x * d.n.x + v.z * d.n.z < 30) v.addScaledVector(d.n, 60);
      dgOff(d, 0.8);
      dgBall(d, true);
      d.c = DG.time;
      d.f = true;
      d.hit = 0;
      d.cd = DG.cool;
      fovK = 1.4;
      bump(0.9);
      hiss('bandpass', 260, 2400, 0.5, 0.9);
      tone('sawtooth', 60, 190, 0.45, 0.4);
    }
  }
  /* ---- 転がり: 地面か壁の上で Shift。押している間は、段差から落ちても球のまま ---- */
  if (shift && free && !d.r && !MP.zero && (me.ground || d.n || d.c > 0)) {
    d.r = true;
    if (d.n) {
      v.copy(d.n).multiplyScalar(26);
      dgOff(d, 0.8);
    } else if (!d.c && me.gauge > TUNE.useDash) {
      const q = Math.min(182, TUNE.boost * DG.top * TUNE.kick),
        l = Math.hypot(dx, dz);
      me.gauge = Math.max(0, me.gauge - TUNE.useDash / tankOf());
      v.x = l > 0.1 ? dx * q : -sy * q;
      v.z = l > 0.1 ? dz * q : -cy * q;
      fovK = 1.3;
      bump(0.45);
      hiss('bandpass', 300, 1800, 0.3, 0.55);
      tone('sine', 110, 46, 0.25, 0.4);
    }
  }
  if (d.r && (!shift || !free)) d.r = false;
  if (d.c > 0 && (d.c -= dt) <= 0) {
    d.c = 0;
    d.f = false;
  }
  if (d.r || d.c > 0) {
    dgBall(d, true);
    me.fall = false;
    me.tb = 0;
    me.boost = me.ground || d.c > 0;
    let use = 0;
    const l = Math.hypot(v.x, v.z);
    if (d.c > 0) {
      /* 体当たり中は、進む向きへの勢いを保つ。曲がれるのは少しだけ */
      const y = Math.atan2(-v.x, -v.z),
        w = clamp(Math.atan2(Math.sin(me.yaw - y), Math.cos(me.yaw - y)), -1.1 * dt, 1.1 * dt),
        s = damp(l, DG.v, 4, dt);
      if (l > 1) {
        v.x = -Math.sin(y + w) * s;
        v.z = -Math.cos(y + w) * s;
      }
      dgRam(d, v);
    } else {
      const h = Math.hypot(dx, dz) > 0.1,
        q = TUNE.boost * DG.top,
        k = me.ground ? DG.turn : 0.5;
      v.x = damp(v.x, (h ? dx : -sy) * q, k, dt);
      v.z = damp(v.z, (h ? dz : -cy) * q, k, dt);
      if (me.ground) use = TUNE.useBoost * 0.8;
    }
    if (jump && me.ground) {
      v.y = TUNE.jump * MECHS.dango.jump;
      me.ground = false;
      hiss('lowpass', 900, 200, 0.25, 0.4);
    } else v.y -= TUNE.gravity * dt;
    me.held = sp;
    d.pv = (d.pv || V()).copy(v);
    d.pg = me.ground;
    return use;
  }
  dgBall(d, false);
  d.pv = null;
  if (MP.zero) return -1;
  /* ---- 壁歩き ---- */
  if (d.m) {
    /* 壁の上の縁を乗り越える */
    const m = d.m;
    m.t += dt;
    if (!m.in && (p.y > m.top + 0.4 || m.t > 0.7)) {
      m.in = 0.26;
      d.n = null;
    }
    if (m.in) {
      m.in -= dt;
      v.copy(m.d).multiplyScalar(-44).setY(4);
      if (m.in <= 0) dgOff(d, 0.35);
    } else v.set(0, 52, 0);
    return 0;
  }
  if (!d.n) {
    if (!mv || d.k > 0 || shift) return -1;
    const w = dgWalls(p, 0.9).find(w => -(dx * w.x + dz * w.z) > 0.55);
    if (!w) return -1;
    d.n = V(w.x, 0, w.z);
    d.h.set(0, 1, 0);
    d.top = w.b.h;
    d.cf = null;
    v.set(0, 0, 0);
    me.fall = false;
    bump(0.35);
    tone('sine', 140, 55, 0.16, 0.5);
    hiss('bandpass', 1800, 500, 0.12, 0.4);
  }
  if (jump) {
    v.copy(d.n).multiplyScalar(DG.off).setY(30);
    dgOff(d, 0.55);
    me.held = true;
    bump(0.5);
    hiss('bandpass', 300, 1800, 0.3, 0.6);
    return 0;
  }
  me.held = sp;
  const L = dgWalls(p, 5),
    n = d.n,
    sig = fx + ',' + fz;
  /* 前へ押した時に進む向き: 床を壁へ折り曲げたように決める。壁を向いていれば上、壁沿いを向いていれば横 */
  if (d.cf && (sig !== d.cs || Math.abs(me.yaw - d.cy) > 0.4)) d.cf = null;
  if (d.cf) dgF.copy(d.cf);
  else {
    const e = camDir.x * n.x + camDir.z * n.z;
    dgF.copy(camDir).addScaledVector(n, -e);
    dgF.y -= e;
    if (dgF.lengthSq() < 0.01) dgF.set(0, 1, 0);
    dgF.normalize();
  }
  dgR.crossVectors(dgF, n);
  dgM.set(0, 0, 0);
  if (mv) dgM.copy(dgF).multiplyScalar(fz).addScaledVector(dgR, fx).normalize();
  /* 角: となりの面へ移っても、進む向きは続ける */
  const turn = w => {
    const o = n.clone();
    n.set(w.x, 0, w.z);
    dgQ.setFromUnitVectors(o, n);
    d.cf = dgF.clone().applyQuaternion(dgQ);
    d.cs = sig;
    d.cy = me.yaw;
    d.h.applyQuaternion(dgQ);
    dgM.applyQuaternion(dgQ);
    return w;
  };
  let w = L.find(w => w.x * n.x + w.z * n.z > 0.85);
  const wall2 = mv && L.find(w => w.x * n.x + w.z * n.z < 0.85 && w.g < 0.8 && dgM.x * w.x + dgM.z * w.z < -0.5);
  if (wall2) w = turn(wall2);
  else if (w) n.set(w.x, 0, w.z);
  else if (L.length) w = turn(L[0]);
  else {
    if (dgM.y > 0.25 && p.y > d.top - 14) d.m = { t: 0, d: n.clone(), top: d.top };
    else dgOff(d, 0.3);
    return d.m ? 0 : -1;
  }
  d.top = w.b.h;
  const s = DG.wall * (me.ads > 0.3 ? TUNE.adsWalk : 1);
  v.x = damp(v.x, dgM.x * s, 12, dt);
  v.y = damp(v.y, dgM.y * s, 12, dt);
  v.z = damp(v.z, dgM.z * s, 12, dt);
  /* 壁から離れる向きの速さは消して、すき間があれば寄せる */
  const e = v.x * n.x + v.z * n.z,
    pull = clamp(w.g * 12, 0, 30);
  v.x -= n.x * (e + pull);
  v.z -= n.z * (e + pull);
  if (mv) {
    d.h.lerp(dgM, 1 - Math.exp(-9 * dt));
    d.h.addScaledVector(n, -d.h.dot(n));
    if (d.h.lengthSq() < 0.02) d.h.copy(dgM);
    d.h.normalize();
  }
  /* 床まで降りたら、地面に立つ */
  if (dgM.y < -0.2 && p.y - floorAt(p.x, p.z, p.y) < 1) {
    dgOff(d, 0.4);
    return -1;
  }
  me.ground = false;
  me.air = 0;
  me.gauge = Math.min(100, me.gauge + TUNE.recover * 0.2 * dt);
  return 0;
}
/* 体当たりが相手に当たったか */
function dgRam(d, v) {
  if (d.hit) return;
  for (const f of foes) {
    if (!f.alive || f.pos.distanceTo(me.pos) > DG.reach) continue;
    tmp.copy(f.pos).sub(me.pos).normalize();
    if (tmp.dot(v) < 0) continue;
    d.hit = 1;
    const a = tmp.clone(),
      at = f.pos.clone().setY(f.pos.y + 8);
    if (f.rival) {
      spark(f, at);
      claim('roll', 1, a);
    } else hurt(f, 130, at, true);
    v.addScaledVector(a, -v.dot(a) * 1.5);
    v.y = Math.max(v.y, 24);
    d.c = Math.min(d.c, 0.25);
    bump(1.2);
    stop = Math.max(stop, 0.09);
    tone('square', 180, 50, 0.2, 0.4);
    return;
  }
}
/* 動いた後: 球なら、壁と床で跳ね返る */
function dangoBounce() {
  const d = me.dg;
  if (!isD(me) || !d || !d.b || !d.pv || MP.zero) return;
  const v = me.vel,
    a = d.pv,
    x = v.x - a.x,
    z = v.z - a.z,
    l = Math.hypot(x, z);
  if (l > 0.55 * Math.hypot(a.x, a.z) && l > 30) {
    const nx = x / l,
      nz = z / l,
      e = a.x * nx + a.z * nz;
    v.x = a.x - nx * e * (1 + DG.bounce);
    v.z = a.z - nz * e * (1 + DG.bounce);
    const k = clamp(-e / 150, 0.2, 1);
    bump(0.7 * k);
    if (k > 0.45)
      wreckBy(
        'dango',
        tmp
          .copy(me.pos)
          .setY(me.pos.y + 7)
          .add(V(-nx * 8, 0, -nz * 8))
          .clone()
      );
    tone('sine', 150, 48, 0.2, 0.7 * k);
    hiss('lowpass', 1400, 200, 0.2, 0.6 * k);
    for (let i = 0; i < 10; i++)
      emit(
        bits,
        tmp
          .copy(me.pos)
          .setY(me.pos.y + 6)
          .add(rv(4)),
        V(nx * 40, 10, nz * 40).add(rv(35)),
        0.4,
        0.7,
        0,
        '#ffe9a8',
        '#ff7a2c',
        50
      );
  }
  if (me.ground && !d.pg && a.y < -34) {
    v.y = Math.min(46, -a.y * 0.42);
    me.ground = false;
  }
}
/* 通信: [印, 壁の向きx, z, 頭の角度] */
const dgOut = m => {
    const d = m.dg;
    if (!isD(m) || !d) return 0;
    const f = v => Math.round(v * 100) / 100,
      n = d.n;
    return [
      (d.b ? 1 : 0) | (d.o > 0 ? 2 : 0) | (n ? 4 : 0) | (d.f ? 8 : 0),
      n ? f(n.x) : 0,
      n ? f(n.z) : 0,
      n ? f(Math.atan2(d.h.x * n.z - d.h.z * n.x, d.h.y)) : 0
    ];
  },
  dgIn = (m, g) => {
    if (!isD(m) || !Array.isArray(g)) return void (m.dg = null);
    const d = m.dg || (m.dg = dgNew()),
      b = num(g[0], 15) | 0,
      n = V(num(g[1], 1), 0, num(g[2], 1)),
      a = num(g[3], 4);
    d.b = !!(b & 1);
    d.o = b & 2 ? 0.2 : 0;
    d.f = !!(b & 8);
    d.n = b & 4 && n.lengthSq() > 0.3 ? n.normalize() : null;
    if (d.n) d.h.set(Math.sin(a) * n.z, Math.cos(a), -Math.sin(a) * n.x);
  };
