/* ===== 近接の派手な見せ方 =====
   当たり判定や威力(config.js の MEL)は変えず、体ごとの回転・跳び上がり・太い残光・手応えを足す。
   MOVES[武器][何発目] = {s:回る回数(左右), f:宙返りの回数, h:跳ぶ高さ, r:体の傾き, t:かかる秒, a:残光の傾きの一覧, slam:着地の衝撃} */
/* 地上: 足を踏ん張り、溜めてから体ごと振り抜く。回ったり跳んだりはしない(体術だけは別)。
   p=前への倒し込み, r=横への傾き, y=腰の回り込み, d=沈む深さ, u=溜めで伸び上がる高さ */
const MOVES = {
  blade: [
    { p: 0.3, r: 0.16, y: 0.4, d: 0.5, a: [-0.5] },
    { p: 0.22, r: -0.14, y: -0.5, d: 0.55, a: [0.25] },
    { p: 0.42, y: 0.1, d: 1, u: 2.2, a: [1.45], slam: 1 }
  ],
  saber: [
    { p: 0.26, r: 0.16, y: 0.4, d: 0.4, a: [-0.6] },
    { p: 0.26, r: -0.16, y: -0.4, d: 0.4, a: [0.6] },
    { p: 0.2, y: -0.7, d: 0.6, a: [0.1] },
    { p: 0.42, y: 0.2, d: 1, u: 2, a: [1.2], slam: 1 }
  ],
  dagger: [
    { p: 0.24, r: 0.2, y: 0.5, d: 0.4, a: [0.5] },
    { p: 0.24, r: -0.2, y: -0.5, d: 0.4, a: [-0.5] },
    { p: 0.36, r: 0.2, y: 0.8, d: 0.8, a: [0.2, 0.9] }
  ],
  katana: [
    { p: 0.34, r: 0.22, y: 0.5, d: 0.8, a: [-0.7] },
    { p: 0.5, y: 0.1, d: 1.2, u: 3, a: [1.5], slam: 1 }
  ],
  uchi: [
    { p: 0.3, r: 0.2, y: 0.45, d: 0.6, a: [-0.7] },
    { p: 0.2, r: -0.12, y: -0.6, d: 0.6, a: [0.1] },
    { p: 0.44, r: 0.1, y: 0.2, d: 1, u: 2, a: [1.3], slam: 1 }
  ],
  bass: [
    { p: 0.3, r: 0.2, y: 0.5, d: 0.7, a: [-0.4] },
    { p: 0.24, r: -0.2, y: -0.7, d: 0.7, a: [0.1] },
    /* 轟のとどめだけは、跳び上がって前へ1回転 */
    { f: 1, h: 20, t: 0.56, a: [1.5], slam: 2 }
  ],
  spear: [
    { p: 0.34, y: 0.35, d: 0.5, a: [] },
    { p: 0.34, y: 0.35, d: 0.5, a: [] },
    { p: 0.5, y: 0.5, d: 0.9, a: [], slam: 1 }
  ],
  saw: [{}, {}, { r: 0.1 }, {}, { r: -0.1 }, {}, { p: 0.3, y: -0.4, d: 0.8, a: [0.2] }],
  knuckle: [
    { p: 0.26, r: 0.14, y: 0.4, d: 0.35 },
    { p: 0.26, r: -0.14, y: -0.4, d: 0.35 },
    { p: 0.3, r: 0.16, y: 0.45, d: 0.4 },
    { p: 0.3, r: -0.16, y: -0.45, d: 0.4 },
    { p: 0.44, y: 0.3, d: 1, u: 1.4, a: [1.4], slam: 1 }
  ],
  /* 体術: lg=[脚(1=右 -1=左), 太ももの上げ, ひざ, 横への開き] */
  kata: [
    { r: 0.18, lg: [1, 1.75, -0.1, 0.1], a: [1.2], t: 0.26 },
    { s: 1, lg: [-1, 1.35, -0.05, 0.75], a: [0.15], t: 0.32, h: 2 },
    { s: -1, lg: [1, 1.4, -0.05, 0.8], a: [-0.2], t: 0.34, h: 5 },
    { lg: [-1, 2.55, -0.05, 0.05], a: [1.5], t: 0.32, h: 8, slam: 1 },
    { f: -1, s: 1, lg: [1, 1.9, 0, 0.15], a: [1.45, 0.4], t: 0.5, h: 19, slam: 1 }
  ],
  bash: [
    { p: 0.3, y: 0.4, d: 0.5 },
    { p: 0.44, y: -0.5, d: 1, a: [0.1], slam: 1 }
  ],
  drill: [{}, {}, {}, {}, {}, { p: 0.4, y: 0.3, d: 0.8, a: [0] }]
};
/* 宇宙: 踏ん張る地面がないので、噴射で体ごと回して刃をぶつける。
   s=縦軸の回転, f=宙返り, c=きりもみ, t=かかる秒, r=軸の傾き。回り始めはゆっくり、当たる所で一番速い */
const MOVZ = {
  blade: [
    { s: 1, r: 0.5, t: 0.5, a: [-0.5] },
    { s: -1, r: -0.6, t: 0.5, a: [0.6] },
    { f: 1, r: 0.3, t: 0.6, a: [1.45, 1.1], slam: 1 }
  ],
  dagger: [
    { c: 1, t: 0.34, a: [0.5] },
    { c: -1, t: 0.34, a: [-0.5] },
    { s: 1, c: 1, t: 0.5, a: [0.2, 0.9, -0.7] }
  ],
  katana: [
    { s: 1, r: 0.7, t: 0.6, a: [-0.7] },
    { f: 1, t: 0.7, a: [1.5, 1.2], slam: 1 }
  ],
  spear: [
    { c: 0.5, t: 0.4, a: [] },
    { c: -0.5, t: 0.4, a: [] },
    { c: 1, t: 0.5, a: [0.3, 1.3], slam: 1 }
  ],
  knuckle: [{ r: 0.4 }, { r: -0.4 }, { c: 0.5, t: 0.3 }, { c: -0.5, t: 0.3 }, { f: 1, t: 0.5, a: [1.4], slam: 1 }],
  bash: [
    { r: 0.4, t: 0.4 },
    { s: 1, t: 0.5, a: [0.1], slam: 1 }
  ],
  bass: [
    { s: 1, r: 0.5, t: 0.5, a: [-0.4] },
    { s: -1, r: -0.4, t: 0.55, a: [0, 0.2] },
    { f: 1, t: 0.64, a: [1.5, 1.2], slam: 2 }
  ]
};
MOVZ.saber = [MOVZ.blade[0], MOVZ.blade[1], MOVZ.dagger[0], MOVZ.blade[2]];
MOVZ.uchi = MOVZ.blade;
/* 振りの時間 [溜め, 振り抜き]。重い武器ほど、長く溜めて、重く振る */
const SWT = {
    katana: [0.15, 0.1],
    bass: [0.13, 0.1],
    blade: [0.1, 0.09],
    uchi: [0.08, 0.08],
    saber: [0.07, 0.07],
    spear: [0.1, 0.07],
    bash: [0.1, 0.08],
    tackle: [0.02, 0.08],
    pile: [0.02, 0.08],
    dagger: [0.045, 0.065],
    knuckle: [0.035, 0.055],
    kata: [0.06, 0.08],
    saw: [0, 0.09],
    drill: [0, 0.09]
  },
  /* 当たる瞬間 */
  hitAtT = k => (SWT[k] || SWT.blade)[0] + (SWT[k] || SWT.blade)[1] * 0.72,
  /* 腕と体の進み具合: 溜めで少し後ろへ引き(マイナス)、一気に加速して振り抜き、行き過ぎてから止まる */
  swingE = ml => {
    if (ml.swing < 0) return 0;
    const [w, t] = SWT[ml.k] || SWT.blade;
    if (ml.swing < w) return -0.16 * Math.sin((ml.swing / w) * PI * 0.5);
    const u = (ml.swing - w) / t;
    if (u < 1) return -0.16 + 1.24 * u * u * (2.2 - 1.2 * u);
    return 1 + 0.08 * Math.exp(-(u - 1) * 1.6);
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
  /* 光は、溜めが終わって刃が走り出してから */
  q.t = -i * 0.05 - (m.mel ? (SWT[m.mel.k] || SWT.blade)[0] : 0);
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
  const zr = !!MP.zero,
    L = (zr && MOVZ[ml.k]) || MOVES[ml.k],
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
        SMP.play('swH', 0.8 * n);
      });
    }
  }
  const w = B.wz,
    T1 = v.t || 0.3;
  w.t += dt;
  const u = clamp(w.t / T1, 0, 1),
    /* 体術は出だしが速く、宇宙の回転は、ゆっくり回り始めて当たる所で一番速い */
    e = zr && MOVZ[ml.k] ? (u < 0.5 ? 2 * u * u * u + u * u : 1 - (1 - u) ** 2 * 1) : 1 - (1 - u) ** 2.4,
    r = B.root,
    h = (v.h || 0) * Math.sin(Math.min(1, u * 1.02) * PI);
  if (v.lg && B.rig) wazaKick(B, v.lg, u);
  if (v.s) r.rotateY(-v.s * PI * 2 * e);
  if (v.c) {
    /* きりもみも、体の真ん中を軸に */
    tmp.set(0, 9, 0).applyQuaternion(r.quaternion);
    r.rotateZ(v.c * PI * 2 * (Math.abs(v.c) < 1 ? Math.sin(u * PI) * 0.35 : e));
    r.position.add(tmp).sub(tmp2.set(0, 9, 0).applyQuaternion(r.quaternion));
  }
  if (v.p !== undefined) {
    /* 地上: 後ろへ溜めて、踏み込みながら前へ倒れ込み、終わりに向けて起き上がる */
    const q = swingE(ml),
      M = MEL[ml.k],
      bk = clamp((ml.swing - 0.26) / Math.max(0.1, (ml.hit ? M.rec : M.miss) - 0.26), 0, 1),
      k = (q < 0 ? q * 2.2 : q) * (1 - bk * bk * (3 - 2 * bk));
    w.b = damp(w.b === undefined ? 0 : w.b, k, 34, dt);
    r.rotateY((v.y || 0) * w.b);
    r.rotateX(-v.p * w.b);
    r.rotateZ((v.r || 0) * w.b);
    r.position.y += q < 0 ? (v.u || 0.5) * -q * 5 : 0;
    if (q > 0.4 && m.ground) m.crouch = Math.max(m.crouch, (v.d || 0) * w.b);
    if (!w.st && q > 0.35) {
      w.st = 1;
      if (m.ground) stepIn(m, v.d || 0.4);
    }
  } else if (v.r) r.rotateZ(v.r * Math.sin(u * PI));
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
  if (zr && u < 0.75 && (v.s || v.f || v.c)) spinJet(B, m, dt);
  if (v.slam && !w.sl && (v.p !== undefined ? swingE(ml) >= 0.95 : u > 0.82)) {
    w.sl = 1;
    if (!zr && (m.ground || h > 3)) wazaSlam(m, v.slam);
  }
}
/* 踏み込んだ足が地面をつかむ */
function stepIn(m, d) {
  const g = V(m.pos.x - Math.sin(m.face) * 5, m.pos.y + 0.6, m.pos.z - Math.cos(m.face) * 5);
  for (let i = 0; i < 10; i++) {
    const a = R() * PI * 2;
    emit(
      puffs,
      g,
      V(Math.sin(a) * 22, 4 + R() * 6, Math.cos(a) * 22),
      0.5 + R() * 0.3,
      1.2,
      1.6,
      MP.dust || '#c4baa8',
      '#8b867d',
      0,
      2.4
    );
  }
  const s = n => SMP.play('step', n * (0.7 + d * 0.5), 1);
  if (m === me) {
    s(1);
    bump(0.25 + d * 0.3);
  } else from(m.pos, 260, s);
}
/* 宇宙で体を回す噴射: 肩と腰から、回る向きの反対へ */
function spinJet(B, m, dt) {
  if (R() > dt * 90) return;
  B.root.updateMatrixWorld();
  for (const x of [-5, 5]) {
    const p = B.root.localToWorld(V(x, x > 0 ? 13 : 6, 0)),
      d = V(0, 0, x > 0 ? 1 : -1).applyQuaternion(B.root.quaternion);
    emit(puffs, p, d.multiplyScalar(46).add(rv(6)), 0.24, 1.1, 0.6, '#eafaff', '#5fb8ff', 0, 2);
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
    SMP.play('land', n * 0.9);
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
  const hd = ['kata', 'knuckle', 'bash', 'tackle'].includes(k);
  SMP.play(hd ? 'fist' : 'cut', last ? 1 : 0.9, last ? 0.9 : 1);
  if (last || MEL[k].hits[0].d > 20) SMP.play('kill', hd ? 0.7 : 1);
  if (k === 'bass') SMP.play('bell', 1, last ? 0.7 : 1);
  if (last) {
    stop = Math.max(stop, 0.19);
    bump(1.5);
    fovK = Math.max(fovK, 1.1);
  } else {
    stop = Math.max(stop, 0.1);
    bump(0.5);
  }
}
