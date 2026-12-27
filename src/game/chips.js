/* ===== カスタム機の特殊能力チップ(E) =====
   夜釉は、C でワイヤーを使う(MECHS の wire)。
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
    x = !!(W ? key.KeyC : key.KeyE) && !lk && !(W && me.jam > 0),
    hit = x && !me.kx;
  me.kx = x;
  const c = me.cs ? me.chip : W ? 'wire' : null;
  if (me.wire && (c !== 'wire' || !x || me.mel || me.wire.t > CH.wire.max)) wireOff();
  if (!c || !hit) return;
  if (me.xcd > 0) return nope();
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
  decoyDraw(dt);
  ptnDraw(dt);
  bunDraw(dt);
  ampDraw(dt);
}
