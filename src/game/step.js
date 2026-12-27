/* 毎フレームの計算 */
let camDist = 32,
  time = 0,
  landV = 0;
const camPos = V(109, 44, 35);
function step(dt) {
  time += dt;
  rikuTick(dt);
  net.tk = performance.now();
  stepLifts(dt);
  const p = me.pos,
    v = me.vel;
  if (me.dead) {
    me.wr = null;
    special(dt, true);
    BURN(my, me, dt);
    world(dt);
    return;
  }
  const sy = Math.sin(me.yaw),
    cy = Math.cos(me.yaw);
  let fx = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0),
    fz = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0);
  const lk = busy(),
    mv = !lk && !(me.chg > 0) && !!(fx || fz),
    l = Math.hypot(fx, fz) || 1;
  fx /= l;
  fz /= l;
  me.reveal -= dt;
  {
    const on = ((me.wep === 'sniper' && me.ads > 0.7 && !lk) || me.hid) && me.reveal <= 0 ? 1 : 0;
    if (on && me.cloak < 0.5 && me.cloakS !== 1) {
      me.cloakS = 1;
      tone('sine', 900, 240, 0.45, 0.1);
      hiss('bandpass', 2600, 700, 0.4, 0.12);
    }
    if (!on) me.cloakS = 0;
    me.cloak = damp(me.cloak, on, on ? 3.5 : 14, dt);
  }
  jamTick(dt);
  cloakSkill(dt, lk);
  bellSkill(dt, lk);
  raidSkill(dt, lk);
  bowSkill(dt, lk);
  hayaSkill(lk);
  mikiSkill(dt, lk);
  thermSkill(dt, lk);
  empSkill(dt, lk);
  purgeSkill(dt, lk);
  ptnSkill(dt, lk);
  bunSkill(dt, lk);
  ampSkill(dt, lk);
  chipSkill(dt, lk);
  const melWas = !!me.mel,
    L0 = btn.l,
    hv = HV(),
    hk = hv ? RIKU.k : 1;
  /* 陸戦: 空中では、上への噴射だけ */
  if (hv && !me.ground && !me.stun) dashQ = false;
  if (me.hush > 0 || dgShut(me)) {
    if (btn.l && !lk && me.hid) {
      if (!me.nag) {
        me.nag = 1;
        tone('square', 220, 180, 0.08, 0.12);
      }
    } else me.nag = 0;
    btn.l = 0;
    me.trig = 0;
    atkQ = false;
  }
  const spinning = !!me.ham && me.ham.ph === 'spin';
  me.lag -= dt;
  me.trig -= dt;
  const root0 = me.chg > 0,
    shift =
      !lk && !root0 && !(hv && !me.ground) && !(MECHS[me.mech].guard && btn.r) && (key.ShiftLeft || key.ShiftRight);
  me.stun = Math.max(0, me.stun - dt);
  me.sw -= dt;
  me.thr -= dt;
  const gd = MECHS[me.mech].guard;
  me.guard = !!(gd && btn.r && !lk && !me.mel && shieldUp());
  me.ads = damp(
    me.ads,
    btn.r &&
      !gd &&
      !(me.disc && me.slot < 2) &&
      W0().type === 'gun' &&
      !lk &&
      !me.rel &&
      me.sw <= 0 &&
      !(shift && !me.over) &&
      !me.fall
      ? 1
      : 0,
    14,
    dt
  );
  const sk = (legBad(me) ? RIKU.limp : 1) * spd() * (me.ground ? 1 : MECHS[me.mech].air || 1);
  let bx = mv ? fx : 0,
    bz = mv ? fz : 1;
  const dx = -sy * bz + cy * bx,
    dz = -cy * bz - sy * bx;

  me.esT = Math.max(0, (me.esT || 0) - dt);
  /* 連撃を食らっている途中なら、Shiftでいつでも抜け出せる(エネルギー切れでも) */
  if (dashQ && me.stun > 0 && me.esc && !frozen()) {
    me.stun = 0;
    me.esc = false;
    me.esT = 1;
    me.gauge = Math.max(0, me.gauge - TUNE.escCost);
    const q =
      Math.hypot(fx, fz) > 0.1 && (key.KeyA || key.KeyD || key.KeyS || key.KeyW)
        ? V(-sy * fz + cy * fx, 0, -cy * fz - sy * fx)
        : me.pos.clone().sub(ri.pos).setY(0).normalize();
    v.copy(q.multiplyScalar(TUNE.dash * 1.15)).setY(14);
    dashQ = false;
    fovK = 1.35;
    bump(0.6);
    hiss('bandpass', 400, 2600, 0.35, 0.7);
    tone('square', 500, 1200, 0.15, 0.2);
  }
  let use = 0;
  me.boost = false;
  me.jet = false;
  if (!me.fm) me.fcd = Math.max(0, (me.fcd || 0) - dt);
  const dgU = dangoMove(dt, v, mv ? fx : 0, mv ? fz : 0, mv, shift, !lk && !root0 && !spinning && !me.over);
  if (dgU >= 0) {
    use = dgU;
    if (atkQ && !dgShut(me) && W0().type === 'melee' && me.melCool <= 0 && me.sw <= 0) melee();
  } else if (me.fm && (use = hayaMove(dt, v, shift, !!key.KeyS)) >= 0) {
    /* 飛行形態の間は、ほかの移動をしない */
  } else if (bowMove(dt, v)) {
    /* 突進中は、ほかの移動をしない */
  } else if (MP.zero && !me.mel) {
    use = zeroFly(dt, fx, fz, mv, shift, !lk && !root0 && !spinning);
    if (atkQ && !lk && (!me.guard || me.wep === 'bash') && W0().type === 'melee' && me.melCool <= 0 && me.sw <= 0) {
      me.guard = false;
      melee();
    }
  } else if (!me.mel && !me.wire && !hv && wallRun(dt, fz, mv && !root0 && !spinning)) {
    if (atkQ && !me.guard && W0().type === 'melee' && me.melCool <= 0 && me.sw <= 0) melee();
  } else if (!me.mel) {
    if (root0 && me.ground) {
      v.x *= Math.exp(-12 * dt);
      v.z *= Math.exp(-12 * dt);
    }
    /* ダッシュ: 押した瞬間に最高速を超えて踏み出し、押している間は滑り続ける。空中では見ている方向(上下も)へ飛ぶ。速い機体ほど伸びは控えめ */
    const Mm = MECHS[me.mech],
      air = !me.ground,
      dk0 = dspd(),
      top = (legBad(me) ? 0.75 : 1) * TUNE.boost * (dk0 > 1 ? 1 + (dk0 - 1) * 0.62 : dk0),
      free1 = !lk && !root0 && !spinning && !me.over,
      /* 空中ダッシュの上下。前へ進む時だけカメラの上下に従い、横と後ろは水平 */
      pu = air && (!mv || fz > 0) ? clamp(me.pitch, -0.62, 0.95) : 0,
      puY = Math.sin(pu) * (pu > 0 ? 0.55 + 0.45 * Math.min(1, Mm.fly || 1) : 1),
      puC = Math.cos(pu);
    me.tb = me.ground ? 0 : Math.max(0, (me.tb || 0) - dt);
    if (me.ground || !shift || lk || me.over) me.fall = false;
    if (dashQ && free1 && air && me.pitch < -0.6) {
      me.fall = true;
      v.y = Math.min(v.y, -60);
      fovK = 1.2;
      bump(0.5);
      hiss('bandpass', 2400, 300, 0.45, 0.6);
      tone('sawtooth', 300, 70, 0.4, 0.2);
    } else if (dashQ && free1 && me.gauge > TUNE.useDash) {
      me.gauge = Math.max(0, me.gauge - (TUNE.useDash * (air ? TUNE.airUse : 1)) / tankOf());
      const q = Math.min(190, top * TUNE.kick);
      v.x = dx * q * puC;
      v.z = dz * q * puC;
      if (air) v.y = puY * q;
      else if (v.y < 0) v.y *= 0.2;
      if (air) me.tb = 0.32;
      fovK = 1.35;
      bump(0.45);
      SMP.play('jet', 0.9, 1.25, 0.42);
      hiss('bandpass', 300, 2200, 0.35, 0.35);
      tone('sine', 120, 50, 0.25, 0.4);
      for (let i = 0; i < 12; i++)
        emit(
          puffs,
          tmp.set(p.x, p.y + (me.ground ? 1 : 8), p.z).add(rv(3)),
          V(-dx * 40 * puC, 6 - puY * 40, -dz * 40 * puC).add(rv(18)),
          0.5 + R() * 0.4,
          1.5 + R(),
          1.4,
          me.ground ? '#c4baa8' : '#bfeaff',
          me.ground ? '#8b867d' : '#5fb4e0',
          0,
          3
        );
    }
    me.dive = me.fall;
    const spN = !!key.Space && !lk && !root0;
    if (me.fall) {
      /* 急降下: 向いている方へ少し流れながら、まっすぐ落ちる */
      const c = clamp(1.35 + me.pitch, 0.12, 0.75) * TUNE.fall * 0.75;
      me.boost = true;
      use += TUNE.useBoost * 0.6;
      v.x = damp(v.x, -sy * c, 6, dt);
      v.z = damp(v.z, -cy * c, 6, dt);
      v.y = damp(v.y, -TUNE.fall, 9, dt);
      if (R() < dt * 70)
        emit(puffs, tmp.set(p.x, p.y + 16, p.z).add(rv(6)), V(0, 30, 0), 0.35, 0.8, 0.6, '#fff6dc', '#c9b8c0', 0, 1);
    } else {
      if (shift && free1) {
        me.boost = true;
        /* 空中で押し続けている間は、ターボの演出も続ける */
        if (air && (me.tb > 0 || me.air > 0.15)) me.tb = Math.max(me.tb, 0.1);
        use += TUNE.useBoost * (air ? TUNE.airUse : 1) + (pu > 0.1 ? TUNE.useJet * 0.5 : 0);
      }
      const sp = me.boost
          ? top
          : mv
            ? TUNE.walk *
              sk *
              (me.guard
                ? 0.6
                : me.wv > 0.28 || spinning || me.lag > 0
                  ? 0.5
                  : (me.wep === 'mini' && me.spin > 0.08) || (me.s2 && me.s2.spin > 0.08)
                    ? 0.5
                    : lerp(1, TUNE.adsWalk, me.ads))
            : 0,
        k = (me.boost ? 4.5 : me.ground ? (mv ? 7 : 6) : 1.6) * hk;
      const fly = me.boost && !me.ground;
      const hv = Math.hypot(v.x, v.z);
      if (!me.boost && !lk && !root0 && !me.guard && me.stun <= 0 && hv > TUNE.walk * sk * 1.08) {
        /* 勢い: 走りより速い間は、急に止まらず滑る。空中ではほとんど減らない */
        const g = me.ground ? 1 : 0.4;
        if (mv) {
          const a = v.x * dx + v.z * dz,
            a1 = damp(a, sp, a > sp ? TUNE.slide * g : 7, dt),
            e = Math.exp(-(me.ground ? 3.4 : 1.4) * dt);
          v.x = dx * a1 + (v.x - dx * a) * e;
          v.z = dz * a1 + (v.z - dz * a) * e;
        } else {
          const e = Math.exp(-TUNE.brake * g * dt);
          v.x *= e;
          v.z *= e;
        }
        if (me.ground && R() < dt * 34)
          emit(
            puffs,
            tmp.set(p.x, p.y + 0.8, p.z).add(rv(2.5)),
            V(-v.x * 0.15, 4, -v.z * 0.15).add(rv(6)),
            0.4 + R() * 0.3,
            1.1,
            1.5,
            '#c4baa8',
            '#8b867d',
            0,
            2.5
          );
      } else {
        v.x = damp(v.x, dx * sp * (fly ? puC : 1), k, dt);
        v.z = damp(v.z, dz * sp * (fly ? puC : 1), k, dt);
      }
      /* スペース: 跳んで、そのまま押し続けるか空中で押し直すと、真上へ噴かして上がる。ダッシュと同時に使える */
      if (spN) {
        const F = Mm.fly || 1;
        if (me.ground && !me.held) {
          v.y = TUNE.jump * Mm.jump;
          me.ground = false;
          me.held = true;
          hiss('lowpass', 900, 200, 0.3, 0.5);
        } else if (!me.ground && !(me.wk > 0) && !me.over && (v.y < 20 || me.air > 0.18)) {
          me.jet = true;
          use += TUNE.useJet;
          const c = TUNE.rise * Math.max(0.5, F);
          if (v.y < c) v.y = Math.min(v.y + (TUNE.gravity + 70 * F) * dt, c + TUNE.gravity * dt);
        }
      }
      if (fly && !me.jet) v.y = damp(v.y, puY * top, k, dt);
      else v.y -= TUNE.gravity * dt * (fly && v.y < 0 ? 0.35 : 1);
    }
    /* 早く離すと低く、長押しで高く跳ぶ */ if (!spN) {
      if (me.held && !me.ground && me.air < 0.3 && v.y > 12) v.y *= 0.5;
      me.held = false;
    }
    if (atkQ && !lk && (!me.guard || me.wep === 'bash') && W0().type === 'melee' && me.melCool <= 0 && me.sw <= 0) {
      me.guard = false;
      melee();
    }
  }
  /* 1回押したら1回だけ振る。振っている間にもう一度押した時だけ、次の1発につながる */
  if (me.mel && ((atkQ && melWas && me.mel.swing >= 0) || (HELD.includes(me.mel.k) && btn.l))) me.mel.next = true;
  dashQ = false;
  atkQ = false;
  me.melCool -= dt;
  if (me.mel) {
    me.wr = null;
    meleeStep(dt, p, v);
  } else if (me.back !== null && !atkQ && me.thr <= 0) {
    me.slot = me.back;
    me.wep = me.slots[me.slot];
    me.back = null;
    me.sw = 0.12;
  }
  const ml = me.mel;
  if (me.boost && me.ground && MP.rail(p)) use *= 0.45;
  if (odOn(me)) use *= FLOW.use;
  if (net.on && ref.mode === 'ball') use *= 0.45;
  if (use) {
    me.gauge -= (use * dt) / tankOf();
    if (me.gauge <= 0) {
      me.gauge = 0;
      me.over = true;
      tone('square', 300, 90, 0.3, 0.18);
    }
  } else {
    me.gauge = Math.min(
      100,
      me.gauge +
        TUNE.recover *
          (me.jam > EMP.jam / 2 ? 0 : me.ground ? 1 : MP.zero ? 0.75 : me.wr ? TUNE.wallRec : TUNE.airRec) *
          dt
    );
    if (me.over && me.gauge > 45) me.over = false;
  }
  wirePull(dt, p, v);
  if (hv && !(me.stun > 0) && !(me.mel && me.mel.swing < 0)) {
    const h = Math.hypot(v.x, v.z);
    if (h > RIKU.max) {
      const q = damp(h, RIKU.max, 9, dt) / h;
      v.x *= q;
      v.z *= q;
    }
  }
  raceMove(dt, p, v);
  /* 移動と衝突 */
  const wasG = me.ground,
    py = p.y;
  if (MP.zero) {
    zeroMove(p, v, dt, true);
    me.ground = false;
    me.air += dt;
  } else stepMove();
  dangoBounce();
  function stepMove() {
    const was = me.slk > 0.05;
    if (slideOff(me, p, v, dt, me.ground)) {
      if (!was) hiss('bandpass', 900, 300, 0.5, 0.35);
      if (R() < dt * 40)
        emit(
          bits,
          tmp
            .copy(p)
            .add(rv(2))
            .setY(p.y + 0.4),
          rv(9).setY(6),
          0.3,
          0.35,
          0,
          '#ffe9b0',
          '#ff9a4a',
          40
        );
    }
    unstick(p, 4, 17);
    const ox = p.x,
      oz = p.z;
    p.x += v.x * dt;
    if (walls(p, 'x', 4, 17, v)) v.x *= -0.05;
    p.z += v.z * dt;
    if (walls(p, 'z', 4, 17, v)) v.z *= -0.05;
    cliff(p, ox, oz, v);
    p.x = clamp(p.x, -LIM, LIM);
    p.z = clamp(p.z, -LIM, LIM);
    p.y += v.y * dt;
    if (p.y > MP.cap) {
      p.y = MP.cap;
      v.y = Math.min(v.y, 0);
    }
    {
      const c = ceilAt(p, py, 4, 17);
      if (p.y > c - 17.1) {
        p.y = c - 17.1;
        v.y = Math.min(v.y, 0);
      }
    }
    const fl = floorAt(p.x, p.z, py);
    if (p.y <= fl || (wasG && me.ground && v.y <= 0 && p.y - fl < 1.5)) {
      p.y = fl;
      if (!wasG && v.y < -85) {
        wave(tmp.copy(p).setY(p.y + 1), 30, '#ffe0b0');
        bump(1);
        tone('sine', 70, 24, 0.5, 0.8);
        v.x *= 0.6;
        v.z *= 0.6;
      }
      if (!wasG && v.y < -8) {
        landV = clamp(-v.y / 60, 0.25, 1.3);
        me.crouch = landV;
        bump(landV * 1.1);
        SMP.play('land', 0.25 + landV * 0.7, landV > 0.8 ? 0.92 : 1.12);
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * PI * 2;
          emit(
            puffs,
            tmp.set(p.x + Math.sin(a) * 3, p.y + 0.8, p.z + Math.cos(a) * 3),
            V(Math.sin(a) * 38 * landV, 3, Math.cos(a) * 38 * landV),
            0.7 + R() * 0.4,
            1.4,
            1.5,
            '#c4baa8',
            '#8b867d',
            0,
            2.5
          );
        }
      }
      me.ground = true;
      me.air = 0;
      v.y = Math.max(v.y, 0);
    } else {
      me.ground = false;
      me.air += dt;
    }
  }
  /* 射撃 */
  {
    const on = W0().spin && btn.l && !lk && !me.rel && me.sw <= 0 && !me.mel && !aimN && me.mags[me.wep] > 0,
      o = me.spin;
    me.spin = clamp(o + (on ? dt / W0().spin : -dt / 1.1), 0, 1);
    if (o > 0 && AC) {
      me.whir = (me.whir || 0) - dt;
      if (me.whir < 0) {
        me.whir = 0.07;
        tone('triangle', 90 + o * 330, 100 + o * 340, 0.09, 0.05 + o * 0.07);
      }
    }
  }
  me.cool -= dt;
  if (me.rel) {
    me.rel -= dt;
    /* 装填: 抜く → 重い弾倉を押し込む → 遊底を引く */
    {
      const q = me.rel / (W0().reload || 1);
      if (!(me.rp > 0) && q < 0.58) {
        me.rp = 1;
        SMP.play('rIn', 0.95);
        bump(0.18);
      }
      if (me.rp === 1 && me.rel < 0.42) {
        me.rp = 2;
        SMP.play('rRack', 0.9);
      }
    }
    if (me.rel <= 0) {
      me.rel = 0;
      me.mags[me.wep] = W0().mag;
    }
  }
  me.fo = Math.max(0, (me.fo || 0) - dt * (btn.l ? 0.1 : 1.6));
  me.av = Math.max(0, (me.av || 0) - dt * (btn.l && !me.rel ? 0 : 1.5));
  me.ht = (me.ht || 0) - dt;
  /* ビームは撃たない間に冷えて弾が戻る */ if (W0().heat && !me.rel && me.ht <= 0 && me.mags[me.wep] < W0().mag) {
    me.hr = (me.hr || 0) + dt * 7;
    if (me.hr >= 1) {
      me.hr = 0;
      me.mags[me.wep]++;
    }
  }
  if (W0().hold) {
    const ok =
      !lk &&
      !me.guard &&
      !aimN &&
      me.sw <= 0 &&
      me.cool <= 0 &&
      !me.rel &&
      !ml &&
      !(me.wv > 0.28) &&
      me.mags[me.wep] > 0;
    if (btn.l && ok) {
      me.hp0 = 1;
      me.hc = Math.min(1, (me.hc || 0) + dt / W0().hold);
      me.hn = (me.hn || 0) - dt;
      if (me.hn < 0) {
        me.hn = 0.1;
        tone('sine', 240 + me.hc * 760, 280 + me.hc * 800, 0.11, 0.04 + me.hc * 0.07);
      }
      if (me.hc >= 1 && me.hp0 && !me.hf) {
        me.hf = 1;
        tone('sine', 1500, 2100, 0.16, 0.2);
      }
    } else {
      if (me.hc > 0 && ok) {
        me.hq = me.hc;
        me.hc = 0;
        fire();
      }
      me.hc = 0;
      me.hf = 0;
    }
    me.trig = 0;
  } else me.hc = 0;
  /* 空になったまま装填が始まっていなければ、ここで必ず始める */
  if (W0().type === 'gun' && W0().mag && me.mags[me.wep] <= 0 && !me.rel) {
    me.mags[me.wep] = 0;
    reload();
  }
  if (
    !W0().hold &&
    !(W0().mag && me.mags[me.wep] <= 0) &&
    (W0().semi ? me.trig > 0 || me.bq > 0 : btn.l) &&
    W0().type === 'gun' &&
    !lk &&
    (!me.guard || ONE[me.wep]) &&
    !aimN &&
    !(me.wv > 0.28) &&
    me.sw <= 0 &&
    me.cool <= 0 &&
    !me.rel &&
    !bowOn(me) &&
    !ml
  ) {
    me.trig = 0;
    fire();
  }
  if (me.s2) subFire(dt, lk, ml);
  if (!net.on) {
    me.refill += dt;
    if (me.refill > 5) {
      me.refill = 0;
      me.nn = NADES[me.nk].n;
    }
  }
  if (W0().type === 'drone' && me.trig > 0 && !lk && me.sw <= 0 && !me.mel) {
    me.trig = 0;
    launchDrone();
  }
  special(dt, lk);
  if (me.hush > 0 || dgShut(me)) btn.l = L0;
  pose(my, me, dt, mv, fx, fz);
  if (me.mel) me.pw = 0;
  turboFx(my, me, dt);
  BURN(my, me, dt);
  world(dt);
}
