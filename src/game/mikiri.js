/* ===== エースの C: 見切り =====
   押した瞬間だけ、受ける攻撃を1回分まるごとかわす。成功すると、動いている向きへ一気に加速してエネルギーも戻り、次に使えるまでが半分になる。
   外すと長く待つ。m.mk=かわせる残り秒、m.mkb=成功した後の残像の秒。判定は部屋主(online.js の judge) */
const MIKI = { win: 0.4, cool: 6, ok: 3, kick: 170, gauge: 40, keep: 180 };
let mkAt = [0, 0];
function mikiFlash(B, m, ok) {
  for (let i = 0; i < (ok ? 16 : 5); i++)
    emit(
      bits,
      tmp
        .copy(m.pos)
        .setY(m.pos.y + 10)
        .add(rv(ok ? 6 : 4)),
      rv(ok ? 70 : 24),
      ok ? 0.45 : 0.25,
      ok ? 0.8 : 0.5,
      0,
      '#ffffff',
      '#ffb45a',
      0
    );
}
function mikiSkill(dt, lk) {
  me.mkc = Math.max(0, (me.mkc || 0) - dt);
  me.mk = Math.max(0, (me.mk || 0) - dt);
  const c = !!key.KeyC,
    hit = c && !me.kk && !lk;
  me.kk = c;
  if (!MECHS[me.mech].miki) {
    me.mk = 0;
    return;
  }
  if (!hit) return;
  if (me.mkc > 0 || me.dead || me.stun > 0 || me.mel) {
    tone('square', 200, 150, 0.1, 0.12);
    return;
  }
  me.mk = MIKI.win;
  me.mkc = MIKI.cool;
  mikiFlash(my, me, false);
  tone('sine', 1400, 2300, 0.12, 0.16);
}
/* 部屋主の判定: かわせたら true。散弾などは、続けて来た分もまとめてかわす */
function mikiJudge(to, vic, d) {
  const n = performance.now(),
    kept = n - mkAt[to] < MIKI.keep;
  if (!kept && (!(vic.mk > 0) || !(MECHS[ref.mech[to]] || {}).miki)) return false;
  if (!kept) {
    mkAt[to] = n;
    share({ to, mk: 1, d: d.toArray() });
  }
  return true;
}
/* 成功した時に、2人の画面で起きること */
function mikiHit(mine) {
  const m = mine ? me : ri;
  mikiFlash(mine ? my : op, m, true);
  m.mkb = 0.45;
  m.mk = 0;
  if (mine) {
    const x = (key.KeyD ? 1 : 0) - (key.KeyA ? 1 : 0),
      z = (key.KeyW ? 1 : 0) - (key.KeyS ? 1 : 0),
      a = me.yaw + (x || z ? Math.atan2(-x, z) : 0);
    if (!me.mel) {
      me.vel.x = -Math.sin(a) * MIKI.kick;
      me.vel.z = -Math.cos(a) * MIKI.kick;
    }
    me.gauge = Math.min(100, me.gauge + MIKI.gauge);
    me.over = false;
    me.mkc = MIKI.ok;
    fovK = 1.35;
    stop = 0.06;
    flashMsg = '見切り!';
    flashT = performance.now();
    tone('sine', 900, 2600, 0.3, 0.3);
    hiss('bandpass', 500, 4200, 0.3, 0.6);
  } else {
    flashMsg = 'かわされた!';
    flashT = performance.now();
    from(ri.pos, 300, n => tone('sine', 900, 2200, 0.25, 0.25 * n));
  }
}
