/* ===== 轟の C: 大音量 =====
   ベースを振り上げて地面に叩きつけ、音の輪で周りの相手を吹き飛ばす。壁の向こうにも届く。
   m.amp=叩きつけるまでの残り秒(負は叩いた後の余韻)、m.apc=次に使えるまでの秒 */
const AMP = { r: 52, cool: 11, wind: 0.42 };
const AMPO = [0, 1].map(() => {
  const L = [0, 1, 2].map(() => {
    const o = new T.Mesh(
      new T.TorusGeometry(1, 0.035, 8, 64).rotateX(PI / 2),
      new T.MeshBasicMaterial({
        color: '#8fffdc',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: T.AdditiveBlending
      })
    );
    o.visible = false;
    scene.add(o);
    return o;
  });
  return { L, t: 9 };
});
function ampUp(m, own) {
  m.amp = AMP.wind;
  const v = n => tone('sawtooth', 55, 165, AMP.wind, 0.24 * n);
  if (own) v(1);
  else from(m.pos, 300, v);
}
function ampWave(m, own) {
  const q = AMPO[own ? 0 : 1];
  q.t = 0;
  for (const [j, o] of q.L.entries()) o.position.copy(m.pos).setY(m.pos.y + 1.5 + j * 4.5);
  wave(m.pos.clone().setY(m.pos.y + 1), AMP.r, '#8fffdc');
  /* 低い和音 */
  const v = n => {
    for (const h of [41.2, 82.4, 123.5, 164.8]) tone('sawtooth', h, h * 0.97, 1.1, 0.2 * n);
    tone('sine', 62, 30, 0.7, 0.7 * n);
    hiss('lowpass', 1800, 120, 0.5, 0.8 * n);
  };
  if (own) {
    v(1);
    bump(1.2);
  } else from(m.pos, 520, v);
}
function ampSkill(dt, lk) {
  me.apc = Math.max(0, (me.apc || 0) - dt);
  const c = !!key.KeyC,
    hit = c && !me.ka2 && !lk;
  me.ka2 = c;
  if (!MECHS[me.mech].amp) {
    me.amp = 0;
    return;
  }
  if (me.amp > 0) {
    if (me.dead || me.stun > 0) {
      me.amp = 0;
      return;
    }
    me.amp -= dt;
    if (me.amp > 0) return;
    me.amp = -0.001;
    ampWave(me, true);
    send({ t: 'y', k: 'a', p: me.pos.toArray(), y: 1 });
    for (const f of [...foes]) {
      if (!f.alive) continue;
      const d = tmp.copy(f.pos).sub(me.pos),
        l = d.length();
      if (l > AMP.r) continue;
      if (f.rival) {
        d.y = Math.max(d.y, l * 0.25);
        claim('amp', clamp(1.15 - (l / AMP.r) * 0.65, 0.45, 1), d.clone().normalize());
      } else hurt(f, 45, f.pos.clone().setY(f.pos.y + 9), true);
    }
    return;
  }
  if (!hit) return;
  if (me.apc > 0 || me.mel) {
    tone('square', 200, 150, 0.1, 0.12);
    return;
  }
  if (me.wep !== 'bass') pick(0);
  me.apc = AMP.cool;
  ampUp(me, true);
  send({ t: 'y', k: 'a', p: me.pos.toArray(), y: 0 });
}
function ampDraw(dt) {
  for (const m of [me, ri]) {
    if (m.amp <= 0 && m.amp > -0.4 && m.amp !== 0) m.amp -= dt;
    else if (m.amp <= -0.4) m.amp = 0;
    /* 相手の分は、届いた合図で叩く。時間はここで進める */
    if (m === ri && ri.amp > 0) ri.amp = Math.max(0.001, ri.amp - dt);
  }
  for (const q of AMPO) {
    q.t += dt;
    const on = q.t < 0.75;
    q.L.forEach((o, j) => {
      o.visible = on;
      if (!on) return;
      const u = clamp((q.t - j * 0.07) / 0.5, 0, 1);
      o.scale.setScalar(Math.max(0.1, AMP.r * (1 - (1 - u) * (1 - u)) * (1 - j * 0.12)));
      o.material.opacity = (calm ? 0.4 : 0.9) * (1 - u);
    });
  }
}
/* 叩きつけの姿勢: twohand.js の振り下ろしを使う。0〜1 で、1が叩いた後 */
const ampPose = m => (m.amp > 0 ? 0 : m.amp < 0 ? clamp(-m.amp / 0.09, 0, 1) : -1);
function ampHud() {
  const q = me.apc || 0;
  return [
    1 - q / AMP.cool,
    me.amp > 0 ? 'on f' : q > 0 ? 'no f' : 'f',
    q > 0 ? '大音量 あと' + Math.ceil(q) + '秒' : 'C 大音量 使える'
  ];
}
