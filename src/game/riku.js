/* ===== 陸戦 =====
   重さが主役の遊び方。速さの数値(TUNE)を、陸戦の間だけ重い物に入れ替える。
   壁走り・ワイヤー・空中ダッシュ・変形は使えず、短い噴射だけ。弾は遅く、一発が重い。
   本体を撃たれ続けた腕と脚は壊れ、回復か補給を取ると直る(計算は部屋主。ref.lb=[[腕,脚],[腕,脚]]) */
const RIKU = {
  tune: {
    walk: 28,
    boost: 57,
    dash: 96,
    jump: 41,
    jet: 70,
    rise: 27,
    useBoost: 30,
    useJet: 74,
    useDash: 17,
    recover: 42,
    kick: 1.12,
    fall: 150,
    slide: 2.4,
    brake: 3.4,
    switchT: 0.55
  },
  g: 1.22,
  /* 動き出しと止まりの鈍さ(小さいほど重い)、1秒に振り向ける角度、足の回転、横の速さの上限 */
  k: 0.4,
  turn: 2.5,
  step: 0.8,
  max: 82,
  /* 弾の速さ・撃つ間隔・威力 */
  v: 0.62,
  rate: 1.5,
  dmg: 1.15,
  /* 壊れるまでに本体へ通ったダメージ */
  arm: 16,
  leg: 20,
  limp: 0.62,
  sway: 2.4
};
const HV = () => net.on && !!modeOf().heavy;
/* 弾の速さ */
const bulV = wp => wp.speed * (HV() ? RIKU.v : 1);
let rikuB = null,
  rikuK = '',
  yawP = null,
  yawR = 0;
const lbOf = m => {
  const l = HV() && Array.isArray(ref.lb) && ref.lb[m === me ? ME() : 1 - ME()];
  return Array.isArray(l) ? l : null;
};
const armBad = m => {
    const l = lbOf(m);
    return !!l && l[0] >= RIKU.arm;
  },
  legBad = m => {
    const l = lbOf(m);
    return !!l && l[1] >= RIKU.leg;
  };
/* 当たった高さと横のずれから、腕(1)・脚(2)・胴(0) */
function limbAt(f, q) {
  const h = (q.y - f.pos.y) / 17,
    a = f.face ?? f.yaw ?? 0,
    x = Math.abs((q.x - f.pos.x) * Math.cos(a) - (q.z - f.pos.z) * Math.sin(a));
  return h < 0.42 ? 2 : h < 0.9 && x > 2.5 ? 1 : 0;
}
/* 本体へ通った分を、部位へためる(部屋主) */
function limbHit(to, part, a, e) {
  if (!HV() || !(a > 0) || !(part === 1 || part === 2)) return;
  if (!Array.isArray(ref.lb))
    ref.lb = [
      [0, 0],
      [0, 0]
    ];
  const l = ref.lb[to],
    i = part - 1,
    m = i ? RIKU.leg : RIKU.arm,
    was = l[i] >= m;
  l[i] = Math.min(60, Math.round((l[i] + a) * 10) / 10);
  if (!was && l[i] >= m) e.lb = part;
}
const limbFix = j => {
  if (Array.isArray(ref.lb)) ref.lb[j] = [0, 0];
};
/* 壊れた時の知らせ(両方の画面) */
function limbFx(e, mine) {
  const m = mine ? me : ri,
    n = e.lb === 1 ? '腕' : '脚';
  flashMsg = mine ? n + 'をやられた!' : '相手の' + n + 'を壊した!';
  flashT = performance.now();
  const c = V(m.pos.x, m.pos.y + (e.lb === 1 ? 12 : 4), m.pos.z);
  for (let i = 0; i < 26; i++) emit(i % 3 ? bits : puffs, c, rv(60), 0.7, 0.9 + R(), 0.4, '#ffe9a8', '#4a4038', 50, 1);
  wave(c, 14, '#ffb43c');
  from(m.pos, 420, v => {
    SMP.play('plate', v, 0.7);
    tone('sawtooth', 220, 40, 0.4, 0.3 * v);
  });
  if (mine) bump(1.4);
}
/* 毎コマの始め: 数値の入れ替えと、振り向きの重さ */
function rikuTick(dt) {
  const on = HV(),
    k = on + mapId;
  if (k !== rikuK) {
    if (on && !rikuB) {
      rikuB = {};
      for (const q in RIKU.tune) {
        rikuB[q] = TUNE[q];
        TUNE[q] = RIKU.tune[q];
      }
    } else if (!on && rikuB) {
      Object.assign(TUNE, rikuB);
      rikuB = null;
    }
    TUNE.gravity = G0 * MP.g * (on ? RIKU.g : 1);
    rikuK = k;
    yawP = null;
  }
  if (!on || me.dead || photo || (me.drn && !me.drn.x) || ref.phase === 'count') {
    yawP = null;
    yawR = 0;
    return;
  }
  /* 早く振りすぎた分は、少しだけ後から付いてくる */
  if (yawP !== null) {
    const d = me.yaw - yawP + yawR;
    if (Math.abs(d) < 3) {
      const m = RIKU.turn * (legBad(me) ? 0.8 : 1) * dt,
        g = clamp(d, -m, m);
      me.yaw = yawP + g;
      yawR = clamp(d - g, -0.32, 0.32);
    } else yawR = 0;
  }
  yawP = me.yaw;
  /* 腕が壊れていると、照準がゆっくり泳ぐ */
  if (armBad(me)) me.pitch = clamp(me.pitch + Math.sin(time * 2.1) * 0.03 * dt * RIKU.sway, -LOOK, LOOK);
}
/* 地面を踏む音・土煙・画面の沈み。m=機体の状態、n=近さ */
function rikuStep(m, mine) {
  const p = m.pos,
    w = clamp(Math.sqrt((MECHS[m.mech] || MECHS.std).hp / 125), 0.85, 1.4);
  const s = n => {
    SMP.play('low', 0.34 * n * w, 1.25, 0.5);
    tone('sine', 62, 26, 0.32, 0.75 * n * w);
    hiss('lowpass', 320, 60, 0.3, 0.55 * n * w);
    tone('triangle', 420, 160, 0.05, 0.07 * n);
    bump(0.42 * n * w);
  };
  if (mine) s(0.9);
  else from(p, 330, n => n > 0.05 && s(n * 0.9));
  if (m.crouch !== undefined) m.crouch = Math.max(m.crouch, 0.16 * w);
  if (p.distanceTo(cam.position) > 260) return;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2 + R();
    emit(
      puffs,
      tmp.set(p.x + Math.sin(a) * 2, p.y + 0.6, p.z + Math.cos(a) * 2),
      V(Math.sin(a) * 15, 3 + R() * 3, Math.cos(a) * 15),
      0.8 + R() * 0.5,
      1.3,
      1.9,
      p.y < MP.wet ? '#d3ece8' : MP.dust || '#c4baa8',
      '#8b867d',
      0,
      2.4
    );
  }
}
/* 壊れた所から、煙と火花 */
function limbSmoke(m, dt) {
  for (const [bad, y, x] of [
    [armBad(m), 12, 4.5],
    [legBad(m), 4, 1.8]
  ]) {
    if (!bad) continue;
    const a = m.face ?? m.yaw,
      c = V(m.pos.x + Math.cos(a) * x, m.pos.y + y, m.pos.z - Math.sin(a) * x);
    if (R() < dt * 16) emit(puffs, c, V(0, 9, 0).add(rv(4)), 1.1, 0.8, 1.5, '#6b655e', '#2c2a2a', -6, 0.8);
    if (R() < dt * 5) for (let i = 0; i < 5; i++) emit(bits, c, rv(26), 0.35, 0.4, 0, '#ffe9a8', '#ff8a3c', 40);
  }
}
let lbLife = [-1, -1];
function rikuDraw(dt) {
  const e = $('lbs');
  if (!HV()) {
    if (!e.hidden) e.hidden = true;
    return;
  }
  if (net.host)
    for (const j of [0, 1])
      if (ref.life[j] !== lbLife[j]) {
        lbLife[j] = ref.life[j];
        limbFix(j);
      }
  if (!me.dead) limbSmoke(me, dt);
  if (ri.alive && !(ri.cloak > 0.3)) limbSmoke(ri, dt);
  const t = (armBad(me) ? '腕 損傷' : '') + (legBad(me) ? (armBad(me) ? ' ・ ' : '') + '脚 損傷' : '');
  e.hidden = !t || me.dead;
  if (e.textContent !== t) e.textContent = t;
}
