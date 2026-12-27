/* ===== レース =====
   海上コース(world/sea.js)を2周する。順番に門を通り、海へ落ちたら最後の門からすぐ走り直す。
   撃ち合いではなく走りが主役: 倒れることはなく、撃たれ続けるとよろけて、少しの間遅くなるだけ。
   加速の床・跳ね上げる床・動く仕掛けは、それぞれの画面で自分の機体だけを調べる(ずれても、取り合いにならない) */
const RACE = {
  od: 6,
  com: [92, 106, 119, 131],
  /* レースの間だけ入れ替える数値(入れ替えるのは riku.js の rikuTick) */
  tune: {
    walk: 58,
    boost: 116,
    kick: 1.34,
    useBoost: 9,
    useDash: 9,
    useJet: 62,
    airUse: 1.5,
    recover: 90,
    airRec: 0.35,
    slide: 0.7,
    jump: 50
  },
  /* 加速の床の速さと秒数、跳ね上げる床の速さ */
  pad: 196,
  padT: 1.05,
  up: 66,
  /* よろける: 受けたダメージの合計、秒数、その後しばらく平気な秒数、その間の速さ */
  hurt: 26,
  slow: 0.75,
  safe: 3,
  crawl: 46
};
const racing = () => net.on && ref.mode === 'race';
/* me の走り: i=走路の何枚目か、rb=加速の残り秒、sl=よろけの残り秒、iv=ぶつかった直後 */
const RC = {
  v: 0,
  i: 0,
  near: -99,
  rb: 0,
  bx: 0,
  bz: 0,
  sl: 0,
  iv: 0,
  t: 0,
  lap0: 0,
  hurt: [0, 0],
  ok: [0, 0],
  ci: 0,
  ln: 0,
  cs: 0
};
const gateI = () => (RC.G = RC.G || SEA.gate.map(u => Math.round(seaAt(u).i) % SEA_S.length));
const raceCourse = () => WORLD.sea.gates;
/* 一番近い走路の番号。h=前の番号(近くだけ探す) */
function seaIdx(p, h = -1) {
  const n = SEA_S.length;
  let b = 0,
    m = 1e18;
  for (let k = h < 0 ? 0 : h - 14; k < (h < 0 ? n : h + 15); k++) {
    const i = ((k % n) + n) % n,
      s = SEA_S[i],
      d = (s.x - p.x) ** 2 + (s.z - p.z) ** 2 + (s.y - p.y) ** 2 * 0.3;
    if (d < m) {
      m = d;
      b = i;
    }
  }
  return h >= 0 && m > 150 * 150 ? seaIdx(p) : b;
}
/* どこまで進んだか(大きいほど前) */
function raceProg(j, i) {
  const G = gateI(),
    N = SEA_S.length,
    l = ref.lap[j] | 0,
    b = G[l % G.length],
    a = G[(l + G.length - 1) % G.length],
    f = ((i - a + N) % N) / ((b - a + N) % N || 1);
  return l + (f > 1.4 ? 0 : Math.min(f, 0.99));
}
/* ----- 部屋主 ----- */
function racePass(j, i) {
  if (ref.phase !== 'fight' || ref.mode !== 'race' || !ref.alive[j] || i !== ref.lap[j]) return;
  ref.lap[j]++;
  ref.od[j] = Math.min(100, ref.od[j] + RACE.od);
  if (ref.lap[j] >= ref.gates.length * MODES.race.laps) modeEnd(j);
  share();
}
/* 当たった弾はダメージではなく、よろけとしてたまる */
function raceHit(j, dmg, d) {
  const n = performance.now();
  if (ref.phase !== 'fight' || n < RC.ok[j] || !(dmg > 0)) return;
  RC.hurt[j] += dmg;
  if (RC.hurt[j] < RACE.hurt) return;
  RC.hurt[j] = 0;
  RC.ok[j] = n + (RACE.slow + RACE.safe) * 1000;
  share({ to: j, slow: 1, d: d.toArray() });
}
function raceSlow(mine) {
  const m = mine ? me : ri;
  if (mine) {
    RC.sl = RACE.slow;
    RC.rb = 0;
    bump(1.2);
    flashMsg = '撃たれてよろけた!';
    flashT = performance.now() - 300;
  } else {
    hitT = 0.3;
    if (COM.on) RC.cs = RACE.slow;
  }
  for (let i = 0; i < 18; i++) emit(bits, V(m.pos.x, m.pos.y + 9, m.pos.z), rv(60), 0.5, 0.8, 0, '#fff', '#ffb43c', 40);
  from(m.pos, 400, v => SMP.play('plate', v));
}
/* ----- 自分の走り(step.js から毎コマ) ----- */
function raceMove(dt, p, v) {
  if (!racing() || mapId !== 'sea' || ref.phase !== 'fight') return;
  const n = SEA_S.length;
  RC.i = seaIdx(p, RC.i);
  const S = SEA_S[RC.i],
    al = (p.x - S.x) * S.tx + (p.z - S.z) * S.tz,
    o = (p.x - S.x) * S.nx + (p.z - S.z) * S.nz,
    u = S.u + (al / SEA.len) * SEA.P.length;
  RC.sl = Math.max(0, RC.sl - dt);
  RC.iv = Math.max(0, RC.iv - dt);
  /* 海へ落ちた */
  if (p.y < 9) return raceBack();
  const hi = p.y - S.y;
  /* 向こう岸の縁にひっかかりそうなら、よじ登る */
  if (!me.ground && hi < 1 && hi > -20 && Math.abs(o) < S.w + 2 && v.y < 38) {
    const q = SEA_S[(RC.i + 1) % n];
    if ((seaGap(S.u) && !seaGap(q.u)) || (!seaGap(S.u) && seaGap(SEA_S[(RC.i + n - 1) % n].u))) v.y = 38;
  }
  if (me.ground || (hi > -1 && hi < 9)) {
    for (const [a, b] of SEA.pad)
      if (Math.abs(u - a - 0.035) < 0.07 && Math.abs(o - b) < 13 && RC.rb < RACE.padT - 0.3) {
        RC.rb = RACE.padT;
        fovK = 1.32;
        bump(0.5);
        SMP.play('jet', 1, 1.4, 0.6);
        tone('sine', 420, 1300, 0.3, 0.2);
        hiss('bandpass', 500, 3600, 0.5, 0.4);
      }
    for (const a of SEA.jump)
      if (Math.abs(u - a - 0.03) < 0.075 && v.y < RACE.up - 14) {
        v.y = RACE.up;
        me.ground = false;
        me.held = true;
        RC.rb = 0.75;
        fovK = 1.25;
        bump(0.6);
        SMP.play('jet', 1, 0.9, 0.7);
        tone('sine', 200, 900, 0.4, 0.25);
      }
  }
  /* 加速中: 走路の向きへ押し続ける。後ろを向いて走っている間は効かない */
  if (RC.rb > 0) {
    RC.rb -= dt;
    const a = v.x * S.tx + v.z * S.tz,
      t = lerp(RACE.tune.boost, RACE.pad, clamp(RC.rb / 0.6, 0, 1));
    if (a > 5 && a < t && RC.sl <= 0) {
      const k = Math.min(t - a, 520 * dt);
      v.x += S.tx * k;
      v.z += S.tz * k;
    }
    if (R() < dt * 90)
      emit(
        puffs,
        tmp.set(p.x, p.y + 6, p.z).add(rv(5)),
        V(-v.x * 0.25, 3, -v.z * 0.25),
        0.35,
        1.1,
        0.5,
        '#d8fbff',
        '#48c8ff',
        0,
        1
      );
  }
  if (RC.sl > 0) {
    const h = Math.hypot(v.x, v.z);
    if (h > RACE.crawl) {
      const k = damp(h, RACE.crawl, 9, dt) / h;
      v.x *= k;
      v.z *= k;
    }
  }
  if (!(RC.iv > 0)) raceBump(p, v, S);
}
/* 最後に通った門から走り直す */
function raceBack() {
  const G = SEA.gate,
    q = seaAt(G[((ref.lap[ME()] | 0) + G.length - 1) % G.length]),
    p = me.pos;
  for (let i = 0; i < 40; i++)
    emit(
      puffs,
      V(p.x, 2, p.z),
      V((R() - 0.5) * 50, 30 + R() * 60, (R() - 0.5) * 50),
      0.9,
      2,
      1.6,
      '#ffffff',
      '#9fe0ea',
      70,
      1
    );
  hiss('lowpass', 1600, 200, 0.7, 0.8);
  p.set(q.x, q.y, q.z);
  /* 止まった状態からでなく、軽く走り出した所から */
  me.vel.set(q.tx * 70, 0, q.tz * 70);
  me.yaw = me.face = q.yaw;
  me.pitch = -0.05;
  Object.assign(me, { gauge: 100, over: false, mel: null, wr: null, wire: null, fall: false, stun: 0, ground: true });
  RC.i = seaIdx(p);
  RC.rb = RC.sl = 0;
  RC.iv = 1;
  camPos.set(p.x - q.tx * 20, p.y + 18.5, p.z - q.tz * 20);
  flashMsg = '門から再開';
  flashT = performance.now() - 200;
}
/* 動く仕掛けの場所。t=秒 */
function obAt(o, t) {
  const q = o.q;
  if (o.t === 'r') {
    o.p.set(q.x, q.y + 5, q.z);
    o.yaw = q.yaw + t * 1.35 * o.s + o.h * 6;
    return;
  }
  const f = (t * (o.t === 'p' ? 0.4 : 0.46) + o.h) % 1,
    k = f < 0.1 ? f / 0.1 : f < 0.42 ? 1 : f < 0.66 ? 1 - (f - 0.42) / 0.24 : 0;
  if (o.t === 'p') {
    const c = o.s * (q.w + o.half[0] + 4 - (o.half[0] * 2 + 4) * k * k);
    o.p.set(q.x + q.nx * c, q.y + 11, q.z + q.nz * c);
  } else o.p.set(q.x, q.y + 13.2 + 34 * (1 - k * k), q.z);
  o.k = k;
}
function raceBump(p, v, S) {
  for (const o of WORLD.sea.ob) {
    const dx = p.x - o.p.x,
      dz = p.z - o.p.z;
    if (dx * dx + dz * dz > 2600 || Math.abs(p.y + 8.5 - o.p.y) > 30) continue;
    const c = Math.cos(o.yaw),
      s = Math.sin(o.yaw),
      x = dx * c - dz * s,
      z = dx * s + dz * c,
      y = p.y + 8.5 - o.p.y,
      [a, b, e] = o.half,
      X = a + 4.5 - Math.abs(x),
      Y = b + 8 - Math.abs(y),
      Z = e + 4.5 - Math.abs(z);
    if (X <= 0 || Y <= 0 || Z <= 0) continue;
    if (y > 0 && Y < 5) {
      /* 上に乗りかけた: 軽く弾んで越える */
      p.y += Y;
      v.y = Math.max(v.y, 26);
      continue;
    }
    let nx, nz;
    if (o.t === 'd' && y < 0) {
      nx = -S.tx;
      nz = -S.tz;
    } else {
      const lx = X < Z ? Math.sign(x) || 1 : 0,
        lz = X < Z ? 0 : Math.sign(z) || 1,
        m = Math.min(X, Z);
      nx = lx * c + lz * s;
      nz = -lx * s + lz * c;
      p.x += nx * m;
      p.z += nz * m;
    }
    v.set(nx * 78 + v.x * 0.15, 24, nz * 78 + v.z * 0.15);
    me.ground = false;
    me.wr = null;
    RC.sl = 0.45;
    RC.rb = 0;
    RC.iv = 0.6;
    bump(1.6);
    stop = 0.06;
    SMP.play('clash', 1, 0.8);
    SMP.play('big', 0.5);
    for (let i = 0; i < 22; i++)
      emit(bits, V(p.x - nx * 5, p.y + 9, p.z - nz * 5), rv(70), 0.5, 0.9, 0, '#fff', '#ffb43c', 40);
    return;
  }
}
/* 当たりの箱は多いので、近くの物だけを使う */
function seaNear() {
  if (mapId !== 'sea' || Math.abs(RC.near - RC.i) < 6) return;
  RC.near = RC.i;
  const p = me.pos,
    L = 360;
  solids.length = 0;
  for (const b of WORLD.sea.solids)
    if (b.x1 > p.x - L && b.x0 < p.x + L && b.z1 > p.z - L && b.z0 < p.z + L) solids.push(b);
}
onMap.push(() => {
  RC.near = -99;
});
/* ----- COM: 走路に沿って走る。仕掛けでは時々つまずき、離されると少し急ぐ ----- */
function raceCom(dt) {
  const f = ri,
    b = COM,
    N = SEA_S.length,
    U = SEA.P.length;
  f.mech = b.mech;
  f.wep = (MECHS[b.mech] || {}).gun || 'rifle';
  if (ref.life[1] !== b.life) {
    b.life = ref.life[1];
    b.p.set(...ref.at[1].slice(0, 3).map(v => num(v)));
    RC.ci = seaIdx(b.p);
    RC.ln = 14;
    RC.v = RC.cs = 0;
  }
  if (!f.alive) return;
  const go = ref.phase === 'fight',
    G = gateI(),
    a0 = seaAt((RC.ci / N) * U),
    q0 = SEA_S[Math.floor(RC.ci) % N],
    u = q0.u,
    gap = raceProg(0, RC.i) - raceProg(1, Math.floor(RC.ci)),
    fast = SEA.pad.some(([p]) => u > p && u < p + 0.6) ? 1.22 : 1,
    top = RACE.com[b.lv] * clamp(1 + gap * 0.05, 0.86, 1.16) * fast * (ref.ox && ref.ox[1] > 0 ? 1.15 : 1);
  RC.cs = Math.max(0, RC.cs - dt);
  RC.v = damp(RC.v, go ? (RC.cs > 0 ? RACE.crawl : top) : 0, RC.cs > 0 ? 8 : 1.7, dt);
  if (go)
    for (const o of WORLD.sea.ob)
      if (o.saw !== ref.lap[1] && Math.abs(o.q.i - RC.ci) < 1.2) {
        o.saw = ref.lap[1];
        if (R() < 0.34 - b.lv * 0.08) RC.cs = 0.5;
      }
  /* 横の場所: ゆるく左右に振れ、コンテナがあれば空いている側へ */
  const wl = u > 10.18 && u < 11.3;
  let ln = Math.sin(RC.ci * 0.045 + b.lv) * a0.w * 0.42;
  for (const [c, o] of SEA.box) if (c > u - 0.08 && c < u + 0.3 && Math.abs(ln - o) < 15) ln = o + (o > 0 ? -17 : 17);
  if (wl) ln = a0.w - 5;
  RC.ln = damp(RC.ln, ln, wl ? 5 : 2.4, dt);
  RC.ci = (RC.ci + (RC.v * dt) / (SEA.len / N)) % N;
  const i = Math.floor(RC.ci),
    A = SEA_S[i],
    B = SEA_S[(i + 1) % N],
    k = RC.ci - i,
    x = lerp(A.x, B.x, k) + lerp(A.nx, B.nx, k) * RC.ln,
    z = lerp(A.z, B.z, k) + lerp(A.nz, B.nz, k) * RC.ln,
    hop = SEA.gap.find(([p, r]) => A.u > p - 0.06 && A.u < r + 0.06);
  let y = lerp(A.y, B.y, k);
  const h = hop ? clamp((A.u + (B.u > A.u ? (B.u - A.u) * k : 0) - hop[0] + 0.06) / (hop[1] - hop[0] + 0.12), 0, 1) : 0;
  y += wl ? 7 : hop ? Math.sin(h * PI) * 19 : 0;
  tmp.set(x, y, z);
  f.vel.copy(tmp).sub(b.p).divideScalar(Math.max(dt, 0.001)).clampLength(0, 210);
  b.p.copy(tmp);
  f.np.copy(b.p);
  f.pos.copy(b.p);
  const yw = Math.atan2(-A.tx, -A.tz);
  f.nyaw = f.yaw += Math.atan2(Math.sin(yw - f.yaw), Math.cos(yw - f.yaw)) * Math.min(1, 7 * dt);
  f.pitch = 0;
  f.wr = wl ? { n: V(-A.nx, 0, -A.nz) } : null;
  f.boost = go && !wl;
  f.jet = !!hop && h < 0.5;
  f.ground = !hop && !wl;
  net.last = performance.now();
  const g = G[ref.lap[1] % G.length];
  if (go && (RC.ci - g + N) % N < 12) racePass(1, ref.lap[1]);
  if (go && ref.od[1] >= 100) odUse(1);
  /* たまに、すぐ前を行く相手を撃つ */
  if (go && gap > 0 && gap < 0.8 && !me.dead && R() < dt * (0.35 + b.lv * 0.25)) {
    const e = V(f.pos.x, f.pos.y + 12, f.pos.z),
      q = V(me.pos.x, me.pos.y + 9, me.pos.z).sub(e),
      m = q.length();
    if (m < 200 && cast(e, q.normalize(), m) > m - 6) {
      f.recoil = 1;
      shoot(op, f.wep, V(me.pos.x, me.pos.y + 9, me.pos.z), true, 0, false);
      if (R() < 0.6) raceHit(0, 8, q);
    }
  }
}
/* ----- 見た目: 次の門(黄)と、その次の門(白)が光る ----- */
const GAT = [0, 1].map(i => {
  const L = [
      [0.06, 1, 0.5, -1, 0.5, 0],
      [0.06, 1, 0.5, 1, 0.5, 0],
      [2.06, 0.05, 0.5, 0, 1, 0]
    ].map(q => [...q, '#ffffff']),
    o = new T.Mesh(
      boxes(L),
      new T.MeshBasicMaterial({
        color: i ? '#f4efe4' : '#ffc93c',
        transparent: true,
        opacity: i ? 0.35 : 0.95,
        fog: false
      })
    );
  o.visible = false;
  scene.add(o);
  return o;
});
let gateSent = -1;
function raceDraw(dt) {
  const on = racing() && mapId === 'sea' && Array.isArray(ref.gates) && ['count', 'fight', 'over'].includes(ref.phase),
    a = ME();
  for (const o of GAT) o.visible = on && ref.phase !== 'over';
  if (mapId === 'sea') {
    const w = WORLD.sea;
    if (!on || ref.phase === 'count') {
      RC.i = seaIdx(me.pos);
      RC.t = 0;
      RC.rb = RC.sl = RC.iv = 0;
      RC.lap0 = performance.now();
      RC.hurt = [0, 0];
      RC.ok = [0, 0];
      for (const o of w.ob) o.saw = -1;
    }
    RC.t += dt;
    w.sea.offset.set(RC.t * 0.006, RC.t * 0.004);
    for (const o of w.ob) {
      const k0 = o.k;
      obAt(o, RC.t);
      o.g.position.copy(o.p);
      o.g.rotation.y = o.yaw;
      /* 出きった瞬間の、重い音 */
      if (on && o.k === 1 && k0 < 1 && k0 >= 0) from(o.p, 260, v => SMP.play('door', v * 0.9, 0.8));
    }
    seaNear();
  }
  if (!on || ref.phase === 'over') {
    gateSent = -1;
    return;
  }
  const G = ref.gates,
    n = ref.lap[a] | 0;
  GAT.forEach((o, i) => {
    const q = seaAt(SEA.gate[(n + i) % G.length]);
    o.position.set(q.x, q.y, q.z);
    o.rotation.y = q.yaw;
    o.scale.set(q.w - 1, 33, 1.6);
    if (n + i >= G.length * MODES.race.laps) o.visible = false;
  });
  if (ref.phase !== 'fight' || me.dead) return;
  const q = seaAt(SEA.gate[n % G.length]),
    al = (me.pos.x - q.x) * q.tx + (me.pos.z - q.z) * q.tz,
    o = (me.pos.x - q.x) * q.nx + (me.pos.z - q.z) * q.nz;
  if (al > -2 && al < 40 && Math.abs(o) < q.w + 14 && gateSent !== n) {
    gateSent = n;
    wave(V(q.x, q.y + 14, q.z), 30, '#ffe08a');
    tone('sine', 700 + (n % 6) * 60, 1100 + (n % 6) * 60, 0.14, 0.18);
    me.gauge = Math.min(100, me.gauge + 30);
    if ((n + 1) % G.length === 0) {
      const t = performance.now(),
        s = ((t - RC.lap0) / 1000).toFixed(1);
      RC.lap0 = t;
      flashMsg = n + 1 === G.length * (MODES.race.laps - 1) ? `最後の1周!\n${s}秒` : `${s}秒`;
      flashT = t + 700;
    }
    if (net.host) racePass(0, n);
    else send({ t: 'gp', i: n });
  } else if (gateSent > n) gateSent = -1;
}
/* 順位と周回 */
function raceScore(a) {
  const n = SEA.gate.length,
    L = MODES.race.laps,
    x = raceProg(a, RC.i),
    y = raceProg(1 - a, COM.on ? Math.floor(RC.ci) : (RC.oi = seaIdx(ri.pos, RC.oi === undefined ? -1 : RC.oi)));
  return [
    `<b class="sn">${x >= y ? 1 : 2}</b>位`,
    `<b class="sn">${Math.min(L, ((ref.lap[a] / n) | 0) + 1)}</b>/${L}周`
  ];
}
/* 向こうの部屋主に届く前に負けた時などの、やり直し */
setInterval(() => {
  if (net.on && ref.mode === 'race' && gateSent === (ref.lap && ref.lap[ME()])) gateSent = -1;
}, 1500);
