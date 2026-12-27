/* 自機: 完全オリジナルの作業機っぽいロボ。前は -Z */
const grp = (p, l, x, y, z) => {
  const g = new T.Group();
  if (l) g.add(mesh(boxes(l)));
  return add(p, g, x, y, z);
};

const addM = (c, o = 1) =>
  new T.MeshBasicMaterial({
    color: c,
    transparent: true,
    opacity: o,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false
  });
const glow = (c, s) => {
  const p = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color: c,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false
    })
  );
  p.scale.setScalar(s);
  return p;
};
const me = {
  pos: V(...MP.start),
  vel: V(),
  yaw: 0,
  pitch: -0.05,
  gauge: 100,
  over: false,
  slots: ['rifle', 'uzi', 'shotgun', 'blade', 'nade'],
  slot: 1,
  wep: 'uzi',
  hold: 0,
  bt: 0,
  lag: 0,
  trig: 0,
  tos: null,
  wv: 0,
  cd: 0,
  cloak: 0,
  reveal: 0,
  pc: 0,
  rage: 0,
  raged: false,
  ham: null,
  chg: 0,
  spin: 0,
  back: null,
  gun: 1,
  lockT: 0,
  lockF: null,
  charging: false,
  mech: 'std',
  nk: 'frag',
  nn: 3,
  mags: {},
  sw: 0,
  ads: 0,
  stun: 0,
  guard: false,
  refill: 0,
  thr: 0,
  rel: 0,
  cool: 0,
  ground: true,
  boost: false,
  face: 0,
  legYaw: 0,
  walk: 0,
  crouch: 0,
  recoil: 0,
  mel: null,
  melCool: 0,
  kills: 0,
  air: 0
};
const spd = () => raidK(me) * MECHS[me.mech].speed * (me.rage > 0 ? 1.35 : 1) * (odOn(me) ? FLOW.run : 1),
  dspd = () =>
    raidD(me) *
    (MECHS[me.mech].dash || MECHS[me.mech].speed) *
    (me.rage > 0 ? 1.25 : 1) *
    (odOn(me) ? FLOW.run : 1) *
    (me.ground ? 1 : MECHS[me.mech].air || 1),
  tankOf = () => (MECHS[me.mech].tank || 1) * (me.wep === 'pile' ? 1.3 : 1);
