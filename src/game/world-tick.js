/* 弾、的、相手、粒 */
function world(dt) {
  for (const o of EDGE) {
    const d = LIM - (o.userData.v ? me.pos.x : me.pos.z) * o.userData.q;
    o.material.opacity = clamp(1 - d / 45, 0, 1) * 0.32;
    o.visible = d < 45;
  }
  CLOAK.uniforms.o.value = CLOAK.opacity;
  CLOAK.uniforms.t.value = time;
  const p = me.pos;
  nadeWorld(dt);
  zapTick(dt);
  flashTick(dt);
  for (const s of shots)
    if (s.on) {
      const wp = WEAPONS[s.k],
        o = s.o.position;
      s.life -= dt;
      if (s.k === 'swarm') {
        /* 打ち上げ → 相手の真上へ → 降下。降下中は曲がりにくいので、走れば避けられる */
        s.age += dt;
        s.v = s.ph === 2 ? Math.min(250, s.v + 160 * dt) : Math.min(215, s.v + (s.age < 0.25 ? 60 : 330) * dt);
        if (s.ph === 2) s.t2 = (s.t2 || 0) + dt;
        /* 降り始めたら着弾点は変えない。動きの先読みもしないので、まっすぐ走り抜けても避けられる */ const hm = s.home;
        if (hm && !(s.t2 > 0.1) && (hm === me ? !me.dead && me.cloak < 0.5 : hm.alive && !(hm.cloak > 0.35))) {
          s.tgt.copy(hm.pos).setY(hm.pos.y + 6);
        }
        const hx = s.tgt.x + s.off.x - o.x,
          hz = s.tgt.z + s.off.z - o.z,
          hd = Math.hypot(hx, hz);
        if (!s.ph && o.y > s.top) s.ph = 1;
        if (s.ph === 1 && hd < 58) s.ph = 2;
        if (s.ph) {
          const c = s.ph === 1 ? tmp.set(hx, (s.top + 8 - o.y) * 1.5, hz) : tmp.set(hx, s.tgt.y - o.y, hz),
            l = c.length();
          c.normalize();
          const a = s.d.angleTo(c),
            rt = s.ph === 1 ? 4.2 : 4.6;
          if (a > 0.001 && (s.ph === 1 || l > 16)) s.d.lerp(c, Math.min(1, (rt * dt) / a)).normalize();
        }
        s.o.lookAt(tmp2.copy(o).add(s.d));
        if (R() < dt * (s.ph === 1 ? 26 : 48))
          emit(puffs, o, rv(2.5), 0.5 + R() * 0.5, 0.9, 1.3, s.ph === 2 ? '#ffd08a' : '#fff1d0', '#9a9698', 0, 2);
      } else if (wp.rocket) {
        s.v = Math.min(s.home ? 300 : 420, s.v + 260 * dt);
        const hm = s.home;
        if (hm && (hm === me ? !me.dead : hm.alive)) {
          tmp
            .copy(hm.pos)
            .setY(hm.pos.y + 9)
            .sub(o);
          const l = tmp.length();
          tmp.normalize();
          if (cast(o, tmp, l) > l - 10) {
            const a = s.d.angleTo(tmp);
            if (a > 0.001) s.d.lerp(tmp, Math.min(1, (2.4 * dt) / a)).normalize();
            s.o.lookAt(tmp2.copy(o).add(s.d));
          }
        }
        if (R() < dt * 70) emit(puffs, o, rv(5), 0.5 + R() * 0.4, 1.6, 1.4, '#ffd070', '#8d8492', 0, 2);
      }
      /* 針: 相手の方へ少しだけ曲がる */
      if (wp.seek && s.home && (s.home === me ? !me.dead && me.cloak < 0.5 : s.home.alive)) {
        tmp
          .copy(s.home.pos)
          .setY(s.home.pos.y + 9)
          .sub(o)
          .normalize();
        const a = s.d.angleTo(tmp);
        if (a > 0.001 && a < (wp.cone || 0.7)) s.d.lerp(tmp, Math.min(1, (wp.seek * dt) / a)).normalize();
        s.o.lookAt(tmp2.copy(o).add(s.d));
      }
      if (wp.flame) {
        if (R() < dt * 34)
          emit(
            puffs,
            o,
            tmp2.copy(s.d).multiplyScalar(46).add(rv(9)),
            0.26 + R() * 0.2,
            0.8 + s.dist * 0.03,
            1.6,
            R() < 0.35 ? '#fff2b0' : '#ffb43c',
            '#e2391f',
            -10,
            1.5
          );
      }
      const d = s.v * dt,
        w = cast(o, s.d, d),
        h = s.enemy ? castMe(o, s.d, w) : castFoe(o, s.d, w);
      if (s.enemy && COM.on && me.drn) {
        const q = me.drn,
          t = clamp(tmp.copy(q.p).sub(o).dot(s.d), 0, h.t);
        if (tmp2.copy(o).addScaledVector(s.d, t).distanceTo(q.p) < 3.4) {
          s.on = false;
          s.o.visible = false;
          q.hp = (q.hp === undefined ? 15 : q.hp) - (wp.rocket ? 99 : (wp.dmg * s.mul) / (wp.pellets || 1));
          if (q.hp <= 0) {
            popN('missile', q.p.clone(), 0, false);
            endDrone(WEAPONS.drone.cd);
            flashMsg = 'ドローンを落とされた';
            flashT = performance.now();
          }
          continue;
        }
      }
      if (!s.enemy && passDrone(o, s.d, h.t)) {
        s.on = false;
        s.o.visible = false;
        droneHit(wp.rocket ? 99 : (wp.dmg * s.mul) / (wp.pellets || 1));
        continue;
      }
      if (h.f || w < d || s.life < 0) {
        s.on = false;
        s.o.visible = false;
        const q = o.clone().addScaledVector(s.d, h.t);
        s.dist += h.t;
        if (wp.bounce && !h.f && w < d && s.b < wp.bounce && s.life > 0) {
          s.on = true;
          s.o.visible = true;
          ricochet(s, q);
          continue;
        }
        if (wp.rocket) {
          if (!s.enemy) {
            q.addScaledVector(s.d, -1.5);
            {
              const b = wp.blast || 'rocket';
              send({ t: 'x', k: b, p: q.toArray(), i: 0, a: 0 });
              popN(b, q, 0, true);
            }
          } else if (COM.on) {
            q.addScaledVector(s.d, -1.5);
            const b = wp.blast || 'rocket';
            popN(b, q, 0, false);
            comArea(b, q, s.mul);
          }
          continue;
        }
        if (h.f) {
          if (!s.enemy) gunHit(s, h.f, q);
          else if (COM.on) comHit(s, h.f);
        } else if (w < d)
          for (let i = 0; i < (wp.pellets ? 2 : 6); i++)
            emit(
              i % 2 ? puffs : bits,
              q,
              rv(26),
              0.4 + R() * 0.3,
              0.7 + R() * 0.5,
              0.8,
              '#d9fff6',
              '#8c7d86',
              i % 2 ? 0 : 40,
              2
            );
        if ((h.f || w < d) && !((wp.pellets || wp.rate < 0.07) && R() < 0.7)) wave(q, h.f ? 9 : 6, '#7ffff0', false);
      } else {
        o.addScaledVector(s.d, d);
        s.dist += d;
      }
    }
  flushHits();
  if (COM.on) comFlush();
  for (const b of beams)
    if (b.t > 0) {
      b.t -= dt;
      const q = clamp(b.t / 0.55, 0, 1);
      b.a.opacity = q * 0.7;
      b.b.opacity = q;
      b.o.scale.x = b.o.scale.y = 0.3 + q * 0.9;
      b.o.visible = b.t > 0;
    }
  for (const f of foes) {
    if (f.rival) {
      rival(dt);
      continue;
    }
    if (f.decoy) continue;
    if (!f.alive) {
      f.wait -= dt;
      if (f.wait < 0) place(f);
      continue;
    }
    if (f.stun > 0) {
      f.stun -= dt;
      f.hit = 0.05;
      f.t -= dt;
    }
    f.t += dt;
    f.pop = Math.min(1, f.pop + dt * 2.5);
    f.hit -= dt;
    const s = f.pop,
      e = s < 1 ? s * (1 + 0.5 * Math.sin(s * PI)) : 1;
    f.o.scale.setScalar(Math.max(0.01, e));
    if (MP.zero) {
      zeroDrift(f, dt);
      f.pos.copy(f.base);
    }
    f.pos.x = f.base.x + Math.sin(f.t * f.sp) * f.amp;
    f.o.position.copy(f.pos);
    f.o.position.y += Math.abs(Math.sin(f.t * 4)) * (f.amp ? 0.5 : 0.12);
    f.o.rotation.y = Math.atan2(f.pos.x - p.x, f.pos.z - p.z);
    f.o.rotation.z = f.amp ? Math.sin(f.t * 4) * 0.04 : 0;
    f.b.material = f.hit > 0 ? hitM : MAT;
  }
  stepP(puffs, dt);
  stepP(bits, dt);
  stepShells(dt);
  trails(dt);
  speedFx(dt);
  for (const w of waves) {
    w.t += dt * 2.6;
    const on = w.t < 1;
    w.o.visible = w.g.visible = on;
    if (on) {
      const e = 1 - (1 - w.t) ** 3;
      w.o.scale.setScalar(w.r * e + 0.1);
      w.o.material.opacity =
        (1 - w.t) * (w.dir ? 0.75 * clamp((w.o.position.distanceTo(cam.position) - 16) / 22, 0, 1) : 1);
      if (w.dir) w.o.quaternion.copy(w.dir);
      else if (w.flat) w.o.rotation.set(-PI / 2, 0, 0);
      else w.o.quaternion.copy(cam.quaternion);
      w.g.scale.setScalar(w.r * (w.dir ? w.gl : 2) * (1 - w.t) + 0.01);
      w.g.material.opacity = (1 - w.t) * (w.dir ? clamp((w.o.position.distanceTo(cam.position) - 16) / 22, 0, 1) : 1);
    }
  }
  flash.intensity *= Math.exp(-14 * dt);
  hitT -= dt;
  ouch = Math.max(0, ouch - dt * 2.2);
}
