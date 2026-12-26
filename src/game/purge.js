/* ===== 装甲パージ(C) =====
   潜り・重装・将が、1ラウンドに1回だけ外装を全部吹き飛ばし、中の細い機体になる。元には戻せない。
   中身は MECHS の「名前+N」(config.js の PGK)という別の機体で、m.mech を切り替えるだけ。
   使えるのは、本体が low 倍を切ってから(ref.pg。一度切れば、回復しても使える)。
   脱ぐと、本体の上限が low 倍、シールドの上限が cut 倍になる(部屋主が計算。ref.mech は変えない) */
const PURGE = { r: 46, go: 95, cut: 0.5, low: 0.6, arm: 0.34, hold: 0.3, snap: 0.13 };
const canPurge = m => !!(MECHS[m.mech] && MECHS[m.mech].pg) && (!net.on || !!ref.pg[m === me ? ME() : 1 - ME()]);
/* 脱いだ後の最初の武器。ほかの枠と重なる時は別の銃にする */
const purgeGun = (M, l) => [M.gun, 'revolver', 'shotgun', 'smg'].find(k => !l.includes(k));
function purgeSkill(dt, lk) {
  const c = !!key.KeyC,
    hit = c && !me.pk && !lk && !(me.stun > 0);
  me.pk = c;
  if (!hit) return;
  /* 的の練習では、もう一度押すと着直せる */
  if (MECHS[me.mech].pn && !net.on) {
    me.mech = MECHS[me.mech].pn;
    applyKit();
    return;
  }
  if (!MECHS[me.mech].pg) return;
  if (!canPurge(me)) return void tone('square', 200, 150, 0.1, 0.12);
  const M = MECHS[(me.mech += 'N')],
    old = me.slots[0],
    g = purgeGun(M, me.slots.slice(1));
  if (g !== old) {
    me.slots[0] = g;
    me.mags[g] = WEAPONS[g].mag;
    if (me.wep === old) {
      me.wep = g;
      me.rel = 0;
      me.spin = 0;
    }
  }
  me.gauge = Math.min(100, me.gauge + 40);
  me.vel.addScaledVector(V(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)), PURGE.go);
  bump(1.6);
  fovK = Math.max(fovK, 1.6);
  if (net.on && ri.alive) {
    const d = ri.pos.clone().sub(me.pos),
      l = d.length();
    if (l < PURGE.r) claim('purge', 1 - (l / PURGE.r) * 0.5, d.normalize());
  }
}
/* 部屋主の計算: 脱いだ側のシールドの上限を下げる。変わった時に true */
function purgeRef(j, m) {
  if (!ref.alive[j] || m.mech !== ref.mech[j] + 'N' || !MECHS[m.mech] || !MECHS[m.mech].pn) return false;
  const q = Math.round(barOf(ref.mech[j]) * PURGE.cut);
  if (ref.bmax[j] <= q) return false;
  ref.bmax[j] = q;
  ref.bar[j] = Math.min(ref.bar[j], q);
  ref.max[j] = Math.round(ref.max[j] * PURGE.low);
  ref.hp[j] = Math.min(ref.hp[j], ref.max[j]);
  return true;
}
/* 本体が low 倍を切ったら、脱げるようになる */
const purgeOpen = j => {
  if (ref.mech[j] in PGK && ref.hp[j] <= ref.max[j] * PURGE.low) ref.pg[j] = 1;
};
let pgWas = 0;
/* 画面の下の表示: [残りの割合, 色, 文] */
function purgeHud(M) {
  if (M.pn) return [0, 'no f', net.on ? 'パージ済み! 身軽だが、もろい' : 'パージ済み! Cで着直す(練習だけ)'];
  const on = canPurge(me),
    a = ME(),
    h = net.on ? ref.hp[a] / (ref.max[a] || 1) : 0;
  if (on && !pgWas && net.on && !me.dead) {
    tone('sine', 520, 1040, 0.16, 0.24);
    setTimeout(() => tone('sine', 780, 1560, 0.2, 0.24), 110);
    flashMsg = 'パージ解禁! C';
    flashT = performance.now();
  }
  pgWas = on ? 1 : 0;
  return on
    ? [1, 'on f', 'C 装甲パージ 使える!']
    : [clamp((1 - h) / (1 - PURGE.low), 0, 1), 'no f', '装甲パージ 本体が' + PURGE.low * 10 + '割を切ると使える'];
}
/* ----- 飛び散る殻 ----- */
/* 骨1つぶんの外装を、中心から見た向きごとに割って、1つずつの板にする */
function purgeCut(node, skip, kind) {
  const inv = node.matrixWorld.clone().invert(),
    M = new T.Matrix4(),
    N3 = new T.Matrix3(),
    v = V(),
    tri = [],
    bb = new T.Box3();
  const walk = o => {
    if (o !== node && skip.has(o)) return;
    const g = o.isMesh && o.geometry,
      a = g && g.attributes;
    if (a && a.color && a.normal && a.uv && !g.index && a.position.count > 2) {
      M.multiplyMatrices(inv, o.matrixWorld);
      N3.getNormalMatrix(M);
      const p = [],
        n = [];
      for (let i = 0; i < a.position.count; i++) {
        v.fromBufferAttribute(a.position, i).applyMatrix4(M);
        bb.expandByPoint(v);
        p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(a.normal, i).applyMatrix3(N3).normalize();
        n.push(v.x, v.y, v.z);
      }
      tri.push({ p, n, c: a.color.array, u: a.uv.array });
    }
    for (const q of o.children) walk(q);
  };
  walk(node);
  if (!tri.length) return [];
  const mid = bb.getCenter(V()),
    by = {};
  for (const { p, n, c, u } of tri)
    for (let i = 0; i < p.length; i += 9) {
      const x = (p[i] + p[i + 3] + p[i + 6]) / 3 > mid.x,
        z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3 > mid.z,
        k = kind === 4 ? (x ? 'x' : '') + (z ? 'z' : '') : kind === 'x' ? '' + x : kind === 'z' ? '' + z : 'a',
        g = (by[k] = by[k] || { p: [], n: [], c: [], u: [] }),
        t = i / 3;
      for (let e = 0; e < 9; e++) {
        g.p.push(p[i + e]);
        g.n.push(n[i + e]);
        g.c.push(c[i + e]);
      }
      for (let e = 0; e < 6; e++) g.u.push(u[t * 2 + e]);
    }
  return Object.values(by).map(q => {
    const g = new T.BufferGeometry();
    for (const [k, a, s] of [
      ['position', q.p, 3],
      ['normal', q.n, 3],
      ['color', q.c, 3],
      ['uv', q.u, 2]
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, s));
    g.computeBoundingBox();
    const c = g.boundingBox.getCenter(V());
    g.translate(-c.x, -c.y, -c.z);
    return { node, g, c, out: c.clone().sub(mid) };
  });
}
/* 殻と中身は、試合前に作っておく(脱いだ瞬間に画面が止まらないように) */
function purgeWarm(B, k) {
  const g = B.rigs[k];
  if (!g || g.shell) return;
  const skip = new Set([
      B.mz,
      B.ball,
      ...(B.belt || []),
      ...(B.dag || []),
      B.blade,
      B.shield,
      ...g.flames,
      ...Object.values(B.guns).flatMap(q => q.o)
    ]),
    L = [
      [g.torso, 4, 'torso'],
      [g.bk, 'z', 'torso'],
      [g.head, 'x', 'head'],
      [g.hips, 4, 'hips'],
      [g.L.th, 'z', 'L.th'],
      [g.Rr.th, 'z', 'Rr.th'],
      [g.L.kn, 'z', 'L.kn'],
      [g.Rr.kn, 'z', 'Rr.kn'],
      [g.L.ft, 'x', 'L.ft'],
      [g.Rr.ft, 'x', 'Rr.ft'],
      [g.aL.u, 'x', 'aL.u'],
      [g.aR.u, 'x', 'aR.u'],
      [g.aL.f, 'z', 'aL.f'],
      [g.aR.f, 'z', 'aR.f'],
      ...(k === 'heavy' ? B.sub.map(o => [o.u, 'a', 'torso']) : [])
    ].filter(q => q[0]);
  for (const q of L) skip.add(q[0]);
  B.root.updateMatrixWorld(true);
  g.shell = L.flatMap(([n, w, b]) => purgeCut(n, skip, w).map(s => ({ ...s, b })));
  B.ready(k + 'N');
}
/* 将は兜から下へ順番に、ほかは一気に外れる */
const purgeWait = (k, b) =>
  k === 'chief'
    ? { head: 0, torso: 0.1, 'aL.u': 0.05, 'aR.u': 0.16, 'aL.f': 0.12, 'aR.f': 0.22, hips: 0.26 }[b] || 0.32
    : k === 'heavy'
      ? /^a/.test(b)
        ? 0
        : b === 'torso'
          ? 0.07
          : 0.13
      : 0;
const purged = [];
function purgeFx(m, B, k) {
  const g = B.rigs[k],
    n = B.rigs[k + 'N'],
    own = B === my,
    fp = own && FPV.live(),
    mat = RIG.X.mats.curve;
  if (!g || !n) return;
  if (!g.shell) purgeWarm(B, k);
  const c = m.pos.clone().setY(m.pos.y + 9);
  for (const s of g.shell) {
    /* 一人称では、目の前をふさぐ兜と胸は出さない */
    if (fp && (s.b === 'head' || s.b === 'torso')) continue;
    const o = new T.Mesh(s.g, mat),
      M = s.node.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(s.c.x, s.c.y, s.c.z)),
      d = s.out.clone().transformDirection(s.node.matrixWorld);
    M.decompose(o.position, o.quaternion, o.scale);
    if (s.out.lengthSq() < 0.05) d.copy(o.position).sub(c).normalize();
    d.y = Math.max(d.y, -0.1);
    const w = fp ? 0 : purgeWait(k, s.b),
      b = w && s.b.split('.').reduce((q, e) => q[e], n);
    scene.add(o);
    if (b) {
      B.root.updateMatrixWorld(true);
      b.attach(o);
    }
    purged.push({
      o,
      w,
      t: 2.2 + R() * 0.7,
      s: o.scale.x,
      m,
      v: d
        .multiplyScalar(48 + R() * 26)
        .add(V(0, 20 + R() * 12, 0))
        .add(rv(8))
        .addScaledVector(m.vel, 0.4),
      r: rv(5)
    });
  }
  B.pga = { t: 0, l: 0, w: k === 'chief' ? 0.3 : 0.08 };
  wave(c, 34, '#fff1cf');
  for (let i = 0; i < 46; i++) {
    const d = rv(1).normalize();
    emit(
      puffs,
      tmp.copy(c).addScaledVector(d, 4),
      d.multiplyScalar(40 + R() * 45),
      0.55,
      1.6,
      2.4,
      '#f4f1ea',
      '#8f9496',
      0,
      2.8
    );
  }
  for (let i = 0; i < 26; i++) emit(bits, c, rv(75).add(V(0, 20, 0)), 0.6, 0.7 + R(), 0, '#fff2c0', '#ff9a3c', 60);
  const snd = v => {
    hiss('highpass', 4200, 500, 0.5, 0.8 * v);
    tone('sine', 120, 34, 0.5, 0.9 * v);
    const q = k === 'chief' ? [0, 60, 120, 180, 250, 330] : [0, 45, 110];
    for (const t of q)
      setTimeout(() => {
        tone('square', 260 + R() * 160, 80, 0.09, 0.32 * v);
        hiss('bandpass', 2400, 700, 0.1, 0.45 * v);
      }, t);
  };
  if (own) snd(1);
  else from(c, 380, snd);
}
/* 縮む腕: 伸びた腕の中の銀の棒。ひじを根元へ引き込んで、かちっと止まる */
function purgeArm(B, g, dt) {
  const p = B.pga;
  if (!g.rod)
    g.rod = [g.aL, g.aR].map(a => {
      const y = a.f.position.clone(),
        o = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 1, 12).translate(0, 0.5, 0), RIG.X.mats.mech);
      const n = o.geometry.attributes.position.count,
        c = new Float32Array(n * 3).fill(0.62);
      o.geometry.setAttribute('color', new T.BufferAttribute(c, 3));
      o.quaternion.setFromUnitVectors(V(0, 1, 0), y.clone().normalize());
      o.position.copy(y);
      o.visible = false;
      a.u.add(o);
      return { a, y, o };
    });
  if (!p) return;
  p.t += dt;
  let on = false;
  g.rod.forEach((q, i) => {
    const e = 1 - clamp((p.t - p.w - PURGE.hold - i * 0.14) / PURGE.snap, 0, 1),
      k = e * e * PURGE.arm;
    q.a.f.position.copy(q.y).multiplyScalar(1 + k);
    q.o.visible = k > 0.01;
    q.o.scale.y = Math.max(0.01, k * q.y.length());
    if (e > 0) on = true;
    else if (p.l === i) {
      p.l = i + 1;
      const s = v => {
        tone('square', 520 - i * 90, 130, 0.07, 0.3 * v);
        hiss('bandpass', 3000, 1200, 0.07, 0.4 * v);
      };
      if (B === my) {
        s(1);
        bump(0.35);
      } else from(ri.pos, 240, s);
    }
  });
  if (!on) B.pga = null;
}
function purgeDraw(dt) {
  for (const [m, B] of [
    [me, my],
    [ri, op]
  ]) {
    const k = m.mech,
      M = MECHS[k];
    if (M && M.pn && B.pgk === M.pn && (B === my ? !m.dead : m.alive && B.root.visible)) purgeFx(m, B, M.pn);
    B.pgk = k;
    if (M && M.pn && B.rigs[k]) purgeArm(B, B.rigs[k], dt);
  }
  for (let i = purged.length - 1; i >= 0; i--) {
    const h = purged[i],
      o = h.o;
    if (h.w > 0) {
      h.w -= dt;
      if (h.w > 0 && o.parent && o.parent !== scene) continue;
      scene.attach(o);
      h.s = o.scale.x;
      for (let e = 0; e < 3; e++) emit(puffs, o.position, rv(22), 0.35, 1, 1.4, '#f4f1ea', '#8f9496', 0, 2.6);
    }
    h.t -= dt;
    if (h.t <= 0) {
      scene.remove(o);
      purged.splice(i, 1);
      continue;
    }
    if (!MP.zero) h.v.y -= TUNE.gravity * 1.3 * dt;
    o.position.addScaledVector(h.v, dt);
    const f = MP.zero ? -1e9 : floorAt(o.position.x, o.position.z, o.position.y + 3) + 0.9;
    if (o.position.y < f) {
      o.position.y = f;
      h.v.y = Math.abs(h.v.y) * 0.28;
      h.v.x *= 0.6;
      h.v.z *= 0.6;
      h.r.multiplyScalar(0.5);
    }
    o.rotation.x += h.r.x * dt;
    o.rotation.y += h.r.y * dt;
    o.rotation.z += h.r.z * dt;
    o.scale.setScalar(h.s * Math.min(1, h.t * 3));
  }
}
