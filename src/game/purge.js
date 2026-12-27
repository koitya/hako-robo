/* ===== 装甲パージ(C) =====
   潜り・重装・将が、1ラウンドに1回だけ外装を全部吹き飛ばし、中の細い機体になる。元には戻せない。
   中身は MECHS の「名前+N」(config.js の PGK)という別の機体で、m.mech を切り替えるだけ。
   使えるのは、本体が low 倍を切ってから(ref.pg。一度切れば、回復しても使える)。
   脱ぐと、本体の上限が low 倍、シールドの上限が cut 倍になる(部屋主が計算。ref.mech は変えない) */
/* 脱ぎ方: 立ち止まったまま、足から頭へ1段ずつ。lead=最初の1段までの秒、gap=段の間の秒。最後の段で衝撃波が出る */
const PURGE = { r: 46, cut: 0.5, low: 0.6, lead: 0.35, gap: 0.27, arm: 0.34, hold: 0.12, snap: 0.13 },
  PSTEP = [
    ['L.ft', 'Rr.ft'],
    ['L.kn', 'Rr.kn'],
    ['L.th', 'Rr.th'],
    ['hips'],
    ['aL.f', 'aR.f', 'sub'],
    ['aL.u', 'aR.u'],
    ['torso'],
    ['head']
  ],
  PTIME = PURGE.lead + PURGE.gap * (PSTEP.length - 1) + 0.08;
const canPurge = m => !!(MECHS[m.mech] && MECHS[m.mech].pg) && (!net.on || !!ref.pg[m === me ? ME() : 1 - ME()]);
/* 脱いだ後の最初の武器。ほかの枠と重なる時は別の銃にする */
const purgeGun = (M, l) => [M.gun, 'revolver', 'shotgun', 'smg'].find(k => !l.includes(k));
function purgeSkill(dt, lk) {
  const c = !!key.KeyC,
    hit = c && !me.pk && !lk && !(me.stun > 0);
  me.pk = c;
  if (me.pgt > 0) {
    me.pgt -= dt;
    me.vel.x *= Math.exp(-10 * dt);
    me.vel.z *= Math.exp(-10 * dt);
    if (me.pgt <= 0) purgeEnd();
    return;
  }
  const M = MECHS[me.mech];
  if (hit && M.pg) {
    if (canPurge(me)) me.pgq = 1;
    else tone('square', 200, 150, 0.1, 0.12);
  } else if (hit && M.pn && !net.on) {
    /* 的の練習では、もう一度押すと着直せる。何度でも試せる */
    me.mech = M.pn;
    applyKit();
    return;
  }
  /* 空中や近接の途中で押した時は、足が着いてから脱ぎ始める */
  if (me.pgq && M.pg && (me.ground || MP.zero) && !me.mel && !me.ham && !(me.chg > 0) && !me.wire) purgeStart();
}
function purgeStart() {
  const M = MECHS[(me.mech += 'N')],
    old = me.slots[0],
    g = purgeGun(M, me.slots.slice(1));
  /* 将: 中に隠していた刀を抜く */
  if (M.mel !== MECHS[M.pn].mel) me.slots[3] = M.mel;
  me.pgq = 0;
  me.pgt = PTIME;
  me.guard = false;
  if (g !== old) {
    me.slots[0] = g;
    me.mags[g] = WEAPONS[g].mag;
    if (me.wep === old) {
      me.wep = g;
      me.rel = 0;
      me.spin = 0;
    }
  }
}
/* 最後の1段が外れた時: 近くの相手を押し返す */
function purgeEnd() {
  me.pgt = 0;
  me.gauge = Math.min(100, me.gauge + 40);
  if (me.slots[3] === 'uchi' && me.slot !== 3) {
    pick(3);
    tone('sine', 2400, 4200, 0.35, 0.12);
    hiss('highpass', 5200, 7800, 0.35, 0.3);
    flashMsg = '抜刀!';
    flashT = performance.now();
  }
  if (net.on && ri.alive) {
    const d = ri.pos.clone().sub(me.pos),
      l = d.length();
    if (l < PURGE.r) claim('purge', 1 - (l / PURGE.r) * 0.5, d.normalize());
  }
}
/* 部屋主の計算: 脱ぎ始めてからの秒(脱いでいなければ -1) */
const pgAt = [0, 0];
function purgeAge(j, m) {
  const M = MECHS[m.mech];
  if (!M || !M.pn || M.pn !== ref.mech[j]) {
    pgAt[j] = 0;
    return -1;
  }
  const n = performance.now();
  if (!pgAt[j]) pgAt[j] = n;
  return (n - pgAt[j]) / 1000;
}
/* 受けるダメージの倍率。脱いでいる途中は、まだ脱ぐ前の硬さ */
function purgeDf(j, m) {
  const M = MECHS[m.mech],
    a = purgeAge(j, m);
  return (a >= 0 && a < PTIME ? MECHS[M.pn].df : M && M.df) || 1;
}
/* 脱ぎ終わったら、本体とシールドの上限を下げる。変わった時に true */
function purgeRef(j, m) {
  if (!ref.alive[j] || purgeAge(j, m) < PTIME) return false;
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
  if (me.pgt > 0) return [1 - me.pgt / PTIME, 'on f', 'パージ中…'];
  if (me.pgq) return [1, 'on f', '着地したらパージ'];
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
      ...(k === 'heavy' ? B.sub.map(o => [o.u, 'a', 'torso', 'sub']) : [])
    ].filter(q => q[0]);
  for (const q of L) skip.add(q[0]);
  B.root.updateMatrixWorld(true);
  g.shell = L.flatMap(([n, w, b, t]) =>
    purgeCut(n, skip, w).map(s => ({ ...s, b, st: PSTEP.findIndex(q => q.includes(t || b)) }))
  );
  B.ready(k + 'N');
}
/* 殻は、外れる番が来るまで中身の骨についていく(l=骨から見た位置)。骨の子にはしない(一人称の腕の写しに混ざるため) */
const purged = [];
function purgeFx(m, B, k) {
  const g = B.rigs[k],
    n = B.rigs[k + 'N'],
    fp = B === my && FPV.live();
  if (!g || !n) return;
  if (!g.shell) purgeWarm(B, k);
  const at = (r, p) => p.split('.').reduce((q, e) => q[e], r),
    z = (k === 'heavy' ? 1.15 : 1) / B.root.scale.x;
  /* 切り替わった瞬間に姿勢が飛ばないよう、脱ぐ前の姿勢を写す */
  n.hips.position.copy(g.hips.position);
  for (const q of ['hips', 'torso', 'head', ...PSTEP.flat().filter(q => q.includes('.'))])
    at(n, q).rotation.copy(at(g, q).rotation);
  /* 腕は、脱ぐ前の長さまで伸ばしておく */
  B.pga = { t: 0, l: 0, k: clamp((g.aL.f.position.length() * z) / purgeRod(n)[0].y.length() - 1, 0.2, PURGE.arm) };
  purgeArm(B, n, 0);
  B.root.updateMatrixWorld(true);
  for (const s of g.shell) {
    const own = at(g, s.b);
    /* 一人称では、目の前をふさぐ兜と胸は出さない */
    if (fp && (s.b === 'head' || s.b === 'torso')) continue;
    const o = new T.Mesh(s.g, RIG.X.mats.curve),
      b = at(n, s.b),
      l = new T.Matrix4().makeScale(z, z, z);
    if (s.node !== own) l.multiply(s.node.matrix);
    l.multiply(new T.Matrix4().makeTranslation(s.c.x, s.c.y, s.c.z));
    o.visible = !fp;
    scene.add(o);
    purged.push({ o, B, m, b, l, d: s.out.clone(), st: s.st, w: 1, t: 2.2 + R() * 0.7 });
  }
  B.pgs = { t: 0, i: 0, k: m.mech };
  const snd = v => {
    tone('square', 420, 900, 0.07, 0.25 * v);
    hiss('highpass', 5200, 2600, PURGE.lead, 0.3 * v);
  };
  if (B === my) snd(1);
  else from(m.pos, 380, snd);
}
/* 1段ぶん外す。last=最後の段 */
function purgePop(m, B, i, last) {
  const own = B === my,
    c = V(),
    C = m.pos.clone().setY(m.pos.y + 9);
  let k = 0;
  for (const h of purged) {
    if (h.B !== B || !h.w || h.st > i) continue;
    h.w = 0;
    h.o.visible = true;
    h.s = h.o.scale.x;
    c.add(h.o.position);
    k++;
    /* 体の中心から外へ。割った板は、割れた向きへ */
    const d = h.d.lengthSq() < 0.05 ? h.o.position.clone().sub(C).normalize() : h.d.transformDirection(h.b.matrixWorld);
    d.addScaledVector(tmp.copy(h.o.position).sub(C).setY(0).normalize(), 0.7).normalize();
    d.y = Math.max(d.y, 0);
    h.v = d
      .multiplyScalar((last ? 46 : 30) + R() * 12)
      .add(V(0, 13 + R() * 8, 0))
      .add(rv(4));
    h.r = rv(4.5);
    for (let e = 0; e < 3; e++) emit(puffs, h.o.position, rv(20), 0.45, 1.3, 1.9, '#f4f1ea', '#8f9496', 0, 2.6);
    for (let e = 0; e < 2; e++)
      emit(bits, h.o.position, rv(45).add(V(0, 14, 0)), 0.45, 0.5 + R() * 0.7, 0, '#fff2c0', '#ff9a3c', 60);
  }
  if (k) c.multiplyScalar(1 / k);
  else c.copy(C);
  if (last) {
    wave(C, 34, '#fff1cf');
    for (let e = 0; e < 30; e++) {
      const d = rv(1).normalize();
      emit(
        puffs,
        tmp.copy(C).addScaledVector(d, 4),
        d.multiplyScalar(40 + R() * 40),
        0.55,
        1.5,
        2.3,
        '#f4f1ea',
        '#8f9496',
        0,
        2.8
      );
    }
  }
  /* 上へ行くほど少しずつ高い「ボッ」。最後だけ大きい */
  const snd = v => {
    tone('sine', 150 + i * 9, last ? 30 : 46, last ? 0.5 : 0.2, (last ? 1 : 0.8) * v);
    hiss('lowpass', last ? 2600 : 1500, 220, last ? 0.45 : 0.17, (last ? 0.9 : 0.75) * v);
    tone('square', 210 + i * 12, 90, 0.05, 0.22 * v);
  };
  if (own) {
    snd(1);
    bump(last ? 1.4 : 0.45);
    if (last) fovK = Math.max(fovK, 1.2);
  } else from(c, 380, snd);
}
/* 縮む腕: 伸びた腕の中の銀の棒。ひじを根元へ引き込んで、かちっと止まる */
function purgeRod(g) {
  return (g.rod =
    g.rod ||
    [g.aL, g.aR].map(a => {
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
    }));
}
function purgeArm(B, g, dt) {
  const p = B.pga;
  if (!p) return;
  p.t += dt;
  let on = false;
  purgeRod(g).forEach((q, i) => {
    const e = 1 - clamp((p.t - PTIME - PURGE.hold - i * 0.14) / PURGE.snap, 0, 1),
      k = e * e * p.k;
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
    const q = B.pgs;
    if (q) {
      const L = PSTEP.length - 1;
      B.root.updateMatrixWorld(true);
      for (const h of purged)
        if (h.B === B && h.w)
          h.o.matrix.multiplyMatrices(h.b.matrixWorld, h.l).decompose(h.o.position, h.o.quaternion, h.o.scale);
      q.t += dt;
      if (q.k !== k) {
        /* 次のラウンドになった、着直した: まだ付いている殻は消す */
        for (const h of purged) if (h.B === B && h.w) h.t = h.w = 0;
        B.pgs = null;
      } else if (B === my ? m.dead : !m.alive) {
        purgePop(m, B, L, false);
        B.pgs = null;
      } else
        while (B.pgs && q.t >= PURGE.lead + q.i * PURGE.gap) {
          purgePop(m, B, q.i, q.i === L);
          if (++q.i > L) B.pgs = null;
        }
    }
    if (M && M.pn && B.rigs[k]) purgeArm(B, B.rigs[k], dt);
  }
  for (let i = purged.length - 1; i >= 0; i--) {
    const h = purged[i],
      o = h.o;
    if (h.w) continue;
    h.t -= dt;
    if (h.t <= 0 || !h.v) {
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
