/* グレネード: 投げた側が爆発位置と命中を決めて相手に知らせる */
const nades = [],
  clouds = [],
  fires = [],
  nadeG = new T.SphereGeometry(1.3, 10, 8);
let nid = 0;
const NC = 64,
  smokeM = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 2),
    new T.MeshLambertMaterial({ color: '#d9d3dc', emissive: '#6d6875' }),
    NC * 6
  );
smokeM.frustumCulled = false;
smokeM.count = 0;
scene.add(smokeM);
const dots = new T.InstancedMesh(
  new T.SphereGeometry(0.6, 6, 5),
  new T.MeshBasicMaterial({ color: '#fff', fog: false }),
  30
);
dots.frustumCulled = false;
dots.count = 0;
scene.add(dots);
const ringM = mesh(new T.CylinderGeometry(1, 1, 1, 72, 1, true), addM('#ff6a3c', 0.2), false);
ringM.visible = false;
scene.add(ringM);
const seg = (a, b, c, rr) => {
  const d = tmp2.copy(b).sub(a),
    l = d.lengthSq(),
    t = l ? clamp(((c.x - a.x) * d.x) / l + ((c.y - a.y) * d.y) / l + ((c.z - a.z) * d.z) / l, 0, 1) : 0;
  return Math.hypot(a.x + d.x * t - c.x, a.y + d.y * t - c.y, a.z + d.z * t - c.z) < rr;
};
/* 煙は平たいドーム型なので、高さを2倍に引き伸ばして球として調べる */
const sq = p => V(p.x, p.y * 2, p.z),
  live = c => c.t > 0.5 && c.t < NADES.smoke.time - 1;
function smoky(a, b) {
  const e = sq({ x: b.x, y: b.y + 9, z: b.z }),
    f = sq(a);
  return clouds.some(c => live(c) && seg(f, e, c.p, NADES.smoke.r * 0.85));
}
const inSmoke = (p, c) =>
  clamp((NADES.smoke.r * 0.95 - sq(p).distanceTo(c.p)) / 14, 0, 1) *
  clamp(c.t * 2, 0, 1) *
  clamp((NADES.smoke.time - c.t) / 1.5, 0, 1);
/* 1コマ進める。床に触れたら true */
function fly(g, dt) {
  if (MP.zero) return zeroFlyN(g, dt);
  const p = g.p,
    v = g.v,
    y = p.y;
  v.y -= 64 * MP.g * (g.gv || 1) * dt;
  p.x += v.x * dt;
  if (walls(p, 'x', 0.9, 1, v, 0.45)) v.x *= -0.45;
  p.z += v.z * dt;
  if (walls(p, 'z', 0.9, 1, v, 0.45)) v.z *= -0.45;
  p.y += v.y * dt;
  const c = ceilAt(p, y, 0.6, 1);
  if (p.y > c - 1.2) {
    p.y = c - 1.2;
    v.y = -Math.abs(v.y) * 0.3;
  }
  const f = floorAt(p.x, p.z, y - 1.2, 0.6) + 1.2;
  if (p.y < f) {
    p.y = f;
    v.y = Math.abs(v.y) * 0.38;
    v.x *= 0.6;
    v.z *= 0.6;
    return true;
  }
  return false;
}
function tubeAt(q, k) {
  const c = Math.cos(q.yaw),
    n = Math.sin(q.yaw),
    x = k * 5.4,
    z = -1.9;
  return V(x * c + z * n, 16, -x * n + z * c).add(q.pos);
}
function aimToss() {
  let s = V(-Math.cos(me.yaw) * 3, 15, Math.sin(me.yaw) * 3).add(me.pos);
  if (me.mech === 'quad') {
    s = tubeAt(me, me.tube ? 1 : -1);
    const o = me.pos.clone().setY(me.pos.y + 16),
      d = s.clone().sub(o),
      l = d.length();
    d.normalize();
    const w = cast(o, d, l + 1.5);
    if (w < l + 1.5) s = o.addScaledVector(d, Math.max(0, w - 1.6));
  }
  return {
    p: s,
    v: camDir
      .clone()
      .multiplyScalar(135)
      .add(V(me.vel.x * 0.5, (MP.zero ? 0 : 24) + me.vel.y * 0.3, me.vel.z * 0.5))
  };
}
function toss() {
  const k = me.nk;
  if (me.hush > 0 || dgShut(me) || me.nn < 1 || busy() || me.mel || me.guard || me.thr > 0 || !playing) return;
  me.nn--;
  me.refill = 0;
  me.thr = 0.35;
  const g = aimToss();
  if (me.mech === 'quad') {
    tubeFx(g.p, g.v, 1);
    me.tube = !me.tube;
  }
  spawnN(k, ++nid, g.p, g.v, true);
  send({ t: 'n', k, i: nid, p: g.p.toArray(), v: g.v.toArray() });
  hiss('bandpass', 500, 1600, 0.18, 0.35);
}
/* 発射筒の煙と音 */
function tubeFx(p, v, n) {
  const d = v.clone().normalize();
  for (let i = 0; i < 10; i++)
    emit(
      puffs,
      tmp.copy(p).addScaledVector(d, R() * 3),
      d
        .clone()
        .multiplyScalar(26 + R() * 60)
        .add(rv(12)),
      0.25 + R() * 0.35,
      0.7 + R() * 0.6,
      1.5,
      i % 3 ? '#e9e6de' : '#ffd89a',
      '#8f9496',
      0,
      2.6
    );
  tone('sine', 210, 60, 0.16, 0.5 * n);
  hiss('lowpass', 1400, 200, 0.2, 0.6 * n);
}
function spawnN(k, i, p, v, own) {
  const gv = LOB[k] ? LOB[k].gv : 1;
  const o = (own ? my : op).GN[k].clone();
  o.visible = true;
  o.material = { dispose() {} };
  scene.add(o);
  nades.push({ k, i, gv, p: p.clone(), v: v.clone(), own, t: 0, o });
}
const areaHit = (k, c) => {
  const n = BLAST[k];
  if (ri.drn && ri.alive && k !== 'smoke' && k !== 'therm' && ri.drn.p.distanceTo(c) < n.r) droneHit(99);
  for (const f of [...foes])
    if (f.alive) {
      const b = V(f.pos.x, f.pos.y + 9, f.pos.z),
        l = b.distanceTo(c);
      if (l > n.r + 5) continue;
      const d = b.clone().sub(c).normalize();
      if (l > 8 && cast(c.clone().setY(c.y + 1.5), d, l) < l - 9) continue;
      const a = clamp(1.15 - (l / (n.r + 5)) * 0.8, 0.3, 1);
      if (k === 'flash' && f.rival) continue;
      if (f.rival) {
        hitT = 0.25;
        claim(k, a, d);
      } else if (n.dmg) hurt(f, (k === 'missile' ? 34 : 150) * a, b);
      else {
        f.stun = 2;
        f.hit = 0.3;
        hitT = 0.2;
      }
    }
};
function popN(k, c, ang, own) {
  if (!['smoke', 'flash', 'therm'].includes(k)) {
    const v = clamp(1.4 - c.distanceTo(me.pos) / 300, 0.1, 1.2);
    SMP.play('boom', v, k === 'missile' ? 1.3 : 0.9);
    SMP.play('low', v * 0.8, 0.85);
  }
  if (own || COM.on) wreckBy(k, c);
  const near = clamp(1.4 - c.distanceTo(me.pos) / 240, 0.15, 1.2);
  if (k === 'smoke') {
    if (clouds.length > 5) clouds.shift();
    clouds.push({
      p: V(c.x, c.y * 2, c.z),
      t: 0,
      b: Array.from({ length: NC }, (_, i) => {
        const a = i * 2.4,
          u = Math.sqrt((i + 0.5) / NC),
          h = Math.sqrt(1 - u * u) * NADES.smoke.r * 0.4;
        return {
          q: V(
            Math.sin(a) * u * NADES.smoke.r * 0.86,
            (MP.zero && i % 2 ? -h : h) * (0.35 + R() * 0.65),
            Math.cos(a) * u * NADES.smoke.r * 0.86
          ),
          s: 19 + R() * 9,
          r: R() * 6
        };
      })
    });
    hiss('lowpass', 1800, 300, 1.4, 0.6 * near);
    return;
  }
  if (k === 'therm') {
    fires.push({ p: c.clone(), dx: Math.cos(ang), dz: -Math.sin(ang), t: 0, tick: 0, own });
    hiss('lowpass', 900, 120, 1.2, 0.7 * near);
    bump(0.4 * near);
    return;
  }
  if (k === 'flash') {
    flashPop(c, near);
    if (own) areaHit(k, c);
    return;
  }
  const emp = k === 'emp';
  for (let i = 0; i < (emp ? 10 : k === 'missile' ? 7 : 22); i++) {
    const v = rv(emp ? 80 : k === 'frag' ? 80 : 52);
    v.y = Math.abs(v.y);
    emit(
      puffs,
      c,
      v,
      0.4 + R() * 0.5,
      2.4 + R() * (k === 'frag' ? 4.4 : 2.6),
      1.3,
      emp ? '#fff7b0' : i % 4 ? '#ffd35c' : '#fff6dc',
      emp ? '#e8b820' : i % 2 ? '#e2492f' : '#5b4258',
      0,
      3.4
    );
  }
  for (let i = 0; i < (k === 'missile' ? 5 : 18); i++) {
    const v = rv(70);
    v.y = Math.abs(v.y) + 10;
    emit(
      bits,
      c,
      v,
      0.8 + R() * 0.7,
      0.4 + R() * 0.8,
      0,
      emp ? '#fff08a' : '#5b4a52',
      emp ? '#ffd02a' : '#2f2a35',
      60,
      0.4
    );
  }
  wave(c, BLAST[k].r, emp ? '#ffe96a' : '#ffb060');
  flash.color.set(emp ? '#ffee88' : '#ffb060');
  flash.position.copy(c);
  flash.intensity = calm ? 150 : 500;
  bump(near * (k === 'missile' ? 0.45 : 1));
  if (emp) {
    tone('sawtooth', 2400, 90, 0.4, 0.3 * near);
    hiss('highpass', 3000, 800, 0.3, 0.4 * near);
  } else {
    const q = k === 'missile' ? 0.45 : 1;
    tone('sine', 140, 30, 0.6 * q, 0.8 * near * q);
    hiss('lowpass', 1600, 80, q, 0.9 * near * q);
  }
  if (own) areaHit(k, c);
}
const thermHit = (f, x) => {
  const q = x.pos,
    u = clamp((q.x - f.p.x) * f.dx + (q.z - f.p.z) * f.dz, -NADES.therm.half, NADES.therm.half);
  return Math.hypot(q.x - f.p.x - f.dx * u, q.z - f.p.z - f.dz * u) < 12 && q.y < f.p.y + 12 && q.y > f.p.y - 10;
};
function clearN() {
  for (const s of shots) {
    s.on = false;
    s.o.visible = false;
  }
  for (const g of nades) {
    scene.remove(g.o);
    g.o.material.dispose();
  }
  nades.length = clouds.length = fires.length = 0;
}
function nadeWorld(dt) {
  for (let i = nades.length - 1; i >= 0; i--) {
    const g = nades[i],
      n = NADES[g.k] || LOB[g.k];
    g.t += dt;
    const ox = g.v.x,
      oy = g.v.y,
      oz = g.v.z,
      hit = fly(g, dt),
      bang =
        n.hit &&
        (hit ||
          (MP.zero && g.t > 2.6) ||
          g.v.x * ox < 0 ||
          g.v.z * oz < 0 ||
          (oy > 0 && g.v.y < 0 && oy > 200 * dt * 2)),
      contact = g.k === 'smoke' || g.k === 'therm';
    g.o.position.copy(g.p);
    {
      const q = Math.min(1, g.v.length() / 60);
      g.o.rotation.x += dt * 11 * q;
      g.o.rotation.z += dt * 5 * q;
    }
    let pop =
      bang ||
      (contact ? (MP.zero ? hit || g.t > 1.1 : hit && g.p.y < floorAt(g.p.x, g.p.z, g.p.y, 0.6) + 2) : g.t > n.fuse);
    if (!contact && g.own && g.t > 0.08)
      for (const f of foes)
        if (f.alive && Math.hypot(f.pos.x - g.p.x, f.pos.z - g.p.z) < 6.5 && g.p.y > f.pos.y && g.p.y < f.pos.y + 18)
          pop = true;
    if (g.t > 6) pop = true;
    if (
      g.com &&
      g.t > 0.1 &&
      !me.dead &&
      Math.hypot(me.pos.x - g.p.x, me.pos.z - g.p.z) < 6 &&
      g.p.y > me.pos.y &&
      g.p.y < me.pos.y + 18
    )
      pop = true;
    if (!g.own && !g.com) pop = g.t > 8;
    if (!pop) continue;
    const ang = Math.atan2(g.v.x, g.v.z);
    if (g.own) {
      send({ t: 'x', i: g.i, k: g.k, p: g.p.toArray(), a: ang });
      popN(g.k, g.p, ang, true);
    } else if (g.com) {
      popN(g.k, g.p, ang, false);
      comArea(g.k, g.p, 1);
    }
    scene.remove(g.o);
    g.o.material.dispose();
    nades.splice(i, 1);
  }
  let c = 0;
  for (let i = clouds.length - 1; i >= 0; i--) {
    const q = clouds[i];
    q.t += dt;
    if (q.t > NADES.smoke.time) {
      clouds.splice(i, 1);
      continue;
    }
    if (inSmoke(cam.position, q) > 0.5) continue;
    const s = clamp(q.t * 2.2, 0, 1) * clamp((NADES.smoke.time - q.t) / 1.5, 0, 1);
    for (const b of q.b) {
      dummy.position.set(q.p.x, q.p.y / 2, q.p.z).addScaledVector(b.q, 0.3 + 0.7 * s);
      dummy.position.y += Math.sin(time * 0.8 + b.r) * 0.8;
      dummy.rotation.set(b.r + time * 0.1, b.r, 0);
      dummy.scale.setScalar(Math.max(0.01, b.s * s));
      dummy.updateMatrix();
      smokeM.setMatrixAt(c++, dummy.matrix);
    }
  }
  smokeM.count = c;
  smokeM.instanceMatrix.needsUpdate = true;
  for (let i = fires.length - 1; i >= 0; i--) {
    const f = fires[i];
    f.t += dt;
    f.tick -= dt;
    if (f.t > NADES.therm.time) {
      fires.splice(i, 1);
      continue;
    }
    for (let n = 0; n < 3; n++)
      if (R() < dt * 45) {
        const u = (R() * 2 - 1) * NADES.therm.half;
        emit(
          puffs,
          tmp.set(f.p.x + f.dx * u, f.p.y, f.p.z + f.dz * u).add(rv(3)),
          V(0, 20 + R() * 16, 0),
          0.45 + R() * 0.35,
          3.2 + R() * 2,
          0.5,
          R() < 0.3 ? '#fff2b0' : '#ffb43c',
          '#e2391f',
          0,
          1
        );
      }
    if (f.own && f.tick <= 0) {
      f.tick = 0.4;
      for (const x of [...foes])
        if (x.alive && thermHit(f, x)) {
          hitT = 0.12;
          if (x.rival) claim('therm', 1, V(0, 1, 0));
          else hurt(x, 34, V(x.pos.x, x.pos.y + 6, x.pos.z));
        }
    }
  }
  const rr = ringNow();
  ringM.visible = rr > 0;
  if (rr > 0) {
    ringM.position.set(ref.ring[0], 120, ref.ring[1]);
    ringM.scale.set(rr, 460, rr);
    ringM.material.opacity = lerp(
      0.3,
      0.025,
      clamp((rr - Math.hypot(cam.position.x - ref.ring[0], cam.position.z - ref.ring[1])) / 170, 0, 1)
    );
  }
  HEALS.forEach((h, i) => {
    const on = !net.on || !!(ref.heal && ref.heal[i]);
    h.c.visible = h.g.visible = on;
    h.c.rotation.y += dt * 1.6;
    h.c.position.y = 8 + Math.sin(time * 2) * 0.6;
  });
  let n = 0;
  const lb = W0().lob && playing && !me.dead && !me.rel && !photo && me.wep === 'mortar';
  if ((aimN && !me.dead && me.nn > 0 && !me.guard) || lb) {
    let g;
    if (lb) {
      const m = muz(my, me.wep);
      g = { p: m, v: lobV(lobK[me.wep], m, lobAim()), gv: LOB[lobK[me.wep]].gv };
    } else g = aimToss();
    for (; n < 30; n++) {
      for (let k = 0; k < (lb ? 5 : 3); k++)
        if (fly(g, 0.02) && n > 1) {
          k = 9;
          break;
        }
      dummy.position.copy(g.p);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      dots.setMatrixAt(n, dummy.matrix);
      if (!MP.zero && g.v.y > 0 && g.p.y < floorAt(g.p.x, g.p.z, g.p.y, 0.6) + 1.3 && n > 2) break;
    }
    n = Math.min(30, n + 1);
    if (lb && n > 1) {
      dummy.scale.setScalar(4 + Math.sin(time * 9) * 0.7);
      dummy.updateMatrix();
      dots.setMatrixAt(n - 1, dummy.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
  }
  dots.count = n;
}
/* フラッシュ: 画面を白くする。見ている向き・距離・壁で強さが変わる。
   画面を抑える設定(calm)では、白ではなく灰色で弱める。COM は狙えなくなる */
const FB = { v: 0, el: null };
function flashPop(c, near) {
  wave(c, 46, '#ffffff');
  flash.color.set('#ffffff');
  flash.position.copy(c);
  flash.intensity = calm ? 120 : 900;
  tone('sine', 3200, 3000, 0.9, 0.12 * near);
  hiss('highpass', 5200, 900, 0.3, 0.8 * near);
  for (let i = 0; i < 14; i++) emit(bits, c, rv(70), 0.4, 0.8, 0, '#ffffff', '#cfe6ff', 20);
  const see = (e, d) => {
    const v = c.clone().sub(e),
      l = v.length();
    if (l > NADES.flash.r || cast(e, v.normalize(), l) < l - 5) return 0;
    const a = v.dot(d);
    return (a > 0.55 ? 1 : a > 0 ? 0.55 : 0.15) * clamp(1.25 - l / NADES.flash.r, 0.35, 1);
  };
  if (!me.dead && playing) FB.v = Math.max(FB.v, see(cam.position.clone(), camDir) * 2.3);
  if (COM.on && ri.alive) {
    const q = see(V(ri.pos.x, ri.pos.y + 12, ri.pos.z), V(-Math.sin(ri.yaw), 0, -Math.cos(ri.yaw)));
    COM.blind = Math.max(COM.blind || 0, q * 2.3);
  }
}
function flashTick(dt) {
  if (!FB.v) return;
  FB.v = playing && !me.dead ? Math.max(0, FB.v - dt) : 0;
  if (!FB.el) {
    FB.el = document.createElement('div');
    FB.el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4';
    document.body.append(FB.el);
  }
  FB.el.style.background = calm ? '#7d8288' : '#fff';
  FB.el.style.opacity = Math.min(calm ? 0.75 : 1, FB.v / 0.9);
}
