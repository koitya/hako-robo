/* ===== 水 =====
   水面の高さ(maps.js の wet)より足が低い間、水に浸かっている。飛び込む・歩く・かき分けて走る音と、水しぶき。
   自分・相手・COM機のどれにも使う(omomi.js の omoPose と omoStep から呼ばれる) */
const inWet = p => MP.wet !== undefined && !MP.zero && p.y < MP.wet - 0.4;
/* 近さに合わせて鳴らす */
const wetPlay = (m, k, v, r = 1) => (m === me ? SMP.play(k, v, r) : from(m.pos, 260, n => SMP.play(k, v * n, r)));
function wetSpray(p, n, s, up) {
  if (p.distanceTo(cam.position) > 260) return;
  for (let i = 0; i < n; i++) {
    const a = R() * PI * 2,
      q = s * (0.5 + R() * 0.7);
    emit(
      i % 3 ? puffs : bits,
      tmp.set(p.x + Math.sin(a) * 3, MP.wet + 0.4, p.z + Math.cos(a) * 3),
      V(Math.sin(a) * q, up * (0.5 + R() * 0.8), Math.cos(a) * q),
      0.45 + R() * 0.4,
      i % 3 ? 1.1 : 0.7,
      1.2,
      '#eaf7f5',
      '#9fcac6',
      70,
      1
    );
  }
}
const wadeStep = (m, mine) => {
  wetPlay(m, 'wade', mine ? 0.75 : 0.9);
  wetSpray(m.pos, 7, 14, 16);
};
function mizuTick(B, m, dt) {
  const w = B.wt || (B.wt = { on: false, t: 0, q: 0, vy: 0 }),
    on = !m.dead && inWet(m.pos),
    s = Math.hypot(m.vel.x, m.vel.z);
  w.q -= dt;
  if (on !== w.on) {
    w.on = on;
    /* 入った時。落ちてきた速さと走る速さで大きさが変わる */
    if (on && w.q <= 0) {
      const f = clamp(Math.max(-w.vy, s * 0.6) / 60, 0.3, 1.3);
      wetPlay(m, 'splash', f, f > 0.8 ? 0.92 : 1.12);
      wetSpray(m.pos, Math.round(12 + f * 22), 22 + f * 24, 24 + f * 26);
      w.q = 0.5;
    }
  }
  w.vy = m.vel.y;
  /* 足を動かさずに滑る(ダッシュ)間は、水をかき分ける音を続ける */
  w.t -= dt;
  if (on && s > 55 && w.t <= 0) {
    w.t = 0.24;
    wetPlay(m, 'wade', 0.7, 0.9);
    wetSpray(m.pos, 9, 24, 24);
  }
}
