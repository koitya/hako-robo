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
  let use = 0,
    pw = 0;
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
  me.th = me.th || V();
  if (push || burn) {
    me.th.copy(zD);
    pw = burn ? 1 : 0.42;
    const cap = (burn ? ZERO.top : ZERO.cruise * (me.guard ? 0.6 : 1)) * m,
      was = v.length(),
      F = (burn ? ZERO.burn : ZERO.push) * m,
      a = v.dot(zD);
    v.addScaledVector(zD, F * (a < 0 ? ZERO.back : 1) * dt);
    /* 横へ流れている分も、噴かしている間は少しずつ消える */
    zO.copy(v).addScaledVector(zD, -v.dot(zD));
    v.addScaledVector(zO, -(1 - Math.exp(-(burn ? 1.5 : 0.6) * dt)));
    const l = v.length(),
      c = Math.max(cap, was);
    if (l > c) v.multiplyScalar(c / l);
    /* 長押しをやめたら、普通の速さまでゆっくり戻る */
    if (l > cap && ZERO.drift) v.setLength(damp(Math.min(l, c), cap, ZERO.drift * 0.6, dt));
    if (!burn) me.jet = !!up;
  } else if (ZERO.drift) {
    /* 手を離すと、逆噴射で自動的に止まる */
    const l = v.length();
    if (l > 6) {
      me.th.copy(v).multiplyScalar(-1 / l);
      pw = clamp(l / 110, 0.12, 0.42);
    }
    v.multiplyScalar(Math.exp(-ZERO.drift * dt));
  }
  me.pw = pw;
  const l = v.length();
  if (l > ZERO.top * m * 1.15) v.multiplyScalar((ZERO.top * m * 1.15) / l);
  return use;
}
/* 跳ね返り。n はぶつかった面の向き */
function zeroHit(v, n) {
  const a = v.dot(n);
  if (a >= 0) return;
  v.addScaledVector(n, -a * (1 + ZERO.bounce));
  if (a < -28) {
    const f = clamp(-a / 120, 0.2, 1);
    bump(f);
    tone('sine', 90, 30, 0.3, f * 0.7);
    hiss('lowpass', 600, 80, 0.3, f * 0.6);
  }
}
/* 移動と衝突。床も「面の1つ」として跳ね返す */
function zeroMove(dt) {
  const p = me.pos,
    v = me.vel,
    n = Math.max(1, Math.ceil((v.length() * dt) / 3));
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
      zeroHit(v, zN);
    }
    for (const b of balls) {
      zN.set(p.x - b.x, p.y + 8.5 - b.y, p.z - b.z);
      const d = zN.length(),
        r = b.r + 7;
      if (d >= r || d < 0.01) continue;
      zN.multiplyScalar(1 / d);
      p.addScaledVector(zN, r - d);
      zeroHit(v, zN);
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
  me.ground = false;
  me.air += dt;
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
