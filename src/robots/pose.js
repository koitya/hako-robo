function lobAim() {
  const o = cam.position,
    w = cast(o, camDir, 900),
    h = castFoe(o, camDir, w);
  return o.clone().addScaledVector(camDir, h.f ? h.t + 2 : Math.max(w, 30));
}
/* 走りより速く地面を滑っている間は、走る動きではなくダッシュと同じ姿勢にする */
function sliding(m) {
  const h = m === hm ? 0 : Math.hypot(m.vel.x, m.vel.z);
  m.skid =
    !m.wr && !!m.ground && !m.boost && !m.mel && h > TUNE.walk * MECHS[m.mech].speed * (m.rage > 0 ? 1.35 : 1) * 1.15;
}
/* 本体。壁走りの傾きを足す pose() は game/wallrun.js */
/* 近接の見た目: 刃に付いている物のうち、選んだ武器だけを見せる。砕氷の錨と騎士の長剣は、固有の近接の時だけ */
function melShow(B, w) {
  const key = w + B.mech;
  if (B.mw === key) return;
  B.mw = key;
  const own = B.mech === 'saihyo' ? B.anc : B.mech === 'kishi' ? B.swd : null;
  for (const g of [B.blade, ...B.dag])
    for (const c of g.children) {
      const u = c.userData;
      if (u.hid === undefined) u.hid = !c.visible && c !== B.anc && c !== B.swd && !u.mel;
      const alt = MELB[w] || w === 'spear' || w === 'saw';
      c.visible = u.mel
        ? u.mel === w
        : !alt && !u.hid && (g !== B.blade || (own ? c === own : c !== B.anc && c !== B.swd));
    }
}
/* ハンドガトリングの銃身を回す */
function gatSpin(B, me, dt) {
  if (me.wep !== 'gat') return;
  if (!B.gatB) {
    B.gatB = [];
    for (const o of B.guns.gat.o) o.traverse(q => q.userData.br2 && B.gatB.push(q));
  }
  B.gsp = B === my ? me.spin : damp(B.gsp || 0, B.mzT > -0.25 ? 1 : 0, 6, dt);
  for (const q of B.gatB) q.rotation.y += dt * B.gsp * 30;
}
/* 横なぎの時の、前腕のひねり */
const WRY = PI / 2;
function pose0(B, me, dt, mv, fx, fz) {
  if (isC(me.mech)) return poseC(B, me, dt, mv, fx, fz);
  if (me.mech === 'dango') return DANGO.pose(B, me, dt);
  if (B.cu) {
    B.mech = me.mech;
    B.setMech(me.mech);
  }
  if (B.rig && B.rig.sv) {
    const g = B.rig,
      a = g.sv;
    g.aL.u.rotation.set(a[0], a[1], a[2]);
    g.aL.f.rotation.set(a[3], 0, a[6]);
    g.aR.u.rotation.set(a[4], 0, a[5]);
    g.aR.f.rotation.set(a[7], 0, a[8]);
    g.sv = null;
  }
  const { root, hips, L, Rr, torso, head, aL, aR, mz, jets, arc } = B,
    mine = B === my,
    p = me.pos,
    v = me.vel,
    ml = me.mel;
  let want = ml && (ml.f || ml.swing < 0) ? Math.atan2(-ml.d.x, -ml.d.z) : me.yaw;
  let df = want - me.face;
  df = Math.atan2(Math.sin(df), Math.cos(df));
  me.face += df * (1 - Math.exp(-(ml ? 24 : 16) * dt));
  root.position.copy(p);
  sliding(me);
  zeroLean(B, me, dt);
  const s = Math.sin(me.face),
    c = Math.cos(me.face),
    lf = -(v.x * s + v.z * c),
    lr = v.x * c - v.z * s,
    sp = Math.hypot(lf, lr);
  const dv = me.boost && !me.ground && v.y < -50 && me.mech === 'quad',
    /* 体ごと倒している間は、腰だけの傾きは控えめ */
    zk = 1 - 0.75 * (me.la || 0);
  const qd = me.mech === 'quad';
  hips.rotation.x = damp(
    hips.rotation.x,
    ((qd && B.rig && B.rig.sx) || 0) +
      (dv ? -1.15 : -clamp(lf / 150, -0.5, 0.62) * (ml ? 1.25 : 1) * zk) * (qd ? 0.16 : 1),
    9,
    dt
  );
  hips.rotation.z = damp(
    hips.rotation.z,
    ((qd && B.rig && B.rig.sz) || 0) - clamp(lr / 190, -0.45, 0.45) * zk * (qd ? 0.2 : 1),
    9,
    dt
  );
  const back = fz < -0.1;
  let ly = mv && !ml ? Math.atan2(-fx * (back ? -1 : 1), Math.abs(fz) + 0.001) : 0;
  ly = clamp(ly, -(B.rig ? 1.2 : 0.9), B.rig ? 1.2 : 0.9);
  me.legYaw = damp(me.legYaw, ly, 9, dt);
  const lw = B.rig ? 1 : 0.8;
  hips.rotation.y = me.legYaw * lw;
  torso.rotation.y = -me.legYaw * lw + (ml ? 0 : -0.1);
  me.crouch = damp(me.crouch, 0, 6, dt);
  let a1,
    k1,
    a2,
    k2,
    drop = 0;
  const stepSnd = () => {
    if (HV()) rikuStep(me, mine);
    const n0 = sp > 40 ? 1.3 : 1;
    if (mine) {
      bump(0.11 * n0);
      SMP.play('step', n0);
      tone('sine', 85, 38, 0.14, 0.3 * n0);
      hiss('lowpass', 420, 90, 0.12, 0.25 * n0);
    } else
      from(p, 190, n => {
        SMP.play('step', 1.6 * n);
        tone('sine', 85, 38, 0.14, 0.6 * n);
        hiss('lowpass', 420, 90, 0.12, 0.5 * n);
      });
    if (B.rig && B.rig.run && me.mech === 'fast') {
      const n = mine ? 1 : 0.7;
      if (mine) {
        bump(0.3);
        fovK = Math.max(fovK, 1.07);
      }
      (mine ? f => f(1) : f => from(p, 260, f))(m => {
        tone('sine', 150, 32, 0.24, 0.6 * m * n);
        hiss('lowpass', 1500, 120, 0.2, 0.55 * m * n);
        hiss('bandpass', 500, 2600, 0.28, 0.3 * m * n);
      });
      for (let i = 0; i < 16; i++)
        emit(
          i % 4 ? puffs : bits,
          tmp.set(p.x, p.y + 0.5, p.z).add(rv(2)),
          V(-v.x * (0.2 + R() * 0.35), 8 + R() * 26, -v.z * (0.2 + R() * 0.35)).add(rv(14)),
          0.4 + R() * 0.5,
          i % 4 ? 2 : 0.9,
          1.6,
          i % 4 ? '#c4baa8' : '#6b6259',
          '#8b867d',
          i % 4 ? 6 : 90,
          2
        );
    }
    if (me.boost && sp > 50) {
      const a = me.face,
        q = tmp2.set(p.x + Math.sin(a) * 3, p.y + 0.6, p.z + Math.cos(a) * 3);
      wave(q, 9, '#ffe6c4');
      for (let i = 0; i < 9; i++)
        emit(
          i % 3 ? puffs : bits,
          tmp.copy(q).add(rv(2.4)),
          V(-v.x * 0.28, 9 + R() * 16, -v.z * 0.28).add(rv(16)),
          0.35 + R() * 0.35,
          i % 3 ? 1.8 : 0.7,
          1.8,
          i % 3 ? '#cfc6b4' : '#ffe9b0',
          i % 3 ? '#8b867d' : '#ff9a3c',
          i % 3 ? 0 : 60,
          2.2
        );
    }
  };
  if (B.rig) {
    if (sp > 4) me.walk += dt * clamp(sp / 30, 0.4, 1.4) * 7.4 * (HV() ? RIKU.step : 1);
    RIG.legs(B, me, dt, mv, back, sp / root.scale.x, ml, stepSnd);
  } else {
    if (me.ground && !me.boost && sp > 4 && !ml) {
      me.walk += dt * clamp(sp / 30, 0.4, 1.4) * 7.4;
      const w = me.walk * (back ? -1 : 1),
        q = clamp(sp / 28, 0, 1);
      a1 = Math.sin(w) * 0.62 * q;
      a2 = -a1;
      k1 = -(0.25 + Math.max(0, Math.cos(w)) * 0.95) * q;
      k2 = -(0.25 + Math.max(0, -Math.cos(w)) * 0.95) * q;
      a1 += 0.15;
      a2 += 0.15;
      drop = 0.5 + Math.abs(Math.sin(w)) * 0.7;
      if (Math.sign(Math.cos(w)) !== B.foot) {
        B.foot = Math.sign(Math.cos(w));
        if (mine) {
          bump(0.11);
          tone('sine', 85, 38, 0.14, 0.4);
          hiss('lowpass', 420, 90, 0.12, 0.25);
        } else
          from(p, 170, n => {
            tone('sine', 85, 38, 0.14, 0.8 * n);
            hiss('lowpass', 420, 90, 0.12, 0.5 * n);
          });
      }
    } else if (me.ground && me.boost && me.mech !== 'fast') {
      a1 = 0.95;
      k1 = -1.35;
      a2 = 0.35;
      k2 = -1.05;
      drop = 2.1;
    } else if (me.ground) {
      const b = me.boost ? 0.55 : 0.1;
      a1 = b + 0.12;
      a2 = b - 0.35 * (me.boost ? 1 : 0.4);
      k1 = -b * 2;
      k2 = -b * 1.4;
      drop = me.boost ? 1.4 : 0.1;
    } else {
      a1 = 0.75;
      k1 = -1.25;
      a2 = -0.2;
      k2 = -0.5;
    }
    const cr = me.crouch * 0.95;
    a1 += cr;
    a2 += cr;
    k1 -= cr * 2;
    k2 -= cr * 2;
    drop += 8 * (1 - Math.cos(Math.min(cr, 1.2)));
    const k = 16;
    for (const [g, a, b] of [
      [L, a1, k1],
      [Rr, a2, k2]
    ]) {
      g.th.rotation.x = damp(g.th.rotation.x, a, k, dt);
      g.kn.rotation.x = damp(g.kn.rotation.x, b, k, dt);
      g.ft.rotation.x = me.ground ? -(g.th.rotation.x + g.kn.rotation.x + hips.rotation.x) : -0.5;
    }
    hips.position.y = damp(hips.position.y, 8.7 - drop + Math.sin(time * 2) * 0.08, 20, dt);
    B.gs = damp(B.gs || 0, me.ground && !me.boost && !ml && sp <= 4 ? 0.13 : 0, 9, dt);
    L.th.rotation.z = -B.gs;
    Rr.th.rotation.z = B.gs;
    L.ft.rotation.z = B.gs;
    Rr.ft.rotation.z = -B.gs;
  }
  for (const k in B.guns)
    for (const o of B.guns[k].o) o.visible = me.wep === k && !(k === 'uzi' && me.guard && o === B.guns.uzi.o[1]);
  const mb = melBase(me.wep);
  B.aL.f.rotation.y = B.aR.f.rotation.y = 0;
  melShow(B, me.wep);
  B.blade.visible = ['blade', 'spear', 'saw'].includes(mb);
  for (const o of B.dag) o.visible = mb === 'dagger';
  B.ball.visible = me.wep === 'nade' && me.thr <= 0;
  if (B.ball.visible) B.ball.scale.setScalar(me.mech === 'lady' ? 0.68 : 1);
  if (B.ball.visible) for (const k in B.BG) B.BG[k].visible = k === (B === my ? kit.nade : me.nk || 'frag');
  if (B.mech !== me.mech) {
    B.mech = me.mech;
    B.setMech(me.mech);
  }
  B.wall.visible = me.guard;
  if (me.guard) B.wall.material.opacity = 0.1 + Math.sin(time * 9) * 0.02;
  if (me.stun > 0) {
    hips.rotation.z += Math.sin(time * 38) * 0.05;
    if (R() < dt * 30) emit(bits, tmp.set(p.x, p.y + 11, p.z).add(rv(6)), rv(20), 0.3, 0.5, 0, '#fff08a', '#ffd02a', 0);
  }
  me.recoil = damp(me.recoil, 0, 13, dt);
  const pt = me.pitch - hips.rotation.x - me.lx;
  torso.rotation.x = pt * 0.3 - me.crouch * 0.3;
  head.rotation.x = clamp(pt * 0.4, -0.5, 0.5);
  const up = 0.55 - me.recoil * 0.18,
    r = me.rel ? 0.7 : me.sw > 0 ? 0.9 : 0;
  aR.u.rotation.x = damp(aR.u.rotation.x, up + pt * 0.35, 20, dt);
  aR.f.rotation.x = damp(aR.f.rotation.x, PI / 2 - up + pt * 0.35 + me.recoil * 0.32 - r * 1.4, 24, dt);
  aR.u.rotation.z = 0.12;
  const wk = mb,
    hs = me.ham && me.ham.ph;
  if (['blade', 'spear', 'saw', 'nade', 'tackle', 'bash'].includes(wk)) {
    aR.u.rotation.x = me.boost ? -0.45 : 0.1;
    aR.f.rotation.x = 0.6;
  } else if (wk === 'drone') {
    aR.u.rotation.x = me.boost ? -0.45 : -0.16;
    aR.u.rotation.z = me.boost ? 0.25 : 0.05;
    aR.f.rotation.x = me.boost ? 0.5 : 0.34;
    if (!me.boost) {
      /* 胸を張って、顎を引く */ torso.rotation.x += mv ? 0.03 : 0.1;
      head.rotation.x -= mv ? 0.08 : 0.24;
    }
  } else if (wk === 'swarm') {
    aR.u.rotation.x = 0.25;
    aR.f.rotation.x = 0.9;
  } else if (wk === 'dagger') {
    aR.u.rotation.x = me.boost ? 1.1 : me.ground ? 0.5 : 0.2;
    aR.f.rotation.x = me.boost ? 0.5 : me.ground ? 1.5 : 0.1;
  } else if (wk === 'hammer') {
    aR.u.rotation.x = hs === 'spin' ? 2.7 : hs ? 1.3 : 0.2;
    aR.f.rotation.x = hs === 'spin' ? 0.3 : hs ? 0.2 : 0.5;
  } else if (wk === 'pile') {
    const q = me.charging ? 1 : 0;
    aR.u.rotation.x = damp(aR.u.rotation.x, q ? -0.75 : 0.3, 14, dt);
    aR.f.rotation.x = damp(aR.f.rotation.x, q ? 2.1 : 1.2, 14, dt);
    if (q) torso.rotation.y -= 0.45;
  }
  if (me.charging) {
    const n = mine
      ? me.wep === 'pile'
        ? me.pc / WEAPONS.pile.time
        : me.chg / WEAPONS.charge.time
      : clamp((B.cg = (B.cg || 0) + dt) / WEAPONS[me.wep === 'pile' ? 'pile' : 'charge'].time, 0, 1);
    (me.wep === 'pile' ? B.guns.pile : B.guns.charge).m[0].add(mz);
    mz.scale.setScalar(4 + n * 16 + Math.sin(time * 50) * 2);
    B.mzT = Math.max(B.mzT, 0.05);
  } else B.cg = 0;
  drawHam(B, me, dt);
  drawTos(B, me, dt);
  drawPile(B, me, dt);
  drawDrn(B, me, dt);
  B.guns.drone.o[0].visible = false;
  if (me.mech === 'drone') {
    const on = !me.drn && !(me.dcd > 0);
    B.bk.visible = on;
  }
  if (ml) {
    const q = ml.swing < 0 ? 0 : clamp(ml.swing / 0.14, 0, 1),
      e = q * q * (3 - 2 * q),
      k = melBase(ml.k),
      /* 大太刀は、2発目がとどめの振り下ろし */
      hi = ml.k === 'katana' && (ml.i | 0) === 1 ? 2 : ml.i | 0,
      odd = hi % 2,
      sg = odd ? -1 : 1;
    arc.material.opacity = 0;
    if (k === 'blade' || k === 'dagger') {
      const R1 = k === 'dagger' && odd,
        A = R1 ? aR : aL,
        x = R1 ? -1 : 1;
      if (hi === 2 && ml.k !== 'knuckle' && ml.k !== 'kata') {
        A.u.rotation.set(lerp(3, 0.4, e), 0, 0);
      } else
        A.u.rotation.set(
          k === 'blade' && odd ? 1.35 : lerp(2.75, 0.35, e),
          0,
          x * (k === 'blade' && odd ? lerp(1.1, -1, e) : lerp(-0.75, 0.9, e))
        );
      A.f.rotation.x = lerp(0.5, 0.1, e);
      /* 手首: 振りかぶる時は刃を後ろへ倒し、振り切る時に前へ返す。横なぎは前腕ごとひねって刃を寝かせる */
      if (k === 'blade') {
        B.blade.rotation.set(odd ? lerp(1.35, 0.3, e) : lerp(1.45, 0.45, e), 0, 0);
        if (odd) A.f.rotation.y = WRY;
      }
      torso.rotation.y = (R1 ? -1 : 1) * sg * (k === 'dagger' ? sg : 1) * lerp(0.75, -0.75, e);
      if (ml.swing >= 0 && ml.swing < 0.33) {
        arc.position.copy(p);
        arc.position.y += 12;
        const c = ml.k === 'katana' ? 1.35 : k === 'dagger' ? 0.7 : 1;
        arc.scale.setScalar(c);
        arc.rotation.set(hi === 2 ? -0.15 : odd ? -1.45 : -1.15, 0, 0, 'YXZ');
        arc.rotation.y = me.face;
        arc.rotation.z = hi === 2 ? 2.6 - e * 1.9 : odd ? 0.2 + e * 1.4 : 2.0 - e * 1.7;
        if (hi === 2) arc.rotation.y += PI / 2;
        arc.material.opacity = ml.k === 'knuckle' ? 0 : Math.max(0, 1 - ml.swing / 0.3) * 0.85;
      }
    } else if (k === 'spear') {
      /* 突き: 引いてから、体ごと一直線に伸ばす */
      const t = ml.swing < 0 ? 0 : e;
      aL.u.rotation.set(lerp(-0.75, 1.05, t), 0, 0.12);
      aL.f.rotation.x = lerp(1.5, 0.08, t);
      torso.rotation.y = lerp(0.85, -0.8, t);
      torso.rotation.x += 0.16;
      /* 穂先は、いつも前を向く */
      B.blade.rotation.x = 1.5 - aL.u.rotation.x - aL.f.rotation.x;
      if (ml.swing >= 0 && ml.swing < 0.06)
        for (let i = 0; i < 5; i++)
          emit(
            bits,
            tmp
              .copy(p)
              .setY(p.y + 11)
              .add(rv(3)),
            V(-Math.sin(me.face), 0, -Math.cos(me.face)).multiplyScalar(120).add(rv(16)),
            0.18,
            0.5,
            0,
            '#ffffff',
            '#bfe9ff',
            0
          );
    } else if (k === 'saw') {
      const j = Math.sin(time * 78) * 0.035,
        t = ml.swing < 0 ? 0.35 : 1;
      aL.u.rotation.set(lerp(0.1, 0.75, t) + j, 0, 0.12);
      aL.f.rotation.x = lerp(1.0, 0.25, t);
      B.blade.rotation.x = 1.55 - aL.u.rotation.x - aL.f.rotation.x;
      torso.rotation.y = -0.5 + j;
      torso.rotation.x += 0.12;
      if (ml.swing >= 0 && R() < dt * 70)
        emit(bits, B.blade.localToWorld(tmp2.set(0, -7, 0)).clone(), rv(50), 0.3, 0.5, 0, '#ffe9a8', '#ff7a3c', 50);
    } else if (k === 'bash') {
      aL.u.rotation.set(lerp(0.4, 1.5, e), 0, 0.35);
      aL.f.rotation.x = lerp(1.5, 0.1, e);
      torso.rotation.y = lerp(0.8, -0.7, e);
    } else if (k === 'pile') {
      const hv = me.mech === 'heavy',
        A = hv ? aL : aR;
      A.u.rotation.x = ml.swing < 0 ? -0.5 : lerp(-0.3, 1.5, e);
      A.f.rotation.x = ml.swing < 0 ? 1.9 : lerp(1.6, 0.05, e);
      torso.rotation.y = (hv ? -1 : 1) * lerp(-0.8, 0.6, e);
      torso.rotation.x += 0.2;
      if (ml.swing >= 0 && ml.swing < 0.05) {
        B.mzT = 0.09;
        B.guns.pile.m[0].add(mz);
        mz.scale.setScalar(20);
      }
    } else {
      torso.rotation.y = -0.75;
      torso.rotation.x += 0.35;
      aL.u.rotation.set(0.5, 0, 0.4);
      aL.f.rotation.x = 1.7;
    }
  } else {
    arc.material.opacity = 0;
    const bl = ['blade', 'spear', 'saw', 'dagger'].includes(mb),
      dg = mb === 'dagger',
      uz = me.wep === 'uzi',
      sw = Math.sin(me.walk) * 0.15 * (mv ? 1 : 0);
    /* 左腕: 投げ > ガード > ダッシュ(腕を前に出して刃は体の前で水平) > 空中(刃は下向き) > 構え */
    const [u, z, f, q] =
      me.thr > 0
        ? [me.thr > 0.2 ? 2.7 : 0.7, -0.14, 0.5, 0]
        : me.guard
          ? [0.5, 0.32, 1.0, 0]
          : uz
            ? [up + pt * 0.35, -0.12, PI / 2 - up + pt * 0.35 - (me.rel ? 1 : 0), 0]
            : me.wep === 'charge' || me.wep === 'mini'
              ? [0.9 + pt * 0.4, 0.45, 0.7 + pt * 0.4, 0]
              : bl && me.boost
                ? mb === 'dagger'
                  ? [0.5, -0.3, 0.9, 0]
                  : /* 走る間は、肩にかつぐ */ [0.4 - hips.rotation.x * 0.5, -0.12, 1.7, 1.5]
                : me.boost
                  ? [-0.5, -0.45, 0.55, 0]
                  : me.wep === 'drone'
                    ? [-0.16, -0.05, 0.34, 0]
                    : me.wep === 'swarm'
                      ? [0.25, -0.14, 0.9, 0]
                      : bl && !me.ground
                        ? [0.3, -0.3, 0.25, 1.1]
                        : dg
                          ? [0.5, -0.1, 1.5, 0]
                          : bl
                            ? [0.3 + sw, -0.14, 1.0, mb === 'spear' ? 0.75 : mb === 'saw' ? 0.5 : 1.15]
                            : me.wep === 'nade'
                              ? [aimN && mine ? 2.5 : 0.7, -0.2, 1.2, 0]
                              : [0.25 + sw, -0.14, 0.55, 0];
    const h = me.thr > 0 ? 26 : 12;
    aL.u.rotation.x = damp(aL.u.rotation.x, u, h, dt);
    aL.u.rotation.z = damp(aL.u.rotation.z, z, h, dt);
    aL.f.rotation.x = damp(aL.f.rotation.x, f, h, dt);
    B.blade.rotation.set(damp(B.blade.rotation.x, bl ? q || 1.1 : 0, h, dt), 0, 0);
  }
  /* 全力疾走: 脚と逆の肩を前に出して、胴をひねり、腕を大きく振る。撃つ間は右腕だけ狙いに戻す */
  if (B.rig) {
    const g = B.rig,
      free = !ml && me.thr <= 0 && !me.guard,
      sh =
        me.recoil > 0.07 ||
        me.ads > 0.2 ||
        me.charging ||
        me.rel > 0 ||
        (mine && btn.l) ||
        me.wep === 'mini' ||
        me.wep === 'hammer';
    g.tw = damp(g.tw || 0, g.run && free ? 1 : 0, 7, dt);
    g.aw = damp(g.aw || 0, g.run && free && !sh ? 1 : 0, sh ? 22 : 7, dt);
    if (g.tw > 0.01) {
      const c = Math.cos((g.ph - 0.02) * Math.PI * 2),
        t = c * 0.34 * g.tw,
        k = g.tw,
        q = g.aw * g.tw;
      torso.rotation.y += t;
      torso.rotation.z = -c * 0.07 * g.tw;
      head.rotation.y = -t * 0.9;
      hips.rotation.y -= c * 0.1 * g.tw;
      aL.u.rotation.x = lerp(aL.u.rotation.x, -0.15 - c * 0.5, k);
      aL.u.rotation.z = lerp(aL.u.rotation.z, -0.16, k);
      aL.f.rotation.x = lerp(aL.f.rotation.x, 0.75 - c * 0.2, k);
      aR.u.rotation.x = lerp(aR.u.rotation.x, -0.1 + c * 0.45, q);
      aR.f.rotation.x = lerp(aR.f.rotation.x, 0.9 + c * 0.2, q);
    } else {
      torso.rotation.z = 0;
      head.rotation.y = 0;
    }
  }
  if (B.rig && B.rig.quad) {
    if (B.root.visible) RIG.mount(B, me, B === my ? [kit.far, kit.near, kit.mel] : ri.load || [], dt);
  } else if (B.rig) {
    if (me.mech === 'heavy') RIG.four(B, me, B === my ? [kit.far, kit.near, kit.mel] : ri.load || [], dt, ml, up, pt);
    const g = B.rig,
      dp = me.wep === 'drone' && !ml && !me.boost ? 1 : 0;
    aL.f.rotation.z = damp(aL.f.rotation.z, dp * 0.06, 9, dt);
    aR.f.rotation.z = damp(aR.f.rotation.z, dp * -0.06, 9, dt);
    if (me.mech !== 'heavy') {
      const sw =
        g.run &&
        !(me.recoil > 0.07 || me.ads > 0.2 || (mine && btn.l)) &&
        ['pistol', 'uzi', 'revolver'].includes(me.wep);
      g.sv = [
        aL.u.rotation.x,
        aL.u.rotation.y,
        aL.u.rotation.z,
        aL.f.rotation.x,
        aR.u.rotation.x,
        aR.u.rotation.z,
        aL.f.rotation.z,
        aR.f.rotation.x,
        aR.f.rotation.z
      ];
      RIG.hold(
        B,
        me,
        dt,
        !ml && !sw && !me.dead,
        me.thr > 0 || (me.mech === 'guard' && (me.guard || me.wep === 'pistol' || me.wep === 'uzi')),
        mine
      );
      g.kn = damp(g.kn || 0, me.mech === 'drone' && me.drn && me.ground ? 1 : 0, 8, dt);
      if (g.kn > 0.01) {
        const w = g.kn;
        torso.rotation.x -= 0.4 * w;
        head.rotation.x -= 0.22 * w;
        torso.rotation.y -= 0.12 * w;
        RIG.kneel(B, me, w);
      }
      g.wz = damp(
        g.wz || 0,
        me.mech === 'drone' &&
          ['drone', 'nade', 'blade'].includes(me.wep) &&
          me.ground &&
          !me.boost &&
          !ml &&
          me.thr <= 0 &&
          sp > 4
          ? 1
          : 0,
        8,
        dt
      );
      if (g.wz > 0.01) {
        /* 腰は動かさない(足が滑るので)。肩と腕だけを脚と逆に振る */ const w = g.wz,
          c = Math.cos(g.ph * Math.PI * 2 - 0.2);
        torso.rotation.y += c * 0.15 * w;
        head.rotation.y = -c * 0.13 * w;
        aL.u.rotation.x += (0.06 - c * 0.36) * w;
        aR.u.rotation.x += (0.06 + c * 0.36) * w;
        aL.f.rotation.x += (0.1 - c * 0.14) * w;
        aR.f.rotation.x += (0.1 + c * 0.14) * w;
        g.hz0 = 1;
      } else if (g.hz0) {
        head.rotation.y = 0;
        g.hz0 = 0;
      }
    }
  }
  if (me.wep === 'saw' && B.sawC) {
    B.sawV = damp(B.sawV || 0, ml ? 1 : 0.12, 9, dt);
    B.sawT = ((B.sawT || 0) + dt * B.sawV * 26) % 1;
    B.sawC.position.y = -B.sawT * 0.8;
  }
  gatSpin(B, me, dt);
  extra(B, me, dt);
  if (B.lens)
    B.lens.position.x = damp(
      B.lens.position.x,
      me.ads > 0.3 ? 0 : me.boost ? 0.3 : B.lens.userData.x + Math.sin(time * 0.7) * 0.2,
      5,
      dt
    );
  if (
    (me.mech === 'std' || me.mech === 'heavy' || me.mech === 'drone' || qd) &&
    me.ground &&
    (sp > 50 || (ml && sp > 40)) &&
    R() < dt * 70
  ) {
    const g = R() < 0.5 ? L : Rr;
    g.ft.getWorldPosition(tmp);
    tmp.y = p.y + 0.4;
    emit(bits, tmp, V(-v.x * 0.25, 8 + R() * 14, -v.z * 0.25).add(rv(14)), 0.35, 0.35, 0, '#fff2b0', '#ff8a2a', 50);
  }
  if (me.wep === 'mini') {
    B.sp = mine ? (me === hm ? 0.12 : me.spin) : damp(B.sp || 0, B.mzT > -0.25 ? 1 : 0, 3, dt);
    B.barrel.rotation.y += dt * B.sp * 26;
  }
  B.mzT -= dt;
  mz.visible = B.mzT > 0;
  const j =
    ml && ml.swing < 0
      ? 1.5
      : me.pw > 0
        ? 0.35 + me.pw * 0.9
        : me.tb > 0 && !ml
          ? 2.7
          : me.boost
            ? 1.25
            : me.jet
              ? 1
              : 0.12;
  /* 宇宙空間では burner.js の青い炎だけにする */
  for (const g of jets) {
    /* 足の裏は、噴かしている時だけ */
    if (me.zj || (g.userData.sole && !me.boost && !me.jet)) {
      g.scale.setScalar(0.001);
      continue;
    }
    const n = damp(g.scale.y, j * (0.8 + R() * 0.4), 22, dt);
    g.scale.set(0.6 + n * 0.4, n, 0.6 + n * 0.4);
    if (!B.rig) g.rotation.x = damp(g.rotation.x, me.boost ? -0.55 : -0.15, 10, dt);
  }
  if (B.rig) {
    RIG.pist(B.rig);
    trail(B, me, dt, sp);
  }
  if (!me.zj && (me.boost || me.jet || (ml && ml.swing < 0)) && R() < dt * 60) {
    jets[(R() * jets.length) | 0].getWorldPosition(tmp);
    emit(
      puffs,
      tmp,
      V(-v.x * 0.1, -22, -v.z * 0.1).add(rv(5)),
      0.25 + R() * 0.2,
      0.9,
      me.tb > 0 ? 0.2 : 0.8,
      me.tb > 0 ? TB(B)[1] : '#ffc75a',
      me.tb > 0 ? TB(B)[0] : '#8d7a88',
      0,
      2
    );
    if (me.ground)
      emit(
        puffs,
        tmp.set(p.x + (R() - 0.5) * 7, p.y + 0.6, p.z),
        V(-v.x * 0.25, 5, -v.z * 0.25).add(rv(8)),
        0.6,
        1.2,
        1.8,
        '#c4baa8',
        '#8b867d',
        0,
        2
      );
  }
  if (!mine && (me.boost || me.jet)) {
    B.puff -= dt;
    if (B.puff < 0) {
      B.puff = 0.12;
      from(p, 230, n => hiss('bandpass', 520, 380, 0.24, 0.5 * n));
    }
  }
  if (mine && jetG && playing) {
    const t = AC.currentTime;
    jetG.gain.setTargetAtTime(j > 1 ? 0.42 : j > 0.5 ? 0.3 : 0.015, t, 0.05);
    jetF.frequency.setTargetAtTime(me.boost ? 620 : 380, t, 0.08);
  }
}
