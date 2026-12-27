/* 攻撃 */
let stop = 0,
  shake = 0,
  fovK = 0;
const bump = v => (shake = Math.min(2.6, shake + v * TUNE.shake * (calm ? 0.15 : 1)));
const shots = Array.from({ length: 110 }, () => {
  const o = new T.Group(),
    sm = addM('#3ff0dc', 0.6);
  o.add(
    mesh(new T.CylinderGeometry(0.75, 0.75, 16, 8).rotateX(PI / 2), sm, false),
    mesh(
      new T.CylinderGeometry(0.3, 0.3, 15, 6).rotateX(PI / 2),
      new T.MeshBasicMaterial({ color: '#eafffb', fog: false }),
      false
    )
  );
  o.visible = false;
  scene.add(o);
  return { o, sm, on: false, d: V() };
});
const camDir = V(),
  tmp = V(),
  tmp2 = V();
const W0 = () => WEAPONS[me.wep],
  busy = () => photo || !!me.drn || me.dead || me.stun > 0 || me.pgt > 0 || me.spt > 0 || frozen();
function reload() {
  {
    const S = me.s2;
    if (S && !S.rel && S.mag < WEAPONS[S.k].mag && !busy() && my.pickS !== 'left') S.rel = WEAPONS[S.k].reload;
  }
  const w = W0();
  if (!w.mag || me.rel || (me.chg && me.mags.charge) || me.mags[me.wep] >= w.mag || busy()) return;
  me.rel = w.reload;
  SMP.play('mag', 0.8);
  tone('square', 180, 320, 0.09, 0.12);
}
function pick(i) {
  me.back = null;
  if (me.lag > 0) return;
  if (i === 3 && MECHS[me.mech].first) i = 0;
  if (me.cs) {
    if (i === 1 && me.s2) i = 0;
    if (i === 3) {
      const q = me.slots.indexOf(me.slots[3]);
      if (q < 2) i = q;
    }
    if (me.slots[i] === 'none') {
      tone('square', 200, 150, 0.08, 0.1);
      return;
    }
  }
  if (i === me.slot || me.mel || me.ham || me.chg || busy()) return;
  if (me.sm) me.sm[me.slot] = me.mags[me.wep];
  me.bq = 0;
  me.fo = 0;
  me.slot = i;
  if (i < 3) me.gun = i;
  if (i < 2) me.hd = i;
  me.wep = me.slots[i];
  if (me.sm && me.sm[i] !== undefined && i < 2) me.mags[me.wep] = me.sm[i];
  me.sw = TUNE.switchT;
  me.rel = 0;
  aimN = false;
  atkQ = false;
  tone('square', 260, 520, 0.08, 0.12);
  if (W0().type === 'melee') tone('sawtooth', 80, 300, 0.3, 0.12);
}
/* とっさの近接: 今の武器のまま振って、終わったら持っていた銃に戻る */
function quick() {
  if (me.hush > 0 || dgShut(me)) return;
  if (W0().type === 'melee' && (me.slot === 3 || me.mel || me.cs)) {
    atkQ = true;
    return;
  }
  if (me.mel || me.ham || me.chg || me.melCool > 0 || me.lag > 0 || busy()) return;
  if (WEAPONS[me.slots[3]].type !== 'melee') {
    if (me.slot === 3) pick(me.gun);
    else pick(3);
    return;
  }
  const b = me.slot;
  me.slot = 3;
  me.wep = me.slots[3];
  me.back = b;
  me.sw = 0;
  me.rel = 0;
  aimN = false;
  atkQ = true;
}
const SND = {
  swarm: v => {
    hiss('bandpass', 700, 2600, 0.4, 0.45 * v);
    tone('sawtooth', 240, 90, 0.2, 0.18 * v);
  },
  bounce: v => {
    tone('square', 760, 190, 0.1, 0.12 * v);
    tone('sine', 1500, 900, 0.09, 0.12 * v);
    hiss('highpass', 2400, 900, 0.06, 0.1 * v);
  },
  revolver: v => {
    hiss('lowpass', 3600, 240, 0.26, 0.75 * v);
    tone('square', 300, 55, 0.16, 0.35 * v);
    tone('sine', 120, 40, 0.22, 0.4 * v);
  },
  mega: v => {
    tone('sine', 1900, 140, 0.42, 0.4 * v);
    tone('sawtooth', 620, 60, 0.38, 0.28 * v);
    hiss('bandpass', 2600, 300, 0.36, 0.45 * v);
  },
  twin: v => {
    hiss('lowpass', 2000, 160, 0.28, 0.7 * v);
    tone('square', 170, 38, 0.22, 0.36 * v);
  },
  mg: v => {
    hiss('lowpass', 3200, 420, 0.1, 0.4 * v);
    tone('square', 380, 90, 0.08, 0.16 * v);
  },
  smg: v => {
    hiss('highpass', 2400, 1200, 0.05, 0.2 * v);
    tone('square', 620, 170, 0.05, 0.09 * v);
  },
  burst: v => {
    hiss('highpass', 2000, 700, 0.09, 0.26 * v);
    tone('sawtooth', 1100, 160, 0.1, 0.14 * v);
  },
  dmr: v => {
    hiss('lowpass', 4200, 300, 0.26, 0.6 * v);
    tone('sawtooth', 1500, 80, 0.2, 0.22 * v);
  },
  lmg: v => {
    hiss('lowpass', 2400, 260, 0.12, 0.5 * v);
    tone('square', 230, 58, 0.1, 0.2 * v);
  },
  auto: v => {
    hiss('lowpass', 2400, 220, 0.2, 0.55 * v);
    tone('square', 240, 60, 0.13, 0.22 * v);
  },
  beam: v => {
    tone('sine', 2600, 520, 0.2, 0.24 * v);
    tone('sawtooth', 900, 240, 0.16, 0.1 * v);
    hiss('bandpass', 3400, 900, 0.14, 0.18 * v);
  },
  gat: v => {
    hiss('highpass', 1900, 800, 0.05, 0.22 * v);
    tone('sawtooth', 460, 130, 0.05, 0.12 * v);
  },
  coil: v => {
    const q = 1 + (me.av || 0) * 0.8;
    tone('sine', 900 * q, 260, 0.08, 0.2 * v);
    tone('square', 1700 * q, 500, 0.05, 0.06 * v);
    hiss('bandpass', 3000, 900, 0.07, 0.2 * v);
  },
  needle: v => {
    tone('triangle', 1500, 700, 0.05, 0.16 * v);
    hiss('highpass', 4200, 2200, 0.04, 0.16 * v);
  },
  arc: v => {
    hiss('bandpass', 2600 + R() * 1800, 900, 0.08, 0.3 * v);
    tone('sawtooth', 90 + R() * 60, 70, 0.08, 0.12 * v);
  },
  kugi: v => {
    hiss('lowpass', 3000, 500, 0.06, 0.4 * v);
    tone('square', 260, 90, 0.05, 0.2 * v);
    tone('triangle', 2100, 900, 0.04, 0.1 * v);
  },
  mori: v => {
    tone('sawtooth', 420, 90, 0.16, 0.24 * v);
    hiss('bandpass', 900, 2600, 0.22, 0.5 * v);
    tone('triangle', 1700, 500, 0.12, 0.14 * v);
  },
  mute: v => {
    hiss('lowpass', 1200, 300, 0.06, 0.3 * v);
    tone('triangle', 520, 180, 0.04, 0.08 * v);
  },
  yumi: v => {
    tone('triangle', 330, 110, 0.14, 0.4 * v);
    hiss('highpass', 3200, 5200, 0.12, 0.26 * v);
    tone('square', 1300, 260, 0.05, 0.1 * v);
  },
  futa: v => {
    hiss('lowpass', 3400, 420, 0.09, 0.4 * v);
    tone('square', 480, 150, 0.06, 0.16 * v);
  },
  uzi: v => {
    hiss('highpass', 3000, 1500, 0.05, 0.16 * v);
    tone('square', 700, 200, 0.05, 0.07 * v);
  },
  flamer: v => {
    hiss('bandpass', 520, 760, 0.09, 0.3 * v);
    hiss('lowpass', 300, 180, 0.09, 0.2 * v);
  },
  cannon: v => {
    hiss('lowpass', 2400, 300, 0.12, 0.45 * v);
    tone('square', 260, 60, 0.1, 0.24 * v);
  },
  launcher: v => {
    tone('sine', 230, 70, 0.18, 0.6 * v);
    hiss('lowpass', 1500, 260, 0.16, 0.4 * v);
  },
  mortar: v => {
    tone('sine', 130, 38, 0.36, 0.8 * v);
    hiss('lowpass', 900, 120, 0.32, 0.6 * v);
  },
  mini: v => {
    hiss('highpass', 1700, 700, 0.055, 0.2 * v);
    tone('sawtooth', 420, 120, 0.05, 0.12 * v);
  },
  pistol: v => {
    hiss('highpass', 1800, 600, 0.14, 0.35 * v);
    tone('square', 520, 90, 0.14, 0.2 * v);
  },
  rifle: v => {
    tone('sawtooth', 1500, 190, 0.16, 0.16 * v);
    hiss('highpass', 2500, 900, 0.1, 0.16 * v);
  },
  shotgun: v => {
    hiss('lowpass', 2600, 200, 0.3, 0.7 * v);
    tone('square', 210, 50, 0.18, 0.3 * v);
  },
  sniper: v => {
    tone('sawtooth', 2600, 90, 0.35, 0.3 * v);
    hiss('bandpass', 1800, 200, 0.5, 0.6 * v);
  },
  bazooka: v => {
    hiss('bandpass', 400, 900, 0.5, 0.7 * v);
    tone('sine', 120, 45, 0.3, 0.5 * v);
  }
};
/* 発射音の重み: 腹に来る低い音、空気が割れる破裂、街に響く残り。0=軽い 1=大砲 */
const HEFT = {
  kugi: 0.4,
  mori: 0.7,
  yumi: 0.35,
  futa: 0.34,
  gat: 0.3,
  coil: 0.34,
  needle: 0.12,
  uzi: 0.22,
  smg: 0.26,
  mini: 0.28,
  mg: 0.42,
  rifle: 0.46,
  lmg: 0.5,
  burst: 0.5,
  pistol: 0.6,
  revolver: 0.85,
  dmr: 0.85,
  shotgun: 1,
  auto: 0.78,
  sniper: 1,
  bazooka: 0.95,
  launcher: 0.65,
  mortar: 0.95,
  cannon: 0.7,
  twin: 1,
  mega: 0.8,
  beam: 0.34,
  bounce: 0.36,
  swarm: 0.3
};
for (const k in HEFT) {
  const f = SND[k],
    w = HEFT[k];
  if (f)
    SND[k] = v => {
      f(v * 0.8);
      hiss('highpass', 5200, 2600, 0.018 + w * 0.012, (0.2 + w * 0.3) * v);
      tone('triangle', 150 + w * 40, 30, 0.09 + w * 0.2, (0.3 + w * 0.55) * v);
      hiss('lowpass', 1100 + w * 500, 70, 0.1 + w * 0.32, (0.22 + w * 0.5) * v);
      if (w > 0.55) hiss('lowpass', 420, 60, 0.45 + w * 0.5, w * 0.3 * v);
    };
}
/* 撃った弾の札: n=何回目の引き金か b=何回目のバーストか。連続命中を数えるのに使う */
const tag = { n: 0, b: 0 },
  row = { n: -9, c: 0, b: -1, h: 0 };
/* 弾が届くころに相手がいる場所 */
function leadAt(f, wp, out) {
  const y = f.pos.y + 9.5,
    v = f.rival ? f.vel : f.lv;
  out.set(f.pos.x, y, f.pos.z);
  const sv = bulV(wp);
  if (!v || !sv) return out;
  for (let i = 0; i < 2; i++) {
    const t = Math.min(1.1, Math.hypot(out.x - me.pos.x, out.y - me.pos.y - 11, out.z - me.pos.z) / sv);
    out.set(f.pos.x + v.x * t, y + v.y * t, f.pos.z + v.z * t);
  }
  return out;
}
function fire() {
  const k = me.wep,
    wp = W0();
  tag.n++;
  if (!(me.bq > 0)) tag.b++;
  me.cool = wp.spin ? Math.max(me.cool, -0.02) + 1 / (4 + 16 * me.spin) : wp.rate / (me.rage > 0 ? 1.35 : 1);
  if (wp.ramp) {
    me.cool *= lerp(1.1, wp.ramp, me.av || 0);
    me.av = Math.min(1, (me.av || 0) + 0.2);
  }
  /* 電磁機銃: 撃ち続けた時間で威力が上がる */
  const surge = wp.surge ? 1 + wp.surge * (me.av || 0) : 1;
  if (wp.surge) me.av = Math.min(1, (me.av || 0) + 0.045);
  if (HV()) me.cool *= RIKU.rate;
  me.mags[k]--;
  if (wp.burst) {
    me.bq = me.bq > 0 ? me.bq - 1 : Math.min(wp.burst - 1, me.mags[k]);
    if (me.bq > 0) me.cool = 0.07;
  }
  if (k === 'uzi' && !me.guard && me.cs && MECHS.cus.guard) me.cool *= 1.5;
  if (me.guard) {
    if (k === 'uzi') me.cool *= 2;
    if (net.host) wear(0, k);
  }
  me.recoil = k === 'uzi' ? 0.5 : wp.rate < 0.2 ? 1 : 1.8;
  const aim = V(),
    o = cam.position,
    start = camDist + 6;
  let best = wp.cone || (net.on ? 0.028 : 0.045) * (k === 'sniper' ? 0.3 : 1),
    pk = null;
  for (const f of foes)
    if (f.alive) {
      /* 目印の点(この先に相手が来る)の近くを狙えば、少しだけ吸い付く */
      const a = leadAt(f, wp, tmp).sub(o).normalize().angleTo(camDir);
      tmp.copy(f.pos);
      tmp.y += 9.5;
      tmp.sub(o);
      const l = tmp.length();
      tmp.normalize();
      if (a < best && l < 600 && !(f.cloak > 0.35) && !smoky(o, f.pos) && cast(o, tmp, l) > l - 10) {
        best = a;
        pk = f;
      }
    }
  const w = cast(o, camDir, 900),
    h = castFoe(o, camDir, w);
  let da = null;
  if (ri.drn && !ri.drn.x && ri.alive) {
    tmp
      .copy(ri.drn.p)
      .addScaledVector(ri.drn.v, ri.drn.p.distanceTo(o) / (bulV(wp) || 900))
      .sub(o);
    const l = tmp.length();
    if (tmp.normalize().angleTo(camDir) < 0.05 && cast(o, tmp, l) > l - 4) da = tmp.clone().multiplyScalar(l).add(o);
  }
  if (h.f) aim.copy(o).addScaledVector(camDir, h.t + 2);
  else if (da) aim.copy(da);
  else if (pk && !wp.rocket) leadAt(pk, wp, aim);
  else aim.copy(o).addScaledVector(camDir, Math.max(w, start + 20));
  const ads = me.ads > 0.6,
    /* 止まって構えた軽機関銃と、走り撃ちのサブマシンガン */
    calmV = me.vel.length() < 14,
    sp =
      wp.spread *
      (wp.run && (me.boost || !me.ground) ? wp.run : 1) *
      lerp(1, wp.tight || 0, me.ads) *
      (wp.focus ? 1 - wp.focus * clamp(me.fo || 0, 0, 1) : 1) *
      (armBad(me) ? RIKU.sway : 1),
    l = o.distanceTo(aim);
  if (wp.focus) me.fo = clamp((me.fo || 0) + (calmV ? 0.1 : -0.25), 0, 1);
  me.ht = 0.55;
  if (!wp.pellets)
    aim.add(
      rv(1)
        .normalize()
        .multiplyScalar(l * sp * Math.sqrt(R()))
    );
  if (k === 'sniper') me.reveal = 1.5;
  if (k === 'swarm' && me.lockT >= 1) me.salvo = 1;
  if (wp.lob) lobFire(k, aim);
  else
    for (let i = 0; i < (wp.pellets || 1); i++)
      shoot(
        my,
        k,
        wp.pellets
          ? aim.clone().add(
              rv(1)
                .normalize()
                .multiplyScalar(l * sp * Math.sqrt(R()))
            )
          : aim,
        false,
        (ads ? 1 : wp.hip) *
          (wp.hold ? lerp(0.34, 1, me.hq || 0) : 1) *
          (wp.still ? 1 + wp.still * (me.fo || 0) : 1) *
          surge,
        ads && !wp.fall,
        wp.rocket && me.lockT >= 1 ? me.lockF : null
      );
  if (net.on && !wp.lob)
    send({
      t: 'f',
      k,
      q: wp.hold ? Math.round((me.hq || 0) * 100) / 100 : undefined,
      g: me.guard ? 1 : 0,
      a: aim.toArray(),
      h: wp.rocket && me.lockT >= 1 ? 1 : 0
    });
  bump(wp.rate < 0.2 ? 0.14 : 0.8);
  SND[k](1);
  {
    const q = me.mags[k] / wp.mag;
    if (q <= 0.25 && wp.mag > 8) tone('square', q <= 0.1 ? 2300 : 1700, q <= 0.1 ? 2300 : 1700, 0.03, 0.06);
  }
  if (!me.mags[k]) reload();
}
function shoot(b, k, aim, enemy, mul, flat, home = null, muz0 = null) {
  const wp = WEAPONS[k];
  b.root.updateMatrixWorld(true);
  const ms = b.cu ? cuM(b, k) : b.guns[k].m,
    mo = ms[(b.alt = (b === my ? me : ri).guard ? 0 : (b.alt + 1) % ms.length)] || ms[0],
    m = muz0 ? muz0.clone() : mo.getWorldPosition(V()),
    s = shots.find(s => !s.on) || shots[0];
  /* 銃口が壁の向こうに出ていたら手前から撃つ */
  const c = V(0, 12, 0).applyQuaternion(b.root.quaternion).add(b.root.position),
    e = m.clone().sub(c),
    el = e.length();
  e.normalize();
  const w = cast(c, e, el);
  if (w < el) m.copy(c).addScaledVector(e, Math.max(0, w - 1));
  Object.assign(s, {
    b: 0,
    n: tag.n,
    bi: tag.b,
    home,
    on: true,
    enemy,
    k,
    mul,
    flat,
    dist: 0,
    life: (wp.life || (wp.rocket ? 5 : wp.bounce ? 2 : 1.2)) / (HV() ? RIKU.v : 1),
    v: bulV(wp)
  });
  if (b === my && !enemy && tag.n !== MYS.f) {
    MYS.f = tag.n;
    MYS.shot++;
  }
  if (b.cu) kickC(mo, k);
  s.sm.color.set(enemy ? '#ff7a2e' : '#3ff0dc');
  s.d.copy(aim).sub(m).normalize();
  s.o.position.copy(m);
  s.o.lookAt(aim);
  s.o.scale.set(
    k === 'sniper' ? 1.5 : wp.rocket ? 2.4 : k === 'cannon' ? 2.2 : wp.pellets || k === 'uzi' ? 0.6 : 1,
    k === 'sniper' ? 1.5 : wp.rocket ? 2.4 : k === 'cannon' ? 2.2 : wp.pellets || k === 'uzi' ? 0.6 : 1,
    k === 'sniper' ? 2.6 : wp.rocket || k === 'cannon' ? 0.4 : k === 'beam' ? 3.2 : wp.pellets || k === 'uzi' ? 0.5 : 1
  );
  if (k === 'beam') s.sm.color.set(enemy ? '#ff5aa0' : '#c79aff');
  if (k === 'mega') {
    const q = 1 + (b === my ? me.hq || 0 : b.hq || 0) * 3.4;
    s.o.scale.set(q, q, 3.6);
    s.sm.color.set(enemy ? '#ff6a5a' : '#8ff0ff');
  }
  if (k === 'twin') s.o.scale.set(2.8, 2.8, 0.7);
  if (k === 'gat') s.o.scale.set(0.7, 0.7, 0.6);
  if (k === 'coil') {
    const q = b === my ? me.av || 0 : 0.5;
    s.o.scale.set(0.8 + q * 0.9, 0.8 + q * 0.9, 1.4);
    s.sm.color.set(enemy ? '#ff7a5a' : q > 0.7 ? '#dff6ff' : '#4aa8ff');
  }
  if (k === 'kugi') s.o.scale.set(0.8, 0.8, 0.3);
  if (k === 'mori' || k === 'yumi') s.o.scale.set(1.3, 1.3, 0.7);
  if (k === 'mute') s.o.scale.set(0.35, 0.35, 0.45);
  if (k === 'futa') s.sm.color.set(enemy ? '#ffc02e' : '#d8ff5a');
  if (k === 'needle') {
    s.o.scale.set(0.5, 0.5, 0.34);
    s.sm.color.set(enemy ? '#ffb02e' : '#7dff8a');
  }
  if (k === 'arc') {
    s.sm.color.set(enemy ? '#ff8ad0' : '#b48aff');
    s.o.visible = false;
    zapFx(m, tmp.copy(m).addScaledVector(s.d, Math.min(64, cast(m, s.d, 64), m.distanceTo(aim))), enemy);
  }
  s.o.visible = !wp.flame;
  if (k === 'swarm') {
    s.age = 0;
    s.life = 9;
    s.tgt = aim.clone();
    s.w = R() * 6;
    const q = 6 * Math.sqrt(R());
    s.off = V(Math.sin(s.w * 9) * q, 0, Math.cos(s.w * 9) * q);
    s.ph = 0;
    s.t2 = 0;
    s.top = Math.max(m.y, s.tgt.y) + 105 + R() * 30;
    /* 真上が塞がっていたら、開いている方へ斜めに出す */ const f0 = V(aim.x - m.x, 0, aim.z - m.z).normalize();
    s.d.set((R() - 0.5) * 0.1, 1, (R() - 0.5) * 0.1).normalize();
    if (cast(m, s.d, 125) < 124) {
      let ok = false;
      for (const tl of [0.5, 0.95])
        for (const az of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3.1]) {
          if (ok) break;
          const q = f0
            .clone()
            .applyAxisAngle(V(0, 1, 0), az)
            .multiplyScalar(Math.sin(tl))
            .setY(Math.cos(tl));
          if (cast(m, q, 125) > 124) {
            s.d.copy(q);
            ok = true;
          }
        }
      if (!ok) {
        s.ph = 2;
        s.d.copy(aim).sub(m).normalize();
      }
    }
    s.o.scale.set(1.7, 1.7, 0.42);
  }
  if (!muz0) {
    mo.add(b.mz);
    b.mzT = 0.05;
  }
  b.mz.scale.setScalar(k === 'uzi' ? 6 : k === 'flamer' ? 5 : wp.rate < 0.2 ? 9 : 15);
  b.mz.material.rotation = R() * 6;
  flash.color.set(enemy ? '#fa6' : '#6ff');
  flash.position.copy(m);
  flash.intensity = 70;
}
/* 同じ瞬間に当たった散弾は1回の命中にまとめる */
const pend = {},
  pendB = {};
/* ニードルガン: 刺さっている相手と本数 */
const stuck = { f: null, n: 0, t: 0 };
const flushHits = () => {
  ptnFlush();
  for (const k in pend) {
    claim(k, pend[k], null, pendB[k] | 0);
    delete pend[k];
  }
};
function gunHit(s, f, q) {
  mysHit(s);
  const wp = WEAPONS[s.k],
    s0 = stop;
  let a = (s.mul / (wp.pellets || 1)) * 1.35 ** s.b;
  if (wp.min && s.dist < wp.min) a *= 0.5;
  if (!s.flat) a *= lerp(1, wp.low, clamp((s.dist - wp.near) / (wp.far - wp.near), 0, 1));
  if (wp.streak) {
    row.c = s.n === row.n + 1 ? Math.min(3, row.c + 1) : 0;
    row.n = s.n;
    a *= 1 + wp.streak * row.c;
    if (row.c) tone('square', 700 + row.c * 260, 900 + row.c * 300, 0.06, 0.1);
  }
  if (wp.trio) {
    row.h = s.bi === row.b ? row.h + 1 : 1;
    row.b = s.bi;
    if (row.h === 3) {
      a += wp.trio;
      tone('square', 1200, 1700, 0.08, 0.13);
    }
  }
  if (wp.stick) {
    if (stuck.f !== f || time - stuck.t > 2.2) stuck.n = 0;
    stuck.f = f;
    stuck.t = time;
    if (++stuck.n >= wp.stick[0]) {
      stuck.n = 0;
      a += wp.stick[1] / wp.dmg;
      wave(q, 13, '#b8ffb0');
      for (let i = 0; i < 16; i++) emit(bits, q, rv(60), 0.4, 0.6, 0, '#e8ffd8', '#6fe07a', 40);
      tone('square', 520, 1500, 0.12, 0.2);
      hiss('bandpass', 2600, 500, 0.2, 0.4);
    }
  }
  if (f.ptn) {
    spark(f, q);
    ptnClaim(a * wp.dmg);
  } else if (f.rival) {
    spark(f, q);
    pend[s.k] = (pend[s.k] || 0) + a;
    pendB[s.k] = limbAt(f, q);
  } else hurt(f, a * wp.dmg * (wp.rate < 0.2 ? 3.4 : 2), q);
  if (wp.rate < 0.14 && (f.rival || f.alive)) stop = s0;
}
/* 当たった面の向き */
function normalAt(q) {
  for (const b of balls) {
    const n = V(q.x - b.x, q.y - b.y, q.z - b.z);
    if (n.length() < b.r + 1.5) return n.normalize();
  }
  if (q.y < 0.3 + groundH(q.x, q.z, q.y))
    return GH.on
      ? V(groundH(q.x - 3, q.z) - groundH(q.x + 3, q.z), 6, groundH(q.x, q.z - 3) - groundH(q.x, q.z + 3)).normalize()
      : V(0, 1, 0);
  let n = V(0, 1, 0),
    m = 0.6;
  for (const b of solids) {
    if (
      q.x < b.x0 - 0.4 ||
      q.x > b.x1 + 0.4 ||
      q.z < b.z0 - 0.4 ||
      q.z > b.z1 + 0.4 ||
      q.y < (b.y0 || 0) - 0.4 ||
      q.y > b.h + 0.4
    )
      continue;
    if (b.e) {
      if (!inB(b, q.x, q.z, 0.4)) continue;
      for (const [x, z, c, j] of b.e) {
        const d = Math.abs(c - x * q.x - z * q.z);
        if (!j && d < m) {
          m = d;
          n.set(x, 0, z);
        }
      }
      if (Math.abs(b.h - q.y) < m) {
        m = Math.abs(b.h - q.y);
        n.set(0, 1, 0);
      }
      continue;
    }
    for (const [d, x, y, z] of [
      [q.x - b.x0, -1, 0, 0],
      [b.x1 - q.x, 1, 0, 0],
      [q.z - b.z0, 0, 0, -1],
      [b.z1 - q.z, 0, 0, 1],
      [q.y - (b.y0 || 0), 0, -1, 0],
      [b.h - q.y, 0, 1, 0]
    ])
      if (Math.abs(d) < m) {
        m = Math.abs(d);
        n.set(x, y, z);
      }
  }
  return n;
}
/* 跳ね返り。跳ねた先の近くに相手がいれば、少しだけ寄っていく */
function ricochet(s, q) {
  const n = normalAt(q);
  s.b++;
  s.d.reflect(n).normalize();
  s.o.position.copy(q).addScaledVector(n, 0.8);
  let ba = 0.66,
    t = null;
  for (const f of s.enemy ? [me] : foes)
    if (s.enemy ? !me.dead : f.alive) {
      tmp
        .copy(f.pos)
        .setY(f.pos.y + 9)
        .sub(s.o.position);
      const l = tmp.length(),
        a = tmp.normalize().angleTo(s.d);
      if (l < 260 && a < ba && cast(s.o.position, tmp, l) > l - 9) {
        ba = a;
        t = tmp.clone();
      }
    }
  if (t) s.d.lerp(t, 0.9).normalize();
  s.o.lookAt(tmp2.copy(s.o.position).add(s.d));
  s.o.scale.x = s.o.scale.y = 1 + s.b * 0.35;
  for (let i = 0; i < 5; i++) emit(bits, q, rv(30), 0.3, 0.5, 0, '#fff6b0', '#ffb43c', 30);
  wave(q, 5, '#ffe08a', false);
  from(q, 240, v => tone('sine', 1700 + s.b * 350, 2600 + s.b * 350, 0.12, 0.14 * v));
}
const spark = (f, p) => {
  SMP.play('hit', 0.45, 1.1, 0.25);
  hitT = 0.16;
  f.hit = 0.09;
  for (let i = 0; i < 6; i++) emit(bits, p, rv(45), 0.5, 0.5 + R() * 0.5, 0, '#ffe9a8', '#ff7a3c', 40);
  tone('square', 900, 500, 0.06, 0.1);
  stop = Math.max(stop, 0.02);
};
function hurt(f, d, p, mel) {
  if (f.bot) {
    spark(f, p);
    crewClaim(f, Math.min(60, d * 0.45));
    return;
  }
  if (f.ball) {
    spark(f, p);
    ballClaim(
      tmp
        .copy(camDir)
        .setY(camDir.y + (mel ? 0.4 : 0.1))
        .normalize(),
      mel ? 60 + d * 0.8 : d * 0.36
    );
    return;
  }
  if (f.ptn) {
    spark(f, p);
    ptnClaim(Math.min(60, d * 0.45));
    return;
  }
  if (f.decoy) {
    spark(f, p);
    f.hp = 0;
    return;
  }
  if (f.rival) {
    spark(f, p);
    stop = Math.max(stop, 0.09);
    claim('blade', 1);
    return;
  }
  f.hp -= d;
  f.hit = 0.09;
  hitT = 0.16;
  for (let i = 0; i < 7; i++) emit(bits, p, rv(45), 0.5, 0.5 + R() * 0.5, 0, '#ffe9a8', '#ff7a3c', 40);
  if (f.hp <= 0) boom(f, mel);
  else {
    stop = Math.max(stop, 0.03);
    tone('square', 900, 500, 0.06, 0.1);
  }
}
let hitT = 0,
  ouch = 0;
function boom(f, mel) {
  f.alive = false;
  f.wait = 3.5;
  f.o.visible = false;
  me.kills++;
  $('kn').textContent = me.kills;
  hitT = 0.35;
  explode(f.pos, mel);
}
function explode(at, mel) {
  from(at, 700, n => {
    SMP.play('boom', 0.5 + n * 0.9, 0.85);
    SMP.play('low', n, 0.8);
  });
  const c = at.clone();
  c.y += 9;
  const near = clamp(1.5 - c.distanceTo(me.pos) / 220, 0.35, 1.4);
  stop = Math.max(stop, mel ? 0.13 : 0.07);
  bump(1.5 * near);
  for (let i = 0; i < 26; i++) {
    const v = rv(48);
    v.y = Math.abs(v.y);
    emit(
      puffs,
      tmp.copy(c).add(rv(5)),
      v,
      0.7 + R() * 0.7,
      3 + R() * 3.5,
      1.2,
      i % 4 ? '#ffd35c' : '#fff6dc',
      i % 2 ? '#e2492f' : '#5b4258',
      0,
      3.2
    );
  }
  for (let i = 0; i < 12; i++) {
    const v = rv(12);
    v.y = 10 + R() * 12;
    emit(puffs, tmp.copy(c).add(rv(7)), v, 1.5 + R() * 1.2, 3, 1.6, '#e2703f', '#4b4055', 0, 0.8);
  }
  const cs = ['#a43b46', '#7c2f42', '#4a3a52', '#e9d6bd'];
  for (let i = 0; i < 34; i++) {
    const v = rv(85);
    v.y = Math.abs(v.y) + 18;
    emit(bits, tmp.copy(c).add(rv(4)), v, 1.6 + R() * 1.4, 0.8 + R() * 2.4, 0, cs[i % 4], cs[i % 4], 75, 0.3);
  }
  wave(c, 48, '#ffc070');
  flash.color.set('#ffb060');
  flash.position.copy(c);
  flash.intensity = calm ? 200 : 900;
  tone('sine', 150, 28, 0.7, 0.8 * near);
  hiss('lowpass', 1800, 70, 1.2, 0.9 * near);
  hiss('bandpass', 900, 200, 0.35, 0.5 * near);
}
function melee() {
  const k = me.wep,
    M = MEL[k],
    dash = me.boost || me.vel.length() > 60,
    rng = M.range * (dash ? 1.3 : 1);
  let best = null,
    bs = 1e9;
  if (M.range)
    for (const f of foes)
      if (f.alive) {
        tmp.copy(f.pos).sub(me.pos);
        const l = tmp.length();
        if (l > rng) continue;
        const a = tmp.normalize().angleTo(camDir);
        if (a < (M.cone || 0.75) && l * (1 + a) < bs) {
          tmp2.copy(me.pos).setY(me.pos.y + 9);
          if (cast(tmp2, tmp, l) > l - 9) {
            bs = l * (1 + a);
            best = f;
          }
        }
      }
  const d = best ? tmp.copy(best.pos).sub(me.pos).normalize().clone() : V(-Math.sin(me.yaw), 0, -Math.cos(me.yaw));
  me.mel = {
    k,
    f: best,
    d,
    t: 0,
    w: M.wind || 0,
    i: 0,
    swing: -1,
    done: false,
    max: M.dur || (best ? 0.8 : 0.16),
    hit: false,
    next: false,
    dash,
    pw: 0
  };
  if (dash) hiss('bandpass', 900, 3000, 0.3, 0.4);
  me.melCool = M.cool;
  if (M.wind) {
    tone('sawtooth', 60, k === 'pile' ? 520 : 200, M.wind, 0.25);
  } else {
    tone('sawtooth', 90, 240, 0.25, 0.14);
    hiss('bandpass', 400, 1800, 0.3, 0.3);
  }
  bump(0.3);
}
function swingSnd(k) {
  SMP.play(...(MSMP[k] || ['slash', 0.8, 1, 0.5]));
  if (k === 'saw') {
    hiss('bandpass', 1300, 2100, 0.17, 0.5);
    tone('sawtooth', 130, 190, 0.16, 0.28);
  } else if (k === 'drill') {
    hiss('bandpass', 1800, 900, 0.2, 0.45);
    tone('sawtooth', 210, 260, 0.18, 0.22);
  } else if (k === 'pile') {
    hiss('lowpass', 3000, 200, 0.35, 0.9);
    tone('square', 160, 40, 0.3, 0.5);
  } else if (k === 'tackle' || k === 'bash' || k === 'knuckle' || k === 'kata') {
    hiss('lowpass', 900, 150, 0.25, 0.6);
    tone('sine', 140, 50, 0.2, 0.4);
  } else {
    hiss('bandpass', k === 'dagger' ? 3600 : 2600, 500, 0.24, 0.6);
    tone('sawtooth', k === 'dagger' ? 1100 : 700, 120, 0.2, 0.18);
  }
}
/* 近接の1コマ。溜め → 踏み込み → 振る → (当たって追加入力があれば次の1発) */
function meleeStep(dt, p, v) {
  const ml = me.mel,
    M = MEL[ml.k];
  if (ml.w > 0) {
    ml.w -= dt;
    v.multiplyScalar(Math.exp(-9 * dt));
    me.crouch = Math.max(me.crouch, 0.35);
    if (!M.range) ml.d.set(-Math.sin(me.yaw), 0, -Math.cos(me.yaw));
    if (ml.w <= 0) {
      hiss('bandpass', 400, 1800, 0.3, 0.5);
      bump(0.5);
    }
    return;
  }
  ml.t += dt;
  /* お互い斬り込み中に近づいたら弾き合い */
  if (ri.alive && !ml.done && !ml.i && ri.mel && !ri.mel.i && ri.mel.swing < 0.2 && ri.pos.distanceTo(p) < 24) {
    ml.done = ml.hit = true;
    ml.i = M.hits.length - 1;
    if (ml.swing < 0) ml.swing = 0;
    claim(ml.k, ml.pw || 1, 0, 0);
  }
  if (ml.swing < 0) {
    if (!M.range) for (const f of foes) if (f.alive && f.pos.distanceTo(p) < 15) ml.f = f;
    if (ml.f && (M.range || ml.f.pos.distanceTo(p) < 15)) {
      if (ml.f.alive) ml.d.copy(ml.f.pos).sub(p);
      const l = ml.d.length();
      ml.d.normalize();
      if (l < 13 || ml.t > ml.max) ml.swing = 0;
    } else if (ml.t > ml.max) ml.swing = 0;
    v.copy(ml.d).multiplyScalar(M.speed * (ml.dash ? 1.2 : 1));
    fovK = 1.2;
    if (ml.swing === 0) {
      swingSnd(ml.k);
      v.multiplyScalar(ml.f ? 0.16 : 0.5);
    }
    return;
  }
  ml.swing += dt;
  v.multiplyScalar(Math.exp(-7 * dt));
  if (!ml.done && ml.swing > 0.09) {
    ml.done = true;
    const a = -Math.sin(me.face),
      b = -Math.cos(me.face);
    for (const f of foes)
      if (f.alive) {
        tmp.copy(f.pos).sub(p);
        if (tmp.length() < M.reach && tmp.x * a + tmp.z * b > -2) {
          ml.hit = true;
          ml.f = f;
          const last = ml.i === M.hits.length - 1;
          if (last && ml.k !== 'tackle') v.addScaledVector(ml.d, -50);
          const q = tmp2
            .copy(f.pos)
            .setY(f.pos.y + 9)
            .clone();
          if (f.rival) {
            spark(f, q);
            wazaHit(q, ml.k, last);
            me.gauge = Math.min(100, me.gauge + 30);
            me.over = false;
            claim(ml.k, ml.pw || (ml.dash && !ml.i ? 1.5 : 1), 0, ml.i);
            if (ml.full) stop = 0.2;
          } else {
            me.gauge = Math.min(100, me.gauge + 30);
            me.over = false;
            wazaHit(q, ml.k, last);
            hurt(f, M.hits[ml.i].d * (ml.pw || (ml.dash && !ml.i ? 1.5 : 1)) * 3.4, q, true);
          }
        }
      }
  }
  /* 連撃: 空振りでも、振るたびに向いている方へ踏み込む。最後の1発で必ず一段落 */
  /* 続きが追うのは近くの相手だけ。抜け出した相手には届かない */
  if (ml.next && ml.i < M.hits.length - 1 && ml.swing > M.gap) {
    ml.i++;
    ml.swing = 0;
    ml.done = ml.hit = ml.next = false;
    ml.was = true;
    const near = ml.f && ml.f.alive && ml.f.pos.distanceTo(p) < 30;
    if (!near) {
      ml.f = null;
      for (const f of foes)
        if (f.alive && f.pos.distanceTo(p) < 30 && tmp.copy(f.pos).sub(p).normalize().angleTo(camDir) < 0.7) ml.f = f;
    }
    if (!ml.f) {
      ml.d
        .copy(camDir)
        .setY(me.ground ? 0 : camDir.y)
        .normalize();
      v.copy(ml.d).multiplyScalar(95);
      fovK = 0.9;
    } else {
      ml.d.copy(ml.f.pos).sub(p);
      const l = ml.d.length();
      ml.d.normalize();
      if (l > 11) v.copy(ml.d).multiplyScalar(Math.min(190, (l - 10) * 9));
    }
    swingSnd(ml.k);
    return;
  }
  if (ml.swing > 0.3) v.y -= TUNE.gravity * dt;
  if (ml.swing > (ml.hit ? M.rec : M.miss)) me.mel = null;
}
/* アーク放電銃の稲妻: 折れ曲がった線を数本。すぐ消える */
const zaps = Array.from({ length: 10 }, () => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(16 * 3), 3));
  const o = new T.Line(g, new T.LineBasicMaterial({ transparent: true, blending: T.AdditiveBlending, fog: false }));
  o.frustumCulled = false;
  o.visible = false;
  scene.add(o);
  return { o, t: 0 };
});
let zapN = 0;
function zapFx(a, b, enemy) {
  const l = a.distanceTo(b);
  for (let k = 0; k < 2; k++) {
    const z = zaps[(zapN = (zapN + 1) % zaps.length)],
      p = z.o.geometry.attributes.position;
    for (let i = 0; i < 16; i++) {
      const t = i / 15,
        w = Math.sin(t * PI) * Math.min(3.4, l * 0.09);
      p.setXYZ(
        i,
        lerp(a.x, b.x, t) + (R() - 0.5) * 2 * w,
        lerp(a.y, b.y, t) + (R() - 0.5) * 2 * w,
        lerp(a.z, b.z, t) + (R() - 0.5) * 2 * w
      );
    }
    p.needsUpdate = true;
    z.o.material.color.set(k ? '#ffffff' : enemy ? '#ff8ad0' : '#b48aff');
    z.o.visible = true;
    z.t = 0.09;
  }
  emit(bits, b, rv(24), 0.2, 0.5, 0, '#ffffff', enemy ? '#ff8ad0' : '#b48aff', 20);
}
function zapTick(dt) {
  for (const z of zaps)
    if (z.t > 0) {
      z.t -= dt;
      z.o.material.opacity = clamp(z.t / 0.09, 0, 1);
      z.o.visible = z.t > 0;
    }
}
