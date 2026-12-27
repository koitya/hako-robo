/* ===== 動き ===== */
/* 盾を構えた前腕の向き: 斜め上を向き、外側の面が正面になる */
const GQ = new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().makeBasis(V(0, 0, 1), V(-0.62, -0.785, 0), V(0.785, -0.62, 0))
);
/* 可変スラスター: 噴射が進む向きの真後ろへ向くよう、4枚の羽を首振りモーターのように正確に回す。
   加速 → 一定の速さ → 減速して、ぴたっと止まる。揺れや行き過ぎは付けない */
const FIN = { v: 16, a: 190, dead: 0.004, dn: V(0, -1, 0), d: V(), l: V(), q: new T.Quaternion(), m: new T.Matrix4() };
function finServo(n, m, dt, busy) {
  const v = m.vel,
    fly = !busy && (m.boost || m.jet || m.tb > 0 || !m.ground),
    push = m.boost || m.jet || m.tb > 0 || m.zj,
    d = FIN.d.set(v.x, push ? v.y : 0, v.z),
    l = d.length(),
    w = clamp(l / 40, 0, 1);
  if (l > 0.01) d.multiplyScalar(-w / l);
  /* 遅い時と、真上へ噴かす時は下向きに支える */
  d.y -= 1 - w + (m.jet ? 0.5 : 0);
  d.normalize();
  for (const o of n.fins) {
    const [sd, i] = o.userData.fin,
      S = o.userData.sv || (o.userData.sv = { r: o.quaternion.clone(), t: o.quaternion.clone(), w: 0 });
    let to = S.r;
    if (fly) {
      const a = FIN.l
        .copy(d)
        .applyQuaternion(FIN.q.setFromRotationMatrix(FIN.m.extractRotation(o.parent.matrixWorld)).invert());
      /* 前へ噴く時は、体の外側をよけて通す。4枚は決まった角度だけ開いて並ぶ */
      a.x += sd * (0.16 + Math.max(0, -a.z) * 0.55);
      a.y += i ? -0.13 : 0.13;
      a.z += 0.12;
      to = FIN.q.setFromUnitVectors(FIN.dn, a.normalize());
    }
    if (S.t.angleTo(to) > FIN.dead || !fly) S.t.copy(to);
    const e = o.quaternion.angleTo(S.t);
    S.w = Math.min(FIN.v, S.w + FIN.a * dt, Math.sqrt(2 * FIN.a * e));
    if (e > 0.0005) o.quaternion.rotateTowards(S.t, S.w * dt);
    else S.w = 0;
  }
}
/* 刃物として構える武器 */
const CUTK = ['blade', 'saber', 'katana', 'spear', 'saw'];
function poseC(B, me, dt, mv, fx, fz) {
  const mine = B === my,
    bd = me.mech === 'cus' ? CUS.mine() : theirs.b || CUS.PRESET[0];
  if (B.mech !== me.mech || B.bo !== bd) {
    B.mech = me.mech;
    B.setMech(me.mech, bd);
  }
  if (B.dg) B.dg.root.visible = false;
  const n = B.cu,
    g = n.rig,
    { root, mz, arc, jets } = B,
    hips = g.hips,
    torso = n.torso,
    head = n.head,
    p = me.pos,
    v = me.vel,
    ml = me.mel,
    wep = me.wep,
    qd = !!(g.quad || g.custom),
    lab = me === hm,
    trig = mine && !lab && !!btn.l;
  const want = ml && (ml.f || ml.swing < 0) ? Math.atan2(-ml.d.x, -ml.d.z) : me.yaw;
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
    sp = Math.hypot(lf, lr),
    back = fz < -0.1;
  const sx = g.quad ? g.sx || 0 : 0,
    sz = g.quad ? g.sz || 0 : 0;
  if (g.custom) RIG.tilt(g, me, 4.2, g.custom === 'track' ? 1 : 0.8, dt);
  const zk = 1 - 0.75 * (me.la || 0);
  const tx = g.custom ? g.sx : sx,
    tz2 = g.custom ? g.sz : sz;
  hips.rotation.x = damp(
    hips.rotation.x,
    tx - clamp(lf / 150, -0.5, 0.62) * zk * (ml ? 1.25 : 1) * (qd ? 0.16 : 1),
    9,
    dt
  );
  hips.rotation.z = damp(hips.rotation.z, tz2 - clamp(lr / 190, -0.45, 0.45) * zk * (qd ? 0.2 : 1), 9, dt);
  const ly = mv && !ml ? clamp(Math.atan2(-fx * (back ? -1 : 1), Math.abs(fz) + 0.001), -1.2, 1.2) : 0;
  me.legYaw = damp(me.legYaw, ly, 9, dt);
  hips.rotation.y = me.legYaw;
  me.crouch = damp(me.crouch, 0, 6, dt);
  const stepSnd = () => {
    const e = sp > 40 ? 1.3 : 1;
    if (mine) {
      bump(0.11 * e);
      tone('sine', 85, 38, 0.14, 0.4 * e);
      hiss('lowpass', 420, 90, 0.12, 0.25 * e);
    } else
      from(p, 190, q => {
        tone('sine', 85, 38, 0.14, 0.8 * q);
        hiss('lowpass', 420, 90, 0.12, 0.5 * q);
      });
  };
  if (sp > 4) me.walk += dt * clamp(sp / 30, 0.4, 1.4) * 7.4;
  if (g.custom) {
    g.run = false;
    g.step(dt, (back ? -1 : 1) * sp);
    hips.position.y += g.sy - Math.min(1.2, me.crouch) * 1.3;
    if (g.custom === 'track' && me.ground && sp > 6) {
      n.tk = (n.tk || 0) - dt;
      if (n.tk < 0) {
        n.tk = 0.09;
        const q = clamp(sp / 60, 0.4, 1);
        if (mine) tone('square', 52 + q * 22, 40 + q * 16, 0.08, 0.07 * q);
        else from(p, 170, e => tone('square', 62, 44, 0.08, 0.13 * e));
      }
    }
  } else RIG.legs(B, me, dt, mv, back, sp, ml, stepSnd);
  me.recoil = damp(me.recoil, 0, 13, dt);
  if (me.stun > 0) {
    hips.rotation.z += Math.sin(time * 38) * 0.05;
    if (R() < dt * 30) emit(bits, tmp.set(p.x, p.y + 11, p.z).add(rv(6)), rv(20), 0.3, 0.5, 0, '#fff08a', '#ffd02a', 0);
  }
  B.wall.visible = !!me.guard;
  if (me.guard) B.wall.material.opacity = 0.1 + Math.sin(time * 9) * 0.02;
  const D = (k, to, q = 7) => (n.w[k] = damp(n.w[k] || 0, to, q, dt)),
    act = me.recoil > 0.07 || me.ads > 0.2 || me.charging || me.rel > 0 || trig,
    run = D('run', g.run && !ml ? 1 : 0),
    walk = D('walk', me.ground && !me.boost && !me.skid && sp > 4 && !ml && !qd ? 1 : 0),
    skate = D('skate', (((me.boost || me.skid) && !g.run) || !me.ground) && !ml ? 1 : 0),
    roll = D('roll', mv && qd ? 1 : 0, 6),
    thr = D('thr', me.thr > 0 ? 1 : 0, 26),
    gd = D('gd', me.guard || (ml && ml.k === 'bash') ? 1 : 0, 16);
  const cr = Math.cos((g.ph - 0.02) * PI * 2),
    cw = Math.cos(g.ph * PI * 2 - 0.2),
    ty = cr * 0.34 * run + cw * 0.17 * walk,
    pt = me.pitch - hips.rotation.x - me.lx;
  torso.position.y = n.ty + Math.sin(time * 1.8) * 0.05 * (1 - run) + roll * Math.sin(time * 23) * 0.024;
  const ry = -me.legYaw + ty + cr * 0.1 * run,
    rx =
      pt * (n.disc ? 0.08 : 0.3) -
      me.crouch * (n.disc ? 0.1 : 0.3) +
      walk * (0.03 + Math.sin(g.ph * PI * 4) * 0.02) +
      Math.sin(time * 1.8) * 0.008,
    rz = -cr * 0.07 * run - cw * 0.035 * walk + roll * Math.sin(time * 3.7) * 0.018;
  hips.rotation.y -= cr * 0.1 * run;
  torso.rotation.set(rx - (n.disc ? 0 : tx * 0.65), ry, rz - (n.disc ? 0 : tz2 * 0.65));
  head.rotation.set(
    clamp(pt * 0.4, -0.5, me.la > 0.3 ? 0.75 : 0.5) - walk * 0.03,
    -ty * 0.9 + (mv ? 0 : Math.sin(time * 0.55) * 0.06),
    -rz * 0.8
  );
  /* 手に持つ物。肩武器やグレネードを使う間も、持っていた物はそのまま */
  const G0 = n.gear,
    sl = lab
      ? me.sl
      : mine && me.slot === 1 && G0.left && G0.left.id === wep
        ? 'left'
        : G0.right && G0.right.id === wep
          ? 'right'
          : G0.left && G0.left.id === wep
            ? 'left'
            : null;
  if (sl && G0[sl] && !G0[sl].fix) n.last = sl;
  const use = !(lab && me.bare) && G0[n.last] && G0[n.last].hand.length ? G0[n.last] : null,
    id = use && use.id,
    live = id === wep;
  for (const k in G0) {
    const q = G0[k];
    if (q.hand.length) {
      for (const o of q.back) o.visible = q !== use;
      for (const o of q.hand) o.visible = q === use;
    }
  }
  const al = { launcher: 'shotgun', flamer: 'rifle', mega: 'beam' }[id] || id,
    H = id && RIG.HOLD[al],
    sh = n.wt.sh && n.arms.length,
    swing = g.run && !act && ['pistol', 'uzi', 'revolver'].includes(id),
    nd = wep === 'nade';
  if (n.arms.length) {
    const [aL, aR] = n.arms,
      rl = D('rl', me.rel > 0 && live ? 1 : 0, 10),
      up = 0.35;
    n.arms.forEach((a, i) => {
      const s = i ? 1 : -1,
        one = use && !H && i === 1,
        shd = sh && !i;
      let u = one ? (CUTK.includes(id) ? 0.35 : 0.1) : shd ? 0.35 : -0.06,
        z = s * 0.1,
        f = one ? (CUTK.includes(id) ? 1.05 : 1.15) : shd ? 0.75 : 0.32;
      const k = one || shd ? 0.45 : 1;
      u += (0.06 + s * cw * 0.4) * walk * k;
      f += (0.12 + s * cw * 0.16) * walk * k;
      u = lerp(u, one || shd ? u + s * cr * 0.2 : -0.12 + s * cr * 0.52, run);
      f = lerp(f, one || shd ? f : 0.95 + s * cr * 0.22, run);
      z = lerp(z, s * 0.16, run);
      if (!one && !shd) {
        u = lerp(u, -0.5, skate);
        f = lerp(f, 0.55, skate);
        z = lerp(z, s * 0.42, skate);
      }
      a.u.rotation.set(u, 0, z);
      a.f.rotation.set(f + Math.sin(time * 1.8 + i) * 0.015, 0, 0);
    });
    if (id === 'mini' && !ml) {
      const q = D('mn', act || me.spin > 0.05 || (lab && me.ads > 0.5) ? 1 : 0.55, 12);
      aR.u.rotation.x = lerp(aR.u.rotation.x, up + pt * 0.35, q);
      aR.f.rotation.x = lerp(aR.f.rotation.x, PI / 2 - up + pt * 0.35 + me.recoil * 0.1 - rl * 0.8, q);
    }
    if (id === 'pile' && live) {
      const q = D('pl', me.charging ? 1 : 0, 14);
      aR.u.rotation.x = lerp(aR.u.rotation.x, -0.75, q);
      aR.f.rotation.x = lerp(aR.f.rotation.x, 2.1, q);
      torso.rotation.y -= 0.45 * q;
    }
    if (id === 'hammer' && live && me.ham) {
      const h = me.ham.ph === 'spin';
      aR.u.rotation.x = h ? 2.7 : 1.3;
      aR.f.rotation.x = h ? 0.3 : 0.2;
    }
    if ((id === 'drill' || id === 'saw') && !ml && trig && live) {
      aR.u.rotation.x = 0.4;
      aR.f.rotation.x = 1.1;
    }
    /* 盾を正面に立てる */
    if (sh && gd > 0.01) {
      const q = gd * (1 - thr);
      aL.u.rotation.x = lerp(aL.u.rotation.x, 1.0, q);
      aL.u.rotation.z = lerp(aL.u.rotation.z, 0.3, q);
      aL.f.quaternion.slerp(qa.copy(aL.u.quaternion).invert().multiply(GQ), q);
    }
    if (H)
      for (const o of use.hand)
        if (swing || ml || n.hold.w !== id) {
          o.position.copy(o.userData.p0);
          o.quaternion.identity();
        }
    if (H && !swing && !ml && !me.dead) {
      const Q = n.hold;
      Q.root = root;
      Q.guns = { [al]: { o: use.hand } };
      if (Q.w !== id) {
        Q.w = id;
        Q.rig.ik = 0;
        Q.rig.hw = null;
      }
      n.hm = Object.assign(n.hm || {}, {
        wep: al,
        recoil: live ? me.recoil : 0,
        ads: live ? me.ads : 0,
        guard: !!me.guard && live,
        rel: live ? me.rel : 0,
        sw: me.sw,
        face: me.face,
        side: me.side,
        pitch: me.pitch
      });
      RIG.hold(Q, n.hm, dt, true, !!sh || me.thr > 0 || nd, mine && live && !lab);
    } else {
      n.hold.w = null;
      n.hold.rig.ik = 0;
      n.hold.rig.hw = null;
    }
    if ((me.thr > 0 || nd) && !ml) {
      const q = me.thr > 0 ? 1 : 0.85;
      aL.u.rotation.set(
        lerp(aL.u.rotation.x, me.thr > 0 ? (me.thr > 0.2 ? 2.7 : 0.7) : aimN && mine ? 2.5 : 0.7, q),
        0,
        -0.14
      );
      aL.f.rotation.set(me.thr > 0 ? 0.5 : 1.2, 0, 0);
    }
  } else {
    n.hold.w = null;
  }
  /* 近接 */
  arc.material.opacity = 0;
  if (!ml && use && use.hand[0] && CUTK.includes(id)) use.hand[0].rotation.x = 0.95;
  if (ml) {
    const q = ml.swing < 0 ? 0 : clamp(ml.swing / 0.14, 0, 1),
      e = q * q * (3 - 2 * q),
      k = ml.k,
      /* 大太刀は、2発目がとどめの振り下ろし */
      hi = k === 'katana' && (ml.i | 0) === 1 ? 2 : ml.i | 0,
      odd = hi % 2,
      sg = odd ? -1 : 1,
      A = n.arms;
    if (k === 'blade' || k === 'saber' || k === 'katana') {
      if (A.length) {
        const a = A[1];
        if (hi === 2) a.u.rotation.set(lerp(3, 0.4, e), 0, 0);
        else a.u.rotation.set(odd ? 1.35 : lerp(2.75, 0.35, e), 0, -(odd ? lerp(1.1, -1, e) : lerp(-0.75, 0.9, e)));
        a.f.rotation.set(lerp(0.5, 0.1, e), odd && hi !== 2 ? -WRY : 0, 0);
        if (use && use.hand[0]) use.hand[0].rotation.x = odd ? lerp(1.35, 0.3, e) : lerp(1.45, 0.45, e);
      }
      torso.rotation.y = -sg * lerp(0.75, -0.75, e);
      if (ml.swing >= 0 && ml.swing < 0.33) {
        arc.position.copy(p);
        arc.position.y += 12;
        arc.scale.setScalar(k === 'katana' ? 1.35 : 1);
        arc.rotation.set(
          hi === 2 ? -0.15 : odd ? -1.45 : -1.15,
          me.face,
          hi === 2 ? 2.6 - e * 1.9 : odd ? 0.2 + e * 1.4 : 2.0 - e * 1.7,
          'YXZ'
        );
        if (hi === 2) arc.rotation.y += PI / 2;
        arc.material.opacity = Math.max(0, 1 - ml.swing / 0.3) * 0.85;
      }
    } else if (k === 'spear' || k === 'knuckle') {
      /* 突き。ナックルは1発ごとに体のひねりを変える */
      const t = ml.swing < 0 ? 0 : e,
        w = k === 'knuckle' && odd ? -0.4 : 1;
      if (A.length) {
        A[1].u.rotation.set(lerp(-0.7, 1.5, t), 0, -0.12);
        A[1].f.rotation.set(lerp(1.9, 0.06, t), 0, 0);
        const o = use && use.hand[0];
        if (o && k === 'spear') {
          A[1].u.rotation.x = lerp(-0.75, 1.05, t);
          A[1].f.rotation.x = lerp(1.5, 0.08, t);
          o.rotation.x = 1.5 - A[1].u.rotation.x - A[1].f.rotation.x;
        }
      }
      torso.rotation.y = lerp(-0.85, 0.8, t) * w;
      torso.rotation.x += 0.16;
    } else if (k === 'drill' || k === 'saw') {
      if (A.length) {
        const j = Math.sin(time * 70) * 0.03;
        A[1].u.rotation.set(lerp(0.2, 1.35, ml.swing < 0 ? 0.3 : 1) + j, 0, 0.1);
        A[1].f.rotation.set(lerp(1.4, 0.15, ml.swing < 0 ? 0.3 : 1), 0, 0);
        if (k === 'saw' && use && use.hand[0]) {
          A[1].u.rotation.x -= 0.6;
          use.hand[0].rotation.x = 1.55 - A[1].u.rotation.x - A[1].f.rotation.x;
        }
      }
      torso.rotation.y = 0.45;
      if (ml.swing >= 0 && R() < dt * 60) {
        const o = n.guns[k].m[0].getWorldPosition(tmp2);
        emit(bits, o, rv(46), 0.3, 0.5, 0, '#ffe9a8', '#ff7a3c', 50);
      }
    } else if (k === 'bash') {
      if (A.length) {
        A[0].u.rotation.set(lerp(0.4, 1.5, e), lerp(0, -0.9, e), 0.35);
        A[0].f.rotation.set(lerp(1.5, 0.3, e), 0, 0);
      }
      torso.rotation.y = lerp(0.8, -0.7, e);
    } else if (k === 'pile') {
      if (A.length) {
        A[1].u.rotation.set(ml.swing < 0 ? -0.5 : lerp(-0.3, 1.5, e), 0, 0.1);
        A[1].f.rotation.set(ml.swing < 0 ? 1.9 : lerp(1.6, 0.05, e), 0, 0);
      }
      torso.rotation.y = lerp(-0.8, 0.6, e);
      torso.rotation.x += 0.2;
      if (ml.swing >= 0 && ml.swing < 0.05) {
        B.mzT = 0.09;
        n.guns.pile.m[0].add(mz);
        mz.scale.setScalar(20);
      }
    } else {
      torso.rotation.y = n.disc ? 0 : -0.75;
      torso.rotation.x += n.disc ? 0.12 : 0.35;
      if (A.length) {
        A[0].u.rotation.set(0.5, 0, 0.4);
        A[0].f.rotation.set(1.7, 0, 0);
      }
    }
  }
  /* 台座の武器: 照準の上下に合わせ、反動で下がる */
  for (const k in n.guns)
    for (const o of n.guns[k].o) {
      const q = o.userData;
      if (q.sl !== 'shoulder' && !n.disc) continue;
      q.k = damp(q.k, 0, 12, dt);
      o.position.z = q.rz + q.k;
      if (q.up) continue;
      const on = q.sl === 'shoulder' ? wep === k : wep !== 'nade';
      q.a = damp(q.a || 0, on ? 1 : 0, 9, dt);
      if (k === 'mortar') o.rotation.x = q.rx;
      else o.rotation.x = q.rx + clamp(me.pitch - hips.rotation.x - torso.rotation.x, -1.3, 1.35) * q.a;
    }
  if (n.has('drone')) for (const o of n.guns.drone.o) o.visible = !me.drn && !(me.dcd > 0);
  B.ball.visible = nd && me.thr <= 0 && n.arms.length > 0;
  if (B.ball.visible) for (const k in B.BG) B.BG[k].visible = k === (mine ? kit.nade : me.nk || 'frag');
  const dr = wep === 'drill' && (ml || trig);
  for (const o of n.spins) {
    const [ax, q] = o.userData.spin;
    o.rotation[ax] += q * dt * (q > 10 ? (dr ? 1.8 : 0.06) : 1);
  }
  if (n.fins.length) {
    finServo(n, me, dt, !!ml);
  }
  /* ハンドガトリングの銃身と、チェーンソーの刃 */
  if (n.w.sp2 === undefined) {
    n.w.sp2 = [];
    n.root.traverse(o => (o.userData.br2 || o.userData.saw) && n.w.sp2.push(o));
  }
  for (const o of n.w.sp2)
    if (o.userData.br2) {
      n.w.gv = mine
        ? Math.max(wep === 'gat' ? me.spin : 0, me.s2 && me.s2.k === 'gat' ? me.s2.spin : 0)
        : damp(n.w.gv || 0, wep === 'gat' && B.mzT > -0.25 ? 1 : 0, 6, dt);
      o.rotation.y += dt * n.w.gv * 30;
    } else {
      n.w.sv = damp(n.w.sv || 0, ml && ml.k === 'saw' ? 1 : 0.1, 9, dt);
      n.w.st = ((n.w.st || 0) + dt * n.w.sv * 26) % 1;
      o.position.y = -n.w.st * 0.8;
    }
  for (const o of n.beams) {
    const q = 0.94 + Math.sin(time * 53) * 0.05 + R() * 0.05,
      ot = (n.w.bm = damp(n.w.bm || 0, wep === 'saber' || (ml && ml.k === 'saber') ? 1 : 0, 16, dt));
    o.scale.set(q * ot + 0.001, ot + 0.001, q * ot + 0.001);
    o.visible = ot > 0.03;
  }
  if (n.br.length) {
    B.sp = mine
      ? lab
        ? 0.12
        : Math.max(wep === 'mini' ? me.spin : 0, me.s2 && me.s2.k === 'mini' ? me.s2.spin : 0)
      : damp(B.sp || 0, B.mzT > -0.25 ? 1 : 0, 3, dt);
    for (const o of n.br) o.rotation.y += dt * B.sp * 26;
  }
  if (wep === 'mega' && me.hc > 0 && n.has('mega')) {
    n.guns.mega.m[0].add(mz);
    mz.scale.setScalar(3 + me.hc * 15 + Math.sin(time * 50) * 2);
    B.mzT = Math.max(B.mzT, 0.05);
  }
  if (me.charging && (wep === 'pile' || wep === 'charge')) {
    const q = mine
      ? wep === 'pile'
        ? me.pc / WEAPONS.pile.time
        : me.chg / WEAPONS.charge.time
      : clamp((B.cg = (B.cg || 0) + dt) / WEAPONS[wep].time, 0, 1);
    n.guns[wep].m[0].add(mz);
    mz.scale.setScalar(4 + q * 16 + Math.sin(time * 50) * 2);
    B.mzT = Math.max(B.mzT, 0.05);
  } else B.cg = 0;
  drawHam(B, me, dt);
  drawTos(B, me, dt);
  if (n.spike) drawPile(B, me, dt);
  drawDrn(B, me, dt);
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
  for (const o of jets) {
    /* 足の裏は、噴かしている時だけ */
    if (me.zj || (o.userData.sole && !me.boost && !me.jet)) {
      o.scale.setScalar(0.001);
      continue;
    }
    const q = damp(o.scale.y, j * (0.8 + R() * 0.4), 22, dt);
    o.scale.set(0.6 + q * 0.4, q, 0.6 + q * 0.4);
  }
  for (const q of n.pi) RIG.pist(q);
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
  if (g.custom === 'hover' && me.ground && !lab && R() < dt * (10 + sp * 0.4)) {
    const a = R() * PI * 2;
    emit(
      puffs,
      tmp.set(p.x + Math.sin(a) * 4, p.y + 0.5, p.z + Math.cos(a) * 4),
      V(Math.sin(a) * 24, 3, Math.cos(a) * 24),
      0.4 + R() * 0.3,
      0.9,
      1.7,
      '#c4baa8',
      '#8b867d',
      0,
      2.4
    );
  }
  if (!mine && (me.boost || me.jet)) {
    B.puff -= dt;
    if (B.puff < 0) {
      B.puff = 0.12;
      from(p, 230, q => hiss('bandpass', 520, 380, 0.24, 0.5 * q));
    }
  }
  if (mine && jetG && playing) {
    const t = AC.currentTime;
    jetG.gain.setTargetAtTime(j > 1 ? 0.42 : j > 0.5 ? 0.3 : 0.015, t, 0.05);
    jetF.frequency.setTargetAtTime(me.boost ? 620 : 380, t, 0.08);
  }
}
