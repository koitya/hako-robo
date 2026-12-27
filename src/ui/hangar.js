/* ===== 倉庫 =====
   全部の機体が、外を向いて大きな円に並ぶ。円ごと回して、手前に来た機体を選ぶ。
   手前の1機だけが本物(動く)。ほかは、そのポーズを1つのメッシュに固めた置物(ringSnap)なので軽い */
const hg = new T.Scene();
hg.background = new T.Color('#0c121d');
hg.fog = new T.Fog('#0c121d', 46, 178);
const hcam = new T.PerspectiveCamera(40, 1, 0.5, 400);
const hm = {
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
  ground: true,
  boost: false,
  jet: false,
  wep: 'bounce',
  mech: 'std',
  stun: 0,
  thr: 0,
  guard: false,
  sw: 0,
  rel: 0,
  ads: 0,
  ham: null,
  chg: 0
};
/* 足元の作業員 */
const HFOLK = [
  [-9.5, -7, '#e8782c'],
  [-12.5, -3, '#e8ecf4'],
  [11, -8, '#4a86c8'],
  [14, -4.5, '#e8782c']
].map(([x, z, c]) => {
  const f = folkMake(c);
  f.g.position.set(x, 0.06, z);
  f.g.rotation.y = Math.atan2(-x, -z) + PI + 0.5;
  hg.add(f.g);
  return f;
});
{
  const f = folkMake('#e0913a', true);
  f.g.position.set(7.5, 0.06, -11);
  f.g.rotation.y = 0.6;
  hg.add(f.g);
  /* 猫は、たまにしか来ない */
  f.rare = Math.random() < 0.35;
  HFOLK.push(f);
}
let hEye = 1,
  hT = 0,
  hFlash = 9,
  hSpin = 0,
  hTurn = 0,
  hLook = V(0, 9, 0),
  hPos = V(0, 14, -52),
  drag = null,
  deciding = false;
const flare = glow('#8ffcff', 1),
  flareW = glow('#ffffff', 1),
  eyeL = new T.PointLight('#7ffff0', 0, 60, 1.6);
hg.add(flare, flareW, eyeL);
flare.visible = flareW.visible = false;
/* ----- 円 ----- */
const RINGK = Object.keys(MECHS).filter(k => k !== 'cuo' && !hidM(k)),
  RSTEP = (PI * 2) / RINGK.length,
  RR = (RINGK.length * 21) / (PI * 2),
  ring = new T.Group(),
  SNAP = {};
/* garA=今の回転、garT=行き先(機体の番号×RSTEP。何周しても近い方へ回る) */
let garW = 0,
  garA = 0,
  garT = 0,
  garN = 0;
ring.position.z = RR;
hg.add(ring);
const markC = k => LAUNCH.MK[k].c;
{
  /* 床: 暗い円盤に、機体の並ぶ帯と細い線だけ */
  const flat = (a, b, y, c, n = 160, m = null) => {
    const o = new T.Mesh(
      new T.RingGeometry(a, b, n).rotateX(-PI / 2),
      m || new T.MeshBasicMaterial({ color: c, fog: true })
    );
    o.position.set(0, y, RR);
    hg.add(o);
    return o;
  };
  const fl = flat(0.1, RR + 90, 0, '', 96, new T.MeshLambertMaterial({ color: '#1b2536' }));
  fl.receiveShadow = true;
  const bd = flat(RR - 11.5, RR + 11.5, 0.04, '', 200, new T.MeshLambertMaterial({ color: '#26324a' }));
  bd.receiveShadow = true;
  flat(RR + 11.5, RR + 11.9, 0.07, '#7f93b8');
  flat(RR - 11.9, RR - 11.5, 0.07, '#4d5d7d');
  flat(RR + 27, RR + 27.2, 0.05, '#33415c');
  flat(RR - 27.2, RR - 27, 0.05, '#33415c');
  /* 天井の円い灯り */
  for (const [r, w, c] of [
    [RR, 1.1, '#cfe2ff'],
    [RR + 34, 0.5, '#5b7bb0'],
    [RR - 26, 0.5, '#5b7bb0']
  ]) {
    const o = new T.Mesh(new T.RingGeometry(r - w, r + w, 160).rotateX(PI / 2), new T.MeshBasicMaterial({ color: c }));
    o.position.set(0, 46, RR);
    hg.add(o);
  }
  /* 奥の壁の、縦に細い灯り */
  const L = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * PI * 2,
      r = RR + 62;
    L.push([
      i % 5 ? 0.35 : 1.1,
      i % 5 ? 26 : 44,
      0.4,
      Math.sin(a) * r,
      i % 5 ? 20 : 24,
      RR - Math.cos(a) * r,
      i % 5 ? '#24324c' : '#3f5a86'
    ]);
  }
  hg.add(new T.Mesh(boxes(L), new T.MeshBasicMaterial({ vertexColors: true })));
  /* 円といっしょに回る、機体ごとの足元の印 */
  RINGK.forEach((k, i) => {
    /* 画面の右へ行くほど番号が大きい */
    const a = -i * RSTEP,
      g = new T.Group(),
      m = new T.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false }),
      r = new T.Mesh(new T.RingGeometry(9.2, 9.6, 72).rotateX(-PI / 2), m),
      s = new T.Mesh(
        new T.CircleGeometry(8.4, 40).rotateX(-PI / 2),
        new T.MeshBasicMaterial({ color: '#04070d', transparent: true, opacity: 0.45, depthWrite: false })
      );
    r.position.y = 0.1;
    s.position.y = 0.08;
    g.add(s, r);
    g.position.set(Math.sin(a) * RR, 0, -Math.cos(a) * RR);
    g.rotation.y = -a;
    g.userData.m = m;
    ring.add(g);
    SNAP[k] = { g, o: null };
  });
  hg.add(new T.HemisphereLight('#c3d3f5', '#2a3044', 1.55));
  const k = new T.SpotLight('#fff3de', 5600, 130, 0.5, 0.55, 1.75);
  k.position.set(-20, 46, -34);
  k.target.position.set(0, 8, 0);
  k.castShadow = true;
  k.shadow.mapSize.set(1024, 1024);
  k.shadow.bias = -0.0008;
  k.shadow.normalBias = 0.3;
  hg.add(k, k.target);
  const a = new T.PointLight('#ffb27a', 420, 70, 1.7),
    c = new T.PointLight('#7fc4ff', 1500, 80, 1.7);
  a.position.set(-22, 14, 14);
  c.position.set(20, 24, 16);
  hg.add(a, c);
}
/* 機体の後ろに浮かぶ、大きなマーク。破片が1枚ずつ飛んできて、かちっとはまる */
const holo = new T.Group();
holo.position.set(0, 15, 17);
holo.rotation.y = PI;
hg.add(holo);
let holoT = 0;
function holoSet(k) {
  for (const o of holo.children) o.geometry.dispose();
  holo.clear();
  holoT = 0;
  const M = LAUNCH.MK[k];
  M.p.forEach((p, i) => {
    const s = new T.Shape(p.map(([x, y]) => new T.Vector2(x * 13, -y * 13))),
      o = new T.Mesh(
        new T.ShapeGeometry(s),
        new T.MeshBasicMaterial({
          color: M.c,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: T.DoubleSide,
          fog: false
        })
      ),
      c = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
    o.userData = { i, x: c[0], y: -c[1] };
    holo.add(o);
  });
}
/* 今の見た目を、1つのメッシュに固める */
const snapM = [() => RIG.X.mats.curve, () => (snapM.l = snapM.l || new T.MeshBasicMaterial({ vertexColors: true }))];
function flatten(root) {
  const L = [0, 1].map(() => ({ p: [], n: [], c: [], u: [] })),
    v = V(),
    a = V(),
    b = V(),
    c = V(),
    N3 = new T.Matrix3(),
    inv = new T.Matrix4().makeRotationY(hm.yaw).setPosition(hm.pos).invert(),
    M = new T.Matrix4();
  root.updateMatrixWorld(true);
  const walk = o => {
    if (!o.visible) return;
    const g = o.isMesh && o.geometry,
      m = o.material;
    if (g && m && !m.transparent && m.blending === T.NormalBlending && m.visible && g.attributes.position) {
      const q = L[m.isMeshBasicMaterial ? 1 : 0],
        P = g.attributes.position,
        C = m.vertexColors && g.attributes.color,
        N = g.attributes.normal,
        U = m.map === RIG.X.mats.curve.map && g.attributes.uv,
        I = g.index,
        n = I ? I.count : P.count,
        fl = m.flatShading || !N;
      M.multiplyMatrices(inv, o.matrixWorld);
      N3.getNormalMatrix(M);
      for (let i = 0; i + 2 < n; i += 3) {
        const t = [0, 1, 2].map(e => (I ? I.getX(i + e) : i + e));
        if (fl) {
          a.fromBufferAttribute(P, t[0]).applyMatrix4(M);
          b.fromBufferAttribute(P, t[1]).applyMatrix4(M).sub(a);
          c.fromBufferAttribute(P, t[2]).applyMatrix4(M).sub(a);
          b.cross(c).normalize();
          if (M.determinant() < 0) b.negate();
        }
        for (const e of t) {
          v.fromBufferAttribute(P, e).applyMatrix4(M);
          q.p.push(v.x, v.y, v.z);
          if (fl) v.copy(b);
          else v.fromBufferAttribute(N, e).applyMatrix3(N3).normalize();
          q.n.push(v.x * 127, v.y * 127, v.z * 127, 0);
          q.c.push(
            (C ? C.getX(e) : 1) * m.color.r * 255,
            (C ? C.getY(e) : 1) * m.color.g * 255,
            (C ? C.getZ(e) : 1) * m.color.b * 255,
            255
          );
          q.u.push(U ? U.getX(e) : 0.02, U ? U.getY(e) : 0.02);
        }
      }
    }
    for (const q of o.children) walk(q);
  };
  walk(root);
  const G = new T.Group();
  L.forEach((q, i) => {
    if (!q.p.length) return;
    thin(q);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(q.p), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(q.n), 4, true));
    g.setAttribute(
      'color',
      new T.BufferAttribute(new Uint8ClampedArray(q.c.map(x => Math.min(255, Math.sqrt(x / 255) * 255))), 4, true)
    );
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(q.u), 2));
    G.add(new T.Mesh(g, i ? snapM[1]() : snapMat()));
  });
  return G;
}
/* 遠目に見る置物なので、位置を約0.12の升目へ寄せ、つぶれた三角形を捨てる */
function thin(q) {
  const p = q.p,
    z = 0.12,
    g = v => Math.round(v / z);
  let n = 0;
  for (let i = 0; i < p.length; i += 9) {
    const a = [g(p[i]), g(p[i + 1]), g(p[i + 2])],
      b = [g(p[i + 3]), g(p[i + 4]), g(p[i + 5])],
      c = [g(p[i + 6]), g(p[i + 7]), g(p[i + 8])],
      eq = (x, y) => x[0] === y[0] && x[1] === y[1] && x[2] === y[2];
    if (eq(a, b) || eq(b, c) || eq(a, c)) continue;
    const t = i / 9;
    [...a, ...b, ...c].forEach((v, e) => (p[n * 9 + e] = v * z));
    for (let e = 0; e < 12; e++) {
      q.n[n * 12 + e] = q.n[t * 12 + e];
      q.c[n * 12 + e] = q.c[t * 12 + e];
    }
    for (let e = 0; e < 6; e++) q.u[n * 6 + e] = q.u[t * 6 + e];
    n++;
  }
  p.length = n * 9;
  q.n.length = q.c.length = n * 12;
  q.u.length = n * 6;
}
/* 色は8ビットに詰めるため平方根で持ち、描く時に2乗で戻す */
function snapMat() {
  if (snapM.c) return snapM.c;
  const m = (snapM.c = RIG.X.mats.curve.clone());
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace(
      '#include <color_vertex>',
      '#include <color_vertex>\n vColor.rgb*=vColor.rgb;'
    );
  };
  return m;
}
function ringPut(k, o) {
  const s = SNAP[k];
  if (s.o) {
    s.g.remove(s.o);
    for (const m of s.o.children) m.geometry.dispose();
  }
  s.o = o;
  if (k === 'cus') s.key = JSON.stringify(CUS.mine());
  o.visible = k !== kit.mech || !hangar();
  s.g.add(o);
}
/* 手前の機体を固めて、円の置物にする */
const ringKeep = () => my.mech === hm.mech && ringPut(hm.mech, flatten(my.root));
/* まだ置物がない機体を1つ作る */
let ringB = null;
function ringMake() {
  /* 今の機体に近い所から作る */
  const n = RINGK.length,
    c = ringIdx(kit.mech),
    d = q => Math.min((ringIdx(q) - c + n) % n, (c - ringIdx(q) + n) % n),
    k = RINGK.filter(q => !SNAP[q].o && q !== kit.mech).sort((x, y) => d(x) - d(y))[0];
  if (!k) return false;
  /* 手前に立っている機体(my)を使い回すと、作るたびに姿勢がガクガクする。置物づくり専用の体を使う */
  if (!ringB) {
    ringB = makeBot('#f4ead8', '#1f8a86', '#ffc83d', '#39415a', '#7d8499', '#aefff2', '#7ffff0', 0);
    scene.remove(ringB.root, ringB.ham);
  }
  const q0 = { ...hm };
  Object.assign(hm, { mech: k, wep: handM(k), yaw: 0, face: 0, sl: 'right', ads: 0, sw: 0, bare: false });
  hm.pos = V();
  try {
    if (k === 'cus') ringB.setMech('cus', CUS.mine());
    ringB.root.visible = true;
    for (let i = 0; i < 40; i++) pose(ringB, hm, 1 / 20, false, 0, 0);
    ringPut(k, flatten(ringB.root));
  } finally {
    Object.assign(hm, q0);
  }
  return true;
}
/* タイトルや倉庫にいる間に、少しずつ作っておく */
setInterval(() => {
  if (typeof LAUNCH === 'undefined' || playing || LAUNCH.on || deciding || document.hidden) return;
  if (!['title', 'sel', 'match', 'mech'].includes(scr) || Math.abs(garT - garA) > 0.01 || drag !== null) return;
  /* タイトルにいる間に手早く終わらせる。倉庫では、手が止まっている時だけ */
  if (scr === 'mech' && (hT < 0.8 || performance.now() - garW < 700)) return;
  ringMake();
}, 110);
const ringIdx = k => RINGK.indexOf(k);
/* k の機体が手前に来るように回す(近い方へ) */
function ringTo(k, now) {
  const t = ringIdx(k) * RSTEP;
  garT = t + Math.round((garT - t) / (PI * 2)) * PI * 2;
  if (now) garA = garT;
}
function enterHangar(v) {
  /* 出撃の途中で抜けてきた時は、演出を片付けて、点検の姿勢(片手持ち)を残さない */
  LAUNCH.stop();
  Object.assign(hm, { side: 0, crouch: 0, recoil: 0, rel: 0, guard: false });
  hm.pos.set(0, 0, 0);
  hT = 0;
  hFlash = 9;
  deciding = false;
  $('mok').disabled = $('aok').disabled = false;
  $('aback').hidden = net.on;
  hEye = v === 'mech' ? 0.12 : 1;
  my.root.visible = true;
  hm.mech = kit.mech;
  hm.wep = v === 'mech' ? handM(kit.mech) : kit.far;
  hm.sl = 'right';
  hm.ads = 0;
  hm.bare = false;
  hTurn = 0;
  ringTo(kit.mech, true);
  if (v === 'mech') {
    garA = garT - RSTEP * 2.4;
    hPos.set(5, 20, -62);
  }
  holoSet(kit.mech);
  if (kit.mech === 'cus') {
    hm.wep = MECHS.cus.gun;
    if (v === 'arm') {
      armSel = 'far';
      CUI.hold('arm');
    }
  }
  if (v === 'arm') armOpen();
  if (v === 'cus') {
    hEye = 1;
    CUI.open();
  }
  drawPick();
}
/* 決定: 目が光って起動 */
function eyeOn() {
  hFlash = 0;
  hEye = 1;
  tone('sine', 180, 1900, 0.42, 0.22);
  setTimeout(() => {
    tone('triangle', 2400, 1700, 0.7, 0.25);
    tone('sine', 70, 50, 0.8, 0.5);
    hiss('bandpass', 900, 3000, 0.35, 0.25);
  }, 330);
}
/* ドラッグは手前の機体の向き、ホイールは円 */
addEventListener('mousedown', e => {
  if (hangar() && (e.target === $('menu') || e.target.tagName === 'SECTION' || e.target.classList.contains('free')))
    drag = e.clientX;
});
addEventListener('mousemove', e => {
  if (drag !== null) {
    garW = performance.now();
    hTurn += (e.clientX - drag) * 0.009;
    drag = e.clientX;
  }
});
addEventListener('mouseup', () => (drag = null));
addEventListener(
  'wheel',
  e => {
    if (scr !== 'mech' || deciding) return;
    const n = performance.now();
    if (Math.abs(e.deltaY) < 4 || n - garW < 90) return;
    garW = n;
    stepMech(e.deltaY > 0 ? 1 : -1);
  },
  { passive: true }
);
function hangarTick(dt) {
  hT += dt;
  time += dt;
  hFlash += dt;
  /* 円: 勢いよく回って、行き先でぴたっと止まる */
  const d0 = garT - garA,
    w = Math.sign(d0) * Math.min(Math.abs(d0), dt * Math.max(0.5, Math.abs(d0) * 8.5));
  garA += w;
  ring.rotation.y = -garA;
  const near = Math.round(garA / RSTEP);
  if (near !== garN) {
    if (scr === 'mech' && Math.abs(d0) > 0.02) tone('square', 1500, 900, 0.02, 0.05);
    garN = near;
  }
  const a = garA - ringIdx(hm.mech) * RSTEP;
  hm.pos.set(Math.sin(a) * RR, 0, RR - Math.cos(a) * RR);
  if (drag === null && hTurn) hTurn = damp(hTurn, 0, 1.1, dt);
  const own = scr === 'cus' ? CUI.yaw() : scr === 'mech' ? 0.3 : 0.42;
  hSpin = damp(hSpin, own, 5, dt);
  hm.yaw = hm.face = hSpin + hTurn - a;
  hm.sw -= dt;
  pose(my, hm, dt, false, 0, 0);
  if (scr === 'cus') CUI.tick();
  my.root.visible = true;
  for (const k of RINGK) {
    const s = SNAP[k],
      on = k === hm.mech;
    /* 描くのは手前の数機だけ。奥の機体は霧の中で見えない */
    if (s.o) s.o.visible = !on && scr === 'mech' && Math.cos(ringIdx(k) * RSTEP - garA) > 0.42;
    s.g.userData.m.color.set(on ? markC(k) : '#5d7096');
    s.g.userData.m.opacity = on ? 0.95 : 0.35;
  }
  /* 作業員: 決定した時は大喜び。機体を替えると、驚いて跳ぶ */
  for (const f of HFOLK) {
    f.g.visible = scr !== 'cus' && f.rare !== false;
    if (HFOLK.k !== hm.mech) folkJump(f, 8);
    folkTick(f, dt, hFlash < 2.4 ? 2 : 0);
  }
  HFOLK.k = hm.mech;
  /* マーク */
  holoT += dt;
  holo.visible = scr !== 'cus';
  for (const o of holo.children) {
    const u = o.userData,
      t = clamp((holoT - 0.12 - u.i * 0.06) / 0.3, 0, 1),
      e = calm ? 0 : Math.pow(1 - t, 3) * 9;
    o.position.set(u.x * e, u.y * e, 0);
    o.material.opacity = t * (0.12 + 0.5 * Math.max(0, 1 - (holoT - 0.42 - u.i * 0.06) * 3.2) * (t === 1 ? 1 : 0.4));
  }
  /* 左の文字のぶん、機体を右へ寄せる */
  const sx = innerWidth < 900 ? 0 : 5,
    arm = scr === 'arm',
    big = ['heavy', 'quad', 'cus', 'dango'].includes(kit.mech) ? 3 : 0,
    P = arm ? V(-7, 12.5, -31) : scr === 'cus' ? V(-3, 8, -46) : V(sx, 14 + big * 0.3, -52 - big),
    K = arm ? V(4.7, 10, 0) : scr === 'cus' ? V(innerWidth < 900 ? 2 : 7.5, 10.2, 0) : V(sx, 7.4, 0);
  if (hFlash < 1.5 && scr === 'mech') {
    P.lerp(V(-2, 15.5, -19), 0.55);
    K.lerp(V(0, 14.6, 0), 0.7);
  }
  hPos.lerp(P, 1 - Math.exp(-4.2 * dt));
  hLook.lerp(K, 1 - Math.exp(-4.2 * dt));
  hcam.position.copy(hPos);
  hcam.position.x += Math.sin(hT * 0.4) * 0.4;
  hcam.aspect = innerWidth / innerHeight;
  hcam.fov = hcam.aspect < 1 ? 58 : 38;
  hcam.updateProjectionMatrix();
  hcam.lookAt(hLook);
  /* 目の光: じわっと点いて、横に伸びる閃光 */
  const f = hFlash,
    on = f < 1.5;
  let g = 0;
  if (on) g = f < 0.33 ? (f / 0.33) * 0.35 : Math.exp(-(f - 0.33) * 2.6);
  if (on && f > 0.3 && f < 0.4) g = 1.15;
  (my.eye.userData.m0 || my.eye.material).color
    .set(my.eye.userData.c)
    .multiplyScalar(on ? (f < 0.3 ? 0.2 + f * 2 : 1 + g) : hEye);
  const e = my.eye.getWorldPosition(tmp),
    d = tmp2.copy(hcam.position).sub(e).normalize();
  for (const q of [flare, flareW]) {
    q.position.copy(e).addScaledVector(d, 1.6);
    q.visible = g > 0.02;
  }
  flare.scale.set(calm ? 8 : 6 + g * 40, 0.7 + g * 2, 1);
  flareW.scale.set(2 + g * 5.5, 1.4 + g * 3, 1);
  flare.material.opacity = Math.min(1, g * 1.1);
  flareW.material.opacity = Math.min(1, g);
  eyeL.position.copy(e).addScaledVector(d, 4);
  eyeL.intensity = calm ? g * 30 : g * 110;
}
