/* ===== COM機の群れ(3対3・バトロワ・協力) =====
   1対1の相手(ri)とは別に、何機でも置ける軽いCOM。考えるのも耐久も部屋主が持ち、位置を毎秒12回配る。
   体は形を間引いて軽くする。弾は光の線で見せ、当たったかは距離と相手の速さから決める */
/* 一度に出せる数 */
const CMAX = 12;
const CRW = [],
  CPOOL = [],
  CMECH = [
    'std',
    'ace',
    'edge',
    'proto',
    'patrol',
    'grunt',
    'raid',
    'kishi',
    'belle',
    'tsubaki',
    'iwato',
    'tomosi',
    'kuwa'
  ],
  /* rate=撃つ間隔 d=1発 rng=得意な距離 acc=当たりやすさ */
  CGUN = {
    rifle: { rate: 0.2, d: 4.2, rng: 120, acc: 0.62 },
    smg: { rate: 0.13, d: 3, rng: 60, acc: 0.6 },
    burst: { rate: 0.32, d: 7.5, rng: 130, acc: 0.6 },
    shotgun: { rate: 1, d: 22, rng: 38, acc: 0.72 },
    beam: { rate: 0.4, d: 9, rng: 160, acc: 0.6 },
    dmr: { rate: 0.75, d: 17, rng: 210, acc: 0.55 }
  };
const crewSpec = (team, i, hp) => [
  CMECH[(R() * CMECH.length) | 0],
  team,
  Object.keys(CGUN)[(R() * 6) | 0],
  hp,
  /* 群れが入れ替わったことを見分ける番号 */
  ((R() * 1e6) | 0) * 10 + i
];
/* 形を升目に寄せて、三角形を減らす */
function lite(g, z) {
  const P = g.attributes.position,
    I = g.index,
    n = I ? I.count : P.count,
    A = Object.keys(g.attributes),
    out = A.map(() => []),
    q = v => Math.round(v / z);
  for (let i = 0; i + 2 < n; i += 3) {
    const t = [0, 1, 2].map(e => (I ? I.getX(i + e) : i + e)),
      s = t.map(v => q(P.getX(v)) + ',' + q(P.getY(v)) + ',' + q(P.getZ(v)));
    if (s[0] === s[1] || s[1] === s[2] || s[0] === s[2]) continue;
    for (const v of t)
      A.forEach((k, j) => {
        const a = g.attributes[k];
        for (let c = 0; c < a.itemSize; c++) {
          const x = a.getComponent(v, c);
          out[j].push(k === 'position' ? q(x) * z : x);
        }
      });
  }
  const o = new T.BufferGeometry();
  A.forEach((k, j) => o.setAttribute(k, new T.Float32BufferAttribute(out[j], g.attributes[k].itemSize)));
  return o;
}
function crewBody(k, team, make) {
  let q = make ? null : CPOOL.find(c => !c.on && c.k === k && c.team === team);
  if (!q) {
    const B = makeBot(
      '#f4ead8',
      '#1f8a86',
      '#ffc83d',
      '#39415a',
      '#7d8499',
      team ? '#ff5038' : '#aefff2',
      '#7ffff0',
      team
    );
    B.setMech(k);
    B.mech = k;
    B.root.traverse(o => {
      if (!o.isMesh || !o.geometry.attributes.position || o.geometry.groups.length) return;
      o.castShadow = false;
      if (o.geometry.attributes.position.count > 500) o.geometry = lite(o.geometry, 0.34);
    });
    const c = mesh(new T.ConeGeometry(1.3, 2.4, 4).rotateX(PI), new T.MeshBasicMaterial({ color: '#ffc93c' }), false);
    scene.add(c);
    q = { B, k, team, c };
    CPOOL.push(q);
    if (make) {
      c.visible = false;
      return q;
    }
  }
  q.on = true;
  return q;
}
function crewNew() {
  for (const f of CRW) {
    f.q.on = false;
    f.q.B.root.visible = f.q.c.visible = false;
    const i = foes.indexOf(f);
    if (i >= 0) foes.splice(i, 1);
  }
  CRW.length = 0;
  crewK = '';
}
let crewK = '',
  crewT = 0;
/* ref.crew に合わせて、機体を並べる */
function crewSync() {
  const L = net.on && Array.isArray(ref.crew) && ['count', 'fight', 'over'].includes(ref.phase) ? ref.crew : [],
    k = JSON.stringify(L);
  if (k === crewK) return;
  const mine = teamOf(ME());
  /* 足りない機体は、秒読みの間に1コマ1機ずつ組む(全部まとめて組むと、始まりで固まる) */
  if (ref.phase === 'count') {
    const need = {};
    for (const c of L.slice(0, CMAX)) {
      const m = CMECH.includes(c[0]) ? c[0] : 'std',
        t = (c[1] | 0) === mine ? 0 : 1,
        n = (need[m + t] = (need[m + t] || 0) + 1);
      if (CPOOL.filter(q => q.k === m && q.team === t).length >= n) continue;
      crewBody(m, t, true).B.root.visible = false;
      return;
    }
  }
  crewNew();
  crewK = k;
  L.slice(0, CMAX).forEach((c, i) => {
    const mk = CMECH.includes(c[0]) ? c[0] : 'std',
      team = c[1] | 0,
      ally = team === mine,
      q = crewBody(mk, ally ? 0 : 1),
      s = net.host ? modeSpot(team, 150) || [0, 120, 0, 0] : [0, -500, 0, 0],
      hp = num(c[3], 500) || 80;
    const f = {
      bot: true,
      i,
      q,
      o: q.B.root,
      team,
      ally,
      gun: Object.hasOwn(CGUN, c[2]) ? c[2] : 'rifle',
      hp,
      max: hp,
      alive: true,
      pos: V(s[0], s[1], s[2]),
      np: V(s[0], s[1], s[2]),
      base: V(),
      vel: V(),
      yaw: s[3],
      ny: s[3],
      pitch: 0,
      face: s[3],
      legYaw: 0,
      walk: 0,
      crouch: 0,
      recoil: 0,
      lx: 0,
      mel: null,
      rel: 0,
      ground: true,
      mech: mk,
      cloak: 0,
      rage: 0,
      ads: 0,
      guard: false,
      stun: 0,
      thr: 0,
      sw: 0,
      boost: false,
      jet: false,
      hit: 0,
      cool: R(),
      tt: R(),
      see: 0,
      hop: 0,
      blk: 0,
      sd: 1,
      side: R() < 0.5 ? -1 : 1,
      dt: R() * 3,
      goal: null,
      tg: null
    };
    f.wep = f.gun;
    CRW.push(f);
    if (!ally) foes.push(f);
  });
  mscK = '';
}
/* ----- 考える(部屋主) ----- */
const cwA = V(),
  cwB = V(),
  cwE = V();
const crewList = f => [
  ...[0, 1].filter(j => ref.alive[j] && (f.team !== teamOf(j) || f.team > 9)).map(j => [me, ri][j]),
  ...CRW.filter(q => q !== f && q.alive && q.team !== f.team)
];
function crewSee(f, e) {
  if (e.cloak > 0.35 || smoky(cwE, e.pos)) return false;
  const d = cwA.set(e.pos.x, e.pos.y + 9, e.pos.z).sub(cwE),
    l = d.length();
  return l < 330 && cast(cwE, d.divideScalar(l || 1), l) > l - 6;
}
function crewThink(dt) {
  if (!CRW.length) return;
  for (const f of CRW) {
    if (!f.alive) continue;
    const p = f.pos,
      G = CGUN[f.gun];
    cwE.set(p.x, p.y + 12, p.z);
    f.cool -= dt;
    f.tt -= dt;
    f.dt -= dt;
    f.stun = Math.max(0, f.stun - dt);
    if (f.tt <= 0) {
      f.tt = 0.28 + R() * 0.15;
      const L = crewList(f).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p));
      f.tg = L.find(e => crewSee(f, e)) || null;
      if (!f.tg) {
        /* 見えない時: 補給、リングの中、いちばん近い敵の方へ */
        const r = ringNow(),
          s = Array.isArray(ref.sup) && f.hp < f.max * 0.6 ? ref.sup : null;
        if (r && Math.hypot(p.x - ref.ring[0], p.z - ref.ring[1]) > r - 25) f.goal = V(ref.ring[0], p.y, ref.ring[1]);
        else if (s) f.goal = V(s[0], s[1], s[2]);
        else if (L[0] && (!f.goal || R() < 0.3))
          f.goal = L[0].pos.clone().add(V((R() - 0.5) * 70, 0, (R() - 0.5) * 70));
      }
      if (R() < 0.16) f.side *= -1;
      if (f.dt <= 0) f.dt = 1.6 + R() * 2.6;
    }
    const e = f.tg && (f.tg === me ? !me.dead : f.tg.alive) ? f.tg : null;
    f.see = e ? f.see + dt : 0;
    const d = e ? e.pos.distanceTo(p) : 0,
      dash = f.dt < 0.55 || (!e && f.goal && f.goal.distanceTo(p) > 90);
    let g = f.goal || p;
    if (e) {
      const w = clamp((d - G.rng) / 40, -1, 1),
        x = (e.pos.x - p.x) / (d || 1),
        z = (e.pos.z - p.z) / (d || 1),
        s = f.side * (1 - Math.abs(w) * 0.5);
      g = cwB.set(
        p.x + (x * w - z * s) * 40,
        MP.zero ? e.pos.y + Math.sin(time + f.i * 2) * 14 : e.pos.y,
        p.z + (z * w + x * s) * 40
      );
    }
    crewMove(f, g, f.stun > 0 ? 0 : HV() ? (dash ? 50 : 27) : dash ? 98 : 52, dt, dash);
    /* 向き */
    let ty = f.vel.length() > 8 ? Math.atan2(-f.vel.x, -f.vel.z) : f.yaw,
      tp = 0;
    if (e) {
      ty = Math.atan2(p.x - e.pos.x, p.z - e.pos.z);
      tp = Math.asin(clamp((e.pos.y - p.y - 2) / (d || 1), -1, 1));
      if (
        f.see > (ref.mode === 'royale' && performance.now() - fightAt < 4000 ? 9 : 0.45) &&
        f.cool <= 0 &&
        f.stun <= 0 &&
        d < G.rng * 2.2
      )
        crewFire(f, e, d, G);
    }
    const df = Math.atan2(Math.sin(ty - f.yaw), Math.cos(ty - f.yaw));
    f.yaw += clamp(df, -6 * dt, 6 * dt);
    f.pitch = damp(f.pitch, tp, 9, dt);
    if (ref.mode === 'royale') {
      const r = ringNow();
      if (r && Math.hypot(p.x - ref.ring[0], p.z - ref.ring[1]) > r) crewDmg(f, TUNE.ringDmg * dt, -1);
    }
  }
}
function crewFire(f, e, d, G) {
  f.cool = G.rate * (0.85 + R() * 0.4) * (HV() ? 1.2 : 1);
  /* 弾倉の代わり: 撃ち続けたら一息つく */
  f.am = (f.am || 0) + G.rate;
  if (f.am > 2.2 + R()) {
    f.am = 0;
    f.cool = 1.1 + R();
  }
  /* 同じ人を何機もで狙っている時は、当たりにくくする(袋だたきで一瞬に倒れないように) */
  const foc = e.bot ? 1 : 1 / Math.sqrt(CRW.filter(c => c.alive && c.tg === e).length || 1),
    s = e.vel ? e.vel.length() : 0,
    lv = COM.on ? [0.55, 0.75, 1, 1.2][COM.lv] || 1 : 0.9,
    hit =
      R() <
      G.acc *
        lv *
        clamp(1.15 - s / 190, 0.35, 1) *
        clamp(1.25 - d / (G.rng * 2.4), 0.25, 1) *
        (f.boost ? 0.75 : 1) *
        foc,
    a = V(e.pos.x, e.pos.y + 9, e.pos.z).add(rv(hit ? 2 : 13));
  crewShot(f, a);
  if (!COM.on) send({ t: 'bs', i: f.i, a: a.toArray().map(v => Math.round(v * 10) / 10) });
  if (!hit) return;
  const dir = e.pos.clone().sub(f.pos).normalize();
  if (e.bot) crewDmg(e, G.d * (MP.big ? 0.45 : 0.8), -1);
  else modeHurt(e === me ? 0 : 1, G.d * lv, dir, f.gun);
}
/* 動く。ふさがっていたら横へ、だめなら飛び越える */
function crewMove(f, g, sp, dt, dash) {
  const p = f.pos,
    v = f.vel;
  let dx = g.x - p.x,
    dz = g.z - p.z;
  const far = Math.hypot(dx, dz),
    up = g.y - p.y,
    mv = far > 6 && sp > 0;
  dx /= far || 1;
  dz /= far || 1;
  f.boost = mv && dash;
  if (MP.zero) {
    const d = abR.set(g.x - p.x, up, g.z - p.z),
      l = d.length() || 1;
    d.divideScalar(l);
    if (cast(cwE, d, 24) < 24) d.y += 1.2;
    d.normalize().multiplyScalar(l > 8 ? sp : 0);
    v.lerp(d, 1 - Math.exp(-3 * dt));
    zeroMove(p, v, dt, false);
    f.ground = false;
    f.jet = l > 8;
    return;
  }
  let o = 0;
  if (mv) [dx, dz, o] = abSteer(f, dx, dz);
  f.blk = clamp(f.blk + (mv && (o > 0.9 || Math.hypot(v.x, v.z) < 9) ? dt : -dt * 1.5), 0, 3);
  if (f.blk > 0.7) {
    f.hop = 1.7;
    f.blk = 0;
    if (o > 0.9) f.sd *= -1;
  }
  f.hop = Math.max(0, f.hop - dt);
  const rise = sp > 0 && (f.hop > 0 || (up > 14 && far < 80)),
    k = (f.ground ? 7 : 2.6) * (HV() ? 0.5 : 1),
    s = mv ? sp * (rise && up > 9 ? 0.6 : 1) : 0;
  v.x = damp(v.x, dx * s, k, dt);
  v.z = damp(v.z, dz * s, k, dt);
  f.jet = rise;
  if (rise) v.y = damp(v.y, HV() ? 32 : 42, 5, dt);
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
/* 群れの1機がダメージを受ける(部屋主)。by=0/1 は人 */
function crewDmg(f, a, by) {
  if (!f || !f.alive || ref.phase !== 'fight') return;
  if (by >= 0 && (f.team === teamOf(by) || !(a > 0))) return;
  f.hp -= a;
  if (by >= 0) {
    ref.bar[by] = Math.min(ref.bmax[by], ref.bar[by] + a * FLOW.steal);
    if (!(ref.ox[by] > 0)) ref.od[by] = Math.min(100, ref.od[by] + a * FLOW.give * 0.6);
  }
  if (f.hp > 0) return;
  f.alive = false;
  send({ t: 'bd', i: f.i, b: by });
  crewDie(f, by);
  if (modeOf().team) {
    if (teamPoint(1 - f.team)) return share();
    const n = ref.round;
    later(() => {
      if (ref.phase !== 'fight' || ref.round !== n || !CRW.includes(f)) return;
      const s = modeSpot(f.team, 150);
      if (s) f.pos.set(s[0], s[1], s[2]);
      f.vel.set(0, 0, 0);
      f.hp = f.max;
      f.alive = true;
    }, 5000);
  } else if (ref.mode === 'royale') {
    /* 倒すと本体が少し直る。広い島で、戦うほど有利にする */
    if (by >= 0) ref.hp[by] = Math.min(ref.max[by], ref.hp[by] + 22);
    royaleEnd();
  }
  share();
}
/* 自分の攻撃が群れに当たった。同じコマの分はまとめて申告する */
const crewAcc = {};
function crewClaim(f, a) {
  omoHit(f.q.B, f, camDir, a);
  crewAcc[f.i] = (crewAcc[f.i] || 0) + a;
  f.hit = 0.09;
}
function crewFlush() {
  for (const i in crewAcc) {
    const a = Math.min(120, crewAcc[i]);
    delete crewAcc[i];
    if (net.host) crewDmg(CRW[i], a, 0);
    else send({ t: 'bh', i: +i, a: Math.round(a * 10) / 10 });
  }
}
/* ----- 見せる ----- */
const TRC = Array.from({ length: 14 }, () => {
  const o = new T.Mesh(
    new T.BoxGeometry(0.34, 0.34, 1).translate(0, 0, 0.5),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })
  );
  o.visible = false;
  scene.add(o);
  return { o, t: 9 };
});
let trN = 0;
function crewShot(f, a) {
  const q = TRC[(trN = (trN + 1) % TRC.length)],
    m = V(f.pos.x - Math.sin(f.yaw) * 6, f.pos.y + 11, f.pos.z - Math.cos(f.yaw) * 6),
    l = Math.min(m.distanceTo(a), 400);
  q.o.position.copy(m);
  q.o.lookAt(a);
  q.o.scale.set(1, 1, l);
  q.o.material.color.set(f.ally ? '#7ffff0' : '#ff8a4a');
  q.t = 0;
  f.recoil = 1;
  from(f.pos, 330, n => SND[f.gun] && SND[f.gun](0.1 + n * 0.4));
}
function crewDie(f, by) {
  f.alive = false;
  f.o.visible = f.q.c.visible = false;
  explode(f.pos.clone(), false);
  if (by === ME()) {
    MYS.kill++;
    hitT = 0.35;
    flashMsg = '撃破!';
    flashT = performance.now();
  }
}
function crewDraw(dt) {
  for (const q of TRC) {
    q.t += dt;
    q.o.visible = q.t < 0.09;
    q.o.material.opacity = 1 - q.t / 0.09;
  }
  crewSync();
  if (!CRW.length) return;
  crewFlush();
  if (net.host && !COM.on) {
    crewT -= dt;
    if (crewT <= 0) {
      crewT = 1 / 12;
      const r = v => Math.round(v * 10) / 10;
      send({
        t: 'bt',
        l: CRW.map(f => [
          r(f.pos.x),
          r(f.pos.y),
          r(f.pos.z),
          Math.round(f.yaw * 100) / 100,
          Math.round(f.pitch * 100) / 100,
          (f.alive ? 1 : 0) | (f.boost ? 2 : 0) | (f.jet ? 4 : 0) | (f.ground ? 8 : 0)
        ])
      });
    }
  }
  for (const f of CRW) {
    f.hit -= dt;
    f.o.visible = f.alive;
    f.q.c.visible = f.alive && f.ally;
    if (!f.alive) continue;
    if (!net.host) {
      if (f.np.distanceTo(f.pos) > 60) f.pos.copy(f.np);
      cwA.copy(f.pos);
      f.pos.lerp(f.np, 1 - Math.exp(-11 * dt));
      f.vel.lerp(cwB.copy(f.pos).sub(cwA).divideScalar(Math.max(dt, 0.004)), 0.3);
      f.yaw += Math.atan2(Math.sin(f.ny - f.yaw), Math.cos(f.ny - f.yaw)) * (1 - Math.exp(-12 * dt));
    }
    const far = f.pos.distanceTo(cam.position);
    /* かすんで見えない遠さなら描かない */
    if (far > ENV.far * 0.6) {
      f.o.visible = f.q.c.visible = false;
      continue;
    }
    /* 遠い機体は、姿勢の計算を間引く */
    f.sk = (f.sk || 0) + dt;
    if (far > 200 && f.sk < 0.045) {
      f.o.position.copy(f.pos);
      continue;
    }
    const s = Math.hypot(f.vel.x, f.vel.z),
      go = s > 6;
    pose(
      f.q.B,
      f,
      Math.min(0.06, f.sk),
      go,
      go ? (f.vel.x * Math.cos(f.yaw) - f.vel.z * Math.sin(f.yaw)) / s : 0,
      go ? (-f.vel.x * Math.sin(f.yaw) - f.vel.z * Math.cos(f.yaw)) / s : 0
    );
    f.sk = 0;
    f.q.B.jets.forEach(o => (o.visible = f.jet || f.boost));
    f.q.c.position.set(f.pos.x, f.pos.y + 23 + Math.sin(time * 4), f.pos.z);
    f.q.c.rotation.y = time * 2;
  }
}
/* ----- 届いた知らせ ----- */
function crewHear(m) {
  if (m.t === 'bh') {
    if (net.host) crewDmg(CRW[m.i | 0], num(m.a, 120), 1);
    return true;
  }
  if (net.host) return ['bt', 'bs', 'bd'].includes(m.t);
  if (m.t === 'bt') {
    if (Array.isArray(m.l))
      m.l.slice(0, CMAX).forEach((a, i) => {
        const f = CRW[i];
        if (!f || !Array.isArray(a)) return;
        vec(f.np, a);
        f.ny = num(a[3], 100);
        f.pitch = num(a[4], 1.6);
        const b = a[5] | 0;
        if (b & 1 && !f.alive) f.pos.copy(f.np);
        f.alive = !!(b & 1);
        f.boost = !!(b & 2);
        f.jet = !!(b & 4);
        f.ground = !!(b & 8);
      });
    return true;
  }
  const f = CRW[m.i | 0];
  if (m.t === 'bs') {
    if (f && f.alive) crewShot(f, vec(V(), m.a));
    return true;
  }
  if (m.t === 'bd') {
    if (f && f.alive) crewDie(f, m.b | 0);
    return true;
  }
  return false;
}
