/* 特殊武器: 鉄球とチャージ砲 */
function handPos(B) {
  B.root.updateMatrixWorld(true);
  return B.guns.hammer.m[0].getWorldPosition(V());
}
const spinPos = (q, t, o = V()) => o.set(q.pos.x + Math.sin(t) * 11, q.pos.y + 23, q.pos.z + Math.cos(t) * 11);
function goRage() {
  me.raged = true;
  me.rage = MECHS[me.mech].rage;
  me.gauge = 100;
  me.over = false;
  bump(1.6);
  fovK = 1.3;
  flashMsg = '赤熱化!';
  flashT = performance.now();
  tone('sawtooth', 70, 620, 0.7, 0.4);
  hiss('lowpass', 500, 2600, 0.7, 0.7);
  for (let i = 0; i < 14; i++)
    emit(
      puffs,
      tmp
        .copy(me.pos)
        .setY(me.pos.y + 5)
        .add(rv(5)),
      rv(44),
      0.45,
      1.1,
      1,
      '#fff1d0',
      '#e8562a',
      0,
      2.5
    );
}
/* 白磁の C: 光学迷彩。銃を撃つと解ける。近接とグレネードは、Cで解いてから使う */
function cloakSkill(dt, lk) {
  const M = MECHS[me.mech],
    c = !!key.KeyC;
  if (!M.cloak) {
    me.hid = 0;
    me.hush = 0;
    me.kc = c;
    return;
  }
  if (me.ce === undefined) me.ce = 1;
  const off = () => {
    me.hid = 0;
    me.hush = 0.45;
    tone('sine', 240, 900, 0.3, 0.14);
    hiss('bandpass', 700, 2600, 0.3, 0.16);
  };
  if (c && !me.kc && !lk) {
    if (me.hid) off();
    else if (me.ce >= 1 && !me.mel && !me.ham && !me.chg && !me.pc) {
      me.hid = 1;
      me.reveal = 0;
      me.rel = 0;
      aimN = false;
    } else tone('square', 200, 150, 0.1, 0.12);
  }
  me.kc = c;
  /* 銃を撃つと自動で解ける。その1発はそのまま出る */
  if (
    me.hid &&
    (btn.l || me.trig > 0) &&
    !lk &&
    ['gun', 'charge'].includes(W0().type) &&
    me.mags[me.wep] > 0 &&
    me.sw <= 0 &&
    me.cool <= 0
  ) {
    off();
    me.hush = 0;
    return;
  }
  /* 解いた後は、満タンまで貯まるまで使えない */
  if (me.hid) {
    me.ce -= dt / M.cloak;
    me.hush = 0.45;
    if (me.ce <= 0 || me.stun > 0) {
      me.ce = Math.max(0, me.ce);
      off();
    }
  } else {
    me.ce = Math.min(1, me.ce + dt / 13);
    me.hush = Math.max(0, (me.hush || 0) - dt);
  }
}
/* 自爆ドローン: 視点がドローンに移り、本体はその場で無防備になる */
function launchDrone() {
  if (me.drn || me.dcd > 0 || me.hush > 0) {
    tone('square', 200, 150, 0.1, 0.12);
    return;
  }
  const p = me.pos.clone();
  p.y += 15;
  const bk = V(Math.sin(me.face), 0, Math.cos(me.face));
  p.addScaledVector(bk, Math.max(0, Math.min(4.5, cast(p, bk, 7) - 2)));
  p.y += Math.max(0, Math.min(2.5, cast(p, V(0, 1, 0), 6) - 2));
  for (let i = 0; i < 16; i++)
    emit(
      puffs,
      tmp.copy(p).add(rv(2)),
      V(bk.x * 24, -14, bk.z * 24).add(rv(16)),
      0.5,
      1.6,
      1.8,
      '#fff1d0',
      '#9a9698',
      0,
      2.5
    );
  me.drn = {
    p,
    s: 0,
    v: V(bk.x * 10, 46, bk.z * 10),
    yaw: me.yaw,
    pitch: Math.max(-0.2, me.pitch),
    t: WEAPONS.drone.time,
    a: false,
    b: !btn.r,
    r: 0
  };
  me.ads = 0;
  aimN = false;
  hiss('bandpass', 500, 2400, 0.5, 0.5);
  tone('sawtooth', 160, 620, 0.45, 0.18);
  bump(0.4);
}
function endDrone(cd) {
  const d = me.drn;
  if (!d) return;
  me.drn = null;
  me.dcd = cd;
  me.trig = 0;
  atkQ = dashQ = false;
  btn.r = 0;
  key.KeyC = 0;
  d.p && emit(puffs, d.p, V(0, 8, 0), 0.6, 2, 1.4, '#fff6dc', '#8b867d', 0, 2);
}
function boomDrone() {
  const p = me.drn.p.clone();
  endDrone(WEAPONS.drone.cd);
  send({ t: 'x', k: 'drone', p: p.toArray(), i: 0, a: 0 });
  popN('drone', p, 0, true);
}
const dronePilot = d =>
  V(-Math.sin(d.yaw) * Math.cos(d.pitch), Math.sin(d.pitch), -Math.cos(d.yaw) * Math.cos(d.pitch));
function droneStep(dt) {
  if (me.dcd > 0) {
    me.dcd -= dt;
    if (me.dcd <= 0 && me.mech === 'drone') tone('square', 500, 900, 0.12, 0.15);
  }
  const d = me.drn;
  if (!d) return;
  if (me.dead || me.stun > 0 || frozen() || photo) {
    endDrone(5);
    return;
  }
  d.t -= dt;
  if (!btn.l) d.a = true;
  if (!btn.r) d.b = true;
  if (d.a && btn.l) {
    boomDrone();
    return;
  }
  if ((d.b && btn.r) || d.t <= 0) {
    tone('square', 500, 160, 0.2, 0.16);
    endDrone(5);
    return;
  }
  const f = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0),
    x = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0),
    up = key.Space ? 1 : 0,
    sh = key.ShiftLeft || key.ShiftRight,
    s = sh ? 150 : f > 0 ? 100 : f < 0 ? 14 : 58,
    q = dronePilot(d);
  d.r = damp(d.r, x * 0.45, 6, dt);
  tmp
    .copy(q)
    .multiplyScalar(s)
    .add(tmp2.set(Math.cos(d.yaw) * x * 55, up * 45, -Math.sin(d.yaw) * x * 55));
  d.s += dt;
  const up0 = d.s < 0.45;
  if (up0) tmp.set(d.v.x, 58, d.v.z);
  d.v.lerp(tmp, 1 - Math.exp(-4 * dt));
  const l = d.v.length() * dt,
    n = d.v.clone().normalize(),
    w = cast(d.p, n, l + 1.8),
    h = castFoe(d.p, n, w);
  d.p.addScaledVector(n, Math.min(l, h.t));
  let near = !!h.f || w < l + 1.8;
  for (const e of foes)
    if (e.alive) {
      const b = fbox(e);
      if (
        d.p.x > b.x0 - 3 &&
        d.p.x < b.x1 + 3 &&
        d.p.z > b.z0 - 3 &&
        d.p.z < b.z1 + 3 &&
        d.p.y > b.y0 - 2 &&
        d.p.y < b.h + 3
      )
        near = true;
    }
  if (up0 && near && !h.f) {
    near = false;
    d.v.y *= 0.3;
    d.s = 0.45;
  }
  d.n = (d.n || 0) - dt;
  if (d.n < 0) {
    d.n = 0.09;
    const k = d.v.length();
    tone('sawtooth', 150 + k * 1.3, 155 + k * 1.3, 0.11, 0.045);
  }
  if (near || Math.abs(d.p.x) > LIM + 90 || Math.abs(d.p.z) > LIM + 90 || d.p.y > 340) boomDrone();
}
/* 相手のドローンは撃ち落とせる。撃った側が判定して知らせる */
const droneHit = n => {
  const q = ri.drn;
  if (!q || q.x) return;
  q.hp -= n;
  hitT = 0.16;
  for (let i = 0; i < 6; i++) emit(bits, q.p, rv(40), 0.4, 0.6, 0, '#ffe9a8', '#ff7a3c', 40);
  tone('square', 1100, 600, 0.06, 0.12);
  if (q.hp <= 0) {
    q.x = 1;
    send({ t: 'dk' });
    for (let i = 0; i < 14; i++) emit(puffs, q.p, rv(34), 0.5, 2, 1.3, '#ffd35c', '#5b4258', 0, 3);
    flashMsg = 'ドローン撃墜!';
    flashT = performance.now();
  }
};
const passDrone = (o, d, l) => {
  const q = ri.drn;
  if (!q || q.x || !ri.alive) return false;
  const t = clamp(tmp.copy(q.p).sub(o).dot(d), 0, l);
  return tmp2.copy(o).addScaledVector(d, t).distanceTo(q.p) < 4;
};
function drawDrn(B, q, dt) {
  const o = B.dr,
    d = q.drn,
    on = !!d && !q.dead && !d.x;
  o.visible = on && B !== my;
  if (!on || B === my) return;
  o.position.copy(d.p);
  o.rotation.set(d.pitch * 0.5 - 0.25, d.yaw, Math.sin(time * 5) * 0.08, 'YXZ');
  B.dn = (B.dn || 0) - dt;
  if (B.dn < 0) {
    B.dn = 0.1;
    from(d.p, 230, n => tone('sawtooth', 260, 250, 0.12, 0.2 * n));
  }
}
function special(dt, lk) {
  droneStep(dt);
  guardSkill(dt, lk);
  if (me.dead) my.disk.visible = false;
  /* 標準機: 耐久3割で1回だけ赤熱化。練習中は C で試せる */
  if (MECHS[me.mech].rage && !me.dead) {
    if (
      !me.raged &&
      (net.on ? ref.phase === 'fight' && ref.alive[ME()] && ref.hp[ME()] <= ref.max[ME()] * 0.5 : key.KeyC)
    )
      goRage();
    if (me.rage > 0) {
      me.rage -= dt;
      if (R() < dt * 9)
        emit(
          puffs,
          tmp
            .copy(me.pos)
            .setY(me.pos.y + 15)
            .add(rv(3)),
          V(0, 18, 0),
          0.5,
          0.6,
          1,
          '#ffb27a',
          '#c9b8c0',
          0,
          1
        );
      if (me.rage <= 0) {
        hiss('lowpass', 1800, 200, 0.8, 0.4);
        if (!net.on) me.raged = false;
      }
    }
  }
  {
    const c = photo ? PH.on && (me.wep === 'sniper' || me.hid) : me.hid && me.cloak > 0.25;
    skin(my, c ? CLOAK : me.rage > 0 ? HOT : null);
    if (photo || my.ph || me.hid || my.hd) {
      my.ph = photo;
      my.hd = me.hid;
      for (const j of my.jets) j.visible = !c;
      my.ck = damp(my.ck === undefined ? 1 : my.ck, c ? 0 : 1, 4, dt);
      if (c) CLOAK.opacity = photo ? my.ck : Math.max(my.ck, 0.22, Math.min(0.5, me.vel.length() / 130));
    }
  }
  /* パイルバンカー: 溜めながらダッシュできる */
  {
    const pw = WEAPONS.pile,
      can = me.wep === 'pile' && btn.l && !lk && !me.mel && me.melCool <= 0 && me.sw <= 0 && !me.guard;
    if (can) {
      if (!me.pc) me.hum = 0;
      const o = me.pc;
      me.pc = Math.min(pw.time, o + dt);
      me.hum -= dt;
      if (me.hum < 0) {
        me.hum = 0.1;
        const q = me.pc / pw.time;
        tone('square', 70 + q * 160, 80 + q * 170, 0.1, 0.06 + q * 0.08);
      }
      if (me.pc >= pw.time && o < pw.time) {
        tone('square', 1100, 1100, 0.12, 0.25);
        bump(0.4);
      }
    } else if (me.pc > 0) {
      const q = me.pc / pw.time;
      me.pc = 0;
      if (me.wep === 'pile' && !lk && !me.mel && q > 0.12) {
        melee();
        me.mel.pw = lerp(0.15, 1, q);
        me.mel.full = q >= 1;
      }
    }
  }
  const h = me.ham;
  if (me.wep === 'hammer') {
    if (!h && btn.l && !lk && me.cool <= 0 && me.sw <= 0 && !me.guard)
      me.ham = { ph: 'spin', t: 0, a: me.face, p: V(), n: 0 };
    if (h && h.ph === 'spin') {
      h.t += dt;
      h.a += dt * (7 + Math.min(1, h.t / 2) * 11);
      spinPos(me, h.a, h.p);
      h.n -= dt;
      if (h.n < 0) {
        h.n = 0.32;
        hiss('bandpass', 300, 700, 0.22, 0.3);
      }
      if (lk) me.ham = null;
      else if (!btn.l && h.t > 0.6) {
        const w = cast(cam.position, camDir, 500),
          f = castFoe(cam.position, camDir, w),
          aim = cam.position.clone().addScaledVector(camDir, Math.max(40, f.f ? f.t : w));
        h.pw = clamp(h.t / 2, 0.3, 1);
        h.ph = 'out';
        h.d = aim.sub(h.p).normalize();
        h.go = 0;
        h.hit = false;
        me.thr = 0;
        me.recoil = 1.6;
        hiss('bandpass', 500, 1500, 0.35, 0.7);
        tone('sine', 160, 60, 0.3, 0.4);
        bump(0.6);
      }
    }
  } else if (h && h.ph === 'spin') me.ham = null;
  if (h && h.ph === 'out') {
    if (h.go > 30) {
      let ba = 0.38,
        t = null;
      for (const f of foes)
        if (f.alive) {
          tmp
            .copy(f.pos)
            .setY(f.pos.y + 9)
            .sub(h.p);
          const l = tmp.length(),
            a = tmp.normalize().angleTo(h.d);
          if (l < 220 && a < ba) {
            ba = a;
            t = tmp.clone();
          }
        }
      if (t && ba > 0.001) h.d.lerp(t, Math.min(1, (0.55 * dt) / ba)).normalize();
    }
    const d = (260 + h.pw * 150) * dt,
      w = cast(h.p, h.d, d + 3);
    h.p.addScaledVector(h.d, Math.min(d, w));
    h.go += d;
    if (!h.hit)
      for (const f of foes)
        if (f.alive) {
          const b = fbox(f);
          if (
            h.p.x > b.x0 - 4 &&
            h.p.x < b.x1 + 4 &&
            h.p.z > b.z0 - 4 &&
            h.p.z < b.z1 + 4 &&
            h.p.y > b.y0 - 4 &&
            h.p.y < b.h + 4
          ) {
            h.hit = true;
            h.ph = 'back';
            stop = Math.max(stop, 0.08);
            bump(1);
            tone('square', 180, 50, 0.25, 0.5);
            if (f.rival) {
              spark(f, h.p);
              claim('hammer', h.pw, h.d);
            } else hurt(f, h.pw * 150, h.p.clone(), true);
            break;
          }
        }
    if (w < d + 3) {
      h.ph = 'back';
      bump(0.5);
      hiss('lowpass', 800, 120, 0.3, 0.6);
      for (let i = 0; i < 8; i++) emit(puffs, h.p, rv(24), 0.5, 1.4, 1.4, '#c4baa8', '#8b867d', 0, 3);
    } else if (h.go > 105 + h.pw * 98) h.ph = 'back';
  } else if (h && h.ph === 'back') {
    tmp
      .copy(me.pos)
      .setY(me.pos.y + 11)
      .sub(h.p);
    const l = tmp.length();
    if (l < 9 || me.dead) {
      {
        const mi = !me.ham.hit;
        me.ham = null;
        me.cool = mi ? 1 : 0.35;
        if (mi) me.lag = 1;
      }
      tone('square', 300, 200, 0.08, 0.15);
    } else h.p.addScaledVector(tmp.normalize(), 340 * dt);
  }
  /* チャージ砲 */
  const cw = WEAPONS.charge,
    can = me.wep === 'charge' && btn.l && !lk && me.mags.charge > 0 && !me.rel && me.sw <= 0 && !me.mel && !me.guard;
  if (can) {
    if (!me.chg) me.hum = 0;
    me.chg = Math.min(cw.time, me.chg + dt);
    me.hum -= dt;
    if (me.hum < 0) {
      me.hum = 0.12;
      const q = me.chg / cw.time;
      tone('sawtooth', 120 + q * 700, 140 + q * 760, 0.14, 0.05 + q * 0.1);
    }
    if (me.chg >= cw.time && !me.full) {
      me.full = true;
      tone('sine', 1400, 2000, 0.2, 0.25);
    }
  } else {
    if (me.chg >= cw.time && !lk && me.wep === 'charge') {
      me.mags.charge = 0;
      my.root.updateMatrixWorld(true);
      const m = my.guns.charge.m[0].getWorldPosition(V()),
        cf = castFoe(cam.position, camDir, 700),
        d = cam.position
          .clone()
          .addScaledVector(camDir, cf.f ? cf.t + 3 : 600)
          .sub(m)
          .normalize();
      beam(m, d, false);
      send({ t: 'b', p: m.toArray(), d: d.toArray() });
      me.recoil = 2.4;
      bump(2);
      me.vel.addScaledVector(d, -45);
      for (const f of [...foes])
        if (f.alive) {
          const b = fbox(f);
          for (const c of ['x', 'z']) {
            b[c + '0'] -= 4;
            b[c + '1'] += 4;
          }
          b.y0 -= 4;
          b.h += 4;
          const h = rayBox(m, d, b, 700);
          if (h >= 0) {
            const q = m.clone().addScaledVector(d, h);
            if (f.rival) {
              spark(f, q);
              claim('charge', h < 45 ? 0.5 : 1, d);
            } else hurt(f, 300, q, true);
          }
        }
      reload();
    }
    me.chg = 0;
    me.full = false;
  }
  me.charging = me.chg > 0 || me.pc > 0;
  /* ロックオン: バズーカを覗いて相手を約1秒とらえる */
  let t = null;
  /* 追尾ミサイル: 引き金を離すか撃ち切ったら、ロックは外れる。続けて追尾させるには捕まえ直す */
  if (me.salvo && (!btn.l || me.wep !== 'swarm' || me.rel > 0 || me.dead)) {
    me.salvo = 0;
    me.lockT = 0;
    me.lockF = null;
    me.lkS = 0;
    tone('square', 700, 320, 0.12, 0.12);
  }
  if (((me.wep === 'bazooka' && me.ads > 0.5) || (me.wep === 'swarm' && me.ads > 0.5)) && !lk) {
    let ba = me.wep === 'swarm' ? 0.2 : 0.16;
    for (const f of foes)
      if (f.alive) {
        tmp
          .copy(f.pos)
          .setY(f.pos.y + 9)
          .sub(cam.position);
        const l = tmp.length(),
          a = tmp.normalize().angleTo(camDir);
        if (
          a < ba &&
          l < 480 &&
          !(f.cloak > 0.35) &&
          !smoky(cam.position, f.pos) &&
          cast(cam.position, tmp, l) > l - 10
        ) {
          ba = a;
          t = f;
        }
      }
  }
  if (t && t === me.lockF) me.lkS = 10;
  else me.lkS = (me.lkS || 0) - dt;
  const hold =
    me.wep === 'swarm' &&
    me.lockT >= 1 &&
    me.lockF &&
    me.lockF.alive &&
    !(me.lockF.cloak > 0.35) &&
    me.lkS > 0 &&
    !me.dead;
  if (hold && t !== me.lockF) {
  } else if (t && (t === me.lockF || !me.lockF)) {
    const o = me.lockT;
    me.lockF = t;
    me.lockT = Math.min(1, o + dt);
    if (Math.floor(o * 5) !== Math.floor(me.lockT * 5))
      tone('square', me.lockT >= 1 ? 1500 : 900, me.lockT >= 1 ? 1500 : 900, 0.07, 0.12);
  } else {
    me.lockT = Math.max(0, me.lockT - dt * 3);
    if (!me.lockT) me.lockF = t;
  }
}
const beams = Array.from({ length: 4 }, () => {
  const o = new T.Group(),
    a = addM('#fff', 0),
    b = addM('#fff', 0);
  o.add(
    mesh(new T.CylinderGeometry(3.6, 3.6, 1, 14, 1, true).rotateX(PI / 2).translate(0, 0, 0.5), a, false),
    mesh(new T.CylinderGeometry(1.7, 1.7, 1, 10).rotateX(PI / 2).translate(0, 0, 0.5), b, false)
  );
  o.visible = false;
  scene.add(o);
  return { o, a, b, t: 0 };
});
let bn = 0;
function beam(p, d, enemy) {
  if (!enemy || COM.on) wreckBy('charge', p.clone(), d);
  const b = beams[(bn = (bn + 1) % 4)];
  b.t = 0.55;
  b.a.color.set(enemy ? '#ff6a2e' : '#3ff0dc');
  b.o.position.copy(p);
  b.o.lookAt(tmp.copy(p).add(d));
  b.o.scale.set(1, 1, 700);
  b.o.visible = true;
  flash.color.set(enemy ? '#fa6' : '#6ff');
  flash.position.copy(p);
  flash.intensity = calm ? 80 : 300;
  const snd = n => {
    tone('sawtooth', 900, 60, 0.8, 0.5 * n);
    hiss('bandpass', 2200, 200, 0.8, 0.8 * n);
    tone('sine', 90, 30, 0.7, 0.6 * n);
  };
  if (enemy) from(p, 600, n => snd(0.35 + n * 0.6));
  else snd(1);
  for (let i = 0; i < 16; i++)
    emit(
      bits,
      tmp2.copy(p).addScaledVector(d, i * 14),
      rv(30),
      0.6,
      0.8,
      0,
      '#eaffff',
      enemy ? '#ff7a2e' : '#3ff0dc',
      0
    );
}
