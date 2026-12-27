/* ===== 近接の派手な見せ方 =====
   当たり判定や威力(config.js の MEL)は変えず、体ごとの回転・跳び上がり・太い残光・手応えを足す。
   MOVES[武器][何発目] = {s:回る回数(左右), f:宙返りの回数, h:跳ぶ高さ, r:体の傾き, t:かかる秒, a:残光の傾きの一覧, slam:着地の衝撃} */
const MOVES = {
  blade: [
    { r: 0.35, a: [-0.5] },
    { s: 1, r: -0.3, a: [0.25] },
    { f: 1, h: 13, t: 0.42, a: [1.45], slam: 1 }
  ],
  saber: [
    { r: 0.35, a: [-0.6] },
    { r: -0.35, a: [0.6] },
    { s: 1, h: 5, a: [0.1] },
    { s: 2, h: 14, t: 0.46, a: [0.15, 1.2, -1], slam: 1 }
  ],
  dagger: [
    { s: 1, a: [0.5] },
    { s: -1, a: [-0.5] },
    { s: 2, h: 9, t: 0.4, a: [0.2, 0.9, -0.7] }
  ],
  katana: [
    { r: 0.4, h: 3, a: [-0.7] },
    { s: 1, h: 17, t: 0.5, a: [1.5, 0.1], slam: 1 }
  ],
  uchi: [
    { r: 0.4, a: [-0.7] },
    { s: 1, a: [0.1] },
    { s: 1, h: 12, t: 0.44, a: [0.9, -0.9], slam: 1 }
  ],
  bass: [
    { r: 0.4, h: 3, a: [-0.4] },
    { s: 1, h: 4, t: 0.4, a: [0, 0.2] },
    { f: 1, s: 1, h: 24, t: 0.56, a: [1.5], slam: 2 }
  ],
  spear: [
    { r: 0.2, a: [] },
    { s: 1, a: [0.1] },
    { s: 1, h: 11, t: 0.42, a: [0.3, 1.3], slam: 1 }
  ],
  saw: [{}, {}, { r: 0.2 }, {}, { r: -0.2 }, {}, { s: 1, h: 7, t: 0.4, a: [0.2, 1.2] }],
  knuckle: [{ r: 0.2 }, { r: -0.2 }, { r: 0.25 }, { r: -0.25 }, { f: 1, h: 13, t: 0.4, a: [1.4], slam: 1 }],
  /* 体術: lg=[脚(1=右 -1=左), 太ももの上げ, ひざ, 横への開き] */
  kata: [
    { r: 0.18, lg: [1, 1.75, -0.1, 0.1], a: [1.2], t: 0.26 },
    { s: 1, lg: [-1, 1.35, -0.05, 0.75], a: [0.15], t: 0.32, h: 2 },
    { s: -1, lg: [1, 1.4, -0.05, 0.8], a: [-0.2], t: 0.34, h: 5 },
    { lg: [-1, 2.55, -0.05, 0.05], a: [1.5], t: 0.32, h: 8, slam: 1 },
    { f: -1, s: 1, lg: [1, 1.9, 0, 0.15], a: [1.45, 0.4], t: 0.5, h: 19, slam: 1 }
  ],
  bash: [{ r: 0.2 }, { s: 1, h: 7, t: 0.4, a: [0.1], slam: 1 }],
  drill: [{}, {}, {}, {}, {}, { s: 2, h: 6, t: 0.4, a: [0, 0.8] }]
};
/* 太い残光。三日月を、内側ほど薄く */
const SLG = new T.RingGeometry(0.45, 1, 40, 1, 0, 3.5),
  SLASH = Array.from({ length: 10 }, () => {
    const o = new T.Mesh(
      SLG,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        fog: false,
        uniforms: { c: { value: new T.Color('#fff') }, k: { value: 0 } },
        vertexShader:
          'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        /* k: 0→1 で、端から光が走って消える */
        fragmentShader:
          'uniform vec3 c;uniform float k;varying vec2 p;void main(){float a=atan(p.y,p.x);if(a<-.2)a+=6.2832;a/=3.5;float r=(length(p)-.45)/.55;float h=smoothstep(0.,.12,k*1.5-a)*smoothstep(1.,.25,k*1.6-a);float e=pow(r,2.6)*smoothstep(1.,.94,r)*sin(clamp(a,0.,1.)*3.1416);gl_FragColor=vec4(mix(c,vec3(1.),pow(r,7.)),e*h*1.5);}'
      })
    );
    o.visible = false;
    o.renderOrder = 8;
    scene.add(o);
    return { o, t: 9 };
  });
let slN = 0;
function slashAt(m, B, tilt, size, col, i) {
  const q = SLASH[(slN = (slN + 1) % SLASH.length)];
  q.t = -i * 0.05;
  q.m = m;
  q.tilt = tilt;
  q.f = m.face;
  q.s = size;
  q.sg = i % 2 ? -1 : 1;
  q.o.material.uniforms.c.value.set(col);
}
const slA = V(1, 0, 0),
  slZ = V(0, 0, 1),
  slY = V(0, 1, 0),
  slQ = new T.Quaternion(),
  mkCol = mechK => (LAUNCH.MK[mechK === 'cuo' ? 'cus' : mechK.replace(/N$|L$|R$/, '')] || LAUNCH.MK.std).c;
function slashTick(dt) {
  for (const q of SLASH) {
    q.t += dt;
    const k = q.t / 0.3;
    q.o.visible = k >= 0 && k < 1 && !(q.m === me && FPV.live());
    if (!q.o.visible) continue;
    q.o.material.uniforms.k.value = k;
    q.o.position.copy(q.m.pos);
    q.o.position.y += 9 + (q.m.wh || 0);
    /* 三日月を前向きに寝かせてから、傾ける */
    q.o.quaternion
      .setFromAxisAngle(slY, q.f)
      .multiply(slQ.setFromAxisAngle(slZ, q.tilt * q.sg))
      .multiply(slQ.setFromAxisAngle(slA, -PI / 2))
      .multiply(slQ.setFromAxisAngle(slZ, -0.18));
    q.o.scale.set(q.s * q.sg, q.s, q.s).multiplyScalar(0.85 + k * 0.3);
  }
}
/* 姿勢に重ねる回転と跳び上がり。root は毎コマ作り直されるので、足すだけでよい */
function wazaPose(B, m, dt) {
  const ml = m.mel;
  m.wh = 0;
  if (!ml || m === hm || !B.root.visible) {
    B.wz = null;
    return;
  }
  const L = MOVES[ml.k],
    i = ml.i | 0,
    v = L && L[Math.min(i, L.length - 1)];
  if (!v || ml.swing < 0) {
    if (ml.swing < 0 && B.wz && B.wz.i !== i) B.wz = null;
    return;
  }
  /* 前からある平たい残光は使わない */
  B.arc.material.opacity = 0;
  const last = i === MEL[ml.k].hits.length - 1;
  if (!B.wz || B.wz.i !== i || B.wz.k !== ml.k) {
    B.wz = { i, k: ml.k, t: 0, sl: 0 };
    const c = m === me && odOn(me) ? '#ffb43c' : mkCol(m.mech);
    (v.a || []).forEach((a, j) => slashAt(m, B, a, MEL[ml.k].reach * (last ? 1.15 : 0.95), c, j));
    if (last) {
      (m === me ? f => f(1) : f => from(m.pos, 260, f))(n => {
        hiss('bandpass', 500, 3800, 0.4, 0.7 * n);
        tone('sawtooth', 160, 900, 0.3, 0.16 * n);
      });
    }
  }
  const w = B.wz,
    T1 = v.t || 0.3;
  w.t += dt;
  const u = clamp(w.t / T1, 0, 1),
    /* 出だしが速く、終わりで決まる */
    e = 1 - (1 - u) ** 2.4,
    r = B.root,
    h = (v.h || 0) * Math.sin(Math.min(1, u * 1.02) * PI);
  if (v.lg && B.rig) wazaKick(B, v.lg, u);
  if (v.s) r.rotateY(-v.s * PI * 2 * e);
  if (v.r) r.rotateZ(v.r * Math.sin(u * PI));
  if (v.f) {
    /* 体の真ん中(高さ9)を軸に、前へ宙返り */
    const a = -v.f * PI * 2 * e;
    r.updateMatrix();
    tmp.set(0, 9, 0).applyQuaternion(r.quaternion);
    r.rotateX(a);
    r.position.add(tmp).sub(tmp2.set(0, 9, 0).applyQuaternion(r.quaternion));
  }
  r.position.y += h;
  m.wh = h;
  if (u < 1 && (v.s || v.f) && R() < dt * 60)
    emit(
      puffs,
      tmp
        .copy(m.pos)
        .setY(m.pos.y + 4 + h + R() * 10)
        .add(rv(5)),
      rv(16),
      0.3,
      1,
      0.8,
      '#ffffff',
      mkCol(m.mech),
      0,
      2
    );
  if (v.slam && !w.sl && u > 0.82) {
    w.sl = 1;
    if (m.ground || h > 3) wazaSlam(m, v.slam);
  }
}
/* 蹴り: 片脚を振り上げ、もう片方で踏ん張る。元の姿勢は次のコマの前に戻す(B.wu) */
function wazaKick(B, [sd, th, kn, op], u) {
  const g = B.rig,
    a = sd > 0 ? g.Rr : g.L,
    b = sd > 0 ? g.L : g.Rr;
  if (!a || !b || !a.th) return;
  const U = (B.wu = B.wu || []),
    /* ひざを抱えてから、伸ばして蹴り抜き、戻す */
    k = Math.sin(clamp(u * 1.15, 0, 1) * PI) ** 0.7,
    f = clamp((u - 0.12) / 0.3, 0, 1);
  for (const o of [a.th, a.kn, a.ft, b.th, b.kn, B.torso]) {
    const q = o.quaternion.clone();
    U.push(() => o.quaternion.copy(q));
  }
  const X = V(1, 0, 0),
    Z = V(0, 0, 1),
    q0 = new T.Quaternion().setFromAxisAngle(Z, sd * op).multiply(new T.Quaternion().setFromAxisAngle(X, th)),
    q1 = new T.Quaternion().setFromAxisAngle(X, lerp(-2.0, kn, f)),
    q2 = new T.Quaternion().setFromAxisAngle(X, -0.75);
  a.th.quaternion.slerp(q0, k);
  a.kn.quaternion.slerp(q1, k);
  a.ft.quaternion.slerp(q2, k);
  b.th.quaternion.slerp(new T.Quaternion().setFromAxisAngle(X, 0.25), k * 0.6);
  b.kn.quaternion.slerp(new T.Quaternion().setFromAxisAngle(X, -0.45), k * 0.6);
  B.torso.quaternion.slerp(new T.Quaternion().setFromAxisAngle(X, -0.35), k * 0.7);
}
function wazaSlam(m, k) {
  const g = tmp.set(m.pos.x - Math.sin(m.face) * 8, m.pos.y + 0.8, m.pos.z - Math.cos(m.face) * 8).clone();
  wave(g, 20 + k * 12, mkCol(m.mech));
  if (k > 1) wave(g, 58, '#ffffff');
  for (let i = 0; i < 16 * k; i++) {
    const a = (i / (16 * k)) * PI * 2;
    emit(
      i % 3 ? puffs : bits,
      g,
      V(Math.sin(a) * 50 * k, 14 + R() * 26, Math.cos(a) * 50 * k),
      0.6,
      1.5,
      1.3,
      '#e8dcc4',
      '#8b867d',
      i % 3 ? 6 : 80,
      2.4
    );
  }
  const s = n => {
    SMP.play('plate', n, 0.8);
    SMP.play('low', 0.8 * n, 1);
    tone('sine', 95, 26, 0.45, 0.8 * n);
    hiss('lowpass', 1200, 80, 0.4, 0.8 * n);
    if (k > 1) for (const h of [82.4, 123.5, 164.8, 247]) tone('sawtooth', h, h * 0.98, 0.9, 0.16 * n);
  };
  if (m === me) {
    s(1);
    bump(0.9 * k);
  } else from(m.pos, 420, s);
}
/* 当てた時の手応え: 斬った向きの光の線と、止めの一発の長い間 */
function wazaHit(q, k, last) {
  MYS.mel++;
  const c = mkCol(me.mech);
  for (let i = 0; i < (last ? 34 : 14); i++)
    emit(bits, q, rv(last ? 130 : 80), 0.28 + R() * 0.3, 0.9 + R() * 1.1, 0, '#ffffff', i % 2 ? c : '#ffd23c', 20, 1);
  wave(q, last ? 22 : 11, c);
  const hd = ['kata', 'knuckle', 'bash', 'tackle'].includes(k) ? 'punch' : 'clang';
  SMP.play(hd, last ? 1.3 : 0.9, last ? 0.8 : 1.05);
  if (last) SMP.play('low', 1, 0.9);
  if (k === 'bass') SMP.play('bell', 1, last ? 0.7 : 1);
  if (last) {
    stop = Math.max(stop, 0.17);
    bump(1.5);
    fovK = Math.max(fovK, 1.1);
    tone('sine', 120, 28, 0.4, 0.8);
    hiss('lowpass', 3200, 160, 0.3, 0.9);
  } else {
    stop = Math.max(stop, 0.075);
    bump(0.5);
    hiss('highpass', 2600, 900, 0.12, 0.5);
  }
}
