/* ===== 遊び方(モード) =====
   決闘のほかに、3対3・バトロワ・レース・球技・協力。どれも「部屋主が審判」のしくみ(online.js)の上に乗る。
   ref.mode=今の遊び方。倒された時の扱い(modeDown)と、ラウンドの始まり(modeBegin)だけがモードごとに違う */
const MODES = {
  duel: { name: '決闘', info: '1対1。3本先取', sup: true, ring: true, duel: true },
  team: { name: '3対3', info: '仲間のCOM2機と組む。先に12機撃破', team: true, sup: true, crew: 4, goal: 12, back: 4 },
  royale: { name: 'バトロワ', info: '8機で最後の1機まで。リングが早く縮む', sup: true, ring: true, crew: 6, wait: 25 },
  race: { name: 'レース', info: '門をくぐって2周。撃って妨害してよい', back: 1.6, laps: 2 },
  ball: { name: '球技', info: '球を撃って、蹴って、相手のゴールへ。3点先取', back: 3, map: 'dome' },
  riku: {
    name: '陸戦',
    info: '重い機体で撃ち合う決闘。3本先取。壁走りと空中ダッシュはなし',
    sup: true,
    ring: true,
    heavy: true,
    duel: true
  },
  rikut: {
    name: '陸戦 3対3',
    info: '重い機体の小隊戦。仲間のCOM2機と、先に8機撃破',
    sup: true,
    heavy: true,
    team: true,
    crew: 4,
    goal: 8,
    back: 5
  },
  coop: { name: '協力', info: '友達と2人で、押し寄せる敵を5波しのぐ', sup: true, crew: 6, back: 8, friend: true }
};
const modeOf = () => MODES[ref.mode] || MODES.duel;
let pickMode = 'duel';
try {
  const v = localStorage.getItem('hako-mode');
  if (Object.hasOwn(MODES, v)) pickMode = v;
} catch {}
/* 0番と1番のチーム。協力の時だけ同じ */
const teamOf = j => (ref.mode === 'coop' ? 0 : j),
  isDuel = () => !!modeOf().duel;
/* ----- ラウンドの始まり(部屋主) ----- */
function modeBegin() {
  const M = modeOf();
  ref.rank = [0, 0];
  ref.lap = [0, 0];
  ref.gates = 0;
  ref.wave = 0;
  ref.crew = 0;
  ref.clear = 0;
  crewNew();
  if (M.team) ref.crew = [0, 1, 0, 1].map((t, i) => crewSpec(t, i, 85));
  else if (M === MODES.royale) ref.crew = Array.from({ length: 6 }, (_, i) => crewSpec(10 + i, i, 80));
  else if (M === MODES.coop) waveStart(1);
  else if (M === MODES.race) {
    ref.gates = raceCourse();
    const g = ref.gates,
      n = g.length,
      p = g[n - 1],
      a = Math.atan2(p[0] - g[0][0], p[2] - g[0][2]),
      s = [Math.cos(a) * 9, -Math.sin(a) * 9];
    ref.at = [-1, 1].map(q => [p[0] + s[0] * q, p[1] - 9, p[2] + s[1] * q, a]);
  } else if (M === MODES.ball) {
    ref.at = ballSeat();
    ballReset();
  }
  if (M.team || M === MODES.coop) {
    const a = modeSpot(0),
      b = modeSpot(M === MODES.coop ? 0 : 1);
    if (a && b) ref.at = [a, b];
  }
}
/* 立てる場所を探す。敵から離れた所を選ぶ */
function modeSpot(j, far = 170) {
  const foe = [];
  if (net.on) for (const i of [0, 1]) if (teamOf(i) !== j && ref.alive[i]) foe.push([me, ri][i].pos);
  for (const f of CRW) if (f.alive && f.team !== j) foe.push(f.pos);
  let best = null,
    bs = -1;
  const L = Math.min(LIM - 50, 330);
  for (let i = 0; i < 160; i++) {
    const x = (R() * 2 - 1) * L,
      z = (R() * 2 - 1) * L,
      y = MP.zero ? 100 + R() * 90 : groundY(x, z);
    if (MP.zero ? !zeroFree(V(x, y, z), 16) : !freeSpot(x, z, y) || y < -4) continue;
    if (MP.zero ? false : ceilAt(V(x, y, z), y, 4, 17) < y + 60) continue;
    const d = foe.length ? Math.min(...foe.map(q => Math.hypot(q.x - x, q.z - z))) : far,
      s = -Math.abs(d - far) + R() * 30;
    if (!best || s > bs) {
      bs = s;
      best = [x, y, z, Math.atan2(x, z)];
    }
  }
  return best;
}
/* 倒された。by=-1 は敵のCOM機やリング(部屋主) */
function modeDown(by, to) {
  const M = modeOf();
  if (M.team) {
    if (teamPoint(1 - to)) return;
  } else if (M === MODES.royale) {
    ref.rank[to] = aliveN() + 1;
    royaleEnd();
    return;
  } else if (M === MODES.coop) {
    if (!ref.alive[0] && !ref.alive[1]) {
      modeEnd(0);
      return;
    }
  }
  modeBack(to, M.back || 3);
}
const aliveN = () => (ref.alive[0] ? 1 : 0) + (ref.alive[1] ? 1 : 0) + CRW.filter(f => f.alive).length;
function teamPoint(t) {
  ref.score[t]++;
  if (ref.score[t] < modeOf().goal) return false;
  modeEnd(t);
  return true;
}
/* バトロワの終わり: 人(とCOMの対戦相手)が全滅したか、最後の1機になった */
function royaleEnd() {
  const n = aliveN(),
    hu = COM.on ? [0] : [0, 1];
  if (n > 1 && hu.some(j => ref.alive[j])) return;
  for (const j of [0, 1]) if (!ref.rank[j]) ref.rank[j] = ref.alive[j] && n === 1 ? 1 : COM.on && j ? n : 1;
  modeEnd(ref.rank[0] <= ref.rank[1] ? 0 : 1);
}
function modeEnd(w) {
  ref.win = w;
  ref.phase = 'over';
  ref.ready = [false, false];
}
/* しばらくしてから復帰する */
function modeBack(j, sec, at) {
  const n = ref.round;
  later(() => {
    if (ref.phase !== 'fight' || ref.round !== n || ref.alive[j]) return;
    const g = ref.mode === 'race' && ref.gates;
    let s = at;
    if (g) {
      /* 最後にくぐった門の前から、次の門へ向いて */
      const a = g[(ref.lap[j] + g.length - 1) % g.length],
        b = g[ref.lap[j] % g.length];
      s = [a[0], a[1] - 9, a[2], Math.atan2(a[0] - b[0], a[2] - b[2])];
    } else if (ref.mode === 'ball') s = ballSeat()[j];
    s = s || modeSpot(teamOf(j)) || ref.at[j];
    ref.at[j] = s;
    ref.life[j]++;
    ref.alive[j] = true;
    ref.mech[j] = [kit.mech, theirs.mech][j];
    ref.bmax[j] = barOf(ref.mech[j]);
    ref.max[j] = MECHS[ref.mech[j]].hp - ref.bmax[j];
    ref.hp[j] = ref.max[j];
    ref.bar[j] = ref.bmax[j];
    ref.sh[j] = SHIELD;
    ref.brk[j] = ref.pg[j] = ref.sp[j] = ref.pt[j] = ref.pm[j] = 0;
    share();
  }, sec * 1000);
}
/* COM機やリングから、人(0番か1番)が受けるダメージ */
function modeHurt(j, dmg, d, k = 'rifle') {
  if (ref.phase !== 'fight' || !ref.alive[j]) return;
  const v = [me, ri][j],
    n = performance.now(),
    face = -Math.sin(v.yaw) * d.x - Math.cos(v.yaw) * d.z,
    e = { to: j, k, d: d.toArray(), a: 0, st: 0 };
  if (v.mk > 0) return;
  if (v.guard && face < -0.3) dmg *= 0.2;
  if (bowOn(v) && face < -0.3) dmg *= BOW.cut;
  dmg *= purgeDf(j, v) * (n - brkAt[j] < FLOW.brk * 1000 ? FLOW.brkMul : 1);
  barAt[j] = hitAt[j] = n;
  const q = Math.min(ref.bar[j], dmg);
  if (q > 0) {
    ref.bar[j] -= q;
    e.ba = ref.bar[j] > 0.01 ? 1 : 2;
    if (e.ba > 1) {
      ref.bar[j] = 0;
      brkAt[j] = n;
    }
  }
  e.a = dmg;
  ref.hp[j] = Math.max(0, ref.hp[j] - (dmg - q));
  if (k !== 'ring') limbHit(j, R() < 0.22 ? 1 : R() < 0.3 ? 2 : 0, dmg - q, e);
  if (ref.od && !(ref.ox[j] > 0)) ref.od[j] = Math.min(100, ref.od[j] + dmg * FLOW.take);
  purgeOpen(j);
  if (ref.hp[j] <= 0) {
    ref.alive[j] = false;
    modeDown(-1, j);
  }
  share(e);
}
/* ----- 協力: 敵の波 ----- */
function waveStart(n) {
  ref.wave = n;
  crewNew();
  ref.crew = Array.from({ length: Math.min(6, 2 + n) }, (_, i) => crewSpec(1, i, 34 + n * 8));
}
/* ----- 部屋主の時計(毎コマ) ----- */
let waveT = 0;
function modeTick(dt) {
  if (!net.on || !net.host || ref.phase !== 'fight') return;
  crewThink(dt);
  if (ref.mode === 'coop' && ref.crew && CRW.length && !CRW.some(f => f.alive)) {
    waveT += dt;
    if (waveT > 3) {
      waveT = 0;
      if (ref.wave >= 5) {
        ref.clear = 1;
        modeEnd(0);
      } else {
        waveStart(ref.wave + 1);
        for (const j of [0, 1]) if (ref.alive[j]) ref.hp[j] = Math.min(ref.max[j], ref.hp[j] + 30);
      }
      share();
    }
  } else waveT = 0;
  if (ref.mode === 'race') raceTick(dt);
  if (ref.mode === 'ball') ballTick(dt);
}
/* 協力の時、友達の頭の上に出す印 */
const PALM = mesh(new T.ConeGeometry(1.8, 3.2, 4).rotateX(PI), new T.MeshBasicMaterial({ color: '#7ffff0' }), false);
PALM.visible = false;
scene.add(PALM);
/* 両方の画面(毎コマ) */
function modeDraw(dt) {
  modeTick(dt);
  crewDraw(dt);
  raceDraw(dt);
  ballDraw(dt);
  /* 味方の友達は foes にいないので、ここで動かす */
  if (net.on) {
    const ally = ref.mode === 'coop',
      i = foes.indexOf(ri);
    if (ally && i >= 0) foes.splice(i, 1);
    if (!ally && i < 0) foes.unshift(ri);
    if (ally) rival(dt);
    PALM.visible = ally && ri.alive;
    PALM.position.set(ri.pos.x, ri.pos.y + 24 + Math.sin(time * 4), ri.pos.z);
  } else PALM.visible = false;
  /* 倒されて復帰がない時は、残っている人を追いかけて見る */
  if (net.on && me.dead && ref.phase === 'fight' && (ref.mode === 'royale' || ref.mode === 'coop') && ri.alive)
    me.pos.lerp(ri.pos, 1 - Math.exp(-3 * dt));
}
/* ----- 表示 ----- */
let downAt = 0;
function modeScore(r, a) {
  const m = r.mode,
    b = 1 - a,
    n = v => `<b class="sn">${v}</b>`,
    al = CRW.filter(f => f.alive).length;
  if (modeOf().team) return [n(r.score[a] | 0), n(r.score[b] | 0)];
  if (m === 'royale') return [`残り ${n(al + (r.alive[0] ? 1 : 0) + (r.alive[1] ? 1 : 0))}機`, ''];
  if (m === 'coop') return [`第${r.wave | 0}波`, `敵 ${n(al)}`];
  if (m === 'race' && Array.isArray(r.gates)) {
    const N = r.gates.length * MODES.race.laps,
      [x, y] = [r.lap[a] | 0, r.lap[b] | 0];
    return [`${n(x)}/${N}`, `${n(y)}/${N}`];
  }
  return [pips(r.score[a]), pips(r.score[b])];
}
let mscK = '';
function modeHud() {
  if (!net.on) return;
  const a = ME(),
    q = modeScore(ref, a),
    k = q.join('|');
  if (k !== mscK) {
    mscK = k;
    $('scA').innerHTML = q[0];
    $('scB').innerHTML = q[1];
  }
  const e = $('gm'),
    g = Array.isArray(ref.gates) && ref.phase === 'fight' && ref.gates[(ref.lap[a] | 0) % ref.gates.length],
    b = ref.mode === 'ball' && BAL.on;
  e.hidden = !(g || b);
  if (g) edgeMark(e, tmp.set(num(g[0]), num(g[1]) + 18, num(g[2])), Math.round(tmp.distanceTo(me.pos)) + 'm');
  else if (b) edgeMark(e, tmp.copy(BAL.p).setY(BAL.p.y + 13), '球');
}
/* 倒されている間や、モードの合図。空なら、いつもの文字を出す */
function modeBig() {
  if (!net.on || ref.phase !== 'fight' || isDuel()) return '';
  const a = ME();
  if (!ref.alive[a]) {
    if (!downAt) downAt = performance.now();
    if (ref.mode === 'royale') return ref.rank[a] + '位\n友達を見守り中';
    const s = Math.ceil((modeOf().back || 3) - (performance.now() - downAt) / 1000);
    return s > 0 ? '復帰まで ' + s : '';
  }
  downAt = 0;
  return '';
}
