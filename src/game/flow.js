/* ===== 戦いの流れ =====
   攻めるほど有利になり、隠れて待つだけでは立て直せないようにする仕組み。計算は部屋主がする。
   1. 攻めて回復: 与えたダメージの一部が、自分のシールドに戻る。待つ回復は半分まで
   2. 崩し: シールドが割れて FLOW.brk 秒は、受けるダメージが増える。畳みかける合図
   3. 限界突破(X): ダメージを与えるか受けるとゲージがたまり、満タンで使える。速く、強く、息切れしにくい
   4. 補給: 時々、街に補給が落ちる。取ると本体が治り、限界突破のゲージが大きくたまる */
const FLOW = {
  steal: 0.35,
  regen: 0.5,
  brk: 3,
  brkMul: 1.25,
  give: 0.62,
  take: 0.34,
  time: 7,
  mul: 1.2,
  run: 1.14,
  use: 0.45,
  first: 18,
  every: 32,
  heal: 34,
  od: 60,
  r: 13
};
let brkAt = [-1e9, -1e9],
  supT = 0;
const flowNew = () => {
  ref.ox = [0, 0];
  ref.sup = 0;
  supT = FLOW.first;
  brkAt = [-1e9, -1e9];
};
/* 与えるダメージの倍率 */
const flowMul = (by, to) =>
  ((ref.ox || [])[by] > 0 ? FLOW.mul : 1) * (performance.now() - brkAt[to] < FLOW.brk * 1000 ? FLOW.brkMul : 1);
/* 当たった後: シールドの回収とゲージ */
function flowHit(by, to, k, dmg, e) {
  if (e.ba === 2) brkAt[to] = performance.now();
  if (k === 'ring' || k === 'therm' || by === to || !(dmg > 0)) return;
  if (ref.alive[by]) ref.bar[by] = Math.min(ref.bmax[by], ref.bar[by] + dmg * FLOW.steal);
  if (!ref.od) ref.od = [0, 0];
  if (!(ref.ox[by] > 0)) ref.od[by] = Math.min(100, ref.od[by] + dmg * FLOW.give);
  if (!(ref.ox[to] > 0)) ref.od[to] = Math.min(100, ref.od[to] + dmg * FLOW.take);
}
function odUse(j) {
  if (ref.phase !== 'fight' || !ref.alive[j] || (ref.od || [])[j] < 100) return;
  ref.od[j] = 0;
  ref.ox[j] = FLOW.time;
  share({ ox: 1, to: j });
}
/* 部屋主の時計(250ミリ秒ごと)。配り直しが必要なら true */
function flowTick(dt, P) {
  if (!ref.ox) flowNew();
  let ch = false;
  for (const j of [0, 1])
    if (ref.ox[j] > 0) {
      ref.ox[j] = Math.max(0, ref.ox[j] - dt);
      ch = true;
    }
  if (!modeOf().sup) return ch;
  supT -= dt;
  if (!ref.sup && supT <= 0) {
    const s = supSpot();
    supT = FLOW.every;
    if (s) {
      ref.sup = s;
      share({ sd: 1, to: -1 });
    }
  } else if (ref.sup)
    for (const j of [0, 1])
      if (
        ref.alive[j] &&
        Math.hypot(P[j].pos.x - ref.sup[0], P[j].pos.z - ref.sup[2]) < FLOW.r &&
        Math.abs(P[j].pos.y - ref.sup[1]) < 20
      ) {
        ref.sup = 0;
        supT = FLOW.every;
        ref.hp[j] = Math.min(ref.max[j], ref.hp[j] + FLOW.heal);
        limbFix(j);
        ref.od[j] = Math.min(100, ref.od[j] + FLOW.od);
        share({ sg: 1, to: j });
        break;
      }
  return ch;
}
/* 落ちる場所: リングの中で、2人から同じくらい離れた、立てる所 */
function supSpot() {
  const r = Math.min(ringNow() * 0.7, MP.big ? 640 : 260) || 200;
  let best = null,
    bs = 1e9;
  for (let i = 0; i < 90; i++) {
    const a = R() * PI * 2,
      l = Math.sqrt(R()) * r,
      x = ref.ring[0] + Math.sin(a) * l,
      z = ref.ring[1] + Math.cos(a) * l;
    if (Math.abs(x) > LIM - 30 || Math.abs(z) > LIM - 30) continue;
    const y = MP.zero ? 110 + R() * 80 : floorAt(x, z, MP.nav, 1);
    if (MP.zero ? !zeroFree(V(x, y, z), 14) : !freeSpot(x, z, y)) continue;
    const da = Math.hypot(me.pos.x - x, me.pos.z - z),
      db = Math.hypot(ri.pos.x - x, ri.pos.z - z),
      s = Math.abs(da - db) + (Math.min(da, db) < 60 ? 200 : 0);
    if (s < bs) {
      bs = s;
      best = [Math.round(x), Math.round(y * 10) / 10, Math.round(z), 1];
    }
  }
  return best;
}
/* ----- 見た目 ----- */
const SUPO = (() => {
  const g = new T.Group(),
    box = mesh(
      boxes([
        [7, 5, 7, 0, 2.6, 0, '#ffc93c'],
        [7.3, 1, 7.3, 0, 1.2, 0, '#22262f'],
        [7.3, 1, 7.3, 0, 4.2, 0, '#22262f'],
        [2, 5.3, 7.4, 0, 2.6, 0, '#f4efe4'],
        [7.4, 5.3, 2, 0, 2.6, 0, '#f4efe4']
      ])
    ),
    ray = new T.Mesh(
      new T.CylinderGeometry(2.6, 5, 420, 12, 1, true).translate(0, 210, 0),
      new T.MeshBasicMaterial({
        color: '#ffc93c',
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: T.DoubleSide,
        fog: false,
        blending: T.AdditiveBlending
      })
    );
  g.add(box, ray);
  g.visible = false;
  scene.add(g);
  return { g, box, ray, y: 0, k: '' };
})();
const auraP = V();
/* 限界突破の間、体から立ちのぼる光 */
function auraDraw(m, on, dt) {
  if (!on || !(R() < dt * 55)) return;
  auraP.set(m.pos.x + (R() - 0.5) * 9, m.pos.y + R() * 14, m.pos.z + (R() - 0.5) * 9);
  emit(
    R() < 0.6 ? bits : puffs,
    auraP,
    V((R() - 0.5) * 8, 26 + R() * 26, (R() - 0.5) * 8),
    0.45,
    0.9,
    0.4,
    '#fff3b8',
    '#ff7a2a',
    -20,
    1
  );
}
const odOn = m => net.on && ref.phase === 'fight' && !!ref.ox && ref.ox[m === me ? ME() : 1 - ME()] > 0;
let odK = false,
  odSay = false;
function flowDraw(dt) {
  rikuDraw(dt);
  const s = net.on && ref.phase === 'fight' && Array.isArray(ref.sup) ? ref.sup : null,
    q = SUPO;
  q.g.visible = !!s;
  if (s) {
    const k = s.join();
    if (q.k !== k) {
      q.k = k;
      q.y = 260;
    }
    q.y = Math.max(0, q.y - dt * 170);
    q.g.position.set(num(s[0]), num(s[1]), num(s[2]));
    q.box.position.y = q.y + (MP.zero ? 4 : 0);
    q.box.rotation.y = time * 0.8;
    q.ray.material.opacity = 0.16 + Math.sin(time * 4) * 0.05;
  } else q.k = '';
  if (!net.on) return;
  auraDraw(me, odOn(me) && !me.dead && !FPV.live(), dt);
  auraDraw(ri, odOn(ri) && ri.alive && !(ri.cloak > 0.3), dt);
  const c = !!key.KeyX,
    ok = ref.phase === 'fight' && ((ref.od || [])[ME()] || 0) >= 100;
  if (ok && !odSay) {
    tone('sine', 660, 1320, 0.25, 0.2);
    flashMsg = 'X で限界突破!';
    flashT = performance.now();
  }
  odSay = ok;
  if (c && !odK && ok && !me.dead) {
    if (net.host) odUse(0);
    else send({ t: 'od' });
  }
  odK = c;
}
/* 届いた知らせの演出 */
function flowFx(e, a) {
  const mine = e.to === a;
  if (e.sd) {
    flashMsg = '補給が落ちた!';
    flashT = performance.now();
    tone('sine', 520, 780, 0.2, 0.2);
    setTimeout(() => tone('sine', 780, 1040, 0.25, 0.2), 160);
    return true;
  }
  const m = mine ? me : ri,
    c = m.pos.clone().setY(m.pos.y + 9);
  if (e.sg) {
    wave(c, 26, '#ffe08a');
    flashMsg = mine ? '補給を取った!' : '補給を取られた';
    flashT = performance.now();
    if (mine) healF = 1;
    tone('sine', mine ? 520 : 300, mine ? 1040 : 200, 0.4, 0.25);
    return true;
  }
  if (e.ox) {
    wave(c, 46, '#ffb43c');
    wave(c, 26, '#ffffff');
    for (let i = 0; i < 40; i++)
      emit(i % 3 ? bits : puffs, c, rv(110), 0.5 + R() * 0.4, 1.2, 0.6, '#fff3b8', '#ff7a2a', 0, 2);
    flashMsg = mine ? '限界突破!' : '相手が限界突破! 気をつけろ';
    flashT = performance.now();
    const s = n => {
      tone('sawtooth', 70, 420, 0.5, 0.3 * n);
      tone('sine', 60, 36, 0.8, 0.6 * n);
      hiss('bandpass', 500, 4200, 0.6, 0.7 * n);
    };
    if (mine) {
      s(1);
      bump(1.1);
      me.gauge = 100;
      me.over = false;
    } else from(m.pos, 600, s);
    return true;
  }
  return false;
}
function flowHud() {
  const o = $('od'),
    v = net.on ? clamp(num((ref.od || [])[ME()], 100), 0, 100) : 0,
    x = net.on && ref.ox ? num(ref.ox[ME()], 60) : 0,
    k = x > 0 ? 'on' : v >= 100 ? 'ok' : '';
  if (o.className !== k) o.className = k;
  o.querySelector('u').style.width = (x > 0 ? (x / FLOW.time) * 100 : v) + '%';
  /* 補給の方向 */
  const s = SUPO.g.visible,
    e = $('sup');
  e.hidden = !s;
  if (!s) return;
  const d = SUPO.g.position.distanceTo(me.pos);
  edgeMark(e, tmp.copy(SUPO.g.position).setY(SUPO.g.position.y + 16), '補給 ' + Math.round(d / 10) * 10 + 'm');
}
/* 目印を画面に重ねる。画面の外なら端に出す */
function edgeMark(e, p, t) {
  tmp2.copy(p).applyMatrix4(cam.matrixWorldInverse);
  const bh = tmp2.z > 0;
  tmp2.applyMatrix4(cam.projectionMatrix);
  let x = tmp2.x,
    y = tmp2.y;
  if (bh) {
    x = x > 0 ? -1 : 1;
    y = -0.2;
  }
  x = (clamp(x, -0.92, 0.92) * 0.5 + 0.5) * innerWidth;
  y = (0.5 - clamp(y, -0.7, 0.78) * 0.5) * innerHeight;
  e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
  if (e.lastChild.textContent !== t) e.lastChild.textContent = t;
}
