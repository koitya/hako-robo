/* ===== カスタム機の見た目だけの調整。性能と当たり判定には影響しない =====
   s=大きさ[頭,胴,腕,脚の太さ] c=部位ごとの色[頭,胴,腕,脚](nullなら全体の色)
   al=左腕だけ別の種類('' なら右と同じ) d=飾り[頭,肩,腰] */
const LOOKS = (() => {
  const { blob, cyl, wedge, M, bake, dk, st, rb } = RIG.X;
  const NONE = { s: [1, 1, 1, 1], c: [null, null, null, null], al: '', d: ['none', 'none', 'none'] },
    LIM = [
      [0.7, 1.4],
      [0.85, 1.2],
      [0.8, 1.25],
      [0.8, 1.45]
    ],
    DECO = [
      [
        ['none', 'なし'],
        ['horn', '一本角'],
        ['horns', '二本角'],
        ['crest', 'とさか'],
        ['halo', '光の輪'],
        ['bow', 'リボン']
      ],
      [
        ['none', 'なし'],
        ['spike', 'トゲ'],
        ['flag', 'のぼり旗'],
        ['lamp', '作業灯'],
        ['cape', 'マント']
      ],
      [
        ['none', 'なし'],
        ['cloth', '腰布'],
        ['tank', '予備タンク'],
        ['charm', 'お守り'],
        ['tail', 'しっぽ']
      ]
    ],
    copy = o => JSON.parse(JSON.stringify(o)),
    hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  /* 相手から届いた値もここを通す。arms=使える腕の名前の一覧 */
  function clean(x, arms) {
    const o = copy(NONE);
    if (!x || typeof x !== 'object') return o;
    if (Array.isArray(x.s))
      LIM.forEach(([a, b], i) => {
        const v = x.s[i];
        if (typeof v === 'number' && isFinite(v)) o.s[i] = Math.round(clamp(v, a, b) * 100) / 100;
      });
    if (Array.isArray(x.c))
      for (let i = 0; i < 4; i++) {
        const q = x.c[i];
        if (Array.isArray(q) && hex(q[0]) && hex(q[1])) o.c[i] = [q[0], q[1]];
      }
    if (arms.includes(x.al)) o.al = x.al;
    if (Array.isArray(x.d)) DECO.forEach((L, i) => L.some(q => q[0] === x.d[i]) && (o.d[i] = x.d[i]));
    return o;
  }
  /* 飾りの形。前は -z。c=[主, 副]、h=腰の前後の厚み(腰布だけ使う) */
  function deco(id, c, h = 1) {
    const g = new T.Group(),
      l = [],
      W = M(c[0]),
      K = M(c[1]),
      O = M('#d9a63c', 0, 0, false),
      lit = q => ({ k: 'lit', c: q }),
      put = (geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
        l.push([
          { geometry, material },
          new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z)
        ]),
      S2 = [-1, 1];
    if (id === 'horn') {
      let y = -0.3,
        z = -0.55;
      for (let i = 0; i < 6; i++) {
        const t = 0.85 - i * 0.16,
          e = 0.46,
          w = 0.27 * (1 - i / 6.8);
        put(
          cyl(w * 0.82, w, e * 1.15, 'y', 8),
          i > 4 ? O : W,
          0,
          y + (Math.cos(t) * e) / 2,
          z - (Math.sin(t) * e) / 2,
          -t
        );
        y += Math.cos(t) * e;
        z -= Math.sin(t) * e;
      }
    }
    if (id === 'horns')
      for (const s of S2) {
        let x = s * 0.5,
          y = -0.4;
        for (let i = 0; i < 6; i++) {
          const t = 1.25 - i * 0.3,
            e = 0.5,
            w = 0.3 * (1 - i / 6.6);
          put(
            cyl(w * 0.82, w, e * 1.15, 'y', 8),
            i > 4 ? O : K,
            x + (s * Math.sin(t) * e) / 2,
            y + (Math.cos(t) * e) / 2,
            0,
            0,
            0,
            -s * t
          );
          x += s * Math.sin(t) * e;
          y += Math.cos(t) * e;
        }
      }
    if (id === 'crest')
      for (let i = 0; i < 6; i++)
        put(
          blob(0.16, 1.2 - Math.abs(i - 1.6) * 0.16, 0.44, { b: 0.04 }),
          i % 2 ? W : K,
          0,
          0.2 - i * 0.08,
          -0.7 + i * 0.36,
          0.25 + i * 0.13
        );
    if (id === 'halo') {
      put(new T.TorusGeometry(1.15, 0.07, 6, 36), lit('#ffe08a'), 0, 1.0, 0.25, PI / 2 - 0.22);
      put(new T.TorusGeometry(1.38, 0.03, 5, 36), lit('#ffe08a'), 0, 1.0, 0.25, PI / 2 - 0.22);
      put(cyl(0.05, 0.05, 1.3, 'y', 6), st, 0, 0.4, 0.75, 0.15);
    }
    if (id === 'bow') {
      for (const s of S2) {
        put(
          wedge(
            0.42,
            [
              [-0.1, 0.16],
              [-0.6, 0.62],
              [-1.35, 0.72],
              [-1.5, 0],
              [-1.35, -0.6],
              [-0.6, -0.45],
              [-0.1, -0.16]
            ],
            0.1
          ),
          K,
          0,
          0.3,
          0.15,
          0,
          (s * PI) / 2
        );
        put(
          wedge(
            0.14,
            [
              [0, 0.1],
              [-0.25, 0],
              [-1.0, -1.7],
              [-0.55, -1.8]
            ],
            0.04
          ),
          K,
          0,
          0.15,
          0.4,
          0,
          s * 0.75
        );
      }
      put(blob(0.42, 0.5, 0.5, { b: 0.1 }), O, 0, 0.3, 0.15);
    }
    if (id === 'spike')
      for (const [z, k] of [
        [-0.75, 0.8],
        [0, 1.1],
        [0.75, 0.8]
      ]) {
        put(cyl(0.46 * k, 0.5 * k, 0.24, 'y', 10), st, 0, 0.05, z);
        put(cyl(0.04, 0.4 * k, 1.7 * k, 'y', 8), O, 0, 0.1 + 0.85 * k, z);
      }
    if (id === 'flag') {
      put(cyl(0.1, 0.13, 8.4, 'y', 8), st, 0, 3.6, 0);
      put(cyl(0.07, 0.07, 1.9, 'z', 8), st, 0, 7.6, 0.95);
      put(blob(0.1, 6.0, 1.7, { b: 0.03 }), W, 0, 4.5, 1.0);
      put(blob(0.13, 0.8, 1.72, { b: 0.03 }), K, 0, 7.0, 1.0);
      put(blob(0.13, 0.5, 1.72, { b: 0.03 }), K, 0, 1.85, 1.0);
      put(cyl(0.52, 0.52, 0.14, 'x', 20), K, 0, 4.7, 1.0);
      put(blob(0.5, 0.5, 0.5, { b: 0.1 }), dk, 0, -0.2, 0);
    }
    if (id === 'lamp') {
      put(blob(0.5, 0.5, 0.7, { b: 0.1 }), dk, 0, 0.2, 0);
      put(cyl(0.52, 0.52, 0.7, 'z', 16), K, 0, 0.75, -0.1);
      put(cyl(0.42, 0.42, 0.08, 'z', 16), lit('#fff3cf'), 0, 0.75, -0.48);
      put(new T.TorusGeometry(0.52, 0.06, 6, 18), st, 0, 0.75, -0.46);
    }
    if (id === 'cape') {
      /* 背中に下がる布。5列の板を、裾へ広げながら重ねる */
      for (let i = -2; i < 3; i++)
        for (let k = 0; k < 4; k++) {
          const f = 1 + k * 0.17;
          put(
            blob(1.28 * f, 2.3, 0.14, { b: 0.04 }),
            k === 3 || Math.abs(i) === 2 ? K : W,
            i * 1.1 * f,
            -0.9 - k * 2.1,
            0.25 + k * 0.42 - Math.abs(i) * 0.24 + (i % 2 ? 0.1 : 0),
            -0.2,
            -i * 0.13,
            i * 0.03 * k
          );
        }
      put(blob(5.4, 0.4, 0.6, { b: 0.1 }), O, 0, 0.35, 0);
    }
    if (id === 'cloth')
      for (const z of S2) {
        for (let k = 0; k < 3; k++)
          put(
            blob(1.5 - k * 0.06, 1.35, 0.12, { b: 0.03 }),
            k === 1 ? K : W,
            0,
            -0.5 - k * 1.2,
            z * (h + 0.15 + k * 0.16),
            -z * 0.13
          );
        put(blob(1.45, 0.2, 0.2, { b: 0.04 }), O, 0, -3.6, z * (h + 0.62));
      }
    if (id === 'tank') {
      for (const s of S2) {
        put(cyl(0.5, 0.5, 1.7, 'y', 14), W, 0, -0.5, s * 0.55);
        put(cyl(0.3, 0.5, 0.3, 'y', 14), K, 0, 0.5, s * 0.55);
        put(cyl(0.53, 0.53, 0.22, 'y', 14), O, 0, -0.5, s * 0.55);
      }
      put(blob(0.3, 1.0, 1.4, { b: 0.08 }), dk, -0.45, -0.4, 0);
    }
    if (id === 'charm') {
      put(cyl(0.05, 0.05, 1.0, 'y', 6), O, 0, -0.35, 0);
      put(blob(0.24, 1.5, 1.05, { b: 0.08, top: 0.8 }), M('#c8323c', 0, 0, false), 0, -1.55, 0);
      put(blob(0.28, 0.9, 0.4, { b: 0.04 }), W, 0, -1.6, 0);
      put(blob(0.3, 0.2, 0.5, { b: 0.05 }), O, 0, -0.85, 0);
    }
    if (id === 'tail') {
      let y = 0,
        z = 0;
      for (let i = 0; i < 10; i++) {
        const t = -0.5 + i * 0.2,
          e = 0.78,
          w = 0.62 * (1 - i / 13);
        put(
          blob(w * 1.7, w * 1.5, e, { b: 0.1 }),
          i % 3 === 2 ? K : W,
          0,
          y + (Math.sin(t) * e) / 2,
          z + (Math.cos(t) * e) / 2,
          -t
        );
        put(cyl(w * 0.6, w * 0.6, 0.24, 'z', 10), rb, 0, y, z, -t);
        y += Math.sin(t) * e;
        z += Math.cos(t) * e;
      }
      put(
        wedge(
          0.2,
          [
            [-0.2, -0.3],
            [0.9, -0.7],
            [1.5, 0.2],
            [0.8, 0.8],
            [-0.2, 0.3]
          ],
          0.05
        ),
        O,
        0,
        y,
        z,
        -1.3
      );
    }
    bake(g, l, []);
    return g;
  }
  /* 部品の外形を、ref の座標で測る */
  function extent(list, ref) {
    ref.updateWorldMatrix(true, true);
    const inv = ref.matrixWorld.clone().invert(),
      b = new T.Box3(),
      m = new T.Matrix4();
    for (const o of list)
      o.traverse(q => {
        if (!q.isMesh || q.material.transparent) return;
        q.geometry.computeBoundingBox();
        b.union(q.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inv, q.matrixWorld)));
      });
    return b;
  }
  /* 肩の軸のまわりで、胴の表面と腕の内側のすき間を測る。
     軸の近くだけを見るので、腕を振ってもこの値は変わらない */
  const ray = new T.Raycaster();
  function gap(torso, T0, a, s, r) {
    torso.updateWorldMatrix(true, true);
    const w = V(),
      dir = V(),
      hit = (list, y, z, from) => {
        torso.localToWorld(w.set(from ? s * 12 : a.u.position.x - s * 4, a.u.position.y + y, a.u.position.z + z));
        dir.set(from ? -s : s, 0, 0).transformDirection(torso.matrixWorld);
        ray.set(w, dir);
        const h = ray.intersectObjects(list, false)[0];
        return h ? torso.worldToLocal(h.point).x * s : null;
      },
      arm = a.u.children.filter(q => q !== a.f);
    const solid = L => {
        const o = [];
        for (const q of L) q.traverse(m => m.isMesh && !m.material.transparent && o.push(m));
        return o;
      },
      TM = solid(T0),
      AM = solid(arm);
    let g = 1e9,
      body = -1e9,
      inn = 1e9;
    for (let i = 0; i < 9; i++) {
      const t = (i * PI) / 4,
        y = i < 8 ? Math.cos(t) * r : 0,
        z = i < 8 ? Math.sin(t) * r : 0,
        b = hit(TM, y, z, true),
        m = hit(AM, y, z, false);
      if (b !== null) body = Math.max(body, b);
      if (m !== null) inn = Math.min(inn, m);
      if (b !== null && m !== null) g = Math.min(g, m - b);
    }
    return { g, body, inn };
  }
  /* 胴と腕が離れていたら、腕を寄せて、残ったすき間は肩の軸でつなぐ */
  function joint(torso, T0, a, s) {
    let q = gap(torso, T0, a, s, 0.3);
    if (q.g < -0.05) return;
    const wide = gap(torso, T0, a, s, 1.1),
      near = Math.min(q.g, wide.g);
    if (near > 0.1 && near < 1e8) a.u.position.x -= s * Math.min(near - 0.05, 2.5);
    q = gap(torso, T0, a, s, 0.3);
    const px = a.u.position.x * s,
      to = q.body > 0.3 ? q.body - 0.45 : 0.5,
      out = Math.max(px, q.inn < 1e8 ? q.inn + 0.3 : px),
      g = new T.Group(),
      l = [],
      I = (x, y, z) => new T.Matrix4().setPosition(x, y, z),
      len = Math.max(0.3, out - to);
    l.push([{ geometry: cyl(0.5, 0.5, len, 'x', 14), material: dk }, I((s * (out + to)) / 2, 0, 0)]);
    l.push([
      { geometry: cyl(0.66, 0.66, 0.26, 'x', 14), material: st },
      I(s * Math.max(to + 0.5, (out + to) / 2), 0, 0)
    ]);
    bake(g, l, []);
    g.position.set(0, a.u.position.y, a.u.position.z);
    torso.add(g);
  }
  /* 胴の下と腰の上が離れていたら、間を円い柱でつなぐ */
  function waist(torso, T0, hips) {
    hips.add(torso);
    hips.updateWorldMatrix(true, true);
    const w = V(),
      dir = V(),
      solid = L => {
        const o = [];
        for (const q of L) q.traverse(m => m.isMesh && !m.material.transparent && o.push(m));
        return o;
      },
      hit = (list, x, z, y, d) => {
        hips.localToWorld(w.set(x, y, z));
        dir.set(0, d, 0).transformDirection(hips.matrixWorld);
        ray.set(w, dir);
        const h = ray.intersectObjects(list, false)[0];
        return h ? hips.worldToLocal(h.point).y : null;
      },
      TM = solid(T0),
      HM = solid(hips.children.filter(q => q !== torso)),
      zc = torso.position.z;
    let lo = 1e9,
      hi = -1e9,
      g = 1e9;
    for (let i = 0; i < 9; i++) {
      const t = (i * PI) / 4,
        x = i < 8 ? Math.cos(t) * 0.6 : 0,
        z = zc + (i < 8 ? Math.sin(t) * 0.6 : 0),
        a = hit(TM, x, z, -9, 1),
        b = hit(HM, x, z, 9, -1);
      if (a !== null) lo = Math.min(lo, a);
      if (b !== null) hi = Math.max(hi, b);
      if (a !== null && b !== null) g = Math.min(g, a - b);
    }
    if (g < -0.1 || g > 8) return;
    const up = lo + 0.6,
      dn = hi - 0.4,
      r = clamp(
        Math.min(
          extent(T0, torso).max.x * 0.42,
          extent(
            hips.children.filter(q => q !== torso),
            hips
          ).max.x * 0.6
        ),
        0.6,
        1.3
      ),
      o = new T.Group(),
      l = [],
      I = y => new T.Matrix4().setPosition(0, y, 0);
    l.push([{ geometry: cyl(r, r, up - dn, 'y', 18), material: dk }, I((up + dn) / 2)]);
    for (let y = hi + 0.12; y < lo; y += 0.34)
      l.push([{ geometry: cyl(r + 0.12, r + 0.12, 0.16, 'y', 18), material: rb }, I(y)]);
    bake(o, l, []);
    o.position.set(0, -torso.position.y, 0);
    torso.add(o);
  }
  /* 脚の太さ。長さは変えないので、足は今まで通り地面を踏む */
  function thick(L, k) {
    for (const g of [L.L, L.Rr])
      for (const n of ['th', 'kn', 'mt', 'ft']) {
        const b = g[n];
        if (!b) continue;
        for (const o of b.children) {
          if (['kn', 'mt', 'ft'].some(m => g[m] === o)) continue;
          o.position.x *= k;
          o.position.z *= k;
          o.scale.x *= k;
          o.scale.z *= k;
        }
        for (const q of L.pist)
          for (const [w, v] of [
            [q.nA, q.A],
            [q.nE, q.E]
          ])
            if (w === b) {
              v.x *= k;
              v.z *= k;
            }
      }
  }
  /* 飾りを取り付ける。o={head,hk,torso,arms,hips,shY,back,legOK,armOK,headOK} cs=部位の色 */
  function dress(x, cs, o) {
    if (x.d[0] !== 'none' && o.headOK) {
      const g = deco(x.d[0], cs(0));
      g.position.set(0, Math.min(extent(o.hk, o.head).max.y, 1.9), 0);
      o.head.add(g);
    }
    if (x.d[1] === 'cape') {
      const g = deco('cape', cs(1));
      g.position.set(0, o.shY + 0.5, o.back);
      o.torso.add(g);
    } else if (x.d[1] !== 'none' && o.armOK)
      (x.d[1] === 'flag' ? [o.arms[0]] : o.arms).forEach(a => {
        const b = extent(
            a.u.children.filter(q => q !== a.f),
            a.u
          ),
          g = deco(x.d[1], cs(2));
        g.position.set((b.min.x + b.max.x) / 2, b.max.y - 0.12, x.d[1] === 'flag' ? 0.3 : 0);
        a.u.add(g);
      });
    if (x.d[2] === 'none' || !o.legOK) return;
    const b = extent(
        o.hips.children.filter(q => q.isMesh),
        o.hips
      ),
      w = Math.min(Math.max(b.max.x, -b.min.x), 2.6);
    if (x.d[2] === 'cloth') o.hips.add(deco('cloth', cs(3), Math.min(1.9, Math.max(-b.min.z, b.max.z) * 0.92)));
    else if (x.d[2] === 'tail') {
      const g = deco('tail', cs(3));
      g.position.set(0, 0.2, Math.min(b.max.z, 1.8) * 0.8);
      o.hips.add(g);
    } else
      for (const s of x.d[2] === 'tank' ? [1, -1] : [1]) {
        const g = deco(x.d[2], cs(3));
        g.position.set(s * (w + 0.35), 0.35, 0);
        if (s < 0) g.rotation.y = PI;
        o.hips.add(g);
      }
  }
  return { NONE, LIM, DECO, clean, extent, gap, joint, waist, thick, dress };
})();
