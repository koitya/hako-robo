/* ===== 壁走り・壁蹴り =====
   空中で W を押したまま壁に触れると張り付いて走る。軽い機体ほど速く、長く走れる(wallKg)。走っている間にスペースで、壁と反対側の斜め上へ跳ぶ。
   エネルギーは使わない。me.wr={n:壁の外向き, d:走る向き, t:経過秒} がある間だけ走っている */
const WALL = {
  /* 標準機(重さ1)の速さと走れる秒数。どちらも重さに反比例する。
     slip=ずり落ち始める割合、out=蹴って離れる速さ、up=蹴って上がる速さ、kg=重さの下限と上限 */
  v: 102,
  time: 3,
  slip: 0.7,
  kg: [0.68, 1.55],
  out: 84,
  up: 58
};
/* 重さ(標準機=1)。耐久が高く足が遅いほど重い。合わない機体だけ config.js の kg で決める。急襲は装備を捨てるほど軽くなる */
const wallKg = m => {
  const M = MECHS[m.mech];
  return clamp((M.kg || Math.sqrt(M.hp / MECHS.std.hp) / M.speed) / raidK(m), ...WALL.kg);
};
/* 体のすぐ横にある、体より高い壁を探す。r=届く距離 */
function wallAt(p, r, up = 3) {
  let g = r,
    w = null;
  for (const b of solids) {
    if (b.h < p.y + 12 || (b.y0 || 0) > p.y + up || !inB(b, p.x, p.z, 4 + r)) continue;
    let m = -1e9,
      x = 0,
      z = 0,
      seam = false;
    const f = (d, nx, nz, s) => {
      if (d > m) {
        m = d;
        x = nx;
        z = nz;
        seam = !!s;
      }
    };
    if (b.e) for (const e of b.e) f(e[0] * p.x + e[1] * p.z - e[2], e[0], e[1], e[3]);
    else {
      f(b.x0 - p.x, -1, 0);
      f(p.x - b.x1, 1, 0);
      f(b.z0 - p.z, 0, -1);
      f(p.z - b.z1, 0, 1);
    }
    if (!seam && m > 0 && m - 4 < g) {
      g = m - 4;
      w = { x, z, g };
    }
  }
  return w;
}
/* 壁を走っている間は true。その間は、いつもの走りや飛行の計算をしない */
function wallRun(dt, fz, ok) {
  const p = me.pos,
    v = me.vel,
    sp0 = !!key.Space;
  me.wk = Math.max(0, (me.wk || 0) - dt);
  if (me.ground) me.wl = null;
  let w = me.wr;
  if (!ok || me.ground || fz <= 0) {
    me.wr = null;
    return false;
  }
  if (!w) {
    if (sp0 || me.fall || me.wk > 0 || me.air < 0.12) return false;
    const h = wallAt(p, 1.2);
    /* 同じ壁を続けて走って、どこまでも登れないようにする */
    if (!h || (me.wl && me.wl.x * h.x + me.wl.z * h.z > 0.7)) return false;
    const fx = -Math.sin(me.yaw),
      fzz = -Math.cos(me.yaw),
      s = Math.sign(-h.z * fx + h.x * fzz) || 1,
      a = (-h.z * fx + h.x * fzz) * s;
    /* 壁に正面からぶつかる時や、壁から離れていく時は張り付かない */
    if (a < 0.45 || v.x * h.x + v.z * h.z > 14) return false;
    w = me.wr = { n: V(h.x, 0, h.z), d: V(-h.z * s, 0, h.x * s), t: 0 };
    me.wl = w.n;
    v.y = clamp(v.y, -10, 34);
    me.boost = false;
    bump(0.4);
    hiss('lowpass', 1400, 160, 0.25, 0.6);
    tone('sine', 110, 45, 0.2, 0.5);
  }
  w.t += dt;
  const kg = wallKg(me),
    end = WALL.time / kg,
    slip = w.t > end * WALL.slip;
  /* 走り出した後は、上半身の高さに壁があれば続ける(入口の上を通り抜けられる) */
  const h = wallAt(p, 5, 12);
  w.g = h ? h.g : 0;
  if (!h || w.t > end || w.n.x * h.x + w.n.z * h.z < 0.85) {
    /* 壁が終わったか、角か、時間切れ。勢いは残したまま離れる */
    me.wr = null;
    return false;
  }
  /* 曲がった壁では、向きを壁に合わせていく */
  const s = Math.sign(-h.z * w.d.x + h.x * w.d.z) || 1;
  w.n.set(h.x, 0, h.z);
  w.d.set(-h.z * s, 0, h.x * s);
  if (sp0) {
    /* 壁蹴り */
    const f = Math.max(60, v.x * w.d.x + v.z * w.d.z) * 0.8;
    v.copy(w.d).multiplyScalar(f).addScaledVector(w.n, WALL.out);
    v.y = WALL.up * Math.sqrt(MECHS[me.mech].jump);
    me.wr = null;
    me.wk = 0.4;
    fovK = 1.2;
    bump(0.7);
    hiss('bandpass', 300, 2200, 0.35, 0.7);
    tone('sine', 130, 40, 0.28, 0.6);
    for (let i = 0; i < 16; i++)
      emit(
        puffs,
        tmp
          .copy(p)
          .addScaledVector(h, -3.5)
          .setY(p.y + 2)
          .add(rv(3)),
        V(h.x * 26, 6, h.z * 26).add(rv(22)),
        0.5 + R() * 0.4,
        1.6,
        1.5,
        '#c4baa8',
        '#8b867d',
        0,
        3
      );
    return true;
  }
  const a = damp(v.x * w.d.x + v.z * w.d.z, (WALL.v / kg) * (net.on && ref.mode === 'race' ? 1.22 : 1), 5, dt),
    /* 隙間があれば壁へ寄せる */
    q = clamp(h.g * 12, 0, 30);
  MYS.wall += Math.abs(a) * dt;
  v.x = w.d.x * a - h.x * q;
  v.z = w.d.z * a - h.z * q;
  v.y = damp(v.y, slip ? -34 : 0, slip ? 3.2 : 2.6, dt);
  if (R() < dt * 45)
    emit(
      puffs,
      tmp
        .copy(p)
        .addScaledVector(h, -3.6)
        .setY(p.y + 1.5)
        .add(rv(1.5)),
      V(h.x * 10 - v.x * 0.15, 3, h.z * 10 - v.z * 0.15).add(rv(8)),
      0.4 + R() * 0.3,
      1.1,
      1.4,
      '#c4baa8',
      '#8b867d',
      0,
      2.5
    );
  return true;
}
/* 見た目: 足を壁に着けて走る。地面を走る時の脚の動きを使い、体ごと壁と反対側へ傾ける。自分にも相手にも使う */
const wqA = V(),
  wqQ = new T.Quaternion();
function pose(B, m, dt, mv, fx, fz) {
  if (B.wu) {
    for (const f of B.wu.reverse()) f();
    B.wu = null;
  }
  const w = m.wr;
  if (w) {
    const g = m.ground,
      b = m.boost;
    m.ground = true;
    m.boost = m.mech === 'fast' || m.mech === 'lady';
    pose0(B, m, dt, mv, fx, fz);
    m.ground = g;
    m.boost = b;
    B.wn = (B.wn || V()).copy(w.n);
  } else pose0(B, m, dt, mv, fx, fz);
  twoHand(B, m, dt);
  winch(B, m, dt);
  if (m.mech === 'haya') hayaDraw(B, m, dt);
  /* 格納庫の点検(hm)では launch.js が動かす */
  if (m !== hm && B.rig && m.mech !== 'dango') {
    const rs = B.cu ? B.cu.rigs : [B.rig];
    if (B.gk !== rs[0]) {
      B.gk = rs[0];
      B.gs2 = {};
    }
    RIG.gimbal(rs, B.gs2, m, dt, B.root.visible && !(B === my && FPV.live()));
  }
  wazaPose(B, m, dt);
  omoPose(B, m, dt);
  EGG.head(B);
  B.ww = damp(B.ww || 0, w ? 1 : 0, 11, dt);
  if (B.ww < 0.01 || !B.wn) return;
  wqA.set(B.wn.z, 0, -B.wn.x);
  B.root.quaternion.premultiply(wqQ.setFromAxisAngle(wqA, 0.5 * B.ww));
  B.root.position.addScaledVector(B.wn, -2.6 * B.ww);
  wallHand(B, m, dt);
}
/* 開いた手のひらを壁に当てる。q=前腕の向き、pd=手のひらの向き、fd=指の向き(pd と直角)。h.wr の手首は動かさない */
const whM = (x, y) => new T.Matrix4().makeBasis(x, y, x.clone().cross(y));
function openHand(h, q, pd, fd) {
  h.G.quaternion.setFromRotationMatrix(whM(pd, fd).multiply(whM(V(-h.s, 0, 0), V(0, -1, 0)).transpose()));
  h.G.quaternion.premultiply(q.clone().invert());
  h.G.position.copy(h.wr).sub(V(0, 0.72 * h.k, 0).applyQuaternion(h.G.quaternion));
  h.G.visible = true;
  h.S.visible = false;
  h.set([0.12, 0.05, 0.08, 0.16, 0]);
}
const handUndo = h => {
  const p = h.G.position.clone(),
    q = h.G.quaternion.clone(),
    v = h.G.visible,
    s = h.S.visible;
  return () => {
    h.G.position.copy(p);
    h.G.quaternion.copy(q);
    h.G.visible = v;
    h.S.visible = s;
    h.set(1);
  };
};
/* 壁側の手を壁につける。その手に武器を持っていたら、反対の手へ持ち替える(両手がふさがっていれば、使っていない方をしまう)。
   本物の姿勢は次のコマの前に元へ戻す(B.wu) */
function wallHand(B, m, dt) {
  const c = isC(m.mech) ? B.cu : null,
    arms = c ? c.arms : [B.aL, B.aR],
    g = c ? c.hold.rig : B.rig;
  if (!arms || !arms.length || !g || !g.hv || m.mech === 'quad' || m.mech === 'dango' || (B === my && FPV.live()))
    return;
  const n = B.wn,
    torso = arms[0].u.parent;
  B.root.updateMatrixWorld(true);
  const x = -V(n.x, 0, n.z).applyQuaternion(torso.getWorldQuaternion(new T.Quaternion()).invert()).x,
    side = x > 0 ? 1 : 0;
  if (B.ws === undefined || (B.hk || 0) < 0.06) B.ws = side;
  const yes = m.wr && B.ws === side && Math.abs(x) > 0.3 && !m.guard && !m.dead && !(m.thr > 0 && !side);
  if (m.wr) B.wg = m.wr.g || 0;
  B.hk = damp(B.hk || 0, yes ? 1 : 0, yes ? 15 : 20, dt);
  const k = B.hk;
  if (k < 0.02) return;
  const i = B.ws,
    s = i ? 1 : -1,
    a = arms[i],
    o = arms[1 - i],
    sc = B.root.scale.x,
    /* カスタムの装甲腕と油圧腕は手の形が別で、開いた手が付いていない(G に親がない) */
    h0h = g.hands && g.hands[i ? 'R' : 'L'],
    h = h0h && h0h.G.parent ? h0h : null,
    wl = h ? h.wr : i ? g.hv.R : g.hv.L,
    len = (a.f.position.length() + wl.length()) * sc,
    U = (B.wu = B.wu || []),
    keep = q => {
      const p = q.position.clone(),
        t = q.quaternion.clone(),
        v = q.visible;
      U.push(() => {
        q.position.copy(p);
        q.quaternion.copy(t);
        q.visible = v;
      });
    };
  for (const q of arms) {
    keep(q.u);
    keep(q.f);
  }
  /* 持ち物 */
  const all = [];
  for (const q in B.guns) for (const e of B.guns[q].o) all.push([e, q === m.wep]);
  all.push([B.blade, ['blade', 'spear', 'saw'].includes(melBase(m.wep))], [B.ball, m.wep === 'nade']);
  for (const e of B.dag) all.push([e, melBase(m.wep) === 'dagger']);
  if (c) for (const q in c.gear) for (const e of c.gear[q].hand) all.push([e, c.gear[q].id === m.wep]);
  const has = q => all.filter(([e], j) => e && e.visible && e.parent === q.f && all.findIndex(z => z[0] === e) === j),
    mine = has(a),
    other = has(o),
    go = mine.length && (!other.length || (mine.some(e => e[1]) && !other.some(e => e[1]))),
    hv = i ? g.hv.R : g.hv.L,
    h0 = a.f.localToWorld(hv.clone()),
    W0s = mine.map(([e]) => e.matrixWorld.clone()),
    put = (q, v, t, pole, w) => {
      const [qu, qf] = RIG.reach(q, v, torso.worldToLocal(t.clone()), pole);
      q.u.quaternion.slerp(qu, w);
      q.f.quaternion.slerp(qf, w);
    };
  let h1 = null;
  if (go) {
    const l = torso.worldToLocal(h0.clone());
    l.x *= -1;
    h1 = torso.localToWorld(l);
    put(o, i ? g.hv.L : g.hv.R, h1, V(-s * 0.4, -1, 0.3), k);
  }
  /* 手をつく所: 肩から壁へ下ろした点より、少し前の上 */
  const S = a.u.getWorldPosition(V()),
    d = S.clone().sub(m.pos).dot(n) + 4 + (B.wg || 0),
    t = V(m.vel.x, 0, m.vel.z).addScaledVector(n, -(m.vel.x * n.x + m.vel.z * n.z));
  if (t.lengthSq() < 1) t.set(-n.z, 0, n.x);
  t.normalize();
  const thick = (h ? 0.42 * h.k : 0.5) * sc,
    r = Math.sqrt(Math.max(0, len * len * 0.9 - (d - thick) * (d - thick))),
    fd = t
      .clone()
      .multiplyScalar(0.5)
      .add(V(0, 0.87, 0)),
    P = S.clone()
      .addScaledVector(n, thick - d)
      .addScaledVector(t, Math.min(r, len * 0.55) * (0.72 + 0.12 * Math.sin(time * 11)))
      .add(V(0, Math.min(r, len * 0.4) * 0.35, 0));
  if (h) P.addScaledVector(fd, -0.72 * h.k * sc);
  put(a, wl, P, V(s * 0.25, -1, 0.5), k);
  a.u.updateMatrixWorld(true);
  if (h && k > 0.3) {
    U.push(handUndo(h));
    openHand(h, h.G.parent.getWorldQuaternion(new T.Quaternion()), n.clone().negate(), fd);
  }
  mine.forEach(([e], j) => {
    keep(e);
    if (!go) {
      if (k > 0.4) e.visible = false;
      return;
    }
    const M = W0s[j],
      D = h1.clone().sub(h0).multiplyScalar(k);
    M.elements[12] += D.x;
    M.elements[13] += D.y;
    M.elements[14] += D.z;
    M.premultiply(a.f.matrixWorld.clone().invert()).decompose(e.position, e.quaternion, tmp);
  });
  if (go && k > 0.4)
    for (const [e] of other) {
      keep(e);
      e.visible = false;
    }
}
/* カメラの傾き。壁と反対側へ少しだけ */
let wallTilt = 0;
function wallCam(dt) {
  const w = me.wr,
    s = w ? w.n.x * Math.cos(me.yaw) - w.n.z * Math.sin(me.yaw) : 0;
  wallTilt = damp(wallTilt, -s * (calm ? 0.03 : FPV.live() ? 0.15 : 0.08), 8, dt);
  if (Math.abs(wallTilt) > 0.001) cam.rotateZ(wallTilt);
}
