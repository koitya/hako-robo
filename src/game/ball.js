/* ===== 球技 =====
   競技場(world/dome.js)で、大きな球を相手のゴールへ入れる。撃つと弾み、近接は大きく飛び、体当たりでも押せる。
   球の動きは部屋主が計算して配る。0番は +z のゴールを、1番は -z のゴールを狙う */
const BALL = {
  r: 10,
  g: 58,
  bounce: 0.78,
  drag: 0.16,
  top: 290,
  goalW: 52,
  goalH: 56,
  /* 打った向きを、相手のゴールの方へどれだけ寄せるか */
  aim: 0.42,
  back: 1.5,
  /* 球技の間だけ入れ替える数値(riku.js の rikuTick) */
  tune: { walk: 56, boost: 114, kick: 1.45, useBoost: 14, useDash: 9, airUse: 1.3, recover: 95, airRec: 0.35, jump: 52 }
};
const BAL = { on: false, p: V(0, 30, 0), v: V(), np: V(), o: null, f: null, t: 0, hold: 0, spin: V() };
{
  const g = new T.IcosahedronGeometry(BALL.r, 2),
    n = g.attributes.position.count,
    c = new Float32Array(n * 3),
    k = new T.Color();
  for (let i = 0; i < n; i += 3) {
    k.set((i / 3) % 7 < 2 ? '#22262f' : (i / 3) % 11 === 5 ? '#ffc93c' : '#f4efe4');
    for (let j = 0; j < 3; j++) k.toArray(c, (i + j) * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  BAL.o = mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#2a2618' }));
  BAL.o.visible = false;
  scene.add(BAL.o);
  /* 撃てるように、的と同じ形にしておく。pos は足元 */
  BAL.f = {
    ball: true,
    alive: false,
    pos: V(),
    vel: V(),
    o: new T.Group(),
    hp: 1,
    mech: 'std',
    base: V(),
    yaw: 0,
    face: 0
  };
}
const ballSeat = () => {
  const x = (R() - 0.5) * 60;
  return [
    [x, 0, -78, PI],
    [-x, 0, 78, 0]
  ];
};
function ballReset() {
  BAL.p.set(0, 26, 0);
  BAL.v.set(0, 0, 0);
  BAL.hold = 0;
  BAL.sent = 0;
}
/* 力を加える(部屋主) */
function ballHit(d, a, j) {
  if (ref.phase !== 'fight' || BAL.hold > 0) return;
  BAL.v.addScaledVector(ballAim(d, j), a).clampLength(0, BALL.top);
}
/* j番が打つ向き。ゴールの方を向いて打った時だけ、少し寄せる(後ろへ逃がす球はそのまま) */
const ballG = V();
function ballAim(d, j) {
  ballG
    .set(0, BALL.goalH * 0.45, j ? -DOME.z - 10 : DOME.z + 10)
    .sub(BAL.p)
    .normalize();
  if (d.x * ballG.x + d.z * ballG.z < 0.15) return d;
  return ballG
    .multiplyScalar(BALL.aim)
    .addScaledVector(d, 1 - BALL.aim)
    .normalize();
}
/* 自分の攻撃が当たった */
let ballAcc = V();
function ballClaim(d, a) {
  ballAcc.addScaledVector(d, a);
  hitT = 0.12;
}
function ballTick(dt) {
  const p = BAL.p,
    v = BAL.v;
  if (BAL.hold > 0) {
    /* 点が入った後: 少し見せてから、全員もとの場所へ */
    BAL.hold -= dt;
    if (BAL.hold <= 0) {
      ref.at = ballSeat();
      for (const j of [0, 1]) {
        ref.life[j]++;
        ref.alive[j] = true;
        ref.hp[j] = ref.max[j];
        ref.bar[j] = ref.bmax[j];
      }
      ballReset();
      share();
    }
    return;
  }
  for (let i = 0; i < 2; i++) {
    const h = dt / 2;
    v.y -= BALL.g * h;
    v.multiplyScalar(Math.exp(-BALL.drag * h));
    p.addScaledVector(v, h);
    const X = DOME.x - BALL.r,
      Z = DOME.z - BALL.r,
      inG = Math.abs(p.x) < BALL.goalW - BALL.r * 0.4 && p.y < BALL.goalH;
    if (p.y < BALL.r) {
      p.y = BALL.r;
      if (v.y < 0) v.y *= -(v.y < -14 ? BALL.bounce : 0);
      v.x *= Math.exp(-0.5 * h);
      v.z *= Math.exp(-0.5 * h);
    }
    if (p.y > DOME.h - BALL.r) {
      p.y = DOME.h - BALL.r;
      v.y = -Math.abs(v.y) * BALL.bounce;
    }
    if (Math.abs(p.x) > X) {
      p.x = Math.sign(p.x) * X;
      v.x *= -BALL.bounce;
    }
    if (Math.abs(p.z) > Z && !inG) {
      p.z = Math.sign(p.z) * Z;
      v.z *= -BALL.bounce;
    }
    if (Math.abs(p.z) > DOME.z + 6) {
      const w = p.z > 0 ? 0 : 1;
      ref.score[w]++;
      ref.win = w;
      BAL.hold = BALL.back;
      if (ref.score[w] >= MODES.ball.goal) modeEnd(w);
      share({ goal: 1, to: w });
      return;
    }
  }
  /* 壁ぎわで止まりかけたら、真ん中へ転がし戻す */
  BAL.t = v.length() < 26 && (Math.abs(p.x) > DOME.x - 24 || Math.abs(p.z) > DOME.z - 24) ? BAL.t + dt : 0;
  if (BAL.t > 1.2) {
    BAL.t = 0;
    v.set(-Math.sign(p.x) * 60, 46, -Math.sign(p.z) * 34);
  }
  /* 体で押す */
  for (const [j, m] of [me, ri].entries()) {
    if (!ref.alive[j]) continue;
    tmp.set(m.pos.x, clamp(p.y, m.pos.y + 3, m.pos.y + 15), m.pos.z);
    const d = tmp2.copy(p).sub(tmp),
      l = d.length();
    if (l > BALL.r + 4.5) continue;
    d.divideScalar(l || 1);
    p.copy(tmp).addScaledVector(d, BALL.r + 4.6);
    const s = m.vel.dot(d) - v.dot(d);
    if (s > 0) v.addScaledVector(ballAim(d, j), s * 1.65).y += Math.min(34, s * 0.24);
    v.clampLength(0, BALL.top);
  }
}
/* COM: 球の向こう側へ回って、ゴールへ押し込む。離れたら戻って守る */
function ballGoal(b) {
  const p = BAL.p,
    gz = -DOME.z,
    d = V(0 - p.x, 0, gz - p.z).normalize(),
    s = b.p.clone().sub(p).setY(0),
    ok = s.dot(d) < -2;
  b.bt2 = (b.bt2 || 0) - 1 / 60;
  if (
    b.p
      .clone()
      .setY(b.p.y + 9)
      .distanceTo(p) <
      BALL.r + 15 &&
    b.bt2 <= 0 &&
    ok
  ) {
    b.bt2 = 0.75;
    ri.recoil = 1;
    ballHit(
      d
        .clone()
        .add(V((R() - 0.5) * 0.35, 0.34, 0))
        .normalize(),
      92 + COM.lv * 24,
      1
    );
    from(ri.pos, 300, n => tone('sine', 160, 50, 0.2, 0.6 * n));
  }
  const g = p.clone().addScaledVector(d, ok ? 6 : -26);
  if (!ok && Math.abs(s.x) < 14) g.x += 22 * (b.p.x < p.x ? -1 : 1);
  g.x = clamp(g.x, -DOME.x + 8, DOME.x - 8);
  g.z = clamp(g.z, -DOME.z + 8, DOME.z - 8);
  return g.setY(0);
}
let ballT = 0;
function ballDraw(dt) {
  const on = net.on && ref.mode === 'ball' && ['count', 'fight', 'over'].includes(ref.phase);
  if (on !== BAL.on) {
    BAL.on = on;
    BAL.o.visible = on;
    BAL.f.alive = on;
    const i = foes.indexOf(BAL.f);
    if (on && i < 0) foes.push(BAL.f);
    if (!on && i >= 0) foes.splice(i, 1);
    if (on) ballReset();
  }
  if (!on) return;
  if (foes.indexOf(BAL.f) < 0) foes.push(BAL.f);
  if (ballAcc.lengthSq() > 1) {
    const a = Math.min(230, ballAcc.length()),
      d = ballAcc.clone().normalize();
    ballAcc.set(0, 0, 0);
    if (net.host) ballHit(d, a, 0);
    else send({ t: 'bk3', d: d.toArray().map(v => Math.round(v * 100) / 100), a: Math.round(a) });
  }
  if (net.host) {
    ballT -= dt;
    if (ballT <= 0 && !COM.on) {
      ballT = 1 / 25;
      const r = x => Math.round(x * 10) / 10;
      send({ t: 'ba', p: BAL.p.toArray().map(r), v: BAL.v.toArray().map(r) });
    }
  } else {
    BAL.np.addScaledVector(BAL.v, dt);
    if (BAL.np.distanceTo(BAL.p) > 50) BAL.p.copy(BAL.np);
    BAL.p.lerp(BAL.np, 1 - Math.exp(-14 * dt));
  }
  BAL.o.position.copy(BAL.p);
  const l = BAL.v.length();
  if (l > 1) BAL.o.rotateOnWorldAxis(tmp.set(BAL.v.z, 0, -BAL.v.x).normalize(), (l / BALL.r) * dt);
  BAL.f.pos.copy(BAL.p).setY(BAL.p.y - BALL.r);
  if (l > 90 && R() < dt * 60) emit(puffs, BAL.p, rv(8), 0.3, 1.6, 0.6, '#fff3b8', '#ffb43c', 0, 1);
}
function ballHear(m) {
  if (m.t === 'ba') {
    if (!net.host) {
      vec(BAL.np, m.p, 600);
      vec(BAL.v, m.v, 300);
    }
    return true;
  }
  if (m.t === 'bk3') {
    if (net.host) ballHit(vec(V(), m.d, 1), num(m.a, 230), 1);
    return true;
  }
  return false;
}
function goalFx(e, a) {
  const w = e.to === a;
  flashMsg = w ? 'ゴール!' : '入れられた!';
  flashT = performance.now() + 900;
  const c = BAL.p.clone();
  for (let i = 0; i < 60; i++)
    emit(i % 2 ? bits : puffs, c, rv(120), 0.9, 1.6, 1, w ? '#ffc93c' : '#ff5b3a', '#ffffff', 20, 1);
  wave(c, 80, w ? '#ffc93c' : '#ff5b3a');
  for (const [i, h] of (w ? [523, 659, 784] : [330, 277, 220]).entries())
    setTimeout(() => tone('square', h, h, 0.25, 0.16), i * 130);
}
