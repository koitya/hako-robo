/* ===== レース =====
   街の中に門を並べ、順番にくぐって2周する。門と門の間は見通せて、なるべく壁のそばを通る(壁走りが速い)。
   くぐるたびに限界突破のゲージがたまる。撃って妨害でき、倒れても最後の門から復帰する */
const RACE = { n: 10, r: 21, od: 9, com: [66, 78, 90, 101] };
const wallNear = p => {
  let n = 0;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2,
      l = cast(p, tmp.set(Math.sin(a), 0, Math.cos(a)), 34);
    if (l < 34 && l > 9) n++;
  }
  return n;
};
function raceCourse() {
  let best = null,
    bs = -1e9;
  for (let k = 0; k < 7; k++) {
    const G = [],
      L = LIM - 70;
    let s = 0;
    for (let i = 0; i < RACE.n; i++) {
      let g = null,
        gs = -1e9;
      const pr = G[i - 1];
      for (let j = 0; j < 46; j++) {
        const a = ((i + (R() - 0.5) * 0.8) / RACE.n) * PI * 2,
          l = Math.min(L, 130 + R() * 230),
          x = Math.sin(a) * l,
          z = Math.cos(a) * l,
          f = MP.zero ? 90 + R() * 110 : floorAt(x, z, MP.nav, 1) + [12, 20, 34, 52, 74][(R() * 5) | 0],
          p = V(x, Math.min(MP.cap - 30, f), z);
        if (
          MP.zero
            ? !zeroFree(p.clone().setY(p.y - 9), 14)
            : solids.some(b => p.y + 14 > (b.y0 || 0) && p.y - 11 < b.h && inB(b, x, z, 11))
        )
          continue;
        const los = !pr || raceSee(V(...pr), p),
          last = i < RACE.n - 1 || raceSee(p, V(...G[0])),
          d = pr ? p.distanceTo(V(...pr)) : 150,
          q =
            (los ? 0 : -30) +
            (last ? 0 : -30) +
            wallNear(p) * 1.4 -
            Math.max(0, d - 230) * 0.06 -
            Math.max(0, 80 - d) * 0.2 +
            R();
        if (q > gs) {
          gs = q;
          g = p.toArray().map(v => Math.round(v));
        }
      }
      if (!g) {
        s = -1e9;
        break;
      }
      G.push(g);
      s += gs;
    }
    if (G.length === RACE.n && s > bs) {
      bs = s;
      best = G;
    }
  }
  return (
    best ||
    Array.from({ length: RACE.n }, (_, i) => {
      const a = (i / RACE.n) * PI * 2;
      return [Math.round(Math.sin(a) * 260), Math.min(MP.cap - 30, 170), Math.round(Math.cos(a) * 260)];
    })
  );
}
/* 機体の太さぶん、見通せるか */
function raceSee(a, b) {
  const d = b.clone().sub(a),
    l = d.length();
  d.normalize();
  const s = V(-d.z, 0, d.x).normalize().multiplyScalar(6);
  return [
    [0, 0],
    [0, -8],
    [0, 8],
    [1, 0],
    [-1, 0]
  ].every(([k, y]) => cast(V(a.x + s.x * k, a.y + y, a.z + s.z * k), d, l) >= l - 0.5);
}
/* ----- 部屋主 ----- */
function racePass(j, i) {
  if (ref.phase !== 'fight' || ref.mode !== 'race' || !ref.alive[j] || i !== ref.lap[j]) return;
  ref.lap[j]++;
  ref.od[j] = Math.min(100, ref.od[j] + RACE.od);
  if (ref.lap[j] >= ref.gates.length * MODES.race.laps) modeEnd(j);
  share();
}
const RC = { v: 0 };
/* COM は門から門へ飛ぶ。離されると少し急ぐ */
function raceCom(dt) {
  const f = ri,
    g = ref.gates[ref.lap[1] % ref.gates.length],
    b = COM;
  f.mech = b.mech;
  f.wep = (MECHS[b.mech] || {}).gun || 'rifle';
  if (ref.life[1] !== b.life) {
    b.life = ref.life[1];
    b.p.set(...ref.at[1].slice(0, 3).map(v => num(v)));
    RC.v = 0;
  }
  if (!f.alive) return;
  const go = ref.phase === 'fight' && !(f.stun > 0),
    /* 重なって走らないよう、少し横にずれる */
    d = tmp.set(g[0] + Math.sin(ref.lap[1] * 2.3) * 7, g[1] - 9 + Math.sin(ref.lap[1] * 1.7) * 3, g[2] + 5).sub(b.p),
    l = d.length(),
    gap = ref.lap[0] - ref.lap[1],
    top = RACE.com[b.lv] * clamp(1 + gap * 0.045, 0.82, 1.2) * (ref.ox && ref.ox[1] > 0 ? 1.2 : 1);
  RC.v = damp(RC.v, go ? top : 0, 1.8, dt);
  d.normalize();
  f.vel.lerp(tmp2.copy(d).multiplyScalar(RC.v), 1 - Math.exp(-4 * dt));
  b.p.addScaledVector(f.vel, dt);
  if (!MP.zero) b.p.y = Math.max(b.p.y, floorAt(b.p.x, b.p.z, b.p.y + 6));
  f.np.copy(b.p);
  f.pos.copy(b.p);
  f.nyaw = f.yaw +=
    Math.atan2(Math.sin(Math.atan2(-d.x, -d.z) - f.yaw), Math.cos(Math.atan2(-d.x, -d.z) - f.yaw)) *
    Math.min(1, 5 * dt);
  f.pitch = 0;
  f.boost = go;
  f.jet = d.y > 0.2;
  f.ground = !MP.zero && b.p.y - floorAt(b.p.x, b.p.z, b.p.y + 2) < 1;
  net.last = performance.now();
  if (go && l < RACE.r * 0.6) racePass(1, ref.lap[1]);
  if (go && ref.od[1] >= 100) odUse(1);
  /* ときどき、前を行く相手を撃つ */
  if (go && gap >= 0 && !me.dead && R() < dt * (0.5 + b.lv * 0.35)) {
    const e = V(f.pos.x, f.pos.y + 12, f.pos.z),
      q = V(me.pos.x, me.pos.y + 9, me.pos.z).sub(e),
      m = q.length();
    if (m < 240 && cast(e, q.normalize(), m) > m - 6) {
      f.recoil = 1;
      shoot(op, f.wep, V(me.pos.x, me.pos.y + 9, me.pos.z), true, 0, false);
      if (R() < 0.6) modeHurt(0, 7, q, 'rifle');
    }
  }
}
function raceTick() {}
/* ----- 見た目 ----- */
const GAT = [0, 1].map(i => {
  const m = new T.MeshBasicMaterial({
      color: i ? '#f4efe4' : '#ffc93c',
      transparent: true,
      opacity: i ? 0.35 : 0.95,
      fog: false,
      depthWrite: false
    }),
    o = new T.Mesh(new T.TorusGeometry(16, i ? 0.6 : 1.1, 8, 40), m);
  o.visible = false;
  scene.add(o);
  return o;
});
/* 次の門への道しるべ */
const GLN = (() => {
  const o = new T.Mesh(
    new T.PlaneGeometry(3, 1).rotateX(-PI / 2).translate(0, 0, 0.5),
    new T.MeshBasicMaterial({
      color: '#ffc93c',
      transparent: true,
      opacity: 0.22,
      side: T.DoubleSide,
      depthWrite: false,
      fog: false
    })
  );
  o.visible = false;
  scene.add(o);
  return o;
})();
let gateSent = -1;
function raceDraw() {
  const on = net.on && ref.mode === 'race' && Array.isArray(ref.gates) && ['count', 'fight'].includes(ref.phase),
    a = ME();
  for (const o of GAT) o.visible = on;
  GLN.visible = on;
  if (!on) {
    gateSent = -1;
    return;
  }
  const G = ref.gates,
    n = ref.lap[a] | 0,
    at = i => vec(V(), G[i % G.length]);
  GAT.forEach((o, i) => {
    const p = at(n + i),
      q = at(n + i + G.length - 1);
    o.position.copy(p);
    o.lookAt(q);
    o.scale.setScalar(i ? 1 : 1 + Math.sin(time * 6) * 0.03);
    if (n + i >= G.length * MODES.race.laps) o.visible = false;
  });
  const p = at(n),
    q = at(n + 1);
  GLN.position.copy(p);
  GLN.lookAt(q);
  GLN.scale.set(1, 1, p.distanceTo(q));
  if (ref.phase !== 'fight' || me.dead) return;
  if (
    tmp
      .copy(me.pos)
      .setY(me.pos.y + 9)
      .distanceTo(p) < RACE.r &&
    gateSent !== n
  ) {
    gateSent = n;
    wave(p, 34, '#ffe08a');
    tone('sine', 700 + (n % G.length) * 40, 1100 + (n % G.length) * 40, 0.16, 0.22);
    me.gauge = Math.min(100, me.gauge + 25);
    if (n + 1 === G.length) {
      flashMsg = '最後の1周!';
      flashT = performance.now();
    }
    if (net.host) racePass(0, n);
    else send({ t: 'gp', i: n });
  } else if (gateSent > n) gateSent = -1;
}
/* 向こうの部屋主に届く前に負けた時などの、やり直し */
setInterval(() => {
  if (net.on && ref.mode === 'race' && gateSent === (ref.lap && ref.lap[ME()])) gateSent = -1;
}, 1500);
