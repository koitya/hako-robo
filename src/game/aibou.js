/* ===== 割符の C: 分離と相棒 =====
   真ん中から左右に割れて2機になる。白い側(wariL)は今の武器のまま自分が、黒い側(wariR)は相棒として勝手に動き、割符の初期武器(片割れピストル)で撃つ。弱くて単純で、敵が見えたら突っ込み、近くで回りながら撃つ。
   分離は PTN.stay 秒まで。過ぎると相棒は撃つのをやめて戻り、自動で合体する。
   分離中の C は、離れていれば呼び寄せ、近くにいれば合体。耐久は半分ずつに分かれ、相棒が倒されたら、そのラウンドは1機のまま。
   相棒の動きと射撃は持ち主の画面で計算して送る。耐久(ref.pt)は部屋主が持つ。AB[0]=自分の相棒 AB[1]=相手の相棒 */
const PTN = {
  split: 1.75,
  merge: 0.55,
  near: 24,
  call: 7,
  cool: 12,
  /* 分離していられる時間と、帰り道で引っかかった時に待つ時間(秒) */
  stay: 20,
  wait: 4,
  walk: 50,
  fast: 112,
  react: 0.5,
  rush: 84,
  close: 36,
  leash: 170,
  dmg: 0.5,
  rate: 0.85,
  err: 0.015,
  /* ガチョンと外れる時刻(秒)と、その時の開き。毎回、行き過ぎてから少し引き戻される */
  at: [0.3, 0.66, 1.06, 1.46],
  gap: [0.8, 2.1, 4, 8.5]
};
const AB = [0, 1].map(() => ({ B: null, f: null, z: 0, call: 0, mg: 0, so: 0, st: 0, on: 0 }));
const abRef = i => (i ? 1 - ME() : ME()),
  abOwn = i => (i ? ri : me),
  abBody = i => (i ? op : my),
  abLocal = i => !i || COM.on;
function ptnBot(i) {
  const q = AB[i];
  if (q.B) return q.B;
  q.B = i
    ? makeBot('#e9dcc9', '#e8662a', '#5b3a8c', '#3b3140', '#857b86', '#ff5038', '#ffb070', 1)
    : makeBot('#f4ead8', '#1f8a86', '#ffc83d', '#39415a', '#7d8499', '#aefff2', '#7ffff0', 0);
  q.B.setMech('wariR');
  q.B.mech = 'wariR';
  q.B.root.visible = false;
  abBody(i).ready('wariL');
  return q.B;
}
function ptnOn(i) {
  const q = AB[i],
    m = abOwn(i),
    B = ptnBot(i);
  if (q.f) ptnOff(i);
  B.ink('wariR');
  Object.assign(q, { z: 0, call: 0, mg: 0, so: 0, st: 0, on: 0 });
  q.f = {
    decoy: true,
    ptn: true,
    own: !i,
    o: B.root,
    pos: m.pos.clone(),
    base: m.pos.clone(),
    np: m.pos.clone(),
    vel: V(),
    yaw: m.yaw,
    pitch: 0,
    face: m.face,
    legYaw: m.legYaw || 0,
    walk: m.walk || 0,
    crouch: 0,
    recoil: 0,
    lx: 0,
    mel: null,
    rel: 0,
    ground: m.ground,
    wep: MECHS.wari.gun,
    mech: 'wariR',
    cloak: 0,
    rage: 0,
    ads: 0,
    guard: false,
    stun: 0,
    thr: 0,
    sw: 0,
    boost: false,
    jet: false,
    hp: 100,
    hit: 0,
    alive: true,
    /* 分離の進み具合(秒) */
    sp: 0,
    see: 0,
    cool: 0.6,
    burst: 0.8,
    hop: 0,
    blk: 0,
    sd: 1,
    side: R() < 0.5 ? -1 : 1,
    eo: V(),
    et: 0,
    tt: 0,
    tg: null
  };
  B.root.visible = true;
  if (i) foes.push(q.f);
}
function ptnOff(i, die) {
  const q = AB[i],
    f = q.f;
  if (!f) return;
  f.alive = false;
  q.f = null;
  q.B.root.visible = false;
  const k = foes.indexOf(f);
  if (k >= 0) foes.splice(k, 1);
  if (die) explode(f.pos.clone(), false);
}
/* ----- 部屋主の計算 ----- */
function ptnRef(j, k) {
  if (ref.phase !== 'fight' || !ref.alive[j] || !(MECHS[ref.mech[j]] || {}).wari) return;
  const b = barOf(ref.mech[j]),
    m = MECHS[ref.mech[j]].hp - b;
  if (k === 's' && !ref.sp[j]) {
    ref.sp[j] = 1;
    ref.pm[j] = Math.round((m + b) / 2);
    ref.pt[j] = (ref.hp[j] + ref.bar[j]) / 2;
    ref.max[j] = Math.round(m / 2);
    ref.bmax[j] = Math.round(b / 2);
    ref.hp[j] = Math.min(ref.max[j], Math.max(1, ref.hp[j] / 2));
    ref.bar[j] = Math.min(ref.bmax[j], ref.bar[j] / 2);
  } else if (k === 'm' && ref.sp[j] === 1) {
    ref.sp[j] = 0;
    ref.max[j] = m;
    ref.bmax[j] = b;
    ref.hp[j] = Math.min(m, ref.hp[j] + ref.pt[j] * 0.6);
    ref.bar[j] = Math.min(b, ref.bar[j] + ref.pt[j] * 0.4);
    ref.pt[j] = 0;
  } else return;
  share();
}
const ptnAsk = k => {
  if (!net.on) return;
  if (net.host) ptnRef(0, k);
  else send({ t: 'ps', k });
};
function ptnDmg(j, a) {
  if (ref.phase !== 'fight' || !(ref.pt[j] > 0) || !(a > 0)) return;
  ref.pt[j] = Math.max(0, ref.pt[j] - a);
  if (!ref.pt[j]) ref.sp[j] = 2;
  share({ to: j, pd: ref.pt[j] ? 1 : 2 });
}
function ptnHurt(e, mine) {
  const q = AB[mine ? 0 : 1];
  if (q.f) q.f.hit = 0.09;
  if (e.pd !== 2) return;
  ptnOff(mine ? 0 : 1, true);
  flashMsg = mine ? '相棒がやられた!' : '片割れを倒した!';
  flashT = performance.now();
  if (!mine) hitT = 0.35;
}
/* 自分の攻撃が、相手の相棒に当たった。同じコマの分はまとめて申告する */
let ptnAcc = 0;
function ptnClaim(a) {
  ptnAcc += a;
}
function ptnFlush() {
  if (!ptnAcc) return;
  const a = Math.min(90, ptnAcc);
  ptnAcc = 0;
  if (net.host) ptnDmg(1, a);
  else send({ t: 'hp', a: Math.round(a * 10) / 10 });
}
/* ----- 操作 ----- */
function ptnSkill(dt, lk) {
  const M = MECHS[me.mech],
    q = AB[0],
    f = q.f,
    c = !!key.KeyC,
    hit = c && !me.kw && !lk;
  me.kw = c;
  me.spc = Math.max(0, (me.spc || 0) - dt);
  if (me.spt > 0) {
    me.spt = me.dead ? 0 : Math.max(0, me.spt - dt);
    me.vel.x *= Math.exp(-9 * dt);
    me.vel.z *= Math.exp(-9 * dt);
    return;
  }
  if (!M.wari && !M.wa) return;
  if (M.wari) {
    if (!hit) return;
    if (me.spc > 0 || me.mel || me.stun > 0 || (net.on && ref.sp[ME()]))
      return void tone('square', 200, 150, 0.1, 0.12);
    me.mech = 'wariL';
    me.spt = PTN.split;
    me.guard = false;
    ptnOn(0);
    ptnAsk('s');
    return;
  }
  if (!f || !hit || q.mg > 0) return;
  if (f.pos.distanceTo(me.pos) < PTN.near) {
    ptnJoin(0);
    return;
  }
  q.call = PTN.call;
  flashMsg = '相棒、こっちへ!';
  flashT = performance.now();
  tone('sine', 1500, 2200, 0.09, 0.18);
  setTimeout(() => tone('sine', 1500, 2600, 0.12, 0.18), 120);
}
function ptnJoin(i) {
  const q = AB[i];
  q.mg = PTN.merge;
  q.mp = q.f.pos.clone();
  if (!i) tone('sine', 300, 900, PTN.merge, 0.2);
}
/* 時間切れ: 相棒が戻ってきて、近くまで来たら合体する */
function ptnTime(i, dt) {
  const q = AB[i],
    was = q.on < PTN.stay;
  q.on += dt;
  if (q.on < PTN.stay) return;
  if (was) {
    q.f.tg = null;
    if (!i) {
      flashMsg = '時間切れ! 相棒が戻ってくる';
      flashT = performance.now();
      tone('sine', 1500, 900, 0.2, 0.18);
    }
  }
  q.call = 1;
  if (q.f.pos.distanceTo(abOwn(i).pos) < PTN.near || q.on > PTN.stay + PTN.wait) ptnJoin(i);
}
function ptnMerged(i) {
  ptnOff(i);
  if (i) {
    COM.mech = ri.mech = 'wari';
    COM.ptc = PTN.cool;
    ptnRef(1, 'm');
    return;
  }
  me.mech = 'wari';
  me.spc = PTN.cool;
  ptnAsk('m');
}
/* 画面の下の表示: [残りの割合, 色, 文] */
function ptnHud(M) {
  const f = AB[0].f,
    j = ME(),
    k = net.on ? clamp(num(ref.pt[j], 500) / (num(ref.pm[j], 500) || 1), 0, 1) : 1;
  if (me.spt > 0) return [1 - me.spt / PTN.split, 'on f', '分離中…'];
  if (M.wari)
    return me.spc > 0
      ? [1 - me.spc / PTN.cool, 'no f', '分離 あと' + Math.ceil(me.spc) + '秒']
      : [1, 'f', 'C 分離 使える'];
  if (!f) return [0, 'no f', '相棒なし'];
  const d = Math.round(f.pos.distanceTo(me.pos)),
    s = Math.ceil(PTN.stay - AB[0].on),
    t = '相棒 ' + Math.ceil(k * 100) + '%  ' + (s > 0 ? 'あと' + s + '秒  ' : '');
  return [
    k,
    d < PTN.near ? 'on f' : 'f',
    t + (d < PTN.near ? 'C 合体' : AB[0].call > 0 ? '戻ってくる ' + d + 'm' : 'C 呼ぶ ' + d + 'm')
  ];
}
/* ----- 相棒の考え方 ----- */
const abD = V(),
  abE = V(),
  abR = V(),
  abZ = V();
const abClear = (p, x, z, l) =>
  cast(abE.set(p.x, p.y + 5, p.z), abR.set(x, 0, z), l) >= l &&
  cast(abE.set(p.x, p.y + 13, p.z), abR.set(x, 0, z), l) >= l;
/* 行きたい向きがふさがっていたら、少しずつ横へ振って、空いている向きを探す */
function abSteer(f, x, z) {
  const a = Math.atan2(x, z);
  for (const o of [0, 0.55, -0.55, 1.1, -1.1, 1.7, -1.7, 2.5]) {
    const t = a + o * f.sd,
      sx = Math.sin(t),
      sz = Math.cos(t);
    if (abClear(f.pos, sx, sz, 15)) return [sx, sz, Math.abs(o)];
  }
  return [x, z, 3];
}
function ptnThink(i, dt) {
  const q = AB[i],
    f = q.f,
    m = abOwn(i),
    p = f.pos,
    v = f.vel,
    eye = V(p.x, p.y + 12, p.z);
  f.cool -= dt;
  f.hit -= dt;
  f.tt -= dt;
  q.call = Math.max(0, q.call - dt);
  q.z = Math.max(0, q.z - dt);
  if (q.z > 0) empSpark(f, dt, 40);
  /* 狙う相手: 見えている中で一番近い敵 */
  const list = i ? [me, AB[0].f].filter(e => e && !e.dead) : foes.filter(e => e.alive),
    vis = e => {
      if (e.cloak > 0.35 || smoky(eye, e.pos)) return false;
      const d = abD.set(e.pos.x, e.pos.y + 9, e.pos.z).sub(eye),
        l = d.length();
      return l < 330 && cast(eye, d.divideScalar(l || 1), l) > l - 6;
    };
  if (f.tt <= 0) {
    f.tt = 0.2;
    f.tg =
      q.z > 0 || q.on >= PTN.stay
        ? null
        : list.filter(vis).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0] || null;
  }
  const e = f.tg && (f.tg === me ? !me.dead : f.tg.alive) ? f.tg : null;
  f.see = e ? f.see + dt : 0;
  /* 行き先: 呼ばれたら持ち主へ。敵が見えていれば、持ち主と違う角度から撃てる所へ。何もなければ持ち主のそば */
  const g = abD,
    own = p.distanceTo(m.pos);
  let fast = false,
    rush = false;
  if (q.call > 0) {
    g.copy(m.pos);
    fast = true;
    if (own < PTN.near * 0.7) q.call = 0;
  } else if (e) {
    /* 真っすぐ詰めて、近づいたら相手のまわりを回りながら撃つ。隠れはしない。持ち主から離れすぎたら戻る */
    const l = p.distanceTo(e.pos);
    if (own > PTN.leash) {
      g.copy(m.pos);
      fast = true;
    } else if (l > PTN.close) g.copy(e.pos);
    else {
      const a = Math.atan2(p.x - e.pos.x, p.z - e.pos.z) + f.side * 0.9;
      g.set(e.pos.x + Math.sin(a) * PTN.close * 0.8, e.pos.y, e.pos.z + Math.cos(a) * PTN.close * 0.8);
      if (R() < dt * 0.5) f.side *= -1;
    }
    rush = true;
  } else {
    g.set(
      m.pos.x + Math.cos(m.yaw) * 13 + Math.sin(m.yaw) * 7,
      m.pos.y,
      m.pos.z - Math.sin(m.yaw) * 13 + Math.cos(m.yaw) * 7
    );
    fast = own > 55;
  }
  let dx = g.x - p.x,
    dz = g.z - p.z;
  const far = Math.hypot(dx, dz),
    up = g.y - p.y,
    mv = far > (rush ? 11 : 5) && !(q.z > 0),
    /* 引き離されるほど速く追いかける */
    sp = fast ? PTN.fast * clamp(own / 90, 1, 1.45) : rush ? PTN.rush : PTN.walk;
  dx /= far || 1;
  dz /= far || 1;
  if (MP.zero) {
    /* 宇宙空間: まっすぐ向かい、ふさがっていたら上へよける */
    const d = abR.set(g.x - p.x, up, g.z - p.z),
      l = d.length() || 1;
    d.divideScalar(l);
    if (cast(eye, d, 22) < 22) d.y += 1.2;
    d.normalize().multiplyScalar(l > 9 && !(q.z > 0) ? sp : 0);
    v.lerp(d, 1 - Math.exp(-3 * dt));
    zeroMove(p, v, dt, false);
    f.ground = false;
    f.jet = l > 9;
  } else {
    let o = 0;
    if (mv) [dx, dz, o] = abSteer(f, dx, dz);
    /* 遠回りが続くか、進めていないなら、飛び越える */
    f.blk = clamp(f.blk + (mv && (o > 0.9 || Math.hypot(v.x, v.z) < 9) ? dt : -dt * 1.5), 0, 3);
    if (f.blk > (fast ? 0.45 : 1.1)) {
      f.hop = 1.7;
      f.blk = 0;
      if (o > 0.9) f.sd *= -1;
    }
    f.hop = Math.max(0, f.hop - dt);
    const rise = !(q.z > 0) && (f.hop > 0 || (up > 9 && far < 60) || (up > 30 && fast)),
      k = f.ground ? 7 : 2.6,
      s = mv ? sp * (rise && up > 9 ? 0.55 : 1) : 0;
    v.x = damp(v.x, dx * s, k, dt);
    v.z = damp(v.z, dz * s, k, dt);
    f.jet = rise;
    if (rise) v.y = damp(v.y, 40, 5, dt);
    else v.y -= TUNE.gravity * dt;
    const wasG = f.ground,
      py = p.y;
    slideOff(f, p, v, dt, f.ground);
    unstick(p, 4, 17);
    p.x = clamp(p.x + v.x * dt, -LIM, LIM);
    if (walls(p, 'x', 4, 17, v)) v.x *= 0.1;
    p.z = clamp(p.z + v.z * dt, -LIM, LIM);
    if (walls(p, 'z', 4, 17, v)) v.z *= 0.1;
    p.y = Math.min(MP.cap, p.y + v.y * dt);
    const c = ceilAt(p, py, 4, 17);
    if (p.y > c - 17.1) {
      p.y = c - 17.1;
      v.y = Math.min(v.y, 0);
      f.hop = 0;
    }
    const fl = floorAt(p.x, p.z, py);
    f.ground = p.y <= fl || (wasG && v.y <= 0 && p.y - fl < 1.5);
    if (f.ground) {
      p.y = fl;
      v.y = 0;
    }
  }
  f.boost = mv && (fast || rush || (!f.ground && !f.jet));
  /* 向きと射撃 */
  let ty = Math.hypot(v.x, v.z) > 8 ? Math.atan2(-v.x, -v.z) : f.yaw,
    tp = 0;
  const wp = WEAPONS[f.wep];
  if (e) {
    const d = e.pos.distanceTo(p),
      t = Math.min(0.8, d / wp.speed) * 0.8,
      ev = e.vel || abZ,
      a = V(e.pos.x + ev.x * t, e.pos.y + 9 + ev.y * t * 0.6, e.pos.z + ev.z * t);
    f.et -= dt;
    if (f.et <= 0) {
      f.et = 0.35;
      f.eo
        .copy(rv(1))
        .normalize()
        .multiplyScalar((1.2 + d * PTN.err) * (e.boost ? 1.3 : 1));
    }
    a.add(f.eo);
    ty = Math.atan2(p.x - a.x, p.z - a.z);
    tp = Math.asin(clamp((a.y - eye.y) / (a.distanceTo(eye) || 1), -1, 1));
    if (f.see > PTN.react && f.cool <= 0 && d < wp.far && !(m.spt > 0)) {
      f.cool = PTN.rate;
      ptnFire(i, a, i ? PTN.dmg * CLV[COM.lv].dmg : PTN.dmg);
      if (!i && net.on && !COM.on) send({ t: 'pf', a: a.toArray().map(x => Math.round(x * 10) / 10) });
    }
  }
  const df = Math.atan2(Math.sin(ty - f.yaw), Math.cos(ty - f.yaw));
  f.yaw += clamp(df, -7 * dt, 7 * dt);
  f.pitch = damp(f.pitch, tp, 10, dt);
}
function ptnFire(i, a, mul) {
  const f = AB[i].f;
  if (!f) return;
  f.recoil = 1;
  shoot(AB[i].B, f.wep, a, !!i, mul, false);
  from(f.pos, 380, n => SND[f.wep](0.18 + n * 0.55));
}
/* ----- ガチョン、ガチョンと割れる動き ----- */
function ptnGap(t) {
  let n = 0;
  while (n < 4 && t >= PTN.at[n]) n++;
  const a = n ? PTN.gap[n - 1] : 0,
    b = n > 1 ? PTN.gap[n - 2] : 0,
    p = n ? t - PTN.at[n - 1] : 0,
    /* 次に外れるまで、力をためて震える */
    w = n < 4 ? clamp((t - (n ? PTN.at[n - 1] : 0) - 0.14) / 0.2, 0, 1) : 0,
    g = !n ? 0 : p < 0.06 ? lerp(b, a * 1.22, p / 0.06) : lerp(a * 1.22, a, Math.min(1, (p - 0.06) / 0.12));
  return { n, g, p, w };
}
function ptnClank(i, n) {
  const m = abOwn(i),
    last = n === 4;
  for (let k = 0; k < (last ? 34 : 16); k++)
    emit(
      bits,
      tmp.set(m.pos.x, m.pos.y + 4 + R() * 13, m.pos.z).add(rv(1.2)),
      rv(last ? 60 : 38),
      0.45,
      0.5 + R() * 0.5,
      0,
      '#ffffff',
      R() < 0.6 ? '#d8ff5a' : '#ffb43c',
      45
    );
  for (let k = 0; k < (last ? 5 : 2); k++)
    emit(puffs, tmp.set(m.pos.x, m.pos.y + 6 + R() * 9, m.pos.z), rv(22), 0.4, 0.55, 1.1, '#c9cfc4', '#6f7678', 0, 2.4);
  const s = v => {
    /* 重い金具が外れる音と、少し遅れてはまり直す音 */
    tone('square', 190 - n * 16, 46, 0.13, 0.42 * v);
    hiss('lowpass', 2600, 240, 0.16, 0.75 * v);
    tone('triangle', 1250 - n * 120, 420, 0.07, 0.2 * v);
    setTimeout(() => {
      tone('square', 330 - n * 20, 110, 0.07, 0.24 * v);
      hiss('bandpass', 3400, 1300, 0.06, 0.34 * v);
    }, 95);
    if (last) {
      tone('sawtooth', 230, 62, 0.6, 0.2 * v);
      tone('sine', 110, 34, 0.45, 0.5 * v);
    }
  };
  if (i) from(m.pos, 340, s);
  else {
    s(1);
    bump(last ? 1.1 : 0.55);
  }
}
function ptnTear(i, dt) {
  const q = AB[i],
    f = q.f,
    m = abOwn(i),
    BO = abBody(i),
    BP = q.B;
  f.sp += dt;
  const { n, g, p, w } = ptnGap(f.sp);
  while (q.st < n) ptnClank(i, ++q.st);
  if (w > 0 && R() < dt * 13) {
    const s = v => tone('sawtooth', 70 + R() * 50, 150 + R() * 90, 0.09, 0.07 * v);
    if (i) from(m.pos, 200, s);
    else s(1);
  }
  const a = m.face || 0,
    rx = Math.cos(a),
    rz = -Math.sin(a),
    j = Math.sin(f.sp * 88) * 0.09 * w,
    kick = n ? Math.exp(-8 * p) * Math.sin(p * 34) : 0;
  q.so = -g * 0.3 + j;
  f.face = m.face;
  f.legYaw = m.legYaw;
  f.yaw = m.yaw;
  f.ground = m.ground;
  f.pos.set(m.pos.x + rx * (g * 0.7 + j), m.pos.y, m.pos.z + rz * (g * 0.7 + j));
  f.vel.set(0, 0, 0);
  pose(BP, f, dt, false, 0, 0);
  /* 体を反らせ、頭を振り、割れ目を押さえてこらえる */
  const e = Math.min(1, f.sp / 0.18) * clamp((PTN.split - f.sp) / 0.2, 0, 1);
  for (const [B, s] of [
    [BO, -1],
    [BP, 1]
  ]) {
    if (!B.hips || !B.aL) continue;
    /* 次の姿勢の計算の前に、足した分を元へ戻す(積み重なって倒れないように) */
    B.wu = [
      ...(B.wu || []),
      ...[B.hips, B.torso, B.head, B.aL.u, B.aL.f, B.aR.u, B.aR.f].map(o => {
        const r = o.rotation.clone();
        return () => o.rotation.copy(r);
      })
    ];
    /* 両手で割れ目を押さえるので、その間は銃を出さない */
    for (const k in B.guns) for (const o of B.guns[k].o) o.visible = false;
    B.hips.rotation.z += -s * (0.07 * w + Math.min(0.2, g * 0.05) + kick * 0.24) * e;
    B.torso.rotation.x += (-0.2 + 0.12 * w - kick * 0.25) * e;
    B.torso.rotation.y += s * (0.16 + kick * 0.3) * e;
    B.head.rotation.x += (0.42 - Math.exp(-5 * p) * (n ? 0.95 : 0) + Math.sin(f.sp * 61 + s) * 0.05 * w) * e;
    B.head.rotation.z += s * (0.22 + kick * 0.4) * e;
    for (const [A, k] of [
      [B.aL, 1],
      [B.aR, -1]
    ]) {
      A.u.rotation.x = lerp(A.u.rotation.x, 0.55 + 0.2 * w + kick * 0.3, e * 0.85);
      A.u.rotation.z = lerp(A.u.rotation.z, k * 0.38, e * 0.85);
      A.f.rotation.x = lerp(A.f.rotation.x, 1.75 + Math.sin(f.sp * 70 + k) * 0.06 * w, e * 0.85);
    }
  }
}
function ptnDraw(dt) {
  ptnWarm();
  for (const i of [0, 1]) {
    const q = AB[i],
      m = abOwn(i),
      B = abBody(i);
    let f = q.f;
    if (!f) continue;
    const M = MECHS[m.mech] || {};
    if (i ? !ri.alive : me.dead) {
      ptnOff(i, true);
      continue;
    }
    if (!M.wa) {
      ptnOff(i);
      continue;
    }
    if (f.sp < PTN.split) ptnTear(i, dt);
    else {
      q.so = damp(q.so, 0, 9, dt);
      if (q.mg > 0) {
        /* 合体: 引き寄せられて、ガチョンとはまる */
        q.mg -= dt;
        const u = clamp(1 - q.mg / PTN.merge, 0, 1);
        f.pos.copy(q.mp).lerp(m.pos, u * u);
        f.yaw = f.face = m.face;
        f.vel.set(0, 0, 0);
        if (q.mg <= 0) {
          ptnClank(i, 2);
          if (abLocal(i)) ptnMerged(i);
          else ptnOff(i);
          continue;
        }
      } else if (abLocal(i)) {
        ptnThink(i, dt);
        ptnTime(i, dt);
      } else {
        if (f.np.distanceTo(f.pos) > 60) f.pos.copy(f.np);
        f.pos.lerp(f.np, 1 - Math.exp(-16 * dt));
        f.yaw += Math.atan2(Math.sin(f.ny - f.yaw), Math.cos(f.ny - f.yaw)) * (1 - Math.exp(-16 * dt)) || 0;
      }
      const s = Math.hypot(f.vel.x, f.vel.z),
        go = s > 6;
      pose(
        q.B,
        f,
        dt,
        go,
        go ? (f.vel.x * Math.cos(f.yaw) - f.vel.z * Math.sin(f.yaw)) / s : 0,
        go ? (-f.vel.x * Math.sin(f.yaw) - f.vel.z * Math.cos(f.yaw)) / s : 0
      );
      q.B.jets.forEach(o => (o.visible = f.jet || f.boost));
    }
    if (Math.abs(q.so) > 0.01) {
      const a = m.face || 0;
      B.root.position.x += Math.cos(a) * q.so;
      B.root.position.z -= Math.sin(a) * q.so;
    }
  }
}
/* 割符を使う人がいる時だけ、相棒の体を前もって組んでおく(割れた瞬間に画面が止まらないように) */
function ptnWarm() {
  if (MECHS[me.mech].wari && !AB[0].B) ptnBot(0);
  else if (net.on && (MECHS[ri.mech] || {}).wari && !AB[1].B) ptnBot(1);
}
/* ----- 通信 ----- */
const ptnOut = () => {
  const q = AB[0],
    f = q.f,
    r = v => Math.round(v * 100) / 100;
  return f
    ? [
        ...f.pos.toArray().map(r),
        r(f.yaw),
        r(f.pitch),
        (f.boost ? 1 : 0) | (f.jet ? 2 : 0) | (f.ground ? 4 : 0) | (q.mg > 0 ? 8 : 0),
        r(Math.min(9, f.sp)),
        r(f.vel.x),
        r(f.vel.z)
      ]
    : 0;
};
function ptnIn(a) {
  const q = AB[1];
  if (!Array.isArray(a) || !ri.alive || !(MECHS[ri.mech] || {}).wa) {
    if (q.f && !(q.mg > 0)) ptnOff(1);
    return;
  }
  const sp = num(a[6], 9);
  if (!q.f) {
    /* 倒した直後に遅れて届いた分では、作り直さない */
    if (ref.sp[1 - ME()] === 2 || !ref.alive[1 - ME()]) return;
    ptnOn(1);
    q.f.sp = sp;
    q.st = ptnGap(sp).n;
  }
  const f = q.f,
    b = a[5] | 0;
  vec(f.np, a);
  f.ny = num(a[3]);
  f.pitch = num(a[4], 1.6);
  f.boost = !!(b & 1);
  f.jet = !!(b & 2);
  if (f.sp >= PTN.split) f.ground = !!(b & 4);
  f.vel.set(num(a[7], 200), 0, num(a[8], 200));
  if (b & 8 && !(q.mg > 0)) {
    q.mg = PTN.merge;
    q.mp = f.pos.clone();
  }
}
