/* ===== カスタム機の特殊能力チップ(E) =====
   夜釉も、E でワイヤーを使う(MECHS の wire)。ワイヤーを持つ機体は、左腕に射出機(winch)が付く。
   wire=壁に撃ち込んで振り子で飛ぶ / decoy=自分そっくりの残像を走らせる / pull=相手を手前へ引き寄せる */
const CH = {
  wire: { reach: 230, reel: 52, max: 4, cool: 1.2 },
  decoy: { time: 5.5, cool: 15, v: 54 },
  pull: { reach: 75, cool: 9, miss: 2.5 }
};
const nope = () => tone('square', 200, 150, 0.1, 0.12);
function chipSkill(dt, lk) {
  me.xcd = Math.max(0, (me.xcd || 0) - dt);
  const W = MECHS[me.mech].wire,
    x = !!key.KeyE && !lk && !(W && me.jam > 0),
    hit = x && !me.kx;
  me.kx = x;
  const c = me.cs ? me.chip : W ? 'wire' : null;
  if (me.wire && (c !== 'wire' || !x || me.mel || me.wire.t > CH.wire.max)) wireOff();
  if (!c || !hit) return;
  if (me.xcd > 0) return nope();
  if (c === 'wire' && HV()) {
    flashMsg = '陸戦ではワイヤーを使えない';
    flashT = performance.now();
    return nope();
  }
  if (c === 'wire') {
    const o = cam.position,
      l = cast(o, camDir, 420),
      p = o.clone().addScaledVector(camDir, l),
      d = p.distanceTo(tmp.copy(me.pos).setY(me.pos.y + 11));
    if (l >= 419 || d > CH.wire.reach || d < 12) {
      flashMsg = d < 12 ? '近すぎる' : '届かない';
      flashT = performance.now();
      return nope();
    }
    me.wire = { p, L: d, t: 0 };
    me.wr = null;
    me.xcd = CH.wire.cool;
    if (me.ground) {
      me.ground = false;
      me.vel.y = Math.max(me.vel.y, 26);
    }
    hiss('highpass', 5200, 1600, 0.22, 0.4);
    tone('square', 1500, 320, 0.12, 0.2);
    setTimeout(() => tone('triangle', 260, 90, 0.16, 0.35), 90);
    for (let i = 0; i < 10; i++) emit(bits, p, rv(50), 0.4, 0.6, 0, '#ffe9a8', '#ff7a3c', 40);
  } else if (c === 'decoy') {
    me.xcd = CH.decoy.cool;
    decoyOn(true, me.pos, me.yaw);
    send({ t: 'y', k: 'd', p: me.pos.toArray(), y: me.yaw });
    if (COM.on) COM.fool = CH.decoy.time;
    hiss('bandpass', 700, 3200, 0.35, 0.3);
    tone('sine', 300, 1200, 0.25, 0.16);
  } else {
    const a = tmp
        .copy(ri.pos)
        .setY(ri.pos.y + 9)
        .sub(cam.position),
      l = a.length(),
      d = ri.pos.distanceTo(me.pos),
      ok =
        net.on &&
        ri.alive &&
        d < CH.pull.reach &&
        a.normalize().angleTo(camDir) < 0.05 + 4 / l &&
        cast(cam.position, a, l) > l - 9,
      e = ok
        ? ri.pos.clone().setY(ri.pos.y + 9)
        : cam.position.clone().addScaledVector(camDir, Math.min(cast(cam.position, camDir, 80), 80));
    me.xcd = ok ? CH.pull.cool : CH.pull.miss;
    ropeFx(0, e);
    send({ t: 'y', k: 'p', p: e.toArray() });
    hiss('highpass', 4800, 1500, 0.2, 0.4);
    tone('square', 1300, 260, 0.14, 0.2);
    if (ok) {
      spark(ri, e);
      claim('pull', clamp(d / CH.pull.reach, 0.2, 1), ri.pos.clone().sub(me.pos).normalize());
    }
  }
}
function wireOff() {
  if (!me.wire) return;
  me.wire = null;
  me.xcd = CH.wire.cool;
  /* 離した時に少し持ち上げて、壁走りや次の1本へつなぎやすくする */
  if (!me.dead && !me.ground) me.vel.y += 14;
  tone('triangle', 420, 700, 0.1, 0.16);
}
/* 縄の長さより遠くへは行けない。長さは少しずつ縮む。移動の計算の直前に呼ぶ */
function wirePull(dt, p, v) {
  const w = me.wire;
  if (!w) return;
  if (me.dead || me.stun > 0) return wireOff();
  w.t += dt;
  w.L = Math.max(13, w.L - CH.wire.reel * dt);
  const n = w.p.clone().sub(tmp.set(p.x, p.y + 11, p.z)),
    d = n.length();
  n.divideScalar(d || 1);
  if (d < 14) return wireOff();
  /* つながっている間は軽くなり、地面を引きずられずに浮く */
  v.y += TUNE.gravity * 0.6 * dt;
  /* 見ている方へこぐ */
  v.x -= Math.sin(me.yaw) * 46 * dt;
  v.z -= Math.cos(me.yaw) * 46 * dt;
  if (d > w.L) {
    const r = v.dot(n),
      q = Math.min(95, 14 + (d - w.L) * 9);
    if (r < q) v.addScaledVector(n, (q - r) * Math.min(1, dt * 16));
  }
  v.clampLength(0, 175);
}
/* ===== ワイヤーの射出機 =====
   左の前腕の外側に付く、巻き取り機と三つ爪。縄が出ている間は爪が消え、巻き取り機が回る。
   前腕の太さは機体ごとに違うので、付ける時に測る。機体を組み直したら付け直す */
const hasWire = m =>
  isC(m.mech) ? ((m.mech === 'cus' ? CUS.mine() : theirs.b) || {}).chip === 'wire' : !!(MECHS[m.mech] || {}).wire;
const winM = {
  a: new T.MeshStandardMaterial({ color: '#2b3038', roughness: 0.6, metalness: 0.35 }),
  b: new T.MeshStandardMaterial({ color: '#8b939c', roughness: 0.4, metalness: 0.6 }),
  c: new T.MeshStandardMaterial({ color: '#d98a2b', roughness: 0.6 })
};
function winchMake() {
  const g = new T.Group(),
    dr = new T.Group(),
    cl = new T.Group(),
    tip = new T.Object3D(),
    put = (p, geo, m, x, y, z, rx = 0, rz = 0) => {
      const o = new T.Mesh(geo, winM[m]);
      o.position.set(x, y, z);
      o.rotation.set(rx, 0, rz);
      o.castShadow = true;
      geo.userData.keep = 1;
      p.add(o);
      return o;
    };
  /* 外側が +x、手の先が -y。土台、巻き取り機、筒、爪 */
  put(g, new T.BoxGeometry(0.34, 2.3, 1.15), 'a', 0.1, 0, 0);
  for (const y of [0.95, -0.95]) put(g, new T.BoxGeometry(0.42, 0.22, 1.3), 'c', 0.12, y, 0);
  dr.position.set(0.55, 0.35, 0);
  g.add(dr);
  put(dr, new T.CylinderGeometry(0.5, 0.5, 0.5, 16), 'b', 0, 0, 0, 0, PI / 2);
  for (const x of [-0.27, 0.27]) put(dr, new T.CylinderGeometry(0.66, 0.66, 0.1, 18), 'a', x, 0, 0, 0, PI / 2);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2;
    put(dr, new T.CylinderGeometry(0.1, 0.1, 0.08, 8), 'c', 0.34, Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0, PI / 2);
  }
  put(g, new T.CylinderGeometry(0.26, 0.32, 1.5, 12), 'b', 0.55, -0.95, 0);
  put(g, new T.CylinderGeometry(0.36, 0.36, 0.2, 12), 'c', 0.55, -1.62, 0);
  cl.position.set(0.55, -1.75, 0);
  g.add(cl);
  put(cl, new T.CylinderGeometry(0.12, 0.2, 0.4, 8), 'a', 0, -0.1, 0);
  for (let i = 0; i < 3; i++) {
    const q = new T.Group();
    q.rotation.y = (i / 3) * PI * 2;
    cl.add(q);
    put(q, new T.BoxGeometry(0.13, 0.55, 0.13), 'b', 0.24, -0.35, 0, 0, 0.6);
    put(q, new T.ConeGeometry(0.1, 0.42, 6), 'b', 0.3, -0.7, 0, 0, PI - 0.5);
  }
  tip.position.set(0.55, -1.8, 0);
  g.add(tip);
  return { g, dr, cl, tip, f: null, on: false };
}
function winch(B, m, dt) {
  const f = B.aL && B.aL.f,
    on = !!f && !!B.aL.u.parent && m.mech !== 'quad' && hasWire(m);
  if (!on) {
    if (B.win) B.win.on = B.win.g.visible = false;
    if (B.wh2) B.wh2.g.visible = false;
    return;
  }
  if (!B.cu && MECHS[m.mech].wire) return handWire(B, m, dt, f);
  const w = (B.win = B.win || winchMake());
  if (w.f !== f || w.g.parent !== f) {
    /* 前腕の外側の面を測る */
    const guns = new Set(),
      M = new T.Matrix4(),
      v = V(),
      s = Math.sign(B.aL.u.position.x) || -1,
      L = [];
    w.g.removeFromParent();
    for (const k in B.guns) for (const o of B.guns[k].o) guns.add(o);
    f.updateWorldMatrix(true, true);
    const inv = f.matrixWorld.clone().invert(),
      see = o => {
        if (guns.has(o) || o.userData.sl || o === B.blade) return;
        if (o.isMesh && !o.isInstancedMesh && o.material.vertexColors) {
          const a = o.geometry.attributes.position;
          M.multiplyMatrices(inv, o.matrixWorld);
          for (let i = 0; i < a.count; i += 3) {
            v.fromBufferAttribute(a, i).applyMatrix4(M);
            if (v.y < -0.7 && v.y > -2.2 && Math.abs(v.z) < 0.5) L.push(v.x * s);
          }
        }
        for (const c of o.children) see(c);
      };
    see(f);
    L.sort((a, b) => a - b);
    w.g.position.set(s * clamp(L.length ? L[(L.length * 0.96) | 0] : 0.6, 0.4, 2.2), -1.45, 0);
    w.g.rotation.y = s < 0 ? PI : 0;
    f.add(w.g);
    w.f = f;
  }
  w.on = w.g.visible = true;
  w.cl.visible = !m.wire;
  if (m.wire) w.dr.rotation.x += dt * 26;
}
/* 専用機の射出機: 左手そのものが変形する。ふだんは普通の手。E を押すと、こぶしを包むように筒がせり出し、
   先の板が4枚に開いて、中の錨が飛び出す。離すと閉じて、手に戻る */
function handWire(B, m, dt, f) {
  if (B.win) B.win.on = B.win.g.visible = false;
  let w = B.wh2;
  if (!w) {
    const g = new T.Group(),
      sl = new T.Group(),
      pt = [],
      tip = new T.Object3D(),
      cl = new T.Group(),
      put = (p, geo, k, x, y, z, rx = 0, rz = 0) => {
        const o = new T.Mesh(geo, winM[k]);
        o.position.set(x, y, z);
        o.rotation.set(rx, 0, rz);
        o.castShadow = true;
        geo.userData.keep = 1;
        p.add(o);
        return o;
      };
    /* 6角の筒と、内側の光る輪 */
    put(sl, new T.CylinderGeometry(1.02, 1.12, 1.5, 6, 1, true), 'a', 0, 0, 0).material.side = T.DoubleSide;
    put(sl, new T.CylinderGeometry(1.16, 1.16, 0.22, 6), 'c', 0, 0.62, 0);
    put(sl, new T.CylinderGeometry(0.5, 0.62, 1.7, 12), 'b', 0, -0.1, 0);
    const lit = new T.Mesh(
      new T.TorusGeometry(0.72, 0.09, 6, 20).rotateX(PI / 2),
      new T.MeshBasicMaterial({ color: '#7dffe0' })
    );
    lit.position.y = -0.72;
    sl.add(lit);
    for (let i = 0; i < 4; i++) {
      const h = new T.Group(),
        r = new T.Group();
      h.rotation.y = (i / 4) * PI * 2 + PI / 4;
      r.position.set(0, -0.7, 0.98);
      h.add(r);
      put(r, new T.BoxGeometry(1.15, 1.25, 0.2), 'a', 0, -0.6, 0);
      put(r, new T.BoxGeometry(0.5, 0.9, 0.24), 'c', 0, -0.55, 0.04);
      sl.add(h);
      pt.push(r);
    }
    put(cl, new T.ConeGeometry(0.34, 1.0, 6).rotateX(PI), 'b', 0, -0.6, 0);
    for (let i = 0; i < 3; i++) {
      const q = new T.Group();
      q.rotation.y = (i / 3) * PI * 2;
      put(q, new T.BoxGeometry(0.14, 0.6, 0.14), 'b', 0.34, -0.35, 0, 0, 0.7);
      cl.add(q);
    }
    sl.add(cl);
    g.add(sl, tip);
    w = B.wh2 = { g, sl, pt, cl, tip, lit, o: 0, f: null };
  }
  if (w.f !== f || w.g.parent !== f) {
    w.g.removeFromParent();
    f.add(w.g);
    w.f = f;
    const hv = B.rig && B.rig.hv && B.rig.hv.L;
    w.l = hv ? hv.length() : 3;
    w.d = hv ? hv.clone().normalize() : V(0, -1, 0);
    w.g.quaternion.setFromUnitVectors(V(0, -1, 0), w.d);
  }
  const on = !!m.wire || (m === me && ropes[0].t > 0) || (m === ri && ropes[1].t > 0),
    was = w.o;
  w.o = clamp(w.o + (on ? dt * 9 : -dt * 3.2), 0, 1);
  if (was < 0.02 && w.o > was)
    (m === me ? n => n(1) : n => from(m.pos, 200, n))(n => tone('square', 260, 1400, 0.07, 0.14 * n));
  w.g.visible = w.o > 0.01;
  if (!w.g.visible) return;
  /* 左手の銃はしまい、腕ごと錨の先へ伸ばす */
  for (const k in B.guns) if (B.guns[k].o[1]) B.guns[k].o[1].visible = false;
  if (m.wire && B.rig && B.rig.hv && !m.wr) {
    const A = B.aL,
      t = A.u.parent,
      U = (B.wu = B.wu || []);
    for (const o of [A.u, A.f]) {
      const q = o.quaternion.clone();
      U.push(() => o.quaternion.copy(q));
    }
    t.updateWorldMatrix(true, false);
    const p = t.worldToLocal(m.wire.p.clone()).sub(A.u.position).normalize(),
      l = (A.f.position.length() + B.rig.hv.L.length()) * 0.96,
      [qu, qf] = RIG.reach(A, B.rig.hv.L, p.multiplyScalar(l).add(A.u.position), V(-0.6, -1, 0.2));
    A.u.quaternion.slerp(qu, w.o);
    A.f.quaternion.slerp(qf, w.o);
  }
  const a = clamp(w.o / 0.55, 0, 1),
    b = clamp((w.o - 0.45) / 0.55, 0, 1),
    e = 1 - (1 - a) ** 3;
  /* 前腕の中から、回りながらこぶしの先へせり出す */
  w.g.position.copy(w.d).multiplyScalar(lerp(w.l * 0.45, w.l * 1.02, e));
  w.sl.rotation.y = (1 - e) * 2.6;
  w.sl.scale.setScalar(lerp(0.55, 1, e));
  for (const r of w.pt) r.rotation.x = -b * 1.15 + (on ? Math.sin(time * 60) * 0.02 : 0);
  w.cl.visible = !m.wire;
  w.tip.position.set(0, -1.1, 0);
}
/* ===== 縄の見た目 ===== */
const ropes = [0, 1].map(i => {
  const o = mesh(
    new T.CylinderGeometry(0.22, 0.22, 1, 6, 1, true).rotateX(PI / 2).translate(0, 0, 0.5),
    new T.MeshBasicMaterial({ color: i ? '#ffb070' : '#bff6ff' }),
    false
  );
  o.visible = false;
  o.frustumCulled = false;
  scene.add(o);
  return { o, t: 0, e: V() };
});
function ropeFx(i, e) {
  ropes[i].e.copy(e);
  ropes[i].t = 0.3;
}
function ropeDraw(dt) {
  [me, ri].forEach((m, i) => {
    const r = ropes[i],
      B = i ? op : my,
      w = m.wire;
    r.t -= dt;
    const on = !m.dead && (w || r.t > 0) && (!i || ri.alive);
    r.o.visible = !!on;
    if (!on) return;
    const e = w ? w.p : r.e,
      a = tmp2;
    if (!i && FPV.live()) a.set(-0.55, -0.62, -1.1).applyQuaternion(cam.quaternion).add(cam.position);
    else if (B.wh2 && B.wh2.g.visible && !B.cu) B.wh2.tip.getWorldPosition(a);
    else if (B.win && B.win.on) B.win.tip.getWorldPosition(a);
    else if (B.aL && B.aL.f) B.aL.f.getWorldPosition(a);
    else a.copy(m.pos).setY(m.pos.y + 11);
    r.o.position.copy(a);
    r.o.lookAt(e);
    const t = !i && FPV.live() ? 0.16 : 1;
    r.o.scale.set(t, t, a.distanceTo(e));
  });
}
/* ===== おとり ===== */
const DC = [null, null];
/* 体を1つ余分に組むので、撃ち合いの前(機体を決めた時)に済ませておく */
function decoyBot(own) {
  const i = own ? 0 : 1;
  if (DC[i]) return DC[i];
  const B = own
    ? makeBot('#f4ead8', '#1f8a86', '#ffc83d', '#39415a', '#7d8499', '#aefff2', '#7ffff0', 0)
    : makeBot('#e9dcc9', '#e8662a', '#5b3a8c', '#3b3140', '#857b86', '#ff5038', '#ffb070', 1);
  B.root.visible = false;
  return (DC[i] = { B, f: null });
}
function decoyReady(own) {
  const q = decoyBot(own);
  q.f = null;
  q.B.setMech(own ? 'cus' : 'cuo', own ? CUS.mine() : theirs.b);
  q.B.mech = own ? 'cus' : 'cuo';
  q.B.root.visible = false;
}
function decoyOn(own, p, yaw) {
  const q = decoyBot(own),
    s = own ? me : ri;
  if (q.f) decoyOff(own);
  q.f = {
    decoy: true,
    own,
    o: q.B.root,
    pos: p.clone(),
    base: p.clone(),
    vel: V(),
    yaw,
    pitch: 0,
    face: yaw,
    legYaw: 0,
    walk: 0,
    crouch: 0,
    recoil: 0,
    mel: null,
    rel: 0,
    ground: true,
    wep: s.wep,
    mech: own ? 'cus' : 'cuo',
    cloak: 0,
    rage: 0,
    ads: 0,
    guard: false,
    stun: 0,
    thr: 0,
    sw: 0,
    boost: false,
    jet: false,
    hp: 1,
    hit: 0,
    alive: true,
    t: CH.decoy.time
  };
  q.B.root.visible = true;
  /* 相手の画面では、撃てる的として本物と同じに扱う */
  if (!own) foes.push(q.f);
}
function decoyOff(own) {
  const q = DC[own ? 0 : 1];
  if (!q || !q.f) return;
  const f = q.f;
  f.alive = false;
  q.f = null;
  q.B.root.visible = false;
  const i = foes.indexOf(f);
  if (i >= 0) foes.splice(i, 1);
  for (let k = 0; k < 40; k++)
    emit(
      bits,
      tmp.set(f.pos.x + (R() - 0.5) * 8, f.pos.y + R() * 17, f.pos.z + (R() - 0.5) * 6),
      rv(26),
      0.6,
      0.9,
      0,
      '#eaffff',
      '#3ff0dc',
      0
    );
  from(f.pos, 260, n => hiss('highpass', 2600, 6000, 0.3, 0.3 * n));
}
function decoyDraw(dt) {
  for (const q of DC) {
    const f = q && q.f;
    if (!f) continue;
    f.t -= dt;
    if (f.t <= 0 || f.hp <= 0 || !net.on || ref.phase !== 'fight') {
      decoyOff(f.own);
      continue;
    }
    const v = CH.decoy.v,
      p = f.pos,
      x = p.x,
      z = p.z;
    f.vel.set(-Math.sin(f.yaw) * v, 0, -Math.cos(f.yaw) * v);
    p.x = clamp(x + f.vel.x * dt, -LIM, LIM);
    walls(p, 'x', 4, 17, f.vel);
    p.z = clamp(z + f.vel.z * dt, -LIM, LIM);
    walls(p, 'z', 4, 17, f.vel);
    f.vel.y = 0;
    /* ぶつかったら曲がって走り続ける */
    if (dt > 0 && Math.hypot(p.x - x, p.z - z) < v * dt * 0.5) f.yaw += 1.9 * dt * 5;
    if (!MP.zero) {
      const g = floorAt(p.x, p.z, p.y);
      p.y = g < p.y - 2 ? Math.max(g, p.y - 60 * dt) : g;
      f.ground = p.y <= g + 0.1;
    }
    pose(q.B, f, dt, true, 0, 1);
  }
}
function gadgets(dt) {
  if (!me.started) return;
  bellDraw(dt);
  empDraw(dt);
  raidDraw(dt);
  purgeDraw(dt);
  wreckTick(dt);
  bowDraw(dt);
  barDraw(dt);
  ropeDraw(dt);
  chiriTick(dt);
  flowDraw(dt);
  EGG.creatures(dt);
  modeDraw(dt);
  slashTick(dt);
  decoyDraw(dt);
  ptnDraw(dt);
  bunDraw(dt);
  ampDraw(dt);
}
