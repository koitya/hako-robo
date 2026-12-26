/* ===== 鈴蘭の C: 癒やしの鈴 =====
   足元に鈴の花を置く。輪の中にいる間だけ、置いた人の耐久が戻る。回復の計算は部屋主(online.js の見回り)がする */
const BELL = { r: 17, time: 7, cool: 20, heal: 9 };
function bellSkill(dt, lk) {
  me.bcd = Math.max(0, (me.bcd || 0) - dt);
  if (me.bell && ((me.bell.t -= dt) <= 0 || me.dead)) me.bell = null;
  if (!MECHS[me.mech].bell) {
    me.bell = null;
    me.kb0 = !!key.KeyC;
    return;
  }
  const c = !!key.KeyC;
  if (c && !me.kb0 && !lk) {
    if (me.bcd <= 0) {
      me.bell = { p: me.pos.clone(), t: BELL.time };
      if (!MP.zero) me.bell.p.y = floorAt(me.pos.x, me.pos.z, me.pos.y);
      me.bcd = BELL.cool;
      for (const [f, t] of [
        [1046, 0],
        [1318, 90],
        [1568, 180]
      ])
        setTimeout(() => tone('sine', f, f, 0.9, 0.16), t);
    } else tone('square', 200, 150, 0.1, 0.12);
  }
  me.kb0 = c;
}
const inBell = (m, p = m.pos) =>
  !!m.bell && Math.hypot(p.x - m.bell.p.x, p.z - m.bell.p.z) < BELL.r && Math.abs(p.y - m.bell.p.y) < 15;
/* 花の形。自分と相手で1つずつ */
const bellO = [null, null];
function bellMesh(i) {
  const o = new T.Group(),
    col = i ? '#ffb48a' : '#a8ffd0',
    gl = new T.MeshBasicMaterial({ color: col }),
    st = new T.MeshLambertMaterial({ color: '#4f8f6a' }),
    wh = new T.MeshLambertMaterial({ color: '#f6f4ec', side: T.DoubleSide, emissive: col, emissiveIntensity: 0.35 });
  const stem = mesh(
    new T.TubeGeometry(new T.QuadraticBezierCurve3(V(0, 0, 0), V(0, 11, 0), V(4.6, 10, 0)), 14, 0.28, 6),
    st,
    false
  );
  o.add(stem);
  for (const s of [-1, 1]) {
    const l = mesh(new T.ConeGeometry(1.3, 7, 4).scale(1, 1, 0.25), st, false);
    l.position.set(s * 1.1, 3, 0);
    l.rotation.z = -s * 0.35;
    o.add(l);
  }
  o.userData.b = [
    [1.4, 7.7, 1],
    [3, 8.8, 1.1],
    [4.7, 9.1, 1.25]
  ].map(([x, y, k]) => {
    const g = new T.Group(),
      c = mesh(new T.CylinderGeometry(0.35, 1.25, 1.9, 6, 1, true).translate(0, -1.3, 0), wh, false),
      d = mesh(new T.SphereGeometry(0.32, 8, 6).translate(0, -2.2, 0), gl, false);
    g.add(c, d);
    g.position.set(x, y, 0);
    g.scale.setScalar(k);
    o.add(g);
    return g;
  });
  const ring = (a, b, op) => {
    const m = mesh(
      new T.RingGeometry(a, b, 48).rotateX(-PI / 2),
      new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide }),
      false
    );
    m.position.y = 0.35;
    o.add(m);
    return m;
  };
  ring(BELL.r - 0.7, BELL.r, 0.9);
  ring(0.1, BELL.r - 0.7, 0.13);
  o.userData.w = ring(BELL.r - 1.6, BELL.r - 0.9, 0.5);
  scene.add(o);
  return o;
}
function bellDraw(dt) {
  [me, ri].forEach((m, i) => {
    const on = !!m.bell && !(i && !ri.alive);
    if (!on) {
      if (bellO[i]) bellO[i].visible = false;
      return;
    }
    const o = bellO[i] || (bellO[i] = bellMesh(i)),
      k = m.bell;
    k.a = Math.min(1, (o.visible ? k.a || 0 : 0) + dt * 4);
    o.visible = true;
    o.position.copy(k.p);
    o.scale.setScalar(Math.max(0.01, k.a * (2 - k.a)));
    o.userData.b.forEach((b, j) => (b.rotation.z = Math.sin(time * 4 + j) * 0.22));
    const w = 0.25 + ((time * 0.6) % 1) * 0.75;
    o.userData.w.scale.set(w, 1, w);
    if (inBell(m) && R() < dt * 26)
      emit(
        bits,
        tmp
          .copy(m.pos)
          .add(rv(5))
          .setY(m.pos.y + 2),
        V(0, 16 + R() * 10, 0),
        0.8,
        0.8,
        0,
        '#eafff2',
        i ? '#ffb48a' : '#6dffab',
        0
      );
  });
}
