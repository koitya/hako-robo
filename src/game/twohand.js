/* ===== 両手持ち =====
   大太刀・将の刀・槍・チェーンソーは、両手で握る。片手で動かした後の姿勢に重ねて、
   「武器をどこに、どちら向きに置くか」を先に決め、そこへ両腕を伸ばす。元の姿勢は次のコマの前に戻す(B.wu)。
   位置は肩の真ん中から見た値(前は -z、武器を持つ腕の側が -x。右手で持つカスタム機は左右を裏返す)。腕の長さに合わせて伸び縮みする。
   off=反対の手で握る所(武器から見た位置。刃は -y へ伸びる) */
const TWOH = {
  katana: { off: [0, 1.9, 0] },
  uchi: { off: [0, 1.6, 0] },
  bass: { off: [0, 2.9, 0] },
  spear: { off: [0, 4.0, 0] },
  saw: { off: [0, -3.9, -1.5] }
};
/* 1つの構え: [位置, 刃先の向き, 峰の向き, 体のひねり(省くとそのまま)] */
const TWP = {
  cut: [
    [0, -3.6, -4.6],
    [0.05, 0.75, -0.66],
    [0, 0.66, 0.75]
  ],
  cutRun: [
    [-1.2, -1.7, -4.2],
    [-0.3, 0.75, 0.6],
    [0, -0.6, 0.8]
  ],
  spear: [[-1.2, -3.2, -4.8], [-0.78, 0.16, -0.62], [0, 1, 0], -0.75],
  saw: [[-1.9, -4.2, -2.5], [0.42, 0.05, -0.9], [0, 1, 0], 0.45],
  /* 振り: 始め・真ん中・終わり */
  a: [
    [
      [-1.4, 1.4, -3.6],
      [-0.35, 0.75, 0.55]
    ],
    [
      [0, -1.4, -5.8],
      [0, 0.15, -1]
    ],
    [
      [0.9, -4.1, -4.4],
      [0.55, -0.5, -0.67]
    ]
  ],
  b: [
    [
      [1.3, -1.8, -4],
      [0.95, 0.12, 0.25]
    ],
    [
      [0, -1.9, -5.7],
      [0, 0, -1]
    ],
    [
      [-1.6, -2, -4.2],
      [-0.95, 0.02, -0.15]
    ]
  ],
  c: [
    [
      [0, 2.4, -3.2],
      [0, 0.6, 0.8]
    ],
    [
      [0, 0.4, -5.9],
      [0, 0.4, -0.92]
    ],
    [
      [0, -4.2, -4.6],
      [0, -0.4, -0.92]
    ]
  ]
};
const twQ = (d, u) => {
  /* 武器の -y を d へ、-z(峰)を u へ */
  const y = V(...d)
      .normalize()
      .negate(),
    b = V(...u);
  const z = b.addScaledVector(y, -b.dot(y)).normalize().negate(),
    x = y.clone().cross(z);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
};
for (const k of ['a', 'b', 'c']) {
  /* 峰は、刃の進む向きの反対 */
  const L = TWP[k],
    df = (a, b) => a[1].map((v, i) => v - b[1][i]);
  TWP[k] = [df(L[0], L[1]), df(L[0], L[2]), df(L[1], L[2])].map((u, i) => ({ p: V(...L[i][0]), q: twQ(L[i][1], u) }));
}
const TWO = (k, m) => {
  const [p, d, u, y] = TWP[k];
  return { p: V(...p), q: twQ(d, u), y };
};
const TW0 = { cut: TWO('cut'), cutRun: TWO('cutRun'), spear: TWO('spear'), saw: TWO('saw') };
/* いまの構え */
function twPose(w, ml, run, am = -1) {
  if (am >= 0 && w !== 'spear' && w !== 'saw') {
    const [a, b] = am < 0.5 ? [TWP.c[0], TWP.c[1]] : [TWP.c[1], TWP.c[2]],
      t = (am * 2) % 1.0001;
    return { p: a.p.clone().lerp(b.p, t), q: a.q.clone().slerp(b.q, t) };
  }
  if (w === 'spear' || w === 'saw') {
    const b = TW0[w],
      o = { p: b.p.clone(), q: b.q.clone(), y: b.y };
    if (!ml) return o;
    const u = ml.swing < 0 ? 0 : clamp(ml.swing / 0.14, 0, 1),
      e = u * u * (3 - 2 * u);
    if (w === 'spear') {
      /* 引いてから、まっすぐ突く */
      o.p.set(lerp(0.2, -2.7, e), lerp(-2.8, -1.7, e), lerp(-3.4, -6.4, e));
      o.y = -0.85;
    } else {
      const j = Math.sin(time * 78) * 0.12;
      o.p.set(-1.7, lerp(-2.4, -3.1, e) + j, lerp(-2.4, -3.5, e));
      if (e < 1) o.q.slerp(twQ([0.3, 0.6, -0.75], [0, 0.75, 0.6]), 1 - e);
    }
    return o;
  }
  if (!ml) {
    const b = run ? TW0.cutRun : TW0.cut;
    return { p: b.p.clone(), q: b.q.clone() };
  }
  const i = ml.i | 0,
    L = TWP[ml.k === 'katana' ? (i ? 'c' : 'a') : ['a', 'b', 'c'][i % 3]],
    u = ml.swing < 0 ? 0 : clamp(ml.swing / 0.14, 0, 1),
    e = u * u * (3 - 2 * u) * 2,
    [a, b, t] = e < 1 ? [L[0], L[1], e] : [L[1], L[2], e - 1];
  return { p: a.p.clone().lerp(b.p, t), q: a.q.clone().slerp(b.q, t) };
}
function twoHand(B, m, dt) {
  const w = m.wep,
    S = TWOH[w],
    c = isC(m.mech) ? B.cu : null,
    arms = c ? c.arms : [B.aL, B.aR],
    g = c ? c.hold.rig : B.rig;
  let it = null,
    ok =
      !!S && arms && arms.length > 1 && !!g && !!g.hv && !['heavy', 'quad', 'dango'].includes(m.mech) && B.root.visible;
  if (ok) {
    if (!c) it = B.blade;
    else
      for (const q in c.gear) {
        if (c.gear[q].id === w) it = c.gear[q].hand.find(o => o.visible) || it;
        /* 反対の手がふさがっている機体は、片手のまま */ else if (c.gear[q].hand.some(o => o.visible)) ok = false;
      }
  }
  const i = it && arms ? arms.findIndex(a => a.f === it.parent) : -1;
  if (!ok || i < 0) {
    B.t2 = null;
    return;
  }
  const yes = !(m.thr > 0) && !m.guard && !m.dead && !m.wr && !((B.hk || 0) > 0.05) && !m.side,
    s = (B.t2 = B.t2 && B.t2.k === w ? B.t2 : { k: w, w: 0 }),
    n = twPose(w, m.mel && TWOH[m.mel.k] ? m.mel : null, m.boost, ampPose(m));
  s.w = damp(s.w, yes ? 1 : 0, yes ? 14 : 24, dt);
  if (!s.p) {
    s.p = n.p.clone();
    s.q = n.q.clone();
    s.y = n.y || 0;
  }
  const r = m.mel || m.amp < 0 ? 45 : m.amp > 0 ? 20 : 11,
    f = 1 - Math.exp(-r * dt);
  s.p.lerp(n.p, f);
  s.q.slerp(n.q, f);
  s.y = lerp(s.y, n.y || 0, f);
  s.t = lerp(s.t || 0, n.y === undefined ? 0 : 1, f);
  if (s.w < 0.01) return;
  const U = (B.wu = B.wu || []),
    keep = q => {
      const p = q.position.clone(),
        t = q.quaternion.clone();
      U.push(() => {
        q.position.copy(p);
        q.quaternion.copy(t);
      });
    },
    a = arms[i],
    b = arms[1 - i],
    mi = i ? -1 : 1,
    ha = i ? g.hv.R : g.hv.L,
    hb = i ? g.hv.L : g.hv.R,
    torso = a.u.parent,
    k = (a.f.position.length() + ha.length()) / 7.8,
    gs = it.scale.x;
  for (const q of [a.u, a.f, b.u, b.f, it]) keep(q);
  if (s.t > 0.01) {
    keep(torso);
    const y = (s.y * mi - torso.rotation.y) * s.t * s.w;
    torso.rotation.y += y;
    const hd = c ? c.head : B.head;
    if (hd) {
      keep(hd);
      hd.rotation.y -= clamp(y, -0.7, 0.7);
    }
  }
  const mid = a.u.position.clone().add(b.u.position).multiplyScalar(0.5),
    p = V(s.p.x * mi, s.p.y, s.p.z)
      .multiplyScalar(k)
      .add(mid),
    q = i ? new T.Quaternion(s.q.x, -s.q.y, -s.q.z, s.q.w) : s.q,
    off = V(S.off[0] * mi, S.off[1], S.off[2])
      .multiplyScalar(gs)
      .applyQuaternion(q),
    /* 両手が届く所まで、武器を寄せる */
    pull = (h, sh, l) => {
      const d = h.clone().sub(sh.position),
        x = d.length() - l;
      if (x > 0) p.addScaledVector(d, -x / d.length());
    },
    la = (a.f.position.length() + ha.length()) * 0.985,
    lb = (b.f.position.length() + hb.length()) * 0.985;
  for (let j = 0; j < 5; j++) {
    pull(p, a.u, la);
    pull(p.clone().add(off), b.u, lb);
  }
  const put = (o, h, t, x) => {
    const [qu, qf] = RIG.reach(o, h, t, V(x, -1, 0.25));
    o.u.quaternion.slerp(qu, s.w);
    o.f.quaternion.slerp(qf, s.w);
  };
  put(a, ha, p, -0.55 * mi);
  it.quaternion.slerp(a.u.quaternion.clone().multiply(a.f.quaternion).invert().multiply(q), s.w);
  /* 反対の手は、実際に武器がある所を握る */
  const at = it.position
    .clone()
    .applyQuaternion(a.f.quaternion)
    .add(a.f.position)
    .applyQuaternion(a.u.quaternion)
    .add(a.u.position);
  put(b, hb, at.add(off), 0.55 * mi);
}
