/* ===== オンライン対戦 =====
   2人のPCを直接つなぐ(WebRTC)。位置は各自が送り、耐久と点数は部屋主(host)だけが決める */
const net = { on: false, host: false, peer: null, conn: null, name: '相手', seq: 0, last: 0, tm: 0 },
  ME = () => (net.host ? 0 : 1);
const freshRef = () => ({
  phase: 'lobby',
  mode: 'duel',
  round: 0,
  hp: [100, 100],
  life: [0, 0],
  alive: [false, false],
  score: [0, 0],
  ready: [false, false],
  at: [
    [-165, 0, 165, 0],
    [165, 0, -165, PI]
  ],
  ring: [55, 0],
  win: -1,
  mech: ['std', 'std'],
  max: [125, 125],
  /* シールドの残りと最大 */
  bar: [0, 0],
  bmax: [0, 0],
  /* 装甲パージが使えるか */
  pg: [0, 0],
  /* 割符: 相棒の耐久、その最大、状態(0=合体 1=分離中 2=相棒を失った) */
  pt: [0, 0],
  pm: [0, 0],
  sp: [0, 0],
  log: [{}, {}],
  sh: [SHIELD, SHIELD],
  brk: [0, 0],
  /* 陸戦: 腕と脚の傷み */
  lb: [
    [0, 0],
    [0, 0]
  ],
  heal: [1, 1, 1],
  map: '',
  want: 'city',
  /* マップの投票と、ルーレットの結果 */
  vote: ['', ''],
  spin: 0,
  next: 'mech'
});
const frozen = () => net.on && !['fight', 'end'].includes(ref.phase);
const shieldUp = () => !me.tos && (!net.on || (ref.sh[ME()] > 0 && !ref.brk[ME()])),
  theirs = { mech: 'std' };
let ref = freshRef(),
  stunOk = [0, 0],
  hitAt = [0, 0],
  barAt = [0, 0],
  melOk = [0, 0],
  clashT = 0,
  healT = [0, 0, 0],
  phaseAt = 0,
  timers = [];
/* リング: 待ち時間のあと45秒で75まで、さらに30秒で0まで縮む */
function ringNow() {
  if (!net.on || !modeOf().ring || !['count', 'fight', 'end'].includes(ref.phase)) return 0;
  const t = ref.phase === 'count' ? 0 : (performance.now() - fightAt) / 1000 - (modeOf().wait || TUNE.ringWait);
  return t < 0
    ? MP.ring || TUNE.ringR
    : t < shrT()
      ? lerp(MP.ring || TUNE.ringR, 75, t / shrT())
      : Math.max(1, lerp(75, 0, (t - shrT()) / 60));
}
/* リングが縮みきるまでの秒数 */
const shrT = () => modeOf().shr || 90;
const outside = p => {
  const r = ringNow();
  return r > 0 && Math.hypot(p.x - ref.ring[0], p.z - ref.ring[1]) > r;
};
const send = m => {
  if (net.conn && net.conn.open)
    try {
      net.conn.send(m);
    } catch {}
};
const num = (v, l = 4000) => (typeof v === 'number' && isFinite(v) ? clamp(v, -l, l) : 0),
  vec = (t, a, l) => t.set(num(a && a[0], l), num(a && a[1], l), num(a && a[2], l));
const big = t => {
  if ($('big').textContent !== t) $('big').textContent = t;
};
const myName = () => $('name').value.trim().slice(0, 10) || 'ロボ太郎';
const ID = c => 'hako-robo-sigaisen-' + c;
function newCode() {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
    u = new Uint8Array(4);
  crypto.getRandomValues(u);
  return [...u].map(v => a[v % a.length]).join('');
}
function drop(why) {
  COM.on = false;
  const was = net.on;
  timers.forEach(clearTimeout);
  timers = [];
  const p = net.peer;
  net.on = false;
  net.peer = net.conn = null;
  if (p) p.destroy();
  document.body.classList.remove('duel');
  bandOff();
  crewNew();
  mscK = '';
  dl++;
  clearN();
  foes.length = 0;
  foes.push(...dummies);
  for (const f of dummies) f.o.visible = f.alive;
  op.root.visible = op.disk.visible = op.dr.visible = false;
  ri.drn = me.drn = null;
  ri.alive = false;
  me.dead = false;
  big('');
  applyKit();
  if (was || playing) unlock();
  $('kl').textContent = '撃破';
  $('kr').textContent = '';
  $('kn').textContent = me.kills;
  $('go').disabled = false;
  show(scr === 'title' ? 'title' : 'match');
  say(why || '');
}
const errs = {
  'peer-unavailable': 'その合言葉の部屋が見つからない。文字が合ってるか確認してみて',
  'browser-incompatible': 'このブラウザでは対戦できない。ChromeかEdgeで開いてみて',
  network: '接続サーバーにつながらない。ネットの状態を確認してみて'
};
function open(id) {
  if (!window.Peer) {
    say('通信の部品を読み込めなかった。ページを再読み込みしてみて');
    return null;
  }
  if (net.peer) net.peer.destroy();
  const p = (net.peer = id ? new Peer(id, window.PEER_OPT) : new Peer(window.PEER_OPT));
  p.on('error', e => {
    if (net.peer !== p) return;
    if (e.type === 'unavailable-id') {
      make();
      return;
    }
    if (net.on && ['network', 'server-error', 'socket-error', 'socket-closed', 'disconnected'].includes(e.type)) return;
    drop(errs[e.type] || 'つながらなかった。もう一度試すか、別の回線で試してみて(' + e.type + ')');
  });
  return p;
}
function make() {
  const c = newCode(),
    p = open(ID(c));
  if (!p) return;
  net.host = true;
  net.code = c;
  $('room').textContent = '····';
  $('lob').hidden = true;
  $('wait').hidden = false;
  say('部屋を準備中…');
  p.on('open', () => {
    $('room').textContent = c;
    say('友達が入ってくるのを待ってる…');
  });
  p.on('connection', k => {
    if (net.conn) {
      k.on('open', () => {
        k.send({ t: 'full' });
        setTimeout(() => k.close(), 500);
      });
      return;
    }
    net.conn = k;
    wire(k);
  });
}
function join() {
  const c = $('code').value.trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(c)) {
    say('4文字の合言葉を入れてね');
    $('code').focus();
    return;
  }
  const p = open();
  if (!p) return;
  net.host = false;
  say('部屋を探してる…');
  p.on('open', () => {
    const k = (net.conn = p.connect(ID(c), { serialization: 'json', reliable: true }));
    wire(k);
    timers.push(
      setTimeout(() => {
        if (net.peer === p && !net.on)
          drop('つながらなかった。学校のWi-Fiやテザリングだと無理なことがあるから、別の回線で試してみて');
      }, 20000)
    );
  });
}
function wire(k) {
  k.on('open', () => {
    if (net.conn === k) send({ t: 'hi', n: myName(), v: VER });
  });
  k.on('data', m => {
    if (net.conn === k && m && typeof m === 'object') hear(m);
  });
  k.on('close', () => {
    if (net.conn === k) drop((net.on ? net.name + 'が' : '相手が') + '抜けた');
  });
  k.on('error', () => {
    if (net.conn === k) drop('接続が切れた');
  });
}
function duel(n) {
  net.name = String(n || '相手').slice(0, 10);
  net.on = true;
  net.last = performance.now();
  ref = freshRef();
  ri.seq = -1;
  smoClear();
  document.body.classList.add('duel');
  for (const f of dummies) f.o.visible = false;
  clearN();
  foes.length = 0;
  foes.push(ri);
  seen = { phase: '', life: [0, 0], alive: [false, false] };
  ri.alive = false;
  spawnMe(ref.at[ME()]);
  apply(ref);
  theirs.mech = 'std';
  theirs.b = null;
  IRO.foe('std', null);
  solo = false;
  document.activeElement && document.activeElement.blur();
  if (net.host) goMap('mech');
}
function hear(m) {
  net.last = performance.now();
  if (m.t === 'full') {
    drop('その部屋はもう満員');
    return;
  }
  if (m.t === 'hi') {
    if (m.v !== VER) {
      drop('2人のページの版が違う。2人ともページを再読み込みして、もう一度つないでね');
      return;
    }
    if (!net.on) duel(m.n);
    return;
  }
  if (!net.on) return;
  if (m.t === 'bye') {
    drop(net.name + 'が抜けた');
    return;
  }
  if (crewHear(m) || ballHear(m)) return;
  if (m.t === 's') {
    if (!(m.q > ri.seq)) return;
    ri.seq = m.q;
    vec(ri.np, m.p);
    vec(ri.nv, m.v, 300);
    ri.nyaw = num(m.y);
    ri.npitch = num(m.x, 1.6);
    ri.nt = net.last;
    /* z=この位置が、相手の時計でいつの物か */
    if (!COM.on) smoPut(num(m.z, 1e12), ri.np, ri.nv, ri.nyaw, ri.npitch);
    const b = m.b | 0;
    ri.boost = !!(b & 1);
    ri.jet = !!(b & 2);
    ri.ground = !!(b & 4);
    ri.rel = b & 8 ? 1 : 0;
    ri.guard = !!(b & 16);
    ri.wep = WK[m.w | 0] || 'uzi';
    ri.cloakTo = b & 256 ? 1 : 0;
    ri.rage = b & 512 ? 1 : 0;
    ri.lockT = b & 64 ? 1 : b & 32 ? 0.5 : 0;
    ri.charging = !!(b & 128);
    ri.wv = b & 1024 ? 1 : 0;
    ri.tb = b & 2048 ? 1 : 0;
    if (!COM.on) ri.bow = b & 4096 && MECHS[ri.mech] && MECHS[ri.mech].bow ? { t: 0.2 } : null;
    if (!COM.on) ri.mk = b & 16384 && (MECHS[ri.mech] || {}).miki ? 0.12 : 0;
    if (!COM.on) thermSeen(!!(b & 32768) && !!(MECHS[ri.mech] || {}).therm);
    if (!COM.on) hayaSet(ri, !!(b & 8192) && !!MECHS[ri.mech] && !!MECHS[ri.mech].haya);
    /* 壁走り: 壁の外向き */
    ri.wr = null;
    if (Array.isArray(m.n)) {
      const n = V(num(m.n[0], 1), 0, num(m.n[1], 1));
      if (n.lengthSq() > 0.3) ri.wr = { n: n.normalize() };
    }
    ri.wire = Array.isArray(m.u) ? { p: vec(V(), m.u) } : null;
    if (Array.isArray(m.l)) {
      if (!ri.bell) ri.bell = { p: V() };
      vec(ri.bell.p, m.l);
    } else ri.bell = null;
    /* 宇宙空間の噴射: 向きと強さ */
    ri.pw = 0;
    if (Array.isArray(m.j)) {
      vec((ri.th = ri.th || V()), m.j, 1);
      ri.pw = ri.th.lengthSq() > 0.1 ? clamp(num(m.j[3], 1), 0, 1) : 0;
    }
    if (Array.isArray(m.o)) {
      if (!ri.tos) ri.tos = { p: V(num(m.o[1]), num(m.o[2]), num(m.o[3])), to: V() };
      vec(ri.tos.to, m.o.slice(1));
    } else ri.tos = null;
    if (Array.isArray(m.h)) {
      if (!ri.ham) ri.ham = { ph: '', p: V(num(m.h[1]), num(m.h[2]), num(m.h[3])), to: V() };
      ri.ham.ph = m.h[0] === 0 ? 'spin' : m.h[0] === 1 ? 'out' : 'back';
      vec(ri.ham.to, m.h.slice(1));
    } else ri.ham = null;
    if (Array.isArray(m.e)) {
      ri.load = [0, 1, 2].map(i => WK[m.e[i] | 0]);
      ri.nk = NK[m.e[3] | 0] || 'frag';
    }
    if (Array.isArray(m.d)) {
      if (!ri.drn) ri.drn = { p: vec(V(), m.d), to: V(), v: V(), hp: 15, x: 0 };
      vec(ri.drn.to, m.d);
      ri.drn.yaw = num(m.d[3]);
      ri.drn.pitch = num(m.d[4], 1.6);
    } else ri.drn = null;
    ri.mech = m.c === 'cus' ? (theirs.b ? 'cuo' : 'std') : m.c !== 'cuo' && Object.hasOwn(MECHS, m.c) ? m.c : 'std';
    ptnIn(m.pa);
    raidIn(ri, m.rd);
    dgIn(ri, m.g);
    if (m.m) {
      const sw = num(m.m[3], 2);
      const mi = clamp(num(m.m[4], 9) | 0, 0, 6),
        mk = Object.hasOwn(MEL, m.k2) ? m.k2 : 'blade';
      if (!ri.mel || ri.mel.i !== mi) ri.mel = { d: V(), f: true, swing: -1, i: mi, k: mk };
      vec(ri.mel.d, m.m, 1);
      if (sw < 0 || ri.mel.swing < 0) ri.mel.swing = sw;
    } else ri.mel = null;
    return;
  }
  if (m.t === 'f') {
    const wp = GUNS.includes(m.k) && WEAPONS[m.k];
    if (ri.alive && wp) {
      if (m.g && net.host) wear(1, m.k);
      op.hq = clamp(num(m.q), 0, 1);
      ri.recoil = 1;
      const a = vec(V(), m.a),
        l = a.distanceTo(ri.pos);
      for (let i = 0; i < (wp.pellets || 1); i++)
        shoot(
          op,
          m.k,
          a.clone().add(rv(wp.pellets ? l * wp.spread * 0.6 : 0)),
          true,
          0,
          false,
          m.h ? me : null,
          m.r && ri.rd ? raidMuzzle(op, Math.max(0, ri.rd.c - 1)) : null
        );
      from(ri.pos, wp.quiet ? 130 : 420, n => SND[m.k]((0.25 + n * 0.8) * (wp.quiet ? 0.4 : 1)));
    }
    return;
  }
  if (m.t === 'pf') {
    if (ri.alive && AB[1].f) ptnFire(1, vec(V(), m.a), 0);
    return;
  }
  if (m.t === 'b') {
    if (ri.alive) beam(vec(V(), m.p), vec(V(), m.d, 1).normalize(), true);
    return;
  }
  if (m.t === 'w') {
    if (ri.alive) shockFx(vec(V(), m.p), vec(V(), m.d, 1).normalize(), clamp(num(m.a, 1), 0, 1), false);
    return;
  }
  if (m.t === 'y') {
    if (!ri.alive) return;
    if (m.k === 'd' && ri.mech === 'cuo') decoyOn(false, vec(V(), m.p), num(m.y));
    else if (m.k === 'b' && (MECHS[ri.mech] || {}).bun) bunOn(1, vec(V(), m.p), num(m.y));
    else if (m.k === 'a' && (MECHS[ri.mech] || {}).amp) {
      if (num(m.y) > 0) {
        ri.amp = -0.001;
        ampWave(ri, false);
      } else ampUp(ri, false);
    } else if (m.k === 'p') {
      ropeFx(1, vec(V(), m.p));
      from(ri.pos, 260, n => tone('square', 1300, 260, 0.14, 0.2 * n));
    }
    return;
  }
  if (m.t === 'dk') {
    if (me.drn) {
      popN('missile', me.drn.p.clone(), 0, false);
      endDrone(WEAPONS.drone.cd);
      flashMsg = 'ドローンを落とされた';
      flashT = performance.now();
    }
    return;
  }
  if (m.t === 'k') {
    if (m.c === 'cus') {
      const b = CUS.clean(m.b);
      if (b) {
        if (JSON.stringify(b) !== JSON.stringify(theirs.b)) {
          theirs.b = b;
          MECHS.cuo = CUS.mech(b);
          if (b.chip === 'decoy') decoyReady(false);
        }
        theirs.mech = 'cuo';
      }
    } else if (m.c !== 'cuo' && Object.hasOwn(MECHS, m.c)) {
      theirs.mech = m.c;
      IRO.foe(m.c, m.i);
      op.ink();
    }
    return;
  }
  if (m.t === 'n') {
    if (Object.hasOwn(LOB, m.k) && nades.length < 18) {
      ri.recoil = 1;
      const p = vec(V(), m.p);
      from(p, 420, n => SND[m.k === 'ms' ? 'mortar' : 'launcher'](0.25 + n * 0.8));
      for (let i = 0; i < 6; i++) emit(puffs, p, rv(24), 0.3, 1, 1.5, '#e9e6de', '#8f9496', 0, 2.6);
      spawnN(m.k, num(m.i, 1e9), p, vec(V(), m.v, 400), false);
      return;
    }
    if (Object.hasOwn(NADES, m.k) && nades.length < 12) {
      ri.thr = 0.35;
      if (ri.mech === 'quad') from(ri.pos, 320, n => tubeFx(vec(V(), m.p), vec(V(), m.v, 400), n));
      spawnN(m.k, num(m.i, 1e9), vec(V(), m.p), vec(V(), m.v, 400), false);
    }
    return;
  }
  if (m.t === 'bk') {
    if (m.k === 'ashi') treeHit(vec(V(), m.p), TREE.bump);
    if (Object.hasOwn(WR.r, m.k)) {
      const p = vec(V(), m.p);
      wreckHit(p, WR.r[m.k], Array.isArray(m.d) ? vec(V(), m.d, 1) : null, WR.deep);
      horiHit(m.k, p);
    }
    return;
  }
  if (m.t === 'x') {
    if (!Object.hasOwn(BLAST, m.k) || fires.length > 8) return;
    if (m.k === 'missile') {
      let b = null,
        d = 1e9;
      const c = vec(V(), m.p);
      for (const q of shots)
        if (q.on && q.enemy && q.k === 'swarm') {
          const l = q.o.position.distanceTo(c);
          if (l < d) {
            d = l;
            b = q;
          }
        }
      if (b) {
        b.on = false;
        b.o.visible = false;
      }
    }
    if (m.k === 'rocket')
      for (const q of shots)
        if (q.enemy && q.k === 'bazooka') {
          q.on = false;
          q.o.visible = false;
        }
    const i = nades.findIndex(g => !g.own && g.i === m.i);
    if (i >= 0) {
      scene.remove(nades[i].o);
      nades.splice(i, 1);
    }
    popN(m.k, vec(V(), m.p), num(m.a, 7), false);
    return;
  }
  if (net.host) {
    if (m.t === 'h') judge(1, 0, m.k, num(m.a, 1), m.l, vec(V(), m.d, 1), m.i | 0);
    else if (m.t === 'go') ready(1, m.p, m.m);
    else if (m.t === 'mv') mapVote(1, m.k);
    else if (m.t === 'hp') ptnDmg(0, num(m.a, 90));
    else if (m.t === 'od') odUse(1);
    else if (m.t === 'gp') racePass(1, m.i | 0);
    else if (m.t === 'ps') ptnRef(1, m.k);
  } else if (m.t === 'r' && m.r && Array.isArray(m.r.at)) apply(m.r, m.e);
}
/* 当てた側が申告 → 部屋主が判定 */
function claim(k, a, dir, i = 0) {
  /* 爆発する弾は、直撃でなくても命中に数える */
  if (k === 'rocket' || k === 'missile') MYS.hit++;
  const d = dir || ri.pos.clone().sub(me.pos).normalize();
  if (net.host) judge(0, 1, k, a, ref.life[1], d, i);
  else send({ t: 'h', k, a, i, l: ref.life[0], d: d.toArray() });
}
function share(e) {
  const c = JSON.parse(JSON.stringify(ref));
  send({ t: 'r', r: c, e });
  apply(c, e);
}
const RULE = { ...WEAPONS, ...BLAST, ...SKILL, ring: { dmg: TUNE.ringDmg }, emp: { dmg: 0 } };
let worn = false;
function wear(i, k) {
  if (ref.phase !== 'fight' || !ONE[k] || ref.brk[i] || !MECHS[ref.mech[i]].guard) return;
  ref.sh[i] = Math.max(0, ref.sh[i] - ONE[k]);
  hitAt[i] = performance.now();
  worn = true;
  if (!ref.sh[i]) {
    ref.brk[i] = 1;
    worn = false;
    share();
  }
}
function judge(by, to, k, a, life, d, i = 0) {
  if (ref.phase !== 'fight' || !ref.alive[to] || life !== ref.life[to] || !Object.hasOwn(RULE, k)) return;
  if (teamOf(by) === teamOf(to)) return;
  if (ref.mode === 'race') return raceHit(to, MEL[k] ? 30 : (RULE[k].dmg || 30) * clamp(a, 0, 1), d);
  if (k === 'emp') return empJudge(by, to);
  const M = MEL[k],
    hi = M ? clamp(i, 0, M.hits.length - 1) : 0,
    H = M && M.hits[hi],
    last = !M || hi === M.hits.length - 1,
    w = RULE[k],
    n = performance.now(),
    P = [me, ri],
    vic = P[to],
    e = { to, k, d: d.toArray() };
  a = clamp(a, 0, M ? 1.5 : TOPA[k] || 1);
  let dmg = M ? H.d * a : (w.dmg || 0) * a,
    st = 0;
  const env = k === 'ring' || k === 'therm';
  if (vic.mel && !M && !env) dmg *= 0.7;
  if (HV() && !env) dmg *= RIKU.dmg;
  /* 球技は球が主役なので、撃ち合いは軽く */
  if (ref.mode === 'ball' && !env) dmg *= 0.5;
  if (k !== 'ring') dmg *= (MECHS[ref.mech[by]].pw || 1) * purgeDf(to, vic) * flowMul(by, to);
  const face = -Math.sin(vic.yaw) * d.x - Math.cos(vic.yaw) * d.z;
  if (M) {
    if (n < clashT) return;
    const vm = vic.mel;
    if (vm && !hi && !(vm.i | 0) && vm.swing < 0.2 && !vm.done && vic.stun <= 0) {
      clashT = n + 500;
      share({ clash: 1, to: -1, d: e.d });
      return;
    }
    if (!hi && face > 0.45 && k !== 'pile') {
      if (!MECHS[ref.mech[to]].bkg) dmg += 20;
      e.bk = 1;
    }
    e.kb = H.kb;
  }
  /* 砕氷前進: 正面からの攻撃を大きく減らす */
  if (!env) {
    const [q, s] = dgHurt(vic, d, k in BLAST);
    dmg *= q;
    if (s) e.dg = s;
  }
  if (!env && bowOn(vic) && MECHS[ref.mech[to]].bow && face < -0.3) {
    dmg *= BOW.cut;
    e.bo = 1;
  }
  if (!env && mikiJudge(to, vic, d)) return;
  /* 隼: 飛行形態の間は打たれ弱い */
  if (vic.fm && !env) dmg *= HAYA.df;
  /* 騎士: 正面の板金と、弱い背中 */
  const pl = (MECHS[vic.mech] || {}).plate;
  if (pl && !env) dmg *= face < -0.3 ? pl[0] : face > 0.3 ? pl[1] : 1;
  if (!env) hitAt[to] = n;
  /* 盾: 正面からの攻撃だけ防ぐ */
  if (!env && vic.guard && MECHS[ref.mech[to]].guard && !ref.brk[to] && ref.sh[to] > 0 && face < -0.3) {
    ref.sh[to] = Math.max(0, ref.sh[to] - (dmg || 30) * (k === 'hammer' ? 1.8 : k === 'saw' ? 3 : 1));
    e.blk = 1;
    dmg = 0;
    if (ref.sh[to] <= 0) {
      ref.brk[to] = 1;
      e.blk = 2;
      st = 0.9;
    } else if (M) e.par = 0.55;
  } else if (M) {
    /* 連撃の締めを食らった直後はしばらくひるまない */ if (n > melOk[to]) {
      st = H.st;
      e.esc = last ? 0 : 1;
      if (last) melOk[to] = n + (st + TUNE.meleeGuard) * 1000;
    }
  } else if (k === 'hammer' && n > stunOk[to]) {
    st = 0.6;
    e.kb = 60 + a * 50;
    stunOk[to] = n + 1500;
  } else if (w.stun && n > stunOk[to]) {
    st = w.stun;
    stunOk[to] = n + (st + TUNE.stunGuard) * 1000;
  }
  if (w.push && a > 0.4 && !e.blk) e.kb = w.push * a;
  /* 錨の槍: 3発目で引っかけて手前へ引き寄せる */
  if (M && k === 'blade' && MECHS[ref.mech[by]].bow && hi === M.hits.length - 1 && !e.blk) e.kb = -75;
  /* 引き寄せ: 遠いほど強く引く */
  if (k === 'pull' && !e.blk) e.kb = -(35 + 105 * a);
  e.st = st;
  e.a = dmg;
  if (k !== 'ring' && dmg > 0) {
    const g = ref.log[by];
    g[k] = Math.round(((g[k] || 0) + Math.min(dmg, ref.hp[to] + ref.bar[to])) * 10) / 10;
  }
  /* 先にシールドが減り、足りない分が本体へ通る */
  if (dmg > 0) {
    barAt[to] = n;
    /* アーク放電銃: シールドだけ余分に削る */
    const z = w.zap || 1,
      q = Math.min(ref.bar[to] / z, dmg);
    if (q > 0) {
      ref.bar[to] -= q * z;
      e.ba = ref.bar[to] > 0.01 ? 1 : 2;
      if (e.ba > 1) ref.bar[to] = 0;
    }
    ref.hp[to] = Math.max(0, ref.hp[to] - (dmg - q));
    purgeOpen(to);
    if (!M && !env) limbHit(to, k in BLAST ? 2 : i, dmg - q, e);
    flowHit(by, to, k, dmg, e);
  }
  if (ref.hp[to] <= 0) {
    ref.alive[to] = false;
    if (!isDuel()) {
      modeDown(by, to);
      share(e);
      return;
    }
    const s = ref.score;
    s[by]++;
    ref.win = by;
    ref.phase = 'end';
    const won = s[by] >= TUNE.last || (s[by] >= TUNE.winAt && s[by] - s[to] >= TUNE.lead);
    if (won) {
      ref.phase = 'over';
      ref.ready = [false, false];
    } else later(() => goArm(), 3200);
  }
  share(e);
}
const later = (f, ms) =>
  timers.push(
    setTimeout(() => {
      if (net.on) f();
    }, ms)
  );
/* 1ラウンド開始。同じ場所を2回ずつ、位置を入れ替えて使う */
const groundY = (x, z) => (MP.zero ? 142 : floorAt(x, z, MP.nav, 1));
/* 出撃の道: 真後ろから、向いている方へまっすぐ低く飛んで来られる場所を探す。なければ null */
function launchRoute(p, yaw) {
  const f = V(-Math.sin(yaw), 0, -Math.cos(yaw));
  for (const u of MP.zero ? [0] : [14, 22, 32])
    for (const d of [120, 95, 75, 60, 45]) {
      const s = p.clone().addScaledVector(f, -d),
        e = p.clone();
      s.y += u;
      e.y += u;
      if (Math.abs(s.x) > LIM || Math.abs(s.z) > LIM || s.y > MP.cap) continue;
      if (MP.zero ? !zeroFree(s, 6) : s.y < groundY(s.x, s.z) + 4 || ceilAt(p, p.y, 4, 17) < e.y + 18) continue;
      if (zeroClear(s, e)) return s;
    }
  return null;
}
/* 開始位置: 毎ラウンド、ばらばらに選ぶ。相手の場所を読めないよう、点対称にはしない */
const lastAt = [];
function pickSpawns() {
  const seat = (x, z, X, Z) => {
      const y = MP.zero ? 95 + R() * 100 : groundY(x, z),
        p = V(x, y, z);
      if (MP.zero ? !zeroFree(p, 16) : !freeSpot(x, z, y) || (MP.big && y < 2)) return null;
      const w = V(X - x, 0, Z - z).normalize();
      let best = null,
        s = MP.zero ? 180 : 70;
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2,
          f = V(-Math.sin(a), 0, -Math.cos(a));
        if (f.dot(w) < 0.25) continue;
        const e = p.clone().addScaledVector(f, s);
        if (Math.abs(e.x) > LIM || Math.abs(e.z) > LIM || !launchRoute(p, a)) continue;
        const l = cast(V(x, y + 9, z), f, 300);
        if (l < s || (MP.zero && !zeroClear(p, e))) continue;
        s = l;
        best = [x, y, z, a];
      }
      return best;
    },
    r = () => (R() * 2 - 1) * (LIM - 50);
  for (let i = 0; i < 1500; i++) {
    const x = r(),
      z = r(),
      X = r(),
      Z = r();
    const far = Math.hypot(x - X, z - Z);
    /* 広いマップで、離れすぎて出会えないのも避ける */
    if (far < 380 || far > 720 || Math.hypot(x, z) < 150 || Math.hypot(X, Z) < 150) continue;
    if (lastAt.some(q => Math.hypot(q[0] - x, q[2] - z) < 110 || Math.hypot(q[0] - X, q[2] - Z) < 110) && i < 900)
      continue;
    const a = seat(x, z, X, Z),
      b = a && seat(X, Z, x, z);
    if (!b) continue;
    /* 最初から見えている組は使わない */
    const e = V(x, a[1] + 12, z),
      d = V(X, b[1] + 9, Z).sub(e),
      l = d.length();
    if (cast(e, d.normalize(), l) >= l - 6) continue;
    lastAt.splice(0, lastAt.length, a, b);
    return [a, b];
  }
  return null;
}
/* 的の練習: 場所を選んで、カタパルトから出る。最初の1回は点検の場面から、2回目からは短く */
let soloN = 0;
function soloLaunch() {
  soloGo = false;
  if (net.on) return;
  const s = pickSpawns();
  if (s) spawnMe(s[0]);
  LAUNCH.start(soloN++ ? LAUNCH.SHORT : LAUNCH.FULL, true);
}
function round() {
  dl++;
  if (!ref.round) {
    ref.map = mapFor();
    setMap(ref.map);
  }
  const n = ++ref.round,
    q = MP.spots[((n - 1) >> 1) % 3],
    snap = v => (Math.round(v / (PI / 2)) * PI) / 2,
    a = [q[0], groundY(q[0], q[1]), q[1], snap(Math.atan2(q[0] - q[2], q[1] - q[3]) + 0.01)],
    b = [q[2], groundY(q[2], q[3]), q[3], snap(Math.atan2(q[2] - q[0], q[3] - q[1]) + 0.01)];
  ref.at = (!modeOf().quick && pickSpawns()) || (n % 2 ? [a, b] : [b, a]);
  const rk = MP.big ? 900 : 150;
  ref.ring = [(R() - 0.5) * rk, (R() - 0.5) * rk];
  ref.mech = [kit.mech, theirs.mech];
  ref.bmax = ref.mech.map(barOf);
  ref.bar = [...ref.bmax];
  ref.pg = [0, 0];
  ref.pt = [0, 0];
  ref.pm = [0, 0];
  ref.sp = [0, 0];
  ref.max = ref.mech.map((k, i) => MECHS[k].hp - ref.bmax[i]);
  ref.hp = [...ref.max];
  barAt = [0, 0];
  ref.sh = [SHIELD, SHIELD];
  ref.brk = [0, 0];
  ref.heal = [1, 1, 1];
  healT = [0, 0, 0];
  hitAt = [0, 0];
  ref.alive = [true, true];
  ref.life = ref.life.map(v => v + 1);
  /* 出撃の演出の長さ。count を3秒未満にすると演出なし(自動テスト用) */
  ref.cs = TUNE.count < 3 ? TUNE.count : modeOf().quick ? 3.8 : STG.VS + (n === 1 ? LAUNCH.FULL : LAUNCH.SHORT);
  flowNew();
  ref.phase = 'count';
  modeBegin();
  stunOk = [0, 0];
  melOk = [0, 0];
  share();
  later(() => {
    if (ref.phase === 'count' && ref.round === n) {
      ref.phase = 'fight';
      share();
    }
  }, ref.cs * 1000);
}
let ringT = 0;
setInterval(() => {
  const n = performance.now(),
    dt = Math.min(2, (n - ringT) / 1000);
  ringT = n;
  if (!net.on || !net.host || ref.phase !== 'fight') return;
  const P = [me, ri];
  let ch = false;
  HEALS.forEach((h, i) => {
    if (!ref.heal[i]) {
      healT[i] -= dt;
      if (healT[i] <= 0) {
        ref.heal[i] = 1;
        ch = true;
      }
      return;
    }
    for (const j of [0, 1])
      if (
        ref.heal[i] &&
        (ref.hp[j] < ref.max[j] || (ref.lb && ref.lb[j].some(v => v > 0))) &&
        Math.hypot(P[j].pos.x - h.x, P[j].pos.z - h.z) < 9 &&
        Math.abs(P[j].pos.y - h.y) < 12
      ) {
        ref.heal[i] = 0;
        healT[i] = 25;
        ref.hp[j] = Math.min(ref.max[j], ref.hp[j] + BAR.heal);
        limbFix(j);
        share({ heal: 1, to: j });
        ch = false;
      }
  });
  /* 鈴蘭の鈴: 輪の中にいる間だけ、置いた本人を回復 */
  for (const j of [0, 1])
    if (ref.alive[j] && MECHS[ref.mech[j]].bell && ref.hp[j] < ref.max[j] && inBell(P[j])) {
      ref.hp[j] = Math.min(ref.max[j], ref.hp[j] + BELL.heal * dt);
      ch = true;
    }
  for (const j of [0, 1])
    if (ref.sh[j] < SHIELD && n - hitAt[j] > 2000 && !P[j].guard) {
      ref.sh[j] = Math.min(SHIELD, ref.sh[j] + 22 * dt);
      if (ref.sh[j] >= 40) ref.brk[j] = 0;
      ch = true;
    }
  /* パージした側は、シールドの上限が下がる */
  for (const j of [0, 1]) if (purgeRef(j, P[j])) ch = true;
  /* シールド: しばらく撃たれなければ戻る */
  for (const j of [0, 1])
    if (ref.alive[j] && ref.bar[j] < ref.bmax[j] * FLOW.regen && n - barAt[j] > BAR.wait * 1000) {
      ref.bar[j] = Math.min(ref.bmax[j], ref.bar[j] + (ref.bmax[j] / BAR.fill) * dt);
      ch = true;
    }
  if (flowTick(dt, P)) ch = true;
  if (ch || worn) {
    worn = false;
    share();
  }
  const lo = ref.hp[0] + ref.bar[0] - ref.hp[1] - ref.bar[1] || R() - 0.5;
  for (const i of lo < 0 ? [0, 1] : [1, 0])
    if (ref.phase === 'fight' && ref.alive[i] && outside(P[i].pos))
      isDuel()
        ? judge(1 - i, i, 'ring', Math.min(1, dt), ref.life[i], V())
        : modeHurt(i, TUNE.ringDmg * Math.min(1, dt), V(), 'ring');
}, 250);
let dl = 0;
const deadline = (f, sec) => {
  const k = ++dl;
  later(() => {
    if (dl === k) f();
  }, sec * 1000);
};
function goMech() {
  Object.assign(ref, { phase: 'mech', ready: [false, false], secs: 45 });
  share();
  deadline(goArm, 46);
}
function goArm() {
  /* レースは武器を選ばず、すぐ始まる */
  if (modeOf().noarm) return round();
  const first = !ref.round;
  Object.assign(ref, { phase: 'arm', ready: [false, false], secs: first ? TUNE.pick : TUNE.repick });
  share();
  deadline(round, ref.secs + 1);
}
/* もう一回: マップを選び直してから。2人とも機体を替えないなら、武器選びへ */
let chgWant = false;
/* 2人とも決定したら次へ。時間切れでも進む */
function ready(i, p, m) {
  if (p !== ref.phase || !['map', 'mech', 'arm', 'over'].includes(p)) return;
  ref.ready[i] = true;
  if (p === 'over' && m) chgWant = true;
  if (ref.ready[0] && ref.ready[1]) {
    dl++;
    if (p === 'map') mapClose();
    else if (p === 'mech') goArm();
    else if (p === 'arm') round();
    else goMap(chgWant ? 'mech' : 'arm');
  } else share();
}
const sendK = () => send({ t: 'k', c: kit.mech, b: kit.mech === 'cus' ? CUS.mine() : 0, i: IRO.of(0, kit.mech) || 0 }),
  iAmReady = (p, m = 0) => {
    sendK();
    if (net.host) ready(0, p, m);
    else send({ t: 'go', p, m });
  };
function spawnMe(a) {
  resetLifts();
  wreckReset();
  me.wire = me.bell = null;
  raidNew(me);
  raidNew(ri);
  me.bow = ri.bow = null;
  me.fm = ri.fm = false;
  me.mk = ri.mk = me.mkc = 0;
  me.tv = ri.tv = me.tvc = me.ec = me.epc = me.jam = ri.jam = 0;
  mkAt = [0, 0];
  my.fw = op.fw = 0;
  me.dg = ri.dg = null;
  ptnOff(0);
  ptnOff(1);
  bunOff(0);
  bunOff(1);
  me.amp = ri.amp = me.apc = me.bnc = 0;
  me.spt = me.spc = 0;
  me.wcd = 0;
  me.bcd = me.xcd = 0;
  decoyOff(true);
  decoyOff(false);
  me.fl = false;
  me.adt = 0;
  me.pos.set(num(a[0]), num(a[1]), num(a[2]));
  me.vel.set(0, 0, 0);
  me.yaw = me.face = num(a[3]);
  me.pitch = -0.05;
  Object.assign(me, {
    gauge: 100,
    over: false,
    rel: 0,
    mel: null,
    melCool: 0,
    ground: true,
    dead: false,
    crouch: 0,
    stun: 0,
    sw: 0,
    ads: 0,
    thr: 0,
    guard: false,
    ham: null,
    vent: 0,
    tos: null,
    wv: 0,
    cd: 0,
    chg: 0,
    pc: 0,
    hold: 0,
    bt: 0,
    lag: 0,
    trig: 0,
    cloak: 0,
    reveal: 0,
    rage: 0,
    raged: false,
    lockT: 0,
    lockF: null,
    esc: false,
    drn: null,
    dcd: 0,
    hid: 0,
    hush: 0,
    ce: 1
  });
  skin(my, null);
  applyKit();
  camPos.set(me.pos.x, me.pos.y + 18.5, me.pos.z);
}
const dirs = [0, 1, 2, 3].map(() => ({ x: 0, z: 0, t: 0 }));
let dn = 0;
let seen,
  fightAt = 0,
  healF = 0,
  flashMsg = '',
  flashT = -9999;
function apply(r, e) {
  ref = r;
  if (r.map !== mapId && Object.hasOwn(MAPS, r.map)) setMap(r.map);
  if (r.phase === 'map') drawMaps();
  const a = ME(),
    b = 1 - a;
  if (e && typeof e === 'object') {
    if (typeof e.k === 'string') BND.k = e.k;
    const d = vec(V(), e.d, 1);
    const am = num(e.a, 500),
      st = num(e.st, 3),
      pt = V();
    if (e.clash) {
      for (const q of [me.pos, ri.pos])
        for (let i = 0; i < 10; i++)
          emit(
            bits,
            pt
              .copy(me.pos)
              .lerp(ri.pos, 0.5)
              .setY(me.pos.y + 11),
            rv(80),
            0.5,
            0.7,
            0,
            '#fff',
            '#ffb43c',
            40
          );
      const u = me.pos.clone().sub(ri.pos).setY(0).normalize();
      me.vel.copy(u).multiplyScalar(95).setY(16);
      me.mel = null;
      me.stun = 0.25;
      ri.stun = 0.25;
      bump(1.2);
      stop = 0.08;
      SMP.play('clash', 1);
    } else if (e.pd) {
      ptnHurt(e, e.to === a);
    } else if (e.emp) {
      empHit(e, e.to === a);
    } else if (e.mk) {
      mikiHit(e.to === a);
    } else if (e.slow) {
      raceSlow(e.to === a);
    } else if (e.goal) {
      goalFx(e, a);
    } else if (flowFx(e, a)) {
      /* 補給と限界突破 */
    } else if (e.heal) {
      if (e.to === a) {
        tone('sine', 520, 1040, 0.35, 0.3);
        healF = 1;
      }
    } else {
      const v = e.to === a ? me : ri;
      if (e.blk) {
        for (let i = 0; i < 8; i++)
          emit(
            bits,
            pt
              .copy(v.pos)
              .setY(v.pos.y + 10)
              .addScaledVector(d, -8),
            rv(50),
            0.4,
            0.6,
            0,
            '#eaffff',
            '#3ff0dc',
            30
          );
        tone('triangle', e.blk > 1 ? 900 : 1600, e.blk > 1 ? 90 : 700, 0.25, 0.3);
        if (e.par) {
          if (e.to === a) ri.stun = e.par;
          else {
            me.stun = 0.55;
            me.esc = false;
            me.mel = null;
            me.vel.addScaledVector(d, -70);
          }
        }
      }
      if (e.to === a && e.k === 'pile') op.phit = performance.now();
      /* 団子: 殻に弾かれた時と、弱点に当てた時 */
      if (e.dg && e.to !== a) {
        if (e.dg > 1) {
          hitT = 0.4;
          flashMsg = '弱点!';
          flashT = performance.now();
        } else tone('triangle', 2100, 1300, 0.08, 0.16);
      }
      if (e.lb) limbFx(e, e.to === a);
      if (e.ba) barFx(v, e.to === a, e.ba > 1);
      if (e.ba > 1) {
        flashMsg = e.to === a ? '崩された! 距離を取れ' : '崩した! 畳みかけろ';
        flashT = performance.now();
      }
      if (e.bk && e.to !== a) {
        hitT = 0.4;
        flashMsg = '背後!';
        flashT = performance.now();
      }
      if (e.k !== 'ring' && e.k !== 'therm' && !e.blk && am) omoHit(v === me ? my : op, v, d, am);
      if (e.to === a && e.k !== 'ring' && e.k !== 'therm') {
        const q = dirs[(dn = (dn + 1) % 4)];
        q.x = -d.x;
        q.z = -d.z;
        q.t = 1.4;
      }
      if (e.to === a) {
        if (me.hid && am) me.reveal = 0.8;
        const heavy =
          (num(e.kb) > 50 ||
            ['frag', 'rocket', 'sniper', 'shotgun', 'cannon', 'charge', 'shock', 'toss', 'drone', 'gl', 'ms'].includes(
              e.k
            )) &&
          !e.blk;
        if (!e.blk) {
          ouch = Math.max(ouch, heavy ? 1 : e.k === 'ring' || e.k === 'therm' ? 0.45 : 0.6);
          if (e.k === 'ring' || e.k === 'therm') tone('square', 220, 70, 0.12, 0.2);
          else if (Object.hasOwn(MEL, e.k))
            SMP.play(['knuckle', 'kata', 'bash', 'tackle'].includes(e.k) ? 'fist' : 'cut', 1);
          else if (heavy) SMP.play('big', 1);
          else {
            if (e.ba === 1) SMP.play('barr', 0.8);
            SMP.play('arm', e.ba === 1 ? 0.45 : 0.95);
          }
        }
        bump(heavy ? 1.3 : e.k === 'mini' ? 0.1 : 0.35);
        const kb =
          (e.kb
            ? num(e.kb, 200)
            : {
                frag: am,
                drone: am * 1.1,
                missile: 7,
                gl: am,
                ms: am * 1.1,
                flamer: 1,
                cannon: 5,
                auto: 16,
                dmr: 9,
                beam: 6,
                rocket: am * 1.1,
                shock: am * 3.4,
                toss: 45,
                shotgun: am * 0.8,
                cannon: am * 0.8,
                mega: am * 1.0,
                twin: am * 0.7,
                charge: 90,
                sniper: 25,
                bounce: 5,
                uzi: 2,
                pistol: 10,
                revolver: 16
              }[e.k] || 0) * (e.blk ? 0.3 : 1);
        me.vel.addScaledVector(d, kb);
        if (heavy && e.k !== 'sniper') me.vel.y += 14;
        /* 抜け出した直後は、続きを食らってもひるまない */
        if (st && !(me.esT > 0)) {
          me.stun = st;
          me.esc = !!e.esc;
          me.ham = null;
          me.chg = 0;
          me.mel = null;
          me.rel = 0;
          aimN = false;
          me.guard = false;
          tone('sawtooth', 1800, 120, 0.4, 0.2);
        }
      } else if (st) ri.stun = st;
    }
  }
  if (seen.alive[a] && !r.alive[a]) {
    me.dead = true;
    me.mel = null;
    me.ads = 0;
    me.stun = 0;
    aimN = false;
    my.arc.material.opacity = 0;
    explode(me.pos, true);
    bump(2);
  }
  if (seen.alive[b] && !r.alive[b]) {
    ri.alive = false;
    op.arc.material.opacity = 0;
    hitT = 0.35;
    explode(ri.pos, true);
  }
  if (r.life[a] !== seen.life[a] && r.alive[a]) {
    clearN();
    spawnMe(r.at[a]);
  }
  if (r.life[b] !== seen.life[b] && r.alive[b]) {
    ri.alive = true;
    ri.mel = null;
    ri.stun = 0;
    vec(ri.np, r.at[b]);
    ri.nv.set(0, 0, 0);
    ri.pos.copy(ri.np);
    ri.vel.set(0, 0, 0);
    ri.nyaw = ri.yaw = ri.face = num(r.at[b][3]);
    ri.npitch = 0;
    ri.nt = performance.now();
    smoClear();
  }
  barHud(r, a);
  ri.hp = (num(r.hp[b], 500) / num(r.max[b], 500)) * 100;
  $('hpu').style.width = clamp((num(r.hp[a], 500) / num(r.max[a], 500)) * 100, 0, 100) + '%';
  $('hpt').textContent = Math.ceil(num(r.hp[a], 500)) + ' / ' + num(r.max[a], 500);
  const gdm = MECHS[kit.mech].guard;
  $('shb').hidden = !gdm;
  $('shu').style.width = clamp((num(r.sh[a]) / SHIELD) * 100, 0, 100) + '%';
  $('shu').style.opacity = r.brk[a] ? 0.35 : 1;
  if (r.phase !== seen.phase) phaseAt = performance.now();
  $('hpu').style.background = r.hp[a] > r.max[a] * 0.35 ? '' : '#ff5b3a';
  $('kl').textContent = '自分';
  $('kn').textContent = (r.score[a] | 0) + ' - ' + (r.score[b] | 0);
  $('kr').textContent = net.name;
  if (r.phase === 'fight' && seen.phase !== 'fight') {
    fightAt = performance.now();
    tone('square', 700, 900, 0.35, 0.2);
  }
  if (r.phase !== seen.phase) {
    if (r.phase === 'map') {
      bandOff();
      unlock();
      mapSel = mapOk(pickMap) ? pickMap : 'city';
      show('map');
      say('');
      if (!net.host) send({ t: 'mv', k: mapSel });
    }
    if (r.phase === 'mech') {
      bandOff();
      warm();
      unlock();
      show('mech');
      say('');
    }
    if (r.phase === 'arm') {
      bandOff();
      warm();
      unlock();
      show('arm');
      say('');
    }
    if (r.phase === 'count') {
      bandOff();
      if (r.round === 1) mysNew();
      if (num(r.cs) > 5) STG.vs(num(r.cs));
      else tone('sawtooth', 90, 260, 0.5, 0.15);
      if (playing) show('none');
      else {
        panel('ラウンド ' + r.round, '出撃');
        autoEnter();
      }
    }
    if (['end', 'over'].includes(r.phase)) bandShow(r);
    if (r.phase === 'over')
      timers.push(
        setTimeout(() => {
          if (!net.on || ref.phase !== 'over') return;
          unlock();
          bandOff();
          resShow(ref);
          say('');
        }, 2400)
      );
  }
  if (PICKING() && r.ready[a] && !r.ready[b]) say(net.name + 'の決定を待ってる…');
  else if (PICKING() && !r.ready[a] && r.ready[b]) say(net.name + 'はもう決めた!');
  seen = { phase: r.phase, life: [...r.life], alive: [...r.alive] };
}
let beep = 0,
  auto1 = false;
function banner() {
  if (!net.on) {
    put('sub', '');
    return big('');
  }
  const n = performance.now(),
    a = ME(),
    t = (n - phaseAt) / 1000,
    p = ref.phase;
  let sub = '';
  const left = Math.max(0, Math.ceil(num(ref.secs) - t));
  for (const q of document.querySelectorAll('.tm')) q.textContent = PICKING() ? left + '秒' : '';
  if (PICKING() && left < 1 && !ref.ready[a] && !auto1) {
    auto1 = true;
    decide();
  }
  if (!PICKING() || left > 1) auto1 = false;
  if (PICKING()) big('');
  else if (p === 'over' || p === 'end') big('');
  else if (p === 'lobby') big(net.name + 'の出撃を待ってる');
  else if (p === 'count') {
    const c = Math.max(1, Math.ceil(num(ref.cs, 60) - t));
    big((modeOf().quick ? '' : 'ラウンド ' + ref.round + '\n') + c);
    if (c !== beep) {
      beep = c;
      if (c < 4 && !LAUNCH.on) tone('square', 440, 440, 0.12, 0.15);
    }
  } else
    big(
      n - flashT < 900
        ? flashMsg
        : me.stun > 0.05 && me.esc
          ? 'Shiftで抜け出せ!'
          : me.stun > 0.3
            ? 'スタン!'
            : shots.some(s => s.on && s.enemy && s.home === me && s.k === 'swarm' && s.ph > 0)
              ? '上からミサイル! 走れ!'
              : ri.lockT >= 1
                ? 'ロックオンされてる!'
                : ri.drn && !ri.drn.x && ri.drn.p.distanceTo(me.pos) < 190
                  ? 'ドローン接近! 撃ち落とせ'
                  : outside(me.pos)
                    ? 'リングの外! 中へ戻れ'
                    : modeBig()
                      ? modeBig()
                      : t < 1.2
                        ? modeOf().quick
                          ? 'スタート!'
                          : '戦闘開始!'
                        : ''
    );
  /* 上の時計: リングが縮み始めるまで。縮み始めたら赤くなり、閉じきるまで */
  if (p === 'fight') {
    const rg = modeOf().ring,
      w = Math.ceil((modeOf().wait || TUNE.ringWait) - t),
      q = !rg ? Math.floor(t) : w > 0 ? w : Math.max(0, shrT() + 60 + w);
    put('scT', ((q / 60) | 0) + ':' + String(q % 60).padStart(2, '0'));
    if (rg && w <= 0) sub = 'リング縮小中';
    $('sc').classList.toggle('hot', !!rg && w <= 0);
  }
  put('sub', sub);
}
setInterval(() => {
  if (!net.on) return;
  const m = me.mel,
    f = v => Math.round(v * 100) / 100;
  send({
    t: 's',
    q: ++net.seq,
    p: me.pos.toArray().map(f),
    z: f(net.tk || 0),
    /* タブを離れるなどで時間が止まっている間は、速さ0で送る(相手の画面で走り続けて見えないように) */
    v: performance.now() - (net.tk || 0) > 250 ? [0, 0, 0] : me.vel.toArray().map(f),
    y: f(me.yaw),
    x: f(me.pitch),
    b:
      (me.boost ? 1 : 0) |
      (me.jet ? 2 : 0) |
      (me.ground ? 4 : 0) |
      (me.rel ? 8 : 0) |
      (me.guard ? 16 : 0) |
      (me.lockF === ri && me.lockT > 0 ? 32 : 0) |
      (me.lockF === ri && me.lockT >= 1 ? 64 : 0) |
      (me.charging ? 128 : 0) |
      (me.cloak > 0.6 ? 256 : 0) |
      (me.rage > 0 ? 512 : 0) |
      (me.wv > 0.28 ? 1024 : 0) |
      (me.tb > 0 && !me.mel ? 2048 : 0) |
      (bowOn(me) ? 4096 : 0) |
      (me.fm ? 8192 : 0) |
      (me.mk > 0 ? 16384 : 0) |
      (me.tv > 0 ? 32768 : 0),
    o: me.tos ? [0, ...me.tos.p.toArray().map(f)] : 0,
    h: me.ham ? [me.ham.ph === 'spin' ? 0 : me.ham.ph === 'out' ? 1 : 2, ...me.ham.p.toArray().map(f)] : 0,
    j: MP.zero && me.pw > 0 && me.th ? [...me.th.toArray().map(f), f(me.pw)] : 0,
    n: me.wr ? [f(me.wr.n.x), f(me.wr.n.z)] : 0,
    u: me.wire ? me.wire.p.toArray().map(f) : 0,
    rd: raidOut(me),
    pa: ptnOut(),
    g: dgOut(me),
    l: me.bell ? me.bell.p.toArray().map(f) : 0,
    d: me.drn ? [...me.drn.p.toArray().map(f), f(me.drn.yaw), f(me.drn.pitch)] : 0,
    e: [WK.indexOf(kit.far), WK.indexOf(kit.near), WK.indexOf(kit.mel), NK.indexOf(me.nk)],
    k2: m ? m.k : 0,
    w: WK.indexOf(me.wep),
    c: me.mech,
    m: m ? [...m.d.toArray().map(f), f(m.swing), m.i] : 0
  });
  banner();
  if (performance.now() - net.last > 10000) drop(net.name + 'との接続が切れた');
}, 33);
