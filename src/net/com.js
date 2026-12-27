/* ===== COM =====
   友達との対戦と同じ進行に、通信の代わりに自前の頭脳をつなぐ。こちらが部屋主になり、COMの命中もここで判定する */
/* 強さは狙いの正確さより、立ち回り(tac)と避ける上手さ(ag)で付ける。
   err=狙いのずれ tr=相手の動きへの付いていきやすさ(小さいほど、切り返しに置いていかれる)
   fc=見続けた時に狙いが良くなる上限 */
const CLV = [
  {
    n: '弱い',
    re: 1.05,
    err: 13,
    lead: 0.2,
    tr: 1.2,
    mv: 0.75,
    ag: 0.2,
    tac: 0.15,
    fire: 0.36,
    dmg: 0.45,
    turn: 2.4,
    fc: 1.1
  },
  {
    n: '普通',
    re: 0.75,
    err: 10,
    lead: 0.5,
    tr: 1.7,
    mv: 0.9,
    ag: 0.5,
    tac: 0.5,
    fire: 0.55,
    dmg: 0.62,
    turn: 3.2,
    fc: 1.3
  },
  {
    n: '強い',
    re: 0.5,
    err: 7.5,
    lead: 0.75,
    tr: 2.3,
    mv: 1,
    ag: 0.8,
    tac: 0.85,
    fire: 0.78,
    dmg: 0.8,
    turn: 4.2,
    fc: 1.6
  },
  { n: '鬼', re: 0.3, err: 6, lead: 0.95, tr: 2.8, mv: 1, ag: 1, tac: 1, fire: 1, dmg: 1, turn: 6, fc: 1.8 }
];
const CRANGE = {
  uzi: 45,
  shotgun: 28,
  revolver: 42,
  mini: 75,
  rifle: 95,
  pistol: 85,
  bounce: 80,
  sniper: 170,
  bazooka: 95,
  swarm: 140,
  drone: 170,
  flamer: 34,
  launcher: 80,
  mortar: 140,
  cannon: 100,
  mg: 85,
  mega: 150,
  twin: 110,
  smg: 42,
  burst: 105,
  dmr: 165,
  lmg: 80,
  auto: 28,
  beam: 120,
  gat: 75,
  coil: 110,
  needle: 60,
  arc: 42,
  kugi: 45,
  mori: 80,
  mute: 90,
  yumi: 120,
  futa: 45
};
const COM = {
    on: false,
    lv: 1,
    mech: 'std',
    far: 'smg',
    near: 'uzi',
    wep: 'rifle',
    nk: 'frag',
    p: V(),
    v: V(),
    life: -1
  },
  comPend = {};
const pickOne = a => a[(R() * a.length) | 0];
function comStart(lv) {
  if (net.peer) net.peer.destroy();
  net.peer = null;
  Object.assign(COM, { on: true, lv, life: -1, key: '' });
  net.host = true;
  net.code = '';
  net.conn = { open: true, send: comHear, close() {} };
  if (!NG.n && !MP.zero && !MODES[pickMode].quick) navInit();
  solo = false;
  duel('COM ' + CLV[lv].n);
  say('');
}
/* 対戦相手に送るはずの知らせを受け取る */
function comHear(m) {
  if (!COM.on) return;
  net.last = performance.now();
  if (m.t === 'dk') {
    if (ri.drn) comDroneEnd(true);
    return;
  }
  if (m.t !== 'r') return;
  const r = m.r,
    e = m.e,
    p = r.phase,
    key = p + r.round + '/' + r.score;
  if (p === 'map') {
    /* COM は票を入れない。自分が選んだ所に決まる */
    if (!r.ready[1] && COM.key !== key) later(() => COM.on && ref.phase === 'map' && ready(1, 'map'), 120);
    COM.key = key;
    return;
  }
  if ((p === 'mech' || p === 'arm') && !r.ready[1] && COM.key !== key) {
    COM.key = key;
    comWear();
    /* 近接は、半分は機体の物、半分は選べる物 */
    COM.mel = pickOne(['own', 'own', 'own', 'own', 'katana', 'spear', 'saw', 'knuckle']);
    if (p === 'mech') {
      const o = COM.mech;
      do COM.mech = pickOne([...Object.keys(MECHS).filter(k => k !== 'cus' && !hidM(k)), 'cuo']);
      while (COM.mech === o && o !== 'cuo');
      if (COM.mech === 'cuo') {
        theirs.b = CUS.forCom();
        MECHS.cuo = CUS.mech(theirs.b);
      }
    } else if (COM.mech === 'cuo') {
      const w = CUS.load(theirs.b.p),
        q = [w.c, w.s].filter(k => k && (WEAPONS[k].type === 'gun' || k === 'drone'));
      COM.far = q[1] || q[0] || MECHS.cuo.gun;
      COM.near = q[0] || MECHS.cuo.gun;
      COM.nk = pickOne(['frag', 'frag', 'emp', 'smoke']);
    } else {
      COM.far = pickOne(POOL.filter(k => k !== MECHS[COM.mech].gun));
      COM.near = pickOne(POOL.filter(k => k !== MECHS[COM.mech].gun && k !== COM.far));
      COM.nk = pickOne(['frag', 'frag', 'emp', 'smoke', 'flash']);
    }
    theirs.mech = COM.mech;
    later(
      () => {
        if (COM.on && ref.phase === p) ready(1, p);
      },
      700 + R() * 1300
    );
  } else if (p === 'over') {
    COM.key = key;
    if (r.ready[0] && !r.ready[1])
      later(() => {
        if (COM.on && ref.phase === 'over') ready(1, 'over');
      }, 400);
  } else if (p !== 'mech' && p !== 'arm') COM.key = key;
  if (e && e.to === 1 && !e.clash && !e.heal) {
    const d = vec(V(), e.d, 1),
      kb =
        (e.kb ||
          {
            frag: 30,
            rocket: 40,
            drone: 40,
            shotgun: 32,
            charge: 90,
            sniper: 25,
            hammer: 70,
            shock: 80,
            toss: 45,
            missile: 7
          }[e.k] ||
          4) * (e.blk ? 0.3 : 1);
    COM.v.addScaledVector(d, kb);
    COM.hurt = 1.2;
    if (R() < CLV[COM.lv].ag && !(COM.dodge > 0)) {
      COM.dodge = 0.55;
      COM.side *= -1;
    }
  }
}
/* 道順: 地図を升目に分け、目的地からの遠さを全升に書く。COMは数字が小さい方へ進む */
/* 道順: 升目ごとに立てる床を全部(地下・地上・屋上)書き出し、つながりを調べておく */
const NG = { c: 12, n: 0 };
function navInit() {
  /* 広いマップでは升目を粗くして、道を探す手間を増やさない */
  const c = (NG.c = MP.big ? 20 : 12),
    n = Math.ceil((LIM * 2) / c) + 1,
    bk = new Map(),
    B = 24,
    key = (i, j) => i * 1000 + j,
    LF = WORLD[mapId].lifts || [],
    lb = new Set(LF.map(l => l.b));
  for (const b of solids)
    if (!lb.has(b))
      for (let i = Math.floor((b.x0 - 6) / B); i <= Math.floor((b.x1 + 6) / B); i++)
        for (let j = Math.floor((b.z0 - 6) / B); j <= Math.floor((b.z1 + 6) / B); j++) {
          const k = key(i, j);
          let a = bk.get(k);
          if (!a) bk.set(k, (a = []));
          a.push(b);
        }
  const near = (x, z) => bk.get(key(Math.floor(x / B), Math.floor(z / B))) || [],
    hit = (x, z, y, q) => {
      for (const b of near(x, z)) if (b.h > y + 2.5 && (b.y0 || 0) < y + 16 && inB(b, x, z, q)) return true;
      return false;
    };
  const X = [],
    Y = [],
    Z = [],
    C = [],
    G = [],
    L = [],
    cell = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = Math.min(LIM, i * c - LIM),
        z = Math.min(LIM, j * c - LIM),
        cs = [],
        ys = [],
        g = groundH(x, z),
        un = GH.u && maskAt(x, z) === 1;
      ys.push([g, 1]);
      if (un) ys.push([GH.fl, 1]);
      const S = near(x, z).filter(b => inB(b, x, z, 4.5));
      for (const b of S)
        if (inB(b, x, z, 0) && !b.nf && !b.sl && b.h < 230 && !(b.h < g - 0.5 && (!un || b.h > GH.ce - 2)))
          ys.push([b.h, 0]);
      ys.sort((a, b) => a[0] - b[0]);
      let last = -1e9;
      for (const [y, gr] of ys) {
        if (y - last < 2.5 || hit(x, z, y, 4)) continue;
        last = y;
        let ce = 1e9;
        for (const b of S) if (b.y0 && b.y0 > y + 14 && b.y0 < ce) ce = b.y0;
        let lf = null;
        for (const l of LF) if (x > l.b.x0 && x < l.b.x1 && z > l.b.z0 && z < l.b.z1 && Math.abs(l.lo - y) < 5) lf = l;
        cs.push(X.length);
        X.push(x);
        Y.push(y);
        Z.push(z);
        C.push(ce);
        G.push(gr);
        L.push(lf);
      }
      cell.push(cs);
    }
  /* E[t] = tへ入る辺: 元, 長さ, 上がる高さ, 歩ける, 昇降機 */
  const E = X.map(() => []);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      for (const a of cell[j * n + i])
        for (let q = -1; q < 2; q++)
          for (let w = -1; w < 2; w++) {
            const I = i + q,
              J = j + w;
            if ((!q && !w) || I < 0 || J < 0 || I >= n || J >= n) continue;
            for (const b of cell[J * n + I]) {
              const up = Y[b] - Y[a],
                m = Math.max(Y[a], Y[b]),
                lf = L[a] && up > 8 && Y[b] <= L[a].hi + 4;
              if (up > (lf ? 400 : 64) || (up > 0 ? C[a] : C[b]) < m + 17) continue;
              const l = Math.hypot(q, w) * c;
              let bad = false,
                walk = up <= 3;
              if (!walk && G[a] && G[b] && up < 1.15 * l) walk = true;
              for (const t of [0.33, 0.67]) {
                const x = lerp(X[a], X[b], t),
                  z = lerp(Z[a], Z[b], t),
                  yy = walk ? lerp(Y[a], Y[b], t) : m;
                if (hit(x, z, Math.max(yy, walk ? -1e9 : m), 2.5) || groundH(x, z, m + 2) > m + 3) {
                  bad = true;
                  break;
                }
              }
              if (
                bad &&
                walk &&
                !hit(lerp(X[a], X[b], 0.5), lerp(Z[a], Z[b], 0.5), m, 2.5) &&
                groundH((X[a] + X[b]) / 2, (Z[a] + Z[b]) / 2, m + 2) < m + 3
              ) {
                bad = false;
                walk = up <= 3;
              }
              if (!bad) E[b].push([a, l, up, walk ? 1 : 0, lf ? 1 : 0]);
            }
          }
  Object.assign(NG, {
    n,
    X,
    Y,
    Z,
    L,
    E,
    cell,
    d: new Float64Array(X.length),
    nx: new Int32Array(X.length),
    nf: new Uint8Array(X.length)
  });
}
function navNode(x, y, z) {
  const c = NG.c,
    n = NG.n,
    i0 = clamp(Math.round((x + LIM) / c), 0, n - 1),
    j0 = clamp(Math.round((z + LIM) / c), 0, n - 1);
  let b = -1,
    bs = 1e9;
  {
    const r = 2;
    for (let i = i0 - r; i <= i0 + r; i++)
      for (let j = j0 - r; j <= j0 + r; j++) {
        if (i < 0 || j < 0 || i >= n || j >= n) continue;
        for (const k of NG.cell[j * n + i]) {
          const dy = y - NG.Y[k],
            s = Math.hypot(NG.X[k] - x, NG.Z[k] - z) + (dy < -5 ? 60 - dy * 2 : Math.abs(dy) * 0.8);
          if (s < bs) {
            bs = s;
            b = k;
          }
        }
      }
  }
  return b;
}
onMap.push(() => {
  NG.n = 0;
});
function navTo(x, y, z, climb, p) {
  if (!NG.n) navInit();
  const d = NG.d.fill(1e9),
    nx = NG.nx.fill(-1),
    nf = NG.nf,
    h = [],
    push = (k, i) => {
      let a = h.length;
      h.push([k, i]);
      while (a) {
        const b = (a - 1) >> 1;
        if (h[b][0] <= k) break;
        h[a] = h[b];
        a = b;
      }
      h[a] = [k, i];
    },
    pop = () => {
      const t = h[0],
        e = h.pop();
      if (h.length) {
        let a = 0;
        for (;;) {
          let b = a * 2 + 1;
          if (b >= h.length) break;
          if (b + 1 < h.length && h[b + 1][0] < h[b][0]) b++;
          if (h[b][0] >= e[0]) break;
          h[a] = h[b];
          a = b;
        }
        h[a] = e;
      }
      return t;
    };
  const s = navNode(x, y, z),
    e = p ? navNode(p.x, p.y, p.z) : -1;
  if (s < 0) return;
  d[s] = 0;
  push(0, s);
  let lim = 1e9;
  while (h.length) {
    const [k, i] = pop();
    if (k > d[i]) continue;
    if (k > lim) break;
    if (i === e) lim = k + 60;
    for (const [a, l, up, wk, lf] of NG.E[i]) {
      const q = k + l + (up > 3 ? (wk ? up * 0.7 : lf ? 25 + up * 0.45 : up * climb + 14) : up < -25 ? 6 : 0);
      if (q < d[a]) {
        d[a] = q;
        nx[a] = i;
        nf[a] = wk | (lf << 1);
        push(q, a);
      }
    }
  }
}
/* 次に向かう点。walk=歩いて行ける, wait=昇降機で待つ */
function navNext(p) {
  const o = V(p.x, p.y, p.z);
  if (!NG.n) return o;
  let i = navNode(p.x, p.y, p.z);
  if (i < 0 || NG.nx[i] < 0) return o;
  const R3 = (q, w, x) => {
    q.walk = w;
    q.wait = x;
    q.on = true;
    return q;
  };
  for (const l of WORLD[mapId].lifts || [])
    if (
      p.x > l.b.x0 - 3 &&
      p.x < l.b.x1 + 3 &&
      p.z > l.b.z0 - 3 &&
      p.z < l.b.z1 + 3 &&
      p.y > l.lo + 2 &&
      p.y < l.hi + 3 &&
      Math.abs(p.y - l.y) < 4
    ) {
      /* 乗っている */ let k = i,
        m = 0;
      while (k >= 0 && m++ < 3) {
        const t = NG.nx[k];
        if (t < 0) break;
        if (NG.Y[t] > l.lo + 8) {
          if (p.y >= NG.Y[t] - 2.4) return R3(V(NG.X[t], NG.Y[t], NG.Z[t]), true, false);
          if (l.y > l.hi - 0.5) return R3(V(NG.X[t], NG.Y[t], NG.Z[t]), false, false);
          return R3(V(l.x, p.y, l.z), true, true);
        }
        k = t;
      }
    }
  let w = true,
    y = NG.Y[i];
  for (let k = 0; k < 3; k++) {
    const t = NG.nx[i];
    if (t < 0) break;
    if (NG.nf[i] & 2) {
      const l = NG.L[i];
      return R3(V(l.x, NG.Y[i], l.z), true, Math.hypot(p.x - l.x, p.z - l.z) < 5);
    }
    const wk = !!(NG.nf[i] & 1);
    if (k && (!wk || !w || Math.abs(NG.Y[t] - NG.Y[i]) > 5)) break;
    w = wk;
    i = t;
    if (NG.Y[i] < p.y - 5) break;
    y = Math.max(y, NG.Y[i]);
    if (!w) {
      const q = V(NG.X[i], NG.Y[i], NG.Z[i]);
      return R3(q, false, false);
    }
    if (k && Math.abs(NG.Y[i] - p.y) > 5) break;
  }
  return R3(V(NG.X[i], NG.Y[i], NG.Z[i]), w, false);
}
const abSeen = (eye, f) => {
  const d = f.pos
      .clone()
      .setY(f.pos.y + 9)
      .sub(eye),
    l = d.length();
  return l < 260 && cast(eye, d.divideScalar(l), l) > l - 6;
};
const comDir = () => me.pos.clone().sub(ri.pos).normalize();
let comPart = 0;
function comHit(s, f, q) {
  const wp = WEAPONS[s.k];
  let a = (s.mul / (wp.pellets || 1)) * 1.35 ** s.b;
  if (wp.min && s.dist < wp.min) a *= 0.5;
  a *= lerp(1, wp.low, clamp((s.dist - wp.near) / (wp.far - wp.near), 0, 1));
  if (f && f.ptn) return ptnDmg(0, a * wp.dmg);
  comPend[s.k] = (comPend[s.k] || 0) + a;
  comPart = q ? limbAt(me, q) : 0;
}
function comFlush() {
  for (const k in comPend) {
    const a = comPend[k];
    delete comPend[k];
    judge(1, 0, k, a, ref.life[0], comDir(), comPart);
  }
}
function comArea(k, c, mul) {
  const n = BLAST[k];
  if (!n || k === 'smoke' || me.dead) return;
  if (AB[0].f && n.dmg) {
    const l = AB[0].f.pos.distanceTo(c);
    if (l < n.r) ptnDmg(0, n.dmg * mul * clamp(1.15 - (l / n.r) * 0.8, 0.3, 1));
  }
  if (me.drn && me.drn.p.distanceTo(c) < n.r * 0.6 && k !== 'emp') {
    endDrone(WEAPONS.drone.cd);
  }
  const b = me.pos.clone();
  b.y += 9;
  const l = b.distanceTo(c);
  if (l > n.r + 5) return;
  const d = b.clone().sub(c).normalize();
  if (l > 8 && cast(c.clone().setY(c.y + 1.5), d, l) < l - 9) return;
  judge(1, 0, k, clamp(1.15 - (l / (n.r + 5)) * 0.8, 0.3, 1) * mul, ref.life[0], d);
}
function comDroneEnd(shot) {
  const d = ri.drn;
  if (!d) return;
  popN(shot ? 'missile' : 'drone', d.p.clone(), 0, false);
  ri.drn = null;
  COM.dcd = 10;
}
function comFire(k, aim) {
  const b = COM,
    L = CLV[b.lv],
    wp = WEAPONS[k],
    l = aim.distanceTo(ri.pos),
    home = k === 'swarm' && ri.lockT >= 1 ? me : null;
  ri.recoil = 1;
  if (wp.lob) {
    const q = lobK[k],
      m = muz(op, k);
    spawnN(q, 1e6 + (b.ni = (b.ni || 0) + 1), m, lobV(q, m, aim), false);
    nades[nades.length - 1].com = true;
  } else
    for (let i = 0; i < (wp.pellets || 1); i++)
      shoot(op, k, aim.clone().add(rv(wp.pellets ? l * wp.spread * 0.6 : 0)), true, L.dmg, false, home);
  from(ri.pos, 420, n => SND[k](0.25 + n * 0.8));
  if (ri.guard) wear(1, k);
  b.mag[k]--;
  b.cool = (HV() ? RIKU.rate : 1) * (wp.spin ? 0.075 : wp.burst ? 0.17 : wp.rate) * (k === 'swarm' ? 1 : 1 / L.fire);
  if (b.mag[k] <= 0) {
    if (k === 'swarm') ri.lockT = 0;
    b.rel = wp.reload * (1.5 - L.fire * 0.5);
    b.relK = k;
  }
}
/* 立ち回りの行き先を探す。
   cover=相手から見えない近くの物陰 / flank=相手の背中側か横で、こちらに都合のいい距離 */
function comSpot(kind, want) {
  const p = COM.p,
    q = COM.lk || me.pos,
    e = q.clone().setY(q.y + 12),
    fx = -Math.sin(me.yaw),
    fz = -Math.cos(me.yaw),
    n = NG.n ? NG.X.length : 0;
  if (!MP.zero && !n) return null;
  let best = null,
    s = 1e9;
  for (let i = 0; i < (kind === 'cover' ? 160 : 60); i++) {
    let c;
    if (MP.zero) {
      c = rv(1)
        .normalize()
        .multiplyScalar(25 + R() * (kind === 'cover' ? 95 : 190))
        .add(p);
      c.set(clamp(c.x, -LIM, LIM), clamp(c.y, MP.low + 4, MP.cap - 20), clamp(c.z, -LIM, LIM));
      if (!zeroFree(c, 8)) continue;
    } else {
      const k = (R() * n) | 0;
      c = V(NG.X[k], NG.Y[k], NG.Z[k]);
    }
    const l = c.distanceTo(p),
      d = c.distanceTo(q);
    if (l > (kind === 'cover' ? 120 : 260) || d < 26) continue;
    const t = c
        .clone()
        .setY(c.y + 9)
        .sub(e),
      m = t.length(),
      seen = cast(e, t.normalize(), m) >= m - 4;
    let v;
    if (kind === 'cover') {
      if (seen) continue;
      /* 角から体がはみ出す所は選ばない */
      const w = [-8, 8].some(o => {
        const r = V(c.x - t.z * o, c.y + 11, c.z + t.x * o).sub(e),
          k = r.length();
        return cast(e, r.normalize(), k) >= k - 4;
      });
      if (w) continue;
      v = l + Math.max(0, 40 - d) * 2 + Math.abs(c.y - p.y) * 0.8;
    } else {
      /* 相手の正面ほど損。横や背中に出られる所を選ぶ */
      const g = ((c.x - q.x) * fx + (c.z - q.z) * fz) / (Math.hypot(c.x - q.x, c.z - q.z) || 1);
      v =
        Math.abs(d - want) +
        /* 攻める方角は毎回変える(同じ所から来ないように) */
        (1 - Math.cos(Math.atan2(c.x - q.x, c.z - q.z) - COM.ang)) * 45 +
        g * 45 +
        l * 0.35 +
        (seen ? 0 : 25) -
        clamp(c.y - q.y, 0, 40) * 0.6;
    }
    if (v < s) {
      s = v;
      best = c;
    }
  }
  return best;
}
/* 作戦を切り替える。fight=撃ち合う cover=隠れて立て直す flank=回り込む push=隙に詰める */
function comPlan(b, L, see, dist, want, dt) {
  const hp = ref.hp[1] + ref.bar[1],
    set = (k, t, g = null) => {
      b.pl = k;
      b.pt = t;
      b.tg = g;
      b.gl = b.nv = b.zt = 0;
      if (k === 'flank') b.ang = R() * PI * 2;
    };
  b.pt -= dt;
  b.took = Math.max(0, (b.took || 0) - dt * 9);
  if (hp < b.php) b.took += b.php - hp;
  b.php = hp;
  if (b.pt > 0) {
    if (b.tg && b.p.distanceTo(b.tg) < (MP.zero ? 12 : 9)) {
      if (b.pl === 'cover' && !see) {
        /* 物陰に着いた。撃ち直せるまで待って、違う所から出る */
        b.tg = null;
        b.hold = 0.35 + R() * 0.7;
      } else set('fight', 1.6 + R() * 2);
    }
    if (b.hold > 0) {
      b.hold -= dt;
      if (b.rel > 0 || b.over) b.hold = Math.max(b.hold, 0.1);
      if (see || b.hold <= 0) {
        b.hold = 0;
        const g = !see && R() < L.tac && comSpot('flank', want);
        if (g) set('flank', 6, g);
        else set('fight', 1.5 + R() * 2);
      }
    } else if (b.pl === 'flank' && see && dist < want * 1.15) set('fight', 1.8 + R() * 2);
    /* 撃ち合いの最中でも、痛い目を見たら引く */
    if (b.pl === 'fight' && see && b.took > 31 && R() < dt * 5 * L.tac) b.pt = 0;
    if (b.pt > 0) return;
  }
  const weak = me.rel > 0 || me.over || me.stun > 0 || ref.hp[0] < ref.max[0] * 0.4 || !ref.bar[0],
    bad = b.rel > 0 || b.over || b.took > 27 || hp < ref.max[1] * 0.55;
  if (R() < (see ? L.tac : Math.max(0.7, L.tac))) {
    if (bad && !weak) {
      const g = comSpot('cover', want);
      if (g) return set('cover', 4.5, g);
    }
    if (weak && !bad && see) return set('push', 1.6 + R());
    if (!see || R() < 0.45) {
      const g = comSpot('flank', want);
      if (g) return set('flank', 6, g);
    }
  }
  set('fight', 1.4 + R() * 2.2);
}
/* パージした COM を、着ている姿に戻す */
const comWear = () => {
  const M = MECHS[COM.mech];
  COM.pgt = 0;
  COM.ptc = 0;
  if (M && M.pn) COM.mech = M.pn;
  if (M && M.wa) COM.mech = 'wari';
};
function comStep(dt) {
  const b = COM,
    f = ri,
    L = CLV[b.lv];
  net.last = performance.now();
  if (ref.life[1] !== b.life) {
    b.life = ref.life[1];
    comWear();
    const a = ref.at[1],
      M = MECHS[b.mech];
    b.p.set(num(a[0]), num(a[1]), num(a[2]));
    b.v.set(0, 0, 0);
    Object.assign(b, {
      yaw: num(a[3]),
      pitch: 0,
      g: true,
      e: 100,
      over: false,
      wep: M.first ? b.far : M.gun,
      mag: {},
      rel: 0,
      cool: 0.6,
      see: 0,
      lost: 0,
      side: R() < 0.5 ? -1 : 1,
      sw: 0,
      wt: 0,
      gl: 0,
      bt: 0,
      dodge: 0,
      hop: 0,
      blk: 0,
      un: 0,
      ck: 0,
      cp: b.p.clone(),
      hurt: 0,
      ml: null,
      mc: 2,
      nt: 5 + R() * 6,
      ce: 1,
      hid: 0,
      gd: 0,
      rage: 0,
      raged: false,
      dcd: 3,
      air: 0,
      eo: V(),
      et: 0,
      burst: 1,
      goal: null,
      pl: 'fight',
      pt: 0.1,
      ang: R() * PI * 2,
      tg: null,
      hold: 0,
      took: 0,
      php: ref.hp[1] + ref.bar[1],
      lk: V(-b.p.x * 0.5, b.p.y, -b.p.z * 0.5),
      sr: 0,
      tv: V(),
      jk: 1
    });
    for (const k of M.first ? [b.far, b.near] : [M.gun, b.far, b.near]) if (WEAPONS[k].mag) b.mag[k] = WEAPONS[k].mag;
    f.lockT = 0;
    f.drn = null;
    f.guard = false;
    f.cloakTo = 0;
    f.rage = 0;
  }
  const M = MECHS[b.mech];
  f.mech = b.mech;
  f.load = [b.far, b.near, b.mel];
  f.nk = b.nk;
  f.wep = b.wep;
  if (!f.alive) {
    f.drn = null;
    f.lockT = 0;
    return;
  }
  const p = b.p,
    v = b.v,
    fight = ref.phase === 'fight',
    act = fight && f.stun <= 0 && !me.dead && !(b.pgt > 0),
    eye = p.clone().setY(p.y + 12),
    tg = me.pos.clone().setY(me.pos.y + 9),
    to = tg.clone().sub(eye),
    dist = to.length();
  to.normalize();
  /* おとりを出されたら、しばらくそちらを追いかける */
  const dq = (DC[0] && DC[0].f) || bunLure(),
    fooled =
      !!dq &&
      dist > 24 &&
      b.fool > 0 &&
      cast(
        eye,
        tmp
          .copy(dq.pos)
          .setY(dq.pos.y + 9)
          .sub(eye)
          .normalize(),
        400
      ) >
        dq.pos.distanceTo(p) - 12;
  b.fool = Math.max(0, (b.fool || 0) - dt);
  b.blind = Math.max(0, (b.blind || 0) - dt);
  const hidden = (me.cloak > 0.35 && dist > 32 && !(f.tv > 0)) || smoky(eye, me.pos) || fooled || b.blind > 0.25,
    see = !hidden && cast(eye, to, dist) > dist - 6;
  b.see = see ? b.see + dt : Math.max(0, b.see - dt * 3);
  b.lost = see ? 0 : b.lost + dt;
  /* 相手の居場所: 見えた時と、近くの音だけで知る。見失ったら最後の場所を探し、長引いたら大まかに気付く */
  b.sr -= dt;
  if (fooled) b.lk.copy(dq.pos);
  else if (see || f.tv > 0) b.lk.copy(me.pos);
  else if (b.sr <= 0) {
    b.sr = 0.8;
    const loud = me.boost || (me.recoil > 0.3 && !W0().quiet),
      near = b.lk.distanceTo(p) < 26;
    if (!hidden && loud && dist < 170) b.lk.copy(me.pos).add(V((R() - 0.5) * 24, 0, (R() - 0.5) * 24));
    else if (near || b.lost > 7) {
      const w = clamp(110 - b.lost * 6, 30, 110);
      b.lk.copy(me.pos).add(V((R() - 0.5) * 2 * w, 0, (R() - 0.5) * 2 * w));
      b.sr = 2.5;
    }
    b.lk.x = clamp(b.lk.x, -LIM, LIM);
    b.lk.z = clamp(b.lk.z, -LIM, LIM);
  }
  b.hurt -= dt;
  b.dodge -= dt;
  b.mc -= dt;
  b.nt -= dt;
  b.dcd -= dt;
  b.un -= dt;
  b.hop -= dt;
  b.blk -= dt;
  b.cool -= dt;
  if (b.rel > 0) {
    b.rel -= dt;
    if (b.rel <= 0) b.mag[b.relK] = WEAPONS[b.relK].mag;
  }
  f.rel = b.rel > 0 && b.relK === b.wep ? 1 : 0;
  if (f.stun > 0) {
    if (b.ml) {
      b.ml = null;
      f.mel = null;
    }
    if (f.drn) comDroneEnd(true);
  }
  /* 赤熱化 */ if (M.rage && !b.raged && ref.hp[1] <= ref.max[1] * 0.5 && fight) {
    b.raged = true;
    b.rage = M.rage;
  }
  b.rage -= dt;
  /* 限界突破: たまったら、見えている時に使う */
  if (fight && act && see && (ref.od || [])[1] >= 100 && R() < dt * (0.5 + L.ag)) odUse(1);
  f.rage = b.rage > 0 ? 1 : 0;
  const hvK = HV() ? 0.45 : 1;
  const fast = (legBad(f) ? RIKU.limp : 1) * (b.rage > 0 ? 1.3 : 1) * (f.boost ? raidD(f) : raidK(f));
  /* 武器選び: 距離に合う物 */
  b.wt -= dt;
  if (b.wt <= 0 && !f.drn && !b.ml) {
    b.wt = 1.1 + R() * 1.4;
    let best = null,
      bs = -9;
    for (const k of M.first ? [b.far, b.near] : [M.gun, b.far, b.near]) {
      if (k === 'drone' ? b.dcd > 0 || dist < 55 || dist > 450 : b.mag[k] <= 0) continue;
      let q = -Math.abs(Math.log(Math.max(8, dist) / CRANGE[k])) + (k === M.gun ? 0.35 : 0) + R() * 0.3;
      if (k === 'sniper' && dist < 70) q -= 2;
      if (q > bs) {
        bs = q;
        best = k;
      }
    }
    if (best && best !== b.wep) {
      b.wep = best;
      b.sw = 0.35;
      f.lockT = 0;
    }
  }
  b.sw -= dt;
  const k = b.wep,
    wp = WEAPONS[k];
  /* 迷彩: 見失った時や傷ついた時に消えて、近づいたら解く */
  if (M.cloak) {
    if (b.hid > 0) {
      b.hid -= dt;
      if (dist < 48 || b.ce <= 0) b.hid = 0;
      b.ce -= dt / M.cloak;
    } else {
      b.ce = Math.min(1, b.ce + dt / 13);
      if (b.ce >= 0.99 && act && R() < dt * (b.lost > 1 ? 0.8 : ref.hp[1] < ref.max[1] * 0.5 ? 0.4 : 0.06)) b.hid = 7;
    }
    f.cloakTo = b.hid > 0 ? 1 : 0;
  }
  /* 鈴の花: 傷ついたら足元に置いて、その場で粘る */
  if (M.bell) {
    b.bcd = Math.max(0, (b.bcd || 0) - dt);
    if (f.bell && ((f.bell.t -= dt) <= 0 || !fight)) f.bell = null;
    if (fight && !f.bell && b.g && b.bcd <= 0 && ref.hp[1] < ref.max[1] * 0.65 && R() < dt * 2) {
      f.bell = { p: p.clone(), t: BELL.time };
      b.bcd = BELL.cool;
    }
  } else f.bell = null;
  /* パージ: 使えるようになったら脱ぐ。詰め寄られている時は、吹き飛ばすついでにすぐ使う */
  if (b.pgt > 0) {
    b.pgt -= dt;
    b.hop = 0;
    if (b.pgt <= 0 && M.pn && fight && dist < PURGE.r)
      judge(1, 0, 'purge', 1 - (dist / PURGE.r) * 0.5, ref.life[0], to.clone());
  }
  if (M.pg && act && see && b.g && !b.ml && ref.pg[1] && R() < dt * (dist < 40 ? 2.5 : 0.8)) {
    b.mech += 'N';
    const g = MECHS[b.mech].gun;
    if (g !== M.gun) {
      if (!(b.mag[g] > 0)) b.mag[g] = WEAPONS[g].mag;
      if (b.wep === M.gun) b.wep = g;
    }
    b.pgt = PTIME;
  }
  /* 急襲型: 加速器は飛ばした分だけ減る。砲は撃つ所(下)で使う */
  if (M.raid) {
    if (!f.rd) raidNew(f);
    if (fight && f.boost) f.rd.b = Math.max(0, f.rd.b - dt / RAID.fuel);
    b.rcd = Math.max(0, (b.rcd || 2) - dt);
  } else f.rd = null;
  /* 砕氷: 間合いに入ったら、盾を構えて突っ込む */
  if (M.bow || M.dango) {
    b.wcd = Math.max(0, (b.wcd || 3) - dt);
    if (f.bow && ((f.bow.t -= dt) <= 0 || !fight || f.stun > 0)) f.bow = null;
    if (fight && act && see && !b.ml && !f.bow && b.wcd <= 0 && dist > 30 && dist < 130 && R() < dt * (0.5 + L.ag)) {
      bowStart(f, to.clone());
      b.wcd = BOW.cool + R() * 4;
      from(p, 300, n => hiss('bandpass', 260, 2600, 0.6, 0.8 * n));
    }
  } else f.bow = null;
  /* 割符: 撃ち合いになったら、左右に割れて2機で攻める */
  b.ptc = Math.max(0, (b.ptc || 0) - dt);
  if (M.wari && b.ptc <= 0 && act && see && b.g && !b.ml && !ref.sp[1] && !(f.jam > 0) && R() < dt * 0.7) {
    b.mech = f.mech = 'wariL';
    b.pgt = PTN.split;
    ptnOn(1);
    ptnRef(1, 's');
  }
  /* EMP を受けている間は、能力を使わせない */
  if (f.jam > 0) {
    if (f.jam > EMP.jam - 0.1) {
      b.e = 0;
      b.over = true;
    }
    for (const q of ['wcd', 'mkc', 'bcd', 'rcd', 'tvc', 'epc', 'bnc', 'apc']) b[q] = Math.max(b[q] || 0, f.jam);
    b.hid = 0;
    if (f.fm) hayaSet(f, false);
    b.ft = Math.max(b.ft || 0, f.jam);
  }
  /* 高速: 見失って困ったら、熱視界で探す */
  if (M.therm) {
    b.tvc = Math.max(0, (b.tvc === undefined ? 6 : b.tvc) - dt);
    b.tvt = Math.max(0, (b.tvt || 0) - dt);
    if (act && fight && b.lost > 3 && b.tvc <= 0 && !(f.jam > 0) && R() < dt) {
      b.tvt = THERM.time;
      b.tvc = THERM.cool;
    }
    thermSeen(b.tvt > 0 && fight);
  } else f.tv = 0;
  /* 椿: 撃ち合いになったら、影を走らせる */
  if (M.bun) {
    b.bnc = Math.max(0, (b.bnc === undefined ? 3 : b.bnc) - dt);
    if (act && fight && see && b.bnc <= 0 && !(f.jam > 0) && R() < dt * (0.5 + L.ag)) {
      b.bnc = BUN.cool;
      bunOn(1, p, f.yaw);
    }
  }
  /* 轟: 近くまで寄ったら、音の輪で吹き飛ばす */
  if (M.amp) {
    b.apc = Math.max(0, (b.apc === undefined ? 3 : b.apc) - dt);
    if (f.amp > 0) {
      b.apt -= dt;
      if (!act) f.amp = 0;
      else if (b.apt <= 0) {
        f.amp = -0.001;
        ampWave(f, false);
        if (dist < AMP.r && fight)
          judge(1, 0, 'amp', clamp(1.15 - (dist / AMP.r) * 0.65, 0.45, 1), ref.life[0], to.clone());
      }
    } else if (
      act &&
      fight &&
      dist < AMP.r * 0.75 &&
      b.apc <= 0 &&
      !b.ml &&
      !(f.jam > 0) &&
      R() < dt * (0.6 + L.ag * 2)
    ) {
      b.apc = AMP.cool;
      b.apt = AMP.wind;
      ampUp(f, false);
    }
  }
  /* 素骨: 近くで撃ち合いになったら、EMP を放つ */
  if (M.emp) {
    b.epc = Math.max(0, (b.epc === undefined ? 4 : b.epc) - dt);
    if (b.ept > 0) {
      empSpark(f, dt, 160);
      b.ept -= dt;
      if (b.ept <= 0 && act) {
        b.e = 0;
        judge(1, 0, 'emp', 1, ref.life[0], V(0, 1, 0));
      }
    } else if (
      act &&
      fight &&
      see &&
      dist < EMP.r * 0.75 &&
      b.epc <= 0 &&
      b.e > EMP.need &&
      R() < dt * (0.6 + L.ag * 2)
    ) {
      b.ept = EMP.wind;
      b.epc = EMP.cool;
      from(p, 300, n => tone('sawtooth', 120, 1500, EMP.wind, 0.24 * n));
    }
  }
  /* エース: 撃たれている時に、ときどき見切る */
  if (M.miki) {
    b.mkc = Math.max(0, (b.mkc || 2) - dt);
    f.mk = Math.max(0, (f.mk || 0) - dt);
    if (act && fight && see && !b.ml && b.mkc <= 0 && performance.now() - hitAt[1] < 250 && R() < dt * (1 + L.ag * 3)) {
      f.mk = MIKI.win * 0.7;
      b.mkc = MIKI.cool;
      mikiFlash(op, f, false);
    }
  } else f.mk = 0;
  /* 隼: 遠くへ移動する間だけ変形して急ぐ */
  if (M.haya && !HV()) {
    b.ft = Math.max(0, (b.ft || 0) - dt);
    const go = fight && act && !b.ml && b.e > 30 && !b.over && !b.g && dist > 150 && b.v.length() > 60;
    if (f.fm ? !act || b.ml || b.over || b.g || dist < 95 : go && !b.ft) {
      hayaSet(f, !f.fm);
      b.ft = f.fm ? 1.5 : HAYA.cool;
    }
  } else f.fm = false;
  /* 行き先 */
  const want = b.pl === 'push' ? Math.min(CRANGE[k], 30) : k === 'drone' ? 130 : CRANGE[k];
  if (fight && !f.drn && !b.ml) comPlan(b, L, see, dist, want, dt);
  b.gl -= dt;
  if (b.gl <= 0) {
    b.gl = 0.5 + R() * 0.9;
    if (R() < 0.4) b.side *= -1;
    const rr = ringNow(),
      c = V(ref.ring[0], 0, ref.ring[1]);
    b.goal = null;
    if (rr && Math.hypot(p.x - c.x, p.z - c.z) > rr - 28)
      b.goal = c.setY(MP.zero ? clamp(p.y, 90, 210) : floorAt(c.x, c.z, MP.nav, 1));
    else if (ref.hp[1] < ref.max[1] * 0.45) {
      let h = null,
        d = 230;
      HEALS.forEach((q, i) => {
        const l = Math.hypot(q.x - p.x, q.z - p.z);
        if (ref.heal[i] && l < d && l < Math.hypot(q.x - me.pos.x, q.z - me.pos.z) + 30) {
          d = l;
          h = q;
        }
      });
      if (h) b.goal = V(h.x, h.y, h.z);
    }
    /* 補給が落ちていたら、近い時や弱っている時に取りに行く */
    if (!b.goal && Array.isArray(ref.sup) && (ref.hp[1] < ref.max[1] * 0.75 || R() < 0.45 + L.ag * 0.3))
      b.goal = V(ref.sup[0], ref.sup[1], ref.sup[2]);
    if (!b.goal) b.goal = b.tg;
    if (ref.mode === 'ball') {
      b.goal = ballGoal(b);
      b.gl = 0.12;
      b.nv = 0;
    }
    if (b.g && see && R() < 0.16 * L.ag + 0.05) b.hop = 0.35 + R() * 0.7;
  }
  let dx = 0,
    dz = 0,
    boost = false,
    gy = p.y,
    nav = false,
    walk = false,
    wait = false;
  const hx = me.pos.x - p.x,
    hz = me.pos.z - p.z,
    hl = Math.hypot(hx, hz) || 1;
  /* 物陰で待つ間は動かない。撃ち合いでは、不規則に短く踏み出して的を絞らせない */
  const still = b.hold > 0 && !see && !b.goal;
  b.jk -= dt;
  if (see && b.jk <= 0) {
    b.jk = lerp(3.2, 1.1, L.ag) * (0.6 + R() * 0.8);
    if (b.e > 35 && b.dodge <= 0 && R() < 0.35 + L.ag * 0.6) {
      b.dodge = 0.28 + R() * 0.3;
      if (R() < 0.6) b.side *= -1;
    }
  }
  const zt = MP.zero ? zeroThink(b, see, hidden, dist, want, L, dt) : null,
    chase = !see && !hidden && !still,
    at0 = b.goal || (see ? me.pos : b.lk),
    far = b.goal ? Math.hypot(b.goal.x - p.x, b.goal.z - p.z) : Math.hypot(at0.x - p.x, at0.z - p.z);
  if (zt) {
    dx = zt.d.x;
    dz = zt.d.z;
    boost = zt.burn;
  } else if (b.goal || chase) {
    b.nv = (b.nv || 0) - dt;
    if (b.nv <= 0) {
      b.nv = 0.9;
      const g = at0;
      navTo(g.x, g.y, g.z, M.fly ? 9 : 5, p);
    }
    if (far > 18 || Math.abs(at0.y - p.y) > 12) {
      const q = navNext(p);
      dx = q.x - p.x;
      dz = q.z - p.z;
      gy = q.y;
      nav = true;
      walk = q.walk;
      wait = q.wait;
      if (wait) {
        if (Math.hypot(dx, dz) < 3) dx = dz = 0;
      } else if (Math.hypot(dx, dz) < 3 && !q.on) {
        dx = at0.x - p.x;
        dz = at0.z - p.z;
      }
    } else if (b.goal) {
      dx = b.goal.x - p.x;
      dz = b.goal.z - p.z;
      gy = b.goal.y;
      if (far < 4) dx = dz = 0;
    } else {
      dx = at0.x - p.x;
      dz = at0.z - p.z;
      gy = at0.y;
    }
    /* 隠れる時と、狙われながら走る時は、短い距離でもダッシュする */
    const run = b.goal && (b.pl === 'cover' || b.dodge > 0);
    boost = far > (run ? 14 : 60) && gy - p.y < 4 && b.e > (run ? 12 : 45) && !wait;
  } else if (still) {
    dx = dz = 0;
  } else {
    const e = clamp((hl - want) / 30, -1, 1),
      s = b.side * (1 - Math.abs(e) * 0.55);
    dx = (hx / hl) * e - (hz / hl) * s;
    dz = (hz / hl) * e + (hx / hl) * s;
    boost = hl > want + (b.pl === 'push' ? 12 : 45);
  }
  if (shots.some(s => s.on && !s.enemy && s.home === ri) && R() < dt * 3 * L.ag) b.dodge = 0.7;
  if (b.dodge > 0 && !b.goal && !zt) {
    dx = (-hz / hl) * b.side;
    dz = (hx / hl) * b.side;
    boost = true;
  }
  if (b.un > 0 && !zt && !(nav && !b.g && gy < p.y - 6)) {
    dx = b.ux;
    dz = b.uz;
    boost = false;
  }
  const dl = Math.hypot(dx, dz),
    pit = nav && gy < p.y - 6 && dl < 55;
  if (pit) boost = false;
  if (dl > 0.01 && !zt) {
    dx /= dl;
    dz /= dl;
  }
  const mv = act && !f.drn && (zt ? zt.d.lengthSq() > 0.01 : dl > 0.01);
  f.guard = !!(M.guard && act && !b.ml && ref.sh[1] > 0 && !ref.brk[1] && ONE[k] && (b.gd > 0 || b.hurt > 0));
  b.gd -= dt;
  if (b.gd < -2 - R() * 3) b.gd = 1.5 + R() * 1.5;
  if (f.guard) boost = false;
  /* 近接 */
  let use = 0;
  const mk = b.mel && b.mel !== 'own' && b.mech !== 'cuo' && !M.dango ? b.mel : M.mel,
    D = MEL[mk];
  if (
    act &&
    !b.ml &&
    see &&
    b.mc <= 0 &&
    !f.drn &&
    b.hid <= 0 &&
    dist < (D.range || 55) * 0.7 &&
    R() < dt * (0.4 + L.ag * 1.6)
  ) {
    b.ml = { t: 0, w: D.wind || 0, i: 0, done: false, hit: false };
    f.mel = { d: to.clone(), f: true, swing: -1, i: 0, k: mk };
    from(p, 200, n => tone('sawtooth', 90, 240, 0.25, 0.2 * n));
  }
  if (b.ml && !act) {
    b.ml = null;
    f.mel = null;
  }
  if (b.ml) {
    const m = b.ml,
      q = f.mel;
    if (!q) {
      b.ml = null;
    } else {
      const near = me.pos.distanceTo(p) || 0.01;
      if (m.w > 0) {
        m.w -= dt;
        v.multiplyScalar(Math.exp(-9 * dt));
        q.d.copy(me.pos).sub(p).normalize();
      } else if (q.swing < 0) {
        m.t += dt;
        if (D.range || m.t < 0.12) q.d.copy(me.pos).sub(p).normalize();
        v.copy(q.d).multiplyScalar(D.speed * lerp(0.75, 1, L.ag));
        if (near < 14 || m.t > (D.dur || 0.7)) {
          q.swing = 0;
          v.multiplyScalar(0.25);
          from(p, 260, n => SMP.play(MP.zero ? 'swZ' : 'swing', n));
        }
      } else {
        v.x *= Math.exp(-7 * dt);
        v.z *= Math.exp(-7 * dt);
        if (zt) v.y *= Math.exp(-7 * dt);
        if (!m.done && q.swing > hitAtT(mk)) {
          m.done = true;
          if (near < D.reach && !me.dead) {
            m.hit = true;
            judge(1, 0, mk, L.dmg, ref.life[0], comDir(), m.i);
          }
        }
        if (b.ml && m.hit && m.i < D.hits.length - 1 && q.swing > D.gap && R() < 0.5 + L.ag * 0.5) {
          m.i++;
          m.done = m.hit = false;
          f.mel = { d: me.pos.clone().sub(p).normalize(), f: true, swing: 0, i: m.i, k: mk };
          if (near > 11 && near < 30) v.copy(f.mel.d).multiplyScalar(Math.min(170, (near - 10) * 9));
        } else if (q.swing > (m.hit ? D.rec : D.miss) + 0.1) {
          b.ml = null;
          f.mel = null;
          b.mc = D.cool + 2.2 - L.ag * 1.4;
        }
      }
    }
  } else if (bowOn(f)) {
    v.copy(f.bow.d)
      .setY(zt ? f.bow.d.y : 0)
      .multiplyScalar(BOW.v * 0.92);
    boost = true;
    if (!f.bow.hit && !me.dead && me.pos.distanceTo(p) < BOW.hit) {
      f.bow.hit = true;
      f.bow.t = Math.min(f.bow.t, 0.12);
      judge(1, 0, M.dango ? 'roll' : 'ram', L.dmg, ref.life[0], f.bow.d.clone());
    }
  } else if (zt) {
    boost = boost && mv && !b.over && b.e > 12;
    b.bt = boost ? b.bt + dt : 0;
    if (boost) use += TUNE.useBoost;
    zeroPush(f, v, zt.d, mv, boost, (0.6 + 0.4 * (M.dash || M.speed) * (M.air || 1)) * L.mv * fast, dt);
  } else {
    let sp = mv
        ? TUNE.walk * M.speed * L.mv * fast * (f.guard ? 0.6 : 1) * (pit ? Math.min(1.2, 0.15 + dl / 16) : 1)
        : 0,
      kk = pit ? 7 : b.g ? (Math.hypot(v.x, v.z) > sp + 10 ? 2 : 7) : 1.6;
    b.adc = (b.adc || 0) - dt;
    b.adt = (b.adt || 0) - dt;
    if (b.adt > 0) kk = 0;
    boost = boost && mv && !b.over && b.e > 5;
    if (boost) {
      b.bt += dt;
      if (b.bt > TUNE.wind) {
        const u = clamp((b.bt - TUNE.wind) / (M.accel || TUNE.accel), 0, 1);
        sp =
          TUNE.boost *
          0.88 *
          (q => (q > 1 ? 1 + (q - 1) * 0.62 : q))((M.dash || M.speed) * (b.g ? 1 : M.air || 1)) *
          lerp(0.45, 1, u * (2 - u)) *
          L.mv *
          fast;
        kk = 6;
      }
      use += TUNE.useBoost * (b.g ? 1 : TUNE.airUse);
    } else b.bt = 0;
    v.x = damp(v.x, dx * sp, kk * hvK, dt);
    v.z = damp(v.z, dz * sp, kk * hvK, dt);
  }
  /* 跳ぶ・飛ぶ: 壁に当たった時、相手が上にいる時、気まぐれに */
  /* 登る時は、足りるだけエネルギーを溜めてから一気に上がる */ const need = walk || wait ? 0 : gy - p.y,
    drop = nav && gy < p.y - 6,
    rise =
      mv &&
      !b.ml &&
      !drop &&
      (!b.g || b.e > Math.min(92, 25 + need * 2.4)) &&
      (b.hop > 0 || need > (nav ? 2.5 : 7) || (b.un > 0 && b.blk > 0));
  f.jet = false;
  if (zt) {
    f.jet = mv && !boost;
    if (b.ml) f.pw = 0;
  } else if (rise && b.g) {
    v.y = TUNE.jump * M.jump;
    b.g = false;
    b.air = 0;
  } else if (rise && !b.over && b.air > 0.15) {
    const cap = 36 * (M.fly || 1);
    if (v.y < cap) v.y = Math.min(v.y + (TUNE.jet + TUNE.gravity) * dt, cap);
    use += TUNE.useJet * (HV() ? 0.55 : 1);
    f.jet = true;
  }
  if (!(b.ml && f.mel && f.mel.swing < 0 && b.ml.w <= 0))
    v.y -= b.adt > 0 ? 0 : TUNE.gravity * dt * (boost && !b.g && v.y < 0 ? 0.25 : 1);
  if (use) {
    b.e -= (use * dt) / (M.tank || 1);
    if (b.e <= 0) {
      b.e = 0;
      b.over = true;
    }
  } else {
    b.e = Math.min(
      100,
      b.e + TUNE.recover * (f.jam > EMP.jam / 2 ? 0 : b.g ? 1 : zt ? 0.75 : f.wr ? TUNE.wallRec : TUNE.airRec) * dt
    );
    if (b.over && b.e > 45) b.over = false;
  }
  const wasG = b.g,
    py = p.y;
  if (zt) {
    zeroMove(p, v, dt, false);
    b.g = false;
    b.air += dt;
  } else comWalk();
  function comWalk() {
    slideOff(b, p, v, dt, b.g);
    unstick(p, 4, 17);
    const ox = p.x,
      oz = p.z;
    p.x += v.x * dt;
    /* 斜めの壁へ正面から当たったら、箱の壁と同じく「ふさがった」とみなす */
    const sp = Math.hypot(v.x, v.z),
      head = () => walls.n && sp > 4 && Math.hypot(v.x, v.z) < sp * 0.35;
    walls.n = null;
    let hitW = walls(p, 'x', 4, 17, v);
    if (hitW) v.x *= -0.05;
    p.z += v.z * dt;
    if (walls(p, 'z', 4, 17, v)) {
      v.z *= -0.05;
      hitW = true;
    }
    if (head()) hitW = true;
    if (cliff(p, ox, oz, v)) hitW = true;
    if (hitW && mv) {
      if (see && b.blk <= 0 && !b.goal) b.side *= -1;
      b.blk = 0.45;
    }
    p.x = clamp(p.x, -LIM, LIM);
    p.z = clamp(p.z, -LIM, LIM);
    p.y += v.y * dt;
    if (p.y > MP.cap) {
      p.y = MP.cap;
      v.y = Math.min(v.y, 0);
    }
    {
      const c = ceilAt(p, py, 4, 17);
      if (p.y > c - 17.1) {
        p.y = c - 17.1;
        v.y = Math.min(v.y, 0);
        b.un = Math.max(b.un, 0.35);
        b.ux = b.ux || dx;
        b.uz = b.uz || dz;
      }
    }
    const fl = floorAt(p.x, p.z, py);
    if (p.y <= fl || (wasG && v.y <= 0 && p.y - fl < 1.5)) {
      p.y = fl;
      b.g = true;
      b.air = 0;
      v.y = Math.max(v.y, 0);
    } else {
      b.g = false;
      b.air += dt;
    }
  }
  /* 進めていなければ、別の方へ抜け出す */
  b.ck += dt;
  if (b.ck > 1.1) {
    if (mv && !still && !b.ml && p.distanceTo(b.cp) < 7) {
      const a = R() * PI * 2;
      if (!wait) b.un = 0.7 + R() * 0.6;
      b.ux = Math.sin(a);
      b.uz = Math.cos(a);
      b.blk = 0.6;
      if (zt) {
        b.zt = 0;
        b.side *= -1;
      }
    }
    b.ck = 0;
    b.cp.copy(p);
  }
  /* 狙い: ずれは時間とともに小さくなり、速い相手や遠い相手ほど大きい */
  b.et -= dt;
  if (b.et <= 0) {
    b.et = 0.28 + R() * 0.3;
    b.eo
      .copy(rv(1))
      .normalize()
      .multiplyScalar(
        ((armBad(f) ? 1.9 : 1) *
          L.err *
          (0.5 + dist / 130) *
          (me.boost ? 1.6 : 1) *
          (b.g ? 1 : 1.25) *
          (f.boost ? 1.35 : 1)) /
          Math.min(L.fc, 1 + Math.max(0, b.see - L.re) * 0.5)
      );
  }
  b.tv.lerp(me.vel, 1 - Math.exp(-L.tr * dt));
  const drn =
    me.drn &&
    me.drn.p.distanceTo(eye) < 150 &&
    cast(eye, tmp.copy(me.drn.p).sub(eye).normalize(), me.drn.p.distanceTo(eye)) > me.drn.p.distanceTo(eye) - 4
      ? me.drn
      : /* 本体が見えない時は、見えている相棒を撃つ */
        !see && AB[0].f && !(b.blind > 0.25) && abSeen(eye, AB[0].f)
        ? { p: AB[0].f.pos.clone().setY(AB[0].f.pos.y + 9), v: AB[0].f.vel }
        : null;
  const aim = (drn ? drn.p.clone() : k === 'bazooka' && me.ground ? tg.clone().setY(me.pos.y + 2) : tg.clone())
      .addScaledVector(
        drn ? drn.v : b.tv,
        Math.min(1, dist / (bulV(wp) || 900)) * L.lead * (wp.rocket && k === 'swarm' ? 0 : 1)
      )
      .add(b.eo)
      /* 目が追いつかない分、急な動きの後ろを撃つ */
      .addScaledVector(tmp.copy(b.tv).sub(me.vel), drn ? 0 : 0.14),
    ad = aim.clone().sub(eye).normalize();
  const ty = see || drn ? Math.atan2(-ad.x, -ad.z) : mv && Math.hypot(dx, dz) > 0.05 ? Math.atan2(-dx, -dz) : b.yaw,
    df = Math.atan2(Math.sin(ty - b.yaw), Math.cos(ty - b.yaw));
  b.yaw += clamp(df, -L.turn * dt * (HV() ? 0.7 : 1), L.turn * dt * (HV() ? 0.7 : 1));
  b.pitch = damp(b.pitch, see || drn ? Math.asin(clamp(ad.y, -1, 1)) : 0, 10, dt);
  /* 撃つ */
  /* 団子: 地面のダッシュは転がり。球の間は撃たない。壁は登らない */
  if (M.dango) {
    const g = f.dg || (f.dg = dgNew()),
      o = g.b;
    g.f = bowOn(f);
    g.b = act && !b.ml && !zt && ((f.boost && b.g) || g.f);
    g.o = o && !g.b ? DG.open : Math.max(0, g.o - dt);
  } else f.dg = null;
  const ok =
    act &&
    !dgShut(f) &&
    ((see && b.see > L.re) || drn) &&
    b.hid <= 0 &&
    !b.ml &&
    b.sw <= 0 &&
    Math.abs(df) < 0.2 &&
    !f.drn;
  f.lockT =
    k === 'swarm'
      ? clamp((f.lockT || 0) + (act && see && b.hid <= 0 ? dt * lerp(0.6, 1.1, L.ag) : -dt * 0.15), 0, 1)
      : 0;
  b.burst -= dt;
  if (b.burst < -(1.1 - L.fire) * 1.3) b.burst = 0.6 + R() * 1.1;
  if (
    ok &&
    k !== 'drone' &&
    b.cool <= 0 &&
    b.mag[k] > 0 &&
    !(b.rel > 0 && b.relK === k) &&
    dist < (wp.far || 400) * 1.1 &&
    (b.burst > 0 || wp.rate > 0.4 || k === 'swarm') &&
    (k !== 'swarm' || f.lockT >= 1 || b.mag[k] < wp.mag)
  )
    comFire(k, aim);
  if (ok && f.rd && f.rd.c > 0 && b.rcd <= 0 && dist > 34 && dist < 190 && see) {
    const p0 = raidMuzzle(op, f.rd.c - 1);
    shoot(op, 'bazooka', aim.clone().setY(me.ground ? me.pos.y + 3 : aim.y), true, L.dmg, false, null, p0);
    from(p, 420, n => SND.bazooka(0.25 + n * 0.8));
    f.rd.c--;
    b.rcd = 2.2 + R() * 3;
  }
  if (ok && b.nt <= 0 && dist > 38 && dist < 150 && nades.length < 10) {
    b.nt = 9 + R() * 8 - L.ag * 3;
    const T0 = clamp(dist / 95, 0.5, 1.5),
      q = b.mech === 'quad' ? tubeAt({ yaw: b.yaw, pos: p }, R() < 0.5 ? 1 : -1) : eye.clone(),
      g = me.pos
        .clone()
        .addScaledVector(b.tv, T0 * L.lead)
        .sub(q)
        .divideScalar(T0);
    if (!MP.zero) g.y += 32 * T0;
    f.thr = 0.35;
    spawnN(b.nk, 1e6 + (b.ni = (b.ni || 0) + 1), q, g, false);
    nades[nades.length - 1].com = true;
    if (b.mech === 'quad') from(p, 320, n => tubeFx(q, g, n));
  }
  /* 自爆ドローン */
  if (k === 'drone' && act && !f.drn && b.dcd <= 0 && (b.g || zt) && dist > 50 && dist < 450) {
    const q = p.clone().setY(p.y + 17);
    f.drn = { p: q, to: q.clone(), v: V(), hp: 15, x: 0, yaw: b.yaw, pitch: 0 };
    b.dp = q.clone();
    b.dv = V(0, 30, 0);
    b.dt = 15;
    from(p, 300, n => tone('sawtooth', 160, 620, 0.45, 0.2 * n));
  }
  if (f.drn && !f.drn.x) {
    const q = b.dp,
      d = tg.clone().sub(q),
      l = d.length();
    d.normalize();
    const w = cast(q, d, Math.min(l, 34));
    if (w < Math.min(l, 34) - 1) d.y += 1.3;
    d.normalize();
    b.dv.lerp(d.multiplyScalar(58 + b.lv * 16), 1 - Math.exp(-2.4 * dt));
    const n = b.dv.length() * dt,
      h = cast(q, tmp.copy(b.dv).normalize(), n + 1.5);
    b.dt -= dt;
    q.addScaledVector(b.dv, h < n + 1.5 ? 0 : dt);
    if (h < n + 1.5) b.dv.set(b.dv.x * -0.3, 34, b.dv.z * -0.3);
    f.drn.to.copy(q);
    f.drn.yaw = Math.atan2(-b.dv.x, -b.dv.z);
    f.drn.pitch = 0;
    if (l < 9 || b.dt <= 0 || me.dead) {
      const c = q.clone();
      comDroneEnd(false);
      comArea('drone', c, L.dmg);
    }
  }
  f.boost = (boost && b.bt > 0.1) || b.adt > 0;
  f.ground = b.g;
  if (zt) f.tb = f.boost && !b.ml ? 1 : 0;
  else f.tb = 0;
  f.ads = 0;
  f.np.copy(p);
  f.nv.copy(v);
  f.nyaw = b.yaw;
  f.npitch = clamp(b.pitch, -1.5, 1.5);
  f.nt = performance.now();
}
addEventListener('pagehide', () => send({ t: 'bye' }));
try {
  $('name').value = localStorage.getItem('hako-name') || '';
} catch {}
$('name').onchange = () => {
  try {
    localStorage.setItem('hako-name', $('name').value);
  } catch {}
};
$('make').onclick = () => {
  audio();
  make();
};
$('join').onclick = () => {
  audio();
  join();
};
$('solo').onclick = () => {
  audio();
  solo = true;
  mapAsk(() => show('mech'));
  say('');
};
$('code').onkeydown = e => {
  if (e.key === 'Enter') join();
};
for (const b of document.querySelectorAll('.quit'))
  b.onclick = () => {
    send({ t: 'bye' });
    /* どの画面からでも、必ずタイトルへ戻る */
    setTimeout(() => {
      scr = 'title';
      drop('PCのキーボードとマウス専用。音が出ます');
    }, 80);
  };
$('copy').onclick = async () => {
  const u = location.href.split('#')[0] + '#' + net.code;
  try {
    await navigator.clipboard.writeText(u);
    say('コピーした! 友達に送ってね');
  } catch {
    say(u);
  }
};
