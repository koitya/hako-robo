/* ===== 素骨の C: EMP =====
   短く溜めてから、残りのエネルギーを全部使って電磁波を放つ。壁は通り抜ける。
   当たった相手は、エネルギーが空、シールドが消え、少しの間は能力(CとE)が使えない。耐久は減らない。
   m.ec=溜めの残り秒、m.jam=能力が使えない残り秒。当たったかは部屋主(online.js の judge)が決める */
const EMP = { r: 70, cool: 18, need: 35, wind: 0.4, jam: 3 };
const EMPO = [0, 1].map(() => {
  const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
      blending: T.AdditiveBlending,
      uniforms: { a: { value: 0 } },
      vertexShader:
        'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'uniform float a;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(mix(vec3(.2,.5,1.),vec3(.8,.96,1.),f),a*(.1+f));}'
    }),
    o = new T.Mesh(new T.SphereGeometry(1, 40, 24), m);
  o.visible = false;
  o.renderOrder = 9;
  scene.add(o);
  return { o, m, t: 9 };
});
function empWave(m, own) {
  const q = EMPO[own ? 0 : 1],
    p = m.pos.clone().setY(m.pos.y + 9);
  q.t = 0;
  q.o.position.copy(p);
  wave(p.clone().setY(m.pos.y + 1), EMP.r * 0.9, '#8fd4ff');
  for (let i = 0; i < 40; i++) {
    const d = rv(1).normalize();
    emit(
      bits,
      tmp.copy(p).addScaledVector(d, 6),
      d.clone().multiplyScalar(110 + R() * 60),
      0.5,
      0.8,
      0,
      '#ffffff',
      '#5fb4ff',
      0
    );
  }
  const s = v => {
    tone('sawtooth', 1900, 40, 0.55, 0.36 * v);
    tone('sine', 70, 28, 0.6, 0.6 * v);
    hiss('bandpass', 5200, 260, 0.6, 0.8 * v);
  };
  if (own) {
    s(1);
    bump(0.9);
  } else from(m.pos, 420, s);
}
/* 腕や胴にまとわりつく火花 */
function empSpark(m, dt, k) {
  if (R() < dt * k)
    emit(
      bits,
      tmp.set(m.pos.x, m.pos.y + 3 + R() * 14, m.pos.z).add(rv(4)),
      rv(22),
      0.22,
      0.6,
      0,
      '#ffffff',
      '#7fc8ff',
      0
    );
}
function empDraw(dt) {
  for (const q of EMPO) {
    if (q.t > 0.7) {
      q.o.visible = false;
      continue;
    }
    q.t += dt;
    const u = Math.min(1, q.t / 0.32);
    q.o.visible = true;
    q.o.scale.setScalar(Math.max(1, EMP.r * (1 - (1 - u) * (1 - u))));
    q.m.uniforms.a.value = (calm ? 0.5 : 1) * clamp(1 - (q.t - 0.2) / 0.5, 0, 1);
  }
  for (const m of [me, ri]) {
    if (m.jam > 0 && !m.dead) empSpark(m, dt, 40);
    if (m === ri) ri.jam = Math.max(0, (ri.jam || 0) - dt);
  }
  document.body.classList.toggle('jam', me.jam > 0 && playing && !calm);
}
/* 能力が使えない間は、CとEを押していないことにする。各能力より先に呼ぶ */
function jamTick(dt) {
  if (!(me.jam > 0)) return;
  me.jam = me.dead ? 0 : me.jam - dt;
  if ((key.KeyC || key.KeyE) && !me.jn) tone('square', 160, 90, 0.12, 0.14);
  me.jn = key.KeyC || key.KeyE;
  key.KeyC = key.KeyE = false;
}
function empSkill(dt, lk) {
  me.epc = Math.max(0, (me.epc || 0) - dt);
  const c = !!key.KeyC,
    hit = c && !me.ke && !lk;
  me.ke = c;
  if (!MECHS[me.mech].emp || me.dead || me.stun > 0) {
    me.ec = 0;
    return;
  }
  if (me.ec > 0) {
    empSpark(me, dt, 160);
    me.ec -= dt;
    if (me.ec <= 0) {
      me.gauge = 0;
      me.epc = EMP.cool;
      if (net.on) claim('emp', 1);
      else empWave(me, true);
    }
    return;
  }
  if (!hit) return;
  if (me.epc > 0 || me.gauge < EMP.need || me.over) {
    tone('square', 200, 150, 0.1, 0.12);
    return;
  }
  me.ec = EMP.wind;
  tone('sawtooth', 120, 1500, EMP.wind, 0.24);
}
/* 部屋主の判定。使った人の場所から広がり、範囲の中の相手に効く */
function empJudge(by, to) {
  if (!(MECHS[ref.mech[by]] || {}).emp) return;
  const P = [me, ri],
    hit = P[0].pos.distanceTo(P[1].pos) < EMP.r;
  let ba = 0;
  if (hit) {
    if (ref.bar[to] > 0) ba = 2;
    ref.bar[to] = 0;
    barAt[to] = performance.now();
  }
  share({ to, emp: hit ? 2 : 1, ba, d: [0, 1, 0] });
}
/* 2人の画面で起きること。mine=受ける側が自分か */
function empHit(e, mine) {
  empWave(mine ? ri : me, !mine);
  if (e.emp !== 2) return;
  const m = mine ? me : ri;
  if (e.ba) barFx(m, mine, true);
  m.jam = EMP.jam;
  AB[mine ? 0 : 1].z = EMP.jam;
  if (mine) {
    me.gauge = 0;
    me.over = true;
    me.hid = 0;
    me.wire = null;
    me.tv = 0;
    me.mk = 0;
    if (me.fm) hayaEnd(EMP.jam);
    flashMsg = 'EMP! 能力が使えない';
    bump(1);
  } else {
    flashMsg = 'EMP 命中!';
    hitT = 0.4;
  }
  flashT = performance.now();
}
