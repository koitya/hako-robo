/* ===== 無重力の飛び方 =====
   地面がなく、噴かした分だけ速さが足され、手を離しても流れ続ける。
   向きを変えても進む方向は変わらないので、流れながら後ろを撃てる */
const ZERO = {
  push: 105, // WASD と上下の噴射の強さ(毎秒の加速)
  cruise: 78, // 普通の噴射で出せる速さ
  kick: 72, // Shift を押した瞬間に足される速さ
  burn: 210, // Shift 長押しの噴射の強さ
  top: 150, // 一番速い速さ
  back: 2.1, // 進んでいる向きと逆へ噴かした時の倍率。止まりやすさ
  drift: 2.4, // 手を離した時に自動で止まる強さ。0 なら止まらない
  bounce: 0.35 // ぶつかった時の跳ね返り
};
const zN = V(),
  zD = V(),
  zO = V();
/* 光線と球。中から撃った時は当たらない */
function rayBall(o, d, b, max) {
  const x = o.x - b.x,
    y = o.y - b.y,
    z = o.z - b.z,
    h = x * d.x + y * d.y + z * d.z,
    c = x * x + y * y + z * z - b.r * b.r;
  if (c < 0 || h > 0) return -1;
  const q = h * h - c;
  if (q < 0) return -1;
  const t = -h - Math.sqrt(q);
  return t < max ? t : -1;
}
/* 噴射。使ったエネルギー(毎秒)を返す */
function zeroFly(dt, fx, fz, on, shift, able) {
  const v = me.vel,
    sy = Math.sin(me.yaw),
    cy = Math.cos(me.yaw),
    sp = Math.sin(me.pitch),
    cp = Math.cos(me.pitch),
    up = able ? (key.Space ? 1 : 0) - (key.KeyV ? 1 : 0) : 0,
    k = dspd(),
    m = 0.6 + 0.4 * k;
  me.fall = me.dive = false;
  me.tb = Math.max(0, (me.tb || 0) - dt);
  if (!on) fx = fz = 0;
  zD.set(-sy * cp * fz + cy * fx, sp * fz + up, -cy * cp * fz - sy * fx);
  const push = zD.lengthSq() > 0.01;
  if (!push) zD.set(-sy * cp, sp, -cy * cp);
  zD.normalize();
  let use = 0;
  if (dashQ && able && !me.over && me.gauge > TUNE.useDash) {
    /* 踏み出し: 横や逆へ流れている分を半分消してから足すので、曲がりたい方へ曲がれる */
    me.gauge -= TUNE.useDash / tankOf();
    const a = v.dot(zD);
    zO.copy(v).addScaledVector(zD, -a);
    v.addScaledVector(zO, -0.5).addScaledVector(zD, ZERO.kick * m + Math.max(0, -a));
    me.tb = 0.32;
    fovK = 1.35;
    bump(0.45);
    hiss('bandpass', 300, 2200, 0.35, 0.6);
    tone('sine', 120, 50, 0.25, 0.4);
  }
  const burn = shift && able && !me.over;
  if (burn) {
    me.boost = true;
    me.tb = Math.max(me.tb, 0.1);
    use = TUNE.useBoost;
  }
  zeroPush(me, v, zD, push, burn, m, dt);
  if (push && !burn) me.jet = !!up;
  return use;
}
/* 噴射1コマ分。d=噴かす向き on=噴かしているか burn=アフターバーナー m=機体の強さ。
   q.th と q.pw に、炎の見た目に使う向きと強さを残す(COM も同じ物を使う) */
function zeroPush(q, v, d, on, burn, m, dt) {
  q.th = q.th || V();
  q.pw = 0;
  if (on || burn) {
    q.th.copy(d);
    q.pw = burn ? 1 : 0.42;
    const cap = (burn ? ZERO.top : ZERO.cruise * (q.guard ? 0.6 : 1)) * m,
      was = v.length();
    v.addScaledVector(d, (burn ? ZERO.burn : ZERO.push) * m * (v.dot(d) < 0 ? ZERO.back : 1) * dt);
    /* 横へ流れている分も、噴かしている間は少しずつ消える */
    zO.copy(v).addScaledVector(d, -v.dot(d));
    v.addScaledVector(zO, -(1 - Math.exp(-(burn ? 1.5 : 0.6) * dt)));
    const l = v.length(),
      c = Math.max(cap, was);
    if (l > c) v.multiplyScalar(c / l);
    /* 長押しをやめたら、普通の速さまでゆっくり戻る */
    if (l > cap && ZERO.drift) v.setLength(damp(Math.min(l, c), cap, ZERO.drift * 0.6, dt));
  } else if (ZERO.drift) {
    /* 手を離すと、逆噴射で自動的に止まる */
    const l = v.length();
    if (l > 6) {
      q.th.copy(v).multiplyScalar(-1 / l);
      q.pw = clamp(l / 110, 0.12, 0.42);
    }
    v.multiplyScalar(Math.exp(-ZERO.drift * dt));
  }
  const l = v.length(),
    x = ZERO.top * m * 1.15;
  if (l > x) v.multiplyScalar(x / l);
}
/* 跳ね返り。n はぶつかった面の向き */
function zeroHit(v, n, own) {
  const a = v.dot(n);
  if (a >= 0) return;
  v.addScaledVector(n, -a * (1 + ZERO.bounce));
  if (own && a < -28) {
    const f = clamp(-a / 120, 0.2, 1);
    bump(f);
    tone('sine', 90, 30, 0.3, f * 0.7);
    hiss('lowpass', 600, 80, 0.3, f * 0.6);
  }
}
/* 移動と衝突。床も「面の1つ」として跳ね返す */
function zeroMove(p, v, dt, own) {
  const n = Math.max(1, Math.ceil((v.length() * dt) / 3));
  for (let i = 0; i < n; i++) {
    p.addScaledVector(v, dt / n);
    for (const b of solids) {
      if (p.x < b.x0 - 4 || p.x > b.x1 + 4 || p.z < b.z0 - 4 || p.z > b.z1 + 4 || p.y > b.h || p.y + 17 < b.y0)
        continue;
      /* 一番浅い面へ押し出す */
      let m = p.x - b.x0 + 4;
      zN.set(-1, 0, 0);
      for (const [d, x, y, z] of [
        [b.x1 + 4 - p.x, 1, 0, 0],
        [p.z - b.z0 + 4, 0, 0, -1],
        [b.z1 + 4 - p.z, 0, 0, 1],
        [b.h - p.y, 0, 1, 0],
        [p.y + 17 - b.y0, 0, -1, 0]
      ])
        if (d < m) {
          m = d;
          zN.set(x, y, z);
        }
      p.addScaledVector(zN, m + 0.01);
      zeroHit(v, zN, own);
    }
    for (const b of balls) {
      zN.set(p.x - b.x, p.y + 8.5 - b.y, p.z - b.z);
      const d = zN.length(),
        r = b.r + 7;
      if (d >= r || d < 0.01) continue;
      zN.multiplyScalar(1 / d);
      p.addScaledVector(zN, r - d);
      zeroHit(v, zN, own);
    }
  }
  for (const [a, lo, hi] of [
    ['x', -LIM, LIM],
    ['y', MP.low, MP.cap],
    ['z', -LIM, LIM]
  ]) {
    if (p[a] < lo) {
      p[a] = lo;
      v[a] = Math.abs(v[a]) * ZERO.bounce;
    }
    if (p[a] > hi) {
      p[a] = hi;
      v[a] = -Math.abs(v[a]) * ZERO.bounce;
    }
  }
}
/* 何もない場所。q は空けておく距離 */
function zeroFree(p, q = 14) {
  return (
    !balls.some(b => Math.hypot(p.x - b.x, p.y + 8 - b.y, p.z - b.z) < b.r + q) &&
    !solids.some(
      b => p.x > b.x0 - q && p.x < b.x1 + q && p.z > b.z0 - q && p.z < b.z1 + q && p.y < b.h + q && p.y + 17 > b.y0 - q
    )
  );
}
/* 体を進む向きへ倒す。宇宙空間ではいつも、地面のあるマップではダッシュ中だけ。
   速いほど寝て、止まると縦に戻る。体の真ん中を軸に回す。
   m.up=体の軸の向き(当たり判定にも使う)、m.lx=前への傾き(腕と頭の補正に使う)、m.la=倒れ具合(0〜1) */
const LEAN = { from: 8, to: 105, max: 0.86, sp: 6.5 },
  zU = V(0, 1, 0),
  zA = V(),
  zC = V(),
  zQ = new T.Quaternion(),
  zY = new T.Quaternion();
function zeroLean(B, m, dt) {
  const r = B.root;
  r.rotation.set(0, m.face, 0);
  m.lx = m.la = 0;
  /* 四脚・車輪・浮遊の機体は、宇宙空間で乗り物のように少しだけ傾く */
  const car = m.mech === 'quad' || (B.cu && (B.cu.rig.quad || B.cu.rig.custom)),
    on = m !== hm && (m.zj || (m.boost && !car && !m.dead));
  if (m === hm || (!on && (!B.lq || B.lq.w > 0.9998))) {
    m.up = null;
    B.lq = null;
    return;
  }
  const q = B.lq || (B.lq = new T.Quaternion()),
    l = m.vel.length();
  let k = clamp((l - LEAN.from) / (LEAN.to - LEAN.from), 0, 1);
  k = k * (2 - k) * LEAN.max * (on ? 1 : 0) * (car ? 0.25 : 1) * (m.mel ? 0.4 : 1) * (m.stun > 0 ? 0.4 : 1);
  zQ.identity();
  if (k > 0.01) {
    /* 真下へ進む時に倒れる向きが定まらないよう、少しだけ正面を混ぜる */
    zC.copy(m.vel).multiplyScalar(1 / l);
    zC.x -= Math.sin(m.face) * 0.08;
    zC.z -= Math.cos(m.face) * 0.08;
    /* 地面の近くでは、坂に沿わせる */
    if (m.ground) {
      const e = 9 / (Math.hypot(zC.x, zC.z) || 1);
      zC.y += clamp((floorAt(m.pos.x + zC.x * e, m.pos.z + zC.z * e, m.pos.y + 6, 0) - m.pos.y) / 9, -0.7, 0.9);
    }
    zC.normalize();
    zA.crossVectors(zU, zC);
    if (zA.lengthSq() > 1e-6) zQ.setFromAxisAngle(zA.normalize(), Math.min(2.3, zU.angleTo(zC)) * k);
  }
  q.slerp(zQ, 1 - Math.exp(-LEAN.sp * dt));
  zY.setFromAxisAngle(zU, m.face);
  r.quaternion.copy(q).multiply(zY);
  m.up = (m.up || V()).copy(zU).applyQuaternion(q);
  m.la = clamp(Math.acos(clamp(m.up.y, -1, 1)) / 0.9, 0, 1);
  zC.set(0, 9, 0);
  r.position.copy(m.pos).add(zC).addScaledVector(m.up, -9);
  /* 機体から見た前後の傾き。前に倒れていると負 */
  zA.copy(m.up).applyQuaternion(zY.invert());
  m.lx = Math.atan2(zA.z, Math.max(0.05, zA.y));
}
/* a から b まで、機体の太さで通れるか(どちらも足元の位置) */
function zeroClear(a, b) {
  const d = b.clone().sub(a),
    l = d.length();
  if (l < 1) return true;
  d.normalize();
  const s = V(-d.z, 0, d.x).normalize().multiplyScalar(6.5);
  for (const [x, y, z] of [
    [0, 8.5, 0],
    [0, 1, 0],
    [0, 17, 0],
    [s.x, 8.5, s.z],
    [-s.x, 8.5, -s.z]
  ])
    if (cast(V(a.x + x, a.y + y, a.z + z), d, l) < l - 0.5) return false;
  return true;
}
/* COM の行き先。to へ直接行けなければ、見通しのいい中継点を探す */
function zeroRoute(b, to) {
  if (zeroClear(b.p, to)) return to.clone();
  let w = null,
    s = 1e9;
  for (let i = 0; i < 26; i++) {
    const r = 30 + R() * 130,
      q = rv(1).normalize().multiplyScalar(r).add(b.p);
    q.x = clamp(q.x, -LIM, LIM);
    q.z = clamp(q.z, -LIM, LIM);
    q.y = clamp(q.y, MP.low + 4, MP.cap - 20);
    if (!zeroFree(q, 8) || !zeroClear(b.p, q)) continue;
    const c =
      q.distanceTo(b.p) * 0.5 +
      q.distanceTo(to) +
      (zeroClear(q, to) ? 0 : 160) +
      (b.was && b.was.distanceTo(q) < 40 ? 80 : 0);
    if (c < s) {
      s = c;
      w = q;
    }
  }
  b.was = b.p.clone();
  return w;
}
/* 無重力の COM。向き(d)と、アフターバーナーを使うか(burn)を決める */
function zeroThink(b, see, hidden, dist, want, L, dt) {
  const d = V(),
    p = b.p,
    t = V(me.pos.x - p.x, me.pos.y - p.y, me.pos.z - p.z);
  b.zt = (b.zt || 0) - dt;
  if (b.zt <= 0) {
    b.zt = 0.7 + R() * 1.1;
    b.zv = (R() - 0.5) * 1.5;
    b.wp = null;
    if (b.goal || (!see && !hidden)) b.wp = zeroRoute(b, b.goal || me.pos);
  }
  let burn = false;
  if (b.wp) {
    d.copy(b.wp).sub(p);
    const l = d.length();
    burn = l > 70;
    if (l < 7) {
      b.zt = 0;
      d.set(0, 0, 0);
    }
  } else if (see) {
    /* 間合いを保ちながら、横と上下に回り込む */
    const e = clamp((dist - want) / 30, -1, 1),
      s = 1 - Math.abs(e) * 0.5;
    t.normalize();
    d.copy(t)
      .multiplyScalar(e)
      .add(V(-t.z * b.side * s, (b.zv || 0) * s, t.x * b.side * s));
    burn = dist > want + 70 || b.dodge > 0;
  } else d.set(b.side * Math.cos(time * 0.7), b.zv || 0, Math.sin(time * 0.7));
  /* 目の前がふさがっていたら、空いている方へ避ける */
  if (d.lengthSq() > 0.01) {
    d.normalize();
    const c = p.clone().setY(p.y + 8.5),
      need = clamp(b.v.length() * 0.55, 18, 60);
    if (cast(c, d, need) < need) {
      let best = null,
        s = -9;
      for (let i = 0; i < 12; i++) {
        const q = rv(1).normalize().add(d).normalize(),
          x = cast(c, q, need) / need + q.dot(d) * 0.6;
        if (x > s) {
          s = x;
          best = q;
        }
      }
      d.lerp(best, 0.85).normalize();
      burn = false;
      if (R() < dt * 2) b.side *= -1;
    }
  }
  return { d, burn: burn && L.mv > 0.5 };
}
/* グレネード1コマ。何かに触れて跳ね返ったら true */
function zeroFlyN(g, dt) {
  const l = g.v.length(),
    d = g.v.clone().multiplyScalar(1 / (l || 1)),
    w = cast(g.p, d, l * dt + 1.2);
  if (w >= l * dt + 1.2) {
    g.p.addScaledVector(g.v, dt);
    return false;
  }
  g.p.addScaledVector(d, Math.max(0, w - 1.2));
  const n = normalAt(g.p.clone().addScaledVector(d, 1.2));
  if (g.v.dot(n) < 0) g.v.reflect(n).multiplyScalar(0.5);
  else g.v.multiplyScalar(-0.5);
  return true;
}
/* 流れる的 */
function zeroPlace(f) {
  const p = V();
  for (let n = 0; n < 80; n++) {
    p.set((R() - 0.5) * 600, lerp(MP.low + 20, MP.cap - 30, R()), (R() - 0.5) * 600);
    const d = p.distanceTo(me.pos);
    if (d > 80 && d < 330 && zeroFree(p)) break;
  }
  f.dv = f.dv || V();
  f.dv.set(R() - 0.5, (R() - 0.5) * 0.6, R() - 0.5).setLength(8 + R() * 22);
  return p;
}
function zeroDrift(f, dt) {
  f.base.addScaledVector(f.dv, dt);
  const b = f.base;
  if (Math.abs(b.x) > 340) f.dv.x = -Math.sign(b.x) * Math.abs(f.dv.x);
  if (Math.abs(b.z) > 340) f.dv.z = -Math.sign(b.z) * Math.abs(f.dv.z);
  if (b.y < MP.low + 10) f.dv.y = Math.abs(f.dv.y);
  if (b.y > MP.cap - 20) f.dv.y = -Math.abs(f.dv.y);
  if (!zeroFree(b, 5)) (f.dv.negate(), b.addScaledVector(f.dv, dt * 2));
}
/* 星くず: カメラのまわりに浮かぶ細かい点。流れている速さと向きが目で分かる */
const DUST = (() => {
  const N = 420,
    S = 150,
    a = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) a[i] = R() * S;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(a, 3));
  const o = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: '#c9d6ea', transparent: true, opacity: 0.55, fog: false })
  );
  const q = new Float32Array(N * 6);
  o.geometry.setAttribute('position', new T.BufferAttribute(q, 3));
  o.frustumCulled = false;
  o.visible = false;
  scene.add(o);
  return (on, v) => {
    o.visible = on;
    if (!on) return;
    const c = cam.position,
      w = (x, k) => k + ((((x - k + S / 2) % S) + S) % S) - S / 2;
    for (let i = 0; i < N; i++) {
      const x = w(a[i * 3], c.x),
        y = w(a[i * 3 + 1], c.y),
        z = w(a[i * 3 + 2], c.z),
        k = 0.028;
      q.set([x, y, z, x + v.x * k + 0.12, y + v.y * k + 0.12, z + v.z * k], i * 6);
    }
    o.geometry.attributes.position.needsUpdate = true;
  };
})();
/* 進んでいる方向の印 */
const HEAD = (() => {
  const t = canvas(64, 64, g => {
      g.strokeStyle = '#ffcf4a';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(32, 32, 14, 0, 7);
      g.moveTo(32, 2);
      g.lineTo(32, 18);
      g.moveTo(2, 32);
      g.lineTo(18, 32);
      g.moveTo(46, 32);
      g.lineTo(62, 32);
      g.stroke();
    }),
    o = new T.Sprite(
      new T.SpriteMaterial({
        map: t,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        sizeAttenuation: false,
        fog: false
      })
    );
  o.scale.setScalar(0.05);
  o.renderOrder = 9;
  o.visible = false;
  scene.add(o);
  return (on, v) => {
    const l = v.length();
    o.visible = on && l > 14;
    if (!o.visible) return;
    o.position.copy(cam.position).addScaledVector(v, 200 / l);
    o.material.opacity = clamp((l - 14) / 40, 0, 0.85);
  };
})();
