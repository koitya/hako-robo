function rival(dt) {
  const f = ri;
  if (COM.on) (ref.mode === 'race' && Array.isArray(ref.gates) ? raceCom : comStep)(dt);
  if (f.drn) {
    const d = f.drn;
    d.v.copy(d.to).sub(d.p).multiplyScalar(18);
    d.p.lerp(d.to, 1 - Math.exp(-18 * dt));
  }
  if (!f.alive) {
    op.ham.visible = op.disk.visible = op.dr.visible = false;
    f.o.visible = false;
    BURN(op, f, dt);
    return;
  }
  f.o.visible = true;
  if (!COM.on && smoAt(smoO)) {
    /* 人が相手: 届いた動きをなぞる(smooth.js) */
    f.pos.copy(smoO.p);
    f.pos.y = Math.max(-90, f.pos.y);
    f.vel.copy(smoO.v);
    f.yaw = smoO.yaw;
    f.pitch = smoO.pitch;
  } else rivalOld(f, dt);
  rivalRest(f, dt);
}
/* COM の動き、と、まだ何も届いていない時 */
function rivalOld(f, dt) {
  const age = Math.min((performance.now() - f.nt) / 1000 + 0.03, 0.25);
  tmp.copy(f.np).addScaledVector(f.nv, age);
  /* しばらく何も届かない時は、その場で止める */
  if (performance.now() - f.nt > 400 && f.nv.lengthSq() > 0) {
    f.np.copy(tmp);
    f.nv.set(0, 0, 0);
  }
  tmp.y = Math.max(-90, tmp.y);
  unstick(tmp, 3.9, 17);
  if (tmp.distanceTo(f.pos) > 70) f.pos.copy(tmp);
  else f.pos.lerp(tmp, 1 - Math.exp(-20 * dt));
  f.vel.lerp(f.nv, 1 - Math.exp(-18 * dt));
  f.yaw += Math.atan2(Math.sin(f.nyaw - f.yaw), Math.cos(f.nyaw - f.yaw)) * (1 - Math.exp(-20 * dt));
  f.pitch = damp(f.pitch, f.npitch, 18, dt);
}
function rivalRest(f, dt) {
  f.cool -= dt;
  f.hit -= dt;
  if (f.mel && f.mel.swing >= 0) f.mel.swing += dt;
  f.stun = Math.max(0, f.stun - dt);
  f.thr -= dt;
  f.cloak = damp(f.cloak || 0, f.cloakTo || 0, 6, dt);
  {
    const c = f.cloak > 0.35;
    skin(op, c ? CLOAK : f.rage ? HOT : null);
    if (c) {
      CLOAK.opacity = Math.max(clamp(f.vel.length() / 130, 0, 0.45), clamp(1 - (f.cloak - 0.35) / 0.5, 0, 1));
      op.jets.forEach(j => (j.visible = false));
    } else op.jets.forEach(j => (j.visible = true));
  }
  if (f.tos) f.tos.p.lerp(f.tos.to, 1 - Math.exp(-22 * dt));
  if (f.ham) {
    f.ham.p.lerp(f.ham.to, 1 - Math.exp(-22 * dt));
  }
  if (f.charging) {
    B2 -= dt;
    if (B2 < 0) {
      B2 = 0.13;
      from(f.pos, 380, n =>
        tone('sawtooth', 200 + Math.min(2, op.cg || 0) * 330, 220 + Math.min(2, op.cg || 0) * 350, 0.15, 0.16 * n)
      );
    }
  }
  if (f.lockT > 0) {
    L2 -= dt;
    if (L2 < 0) {
      L2 = f.lockT >= 1 ? 0.12 : 0.3;
      tone('square', f.lockT >= 1 ? 1250 : 820, f.lockT >= 1 ? 1250 : 820, 0.06, 0.1);
    }
  }
  const s = Math.sin(f.yaw),
    c = Math.cos(f.yaw),
    lf = -(f.vel.x * s + f.vel.z * c),
    lr = f.vel.x * c - f.vel.z * s,
    sp = Math.hypot(lf, lr);
  pose(op, f, dt, sp > 4, sp > 4 ? lr / sp : 0, sp > 4 ? lf / sp : 0);
  turboFx(op, f, dt);
  BURN(op, f, dt);
}
/* 対戦相手。foes に入れて的ロボと同じ当たり判定を使う */
const ri = {
  pos: V(),
  vel: V(),
  yaw: 0,
  pitch: 0,
  face: 0,
  legYaw: 0,
  walk: 0,
  crouch: 0,
  recoil: 0,
  mel: null,
  cool: 0,
  rel: 0,
  ground: true,
  wep: 'uzi',
  mech: 'std',
  cloak: 0,
  rage: 0,
  ads: 0,
  guard: false,
  stun: 0,
  thr: 0,
  boost: false,
  jet: false,
  hp: 100,
  alive: false,
  rival: true,
  o: op.root,
  base: V(),
  hit: 0,
  np: V(),
  nv: V(),
  nt: 0,
  seq: -1
};
/* 的ロボ */
const eg = boxes([
  [2.6, 6, 2.8, -1.9, 3, 0, '#4a3a52', 0.85],
  [2.6, 6, 2.8, 1.9, 3, 0, '#4a3a52', 0.85],
  [3, 1.2, 4.6, -1.9, 0.6, -0.5, '#2e2a40'],
  [3, 1.2, 4.6, 1.9, 0.6, -0.5, '#2e2a40'],
  [4.6, 2, 3, 0, 6.6, 0, '#2e2a40'],
  [7, 5.4, 4.8, 0, 10.2, 0, '#a43b46', 1.12],
  [4, 2, 1, 0, 10.4, -2.7, '#e9d6bd', 0.8],
  [2.8, 3.4, 3.6, -5.2, 11.6, 0, '#7c2f42', 0.8],
  [2.8, 3.4, 3.6, 5.2, 11.6, 0, '#7c2f42', 0.8],
  [1.7, 6, 1.9, -5.3, 7.6, 0, '#4a3a52'],
  [1.7, 6, 1.9, 5.3, 7.6, 0, '#4a3a52'],
  [3.4, 2.6, 3.2, 0, 14.4, 0, '#7c2f42', 0.7],
  [4, 4, 2, 0, 10.6, 3, '#2e2a40']
]);
const foes = [],
  spots = [];
function mkSpots() {
  spots.length = 0;
  for (const q of roofs) if (Math.abs(q.x) < 350 && Math.abs(q.z) < 350) spots.push(q);
  for (let x = -340; x <= 340; x += 34)
    for (let z = -340; z <= 340; z += 34) {
      const y = floorAt(x, z, MP.nav, 0);
      if (freeSpot(x, z, y)) spots.push(V(x, y, z));
      if (GH.u && maskAt(x, z) === 1 && freeSpot(x, z, GH.fl)) spots.push(V(x, GH.fl, z));
    }
}
setHeals();
mkSpots();
const eyeM = new T.MeshBasicMaterial({ color: '#ff4a30' }),
  hitM = new T.MeshBasicMaterial({ color: '#fff1d8' });
function place(f, near) {
  let p;
  if (MP.zero) near = zeroPlace(f);
  for (let n = 0; n < 60; n++) {
    p = near || spots[(R() * spots.length) | 0];
    if (
      near ||
      (p.distanceTo(me.pos) > 90 &&
        p.distanceTo(me.pos) < 420 &&
        !foes.some(o => o !== f && o.alive && o.base.distanceTo(p) < 30))
    )
      break;
  }
  Object.assign(f, {
    alive: true,
    hp: 100,
    t: R() * 9,
    pop: 0,
    hit: 0,
    amp: p.y || MP.zero ? 0 : R() < 0.6 ? 9 : 0,
    sp: 0.6 + R() * 0.7
  });
  f.base.copy(p);
  f.pos.copy(p);
  f.o.visible = true;
  f.o.scale.setScalar(0.01);
}
for (let i = 0; i < TUNE.targets; i++) {
  const o = new T.Group(),
    b = mesh(eg);
  o.add(b);
  add(o, new T.Mesh(new T.BoxGeometry(2.2, 0.6, 0.3), eyeM), 0, 14.4, -1.6);
  scene.add(o);
  const f = { o, b, base: V(), pos: V(), alive: false };
  place(f);
  foes.push(f);
}
onMap.push(() => {
  mkSpots();
  if (!net.on) {
    me.pos.set(...MP.start);
    if (!MP.zero) me.pos.y = floorAt(me.pos.x, me.pos.z, me.pos.y + 4, 1);
    me.vel.set(0, 0, 0);
    camPos.copy(me.pos).setY(me.pos.y + 18.5);
    for (const f of foes) place(f);
  }
});
const dummies = foes.slice();

/* 粒: 火の玉、煙、破片 */
const NP = 800,
  dummy = new T.Object3D(),
  pc = new T.Color();
const mkP = (g, m) => {
  const o = new T.InstancedMesh(g, m, NP);
  o.frustumCulled = false;
  o.setColorAt(0, pc);
  for (let i = 0; i < NP; i++) {
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    o.setMatrixAt(i, dummy.matrix);
  }
  scene.add(o);
  return {
    o,
    a: Array.from({ length: NP }, () => ({ life: 0, p: V(), v: V(), c0: new T.Color(), c1: new T.Color() })),
    n: 0
  };
};
const puffs = mkP(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial()),
  bits = mkP(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial());
const emit = (s, p, v, life, size, grow, c0, c1, g = 0, dr = 1) => {
  const a = s.a[(s.n = (s.n + 1) % NP)];
  a.p.copy(p);
  a.v.copy(v);
  a.life = a.max = life;
  a.size = size;
  a.grow = grow;
  a.c0.set(c0);
  a.c1.set(c1);
  a.g = g;
  a.dr = dr;
  a.r = R() * 6;
};
const rv = s =>
  V(R() - 0.5, R() - 0.5, R() - 0.5)
    .normalize()
    .multiplyScalar(s * (0.4 + R() * 0.6));
function stepP(s, dt) {
  for (let i = 0; i < NP; i++) {
    const a = s.a[i];
    if (a.life <= 0) continue;
    a.life -= dt;
    const k = 1 - Math.max(a.life, 0) / a.max;
    a.v.y -= a.g * dt;
    a.v.multiplyScalar(Math.exp(-a.dr * dt));
    a.p.addScaledVector(a.v, dt);
    if (a.g && a.p.y < a.size / 2 + (GH.on ? groundH(a.p.x, a.p.z, a.p.y + 3) : 0)) {
      a.p.y = a.size / 2 + groundH(a.p.x, a.p.z, a.p.y + 3);
      a.v.y *= -0.4;
      a.v.x *= 0.7;
      a.v.z *= 0.7;
    }
    dummy.position.copy(a.p);
    dummy.rotation.set(a.r + k * 5 * (a.g ? 1 : 0.1), a.r * 2, k * 3 * (a.g ? 1 : 0));
    dummy.scale.setScalar(
      a.life <= 0
        ? 0
        : a.size *
            (1 + a.grow * Math.sqrt(k)) *
            (k > 0.6 ? (1 - k) / 0.4 : 1) *
            clamp((a.p.distanceTo(cam.position) - 10) / 28, 0, 1)
    );
    dummy.updateMatrix();
    s.o.setMatrixAt(i, dummy.matrix);
    s.o.setColorAt(i, pc.lerpColors(a.c0, a.c1, Math.min(1, k * 1.7)));
  }
  s.o.instanceMatrix.needsUpdate = true;
  s.o.instanceColor.needsUpdate = true;
}
const waves = Array.from({ length: 14 }, () => {
  const o = mesh(new T.RingGeometry(0.86, 1, 48), addM('#ffd9a0', 0), false),
    g = glow('#ffc880', 1);
  o.visible = g.visible = false;
  scene.add(o, g);
  return { o, g, t: 1 };
});
let wn = 0;
const wave = (p, r, c, flat = true) => {
  const w = waves[(wn = (wn + 1) % 14)];
  w.dir = null;
  w.t = 0;
  w.r = r;
  w.o.position.copy(p);
  w.g.position.copy(p);
  w.o.material.color.set(c);
  w.g.material.color.set(c);
  w.flat = flat;
};
