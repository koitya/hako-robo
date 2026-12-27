/* ===== 倒れる木 =====
   幹だけに当たりがある。爆発か、陸戦でダッシュした機体がぶつかると、押された向きへ倒れる。
   全部まとめて描く(InstancedMesh)ので軽い。倒れ方に運は使わず、2人とも同じになる。ラウンドごとに元へ戻す */
const TREE = { half: 2.1, time: 1.25, bump: 8 };
const trM = new T.Matrix4(),
  trQ = new T.Quaternion(),
  trS = V(),
  trP = V(),
  trE = V(),
  treeFall = [];
/* L=[x, z, 太さと高さの倍率, 種類の番号]。kinds=[{ trunk, leaf, h }]。trunk と leaf は、根元が原点の形 */
function mkTrees(W, sol, L, kinds, gy) {
  const all = [];
  kinds.forEach((K, k) => {
    const Q = L.filter(q => q[3] === k);
    if (!Q.length) return;
    const ms = [
      [K.trunk, true],
      [K.leaf, true]
    ].map(([g, sh]) => {
      const o = new T.InstancedMesh(g, new T.MeshLambertMaterial({ vertexColors: true }), Q.length);
      o.castShadow = sh;
      o.receiveShadow = true;
      o.frustumCulled = false;
      W.add(o);
      return o;
    });
    Q.forEach(([x, z, s], i) => {
      const y = gy(x, z) - 0.6,
        w = TREE.half * s,
        b = { x0: x - w, x1: x + w, z0: z - w, z1: z + w, h: y + K.h * s };
      if (y < 0) b.y0 = y - 4;
      sol.push(b);
      const t = { x, y, z, s, b, h0: b.h, ms, i, r: wrHash(x, z, 1) * 6.28, down: 0, a: 0, H: K.h * s };
      const c = new T.Color().setHSL(0, 0, 0.82 + wrHash(z, x, 2) * 0.36);
      for (const m of ms) m.setColorAt(i, c);
      treePut(t);
      all.push(t);
    });
  });
  return all;
}
/* 倒れ具合 a(0〜1)に合わせて置く */
function treePut(t) {
  trQ.setFromAxisAngle(trE.set(0, 1, 0), t.r);
  if (t.a) {
    const q = new T.Quaternion().setFromAxisAngle(trE.set(t.dz, 0, -t.dx), t.a * 1.46);
    trQ.premultiply(q);
  }
  t.ms.forEach((m, j) => {
    const s = j && t.a ? t.s * lerp(1, 0.62, t.a) : t.s;
    m.setMatrixAt(t.i, trM.compose(trP.set(t.x, t.y, t.z), trQ, trS.set(s, j ? t.s : s, s)));
    m.instanceMatrix.needsUpdate = true;
  });
}
function treeHit(p, r) {
  const L = WORLD[mapId].trees;
  if (!L) return 0;
  let n = 0;
  for (const t of L) {
    if (t.down || Math.abs(p.y - t.y) > r + t.H) continue;
    let dx = t.x - p.x,
      dz = t.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > r + TREE.half) continue;
    if (d < 0.5) dx = 1;
    const l = Math.hypot(dx, dz);
    t.dx = dx / l;
    t.dz = dz / l;
    t.down = 1;
    t.v = 0.25;
    t.b.h = t.y + 2;
    treeFall.push(t);
    n++;
    if (n < 4)
      from(trP.set(t.x, t.y + 5, t.z).clone(), 420, v => {
        hiss('bandpass', 900, 260, 0.35, 0.6 * v);
        tone('square', 180, 60, 0.12, 0.25 * v);
        setTimeout(() => {
          hiss('lowpass', 700, 90, 0.6, 0.8 * v);
          tone('sine', 70, 30, 0.4, 0.6 * v);
        }, 900);
      });
  }
  return n;
}
function treeTick(dt) {
  for (let i = treeFall.length - 1; i >= 0; i--) {
    const t = treeFall[i];
    if (!t.down) {
      treeFall.splice(i, 1);
      continue;
    }
    t.v += dt * 2.6 * (0.25 + t.a);
    t.a += t.v * dt;
    if (t.a >= 1) {
      t.a = 1;
      treeFall.splice(i, 1);
      for (let e = 0; e < 14; e++) {
        const q = t.H * (0.4 + R() * 0.6);
        emit(
          e % 3 ? puffs : bits,
          tmp.set(t.x + t.dx * q, t.y + 2, t.z + t.dz * q).add(rv(5)),
          V(0, 9, 0).add(rv(16)),
          0.8 + R() * 0.5,
          1.4,
          2,
          MP.leaf || '#7fa05a',
          '#6b6a52',
          e % 3 ? 2 : 40,
          1.6
        );
      }
    }
    treePut(t);
  }
  /* 陸戦: ダッシュした機体が木をへし折る(自分の分だけ。COM の分は部屋主) */
  if (!HV() || !WORLD[mapId].trees || ref.phase !== 'fight') return;
  for (const m of COM.on ? [me, ri] : [me]) {
    if (!m.boost || (m === me ? me.dead : !ri.alive)) continue;
    const s = Math.hypot(m.vel.x, m.vel.z);
    if (s < 30 && !(m === ri)) continue;
    const q = V(Math.round(m.pos.x * 10) / 10, Math.round(m.pos.y), Math.round(m.pos.z * 10) / 10);
    if (treeHit(q, TREE.bump)) {
      send({ t: 'bk', k: 'ashi', p: q.toArray() });
      if (m === me) bump(0.7);
    }
  }
}
function treeReset() {
  for (const t of WORLD[mapId].trees || [])
    if (t.down) {
      t.down = t.a = 0;
      t.b.h = t.h0;
      treePut(t);
    }
}
/* 形: [ジオメトリ, 色] を1つにまとめる(面ごとに平らに光る) */
const treeGeo = L => {
  const g = fuse(L);
  g.deleteAttribute('uv');
  return g;
};
const blob = (x, y, z, r, k, c) => [new T.IcosahedronGeometry(r, 0).scale(1, k, 1).translate(x, y, z), c];
/* ジャングルの大木: 高い所にだけ葉がある */
const TREEJ = () => [
  {
    h: 46,
    trunk: treeGeo([
      [new T.CylinderGeometry(1.2, 1.9, 46, 7, 3).translate(0, 23, 0), y => (y > 30 ? '#6e5a40' : '#5a4631')],
      ...[0, 1, 2, 3].map(i => [
        new T.ConeGeometry(1.2, 8, 4)
          .rotateZ(-0.32)
          .translate(1.9, 3, 0)
          .rotateY(i * 1.57 + 0.4),
        '#4d3b2a'
      ]),
      [new T.CylinderGeometry(0.4, 0.8, 14, 5).rotateZ(0.9).translate(-5, 39, 0), '#6e5a40'],
      [new T.CylinderGeometry(0.4, 0.8, 14, 5).rotateZ(-0.9).translate(5, 36, 1), '#6e5a40']
    ]),
    leaf: treeGeo([
      blob(0, 50, 0, 13, 0.45, '#3f7a3a'),
      blob(-11, 45, 3, 9, 0.42, '#336a34'),
      blob(10, 42, 4, 9, 0.42, '#4b8a3e'),
      blob(2, 45, -11, 8.5, 0.42, '#2f6233')
    ])
  },
  {
    /* ヤシのような細い木 */
    h: 34,
    trunk: treeGeo([
      [
        new T.CylinderGeometry(0.8, 1.4, 35, 6, 5).translate(0, 17, 0),
        y => (Math.floor(y / 3) % 2 ? '#8a7350' : '#77613f')
      ]
    ]),
    leaf: treeGeo(
      [0, 1, 2, 3, 4, 5, 6].map(i => [
        new T.ConeGeometry(2.1, 17, 3)
          .scale(1, 1, 0.22)
          .rotateZ(-1.95)
          .translate(7.6, 32.6, 0)
          .rotateY((i * PI * 2) / 7),
        i % 2 ? '#5c9440' : '#467f38'
      ])
    )
  }
];
/* 雪山の針葉樹 */
const TREEY = () => [
  {
    h: 40,
    trunk: treeGeo([[new T.CylinderGeometry(0.7, 1.6, 34, 6).translate(0, 17, 0), '#4a3a30']]),
    leaf: treeGeo(
      [
        [9, 15, 16],
        [7.4, 14, 24],
        [5.6, 13, 32],
        [3.4, 11, 40]
      ].flatMap(([r, h, y], i) => [
        [new T.ConeGeometry(r, h, 8).rotateY(i).translate(0, y, 0), i % 2 ? '#2f5348' : '#294a42'],
        [new T.ConeGeometry(r * 0.72, h * 0.62, 8).rotateY(i).translate(0, y + h * 0.215, 0), '#e6eef4']
      ])
    )
  }
];
/* 足元の草。見た目だけ(機体の腰くらいまで) */
function mkGrass(W, L, cs, gy) {
  const B = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * PI * 2,
      r = 0.5 + (i % 3) * 0.35;
    B.push([
      new T.ConeGeometry(1.15, 9.5, 3)
        .scale(1, 1, 0.16)
        .translate(0, 4.4, 0)
        .rotateX(0.45 + (i % 3) * 0.17)
        .translate(0, 0, r)
        .rotateY(a),
      cs[i % cs.length]
    ]);
  }
  const o = new T.InstancedMesh(
    treeGeo(B),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    L.length
  );
  L.forEach(([x, z, s], i) => {
    trQ.setFromAxisAngle(trE.set(0, 1, 0), i * 2.4);
    o.setMatrixAt(i, trM.compose(trP.set(x, gy(x, z) - 0.4, z), trQ, trS.set(s * 1.25, s, s * 1.25)));
  });
  o.receiveShadow = true;
  o.frustumCulled = false;
  W.add(o);
}
