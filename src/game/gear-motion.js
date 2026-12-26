/* 機体ごとの動く部品: 高速の羽根、重装の給弾ベルト、ガードの盾と回転灯 */
const qa = new T.Quaternion(),
  qb = new T.Quaternion(),
  va = V(),
  vb = V(),
  YQ = new T.Quaternion().setFromEuler(new T.Euler(0, PI / 2, 0));
function extra(B, me, dt) {
  const k = me.mech;
  if (k === 'heavy') {
    const on = true;
    B.beltU = (B.beltU || 0) + dt * (B.sp || 0) * (B.mzT > -0.2 ? 7 : 0);
    if (on) {
      B.torso.updateWorldMatrix(true, false);
      B.guns.mini.o[0].updateWorldMatrix(true, false);
      va.set(1.1, 0.9, 0.9);
      B.torso.worldToLocal(B.guns.mini.o[0].localToWorld(va));
    }
    const n = B.belt.length,
      P = (u, o) => {
        const q = 1 - u,
          a = q * q * q,
          b = 3 * q * q * u,
          c = 3 * q * u * u,
          d = u * u * u;
        return o.set(
          2.0 * a + 6.6 * b + (va.x + 3.6) * c + va.x * d,
          5.2 * a + 6.2 * b + (va.y + 0.4) * c + va.y * d,
          3.5 * a + 3.6 * b + (va.z + 2.4) * c + va.z * d
        );
      };
    B.belt.forEach((o, i) => {
      o.visible = on;
      if (!on) return;
      const u = (i + (B.beltU % 1)) / n;
      P(u, o.position);
      P(Math.min(1.02, u + 0.03), vb).sub(o.position);
      o.quaternion.setFromUnitVectors(ZA, vb.normalize());
    });
  } else if (k === 'guard') {
    const g = me.guard ? 1 : me.mel && me.mel.k === 'bash' ? 0.9 : me.wv > 0.28 ? 0.75 : 0;
    B.gd = damp(B.gd, g, 16, dt);
    const c = Math.sin(time * 7);
    B.blue.forEach((o, i) =>
      (o.userData.m0 || o.material).color.set('#3f86ff').multiplyScalar(i ^ (c > 0) ? 1.25 : 0.22)
    );
    const s = B.shield;
    s.visible = !me.tos;
    B.aL.f.updateWorldMatrix(true, false);
    va.set(-1.75, -2.2, 0.1);
    B.root.worldToLocal(B.aL.f.localToWorld(va));
    B.aL.f.getWorldQuaternion(qa);
    qb.copy(B.root.quaternion).invert().multiply(qa).multiply(YQ);
    const q = B.gd,
      push =
        me.mel && me.mel.k === 'bash' && me.mel.swing >= 0 ? Math.sin(clamp(me.mel.swing / 0.3, 0, 1) * PI) * 5 : 0;
    vb.set(-0.9, B.rig ? 10.6 : 10.2, (B.rig ? -7.6 : -6.4) - push);
    s.position.copy(va).lerp(vb, q);
    if (B.rig) {
      qb.setFromEuler(new T.Euler(0, 1.25, 0));
      va.y = Math.max(va.y, 6.2);
      va.x -= 0.5;
      s.position.copy(va).lerp(vb, q);
    }
    s.quaternion.copy(qb).slerp(qa.identity(), q);
    const f = 0.7 + 0.3 * Math.sin(time * 9);
    for (const o of B.ext) {
      o.position.set(0, o.userData.e * lerp(3.6, 5.3, q), 0.12);
      o.userData.l.material.opacity = q * f;
    }
  }
}
const ZA = V(0, 0, 1);
/* 投げた盾。位置は世界座標 */
function drawTos(B, q, dt) {
  const d = B.disk,
    on = !!q.tos && !q.dead;
  d.visible = on;
  if (!on) return;
  d.position.copy(q.tos.p);
  d.rotation.set(-PI / 2, 0, time * 19, 'YXZ');
  for (const o of d.children) if (o.userData.e) o.position.y = o.userData.e * 5.3;
  if (R() < dt * 40) emit(bits, q.tos.p, rv(16), 0.3, 0.6, 0, '#eaffff', B === my ? '#3ff0dc' : '#ff9a4a', 0);
}
/* ガード機の C: ちょい押しで盾投げ、長押しで衝撃波 */
function shockFx(p, d, q, mine) {
  const n = mine ? 1 : clamp(1 - p.distanceTo(me.pos) / 400, 0.15, 1),
    c = mine ? '#3ff0dc' : '#ff8a3c',
    L = 46 + q * 48,
    a0 = Math.atan2(d.x, d.z);
  for (let i = 1; i < 4; i++)
    wave(
      tmp2
        .copy(p)
        .addScaledVector(d, (L * i) / 3.4)
        .setY(p.y + 6),
      12 + i * 6,
      c,
      false
    );
  for (let i = 0; i < 46; i++) {
    const a = a0 + (R() - 0.5) * 1.3,
      l = R();
    emit(
      i % 3 ? puffs : bits,
      tmp.set(p.x + Math.sin(a) * L * l * 0.4, p.y + 1 + R() * 12, p.z + Math.cos(a) * L * l * 0.4),
      V(Math.sin(a) * L * 2.6, R() * 10, Math.cos(a) * L * 2.6),
      0.4 + R() * 0.25,
      i % 3 ? 1.6 : 0.8,
      1.6,
      i % 3 ? '#fff6e2' : '#eaffff',
      i % 3 ? '#b9a6a6' : c,
      0,
      2.6
    );
  }
  flash.color.set(mine ? '#6ff' : '#fa6');
  flash.position.copy(p).addScaledVector(d, 8);
  flash.intensity = calm ? 60 : 220;
  tone('sine', 130, 26, 0.8, 0.8 * n);
  hiss('lowpass', 2200, 90, 0.7, 0.9 * n);
  tone('square', 420, 60, 0.25, 0.25 * n);
}
function guardSkill(dt, lk) {
  if (me.cd > 0) me.cd -= dt;
  if (!MECHS[me.mech].guard || me.cs) {
    me.tos = null;
    me.wv = 0;
    return;
  }
  const c = !!key.KeyC && !lk && !me.mel;
  if (c && me.cd <= 0 && !me.tos && shieldUp()) {
    const o = me.wv;
    me.wv = Math.min(1.2, o + dt);
    if (o <= 0.28 && me.wv > 0.28) me.hum = 0;
    if (me.wv > 0.28) {
      me.hum -= dt;
      const q = me.wv / 1.2;
      if (me.hum < 0) {
        me.hum = 0.1;
        tone('sawtooth', 60 + q * 150, 70 + q * 170, 0.12, 0.08 + q * 0.1);
      }
      if (R() < dt * 60) {
        const a = R() * PI * 2;
        emit(
          bits,
          tmp.set(me.pos.x + Math.sin(a) * 11, me.pos.y + 2 + R() * 16, me.pos.z + Math.cos(a) * 11),
          V(-Math.sin(a) * 30, 0, -Math.cos(a) * 30),
          0.3,
          0.6,
          0,
          '#eaffff',
          '#3ff0dc',
          0
        );
      }
      if (o < 1.2 && me.wv >= 1.2) {
        tone('square', 900, 900, 0.12, 0.25);
        bump(0.4);
      }
    }
  } else if (me.wv > 0) {
    const h = me.wv;
    me.wv = 0;
    if (!lk && !me.mel && shieldUp()) {
      const f = V(-Math.sin(me.yaw), 0, -Math.cos(me.yaw));
      if (h <= 0.28) {
        const p = me.pos.clone().addScaledVector(f, 5);
        p.y += 11;
        const w = cast(cam.position, camDir, 500),
          t = castFoe(cam.position, camDir, w),
          aim = cam.position.clone().addScaledVector(camDir, Math.max(40, t.f ? t.t : w));
        me.tos = { ph: 'out', p, d: aim.sub(p).normalize(), go: 0, hit: false };
        me.thr = 0.3;
        me.guard = false;
        hiss('bandpass', 600, 1900, 0.35, 0.7);
        tone('triangle', 500, 1100, 0.2, 0.25);
        bump(0.4);
      } else {
        const q = clamp((h - 0.28) / 0.92, 0, 1),
          pw = lerp(0.35, 1, q),
          d = camDir.clone();
        d.y = clamp(d.y, -0.5, 0.5);
        d.normalize();
        me.cd = 7;
        shockFx(me.pos, d, q, true);
        bump(1.4);
        me.vel.addScaledVector(d, -30);
        send({ t: 'w', p: me.pos.toArray(), d: d.toArray(), a: q });
        for (const t of [...foes])
          if (t.alive) {
            const o = me.pos.clone();
            o.y += 9;
            tmp
              .copy(t.pos)
              .setY(t.pos.y + 9)
              .sub(o);
            const l = tmp.length();
            tmp.normalize();
            if (l < 46 + q * 48 && tmp.angleTo(d) < 0.7 && cast(o, tmp, l) > l - 9) {
              const at = t.pos.clone();
              at.y += 9;
              if (t.rival) {
                spark(t, at);
                claim('shock', pw, d);
              } else hurt(t, pw * 160, at, true);
            }
          }
      }
    }
  }
  const h = me.tos;
  if (!h) return;
  if (h.ph === 'out') {
    const d = 240 * dt,
      w = cast(h.p, h.d, d + 3);
    h.p.addScaledVector(h.d, Math.min(d, w));
    h.go += d;
    if (w < d + 3) {
      h.ph = 'back';
      bump(0.3);
      tone('square', 900, 300, 0.12, 0.3);
      for (let i = 0; i < 8; i++) emit(bits, h.p, rv(40), 0.4, 0.6, 0, '#fff', '#ffb43c', 40);
    } else if (h.go > 140) h.ph = 'back';
  } else {
    tmp
      .copy(me.pos)
      .setY(me.pos.y + 11)
      .sub(h.p);
    const l = tmp.length();
    if (l < 9) {
      me.tos = null;
      me.cd = 4;
      tone('square', 300, 500, 0.1, 0.2);
      return;
    }
    h.p.addScaledVector(tmp.normalize(), Math.min(l, 300 * dt));
  }
  if (!h.hit)
    for (const f of foes)
      if (f.alive) {
        const b = fbox(f);
        if (
          h.p.x > b.x0 - 3.5 &&
          h.p.x < b.x1 + 3.5 &&
          h.p.z > b.z0 - 3.5 &&
          h.p.z < b.z1 + 3.5 &&
          h.p.y > b.y0 - 3 &&
          h.p.y < b.h + 3
        ) {
          h.hit = true;
          h.ph = 'back';
          stop = Math.max(stop, 0.06);
          bump(0.8);
          tone('square', 1400, 200, 0.2, 0.4);
          if (f.rival) {
            spark(f, h.p);
            claim('toss', 1, h.d);
          } else hurt(f, 110, h.p.clone(), true);
          break;
        }
      }
}
/* パイルバンカー: 溜めると杭が引っ込み、撃つと飛び出す。外すと装甲が開いて蒸気を噴く */
function drawPile(B, me, dt) {
  const S = B.spike,
    ml = me.mel && me.mel.k === 'pile' ? me.mel : null;
  if (ml) {
    if (ml.swing > 0.12 && !B.pm) {
      B.pm = ml;
      if (!me.dead) {
        me.vent = B.v0 = 0.75;
        B.vs = 1;
      }
    }
  } else B.pm = null;
  const q = me.wep === 'pile' ? (B === my ? (me.pc || 0) / WEAPONS.pile.time : me.charging ? 1 : 0) : 0;
  S.sp.position.y = damp(
    S.sp.position.y,
    ml && ml.swing >= 0 ? -4.2 : 2.4 * q + (me.vent > 0 ? -2.2 : 0) + (q > 0.98 ? Math.sin(time * 70) * 0.08 : 0),
    ml ? 40 : 9,
    dt
  );
  const v = (me.vent = Math.max(0, (me.vent || 0) - dt)),
    o = clamp(v * 1.2, 0, 1);
  S.fl.forEach((f, i) => {
    const s = i ? 1 : -1;
    f.rotation.y = damp(f.rotation.y, s * o * -1.05, 12, dt);
    f.position.x = damp(f.position.x, s * (1.42 + o * 0.7), 12, dt);
  });
  if (v > 0 && B.root.visible) {
    const G = B.guns.pile.o[0],
      w = v / 0.75;
    G.updateWorldMatrix(true, false);
    if (B.vs) {
      B.vs = 0;
      ejectShell(B, me, G);
      const f = n => {
        hiss('highpass', 5200, 1500, 0.95, 0.95 * n);
        hiss('bandpass', 2600, 900, 0.8, 0.7 * n);
        tone('sine', 110, 40, 0.16, 0.4 * n);
      };
      if (B === my) {
        f(1);
        bump(0.9);
      } else from(me.pos, 320, f);
    }
    const N = Math.max(1, Math.round(dt * 60 * (3 + 13 * w * w)));
    for (let i = 0; i < N; i++) {
      const s = i % 2 ? -1 : 1,
        p = G.localToWorld(tmp.set(s * 2.0, 1.9 - R() * 2.6, 0.3)).clone(),
        d = G.localToWorld(tmp2.set(s * 12, 2.6 + R() * 2.4, -1.5 - R() * 2.5))
          .sub(p)
          .normalize();
      emit(
        puffs,
        p,
        d.multiplyScalar(95 + w * 120 + R() * 40).add(rv(13)),
        0.22 + R() * 0.3,
        0.8 + R() * 0.8,
        5.2,
        '#ffffff',
        '#c3c9ca',
        -6,
        3.6
      );
      if (w > 0.7 && R() < 0.25) emit(bits, p, rv(60), 0.3, 0.4, 0, '#ffe9a8', '#ff7a3c', 50);
    }
    if (B === my) bump(0.05 * w);
  }
}
/* 薬莢: 横へ勢いよく飛び出し、床で跳ねて転がる */
const shells = [];
function ejectShell(B, q, G) {
  const o = B.SH.clone();
  o.visible = true;
  scene.add(o);
  const p = G.localToWorld(V(2.2, 2.2, 0)),
    s = Math.sin(q.face),
    c = Math.cos(q.face),
    k = 0.8 + R() * 0.4;
  o.position.copy(p);
  o.rotation.set(R() * 6, R() * 6, R() * 6);
  if (shells.length > 9) scene.remove(shells.shift().o);
  shells.push({
    o,
    t: 0,
    n: 0,
    v: V(c * 46 * k + s * 16, 46 + R() * 14, -s * 46 * k + c * 16).addScaledVector(q.vel, 0.4),
    w: rv(20)
  });
  for (let i = 0; i < 16; i++)
    emit(
      i % 3 ? bits : puffs,
      p,
      V(c * 60, 30, -s * 60)
        .multiplyScalar(0.4 + R())
        .add(rv(24)),
      0.3 + R() * 0.4,
      i % 3 ? 0.5 : 1.2,
      i % 3 ? 0 : 1.4,
      '#ffe9a8',
      i % 3 ? '#ff7a3c' : '#a9b0b2',
      i % 3 ? 60 : 0
    );
  const f = n => {
    tone('square', 320, 90, 0.09, 0.45 * n);
    hiss('highpass', 2400, 700, 0.12, 0.5 * n);
  };
  if (B === my) f(1);
  else from(q.pos, 280, f);
}
function stepShells(dt) {
  for (let i = shells.length - 1; i >= 0; i--) {
    const h = shells[i],
      p = h.o.position;
    h.t += dt;
    h.v.y -= 88 * MP.g * dt;
    const y = p.y;
    p.addScaledVector(h.v, dt);
    h.o.rotation.x += h.w.x * dt;
    h.o.rotation.y += h.w.y * dt;
    h.o.rotation.z += h.w.z * dt;
    const f = floorAt(p.x, p.z, y, 0.4) + 0.8;
    if (p.y < f) {
      p.y = f;
      if (h.v.y < -9) {
        const n = Math.min(1, -h.v.y / 60);
        from(p, 200, q => {
          tone('triangle', 2100 + R() * 500, 1500, 0.18, 0.3 * n * q);
          tone('sine', 3300, 2900, 0.1, 0.12 * n * q);
        });
        h.v.y *= -0.45;
        h.v.x *= 0.7;
        h.v.z *= 0.7;
        h.w.multiplyScalar(0.7);
      } else {
        h.v.y = 0;
        h.v.multiplyScalar(Math.exp(-4 * dt));
        h.w.multiplyScalar(Math.exp(-6 * dt));
        h.o.rotation.x = damp(h.o.rotation.x, Math.round(h.o.rotation.x / PI - 0.5) * PI + PI / 2, 8, dt);
      }
    }
    if (h.t > 6) {
      scene.remove(h.o);
      shells.splice(i, 1);
    }
  }
}
function drawHam(B, q, dt) {
  const qd = B.rig && B.rig.quad && !B.cu,
    on =
      ((q.wep === 'hammer' || (qd && (B === my ? kit.mel : (ri.load || [])[2]) === 'hammer')) &&
        !q.dead &&
        B.root.visible) ||
      !!q.ham;
  B.ham.visible = on;
  if (!on) return;
  const h = handPos(B),
    b = q.ham
      ? q.ham.p
      : qd
        ? tmp2.set(h.x - Math.cos(q.face) * 4.6, h.y - 3.6 + Math.sin(time * 3) * 0.15, h.z + Math.sin(q.face) * 4.6)
        : tmp2.copy(h).setY(h.y - 5.5 + Math.sin(time * 3) * 0.2);
  if (q.ham) B.iro.rotation.set(time * 7, time * 5, 0);
  B.iro.position.copy(b);
  const n = B.links.length;
  B.links.forEach((l, i) => {
    const u = (i + 0.5) / n;
    l.position.lerpVectors(h, b, u);
    l.position.y -= Math.sin(u * PI) * (q.ham && q.ham.ph === 'back' ? 5 : q.ham ? 1.5 : 0);
    l.lookAt(b);
    l.rotation.z = i % 2 ? PI / 2 : 0;
  });
}
