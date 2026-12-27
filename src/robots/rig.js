/* ===== 新しい機体。板金の部品を骨ごとに振り分けて焼き込み、脚は地面を踏む計算で動かす ===== */
const RIGX = {};
const RIG = (() => {
  const S2 = [-1, 1];
  let sd = 7;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const tex = (f, w = 512, h = 512) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  /* パネルの継ぎ目、鋲、雨だれ、塗装の欠け */
  const panel = tex(
    (g, w, h) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = rnd() < 0.5 ? 'rgba(40,40,46,.07)' : 'rgba(255,255,255,.5)';
        g.fillRect(((rnd() * 8) | 0) * 128, ((rnd() * 8) | 0) * 128, 128 * (1 + ((rnd() * 2) | 0)), 128);
      }
      for (let i = 0; i < 150; i++) {
        const x = rnd() * w,
          y = rnd() * h,
          l = 20 + rnd() * 150,
          q = g.createLinearGradient(0, y, 0, y + l);
        q.addColorStop(0, 'rgba(56,42,32,.34)');
        q.addColorStop(1, 'rgba(56,42,32,0)');
        g.fillStyle = q;
        g.fillRect(x, y, 1 + rnd() * 4, l);
      }
      g.strokeStyle = 'rgba(18,20,26,.8)';
      g.lineWidth = 2;
      const L = (a, b, c, d) => {
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(c, d);
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.55)';
        g.beginPath();
        g.moveTo(a + 2, b + 2);
        g.lineTo(c + 2, d + 2);
        g.stroke();
        g.strokeStyle = 'rgba(18,20,26,.8)';
      };
      for (const y of [230, 430, 620, 800]) L(0, y, w, y);
      for (let k = 0; k < 5; k++) {
        const y = [60, 230, 430, 620, 800][k],
          e = [230, 430, 620, 800, 970][k];
        for (let x = (k % 2) * 64; x < w; x += 128 + (((x / 128) | 0) % 3) * 64) L(x, y, x, e);
      }
      for (let i = 0; i < 22; i++) {
        const x = rnd() * (w - 90),
          y = 100 + rnd() * 800,
          a = 22 + rnd() * 50,
          b = 14 + rnd() * 34;
        g.strokeRect(x, y, a, b);
        if (i % 3 === 0) {
          g.fillStyle = 'rgba(24,26,32,.75)';
          for (let k = 0; k < 4; k++) g.fillRect(x + 4, y + 4 + (k * b) / 5, a - 8, 2);
        }
      }
      g.fillStyle = 'rgba(20,22,28,.7)';
      for (let i = 0; i < 64; i++)
        for (const y of [238, 422, 612, 792]) {
          g.beginPath();
          g.arc(8 + i * 16, y, 1.5, 0, 7);
          g.fill();
        }
      g.font = '700 13px sans-serif';
      for (let i = 0; i < 12; i++) {
        g.fillStyle = 'rgba(24,26,32,.75)';
        g.fillText(['注意 高温', 'STEP 禁止', '整備口 A', '油圧 21MPa'][i % 4], rnd() * 900, 120 + rnd() * 780);
      }
      for (let i = 0; i < 260; i++) {
        g.fillStyle = rnd() < 0.7 ? 'rgba(52,48,47,.65)' : 'rgba(255,255,255,.6)';
        const x = rnd() * w,
          y = rnd() * h,
          q = 0.8 + rnd() ** 4 * 6;
        g.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = k * 1.05,
            t = q * (0.4 + rnd());
          g.lineTo(x + Math.cos(a) * t * 1.7, y + Math.sin(a) * t);
        }
        g.fill();
      }
    },
    1024,
    1024
  );
  let EK = 1;
  /* 材質は「種類と色」だけ持たせ、あとで1つにまとめる */
  const M = (c, r = 0.5, m = 0.25, p = true) => ({ k: p ? 'paint' : 'mech', c }),
    lit = c => ({ k: 'lit', c }),
    dk = M('#2a2d35', 0, 0, false),
    st = M('#8b9099', 0, 0, false),
    ch = M('#d5d9df', 0, 0, false),
    rb = M('#17181c', 0, 0, false),
    gl = { k: 'glass', c: '#1d3440' };
  const add = (p, g, m, pos = [0, 0, 0], rot = [0, 0, 0]) => {
    const o = new T.Mesh(g, m);
    o.position.set(...pos);
    o.rotation.set(...rot);
    o.castShadow = o.receiveShadow = true;
    p.add(o);
    return o;
  };
  /* 角の丸い塊(超楕円体)。e=角ばり(1で球、小さいほど箱) top/bot=上下のすぼみ sh=上を前後にずらす belly=腹のふくらみ */
  function tri(rows, cap = true) {
    const P = [],
      q = (a, b, c) => P.push(...a, ...b, ...c),
      n = rows[0].length;
    for (let r = 0; r < rows.length - 1; r++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n,
          a = rows[r][i],
          b = rows[r][k],
          c = rows[r + 1][k],
          d = rows[r + 1][i];
        q(a, d, c);
        q(a, c, b);
      }
    if (cap)
      for (const [w, f] of [
        [rows[0], 1],
        [rows[rows.length - 1], 0]
      ])
        for (let i = 1; i < n - 1; i++) f ? q(w[0], w[i], w[i + 1]) : q(w[0], w[i + 1], w[i]);
    const o = [0, 0, 0];
    rows.flat().forEach((q, _, A) => q.forEach((v, k) => (o[k] += v / A.length)));
    for (let i = 0; i < P.length; i += 9) {
      const A = V(...P.slice(i, i + 3)),
        B = V(...P.slice(i + 3, i + 6)),
        C = V(...P.slice(i + 6, i + 9)),
        n = B.clone().sub(A).cross(C.clone().sub(A));
      if (
        n.dot(
          A.clone()
            .add(B)
            .add(C)
            .divideScalar(3)
            .sub(V(...o))
        ) < 0
      )
        P.splice(i + 3, 6, C.x, C.y, C.z, B.x, B.y, B.z);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    return skinG(g);
  }
  function skinG(g) {
    if (g.index) g = g.toNonIndexed();
    g.computeVertexNormals();
    const p = g.attributes.position,
      n = g.attributes.normal,
      U = [],
      C = [];
    const ou = rnd(),
      ov = rnd();
    for (let i = 0; i < p.count; i += 3) {
      const X = Math.abs(n.getX(i)),
        Y = Math.abs(n.getY(i)),
        Z = Math.abs(n.getZ(i)),
        j = 0.93 + rnd() * 0.1;
      for (let k = 0; k < 3; k++) {
        const a = p.getX(i + k),
          b = p.getY(i + k),
          c = p.getZ(i + k);
        C.push(j, j, j);
        if (Y > X && Y > Z) U.push(a / 7 + ou, c / 7 + ov);
        else if (X > Z) U.push(c / 7 + ou, b / 7 + ov);
        else U.push(a / 7 + ou, b / 7 + ov);
      }
    }
    g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    return g;
  }
  function blob(w, h, d, { e = 0.45, top = 1, bot = 1, sh = 0, tz, bz, belly = 0, b } = {}) {
    const B = b ?? Math.min(w, h, d) * Math.min(0.34, 0.1 + e * EK * 0.3),
      R = [],
      Y = belly ? [-1, -1 + (2 * B) / h, 0, 1 - (2 * B) / h, 1] : [-1, -1 + (2 * B) / h, 1 - (2 * B) / h, 1];
    Y.forEach((y, i) => {
      const t = y * 0.5 + 0.5,
        m = belly && y === 0 ? belly : 0,
        kx = bot + (top - bot) * t + m,
        kz = (bz ?? bot) + ((tz ?? top) - (bz ?? bot)) * t + m,
        edge = i === 0 || i === Y.length - 1 ? B * 0.8 : 0,
        W = (w / 2) * kx - edge,
        D = (d / 2) * kz - edge,
        z = sh * (t - 0.5),
        c = Math.min(B, W * 0.7, D * 0.7),
        yy = (y * h) / 2;
      R.push([
        [W - c, yy, D + z],
        [W, yy, D - c + z],
        [W, yy, -D + c + z],
        [W - c, yy, -D + z],
        [-W + c, yy, -D + z],
        [-W, yy, -D + c + z],
        [-W, yy, D - c + z],
        [-W + c, yy, D + z]
      ]);
    });
    return tri(R);
  }
  /* 横から見た輪郭を左右に押し出した装甲。pts=[z,y]、tp=前後端での幅の比 */
  function wedge(w, pts, c = 0.25, f = () => 1) {
    const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length,
      cy = pts.reduce((a, q) => a + q[1], 0) / pts.length,
      row = (x, k) => pts.map(([z, y]) => [x * f(z, y), cy + (y - cy) * k, cx + (z - cx) * k]);
    const L = Math.max(...pts.map(q => Math.hypot(q[0] - cx, q[1] - cy))),
      k = 1 - (c / L) * 1.2;
    let R = [row(-w / 2, k), row(-w / 2 + c, 1), row(w / 2 - c, 1), row(w / 2, k)];
    const g = tri(R),
      p = g.attributes.position;
    /* 向きを外側にそろえる */ const o = V(0, cy, cx);
    for (let i = 0; i < p.count; i += 3) {
      const a = V().fromBufferAttribute(p, i),
        b2 = V().fromBufferAttribute(p, i + 1),
        c2 = V().fromBufferAttribute(p, i + 2),
        n = b2.clone().sub(a).cross(c2.clone().sub(a));
      if (n.dot(a.clone().add(b2).add(c2).divideScalar(3).sub(o)) < 0) {
        p.setXYZ(i + 1, c2.x, c2.y, c2.z);
        p.setXYZ(i + 2, b2.x, b2.y, b2.z);
      }
    }
    return skinG(g);
  }
  const cyl = (a, b, l, ax = 'y', n = 16) => {
    const c = Math.min(0.09, l * 0.2),
      g = new T.LatheGeometry(
        [
          [0, -l / 2],
          [b - c, -l / 2],
          [b, -l / 2 + c],
          [a, l / 2 - c],
          [a - c, l / 2],
          [0, l / 2]
        ].map(q => new T.Vector2(...q)),
        n
      );
    if (ax === 'x') g.rotateZ(PI / 2);
    if (ax === 'z') g.rotateX(PI / 2);
    return skinG(g);
  };
  /* 2点を結ぶ部品。+y が p0 側、前は +z */
  function seg(p, a, b, g, m, off = [0, 0, 0]) {
    const A = V(...a),
      B = V(...b),
      o = new T.Group(),
      y = A.clone().sub(B).normalize(),
      x = V(0, 0, 1).cross(y).negate();
    x.set(1, 0, 0).addScaledVector(y, -y.x).normalize();
    const z = x.clone().cross(y);
    o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
    o.position.copy(A).add(B).multiplyScalar(0.5);
    p.add(o);
    if (g) add(o, g, m, off);
    return o;
  }
  const len = (a, b) => V(...a).distanceTo(V(...b));
  const piston = (p, a, b, r = 0.22) => {
    const o = new T.Group();
    o.userData.p = { a: V(...a), b: V(...b), r };
    p.add(o);
  };
  const hose = (p, pts, r = 0.12, m = rb) =>
    add(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => V(...q))), 28, r, 8), m);
  const label = (p, t, c, w, pos, rot = [0, 0, 0]) => {
    add(p, new T.PlaneGeometry(w, w * 0.375), { k: 'txt', t, c }, pos, rot);
  };
  const joint = (p, pos, r, w, hub = '#e0a62e') => {
    add(p, cyl(r, r, w, 'x'), st, pos);
    add(p, cyl(r * 0.72, r * 0.72, w * 1.14, 'x'), dk, pos);
    add(p, cyl(r * 0.34, r * 0.34, w * 1.24, 'x', 6), M(hub, 0.5, 0.3, false), pos);
  };
  const burn = M('#6a5148', 0.5, 0.7, false),
    blu = M('#4a5572', 0.35, 0.8, false);
  const nozzle = (p, pos, r, l, rot = [0, 0, 0], hot = '#ffb060') => {
    const g = new T.Group();
    g.position.set(...pos);
    g.rotation.set(...rot);
    g.userData.noz = { r, l };
    p.add(g);
    add(g, cyl(r * 0.95, r * 0.8, l * 0.7), dk, [0, l * 0.35, 0]);
    add(g, cyl(r * 1.12, r * 1.12, l * 0.16), st, [0, l * 0.05, 0]);
    add(g, cyl(r * 1.02, r * 1.02, l * 0.12), st, [0, l * 0.5, 0]);
    const n = r > 0.7 ? 10 : 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2,
        o = new T.Group();
      o.rotation.y = a;
      g.add(o);
      add(
        o,
        blob(r * 2 * Math.sin(PI / n) * 1.05, l * 0.95, r * 0.16, { b: 0.03, bot: 1.12 }),
        i % 3 ? burn : blu,
        [0, -l * 0.42, r * 1.02],
        [-0.16, 0, 0]
      );
      if (i % 2 === 0) add(o, cyl(r * 0.07, r * 0.07, l * 0.8, 'y', 6), ch, [0, l * 0.05, r * 1.2], [-0.1, 0, 0]);
    }
    add(g, cyl(r * 0.45, r * 0.3, l * 0.5), rb, [0, -l * 0.1, 0]);
    const o = add(g, new T.CircleGeometry(r * 0.86, 16), lit(hot), [0, -l * 0.12, 0], [PI / 2, 0, 0]);
    o.castShadow = false;
  };
  const lens = (p, pos, r, c = '#7ff5ff', rot = [0, 0, 0]) => {
    const g = new T.Group();
    g.position.set(...pos);
    g.rotation.set(...rot);
    p.add(g);
    add(g, cyl(r * 1.35, r * 1.35, r * 0.9, 'z'), dk);
    add(g, cyl(r * 1.12, r * 1.12, r * 1.1, 'z'), st);
    add(g, new T.SphereGeometry(r, 24, 14), gl, [0, 0, r * 0.12]);
    const o = add(g, new T.CircleGeometry(r * 0.42, 20), lit(c), [0, 0, r * 1.13]);
    return o;
  };
  const hand = (p, x, y, z, k = 1, m = dk) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(k);
    p.add(g);
    add(g, blob(1.25, 1.1, 1.1), m, [0, -0.2, 0]);
    for (const q of [-0.42, 0, 0.42]) {
      seg(g, [q, -0.6, 0.2], [q * 1.1, -1.35, 0.45], blob(0.34, 0.85, 0.38), m);
      seg(g, [q * 1.1, -1.3, 0.45], [q * 1.1, -1.85, 0.15], blob(0.3, 0.66, 0.34), st);
    }
    const s = x > 0 ? -1 : 1;
    seg(g, [s * 0.55, -0.3, 0.35], [s * 0.75, -1.1, 0.75], blob(0.34, 0.95, 0.36), m);
  };
  /* 握りこぶし。前腕の延長にまっすぐ付く。親指側が前(+z)、指は体の内側へ巻き込む */
  const fist = (p, s, E, W2, k = 1, m = dk, m2 = st) => {
    const A = V(...E),
      B = V(...W2),
      d = B.clone().sub(A).normalize(),
      q = B.clone().addScaledVector(d, 1.5 * k),
      g = seg(p, W2, [q.x, q.y, q.z]);
    g.scale.setScalar(k);
    g.userData.hand = { m, m2, s };
    add(g, cyl(0.5, 0.44, 0.4, 'y', 12), m2, [0, 0.72, 0]);
    add(g, blob(0.62, 1.15, 1.3, { b: 0.16, top: 0.86 }), m, [s * 0.2, 0.05, 0]);
    add(g, blob(0.55, 0.95, 1.15, { b: 0.14 }), m, [-s * 0.12, 0.08, -0.02]);
    for (let i = 0; i < 4; i++) {
      const z = 0.47 - i * 0.315,
        l = i === 3 ? 0.88 : 1;
      add(g, blob(0.86, 0.42 * l, 0.28, { b: 0.09 }), m2, [-s * 0.02, -0.62 * l, z]);
      add(g, blob(0.3, 0.62 * l, 0.27, { b: 0.08 }), m, [-s * 0.47, -0.4, z]);
      add(g, blob(0.34, 0.26, 0.26, { b: 0.07 }), m2, [-s * 0.4, -0.02, z]);
    }
    add(g, blob(0.34, 0.62, 0.34, { b: 0.1 }), m, [s * 0.02, 0.12, 0.72], [0.2, 0, 0]);
    add(g, blob(0.5, 0.32, 0.3, { b: 0.09 }), m2, [-s * 0.22, -0.3, 0.72], [0, 0, s * 0.35]);
    add(g, blob(0.12, 0.7, 0.9, { b: 0.04 }), m2, [s * 0.53, 0.05, 0]);
  };
  let EYEO,
    TG = [];
  const tag = n => TG.push([CUR.children.length, n]),
    tagAll = r =>
      r.children.forEach((o, i) => {
        for (const [a, n] of TG) if (i >= a) o.userData.tag = n;
      });
  let CUR;
  /* 背中の部品のしるし。間に足した物は胴と別の組(rig.bk)になり、カスタムで付け替えられる */
  const bkIn = p => (p.userData.b0 = p.children.length),
    bkOut = (r, p) => {
      const l = p.children.slice(p.userData.b0);
      if (p === r) {
        for (const o of l) o.userData.bk = 1;
        return;
      }
      const g = new T.Group();
      g.position.copy(p.position);
      g.rotation.copy(p.rotation);
      g.scale.copy(p.scale);
      for (const o of l) g.add(o);
      g.userData.bk = 1;
      r.add(g);
    };
  const B = {};
  /* ===== 標準 ===== */
  B.fast = P => {
    EK = 0.6;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      O = M(P[2], 0, 0, false);
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.75, 9.6, -0.9],
        N = [s * 2.35, 7.7, 1.9],
        C = [s * 2.65, 3.5, -2.1],
        F = [s * 2.7, 0.95, 0.2];
      add(r, cyl(1.15, 1.15, 1.6, 'x'), dk, H);
      let o = seg(r, H, N, blob(1.6, 3.8, 1.7), dk);
      add(o, blob(2.5, 4.6, 3.3, { e: 0.7, e2: 0.6, top: 1.0, bot: 0.72 }), W, [s * 0.3, 0.25, 0.1]);
      add(o, blob(0.5, 2.6, 1.9, { e: 0.6 }), K, [s * 1.5, 0.3, 0]);
      label(o, '13', '#e9eef4', 1.6, [s * 1.78, 0.4, 0], [0, (s * PI) / 2, 0]);
      joint(r, N, 0.85, 1.9, '#e4642c');
      add(
        r,
        wedge(
          1.35,
          [
            [0.7, -1.0],
            [1.15, -0.2],
            [1.0, 0.9],
            [0.4, 1.2],
            [0.2, -0.6]
          ],
          0.14
        ),
        W,
        [N[0], N[1], N[2] + 0.25]
      );
      o = seg(r, N, C, blob(1.25, 5.6, 1.4), dk);
      add(o, blob(2.0, 5.2, 2.3, { e: 0.7, e2: 0.6, top: 1.05, bot: 0.6 }), W, [0, 0.15, 0.25]);
      add(o, blob(1.2, 3.3, 0.6, { e: 0.6, bot: 0.6 }), K, [0, 0.5, 1.25]);
      nozzle(r, [s * 2.6, 5.5, -1.95], 0.66, 1.4, [0.85, 0, 0]);
      nozzle(r, [s * 3.35, 9.3, -1.9], 0.5, 1.2, [0.9, 0, s * 0.25]);
      piston(r, [s * 2.2, 7.2, -0.6], [s * 2.55, 4.0, -2.6], 0.2);
      joint(r, C, 0.72, 1.6, '#e4642c');
      o = seg(r, C, F, blob(1.15, 3.4, 1.25), dk);
      add(o, blob(1.6, 2.7, 1.5, { top: 1.0, bot: 0.8 }), W, [0, 0.1, -0.3]);
      piston(r, [s * 2.7, 3.3, -1.1], [s * 2.7, 1.4, 0.7], 0.17);
      nozzle(r, [s * 2.65, 3.2, -3.15], 0.46, 1.0, [1.1, 0, 0]);
      add(r, cyl(0.62, 0.62, 1.6, 'x'), st, F);
      for (const q of [-1, 0, 1])
        add(
          r,
          blob(0.85, 0.75, 2.7, { top: 0.6, sh: -0.3 }),
          q ? W : K,
          [F[0] + q * 0.72, 0.42, 1.75 - Math.abs(q) * 0.25],
          [0, q * 0.26, 0]
        );
      for (const q of [-1, 0, 1]) add(r, blob(0.55, 0.42, 0.6), rb, [F[0] + q * 1.02, 0.24, 3.0 - Math.abs(q) * 0.3]);
      add(r, blob(0.95, 0.75, 1.9, { top: 0.7 }), K, [F[0], 0.42, -0.95]);
    }
    tag('hips');
    add(r, blob(3.0, 1.9, 2.6), dk, [0, 9.7, -0.8]);
    add(r, blob(1.5, 2.0, 1.0, { bot: 0.6 }), K, [0, 9.3, 0.5], [0.2, 0, 0]);
    tag('torso');
    add(r, cyl(1.15, 1.25, 1.5), rb, [0, 11.0, -0.5], [0.15, 0, 0]);
    const t = new T.Group();
    t.position.set(0, 13.1, 0.1);
    t.rotation.x = 0.13;
    r.add(t);
    tag('arm');
    add(t, blob(3.9, 3.7, 8.0, { e: 0.55, e2: 0.5, top: 0.9, bot: 0.78 }), W);
    add(t, blob(4.05, 1.2, 5.2, { e: 0.6 }), K, [0, -0.7, -0.6]);
    add(t, blob(3.0, 2.5, 0.7, { e: 0.6, e2: 0.6 }), rb, [0, 0.15, 3.85]);
    add(t, blob(2.4, 1.0, 0.4, { e: 0.7, e2: 0.7 }), gl, [0, 0.35, 4.2]);
    const v = (EYEO = add(t, blob(2.0, 0.2, 0.12), lit('#8ff6ff'), [0, 0.35, 4.41]));
    v.castShadow = false;
    lens(t, [0.75, -0.6, 4.15], 0.27, '#ff9a4a');
    label(t, '13', '#eef2f7', 1.9, [1.99, 0.45, 1.0], [0, PI / 2, 0]);
    label(t, '13', '#eef2f7', 1.9, [-1.99, 0.45, 1.0], [0, -PI / 2, 0]);
    for (const s of S2) {
      const f = new T.Group();
      f.position.set(s * 1.0, 1.7, -1.5);
      f.rotation.set(-0.32, 0, s * -0.1);
      t.add(f);
      add(
        f,
        wedge(
          0.5,
          [
            [0.6, 0],
            [0.42, 3.3],
            [0.05, 3.9],
            [-0.5, 3.6],
            [-0.75, 0]
          ],
          0.12
        ),
        W
      );
      add(
        f,
        wedge(
          0.56,
          [
            [0.45, 2.3],
            [0.38, 3.0],
            [-0.52, 3.0],
            [-0.6, 2.3]
          ],
          0.05
        ),
        O
      );
      add(f, cyl(0.17, 0.17, 0.6, 'x', 10), dk, [0, 3.35, -0.05]);
      add(f, blob(0.85, 0.5, 1.5), dk, [0, 0.05, 0]);
    }
    for (const s of S2) {
      nozzle(t, [s * 1.15, 0.35, -4.9], 1.12, 2.3, [PI / 2 + 0.1, 0, s * -0.05]);
      nozzle(t, [s * 2.25, -1.0, -3.0], 0.62, 1.6, [PI / 2, 0, s * 0.22]);
      nozzle(t, [s * 0.55, -1.35, -4.0], 0.48, 1.3, [PI / 2 - 0.15, 0, 0]);
      hose(
        t,
        [
          [s * 1.9, 1.6, 0.6],
          [s * 2.35, 1.8, -1.4],
          [s * 1.7, 1.3, -3.6]
        ],
        0.17,
        burn
      );
      hose(
        t,
        [
          [s * 1.6, 1.8, 0.2],
          [s * 1.9, 2.2, -1.6],
          [s * 1.1, 1.5, -3.8]
        ],
        0.13,
        st
      );
      for (let i = 0; i < 3; i++)
        add(
          t,
          cyl(0.24, 0.2, 1.1, 'y', 8),
          i % 2 ? burn : dk,
          [s * (1.35 - i * 0.02), 2.1, -0.4 - i * 0.75],
          [-0.75, 0, s * -0.25]
        );
      add(t, blob(0.7, 1.3, 2.4), dk, [s * 2.0, 0.5, -1.9]);
      const Sh = [s * 2.55, 13.3, 0.9],
        E = [s * 3.35, 10.4, 0.1],
        W2 = [s * 3.3, 7.9, 1.9];
      add(r, cyl(0.8, 0.8, 1.5, 'x'), dk, [s * 2.2, 13.3, 0.9]);
      add(
        r,
        wedge(
          1.7,
          [
            [1.0, -1.9],
            [1.7, -1.2],
            [1.5, 0.6],
            [0.6, 1.7],
            [-1.0, 1.8],
            [-1.5, 0.9],
            [-1.3, -1.0]
          ],
          0.24
        ),
        W,
        [s * 3.0, 13.6, 0.8],
        [0, 0, s * -0.08]
      );
      add(r, blob(1.15, 0.36, 0.3, { b: 0.07 }), rb, [s * 3.0, 12.95, 2.42]);
      for (const q of S2) add(r, new T.CircleGeometry(0.13, 10), lit('#ffb46a'), [s * 3.0 + q * 0.34, 12.95, 2.59]);
      add(r, blob(1.1, 0.1, 1.5, { b: 0.03 }), O, [s * 2.95, 15.36, 0.6], [0, 0, s * -0.08]);
      nozzle(r, [s * 3.2, 13.75, -1.05], 0.6, 1.2, [PI / 2 - 0.1, 0, 0]);
      nozzle(r, [s * 3.55, 12.75, -0.9], 0.34, 0.9, [PI / 2 - 0.35, 0, 0]);
      let o = seg(r, Sh, E, blob(0.95, 3.2, 1.05), dk);
      add(o, blob(1.2, 1.7, 1.4, { e: 0.6 }), W, [s * 0.1, -0.5, 0]);
      joint(r, E, 0.6, 1.3, '#e4642c');
      o = seg(r, E, W2, blob(1.0, 3.2, 1.1), dk);
      add(o, blob(1.55, 3.0, 1.8, { e: 0.65, top: 1.05, bot: 0.75 }), W, [0, 0, 0]);
      fist(r, s, E, W2, 0.85);
    }
    tagAll(r);
    return {
      r,
      H: [1.75, 9.6, -0.9],
      N: [2.35, 7.7, 1.9],
      C: [2.65, 3.5, -2.1],
      A: [2.7, 0.95, 0.2],
      W: 10.5,
      K: 15,
      Sh: [2.55, 13.3, 0.9],
      E: [3.35, 10.4, 0.1],
      w: [3.3, 7.9, 1.9]
    };
  };
  /* ===== 重装 ===== */
  /* ===== 重装 改: 細い腰に、前へせり出した大きな胴。縦長の肩と長い腕、板状の脚 ===== */
  B.heavy = P => {
    EK = 0.3;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      Ti = M('#c9c4b4'),
      Y = M('#e0a62e', 0, 0, false),
      slot = (p, x, y, z, n, w = 0.9, rx = 0, ry = 0) => {
        for (let i = 0; i < n; i++) add(p, blob(w, 0.13, 0.12, { b: 0.03 }), rb, [x, y - i * 0.3, z], [rx, ry, 0]);
      },
      bolt = (p, x, y, z, ax = 'z', q = 0.13) => add(p, cyl(q, q, 0.14, ax, 8), st, [x, y, z]);
    tag('leg');
    for (const s of S2) {
      const H = [s * 2.6, 8.5, -0.1],
        N = [s * 3.45, 5.1, 1.2],
        A = [s * 3.95, 1.85, -0.6];
      add(r, cyl(1.5, 1.5, 2.4, 'x', 18), dk, [s * 2.4, 8.5, -0.1]);
      let o = seg(r, H, N, blob(2.1, 3.4, 2.3), dk);
      add(
        o,
        wedge(
          2.9,
          [
            [2.0, 1.9],
            [2.45, 1.1],
            [2.3, -1.2],
            [1.4, -1.8],
            [-1.3, -1.5],
            [-1.9, -0.3],
            [-1.75, 1.6],
            [-0.6, 2.2]
          ],
          0.3
        ),
        W,
        [s * 0.5, 0.1, 0.1]
      );
      add(
        o,
        wedge(
          0.35,
          [
            [1.6, 1.1],
            [1.75, -0.7],
            [0.8, -1.2],
            [-1.0, -0.9],
            [-1.3, 0.9],
            [0, 1.5]
          ],
          0.12
        ),
        K,
        [s * 2.05, 0.1, 0.15]
      );
      add(o, cyl(0.8, 0.8, 0.6, 'x', 14), dk, [s * 2.15, -0.8, -0.4]);
      add(o, cyl(0.46, 0.46, 0.74, 'x', 6), Y, [s * 2.2, -0.8, -0.4]);
      slot(o, s * 0.5, 1.15, 2.52, 3, 1.4, -0.05);
      bolt(o, s * 1.5, -0.75, 2.45, 'z', 0.17);
      bolt(o, -s * 0.45, -0.75, 2.45, 'z', 0.17);
      piston(r, [s * 1.8, 7.9, 1.7], [s * 2.6, 5.4, 2.4], 0.3);
      piston(r, [s * 2.7, 7.6, -1.8], [s * 3.5, 4.2, -1.2], 0.36);
      joint(r, N, 1.25, 3.2);
      add(
        r,
        wedge(
          2.5,
          [
            [0.9, -1.0],
            [1.65, -0.3],
            [1.6, 0.9],
            [0.8, 1.4],
            [0.2, 0.9],
            [0.2, -0.8]
          ],
          0.2
        ),
        K,
        [N[0], N[1] + 0.1, N[2] + 0.45]
      );
      /* すね: 下へ行くほど広がる、重りのような形 */
      o = seg(r, N, A, blob(1.9, 3.2, 2.0), dk);
      add(
        o,
        wedge(
          3.7,
          [
            [1.6, 1.35],
            [2.0, 0.2],
            [2.5, -1.5],
            [2.2, -2.1],
            [-1.9, -2.1],
            [-2.3, -1.4],
            [-1.9, 0.4],
            [-1.5, 1.3]
          ],
          0.34,
          (z, y) => (y > 0.8 ? 0.72 : y > -0.5 ? 0.86 : 1)
        ),
        W,
        [0, 0, 0.1]
      );
      add(o, blob(0.3, 2.0, 2.2, { top: 0.7 }), K, [s * 1.75, -0.55, 0.1]);
      label(o, '22', '#2b2a26', 1.9, [s * 1.93, -0.35, 0.1], [0, (s * PI) / 2, 0]);
      slot(o, 0, 0.45, 2.05, 4, 1.7, 0.2);
      for (const q of S2) add(o, cyl(0.36, 0.36, 2.2), st, [q * 0.85, -0.1, -2.1], [-0.12, 0, 0]);
      add(o, blob(3.1, 0.4, 0.3), K, [0, -1.55, 2.58]);
      /* 足: 幅広の2本爪とかかと */
      add(r, cyl(1.0, 1.0, 2.6, 'x'), st, A);
      add(r, blob(2.8, 1.3, 2.8, { top: 0.75 }), dk, [A[0], 1.0, 0.1]);
      for (const q of S2) {
        add(
          r,
          wedge(
            1.8,
            [
              [-0.4, 0.05],
              [-0.4, 1.6],
              [1.0, 1.65],
              [3.0, 0.75],
              [3.3, 0.05]
            ],
            0.2
          ),
          W,
          [A[0] + q * 1.08, 0.03, 0.7],
          [0, q * 0.1, 0]
        );
        add(r, blob(1.35, 0.45, 0.9, { b: 0.08 }), rb, [A[0] + q * 1.38, 0.25, 3.75], [0, q * 0.1, 0]);
        add(r, blob(1.2, 0.12, 0.9, { b: 0.03 }), K, [A[0] + q * 1.15, 1.55, 1.7], [0.35, q * 0.1, 0]);
      }
      add(
        r,
        wedge(
          2.4,
          [
            [0.2, 0.05],
            [0.2, 1.5],
            [-1.0, 1.35],
            [-2.2, 0.6],
            [-2.4, 0.05]
          ],
          0.2
        ),
        K,
        [A[0], 0.03, -0.8]
      );
      piston(r, [A[0], 3.7, -2.1], [A[0], 1.2, -2.2], 0.24);
    }
    /* 腰: 細くまとめて、前に垂れ板 */
    tag('hips');
    add(r, blob(4.0, 1.9, 2.9, { bot: 0.8 }), dk, [0, 8.6, -0.1]);
    add(
      r,
      wedge(
        2.5,
        [
          [1.4, 1.1],
          [1.95, 0.4],
          [1.4, -2.0],
          [0.8, -2.2],
          [0.6, 1.0]
        ],
        0.22,
        (z, y) => (y < -1 ? 0.66 : 1)
      ),
      W,
      [0, 8.7, 0.05]
    );
    add(r, blob(1.0, 0.8, 0.24), K, [0, 8.5, 1.98], [-0.2, 0, 0]);
    add(
      r,
      wedge(
        2.3,
        [
          [-1.2, 1.0],
          [-1.9, 0.3],
          [-1.5, -1.5],
          [-0.9, -1.5]
        ],
        0.18
      ),
      K,
      [0, 8.7, -0.1]
    );
    for (const s of S2)
      add(
        r,
        wedge(
          1.3,
          [
            [1.4, 0.9],
            [1.7, 0.1],
            [1.2, -0.9],
            [-1.2, -0.9],
            [-1.6, 0.1],
            [-1.2, 0.9]
          ],
          0.18
        ),
        K,
        [s * 2.0, 9.6, 0],
        [0, 0, s * -0.3]
      );
    add(r, cyl(2.1, 2.3, 0.5, 'y', 18), st, [0, 9.75, 0]);
    tag('torso');
    for (let i = 0; i < 3; i++) add(r, cyl(1.75, 1.75, 0.32, 'y', 16), i % 2 ? st : rb, [0, 10.15 + i * 0.34, 0]);
    for (const s of S2)
      hose(
        r,
        [
          [s * 1.6, 9.9, -1.1],
          [s * 2.2, 10.6, -1.4],
          [s * 1.7, 11.6, -1.4]
        ],
        0.2
      );
    const t = new T.Group();
    t.position.set(0, 13.0, 0.2);
    t.rotation.x = 0.06;
    t.scale.set(0.92, 0.8, 0.88);
    r.add(t);
    /* 胴: 角を落とした卵形。下へすぼむ */
    const wd = (z, y) => (y < -2.4 ? 0.78 : y < -1.2 ? 0.96 : y > 2.6 ? 0.58 : y > 1.8 ? 0.86 : 1);
    add(
      t,
      wedge(
        5.8,
        [
          [1.5, -2.9],
          [3.0, -1.6],
          [3.5, 0.3],
          [2.8, 2.2],
          [1.2, 3.3],
          [-1.2, 3.4],
          [-2.6, 2.3],
          [-2.9, -0.4],
          [-2.0, -2.3],
          [-0.6, -2.9]
        ],
        0.8,
        wd
      ),
      W
    );
    add(
      t,
      wedge(
        4.3,
        [
          [1.65, -3.05],
          [3.2, -1.75],
          [3.0, -0.75],
          [1.0, -1.6]
        ],
        0.25,
        (z, y) => (y < -2.4 ? 0.55 : 0.9)
      ),
      K
    );
    /* 正面の装甲ハッチ: 覗き穴と単眼 */
    add(
      t,
      wedge(
        3.3,
        [
          [3.35, -0.75],
          [3.85, 0.35],
          [3.15, 2.3],
          [2.0, 3.25],
          [1.7, 2.9],
          [2.6, -0.5]
        ],
        0.3,
        (z, y) => (y > 2.8 ? 0.62 : y < -0.5 ? 0.72 : 1)
      ),
      W
    );
    for (const q of S2) {
      add(
        t,
        wedge(
          0.42,
          [
            [3.2, -0.9],
            [3.75, 0.3],
            [3.0, 2.4],
            [1.6, 3.45],
            [1.3, 3.1],
            [2.5, -0.6]
          ],
          0.1
        ),
        dk,
        [q * 1.95, 0, -0.1],
        [0, 0, q * 0.05]
      );
      for (const [x, y, z] of [
        [0.45, 1.75, 3.42],
        [1.0, 1.55, 3.5]
      ])
        add(t, cyl(0.13, 0.13, 0.2, 'z', 10), rb, [q * x, y, z], [-0.35, 0, 0]);
    }
    add(t, blob(2.5, 0.62, 0.5, { b: 0.1 }), rb, [0, 0.42, 3.68], [0.05, 0, 0]);
    EYEO = lens(t, [-0.45, 0.42, 3.78], 0.34, '#7ff5ff');
    add(t, cyl(0.17, 0.17, 0.3, 'z', 10), dk, [0.5, 0.42, 3.95]);
    label(t, '22', '#2b2a26', 1.3, [0.0, 2.55, 2.98], [-0.72, 0, 0]);
    slot(t, 0, -1.15, 3.28, 3, 1.5, 0.35);
    for (const s of S2) {
      add(t, cyl(0.42, 0.42, 0.6, 'z', 14), dk, [s * 2.2, -1.0, 2.85], [0, s * 0.2, 0]);
      add(t, new T.CircleGeometry(0.31, 16), lit('#fff0c8'), [s * 2.27, -1.0, 3.18], [0, s * 0.2, 0]);
      hose(
        t,
        [
          [s * 1.2, -2.3, 2.2],
          [s * 2.4, -1.9, 2.5],
          [s * 2.9, -0.6, 1.7]
        ],
        0.13,
        st
      );
      slot(t, s * 2.95, 0.6, 0.2, 4, 1.3, 0, (s * PI) / 2);
    }
    /* 頭頂のハッチと手すり */
    add(t, cyl(1.15, 1.3, 0.45, 'y', 12), K, [0, 3.5, -0.3]);
    add(t, cyl(0.7, 0.7, 0.25, 'y', 6), st, [0, 3.8, -0.3]);
    hose(
      t,
      [
        [-0.9, 3.3, 1.0],
        [-0.9, 4.0, 0.9],
        [0.9, 4.0, 0.9],
        [0.9, 3.3, 1.0]
      ],
      0.09,
      Y
    );
    bkIn(t);
    /* 背中: 弾倉のドラムと排気 */
    add(t, blob(3.8, 4.2, 1.6), dk, [0, 0.1, -3.1]);
    add(t, cyl(1.15, 1.15, 5.0, 'x', 20), K, [0, 2.75, -3.0]);
    for (const q of [-2.2, -0.8, 0.8, 2.2]) add(t, cyl(1.25, 1.25, 0.26, 'x', 20), st, [q, 2.75, -3.0]);
    for (const s of S2) {
      add(t, cyl(0.72, 0.72, 0.35, 'x', 6), Y, [s * 2.55, 2.75, -3.0]);
      nozzle(t, [s * 1.1, -1.9, -3.5], 0.85, 1.5, [0.45, 0, 0]);
      nozzle(t, [s * 1.25, 0.6, -3.9], 0.55, 1.1, [1.0, 0, 0]);
    }
    bkOut(r, t);
    for (const s of S2) {
      const tl = [0, 0, s * 0.07];
      /* 縦長の六角の肩。上に背の高い排気板 */
      const h = new T.Group();
      h.position.set(s * 4.6, 13.6, 0);
      h.rotation.set(...tl);
      h.scale.set(0.86, 0.72, 0.86);
      r.add(h);
      add(
        h,
        wedge(
          2.5,
          [
            [1.5, -2.3],
            [2.0, -1.2],
            [1.9, 1.3],
            [1.0, 2.3],
            [-1.2, 2.3],
            [-1.9, 1.2],
            [-1.8, -1.4],
            [-1.0, -2.3]
          ],
          0.3
        ),
        W
      );
      add(
        h,
        wedge(
          0.32,
          [
            [1.1, -1.5],
            [1.35, 0.8],
            [0.6, 1.6],
            [-1.0, 1.5],
            [-1.25, -0.9],
            [-0.5, -1.6]
          ],
          0.1
        ),
        K,
        [s * 1.33, 0, 0]
      );
      label(h, '重装', '#e9dfc4', 1.7, [s * 1.52, 0.1, 0], [0, (s * PI) / 2, 0]);
      add(h, blob(1.5, 0.42, 0.3, { b: 0.08 }), rb, [0, -0.5, 2.0]);
      for (const q of S2) add(h, new T.CircleGeometry(0.14, 12), lit('#ffcf7a'), [q * 0.45, -0.5, 2.17]);
      slot(h, 0, 0.9, 1.98, 3, 1.3, -0.05);
      add(h, blob(2.0, 0.3, 2.6), K, [0, -2.42, 0]);
      add(
        h,
        wedge(
          0.8,
          [
            [0.55, 1.9],
            [0.4, 3.5],
            [-0.25, 4.0],
            [-0.75, 3.7],
            [-0.95, 1.9]
          ],
          0.14
        ),
        W,
        [-s * 0.25, 0, -0.5]
      );
      add(
        h,
        wedge(
          0.86,
          [
            [0.15, 2.5],
            [0.08, 3.2],
            [-0.3, 3.5],
            [-0.4, 2.5]
          ],
          0.08
        ),
        rb,
        [-s * 0.25, 0, -0.55]
      );
      add(h, blob(1.2, 0.5, 1.9), dk, [-s * 0.25, 2.4, -0.55]);
    }
    /* 肩と腕 */
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 3.8, 13.5, 0],
        E = [s * 5.0, 9.9, -0.35],
        W2 = [s * 5.2, 6.4, 1.35];
      add(r, cyl(1.05, 1.05, 2.0, 'x'), dk, [s * 3.2, 13.5, 0]);
      let o = seg(r, Sh, E, blob(1.25, 4.2, 1.4), dk);
      add(
        o,
        wedge(
          1.7,
          [
            [0.95, -1.7],
            [1.05, 0.2],
            [-0.9, 0.4],
            [-1.0, -1.5]
          ],
          0.2
        ),
        W,
        [s * 0.1, 0, 0]
      );
      piston(r, [s * 4.3, 12.0, -1.1], [s * 5.05, 8.9, -1.35], 0.2);
      joint(r, E, 0.85, 2.1);
      /* 前腕: 先へ太くなる重い籠手 */
      o = seg(r, E, W2, blob(1.35, 3.6, 1.5), dk);
      add(
        o,
        wedge(
          2.4,
          [
            [1.2, 1.3],
            [1.75, -0.4],
            [1.6, -1.9],
            [-1.3, -1.9],
            [-1.55, -0.6],
            [-0.9, 1.4]
          ],
          0.26,
          (z, y) => (y > 1 ? 0.8 : 1)
        ),
        W
      );
      add(
        o,
        wedge(
          0.35,
          [
            [0.9, 0.7],
            [1.2, -1.4],
            [-0.9, -1.4],
            [-1.0, 0.3]
          ],
          0.1
        ),
        K,
        [s * 1.27, -0.1, 0]
      );
      for (const q of S2) add(o, cyl(0.2, 0.2, 1.8), st, [q * 0.6, -0.6, -1.65]);
      slot(o, 0, 0.3, 1.7, 4, 1.1, 0.12);
      add(o, cyl(1.0, 1.0, 0.4, 'y', 14), st, [0, -2.0, 0]);
      fist(r, s, E, W2, 1.35);
    }
    tagAll(r);
    return {
      r,
      H: [2.6, 8.5, -0.1],
      N: [3.45, 5.1, 1.2],
      A: [3.95, 1.85, -0.6],
      W: 10.0,
      K: 15.6,
      Sh: [3.8, 13.5, 0],
      E: [5.0, 9.9, -0.35],
      w: [5.2, 6.4, 1.35]
    };
  };
  /* ===== 女性型: 白磁の外装。細い胴を、すそ広がりの大きな脚で支える ===== */
  B.lady = P => {
    EK = 0.75;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M('#23262e', 0, 0, false),
      R = M(P[1], 0, 0, false),
      ic = '#6ff0ff';
    /* 脚: 太ももから大きく張り出し、足先へ細く絞る */
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.25, 10.6, 0],
        N = [s * 2.05, 6.6, 0.7],
        A = [s * 2.6, 1.7, -0.25];
      add(r, skinG(new T.IcosahedronGeometry(0.85, 1)), K, H);
      let o = seg(r, H, N, blob(0.95, 4.2, 1), K);
      add(o, blob(2.3, 4.1, 2.7, { top: 0.8, bot: 0.8, belly: 0.2, sh: 0.1 }), W, [s * 0.25, 0.1, 0.05]);
      add(o, blob(0.25, 1.5, 1.3, { top: 0.8 }), K, [s * 1.5, 0.5, 0]);
      add(r, cyl(0.62, 0.62, 1.35, 'x', 14), st, N);
      add(r, blob(1.15, 1.2, 0.5, { top: 0.75 }), W, [N[0], N[1] + 0.1, N[2] + 0.75], [-0.1, 0, 0]);
      o = seg(r, N, A, blob(0.85, 5, 0.9), K);
      add(o, blob(2.0, 4.7, 2.35, { top: 0.86, bot: 0.5, bz: 0.55, belly: 0.18 }), W, [0, 0, -0.05]);
      add(o, blob(0.9, 1.9, 0.5, { top: 0.9, bot: 0.6 }), K, [0, 0.3, -1.4]);
      nozzle(o, [0, -0.75, -1.5], 0.36, 0.8, [0.25, 0, 0]);
      label(o, '31', '#c22f3c', 1.0, [s * 1.13, 0.4, 0], [0, (s * PI) / 2, 0]);
      add(r, cyl(0.42, 0.42, 0.9, 'x', 12), st, A);
      add(r, blob(1.05, 1.5, 1.3, { top: 0.8, sh: -0.5 }), W, [A[0], 1.05, 0.25], [-0.2, 0, 0]);
      add(r, blob(1.0, 0.55, 1.9, { top: 0.6, sh: -0.5 }), W, [A[0], 0.4, 1.35]);
      add(r, blob(0.9, 0.25, 0.5), K, [A[0], 0.2, 2.2]);
      add(r, blob(0.3, 1.3, 0.5, { bot: 0.6 }), K, [A[0], 0.7, -0.85], [0.15, 0, 0]);
      add(r, cyl(0.42, 0.42, 0.35, 'x', 12), rb, [A[0], 0.42, -1.0]);
    }
    tag('hips');
    add(r, blob(2.9, 1.7, 2.3, { top: 0.7, bot: 0.75, belly: 0.12 }), W, [0, 10.9, 0]);
    add(r, blob(1.1, 1.4, 0.35, { bot: 0.5 }), K, [0, 10.6, 1.2]);
    tag('torso');
    for (let i = 0; i < 4; i++) add(r, cyl(0.62, 0.62, 0.28, 'y', 12), i % 2 ? st : rb, [0, 11.8 + i * 0.31, 0]);
    for (const s of S2)
      hose(
        r,
        [
          [s * 0.75, 11.5, -0.35],
          [s * 0.9, 12.3, -0.45],
          [s * 0.7, 13.1, -0.3]
        ],
        0.09
      );
    tag('hips');
    const c = add(r, cyl(0.26, 0.26, 0.3, 'z', 10), lit(ic), [0, 11.35, 1.15]);
    tag('torso');
    c.castShadow = false;
    add(r, blob(2.5, 2.0, 1.9, { top: 1.0, bot: 0.58 }), W, [0, 13.9, 0]);
    add(r, blob(1.1, 1.2, 0.35, { bot: 0.5 }), K, [0, 13.75, 0.88], [-0.06, 0, 0]);
    for (const s of S2) add(r, blob(1.0, 0.95, 0.5, { bot: 0.7 }), W, [s * 0.65, 14.2, 0.85], [-0.1, s * 0.25, 0]);
    add(r, blob(1.5, 1.7, 0.9), K, [0, 13.9, -1.1]);
    bkIn(r);
    /* 背中: 折りたたんだ主翼スラスター */
    for (const s of S2) {
      add(r, blob(0.5, 4.4, 1.5, { top: 1, bot: 0.45, sh: 0.4 }), W, [s * 1.35, 13.0, -2.0], [0.35, 0, s * 0.34]);
      add(r, blob(0.54, 1.0, 1.3), R, [s * 1.95, 11.3, -2.65], [0.35, 0, s * 0.34]);
      nozzle(r, [s * 0.55, 12.9, -1.75], 0.38, 0.8, [0.45, 0, 0]);
    }
    bkOut(r, r);
    tag('head'); /* 頭: 兜型。面は黒いガラスで、目は光の線 */
    add(r, cyl(0.28, 0.34, 0.8, 'y', 10), rb, [0, 15.2, 0]);
    add(r, blob(2.0, 1.9, 2.2, { top: 0.78, bot: 0.62, belly: 0.1 }), W, [0, 16.4, -0.05]);
    add(r, blob(1.55, 0.95, 0.7, { bot: 0.7 }), gl, [0, 16.15, 0.92], [0.08, 0, 0]);
    for (const s of S2) {
      add(r, cyl(0.46, 0.46, 0.35, 'x', 10), K, [s * 1.05, 16.3, -0.1]);
      add(r, blob(0.28, 1.9, 0.8, { top: 1, bot: 0.4, sh: 0.3 }), W, [s * 1.2, 15.85, -0.55], [0.35, 0, s * 0.18]);
    }
    EYEO = lens(r, [0, 16.2, 1.12], 0.36, ic, [0.06, 0, 0]);
    add(r, blob(1.2, 0.35, 2.4, { top: 0.7 }), W, [0, 17.35, -0.35], [0.12, 0, 0]);
    add(r, blob(0.4, 0.2, 1.4, { b: 0.05 }), R, [0, 17.55, -0.1], [0.12, 0, 0]);
    tag('arm'); /* 腕: 細い上腕と少し太い前腕、手首で反る */
    for (const s of S2) {
      const Sh = [s * 1.65, 14.5, 0],
        E = [s * 2.1, 11.95, -0.2],
        W2 = [s * 2.2, 9.45, 0.25];
      add(r, skinG(new T.IcosahedronGeometry(0.5, 1)), K, Sh);
      add(r, blob(1.15, 1.15, 1.35, { top: 0.75 }), W, [s * 1.9, 14.65, 0], [0, 0, s * -0.35]);
      let o = seg(r, Sh, E, blob(0.5, 2.3, 0.55), K);
      add(o, blob(0.72, 1.3, 0.8), W, [0, -0.25, 0]);
      add(r, skinG(new T.IcosahedronGeometry(0.4, 1)), st, E);
      o = seg(r, E, W2, blob(0.5, 2.3, 0.55), K);
      add(o, blob(0.95, 2.0, 1.1, { top: 0.7, bot: 0.95, belly: 0.12 }), W);
      add(o, blob(0.2, 1.2, 0.7), R, [s * 0.5, 0, 0]);
      fist(r, s, E, W2, 0.56, K);
    }
    tagAll(r);
    return {
      r,
      H: [1.25, 10.6, 0],
      N: [2.05, 6.6, 0.7],
      A: [2.6, 1.7, -0.25],
      W: 11.6,
      K: 15.1,
      Sh: [1.65, 14.5, 0],
      E: [2.1, 11.95, -0.2],
      w: [2.2, 9.45, 0.25]
    };
  };
  /* ===== 四脚: 車輪付きの4本脚に、操縦席と腕とミサイルの箱を載せた機体 ===== */
  B.quad = P => {
    EK = 0.32;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      O = M(P[2], 0, 0, false),
      Y = M('#e0a62e', 0, 0, false),
      slot = (p, x, y, z, n, w = 0.9, rx = 0, ry = 0) => {
        for (let i = 0; i < n; i++) add(p, blob(w, 0.13, 0.12, { b: 0.03 }), rb, [x, y - i * 0.3, z], [rx, ry, 0]);
      };
    for (const f of [1, -1])
      for (const s of S2) {
        const H = [s * 2.3, 6.3, f * 1.9],
          N = [s * 4.6, 8.2, f * 4.4],
          A = [s * 6.0, 1.95, f * 6.3];
        tag('leg');
        add(r, cyl(1.05, 1.05, 1.7, 'x', 16), dk, [s * 2.4, 6.3, f * 1.9]);
        add(r, cyl(0.5, 0.5, 2.0, 'x', 6), Y, [s * 2.5, 6.3, f * 1.9]);
        /* 腿: 太い箱桁 */
        let o = seg(r, H, N, blob(1.3, 3.4, 1.5), dk);
        add(o, blob(1.9, 3.3, 2.2, { top: 0.95, bot: 1.05, b: 0.3 }), W, [s * 0.1, -0.15, 0]);
        add(o, blob(0.25, 2.2, 1.2), K, [s * 1.1, -0.1, 0]);
        joint(r, N, 1.05, 2.3);
        /* すね: 外へ張った装甲板と、むき出しのシリンダー */
        o = seg(r, N, A, blob(1.2, 6.2, 1.3), dk);
        add(
          o,
          wedge(
            2.1,
            [
              [1.3, 2.6],
              [1.7, 1.2],
              [1.35, -1.2],
              [0.9, -1.7],
              [-0.8, -1.7],
              [-1.35, -1.0],
              [-1.5, 1.4],
              [-1.1, 2.5]
            ],
            0.28,
            (z, y) => (y < -1 ? 0.8 : 1)
          ),
          W,
          [s * 0.25, 0.3, 0]
        );
        add(o, blob(0.28, 2.8, 1.5, { bot: 0.7 }), K, [s * 1.32, 0.6, 0]);
        add(o, blob(1.4, 0.3, 2.2), O, [s * 0.25, -1.1, 0]);
        slot(o, s * 0.25, 2.0, f * 1.38, 4, 1.0, 0, 0);
        for (const q of S2) add(o, cyl(0.2, 0.2, 2.6), ch, [s * -0.55, -1.4, q * 0.5]);
        piston(r, [s * 3.0, 7.0, f * 3.2], [s * 5.2, 5.0, f * 5.6], 0.27);
        /* 脚の噴射口: 車輪の内側を下へ吹く */
        add(o, blob(1.3, 1.7, 0.8, { b: 0.15 }), dk, [s * 0.1, -0.3, -f * 1.5]);
        nozzle(o, [s * 0.1, -1.45, -f * 1.75], 0.66, 1.4, [f * 0.3, 0, 0]);
        /* 車輪の受け */
        add(r, cyl(0.62, 0.62, 2.6, 'x'), st, A);
        tag('wheel');
        add(r, cyl(1.95, 1.95, 1.5, 'x', 22), rb, [A[0] + s * 0.95, A[1], A[2]]);
        add(r, cyl(1.25, 1.25, 1.62, 'x', 12), st, [A[0] + s * 0.95, A[1], A[2]]);
        add(r, cyl(0.55, 0.55, 1.8, 'x', 6), O, [A[0] + s * 0.95, A[1], A[2]]);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * PI * 2;
          add(
            r,
            blob(1.56, 0.26, 0.55, { b: 0.05 }),
            dk,
            [A[0] + s * 0.95, A[1] + Math.cos(a) * 1.93, A[2] + Math.sin(a) * 1.93],
            [a, 0, 0]
          );
        }
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * PI * 2;
          add(r, cyl(0.16, 0.16, 1.74, 'x', 6), dk, [
            A[0] + s * 0.95,
            A[1] + Math.cos(a) * 0.88,
            A[2] + Math.sin(a) * 0.88
          ]);
        }
      }
    /* 車台 */
    tag('hips');
    add(
      r,
      wedge(
        4.2,
        [
          [2.6, 0.9],
          [3.3, 0.1],
          [2.6, -1.1],
          [-2.6, -1.1],
          [-3.3, 0.1],
          [-2.6, 0.9]
        ],
        0.35
      ),
      W,
      [0, 6.5, 0]
    );
    add(r, blob(3.0, 0.9, 4.4), dk, [0, 5.4, 0]);
    add(
      r,
      wedge(
        2.6,
        [
          [3.0, 0.6],
          [3.75, 0],
          [3.1, -0.9],
          [2.4, -0.9],
          [2.2, 0.5]
        ],
        0.2
      ),
      K,
      [0, 6.5, 0]
    );
    for (const q of S2) {
      add(r, new T.CircleGeometry(0.3, 14), lit('#fff0c8'), [q * 1.6, 6.65, 3.42], [-0.5, 0, 0]);
      hose(
        r,
        [
          [q * 1.5, 7.2, -1.4],
          [q * 1.9, 7.45, -2.3],
          [q * 1.5, 6.7, -3.1]
        ],
        0.15
      );
    }
    tiger(r, 3.6, [0, 5.95, 3.25], [0.35, 0, 0]);
    add(r, cyl(2.2, 2.4, 0.55, 'y', 20), st, [0, 7.65, 0]);
    add(r, cyl(1.8, 1.8, 0.5, 'y', 16), rb, [0, 8.1, 0]);
    /* 胴: 分厚い円盤。縁が張り出し、下はすぼむ */
    tag('torso');
    const t = new T.Group();
    t.position.set(0, 11.0, 0.2);
    t.rotation.x = 0.05;
    r.add(t);
    add(t, cyl(3.0, 1.9, 0.9, 'y', 20), dk, [0, -1.75, 0]);
    add(t, cyl(4.7, 3.1, 0.95, 'y', 22), W, [0, -0.95, 0]);
    add(t, cyl(4.85, 4.85, 1.15, 'y', 22), W, [0, 0.1, 0]);
    add(t, cyl(4.95, 4.95, 0.24, 'y', 22), K, [0, -0.36, 0]);
    add(t, cyl(3.5, 4.75, 0.75, 'y', 22), W, [0, 1.05, 0]);
    add(t, cyl(2.5, 2.7, 0.3, 'y', 20), K, [0, 1.55, -0.2]);
    add(t, cyl(2.0, 2.35, 0.42, 'y', 20), W, [0, 1.88, -0.2]);
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * PI * 2;
      add(t, cyl(0.12, 0.12, 0.12, 'y', 6), st, [Math.sin(a) * 4.2, 1.3, Math.cos(a) * 4.2]);
    }
    label(t, '44', P[3], 1.5, [-0.9, 1.27, 4.4], [-1.33, 0, 0]);
    add(t, blob(0.5, 0.06, 0.9, { b: 0.02 }), O, [1.5, 2.11, 0.9]);
    /* 上のハッチと回転灯、煙突のような吸気口 */
    add(t, cyl(0.85, 0.95, 0.5, 'y', 14), K, [1.5, 2.0, -1.6]);
    add(t, cyl(0.55, 0.55, 0.2, 'y', 8), st, [1.5, 2.32, -1.6]);
    add(t, cyl(0.3, 0.3, 0.5, 'y', 10), lit('#ffb347'), [-1.7, 2.1, -1.6]);
    /* 正面: 縁を切り欠いて、横長の窓と単眼と投光器 */
    add(
      t,
      wedge(
        3.9,
        [
          [3.6, -1.25],
          [4.9, -0.95],
          [5.35, 0.1],
          [5.0, 0.95],
          [3.7, 1.3]
        ],
        0.28
      ),
      K
    );
    add(t, blob(3.3, 0.75, 0.4, { b: 0.1 }), rb, [0, 0.15, 5.15], [-0.04, 0, 0]);
    add(t, blob(1.7, 0.42, 0.16, { b: 0.05 }), gl, [-0.65, 0.17, 5.36]);
    EYEO = lens(t, [1.0, 0.17, 5.32], 0.34, '#ff9a4a');
    for (const s of S2) {
      add(t, cyl(0.4, 0.4, 0.5, 'z', 14), dk, [s * 2.45, -0.05, 4.35], [0, s * 0.42, 0]);
      add(t, new T.CircleGeometry(0.3, 14), lit('#fff0c8'), [s * 2.56, -0.05, 4.6], [0, s * 0.42, 0]);
      hose(
        t,
        [
          [s * 1.5, -1.2, 4.6],
          [s * 1.9, -1.9, 4.4],
          [s * 1.3, -2.2, 2.6]
        ],
        0.12,
        st
      );
    }
    slot(t, 0, -0.75, 5.0, 2, 1.8, 0.35);
    hose(
      t,
      [
        [-1.5, -1.0, 5.0],
        [-1.5, -1.6, 5.5],
        [1.5, -1.6, 5.5],
        [1.5, -1.0, 5.0]
      ],
      0.13,
      O
    );
    for (const s of S2) {
      /* 縁の横: 点検口と排気 */ add(t, blob(0.3, 0.8, 2.0, { b: 0.08 }), K, [s * 4.78, 0.12, -0.3]);
      for (let i = 0; i < 4; i++) add(t, blob(0.14, 0.5, 0.18, { b: 0.03 }), rb, [s * 4.95, 0.12, -1.0 + i * 0.45]);
      label(t, s > 0 ? '試製四脚' : '追尾弾', P[1], 1.7, [s * 3.62, 0.2, 3.3], [0, s * 0.82, 0]);
      /* 真上を向いたミサイル箱: 4つの発射口と、外へ開いたふた */
      const g = new T.Group();
      g.position.set(s * 3.55, 2.0, -2.7);
      g.scale.y = 0.8;
      g.rotation.set(-0.08, 0, s * -0.07);
      t.add(g);
      add(
        g,
        wedge(
          2.7,
          [
            [1.45, -2.3],
            [1.6, 1.9],
            [1.35, 2.2],
            [-1.35, 2.2],
            [-1.6, 1.9],
            [-1.45, -1.6],
            [-0.6, -2.3]
          ],
          0.24
        ),
        W
      );
      add(g, blob(2.3, 0.22, 2.4, { b: 0.05 }), dk, [0, 2.24, 0]);
      for (const a of S2)
        for (const b of S2) {
          add(g, cyl(0.5, 0.5, 0.2, 'y', 14), st, [a * 0.56, 2.34, b * 0.58]);
          add(g, cyl(0.42, 0.42, 0.24, 'y', 14), rb, [a * 0.56, 2.36, b * 0.58]);
          add(g, cyl(0.06, 0.28, 0.5, 'y', 10), O, [a * 0.56, 2.62, b * 0.58]);
        }
      add(g, blob(0.18, 1.35, 2.3, { b: 0.05 }), W, [s * 1.75, 2.65, 0], [0, 0, s * -0.55]);
      add(g, blob(2.76, 0.3, 1.6, { b: 0.05 }), O, [0, 0.9, 0]);
      label(g, '誘導弾', P[1], 1.9, [s * 1.38, -0.3, 0], [0, (s * PI) / 2, 0]);
      add(g, cyl(0.2, 0.2, 1.6), st, [-s * 1.45, -1.2, 0.6]);
      if (RIGX.nobox) {
        t.remove(g);
        add(t, blob(2.6, 0.35, 2.6, { b: 0.08 }), dk, [s * 3.2, 1.25, -2.5]);
      }
      nozzle(t, [s * 1.2, -0.6, -4.9], 0.8, 1.4, [1.15, 0, 0]);
    }
    add(t, blob(3.4, 1.5, 1.2), dk, [0, 0.1, -4.5]);
    add(t, cyl(0.07, 0.07, 4, 'y', 6), st, [-0.5, 3.9, -3.2]);
    add(t, cyl(0.07, 0.07, 2.6, 'y', 6), st, [0.1, 3.2, -3.3]);
    /* 武器台座: 円盤の中央で上下に首を振る受け */
    add(t, cyl(1.25, 1.45, 0.5, 'y', 18), K, [0, 2.3, 0]);
    add(t, cyl(0.95, 0.95, 0.35, 'y', 14), st, [0, 2.7, 0]);
    for (const s of S2) {
      add(
        t,
        wedge(
          0.35,
          [
            [0.75, 2.6],
            [0.55, 3.75],
            [-0.55, 3.75],
            [-0.75, 2.6]
          ],
          0.1
        ),
        W,
        [s * 0.95, 0, 0]
      );
      add(t, cyl(0.42, 0.42, 0.3, 'x', 12), Y, [s * 1.15, 3.35, 0]);
      hose(
        t,
        [
          [s * 0.7, 2.4, -1.0],
          [s * 0.8, 3.2, -1.3],
          [s * 0.4, 3.3, -0.6]
        ],
        0.1
      );
    }
    add(t, blob(1.5, 0.4, 1.0, { b: 0.08 }), dk, [0, 3.0, 0]);
    /* 縁の両脇: 腕の代わりに装甲の張り出しと発煙弾の筒 */
    for (const s of S2) {
      add(
        t,
        wedge(
          1.0,
          [
            [2.0, -0.7],
            [2.3, 0.1],
            [1.7, 0.85],
            [-1.7, 0.85],
            [-2.2, 0.1],
            [-1.9, -0.7]
          ],
          0.2
        ),
        W,
        [s * 5.2, 0, 0.1],
        [0, 0, s * -0.08]
      );
      add(t, blob(0.2, 0.7, 2.6, { b: 0.06 }), K, [s * 5.74, 0.05, 0.1], [0, 0, s * -0.08]);
      /* 発射筒: 4本を扇形に束ねたもの。グレネードはここから撃ち出す */
      add(t, blob(1.15, 0.45, 2.7, { b: 0.1 }), dk, [s * 5.15, 1.0, 0.75], [0, 0, s * -0.08]);
      for (let i = 0; i < 4; i++) {
        const a = (i - 1.5) * 0.2,
          z = 1.75 - i * 0.62,
          e = [-0.72, s * (0.12 + i * 0.13), 0];
        add(t, cyl(0.33, 0.36, 1.7, 'z', 12), W, [s * (5.2 + i * 0.05), 1.62, z], e);
        const o = new T.Group();
        o.position.set(s * (5.2 + i * 0.05), 1.62, z);
        o.rotation.set(...e);
        t.add(o);
        add(o, cyl(0.38, 0.38, 0.2, 'z', 12), st, [0, 0, 0.8]);
        add(o, cyl(0.26, 0.26, 0.1, 'z', 12), rb, [0, 0, 0.88]);
        add(o, cyl(0.37, 0.37, 0.16, 'z', 12), i % 2 ? O : K, [0, 0, -0.35]);
      }
      /* 近距離の銃と近接武器の台 */
      add(t, cyl(0.75, 0.95, 0.9, 'y', 14), K, [s * 2.95, 1.6, 0.9]);
      add(t, cyl(0.5, 0.5, 0.5, 'y', 12), st, [s * 2.95, 2.2, 0.9]);
      for (const q of S2) add(t, blob(0.22, 0.9, 0.7, { b: 0.05 }), W, [s * 2.95 + q * 0.6, 2.45, 0.9]);
    }
    tagAll(r);
    return {
      r,
      quad: 1,
      H: [2.3, 6.3, 1.9],
      N: [4.6, 8.2, 4.4],
      A: [6.0, 1.95, 6.3],
      W: 8.2,
      K: 12.5,
      Sh: [4.9, 10.6, 1.2],
      E: [6.1, 8.2, 0.6],
      w: [6.2, 6.3, 2.9]
    };
  };
  /* ===== ドローン機: 長い脚、水平に張った広い肩、小さな頭。都市迷彩で、背中の棚に自爆ドローンを積む ===== */
  B.drone = P => {
    EK = 0.32;
    const r = (CUR = new T.Group()),
      W = ((TG = []), { k: 'camo', c: P[0] }),
      K = M(P[1]),
      O = M(P[2], 0, 0, false),
      slot = (p, x, y, z, n, w = 0.9, rx = 0, ry = 0) => {
        for (let i = 0; i < n; i++) add(p, blob(w, 0.13, 0.12, { b: 0.03 }), rb, [x, y - i * 0.3, z], [rx, ry, 0]);
      };
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.6, 10.7, 0],
        N = [s * 2.1, 6.35, 0.7],
        A = [s * 2.6, 1.5, -0.35];
      add(r, cyl(1.0, 1.0, 1.6, 'x', 16), dk, H);
      /* 腿: 長く、膝へ向かって少し太く */
      let o = seg(r, H, N, blob(1.25, 4.2, 1.35), dk);
      add(
        o,
        wedge(
          1.95,
          [
            [1.0, 1.75],
            [1.25, 0.4],
            [1.15, -1.7],
            [-0.95, -1.7],
            [-1.15, -0.2],
            [-0.85, 1.9],
            [0.1, 2.2]
          ],
          0.32,
          (z, y) => (y > 1.2 ? 0.8 : 1)
        ),
        W,
        [s * 0.12, 0, 0.05]
      );
      add(o, blob(0.2, 1.9, 1.1), K, [s * 1.06, -0.1, 0]);
      joint(r, N, 0.72, 1.75, P[2]);
      add(
        r,
        wedge(
          1.6,
          [
            [0.55, -1.3],
            [1.1, -0.7],
            [1.2, 0.8],
            [0.65, 1.6],
            [0.15, 1.2],
            [0.15, -1.0]
          ],
          0.18
        ),
        W,
        [N[0], N[1] + 0.2, N[2] + 0.25]
      );
      /* すね: 膝下は細く、足首へ向かって長く裾を広げる */
      o = seg(r, N, A, blob(1.15, 4.6, 1.25), dk);
      add(
        o,
        wedge(
          2.75,
          [
            [1.0, 1.75],
            [1.35, 0.9],
            [1.3, -0.6],
            [1.75, -2.2],
            [1.65, -2.75],
            [-1.65, -2.75],
            [-1.95, -2.0],
            [-1.75, 0.1],
            [-1.1, 1.6]
          ],
          0.32,
          (z, y) => (y > 1.2 ? 0.62 : y > 0.2 ? 0.76 : y > -1.2 ? 0.8 : 1)
        ),
        W,
        [0, 0.1, 0.05]
      );
      add(o, blob(0.2, 1.9, 1.3, { top: 0.6 }), K, [s * 1.16, -0.9, 0]);
      add(o, blob(2.0, 0.26, 0.24, { b: 0.05 }), K, [0, -2.0, 1.72], [-0.08, 0, 0]);
      nozzle(o, [0, -0.5, -1.95], 0.46, 1.0, [0.45, 0, 0]);
      label(o, '09', P[3], 1.2, [s * 1.3, -1.0, 0], [0, (s * PI) / 2, 0]);
      /* 足: 長く平たい台形 */
      add(r, cyl(0.7, 0.7, 1.6, 'x'), st, A);
      add(
        r,
        wedge(
          2.15,
          [
            [-1.7, 0.05],
            [-1.5, 0.8],
            [-0.2, 1.55],
            [1.0, 1.45],
            [2.9, 0.6],
            [3.2, 0.05]
          ],
          0.22
        ),
        W,
        [A[0], 0.05, 0.15]
      );
      add(
        r,
        wedge(
          2.45,
          [
            [-1.9, 0],
            [-1.85, 0.42],
            [3.2, 0.42],
            [3.4, 0]
          ],
          0.12
        ),
        dk,
        [A[0], 0.0, 0.15]
      );
    }
    tag('hips');
    add(r, blob(2.8, 1.5, 2.0, { bot: 0.85 }), dk, [0, 10.55, 0]);
    add(
      r,
      wedge(
        1.35,
        [
          [0.9, 0.8],
          [1.35, 0.2],
          [0.95, -2.1],
          [0.4, -2.1],
          [0.3, 0.8]
        ],
        0.16,
        (z, y) => (y < -1 ? 0.7 : 1)
      ),
      W,
      [0, 10.6, 0.05]
    );
    add(r, blob(1.0, 0.36, 0.2, { b: 0.05 }), O, [0, 10.75, 1.42], [0.05, 0, 0]);
    for (const s of S2)
      add(
        r,
        wedge(
          1.5,
          [
            [1.15, 0.55],
            [1.35, -0.1],
            [0.9, -0.75],
            [-0.9, -0.75],
            [-1.3, 0],
            [-1.0, 0.6]
          ],
          0.18
        ),
        W,
        [s * 1.35, 11.05, 0],
        [0, 0, s * 0.16]
      );
    add(r, cyl(1.2, 1.3, 0.3, 'y', 16), st, [0, 11.45, 0]);
    tag('torso');
    for (let i = 0; i < 4; i++)
      add(r, cyl(1.0 + i * 0.05, 1.0 + i * 0.05, 0.32, 'y', 14), i % 2 ? st : rb, [0, 11.75 + i * 0.33, 0]);
    for (const s of S2)
      hose(
        r,
        [
          [s * 0.9, 11.5, 0.5],
          [s * 1.4, 12.2, 0.8],
          [s * 1.2, 13.2, 1.0]
        ],
        0.11
      );
    /* 胴: 肩へ向かって大きく広がる逆三角 */
    const t = new T.Group();
    t.position.set(0, 15.1, 0);
    t.rotation.x = -0.04;
    r.add(t);
    add(
      t,
      wedge(
        5.4,
        [
          [1.0, -2.5],
          [1.75, -1.2],
          [2.2, 0.5],
          [1.7, 1.7],
          [-1.2, 1.85],
          [-1.95, 0.9],
          [-1.6, -1.2],
          [-0.9, -2.5]
        ],
        0.42,
        (z, y) => (y < -2 ? 0.36 : y < -0.9 ? 0.6 : 1)
      ),
      W
    );
    add(
      t,
      wedge(
        1.9,
        [
          [1.55, -1.9],
          [2.35, -0.3],
          [2.55, 0.9],
          [1.8, 1.75],
          [1.2, -1.8]
        ],
        0.2,
        (z, y) => (y < -1 ? 0.55 : 1)
      ),
      K
    );
    for (const s of S2) {
      add(
        t,
        wedge(
          1.95,
          [
            [1.6, -0.7],
            [2.35, 0.25],
            [2.2, 1.15],
            [1.5, 1.7],
            [1.1, -0.6]
          ],
          0.2
        ),
        W,
        [s * 1.95, 0.1, -0.02],
        [0, s * 0.16, 0]
      );
      slot(t, s * 2.05, 0.35, 2.32, 3, 1.0, 0, s * 0.16);
    }
    label(t, '偵察', P[3], 1.3, [0, 0.55, 2.66], [-0.1, 0, 0]);
    /* 襟: 首の周りを高く囲う */
    for (const s of S2)
      add(
        t,
        wedge(
          0.7,
          [
            [1.1, 1.5],
            [1.0, 2.5],
            [0.2, 2.95],
            [-1.3, 2.8],
            [-1.5, 1.5]
          ],
          0.16
        ),
        W,
        [s * 1.35, 0, 0],
        [0, 0, s * -0.14]
      );
    add(t, blob(2.6, 0.9, 1.2), dk, [0, 1.9, -0.5]);
    /* 頭: 小さく、襟に沈める。横長のカメラと短い受信板 */
    tag('head');
    const n0 = r.children.length;
    add(r, cyl(0.5, 0.6, 0.7, 'y', 12), rb, [0, 17.3, 0.1]);
    add(
      r,
      wedge(
        1.45,
        [
          [0.85, -0.6],
          [1.1, 0.1],
          [0.7, 0.75],
          [-0.6, 0.85],
          [-1.0, 0.3],
          [-0.9, -0.6]
        ],
        0.2
      ),
      W,
      [0, 18.1, 0.15]
    );
    add(r, blob(1.25, 0.4, 0.3, { b: 0.07 }), rb, [0, 18.1, 1.12]);
    EYEO = lens(r, [-0.28, 18.1, 1.2], 0.18, '#ffd34a');
    add(r, cyl(0.1, 0.1, 0.24, 'z', 8), st, [0.28, 18.1, 1.28]);
    add(r, blob(0.75, 0.18, 0.95, { b: 0.05 }), K, [0, 18.93, -0.05]);
    add(r, blob(0.1, 1.1, 0.45, { top: 0.6, b: 0.03 }), O, [0.8, 18.8, -0.2], [-0.2, 0, -0.1]);
    for (const o of r.children.slice(n0)) o.position.y -= 0.42;
    bkIn(r);
    /* 背中: 発進台と予備のドローン、噴射口 */
    tag('torso');
    add(r, blob(3.4, 3.6, 1.3), dk, [0, 14.9, -2.35]);
    add(r, blob(2.6, 0.3, 2.6, { b: 0.08 }), K, [0, 16.35, -3.6], [-0.3, 0, 0]);
    for (const s of S2) {
      add(r, cyl(0.14, 0.14, 2.9, 'z', 8), st, [s * 1.05, 16.6, -3.6], [-0.3, 0, 0]);
      add(r, blob(0.3, 1.6, 0.3), st, [s * 1.05, 15.6, -3.1], [0.5, 0, 0]);
      nozzle(r, [s * 1.2, 12.9, -2.4], 0.62, 1.2, [0.45, 0, 0]);
    }
    {
      const g = new T.Group();
      g.position.set(0, 14.6, -3.6);
      g.rotation.x = 0.3;
      r.add(g);
      add(g, blob(1.4, 0.7, 2.0, { b: 0.2 }), K);
      add(g, blob(0.8, 0.28, 1.1), O, [0, 0.45, 0]);
      for (const s of S2)
        for (const q of S2) {
          add(g, blob(1.6, 0.2, 0.28, { b: 0.05 }), dk, [s * 1.1, 0.1, q * 0.65], [0, s * q * 0.35, 0]);
          add(g, cyl(0.68, 0.68, 0.13, 'y', 14), rb, [s * 1.85, 0.28, q * 0.9]);
        }
    }
    add(r, cyl(0.09, 0.09, 2.4, 'y', 6), st, [-1.7, 18.2, -2.3]);
    bkOut(r, r);
    /* 肩: 水平に張った小ぶりの装甲。外側をわずかに上げる */
    for (const s of S2) {
      const g = new T.Group();
      g.position.set(s * 3.8, 16.25, 0);
      g.rotation.z = s * 0.05;
      r.add(g);
      add(
        g,
        wedge(
          2.25,
          [
            [1.05, -1.2],
            [1.5, -0.5],
            [1.4, 0.6],
            [0.8, 1.05],
            [-0.8, 1.05],
            [-1.4, 0.6],
            [-1.5, -0.5],
            [-1.05, -1.2]
          ],
          0.28
        ),
        W
      );
      add(g, blob(1.85, 0.24, 2.2, { b: 0.07 }), K, [0, -1.2, 0]);
      slot(g, 0, 0.3, 1.52, 3, 1.0, 0);
      add(g, blob(1.6, 0.09, 0.35, { b: 0.03 }), O, [0, 1.08, 0.4]);
    }
    /* 腕: 細い上腕と、手首へ向かって広がる長い籠手 */
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 3.45, 15.9, 0],
        E = [s * 3.92, 12.55, -0.25],
        W2 = [s * 3.96, 9.35, 0.65];
      add(r, cyl(0.85, 0.85, 1.8, 'x'), dk, [s * 3.2, 15.9, 0]);
      let o = seg(r, Sh, E, blob(1.0, 3.8, 1.1), dk);
      add(o, blob(1.35, 1.3, 1.4), W, [s * 0.03, -1.0, 0]);
      joint(r, E, 0.62, 1.45, P[2]);
      o = seg(r, E, W2, blob(1.0, 3.5, 1.1), dk);
      add(
        o,
        wedge(
          2.2,
          [
            [1.1, 1.7],
            [1.15, 0.4],
            [1.6, -1.4],
            [1.4, -1.85],
            [-1.35, -1.85],
            [-1.5, -1.2],
            [-1.25, 0.6],
            [-1.6, 2.1]
          ],
          0.28,
          (z, y) => (y > 1 ? 0.84 : y > -0.3 ? 0.78 : 1)
        ),
        W
      );
      add(o, blob(0.22, 1.7, 1.1, { top: 0.7 }), K, [s * 0.98, -0.4, 0]);
      add(o, blob(1.3, 0.22, 0.2, { b: 0.05 }), O, [0, -1.2, 1.42]);
      fist(r, s, E, W2, 1.1);
    }
    tagAll(r);
    return {
      r,
      H: [1.6, 10.7, 0],
      N: [2.1, 6.35, 0.7],
      A: [2.6, 1.5, -0.35],
      W: 11.6,
      K: 16.8,
      Sh: [3.45, 15.9, 0],
      E: [3.92, 12.55, -0.25],
      w: [3.96, 9.35, 0.65]
    };
  };
  /* ===== ガード: 機動警備の重装備。格子つきの面、左だけ巨大な肩、当て板だらけの脚 ===== */
  B.guard = P => {
    EK = 0.32;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      O = M(P[2], 0, 0, false),
      slot = (p, x, y, z, n, w = 0.9, rx = 0, ry = 0) => {
        for (let i = 0; i < n; i++) add(p, blob(w, 0.13, 0.12, { b: 0.03 }), rb, [x, y - i * 0.3, z], [rx, ry, 0]);
      },
      bolt = (p, x, y, z, ax = 'z', q = 0.15) => add(p, cyl(q, q, 0.14, ax, 8), st, [x, y, z]);
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.85, 9.5, 0],
        N = [s * 2.45, 5.7, 0.9],
        A = [s * 2.8, 1.6, -0.35];
      add(r, cyl(1.15, 1.15, 1.8, 'x', 16), dk, H);
      let o = seg(r, H, N, blob(1.55, 3.7, 1.7), dk);
      add(
        o,
        wedge(
          2.35,
          [
            [1.35, 1.8],
            [1.6, 0.9],
            [1.4, -1.35],
            [-1.05, -1.35],
            [-1.4, 0],
            [-1.1, 1.8],
            [0, 2.15]
          ],
          0.28
        ),
        K,
        [s * 0.18, 0, 0.05]
      );
      add(o, blob(0.24, 2.0, 1.5), W, [s * 1.38, 0.1, 0]);
      for (const q of S2) bolt(o, s * 1.55, 0.1 + q * 0.7, q * 0.4, 'x');
      joint(r, N, 0.95, 2.2, P[2]);
      /* 膝: 突進用の分厚い当て板 */
      add(
        r,
        wedge(
          2.2,
          [
            [0.8, -1.3],
            [1.55, -0.9],
            [1.7, 0.7],
            [1.0, 1.5],
            [0.25, 1.1],
            [0.25, -1.0]
          ],
          0.2
        ),
        W,
        [N[0], N[1] + 0.1, N[2] + 0.35]
      );
      add(r, blob(1.7, 0.34, 0.24, { b: 0.05 }), O, [N[0], N[1] - 0.35, N[2] + 2.02]);
      o = seg(r, N, A, blob(1.5, 3.9, 1.6), dk);
      add(
        o,
        wedge(
          2.6,
          [
            [1.35, 1.5],
            [1.7, 0.2],
            [1.85, -1.7],
            [1.4, -2.2],
            [-1.5, -2.2],
            [-1.8, -1.4],
            [-1.6, 0.4],
            [-1.1, 1.5]
          ],
          0.3,
          (z, y) => (y > 1 ? 0.72 : y > -0.4 ? 0.85 : 1)
        ),
        K,
        [0, 0.05, 0.05]
      );
      add(o, blob(2.0, 2.4, 0.34, { top: 0.8, b: 0.1 }), W, [0, -0.5, 1.78], [-0.05, 0, 0]);
      tiger(o, 1.8, [0, -1.45, 1.99], [-0.05, 0, 0]);
      slot(o, 0, 0.45, 1.98, 3, 1.2, -0.05);
      label(o, '04', P[3], 1.5, [s * 1.32, -0.6, 0], [0, (s * PI) / 2, 0]);
      for (const q of S2) add(o, cyl(0.22, 0.22, 2.4), st, [q * 0.6, 0.1, -1.75], [-0.08, 0, 0]);
      nozzle(o, [0, -0.9, -1.95], 0.5, 1.0, [0.5, 0, 0]);
      add(r, cyl(0.8, 0.8, 1.8, 'x'), st, A);
      add(
        r,
        wedge(
          2.4,
          [
            [-1.7, 0.05],
            [-1.5, 1.0],
            [-0.2, 1.6],
            [1.3, 1.5],
            [2.8, 0.85],
            [3.0, 0.05]
          ],
          0.24
        ),
        K,
        [A[0], 0.03, 0.2]
      );
      add(r, blob(2.5, 0.75, 0.5, { b: 0.12 }), W, [A[0], 0.5, 3.05]);
      for (const z of [-1.1, 0.4, 1.8]) add(r, cyl(0.48, 0.48, 0.4, 'x', 12), rb, [A[0] + s * 1.3, 0.5, z]);
    }
    tag('hips');
    add(r, blob(3.3, 1.7, 2.5, { bot: 0.85 }), dk, [0, 9.5, 0]);
    add(
      r,
      wedge(
        1.9,
        [
          [1.2, 0.9],
          [1.7, 0.3],
          [1.2, -1.8],
          [0.6, -1.9],
          [0.4, 0.9]
        ],
        0.2,
        (z, y) => (y < -1 ? 0.7 : 1)
      ),
      W,
      [0, 9.6, 0.1]
    );
    add(r, blob(1.1, 0.5, 0.2, { b: 0.06 }), O, [0, 9.75, 1.84]);
    for (const s of S2) {
      add(
        r,
        wedge(
          1.5,
          [
            [1.3, 0.7],
            [1.6, 0],
            [1.2, -1.0],
            [-1.2, -1.0],
            [-1.6, 0],
            [-1.2, 0.7]
          ],
          0.2
        ),
        K,
        [s * 1.85, 10.0, 0],
        [0, 0, s * -0.12]
      );
      add(r, blob(0.7, 1.1, 1.5, { b: 0.12 }), dk, [s * 2.75, 9.3, -0.6]);
    }
    add(r, cyl(1.7, 1.8, 0.4, 'y', 16), st, [0, 10.55, 0]);
    tag('torso');
    for (let i = 0; i < 3; i++) add(r, cyl(1.45, 1.45, 0.32, 'y', 14), i % 2 ? st : rb, [0, 10.85 + i * 0.32, 0]);
    /* 胴: 前へ張り出した装甲車のような箱 */
    const t = new T.Group();
    t.position.set(0, 13.7, 0);
    r.add(t);
    add(
      t,
      wedge(
        5.4,
        [
          [1.5, -2.3],
          [2.7, -1.4],
          [2.9, 0.4],
          [2.0, 2.0],
          [-1.5, 2.1],
          [-2.2, 1.2],
          [-2.1, -1.4],
          [-1.3, -2.3]
        ],
        0.42,
        (z, y) => (y < -1.8 ? 0.7 : 1)
      ),
      K
    );
    add(
      t,
      wedge(
        3.6,
        [
          [2.5, -1.5],
          [3.3, -1.1],
          [3.35, 0.1],
          [2.6, 0.75],
          [1.9, -1.2]
        ],
        0.22
      ),
      W
    );
    tiger(t, 3.0, [0, -1.32, 3.16], [0.55, 0, 0]);
    label(t, '機動警備', P[1], 2.5, [0, -0.45, 3.42]);
    for (const s of S2) {
      add(t, cyl(0.46, 0.46, 0.5, 'z', 14), dk, [s * 2.1, 0.45, 2.75]);
      add(t, new T.CircleGeometry(0.35, 16), lit('#fff0c8'), [s * 2.1, 0.45, 3.02]);
      add(t, blob(0.4, 1.3, 0.5, { b: 0.1 }), O, [s * 1.95, -1.0, 3.0]);
      slot(t, s * 1.9, 1.35, 2.5, 2, 0.9, -0.7);
      hose(
        t,
        [
          [s * 1.3, -2.2, 1.8],
          [s * 2.3, -1.9, 2.0],
          [s * 2.6, -0.8, 1.6]
        ],
        0.13
      );
    }
    bkIn(t);
    add(t, blob(3.4, 2.8, 1.3), dk, [0, 0.1, -2.5]);
    for (const s of S2) {
      nozzle(t, [s * 1.0, -1.5, -2.8], 0.75, 1.4, [0.45, 0, 0]);
      add(t, cyl(0.55, 0.55, 2.6, 'y', 14), W, [s * 1.0, 0.7, -3.1]);
      add(t, cyl(0.58, 0.58, 0.3, 'y', 14), O, [s * 1.0, 1.3, -3.1]);
    }
    bkOut(r, t);
    /* 襟と頭: 低い兜に、横長の目と防護格子 */
    add(
      t,
      wedge(
        3.3,
        [
          [1.7, 1.7],
          [1.8, 2.5],
          [1.1, 2.8],
          [-1.3, 2.8],
          [-1.5, 1.7]
        ],
        0.22
      ),
      W
    );
    tag('head');
    add(r, cyl(0.75, 0.85, 0.6, 'y', 12), rb, [0, 16.5, 0.1]);
    add(
      r,
      wedge(
        2.2,
        [
          [1.15, -0.75],
          [1.4, 0.1],
          [1.0, 0.95],
          [-0.9, 1.0],
          [-1.4, 0.3],
          [-1.2, -0.75]
        ],
        0.28
      ),
      K,
      [0, 17.3, 0.1]
    );
    add(r, blob(1.75, 0.55, 0.35, { b: 0.08 }), rb, [0, 17.3, 1.35]);
    EYEO = add(r, blob(1.45, 0.2, 0.12, { b: 0.04 }), lit('#7ff5ff'), [0, 17.34, 1.55]);
    for (let i = 0; i < 4; i++) add(r, cyl(0.05, 0.05, 0.95, 'y', 6), st, [-0.6 + i * 0.4, 17.25, 1.72]);
    for (const y of [16.85, 17.7]) add(r, cyl(0.06, 0.06, 1.7, 'x', 6), st, [0, y, 1.7]);
    add(r, blob(2.0, 0.2, 1.0, { b: 0.05 }), dk, [0, 18.35, -0.1]);
    add(r, cyl(0.06, 0.06, 2.2, 'y', 6), st, [-1.1, 18.9, -0.5]);
    /* 肩: 左は大盾を支える巨大な箱、右は小さめ */
    tag('torso');
    {
      const g = new T.Group();
      g.position.set(4.75, 15.0, 0);
      r.add(g);
      add(
        g,
        wedge(
          3.0,
          [
            [1.9, -1.9],
            [2.5, -0.7],
            [2.3, 1.2],
            [1.4, 1.9],
            [-1.4, 1.9],
            [-2.3, 1.2],
            [-2.5, -0.7],
            [-1.9, -1.9]
          ],
          0.4
        ),
        K
      );
      add(
        g,
        wedge(
          0.35,
          [
            [1.5, -1.3],
            [1.9, -0.4],
            [1.6, 1.1],
            [-1.6, 1.1],
            [-1.9, -0.4],
            [-1.5, -1.3]
          ],
          0.12
        ),
        W,
        [1.55, 0, 0]
      );
      label(g, '04', P[1], 2.3, [1.76, 0, 0], [0, PI / 2, 0]);
      add(g, blob(2.5, 0.36, 3.9, { b: 0.1 }), O, [0, -1.85, 0]);
      add(g, cyl(0.5, 0.5, 0.5, 'z', 14), dk, [0, 0.7, 2.25]);
      add(g, new T.CircleGeometry(0.38, 16), lit('#fff0c8'), [0, 0.7, 2.52]);
      slot(g, 0, -0.1, 2.42, 3, 1.7, 0.1);
      for (const q of S2) bolt(g, 1.75, 1.0, q * 1.4, 'x', 0.2);
    }
    {
      const g = new T.Group();
      g.position.set(-4.2, 14.8, 0);
      r.add(g);
      add(
        g,
        wedge(
          2.2,
          [
            [1.3, -1.3],
            [1.75, -0.4],
            [1.5, 0.9],
            [0.9, 1.35],
            [-0.9, 1.35],
            [-1.5, 0.9],
            [-1.75, -0.4],
            [-1.3, -1.3]
          ],
          0.3
        ),
        K
      );
      add(g, blob(0.26, 1.6, 2.2, { b: 0.08 }), W, [-1.12, 0.05, 0]);
      add(g, blob(1.9, 0.28, 2.6, { b: 0.07 }), O, [0, -1.3, 0]);
    }
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 3.75, 14.4, 0],
        E = [s * 4.55, 11.0, -0.2],
        W2 = [s * 4.65, 7.8, 0.9];
      add(r, cyl(0.95, 0.95, 1.8, 'x'), dk, [s * 3.2, 14.4, 0]);
      let o = seg(r, Sh, E, blob(1.15, 3.5, 1.25), dk);
      add(o, blob(1.5, 1.5, 1.6), K, [s * 0.05, -0.8, 0]);
      joint(r, E, 0.72, 1.65, P[2]);
      o = seg(r, E, W2, blob(1.2, 3.2, 1.3), dk);
      add(
        o,
        wedge(
          2.1,
          [
            [1.05, 1.4],
            [1.35, 0],
            [1.3, -1.6],
            [-1.2, -1.6],
            [-1.4, -0.2],
            [-1.0, 1.5]
          ],
          0.28
        ),
        K
      );
      add(o, blob(0.26, 2.0, 1.6, { b: 0.08 }), W, [s * 1.1, -0.1, 0]);
      add(o, blob(1.5, 1.6, 0.3, { b: 0.08 }), W, [0, -0.3, 1.38]);
      add(o, blob(1.52, 0.24, 0.32, { b: 0.05 }), O, [0, -1.05, 1.4]);
      fist(r, s, E, W2, 1.1);
    }
    tagAll(r);
    return {
      r,
      H: [1.85, 9.5, 0],
      N: [2.45, 5.7, 0.9],
      A: [2.8, 1.6, -0.35],
      W: 10.6,
      K: 16.4,
      Sh: [3.75, 14.4, 0],
      E: [4.55, 11.0, -0.2],
      w: [4.65, 7.8, 0.9]
    };
  };
  /* ===== 標準 改: ドローン機と同じ骨格の比率に、元の07式の部品をそのまま着せる。胴の下に作業用の小腕を2本 ===== */
  B.std = P => {
    EK = 0.35;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      Y = M('#f0b62e'),
      slot = (p, x, y, z, n, w = 0.9, rx = 0, ry = 0) => {
        for (let i = 0; i < n; i++) add(p, blob(w, 0.13, 0.12, { b: 0.03 }), rb, [x, y - i * 0.3, z], [rx, ry, 0]);
      };
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.55, 10.0, 0],
        N = [s * 2.0, 5.95, 0.7],
        A = [s * 2.45, 1.4, -0.3];
      add(r, cyl(0.95, 0.95, 1.6, 'x', 16), st, H);
      let o = seg(r, H, N, blob(1.15, 3.9, 1.25), dk);
      add(o, blob(1.9, 3.2, 2.2, { top: 0.92, bot: 0.95 }), W, [s * 0.12, -0.05, 0.05]);
      add(o, blob(0.34, 2.4, 1.7), K, [s * 1.1, 0, 0]);
      add(o, blob(1.25, 1.2, 0.35), K, [s * 0.1, 0.75, 1.12]);
      for (const q of S2) {
        add(o, cyl(0.22, 0.22, 1.3), dk, [q * 0.4, -0.75, 1.08]);
        add(o, cyl(0.12, 0.12, 1.3), ch, [q * 0.4, -1.65, 1.0]);
      }
      joint(r, N, 0.8, 1.8, '#f0b62e');
      add(r, blob(1.6, 1.7, 0.62, { top: 0.72 }), K, [N[0], N[1] + 0.2, N[2] + 0.85], [-0.12, 0, 0]);
      add(r, blob(0.95, 0.2, 0.15), Y, [N[0], N[1] + 0.1, N[2] + 1.2], [-0.12, 0, 0]);
      /* すね: 足首へ向かって広がる。側面の溝と前面の色板は元のまま */
      o = seg(r, N, A, blob(1.15, 4.3, 1.25), dk);
      add(
        o,
        wedge(
          2.5,
          [
            [1.05, 1.65],
            [1.4, 0.5],
            [1.55, -1.7],
            [1.35, -2.3],
            [-1.4, -2.3],
            [-1.75, -1.6],
            [-1.5, 0.2],
            [-1.0, 1.55]
          ],
          0.3,
          (z, y) => (y > 1 ? 0.74 : y > -0.6 ? 0.84 : 1)
        ),
        W,
        [0, 0, 0.05]
      );
      add(o, blob(1.4, 2.7, 0.34, { top: 0.85 }), K, [0, -0.35, 1.55], [-0.06, 0, 0]);
      for (let i = 0; i < 4; i++) add(o, blob(0.14, 0.16, 0.95, { b: 0.03 }), rb, [s * 1.1, 0.4 - i * 0.34, 0.1]);
      for (const q of S2) {
        add(o, cyl(0.24, 0.24, 1.8), st, [q * 0.42, 0.35, -1.55]);
        add(o, cyl(0.13, 0.13, 1.5), ch, [q * 0.42, -1.0, -1.6]);
      }
      label(o, s < 0 ? '07-R' : '07-L', '#f1ead9', 1.15, [0, -0.95, 1.8], [-0.06, 0, 0]);
      joint(r, A, 0.62, 1.7, '#f0b62e');
      add(r, blob(2.0, 0.85, 2.1), dk, [A[0], 0.75, 0.1]);
      add(
        r,
        wedge(
          2.2,
          [
            [0.6, 0.12],
            [0.6, 1.35],
            [1.5, 1.2],
            [2.9, 0.55],
            [3.1, 0.12]
          ],
          0.16
        ),
        W,
        [A[0], 0, 0.1]
      );
      add(r, blob(2.3, 0.3, 0.5), K, [A[0], 0.24, 3.0]);
      add(r, blob(2.05, 0.8, 1.3, { top: 0.8 }), W, [A[0], 0.55, -1.35]);
      tiger(r, 1.7, [A[0], 0.72, 2.72], [-0.9, 0, 0]);
      for (const q of S2)
        for (const z of [1.1, -0.9]) {
          add(r, cyl(0.52, 0.52, 0.4, 'x', 14), rb, [A[0] + q * 1.18, 0.52, z]);
          add(r, cyl(0.23, 0.23, 0.48, 'x', 8), z > 0 ? Y : st, [A[0] + q * 1.18, 0.52, z]);
        }
    }
    tag('hips');
    add(r, blob(2.6, 1.5, 2.0), dk, [0, 10.0, 0]);
    add(r, blob(1.4, 2.1, 0.42, { top: 1.12 }), K, [0, 9.45, 1.25], [0.1, 0, 0]);
    add(r, blob(0.85, 0.42, 0.2), Y, [0, 9.85, 1.54], [0.1, 0, 0]);
    for (const s of S2) {
      add(r, blob(1.25, 1.4, 0.36, { top: 1.1 }), W, [s * 1.45, 9.75, 1.12], [0.16, 0, s * -0.1]);
      add(r, blob(0.36, 1.5, 1.7), W, [s * 2.2, 9.95, 0], [0, 0, s * 0.14]);
    }
    add(r, blob(2.4, 1.6, 0.4, { top: 1.1 }), W, [0, 9.7, -1.2], [-0.16, 0, 0]);
    add(r, cyl(1.15, 1.25, 0.3, 'y', 16), st, [0, 10.8, 0]);
    tag('torso');
    for (let i = 0; i < 4; i++) add(r, cyl(1.02, 1.02, 0.28), i % 2 ? dk : rb, [0, 11.05 + i * 0.31, 0]);
    for (const s of S2) {
      piston(r, [s * 1.3, 12.7, 0.4], [s * 0.85, 10.6, 0.75], 0.15);
      hose(
        r,
        [
          [s * 0.8, 10.9, -0.6],
          [s * 1.35, 11.6, -0.7],
          [s * 1.3, 12.6, -0.5]
        ],
        0.11
      );
    }
    /* 胴: 肩へ広がる逆三角。風防、手すり、投光器、虎縞は元の07式から */
    add(r, blob(3.0, 1.0, 2.3, { bot: 0.75 }), dk, [0, 12.6, 0]);
    add(
      r,
      wedge(
        5.3,
        [
          [1.2, -2.0],
          [1.7, -0.6],
          [1.8, 0.9],
          [1.4, 1.5],
          [-1.3, 1.55],
          [-1.7, 0.9],
          [-1.5, -0.9],
          [-1.0, -2.0]
        ],
        0.4,
        (z, y) => (y < -1.5 ? 0.5 : y < -0.3 ? 0.74 : 1)
      ),
      W,
      [0, 14.1, 0]
    );
    add(r, blob(4.6, 0.5, 2.3), dk, [0, 15.7, 0.05]);
    add(r, blob(2.6, 2.7, 0.6, { top: 1.05, bot: 0.6 }), K, [0, 14.0, 1.62], [-0.1, 0, 0]);
    add(r, blob(2.0, 0.55, 0.2), gl, [0, 14.85, 2.04], [-0.1, 0, 0]);
    for (const s of S2) {
      add(r, cyl(0.09, 0.09, 1.3, 'y', 6), Y, [s * 0.82, 13.7, 2.06], [-0.1, 0, 0]);
      for (const q of [-0.55, 0.55]) add(r, cyl(0.07, 0.07, 0.25, 'z', 6), Y, [s * 0.82, 13.7 + q, 1.95 - q * 0.1]);
      add(r, cyl(0.18, 0.18, 0.6, 'x', 8), st, [s * 0.9, 15.4, 1.6]);
      add(r, blob(1.0, 1.5, 0.7), W, [s * 2.05, 14.35, 1.5]);
      for (let i = 0; i < 3; i++) add(r, blob(0.66, 0.13, 0.2, { b: 0.03 }), rb, [s * 2.05, 13.95 + i * 0.32, 1.87]);
      add(r, cyl(0.38, 0.38, 0.35, 'z', 12), dk, [s * 2.05, 15.25, 1.6]);
      add(r, new T.CircleGeometry(0.28, 12), lit('#ffe9b8'), [s * 2.05, 15.25, 1.8]);
    }
    label(r, '07', '#f1ead9', 1.5, [0, 13.7, 2.0], [-0.1, 0, 0]);
    tiger(r, 2.3, [0, 12.6, 1.2]);
    bkIn(r);
    /* 背中: 冷却板と燃料缶、噴射口、2本の筒 */
    add(r, blob(3.2, 3.1, 1.3), dk, [0, 14.2, -2.05]);
    for (let i = 0; i < 5; i++) add(r, blob(1.7, 0.16, 0.16, { b: 0.03 }), st, [0, 13.7 + i * 0.34, -2.74]);
    for (const s of S2) {
      add(r, cyl(0.64, 0.64, 1.9, 'y', 12), W, [s * 1.4, 13.1, -2.5]);
      add(r, cyl(0.67, 0.67, 0.18, 'y', 12), Y, [s * 1.4, 13.5, -2.5]);
      nozzle(r, [s * 1.4, 11.9, -2.55], 0.52, 0.9, [0.25, 0, 0]);
    }
    for (const x of [-1.25, -0.75]) {
      add(r, cyl(0.2, 0.2, 1.9, 'y', 10), st, [x, 16.5, -2.1], [-0.12, 0, 0]);
      add(r, cyl(0.26, 0.26, 0.6, 'y', 10), rb, [x, 17.4, -2.22], [-0.12, 0, 0]);
    }
    bkOut(r, r);
    /* 作業用の小腕: 胴の下から前へ畳んだ2本。3本爪 */
    for (const s of S2) {
      const a = [s * 1.35, 12.55, 1.0],
        b = [s * 2.05, 11.55, 1.75],
        c = [s * 1.35, 10.95, 2.55];
      add(r, cyl(0.34, 0.34, 0.5, 'x', 10), st, a);
      let o = seg(r, a, b, blob(0.34, 1.3, 0.38), K);
      joint(r, b, 0.27, 0.55, '#f0b62e');
      o = seg(r, b, c, blob(0.3, 1.1, 0.34), W);
      add(r, cyl(0.26, 0.26, 0.3, 'y', 8), dk, c);
      const g = new T.Group();
      g.position.set(...c);
      g.rotation.set(0.95, 0, s * -0.5);
      r.add(g);
      for (let i = 0; i < 3; i++) {
        const q = (i / 3) * PI * 2,
          x = Math.sin(q) * 0.2,
          z = Math.cos(q) * 0.2;
        seg(g, [x, -0.1, z], [x * 2.1, -0.5, z * 2.1], blob(0.13, 0.46, 0.15), st);
        seg(g, [x * 2.1, -0.48, z * 2.1], [x * 1.0, -0.95, z * 1.0], blob(0.11, 0.5, 0.12), dk);
      }
    }
    /* 頭: 小さめの砲塔型と、横に動くレンズ */
    tag('head');
    add(r, cyl(0.62, 0.72, 0.4), dk, [0, 16.0, 0.1]);
    add(r, blob(1.75, 0.85, 1.8, { top: 0.82 }), W, [0, 16.55, 0.05]);
    add(r, blob(1.9, 0.4, 1.15), dk, [0, 16.45, 0.6]);
    add(r, blob(1.5, 0.26, 1.4, { top: 0.8 }), K, [0, 17.05, 0]);
    EYEO = lens(r, [0.36, 16.55, 1.1], 0.3);
    EYEO.parent.userData.slide = 1;
    add(r, cyl(0.12, 0.12, 0.2, 'z', 8), lit('#ffb84d'), [-0.52, 16.5, 1.18]);
    for (const s of S2) add(r, blob(0.38, 0.55, 1.05), st, [s * 0.95, 16.55, 0]);
    add(r, cyl(0.05, 0.05, 2.3, 'y', 6), st, [-0.95, 18.05, -0.4], [-0.12, 0, 0.05]);
    tag('torso');
    hose(
      r,
      [
        [-1.75, 15.7, 0.8],
        [-1.65, 16.8, 1.2],
        [-1.2, 17.6, 1.45],
        [0, 17.75, 1.55],
        [1.2, 17.6, 1.45],
        [1.65, 16.8, 1.2],
        [1.75, 15.7, 0.8]
      ],
      0.1,
      Y
    );
    /* 肩: 円盤はそのまま、水平に張る。胴に固定した板を載せる */
    for (const s of S2) add(r, blob(1.9, 0.42, 2.5, { top: 0.82 }), K, [s * 3.65, 16.35, 0], [0, 0, s * 0.05]);
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 3.2, 14.85, 0],
        E = [s * 3.68, 11.7, -0.25],
        W2 = [s * 3.75, 8.7, 0.6];
      add(r, cyl(0.75, 0.75, 1.4, 'x'), st, [s * 2.7, 14.85, 0]);
      add(r, cyl(1.4, 1.4, 1.45, 'x', 18), W, [s * 3.6, 14.9, 0]);
      add(r, cyl(1.46, 1.46, 0.32, 'x', 18), K, [s * 3.95, 14.9, 0]);
      add(r, cyl(0.5, 0.5, 1.75, 'x', 10), dk, [s * 3.65, 14.9, 0]);
      let o = seg(r, Sh, E, blob(0.95, 3.2, 1.0), dk);
      add(o, blob(0.45, 1.5, 1.35), W, [s * 0.5, -0.5, 0]);
      for (const q of S2) {
        add(o, cyl(0.2, 0.2, 1.1), dk, [0, -0.2, q * 0.68]);
        add(o, cyl(0.12, 0.12, 1.2), ch, [0, -1.1, q * 0.68]);
      }
      joint(r, E, 0.62, 1.4, '#f0b62e');
      o = seg(r, E, W2, blob(1.0, 3.0, 1.05), dk);
      add(
        o,
        wedge(
          1.75,
          [
            [0.95, 1.3],
            [1.05, 0.2],
            [1.2, -1.2],
            [1.0, -1.5],
            [-1.0, -1.5],
            [-1.2, -0.9],
            [-1.0, 1.4]
          ],
          0.24,
          (z, y) => (y > 0.8 ? 0.88 : y > -0.4 ? 0.86 : 1)
        ),
        W
      );
      add(o, blob(0.26, 1.8, 1.3), K, [s * 0.88, -0.1, 0]);
      add(o, blob(1.0, 1.4, 0.28), dk, [0, 0.05, 1.05]);
      for (let i = 0; i < 3; i++) add(o, blob(0.74, 0.12, 0.12, { b: 0.03 }), rb, [0, 0.4 - i * 0.34, 1.21]);
      fist(r, s, E, W2, 0.98);
    }
    tagAll(r);
    return {
      r,
      H: [1.55, 10.0, 0],
      N: [2.0, 5.95, 0.7],
      A: [2.45, 1.4, -0.3],
      W: 10.9,
      K: 15.8,
      Sh: [3.2, 14.85, 0],
      E: [3.68, 11.7, -0.25],
      w: [3.75, 8.7, 0.6]
    };
  };
  /* 2つ以上の形を1つの目にまとめる */
  const two = (...L) => {
    const P = [];
    for (const [g, x, y, z, rz = 0, ry = 0] of L) {
      const q = (g.index ? g.toNonIndexed() : g)
        .clone()
        .applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(0, ry, rz)).setPosition(x, y, z));
      P.push(...q.attributes.position.array);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    return skinG(g);
  };
  /* ===== エース: 小さな頭、張り出した肩、細い腰、すそが広がる長い脚 ===== */
  B.ace = P => {
    EK = 0.3;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      O = M('#d98a3c', 0, 0, false),
      slot = (p, x, y, z, n, w = 0.9, rx = 0, ry = 0) => {
        for (let i = 0; i < n; i++) add(p, blob(w, 0.14, 0.14, { b: 0.03 }), rb, [x, y - i * 0.32, z], [rx, ry, 0]);
      };
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.5, 10.3, 0],
        N = [s * 2.05, 6.25, 0.75],
        A = [s * 2.6, 1.5, -0.3];
      add(r, cyl(1.0, 1.0, 1.6, 'x', 16), dk, H);
      /* 腿: 角ばった四角柱。外側に色の板 */
      let o = seg(r, H, N, blob(1.2, 4.0, 1.3), dk);
      add(
        o,
        wedge(
          1.95,
          [
            [1.05, 1.6],
            [1.25, 0.5],
            [1.05, -1.35],
            [-0.95, -1.35],
            [-1.15, 0.3],
            [-0.95, 1.7]
          ],
          0.24,
          (z, y) => (y < -0.6 ? 0.86 : 1)
        ),
        W,
        [s * 0.12, 0, 0.05]
      );
      add(o, blob(0.2, 1.7, 1.0, { b: 0.05 }), K, [s * 1.1, -0.1, 0]);
      add(o, blob(1.2, 0.2, 0.16, { b: 0.04 }), rb, [s * 0.1, -0.75, 1.2]);
      joint(r, N, 0.78, 1.75, '#d98a3c');
      /* 膝当て: 上へとがる */
      add(
        r,
        wedge(
          1.6,
          [
            [0.55, -1.0],
            [1.25, -0.55],
            [1.35, 0.45],
            [0.85, 1.75],
            [0.35, 1.4],
            [0.2, -0.8]
          ],
          0.18,
          (z, y) => (y > 1 ? 0.6 : 1)
        ),
        W,
        [N[0], N[1] + 0.05, N[2] + 0.2],
        [-0.06, 0, 0]
      );
      add(r, blob(0.85, 0.5, 0.16, { b: 0.05 }), K, [N[0], N[1] + 0.35, N[2] + 1.5], [0.1, 0, 0]);
      /* すね: ひざ下は細く、足首へ向けて大きく裾を広げる */
      o = seg(r, N, A, blob(1.15, 4.5, 1.25), dk);
      add(
        o,
        wedge(
          2.7,
          [
            [1.0, 1.5],
            [1.5, 0.6],
            [1.45, -0.8],
            [1.75, -2.35],
            [-1.75, -2.35],
            [-2.05, -1.3],
            [-1.75, 0.5],
            [-1.05, 1.5]
          ],
          0.3,
          (z, y) => (y > 1 ? 0.66 : y > 0 ? 0.8 : y > -1.2 ? 0.86 : 1)
        ),
        W,
        [0, 0, 0.05]
      );
      add(
        o,
        wedge(
          1.15,
          [
            [1.55, 0.4],
            [1.72, -0.8],
            [1.98, -2.2],
            [1.5, -2.2],
            [1.2, 0.3]
          ],
          0.12,
          (z, y) => (y < -1.5 ? 1.25 : 1)
        ),
        W,
        [0, 0, 0.06]
      );
      add(
        o,
        wedge(
          0.42,
          [
            [0.9, 0.5],
            [1.1, -1.0],
            [1.2, -2.1],
            [-1.3, -2.1],
            [-1.5, -1.0],
            [-0.8, 0.4]
          ],
          0.1
        ),
        K,
        [s * 1.2, -0.05, 0],
        [0, 0, s * -0.05]
      );
      slot(o, s * 1.45, -1.0, -0.1, 3, 0.12);
      for (let i = 0; i < 3; i++) add(o, blob(0.14, 0.14, 1.2, { b: 0.03 }), rb, [s * 1.42, -0.95 - i * 0.34, -0.1]);
      nozzle(o, [0, -1.0, -2.0], 0.55, 1.1, [0.5, 0, 0]);
      add(o, blob(1.7, 0.8, 0.5, { b: 0.1 }), dk, [0, -0.5, -1.65]);
      /* 足: 角ばった大きなつま先 */
      add(r, cyl(0.7, 0.7, 1.7, 'x'), st, A);
      add(r, blob(1.6, 1.0, 1.8), dk, [A[0], 1.0, 0]);
      add(
        r,
        wedge(
          2.2,
          [
            [-0.2, 0.1],
            [-0.2, 1.35],
            [0.8, 1.55],
            [2.2, 0.95],
            [3.2, 0.5],
            [3.3, 0.1]
          ],
          0.18,
          (z, y) => (z > 2.6 ? 0.82 : 1)
        ),
        K,
        [A[0], 0, 0.1]
      );
      add(r, blob(1.3, 0.18, 1.1, { b: 0.05 }), W, [A[0], 1.24, 1.55], [0.42, 0, 0]);
      add(
        r,
        wedge(
          2.0,
          [
            [0.1, 0.1],
            [0.1, 1.2],
            [-1.2, 1.1],
            [-1.9, 0.5],
            [-1.9, 0.1]
          ],
          0.18
        ),
        K,
        [A[0], 0, -0.3]
      );
    }
    /* 腰: 前後左右の板 */
    tag('hips');
    add(r, blob(2.5, 1.5, 1.9), dk, [0, 10.4, 0]);
    add(
      r,
      wedge(
        1.0,
        [
          [1.15, 0.75],
          [1.4, 0.2],
          [1.05, -1.5],
          [0.5, -1.6],
          [0.3, 0.75]
        ],
        0.14,
        (z, y) => (y < -1 ? 0.75 : 1)
      ),
      W,
      [0, 10.3, 0.1]
    );
    add(r, blob(0.6, 0.5, 0.18, { b: 0.05 }), O, [0, 10.6, 1.5]);
    for (const s of S2) {
      add(
        r,
        wedge(
          1.35,
          [
            [1.0, 0.6],
            [1.35, -0.2],
            [1.35, -1.55],
            [1.0, -1.6],
            [0.75, 0.5]
          ],
          0.12,
          (z, y) => (y < -1 ? 0.86 : 1)
        ),
        W,
        [s * 1.3, 10.4, 0.25],
        [-0.1, 0, s * 0.08]
      );
      add(r, blob(0.75, 0.55, 0.12, { b: 0.04 }), K, [s * 1.34, 9.75, 1.72], [-0.1, 0, s * 0.08]);
      add(
        r,
        wedge(
          0.4,
          [
            [0.85, 0.7],
            [1.0, -0.4],
            [0.75, -1.5],
            [-0.75, -1.5],
            [-1.0, -0.4],
            [-0.85, 0.7]
          ],
          0.1
        ),
        W,
        [s * 2.45, 10.35, 0],
        [0, 0, s * 0.2]
      );
    }
    add(
      r,
      wedge(
        2.3,
        [
          [-0.8, 0.6],
          [-1.5, -0.3],
          [-1.6, -1.6],
          [-1.2, -1.6],
          [-0.6, 0.4]
        ],
        0.14
      ),
      W,
      [0, 10.4, 0]
    );
    add(r, cyl(1.1, 1.2, 0.35, 'y', 14), st, [0, 11.25, 0]);
    /* 腹: 細い */
    tag('torso');
    add(r, blob(1.9, 1.6, 1.6, { top: 1.1 }), dk, [0, 12.0, 0]);
    add(
      r,
      wedge(
        1.45,
        [
          [0.8, 0.75],
          [1.15, 0.2],
          [1.0, -0.7],
          [0.4, -0.75],
          [0.3, 0.7]
        ],
        0.12,
        (z, y) => (y < -0.3 ? 0.8 : 1)
      ),
      O,
      [0, 12.0, 0.05]
    );
    /* 胸: 横へ広い箱。左右に排気口、中央に操縦席の扉 */
    add(
      r,
      wedge(
        4.7,
        [
          [1.05, -1.35],
          [1.75, -0.6],
          [2.0, 0.45],
          [1.45, 1.25],
          [-1.3, 1.3],
          [-1.6, 0.5],
          [-1.35, -0.9],
          [-0.9, -1.35]
        ],
        0.34,
        (z, y) => (y < -1 ? 0.56 : y < -0.3 ? 0.84 : 1)
      ),
      K,
      [0, 14.1, 0]
    );
    add(
      r,
      wedge(
        1.55,
        [
          [1.5, -1.35],
          [2.15, -0.7],
          [2.35, 0.35],
          [1.6, 1.0],
          [1.0, 0.8],
          [1.0, -1.2]
        ],
        0.18,
        (z, y) => (y < -1 ? 0.7 : 1)
      ),
      W,
      [0, 14.1, 0.05]
    );
    add(r, blob(0.8, 0.55, 0.14, { b: 0.05 }), K, [0, 13.85, 2.38], [0.15, 0, 0]);
    for (const s of S2) {
      add(r, blob(1.35, 0.95, 0.34, { b: 0.08 }), O, [s * 1.62, 14.35, 1.82], [-0.12, s * 0.1, 0]);
      for (let i = 0; i < 4; i++)
        add(
          r,
          blob(1.12, 0.1, 0.14, { b: 0.03 }),
          rb,
          [s * 1.62, 14.67 - i * 0.21, 2.02 - i * 0.01],
          [-0.12, s * 0.1, 0]
        );
      add(
        r,
        wedge(
          1.1,
          [
            [1.0, 0.0],
            [0.95, 0.55],
            [-1.0, 0.6],
            [-1.1, 0.0]
          ],
          0.14
        ),
        W,
        [s * 1.62, 15.2, 0],
        [0, 0, s * -0.1]
      );
    }
    /* 襟: 低い。首は見せない */
    add(r, blob(1.9, 0.55, 1.7, { top: 0.85 }), dk, [0, 15.5, 0]);
    bkIn(r);
    /* 背中 */
    add(r, blob(2.6, 2.4, 1.1), dk, [0, 14.1, -1.75]);
    for (const s of S2) nozzle(r, [s * 0.75, 12.95, -2.0], 0.5, 1.0, [0.4, 0, 0]);
    bkOut(r, r);
    /* 頭: 角ばった兜、暗い面に細い双眼、片側へ寄せた刃 */
    tag('head');
    add(r, cyl(0.5, 0.6, 0.35, 'y', 12), rb, [0, 15.8, 0]);
    add(
      r,
      wedge(
        1.35,
        [
          [0.82, -0.42],
          [0.92, 0.1],
          [0.8, 0.55],
          [-0.85, 0.55],
          [-0.95, -0.1],
          [-0.55, -0.5]
        ],
        0.12
      ),
      dk,
      [0, 16.5, 0]
    );
    add(
      r,
      wedge(
        1.62,
        [
          [0.98, 0.22],
          [0.92, 0.5],
          [0.35, 0.92],
          [-0.8, 0.95],
          [-1.2, 0.55],
          [-1.15, -0.25],
          [-0.35, -0.3],
          [-0.2, 0.18]
        ],
        0.16
      ),
      W,
      [0, 16.55, 0]
    );
    for (const s of S2) {
      add(
        r,
        wedge(
          0.24,
          [
            [0.82, 0.05],
            [0.6, -0.55],
            [-0.1, -0.62],
            [-0.5, -0.2],
            [-0.2, 0.25]
          ],
          0.06
        ),
        W,
        [s * 0.78, 16.5, 0],
        [0, 0, s * 0.04]
      );
      add(r, cyl(0.26, 0.26, 0.2, 'x', 6), K, [s * 0.92, 16.62, -0.3]);
    }
    add(
      r,
      wedge(
        0.78,
        [
          [0.95, -0.02],
          [1.04, -0.28],
          [0.82, -0.62],
          [0.4, -0.62],
          [0.4, -0.02]
        ],
        0.12,
        (z, y) => (y < -0.4 ? 0.7 : 1)
      ),
      W,
      [0, 16.45, 0]
    );
    for (const y of [16.32, 16.18]) add(r, blob(0.42, 0.06, 0.1, { b: 0.02 }), rb, [0, y, 0.98]);
    EYEO = add(
      r,
      two(
        [blob(0.52, 0.17, 0.1, { b: 0.04 }), -0.36, 16.62, 0.93, 0.16, -0.15],
        [blob(0.52, 0.17, 0.1, { b: 0.04 }), 0.36, 16.62, 0.93, -0.16, 0.15]
      ),
      lit('#7ff5ff')
    );
    add(r, blob(0.3, 0.26, 1.3, { b: 0.06 }), K, [0, 17.48, -0.2]);
    /* 刃アンテナ: 右のこめかみから1枚だけ、斜め後ろへ */
    add(
      r,
      wedge(
        0.1,
        [
          [0.35, 0.0],
          [0.3, 0.3],
          [-1.25, 1.05],
          [-1.6, 1.05],
          [-0.45, 0.05]
        ],
        0.03
      ),
      O,
      [0.86, 16.95, 0],
      [0, 0, -0.16]
    );
    add(
      r,
      wedge(
        0.08,
        [
          [0.25, 0.0],
          [0.3, 0.22],
          [-0.35, 0.75],
          [-0.5, 0.75],
          [-0.2, 0.05]
        ],
        0.02
      ),
      O,
      [-0.88, 16.85, 0],
      [0, 0, 0.2]
    );
    /* 腕 */
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 3.3, 14.6, 0],
        E = [s * 4.0, 11.45, -0.25],
        W2 = [s * 4.1, 8.55, 0.65];
      add(r, cyl(0.75, 0.75, 1.5, 'x'), dk, [s * 3.15, 14.6, 0]);
      /* 肩: 横へ張り出す大きな箱。上は平ら、下を斜めに落とす */
      add(
        r,
        wedge(
          2.35,
          [
            [1.35, -1.05],
            [1.7, -0.25],
            [1.55, 0.95],
            [1.0, 1.3],
            [-1.0, 1.3],
            [-1.55, 0.95],
            [-1.7, -0.25],
            [-1.35, -1.05]
          ],
          0.24,
          (z, y) => (y < -0.6 ? 0.8 : 1)
        ),
        W,
        [s * 4.15, 14.95, 0],
        [0, 0, s * 0.05]
      );
      add(
        r,
        wedge(
          0.34,
          [
            [1.0, -0.75],
            [1.3, 0.0],
            [1.0, 0.8],
            [-1.0, 0.8],
            [-1.3, 0.0],
            [-1.0, -0.75]
          ],
          0.1
        ),
        K,
        [s * 5.4, 14.95, 0],
        [0, 0, s * 0.05]
      );
      for (let i = 0; i < 3; i++) add(r, blob(1.0, 0.12, 0.12, { b: 0.03 }), rb, [s * 4.2, 15.45 - i * 0.28, 1.62]);
      add(r, blob(1.7, 0.2, 2.3, { b: 0.05 }), O, [s * 4.1, 13.82, 0]);
      let o = seg(r, Sh, E, blob(1.0, 3.5, 1.1), dk);
      add(o, blob(1.35, 1.4, 1.45, { b: 0.16 }), W, [s * 0.04, -0.75, 0]);
      joint(r, E, 0.62, 1.45, '#d98a3c');
      o = seg(r, E, W2, blob(1.0, 3.1, 1.1), dk);
      add(
        o,
        wedge(
          1.8,
          [
            [0.95, 1.25],
            [1.15, 0.4],
            [1.2, -1.3],
            [-1.1, -1.3],
            [-1.25, 0.2],
            [-0.9, 1.3]
          ],
          0.2,
          (z, y) => (y > 0.8 ? 0.84 : 1)
        ),
        W
      );
      add(
        o,
        wedge(
          0.3,
          [
            [0.75, 0.9],
            [0.95, -1.0],
            [-0.85, -1.0],
            [-0.95, 0.7]
          ],
          0.08
        ),
        K,
        [s * 0.95, -0.05, 0]
      );
      add(o, blob(1.5, 0.26, 1.9, { b: 0.06 }), dk, [0, -1.38, 0]);
      fist(r, s, E, W2, 1.0);
    }
    tagAll(r);
    return {
      r,
      H: [1.5, 10.3, 0],
      N: [2.05, 6.25, 0.75],
      A: [2.6, 1.5, -0.3],
      W: 11.3,
      K: 15.75,
      Sh: [3.3, 14.6, 0],
      E: [4.0, 11.45, -0.25],
      w: [4.1, 8.55, 0.65]
    };
  };
  /* ===== 重歩兵: 低い頭、太い胴、丸太のような脚。右肩はトゲ、左肩は盾 ===== */
  B.grunt = P => {
    EK = 0.3;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      Y = M('#e0a62e', 0, 0, false),
      bolt = (p, x, y, z, ax = 'z', q = 0.15) => add(p, cyl(q, q, 0.14, ax, 8), st, [x, y, z]);
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.95, 9.6, 0],
        N = [s * 2.7, 5.75, 0.7],
        A = [s * 3.1, 1.6, -0.3];
      add(r, cyl(1.25, 1.25, 1.9, 'x', 16), dk, H);
      let o = seg(r, H, N, blob(1.6, 3.8, 1.7), dk);
      add(
        o,
        wedge(
          2.6,
          [
            [1.4, 1.7],
            [1.7, 0.6],
            [1.55, -1.35],
            [-1.35, -1.35],
            [-1.65, 0.4],
            [-1.2, 1.8]
          ],
          0.36
        ),
        K,
        [s * 0.2, 0, 0.05]
      );
      joint(r, N, 1.0, 2.3, '#e0a62e');
      add(
        r,
        wedge(
          2.1,
          [
            [0.7, -1.05],
            [1.6, -0.7],
            [1.75, 0.6],
            [1.1, 1.3],
            [0.3, 1.0],
            [0.3, -0.9]
          ],
          0.24
        ),
        W,
        [N[0], N[1] + 0.05, N[2] + 0.25]
      );
      for (const q of S2) bolt(r, N[0] + q * 0.6, N[1] + 0.05, N[2] + 2.02);
      /* すね: 8角の太い筒。横に補助スラスター */
      o = seg(r, N, A, blob(1.6, 4.0, 1.7), dk);
      add(o, blob(3.1, 3.9, 3.4, { b: 0.7, top: 0.74, bot: 1.02 }), W, [0, -0.35, 0]);
      add(o, blob(3.25, 0.55, 3.55, { b: 0.2 }), K, [0, -1.95, 0]);
      add(o, blob(1.5, 1.9, 0.3, { b: 0.1, top: 0.8 }), K, [0, -0.4, 1.62], [-0.12, 0, 0]);
      for (let i = 0; i < 3; i++)
        add(o, blob(1.0, 0.14, 0.14, { b: 0.03 }), rb, [0, -0.0 - i * 0.34, 1.82], [-0.12, 0, 0]);
      add(o, blob(0.9, 2.0, 1.7, { b: 0.2, top: 0.8 }), K, [s * 1.6, -0.35, -0.2]);
      nozzle(o, [s * 1.65, -1.55, -0.3], 0.52, 1.0, [0.15, 0, s * 0.12]);
      nozzle(o, [0, -0.95, -1.95], 0.62, 1.1, [0.45, 0, 0]);
      /* 足: 鉄の塊 */
      add(r, cyl(0.95, 0.95, 2.2, 'x'), st, A);
      add(
        r,
        wedge(
          2.9,
          [
            [-2.0, 0.05],
            [-1.9, 1.1],
            [-0.5, 1.7],
            [1.3, 1.6],
            [3.0, 0.85],
            [3.2, 0.05]
          ],
          0.28
        ),
        K,
        [A[0], 0, 0.1]
      );
      add(r, blob(3.0, 0.3, 1.2, { b: 0.08 }), rb, [A[0], 0.2, 2.6]);
      for (const q of S2) bolt(r, A[0] + q * 0.9, 0.95, 2.75, 'z', 0.18);
    }
    tag('hips');
    add(r, blob(3.5, 1.7, 2.5), dk, [0, 9.7, 0]);
    add(
      r,
      wedge(
        1.7,
        [
          [1.4, 0.9],
          [1.75, 0.2],
          [1.4, -1.5],
          [0.7, -1.6],
          [0.4, 0.9]
        ],
        0.2,
        (z, y) => (y < -1 ? 0.75 : 1)
      ),
      W,
      [0, 9.7, 0.1]
    );
    for (const s of S2) {
      add(
        r,
        wedge(
          1.5,
          [
            [1.35, 0.7],
            [1.7, -0.2],
            [1.5, -1.3],
            [1.0, -1.3],
            [0.8, 0.6]
          ],
          0.16
        ),
        K,
        [s * 1.75, 9.8, 0.1],
        [-0.08, 0, s * 0.1]
      );
      add(
        r,
        wedge(
          0.6,
          [
            [1.2, 0.8],
            [1.45, -0.4],
            [1.1, -1.4],
            [-1.1, -1.4],
            [-1.45, -0.4],
            [-1.2, 0.8]
          ],
          0.16
        ),
        W,
        [s * 3.1, 9.8, 0],
        [0, 0, s * 0.18]
      );
    }
    add(
      r,
      wedge(
        3.0,
        [
          [-1.0, 0.7],
          [-1.7, -0.2],
          [-1.6, -1.4],
          [-1.1, -1.4],
          [-0.8, 0.5]
        ],
        0.16
      ),
      K,
      [0, 9.7, 0]
    );
    add(r, cyl(1.6, 1.75, 0.4, 'y', 16), st, [0, 10.7, 0]);
    tag('torso');
    add(r, blob(2.7, 1.5, 2.2, { top: 1.15 }), dk, [0, 11.45, 0]);
    /* 胴: 樽のように太い。前が斜めに張り出す */
    add(
      r,
      wedge(
        5.3,
        [
          [1.5, -1.9],
          [2.35, -0.9],
          [2.45, 0.6],
          [1.6, 1.7],
          [-1.4, 1.75],
          [-2.1, 0.8],
          [-1.9, -1.1],
          [-1.2, -1.9]
        ],
        0.5,
        (z, y) => (y < -1.4 ? 0.74 : 1)
      ),
      W,
      [0, 13.6, 0]
    );
    add(
      r,
      wedge(
        2.5,
        [
          [2.0, -1.5],
          [2.75, -0.8],
          [2.85, 0.4],
          [2.0, 1.35],
          [1.4, 1.1],
          [1.4, -1.4]
        ],
        0.24,
        (z, y) => (y < -1 ? 0.75 : 1)
      ),
      K,
      [0, 13.55, 0]
    );
    add(r, blob(1.4, 0.24, 0.16, { b: 0.05 }), Y, [0, 13.4, 2.86], [0.06, 0, 0]);
    for (const s of S2) {
      add(r, cyl(0.34, 0.34, 0.4, 'z', 12), dk, [s * 1.95, 14.0, 2.35]);
      add(r, new T.CircleGeometry(0.25, 14), lit('#fff0c8'), [s * 1.95, 14.0, 2.57]);
      for (let i = 0; i < 3; i++)
        add(r, blob(0.75, 0.13, 0.14, { b: 0.03 }), rb, [s * 1.95, 13.3 - i * 0.3, 2.36 - i * 0.14], [0.25, 0, 0]);
      /* 動力パイプ: 腹から脇腹を回って背中へ */
      hose(
        r,
        [
          [s * 0.9, 12.0, 2.0],
          [s * 2.1, 11.4, 2.0],
          [s * 2.95, 11.7, 0.4],
          [s * 2.4, 12.6, -1.7]
        ],
        0.32,
        K
      );
      for (const p of [
        [s * 1.5, 11.6, 2.08],
        [s * 2.65, 11.45, 1.2],
        [s * 2.85, 11.95, -0.4]
      ])
        add(r, cyl(0.42, 0.42, 0.3, 'y', 10), st, p, [0.4, 0, s * 0.6]);
    }
    add(r, blob(3.6, 0.6, 2.6, { b: 0.18 }), K, [0, 15.35, 0]);
    bkIn(r);
    /* 背中: 大きな箱と太い噴射口 */
    add(r, blob(3.4, 3.0, 1.6, { b: 0.25 }), K, [0, 13.9, -2.3]);
    for (const s of S2) {
      nozzle(r, [s * 0.95, 12.3, -2.6], 0.78, 1.3, [0.4, 0, 0]);
      add(r, cyl(0.4, 0.4, 1.2, 'y', 10), dk, [s * 1.1, 15.6, -2.3]);
    }
    bkOut(r, r);
    /* 頭: 首なしで胴に沈む。角ばった兜に、横へ動く1つ目の溝 */
    tag('head');
    add(r, cyl(1.0, 1.15, 0.35, 'y', 14), rb, [0, 15.65, 0.05]);
    add(
      r,
      wedge(
        2.0,
        [
          [1.05, -0.7],
          [1.2, -0.35],
          [-1.2, -0.3],
          [-1.35, -0.75]
        ],
        0.14
      ),
      W,
      [0, 16.4, 0.05]
    );
    add(r, blob(1.8, 0.62, 1.95, { b: 0.14 }), rb, [0, 16.2, 0.05]);
    add(
      r,
      wedge(
        2.15,
        [
          [1.4, -0.12],
          [1.2, 0.3],
          [0.4, 0.78],
          [-0.8, 0.78],
          [-1.45, 0.3],
          [-1.5, -0.95],
          [-0.75, -0.95],
          [-0.55, -0.1]
        ],
        0.24,
        (z, y) => (y > 0.6 ? 0.78 : 1)
      ),
      W,
      [0, 16.55, 0.05]
    );
    for (const s of S2) {
      add(
        r,
        wedge(
          0.32,
          [
            [0.9, 0.0],
            [0.9, -0.85],
            [-0.2, -1.0],
            [-0.9, -0.6],
            [-0.7, 0.1]
          ],
          0.08
        ),
        K,
        [s * 1.05, 16.5, 0.05]
      );
      add(r, cyl(0.26, 0.26, 0.24, 'x', 8), st, [s * 1.2, 16.2, -0.35]);
    }
    add(r, blob(1.0, 0.34, 0.3, { b: 0.08 }), W, [0, 15.82, 1.12]);
    EYEO = lens(r, [0.28, 16.22, 0.92], 0.23, '#ff7a4a');
    EYEO.parent.userData.slide = 1;
    add(
      r,
      wedge(
        0.26,
        [
          [0.95, 0.55],
          [0.5, 1.05],
          [-0.7, 1.08],
          [-0.9, 0.7]
        ],
        0.06
      ),
      K,
      [0, 16.4, 0.05]
    );
    /* 腕: 右はトゲ付きの肩、左は盾を固定した肩 */
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 3.5, 14.0, 0],
        E = [s * 4.4, 10.7, -0.25],
        W2 = [s * 4.5, 7.6, 0.8];
      add(r, cyl(0.95, 0.95, 1.8, 'x'), dk, [s * 3.4, 14.0, 0]);
      if (s < 0) {
        add(
          r,
          wedge(
            2.5,
            [
              [1.3, -1.2],
              [1.8, -0.3],
              [1.6, 1.0],
              [0.8, 1.6],
              [-0.8, 1.6],
              [-1.6, 1.0],
              [-1.8, -0.3],
              [-1.3, -1.2]
            ],
            0.5,
            (z, y) => (y < -0.8 ? 0.82 : 1)
          ),
          K,
          [-4.5, 14.35, 0],
          [0, 0, -0.04]
        );
        /* 突進用の爪: 外へ突き出す分厚いくさびを2段 */
        for (const [y, l, w] of [
          [14.95, 2.0, 2.2],
          [13.95, 1.45, 1.8]
        ]) {
          const g = new T.Group();
          g.position.set(-5.5, y, 0);
          g.rotation.y = -PI / 2;
          r.add(g);
          add(
            g,
            wedge(
              w,
              [
                [-0.2, 0.42],
                [0.5, 0.45],
                [l, -0.12],
                [l, -0.3],
                [0.5, -0.42],
                [-0.2, -0.42]
              ],
              0.08,
              (z, q) => (z > 1 ? 0.55 : 1)
            ),
            Y
          );
          add(g, blob(w + 0.2, 1.0, 0.5, { b: 0.1 }), dk, [0, 0, 0.05]);
        }
        add(
          r,
          wedge(
            1.5,
            [
              [1.2, 0.0],
              [1.0, 0.45],
              [-1.0, 0.45],
              [-1.2, 0.0]
            ],
            0.12
          ),
          W,
          [-4.4, 15.9, 0],
          [0, 0, 0.1]
        );
      } else {
        add(r, blob(2.0, 2.2, 2.5, { b: 0.3 }), W, [4.35, 14.3, 0]);
        const g = new T.Group();
        g.position.set(5.75, 13.6, 0);
        g.rotation.z = 0.08;
        r.add(g);
        add(
          g,
          wedge(
            0.62,
            [
              [1.3, 2.5],
              [2.0, 1.7],
              [1.9, -1.9],
              [1.1, -2.9],
              [-1.1, -2.9],
              [-1.9, -1.9],
              [-2.0, 1.7],
              [-1.3, 2.5]
            ],
            0.18
          ),
          W
        );
        add(
          g,
          wedge(
            0.3,
            [
              [0.8, 1.7],
              [1.3, 1.1],
              [1.2, -1.3],
              [0.6, -2.0],
              [-0.6, -2.0],
              [-1.2, -1.3],
              [-1.3, 1.1],
              [-0.8, 1.7]
            ],
            0.08
          ),
          K,
          [0.42, 0, 0]
        );
        add(g, blob(0.7, 0.7, 1.0), dk, [-0.55, 0.6, 0]);
        for (const y of [1.9, -2.2]) for (const z of [-0.8, 0.8]) bolt(g, 0.36, y, z, 'x', 0.18);
        label(g, '盾-3', P[1], 1.5, [0.34, 2.0, 0], [0, PI / 2, 0]);
      }
      let o = seg(r, Sh, E, blob(1.4, 3.6, 1.5), dk);
      add(o, blob(1.75, 1.5, 1.85, { b: 0.25 }), W, [s * 0.05, -0.85, 0]);
      joint(r, E, 0.82, 1.9, '#e0a62e');
      o = seg(r, E, W2, blob(1.3, 3.3, 1.4), dk);
      add(o, blob(2.35, 2.8, 2.4, { b: 0.45, top: 0.82 }), W, [0, -0.05, 0]);
      add(o, blob(2.5, 0.5, 2.55, { b: 0.16 }), K, [0, -1.2, 0]);
      add(o, blob(0.3, 1.3, 1.2, { b: 0.08 }), K, [s * 1.1, 0.1, 0]);
      add(o, cyl(0.8, 0.8, 0.35, 'y', 12), st, [0, -1.55, 0]);
      fist(r, s, E, W2, 1.25);
    }
    tagAll(r);
    return {
      r,
      H: [1.95, 9.6, 0],
      N: [2.7, 5.75, 0.7],
      A: [3.1, 1.6, -0.3],
      W: 10.8,
      K: 15.6,
      Sh: [3.5, 14.0, 0],
      E: [4.4, 10.7, -0.25],
      w: [4.5, 7.6, 0.8]
    };
  };
  /* ===== 新しい5体。横から見た輪郭(wedge)を重ねて組む。q()=部品を1つ置く ===== */
  const q = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => add(p, g, m, [x, y, z], [rx, ry, rz]),
    /* 低い段数の丸い塊。面が見えるくらいに角を残す */
    orb = (a, b, c, n = 14, k = 9) => skinG(new T.SphereGeometry(1, n, k).scale(a, b, c)),
    lite = c => M(c, 0, 0, false),
    grill = (p, x, y, z, w, n, st0 = 0.28, rx = 0, m = rb) => {
      for (let i = 0; i < n; i++) q(p, blob(w, st0 * 0.45, 0.16, { b: 0.03 }), m, x, y - i * st0, z, rx);
    };
  /* 疾刃: 細身。刃のような薄い装甲を羽のように重ねる */
  B.edge = P => {
    EK = 0.3;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      O = lite('#d9a63c');
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.35, 10.5, 0],
        N = [s * 1.8, 6.4, 0.85],
        A = [s * 2.25, 1.55, -0.45];
      q(r, cyl(0.85, 0.85, 1.4, 'x', 14), dk, ...H);
      let o = seg(r, H, N, blob(0.95, 4.1, 1.05), dk);
      q(
        o,
        wedge(
          1.45,
          [
            [0.95, 1.7],
            [1.2, 0.7],
            [0.75, -1.5],
            [-0.6, -1.5],
            [-1.1, 0.4],
            [-0.85, 1.7]
          ],
          0.2,
          (z, y) => (y < -0.6 ? 0.78 : 1)
        ),
        W,
        s * 0.08
      );
      q(
        o,
        wedge(
          0.16,
          [
            [0.55, 1.3],
            [0.85, 0.3],
            [0.2, -1.9],
            [-0.75, 0.2],
            [-0.55, 1.3]
          ],
          0.05
        ),
        K,
        s * 0.86
      );
      joint(r, N, 0.62, 1.4, '#d9a63c');
      q(
        r,
        wedge(
          1.05,
          [
            [0.5, -1.4],
            [1.15, -0.6],
            [1.35, 0.5],
            [0.75, 2.35],
            [0.3, 1.5],
            [0.1, -0.9]
          ],
          0.16,
          (z, y) => (y > 1 ? 0.45 : 1)
        ),
        W,
        N[0],
        N[1],
        N[2] + 0.15
      );
      q(
        r,
        wedge(
          0.35,
          [
            [1.0, -0.9],
            [1.5, 0.3],
            [1.0, 1.5],
            [0.8, 0.2]
          ],
          0.08
        ),
        O,
        N[0],
        N[1] + 0.1,
        N[2] + 0.12
      );
      o = seg(r, N, A, blob(0.8, 4.7, 0.9), dk);
      q(
        o,
        wedge(
          1.5,
          [
            [0.75, 1.5],
            [1.15, 0.2],
            [0.85, -2.2],
            [-0.5, -2.2],
            [-1.35, -0.6],
            [-1.9, 1.0],
            [-1.0, 1.55]
          ],
          0.22,
          (z, y) => (y < -1 ? 0.72 : z < -1.2 ? 0.7 : 1)
        ),
        W
      );
      /* ふくらはぎの刃。後ろ上へ流れる */
      q(
        o,
        wedge(
          0.18,
          [
            [-0.4, -1.6],
            [-1.0, -0.9],
            [-3.1, 2.1],
            [-2.6, 2.1],
            [-0.6, 0.9]
          ],
          0.05
        ),
        K,
        s * 0.72,
        0,
        0,
        0,
        s * 0.08
      );
      q(
        o,
        wedge(
          0.55,
          [
            [1.0, 0.5],
            [1.3, -0.3],
            [1.05, -2.0],
            [0.8, -2.0],
            [0.8, 0.4]
          ],
          0.1
        ),
        K,
        0,
        0,
        0.05
      );
      nozzle(o, [0, -0.35, -1.55], 0.4, 0.9, [0.6, 0, 0]);
      q(r, cyl(0.55, 0.55, 1.35, 'x'), st, ...A);
      q(
        r,
        wedge(
          1.5,
          [
            [-0.5, 0.1],
            [-0.5, 1.2],
            [0.5, 1.75],
            [1.5, 1.1],
            [3.7, 0.35],
            [3.8, 0.08]
          ],
          0.15,
          z => (z > 2 ? 0.55 : 1)
        ),
        W,
        A[0],
        0,
        0
      );
      q(
        r,
        wedge(
          0.5,
          [
            [0.7, 1.5],
            [1.6, 1.25],
            [3.0, 0.66],
            [1.4, 0.9]
          ],
          0.08
        ),
        K,
        A[0],
        0.1,
        0
      );
      q(
        r,
        wedge(
          0.7,
          [
            [0.0, 0.08],
            [0.0, 1.1],
            [-0.9, 1.7],
            [-2.1, 0.5],
            [-1.9, 0.08]
          ],
          0.12
        ),
        K,
        A[0],
        0,
        -0.3
      );
    }
    tag('hips');
    q(r, blob(2.0, 1.3, 1.6), dk, 0, 10.6, 0);
    q(
      r,
      wedge(
        0.95,
        [
          [0.95, 0.8],
          [1.6, 0.1],
          [0.95, -2.1],
          [0.5, -1.0],
          [0.3, 0.8]
        ],
        0.14,
        (z, y) => (y < -1 ? 0.5 : 1)
      ),
      W,
      0,
      10.6,
      0
    );
    q(r, orb(0.24, 0.24, 0.16, 10, 6), O, 0, 10.75, 1.45);
    for (const s of S2) {
      q(
        r,
        wedge(
          1.05,
          [
            [0.85, 0.6],
            [1.25, -0.1],
            [0.75, -1.9],
            [0.55, -1.9],
            [0.5, 0.5]
          ],
          0.1,
          (z, y) => (y < -1 ? 0.45 : 1)
        ),
        W,
        s * 1.08,
        10.55,
        0.2,
        -0.12,
        0,
        s * 0.12
      );
      /* 腰の両脇の長い刃 */
      q(
        r,
        wedge(
          0.24,
          [
            [0.8, 0.9],
            [1.0, 0.0],
            [-0.6, -2.4],
            [-2.6, -4.1],
            [-1.6, -1.2],
            [-0.7, 0.9]
          ],
          0.07
        ),
        W,
        s * 2.05,
        10.5,
        -0.1,
        0,
        s * -0.12,
        s * 0.2
      );
      q(
        r,
        wedge(
          0.12,
          [
            [0.4, 0.4],
            [0.5, -0.2],
            [-0.7, -1.9],
            [-1.5, -2.6],
            [-0.9, -0.8],
            [-0.4, 0.4]
          ],
          0.03
        ),
        K,
        s * 2.24,
        10.45,
        -0.05,
        0,
        s * -0.12,
        s * 0.2
      );
    }
    q(r, cyl(0.8, 0.95, 0.35, 'y', 14), st, 0, 11.35, 0);
    tag('torso');
    q(r, blob(1.35, 1.7, 1.2, { top: 1.15 }), dk, 0, 12.1, 0);
    q(
      r,
      wedge(
        0.9,
        [
          [0.6, 0.8],
          [0.95, 0.1],
          [0.7, -0.8],
          [0.3, -0.8],
          [0.3, 0.8]
        ],
        0.1
      ),
      O,
      0,
      12.05,
      0
    );
    /* 胸: 船の舳先のように中央がとがる */
    q(
      r,
      wedge(
        3.5,
        [
          [0.9, -1.4],
          [1.5, -0.4],
          [1.55, 0.6],
          [0.95, 1.2],
          [-1.1, 1.25],
          [-1.35, 0.3],
          [-0.8, -1.4]
        ],
        0.28,
        (z, y) => (y < -1 ? 0.42 : y < 0 ? 0.8 : 1)
      ),
      K,
      0,
      14.15,
      0
    );
    q(
      r,
      wedge(
        1.0,
        [
          [1.1, -1.7],
          [2.35, -0.1],
          [2.1, 0.7],
          [1.0, 1.35],
          [0.7, 0.3]
        ],
        0.16,
        (z, y) => (z > 1.9 ? 0.35 : y < -1 ? 0.5 : 1)
      ),
      W,
      0,
      14.1,
      0
    );
    for (const s of S2) {
      q(
        r,
        wedge(
          1.35,
          [
            [1.25, -0.5],
            [1.75, 0.35],
            [1.35, 1.05],
            [0.6, 1.2],
            [0.6, -0.4]
          ],
          0.14,
          (z, y) => (y < 0 ? 0.6 : 1)
        ),
        W,
        s * 1.12,
        14.2,
        0.05,
        0,
        s * 0.3,
        s * 0.06
      );
      q(r, blob(0.75, 0.16, 0.2, { b: 0.04 }), lit('#ffd27a'), s * 1.12, 14.0, 1.75, 0.1, s * 0.3, s * 0.3);
      /* 襟から立つ小さな翼 */
      q(
        r,
        wedge(
          0.16,
          [
            [0.7, 0.0],
            [0.5, 0.6],
            [-1.2, 1.55],
            [-1.0, 0.0]
          ],
          0.05
        ),
        W,
        s * 1.25,
        15.3,
        0,
        0,
        0,
        s * -0.4
      );
      bkIn(r);
      /* 背中の長い安定翼 */
      q(
        r,
        wedge(
          0.22,
          [
            [0.3, 0.9],
            [0.1, -0.6],
            [-1.3, -4.6],
            [-2.1, -5.4],
            [-1.9, -2.0],
            [-0.9, 0.9]
          ],
          0.06
        ),
        W,
        s * 1.35,
        14.3,
        -1.5,
        0,
        s * 0.3,
        s * 0.3
      );
      q(
        r,
        wedge(
          0.28,
          [
            [0.1, 0.5],
            [0.0, -0.4],
            [-1.0, -3.0],
            [-1.2, -1.2],
            [-0.6, 0.5]
          ],
          0.05
        ),
        K,
        s * 1.35,
        14.25,
        -1.55,
        0,
        s * 0.3,
        s * 0.3
      );
      nozzle(r, [s * 0.62, 13.0, -1.75], 0.42, 0.95, [0.45, 0, 0]);
      bkOut(r, r);
    }
    bkIn(r);
    q(r, blob(1.7, 2.1, 0.9), dk, 0, 14.2, -1.45);
    bkOut(r, r);
    q(r, blob(1.3, 0.5, 1.2, { top: 0.8 }), dk, 0, 15.5, 0);
    tag('head');
    q(r, cyl(0.38, 0.46, 0.4, 'y', 12), rb, 0, 15.85, 0);
    q(
      r,
      wedge(
        1.05,
        [
          [0.85, -0.45],
          [0.95, 0.2],
          [0.5, 0.55],
          [-0.8, 0.5],
          [-0.75, -0.4]
        ],
        0.1
      ),
      dk,
      0,
      16.5,
      0
    );
    q(
      r,
      wedge(
        1.28,
        [
          [1.25, 0.22],
          [0.75, 0.72],
          [-0.3, 0.98],
          [-1.5, 0.75],
          [-1.25, -0.1],
          [-0.35, -0.25],
          [-0.2, 0.2]
        ],
        0.14,
        z => (z > 0.9 ? 0.4 : 1)
      ),
      W,
      0,
      16.5,
      0
    );
    q(
      r,
      wedge(
        0.7,
        [
          [0.95, -0.05],
          [1.2, -0.3],
          [0.75, -0.8],
          [0.3, -0.6],
          [0.35, -0.05]
        ],
        0.1,
        (z, y) => (y < -0.5 ? 0.5 : 1)
      ),
      W,
      0,
      16.45,
      0
    );
    EYEO = q(
      r,
      wedge(
        1.12,
        [
          [0.98, -0.06],
          [1.16, 0.0],
          [1.02, 0.13],
          [0.3, 0.2],
          [0.3, 0.02]
        ],
        0.03,
        z => (z > 1.05 ? 0.3 : 1)
      ),
      lit('#7ff5ff'),
      0,
      16.56,
      0
    );
    for (const s of S2) {
      q(
        r,
        wedge(
          0.12,
          [
            [0.45, -0.2],
            [0.3, 0.25],
            [-1.9, 1.15],
            [-2.2, 1.1],
            [-0.6, -0.2]
          ],
          0.03
        ),
        K,
        s * 0.7,
        16.6,
        0,
        0,
        s * -0.1,
        s * -0.14
      );
      q(
        r,
        wedge(
          0.16,
          [
            [0.75, 0.0],
            [0.5, -0.65],
            [-0.2, -0.45],
            [-0.3, 0.1]
          ],
          0.04
        ),
        W,
        s * 0.62,
        16.5,
        0
      );
    }
    q(
      r,
      wedge(
        0.12,
        [
          [1.25, 0.25],
          [0.9, 0.95],
          [-0.7, 1.35],
          [-0.2, 0.9]
        ],
        0.03
      ),
      O,
      0,
      16.5,
      0
    );
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 2.75, 14.55, 0],
        E = [s * 3.4, 11.5, -0.3],
        W2 = [s * 3.55, 8.65, 0.6];
      q(r, cyl(0.6, 0.6, 1.3, 'x'), dk, s * 2.6, 14.55, 0);
      /* 肩: 3枚の羽根を重ねる */
      for (let i = 0; i < 3; i++)
        q(
          r,
          wedge(
            0.3,
            [
              [1.0 - i * 0.1, 0.9],
              [1.3 - i * 0.12, 0.1],
              [0.3, -2.0 - i * 0.35],
              [-1.0 - i * 0.2, -1.5 - i * 0.3],
              [-1.35, 0.2],
              [-0.9, 0.9]
            ],
            0.08
          ),
          i === 1 ? K : W,
          s * (3.35 + i * 0.32),
          14.95 - i * 0.1,
          0,
          0,
          0,
          s * (0.62 - i * 0.2)
        );
      q(
        r,
        wedge(
          1.5,
          [
            [1.0, -0.2],
            [0.8, 0.5],
            [-0.8, 0.5],
            [-1.0, -0.2]
          ],
          0.14
        ),
        W,
        s * 3.1,
        15.3,
        0,
        0,
        0,
        s * -0.12
      );
      let o = seg(r, Sh, E, blob(0.8, 3.4, 0.9), dk);
      q(o, blob(1.0, 1.2, 1.1, { b: 0.14 }), W, s * 0.03, -0.75, 0);
      joint(r, E, 0.5, 1.2, '#d9a63c');
      o = seg(r, E, W2, blob(0.75, 3.0, 0.85), dk);
      q(
        o,
        wedge(
          1.2,
          [
            [0.75, 1.1],
            [0.95, 0.2],
            [0.85, -1.3],
            [-0.75, -1.3],
            [-0.95, 0.4],
            [-0.6, 1.2]
          ],
          0.16
        ),
        W
      );
      q(
        o,
        wedge(
          0.2,
          [
            [0.45, -1.5],
            [0.55, 0.6],
            [-1.2, 3.0],
            [-1.6, 2.9],
            [-0.7, 0.0],
            [-0.5, -1.5]
          ],
          0.05
        ),
        K,
        s * 0.72
      );
      fist(r, s, E, W2, 0.88);
    }
    tagAll(r);
    return {
      r,
      H: [1.35, 10.5, 0],
      N: [1.8, 6.4, 0.85],
      A: [2.25, 1.55, -0.45],
      W: 11.4,
      K: 15.75,
      Sh: [2.75, 14.55, 0],
      E: [3.4, 11.5, -0.3],
      w: [3.55, 8.65, 0.6]
    };
  };
  /* 現場番: 街で働く作業機。大きな風防、保護枠、前照灯、しま模様 */
  B.patrol = P => {
    EK = 0.5;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      Y = lite('#f0b429');
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.65, 10.0, 0],
        N = [s * 2.2, 6.1, 0.65],
        A = [s * 2.7, 1.6, -0.25];
      q(r, cyl(1.0, 1.0, 1.6, 'x', 16), dk, ...H);
      let o = seg(r, H, N, blob(1.3, 3.9, 1.4), dk);
      q(o, blob(1.95, 2.6, 2.1, { bot: 0.84, b: 0.24 }), W, s * 0.12, 0.1, 0.05);
      for (let i = 0; i < 3; i++) q(o, cyl(0.86, 0.86, 0.16, 'y', 14), rb, 0, -1.45 - i * 0.22, 0);
      /* 腿の横の道具箱 */
      q(o, blob(0.6, 1.7, 1.3, { b: 0.1 }), s > 0 ? K : Y, s * 1.35, 0.1, 0);
      q(o, blob(0.14, 0.2, 0.7, { b: 0.04 }), st, s * 1.7, 0.45, 0);
      joint(r, N, 0.82, 1.8, '#f0b429');
      q(r, blob(1.65, 1.6, 0.75, { b: 0.2, top: 0.85 }), K, N[0], N[1] + 0.15, N[2] + 0.95, -0.06);
      for (const y of [-0.3, 0.1, 0.5]) q(r, blob(1.2, 0.14, 0.14, { b: 0.03 }), rb, N[0], N[1] + y, N[2] + 1.36);
      o = seg(r, N, A, blob(1.3, 4.4, 1.4), dk);
      q(o, blob(2.3, 3.0, 2.5, { top: 0.78, b: 0.26 }), W, 0, -0.35, -0.05);
      q(o, blob(2.42, 0.6, 2.62, { b: 0.1 }), K, 0, -1.25, -0.05);
      q(o, blob(1.1, 1.3, 0.2, { b: 0.06 }), Y, 0, 0.15, 1.12, 0.1);
      piston(r, [A[0] - s * 0.55, 5.1, -1.35], [A[0] - s * 0.55, 2.2, -1.5], 0.2);
      q(r, cyl(0.75, 0.75, 1.9, 'x'), st, ...A);
      /* 足: 作業靴。先に鉄板、裏にゴム */
      q(r, blob(2.45, 0.42, 4.6, { b: 0.1 }), rb, A[0], 0.22, 0.45);
      q(
        r,
        wedge(
          2.3,
          [
            [-1.75, 0.4],
            [-1.6, 1.3],
            [-0.4, 1.75],
            [0.7, 1.7],
            [1.7, 1.25],
            [2.6, 1.05],
            [2.75, 0.4]
          ],
          0.2
        ),
        W,
        A[0],
        0,
        0
      );
      q(
        r,
        wedge(
          2.38,
          [
            [1.75, 0.42],
            [1.75, 1.2],
            [2.55, 1.12],
            [2.85, 0.42]
          ],
          0.12
        ),
        st,
        A[0],
        0,
        0
      );
    }
    tag('hips');
    q(r, blob(3.0, 1.5, 2.1), dk, 0, 10.2, 0);
    q(r, blob(3.7, 0.7, 2.6, { b: 0.14 }), K, 0, 10.75, 0);
    q(r, blob(1.15, 1.7, 0.7, { bot: 0.8, b: 0.14 }), W, 0, 9.85, 1.15);
    for (const s of S2) {
      q(r, blob(1.35, 1.4, 0.4, { b: 0.1, bot: 0.9 }), W, s * 1.4, 9.9, 1.35, -0.1, 0, s * 0.06);
      q(r, blob(0.7, 0.8, 1.0, { b: 0.1 }), dk, s * 2.05, 10.65, 0.1);
    }
    q(r, blob(2.4, 1.3, 0.5, { b: 0.1 }), W, 0, 9.95, -1.2, 0.12);
    q(r, cyl(1.25, 1.35, 0.4, 'y', 16), st, 0, 11.05, 0);
    tag('torso');
    for (let i = 0; i < 4; i++) q(r, cyl(1.3, 1.3, 0.26, 'y', 16), i % 2 ? dk : rb, 0, 11.4 + i * 0.27, 0);
    q(
      r,
      wedge(
        4.6,
        [
          [1.3, -1.2],
          [1.9, -0.5],
          [1.75, 0.3],
          [0.9, 1.55],
          [-1.5, 1.6],
          [-1.75, 0.6],
          [-1.6, -1.2]
        ],
        0.36,
        (z, y) => (y < -0.9 ? 0.72 : 1)
      ),
      W,
      0,
      13.7,
      0
    );
    /* 風防。ガラスの奥に座席の影 */
    q(
      r,
      wedge(
        2.5,
        [
          [1.7, -0.1],
          [2.0, 0.05],
          [1.2, 1.35],
          [0.8, 1.45],
          [0.9, -0.1]
        ],
        0.12,
        (z, y) => (y > 1 ? 0.82 : 1)
      ),
      gl,
      0,
      13.85,
      0
    );
    for (const s of S2) {
      q(r, blob(0.18, 1.9, 0.18, { b: 0.04 }), K, s * 1.3, 14.5, 1.62, -0.56, 0, s * 0.1);
      q(r, blob(0.18, 1.9, 0.18, { b: 0.04 }), K, s * 0.42, 14.5, 1.66, -0.56, 0, s * 0.03);
      /* 前照灯 */
      q(r, cyl(0.5, 0.5, 0.5, 'z', 16), dk, s * 1.75, 13.1, 1.75);
      q(r, new T.CircleGeometry(0.38, 18), lit('#fff3cf'), s * 1.75, 13.1, 2.02);
      q(r, new T.TorusGeometry(0.46, 0.06, 6, 18), st, s * 1.75, 13.1, 2.01);
      /* 保護枠 */
      hose(
        r,
        [
          [s * 2.25, 12.7, 1.2],
          [s * 2.5, 13.8, 1.7],
          [s * 2.0, 15.6, 0.9],
          [s * 1.6, 15.75, -1.1]
        ],
        0.13,
        Y
      );
      q(r, blob(0.9, 2.2, 1.2, { b: 0.12 }), dk, s * 1.5, 14.0, -1.9);
      bkIn(r);
      nozzle(r, [s * 1.5, 12.75, -2.0], 0.5, 1.0, [0.35, 0, 0]);
      bkOut(r, r);
    }
    q(r, blob(3.4, 0.5, 0.36, { b: 0.08 }), Y, 0, 12.85, 1.78, 0.3);
    for (let i = -3; i < 4; i++) q(r, blob(0.2, 0.52, 0.1, { b: 0.02 }), rb, i * 0.46, 12.85, 1.96, 0.3, 0, 0.5);
    bkIn(r);
    /* 背中の巻き上げ機 */
    q(r, cyl(0.7, 0.7, 1.7, 'x', 16), Y, 0, 14.4, -2.1);
    for (const x of [-0.5, -0.25, 0, 0.25, 0.5])
      q(r, new T.TorusGeometry(0.72, 0.06, 6, 18), rb, x, 14.4, -2.1, 0, PI / 2);
    label(r, '作業中', '#20262e', 1.9, [0, 15.05, -1.95], [0, PI, 0]);
    bkOut(r, r);
    q(r, blob(2.0, 0.4, 1.6, { top: 0.9, b: 0.1 }), dk, 0, 15.4, -0.2);
    tag('head');
    q(r, cyl(0.5, 0.55, 0.35, 'y', 14), rb, 0, 15.75, -0.1);
    q(r, blob(1.6, 1.15, 1.75, { b: 0.26, top: 0.86 }), W, 0, 16.45, -0.1);
    q(r, blob(1.66, 0.42, 1.2, { b: 0.1 }), gl, 0, 16.5, 0.28);
    q(r, blob(1.3, 0.3, 0.5, { b: 0.08 }), K, 0, 16.05, 0.65);
    grill(r, 0, 16.12, 0.92, 0.8, 2, 0.14);
    EYEO = lens(r, [0.36, 16.5, 0.82], 0.24, '#ffe08a');
    q(r, cyl(0.12, 0.12, 0.14, 'z', 10), lit('#ff6a4a'), -0.4, 16.5, 0.9);
    /* 回転灯は頭の上に1つだけ */
    q(r, cyl(0.36, 0.42, 0.14, 'y', 14), dk, 0, 17.08, -0.25);
    q(r, cyl(0.26, 0.32, 0.4, 'y', 14), lit('#ffb02e'), 0, 17.32, -0.25);
    q(r, cyl(0.04, 0.05, 1.7, 'y', 6), rb, -0.85, 17.3, -0.5, -0.15);
    for (const s of S2) q(r, cyl(0.34, 0.34, 0.25, 'x', 12), K, s * 0.88, 16.45, -0.2);
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 3.15, 14.25, 0],
        E = [s * 3.8, 11.1, -0.25],
        W2 = [s * 3.95, 8.2, 0.65];
      q(r, cyl(0.8, 0.8, 1.5, 'x'), dk, s * 3.0, 14.25, 0);
      /* 肩: 丸みのある泥よけの形 */
      q(
        r,
        wedge(
          1.9,
          [
            [1.45, -0.7],
            [1.75, 0.2],
            [1.2, 1.15],
            [0.4, 1.5],
            [-0.5, 1.5],
            [-1.25, 1.15],
            [-1.75, 0.2],
            [-1.45, -0.7]
          ],
          0.26
        ),
        s > 0 ? W : K,
        s * 3.95,
        14.4,
        0,
        0,
        0,
        s * 0.04
      );
      q(
        r,
        wedge(
          0.3,
          [
            [1.0, -0.4],
            [1.25, 0.2],
            [0.8, 0.85],
            [-0.8, 0.85],
            [-1.25, 0.2],
            [-1.0, -0.4]
          ],
          0.08
        ),
        s > 0 ? K : W,
        s * 4.92,
        14.4,
        0
      );
      label(r, s > 0 ? '05' : '工', s > 0 ? '#f4f1e6' : '#20262e', 1.3, [s * 5.09, 14.65, 0], [0, (s * PI) / 2, 0]);
      let o = seg(r, Sh, E, blob(1.0, 3.6, 1.1), dk);
      for (let i = 0; i < 4; i++) q(o, cyl(0.72, 0.72, 0.18, 'y', 12), rb, 0, 0.35 - i * 0.24, 0);
      q(o, blob(1.35, 1.0, 1.45, { b: 0.18 }), W, 0, -0.95, 0);
      joint(r, E, 0.62, 1.5, '#f0b429');
      o = seg(r, E, W2, blob(1.0, 3.1, 1.1), dk);
      q(o, blob(1.85, 2.4, 1.95, { top: 0.82, b: 0.24 }), W, 0, -0.05, 0);
      q(o, blob(1.95, 0.45, 2.05, { b: 0.08 }), Y, 0, -0.85, 0);
      q(o, blob(0.4, 1.3, 0.9, { b: 0.08 }), K, s * 0.98, 0.15, 0);
      fist(r, s, E, W2, 1.05);
    }
    tagAll(r);
    return {
      r,
      H: [1.65, 10.0, 0],
      N: [2.2, 6.1, 0.65],
      A: [2.7, 1.6, -0.25],
      W: 11.1,
      K: 15.65,
      Sh: [3.15, 14.25, 0],
      E: [3.8, 11.1, -0.25],
      w: [3.95, 8.2, 0.65]
    };
  };
  /* 将: 重い甲冑の指揮官。高い襟、長い草摺り、背に3枚の板 */
  B.chief = P => {
    EK = 0.32;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      O = lite('#d8a840');
    const trim = (p, w, x, y, z, rx = 0, ry = 0, rz = 0) =>
      q(p, blob(w, 0.18, 0.2, { b: 0.04 }), O, x, y, z, rx, ry, rz);
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.75, 10.0, 0],
        N = [s * 2.4, 6.1, 0.7],
        A = [s * 2.95, 1.6, -0.3];
      q(r, cyl(1.15, 1.15, 1.8, 'x', 16), dk, ...H);
      let o = seg(r, H, N, blob(1.4, 3.9, 1.5), dk);
      q(
        o,
        wedge(
          2.1,
          [
            [1.15, 1.5],
            [1.4, 0.3],
            [1.15, -1.3],
            [-1.05, -1.3],
            [-1.3, 0.3],
            [-1.05, 1.5]
          ],
          0.26
        ),
        W,
        s * 0.1
      );
      joint(r, N, 0.88, 1.9, '#d8a840');
      q(
        r,
        wedge(
          1.85,
          [
            [0.5, -1.3],
            [1.3, -0.8],
            [1.75, 0.3],
            [1.2, 1.5],
            [0.4, 1.7],
            [0.2, -0.9]
          ],
          0.2,
          (z, y) => (y > 1 ? 0.7 : 1)
        ),
        K,
        N[0],
        N[1],
        N[2] + 0.1
      );
      q(
        r,
        wedge(
          0.5,
          [
            [1.2, -0.9],
            [2.0, 0.35],
            [1.3, 1.5],
            [1.0, 0.2]
          ],
          0.1
        ),
        O,
        N[0],
        N[1],
        N[2] + 0.1
      );
      o = seg(r, N, A, blob(1.4, 4.5, 1.5), dk);
      q(
        o,
        wedge(
          2.8,
          [
            [1.2, 1.4],
            [1.7, 0.3],
            [1.6, -0.9],
            [2.0, -2.35],
            [-1.8, -2.35],
            [-2.0, -1.0],
            [-1.7, 0.7],
            [-1.1, 1.4]
          ],
          0.32,
          (z, y) => (y > 1 ? 0.7 : y > -1 ? 0.84 : 1)
        ),
        W
      );
      /* すね当て: 上から下まで通る稜線 */
      q(
        o,
        wedge(
          0.9,
          [
            [1.5, 1.2],
            [2.0, 0.2],
            [1.9, -0.9],
            [2.35, -2.3],
            [1.6, -2.3],
            [1.2, 1.0]
          ],
          0.14,
          (z, y) => (y < -1.5 ? 1.3 : 1)
        ),
        K
      );
      trim(o, 2.5, 0, -2.1, 2.02, -0.2);
      q(
        o,
        wedge(
          0.3,
          [
            [0.8, 0.8],
            [1.1, -1.9],
            [-1.3, -1.9],
            [-1.1, 0.7]
          ],
          0.08
        ),
        K,
        s * 1.28,
        0,
        0,
        0,
        0,
        s * -0.07
      );
      nozzle(o, [0, -0.9, -2.1], 0.58, 1.1, [0.5, 0, 0]);
      q(r, cyl(0.8, 0.8, 2.0, 'x'), st, ...A);
      q(
        r,
        wedge(
          2.7,
          [
            [-2.1, 0.1],
            [-2.0, 1.0],
            [-0.8, 1.7],
            [0.8, 1.75],
            [2.1, 1.15],
            [3.0, 0.75],
            [3.15, 0.1]
          ],
          0.22,
          z => (z > 2.6 ? 0.76 : 1)
        ),
        K,
        A[0],
        0,
        0
      );
      q(
        r,
        wedge(
          1.2,
          [
            [1.0, 1.6],
            [2.0, 1.25],
            [3.2, 0.72],
            [3.35, 0.12],
            [1.0, 0.2]
          ],
          0.12,
          z => (z > 2.6 ? 0.76 : 1)
        ),
        W,
        A[0],
        0.05,
        0.02
      );
    }
    tag('hips');
    q(r, blob(3.0, 1.6, 2.2), dk, 0, 10.2, 0);
    q(r, blob(3.9, 0.6, 2.8, { b: 0.12 }), O, 0, 10.95, 0);
    /* 草摺り: 前・横・後ろの長い板。段を重ねる */
    const skirt = (w, l, x, z, ry, rx, m) => {
      const g = new T.Group();
      g.position.set(x, 10.75, z);
      g.rotation.set(0, ry, 0);
      r.add(g);
      for (let i = 0; i < 3; i++)
        q(
          g,
          blob(w * (0.86 + i * 0.09), l / 3 + 0.22, 0.34, { b: 0.08 }),
          i === 1 ? K : m,
          0,
          (-l / 3) * (i + 0.5),
          0.12 + i * 0.16 * rx,
          -0.14 * rx
        );
      q(g, blob(w * 1.06, 0.2, 0.4, { b: 0.05 }), O, 0, -l - 0.02, 0.2 + 0.42 * rx, -0.14 * rx);
    };
    skirt(1.05, 3.1, 0, 1.3, 0, 1, W);
    for (const s of S2) {
      skirt(1.5, 2.9, s * 1.55, 1.15, s * 0.28, 1.25, W);
      skirt(2.0, 3.5, s * 2.15, -0.15, (s * PI) / 2, 1.35, W);
      skirt(1.7, 3.3, s * 1.0, -1.2, PI - s * 0.18, 1.2, W);
    }
    q(r, cyl(1.35, 1.45, 0.4, 'y', 16), st, 0, 11.3, 0);
    tag('torso');
    q(r, blob(2.5, 1.4, 2.0, { top: 1.1 }), dk, 0, 11.95, 0);
    q(
      r,
      wedge(
        1.9,
        [
          [1.1, 0.6],
          [1.45, 0.0],
          [1.2, -0.7],
          [0.5, -0.7],
          [0.4, 0.6]
        ],
        0.12
      ),
      K,
      0,
      11.95,
      0
    );
    trim(r, 1.9, 0, 12.0, 1.44);
    q(
      r,
      wedge(
        5.0,
        [
          [1.2, -1.4],
          [2.0, -0.5],
          [2.05, 0.5],
          [1.3, 1.4],
          [-1.4, 1.45],
          [-1.8, 0.4],
          [-1.3, -1.4]
        ],
        0.36,
        (z, y) => (y < -1 ? 0.62 : 1)
      ),
      W,
      0,
      14.0,
      0
    );
    /* 胸の合わせ目。左右の板が中央で重なる */
    for (const s of S2) {
      q(
        r,
        wedge(
          2.1,
          [
            [1.75, -1.0],
            [2.35, -0.2],
            [2.2, 0.6],
            [1.35, 1.2],
            [1.1, 0.0]
          ],
          0.16,
          (z, y) => (y < -0.6 ? 0.66 : 1)
        ),
        K,
        s * 1.12,
        14.05,
        0,
        0,
        s * 0.14,
        s * 0.04
      );
      trim(r, 2.0, s * 1.12, 13.35, 2.18, 0.3, s * 0.14, s * 0.2);
      /* 高い襟 */
      q(
        r,
        wedge(
          0.34,
          [
            [1.55, 0.0],
            [1.35, 1.35],
            [-1.0, 2.0],
            [-1.45, 0.0]
          ],
          0.09
        ),
        W,
        s * 1.55,
        15.1,
        0,
        0,
        s * -0.1,
        s * -0.24
      );
      q(
        r,
        wedge(
          0.14,
          [
            [1.45, 1.1],
            [1.3, 1.5],
            [-1.0, 2.15],
            [-1.0, 1.85]
          ],
          0.03
        ),
        O,
        s * 1.58,
        15.1,
        0,
        0,
        s * -0.1,
        s * -0.24
      );
      bkIn(r);
      nozzle(r, [s * 0.9, 12.8, -2.15], 0.6, 1.15, [0.4, 0, 0]);
      bkOut(r, r);
    }
    q(
      r,
      wedge(
        0.6,
        [
          [1.9, -1.3],
          [2.6, -0.3],
          [2.35, 0.8],
          [1.5, 1.3],
          [1.4, -0.9]
        ],
        0.12
      ),
      O,
      0,
      14.0,
      0
    );
    q(r, blob(2.4, 0.5, 2.0, { b: 0.1 }), dk, 0, 15.4, -0.1);
    bkIn(r);
    /* 背の3枚板。陣羽織のように広がる */
    q(r, blob(3.0, 2.4, 1.1), dk, 0, 14.0, -1.9);
    for (const x of [-1, 0, 1]) {
      q(
        r,
        wedge(
          1.7,
          [
            [0.1, 1.5],
            [0.0, -1.5],
            [-0.9, -5.0],
            [-1.25, -5.0],
            [-0.55, -1.2],
            [-0.5, 1.5]
          ],
          0.1,
          (z, y) => (y < -3 ? 1.25 : 1)
        ),
        x ? W : K,
        x * 1.75,
        14.0,
        -2.5 + Math.abs(x) * 0.25,
        0,
        x * 0.22,
        x * 0.14
      );
      q(r, blob(2.0, 0.24, 0.4, { b: 0.05 }), O, x * 2.42, 9.05, -3.45 + Math.abs(x) * 0.35, 0.15, x * 0.22, x * 0.14);
    }
    bkOut(r, r);
    tag('head');
    q(r, cyl(0.55, 0.6, 0.4, 'y', 12), rb, 0, 15.8, 0);
    q(
      r,
      wedge(
        1.45,
        [
          [0.85, -0.45],
          [0.95, 0.1],
          [0.8, 0.5],
          [-0.9, 0.5],
          [-0.95, -0.4]
        ],
        0.12
      ),
      dk,
      0,
      16.5,
      0
    );
    q(
      r,
      wedge(
        1.9,
        [
          [1.05, 0.2],
          [0.95, 0.55],
          [0.3, 0.95],
          [-0.9, 0.9],
          [-1.35, 0.3],
          [-1.5, -0.55],
          [-1.0, -0.45],
          [-0.4, 0.1]
        ],
        0.18
      ),
      W,
      0,
      16.5,
      0
    );
    trim(r, 1.7, 0, 16.78, 1.02);
    q(
      r,
      wedge(
        1.1,
        [
          [0.9, -0.08],
          [1.1, -0.35],
          [0.85, -0.75],
          [0.3, -0.7],
          [0.3, -0.08]
        ],
        0.1,
        (z, y) => (y < -0.5 ? 0.7 : 1)
      ),
      K,
      0,
      16.45,
      0
    );
    EYEO = q(r, blob(1.2, 0.17, 0.12, { b: 0.04 }), lit('#ff5a48'), 0, 16.6, 0.95);
    /* 前立て: 額から立つ、欠けた輪 */
    {
      const g = new T.TorusGeometry(0.95, 0.09, 6, 22, PI * 1.25);
      q(r, skinG(g), O, 0, 17.75, 0.75, -0.2, 0, -PI * 0.125 + PI * -0.0 + PI);
      q(
        r,
        wedge(
          0.12,
          [
            [0.12, 0.0],
            [0.05, 1.5],
            [-0.12, 1.5],
            [-0.12, 0.0]
          ],
          0.03
        ),
        O,
        0,
        16.95,
        0.85,
        -0.2
      );
    }
    for (const s of S2)
      q(
        r,
        wedge(
          0.22,
          [
            [0.55, 0.25],
            [0.4, -0.7],
            [-0.9, -0.95],
            [-1.1, 0.1]
          ],
          0.06
        ),
        W,
        s * 0.98,
        16.45,
        0,
        0,
        0,
        s * 0.28
      );
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 3.4, 14.4, 0],
        E = [s * 4.15, 11.2, -0.25],
        W2 = [s * 4.25, 8.2, 0.7];
      q(r, cyl(0.85, 0.85, 1.6, 'x'), dk, s * 3.2, 14.4, 0);
      /* 肩: 4段に重なる袖 */
      for (let i = 0; i < 4; i++) {
        q(
          r,
          wedge(
            1.7 - i * 0.05,
            [
              [1.35 + i * 0.09, -0.42],
              [1.45 + i * 0.09, 0.35],
              [-1.45 - i * 0.09, 0.35],
              [-1.35 - i * 0.09, -0.42]
            ],
            0.12
          ),
          i % 2 ? K : W,
          s * (3.95 + i * 0.24),
          15.35 - i * 0.68,
          0,
          0,
          0,
          s * (0.16 + i * 0.05)
        );
      }
      q(r, blob(1.75, 0.2, 3.5, { b: 0.05 }), O, s * 4.72, 12.85, 0, 0, 0, s * 0.3);
      q(
        r,
        wedge(
          1.5,
          [
            [1.1, -0.1],
            [0.8, 0.45],
            [-0.8, 0.45],
            [-1.1, -0.1]
          ],
          0.14
        ),
        O,
        s * 3.75,
        15.75,
        0,
        0,
        0,
        s * 0.1
      );
      let o = seg(r, Sh, E, blob(1.15, 3.6, 1.25), dk);
      q(o, blob(1.5, 1.1, 1.6, { b: 0.18 }), W, 0, -0.95, 0);
      joint(r, E, 0.7, 1.6, '#d8a840');
      o = seg(r, E, W2, blob(1.1, 3.1, 1.2), dk);
      q(
        o,
        wedge(
          2.0,
          [
            [1.1, 1.3],
            [1.35, 0.4],
            [1.45, -1.4],
            [-1.3, -1.4],
            [-1.4, 0.3],
            [-1.0, 1.35]
          ],
          0.24,
          (z, y) => (y > 0.8 ? 0.8 : 1)
        ),
        W
      );
      q(
        o,
        wedge(
          0.36,
          [
            [0.7, 1.7],
            [1.05, 0.0],
            [0.85, -1.3],
            [-0.85, -1.3],
            [-1.05, 0.0],
            [-0.7, 1.7]
          ],
          0.09
        ),
        K,
        s * 1.06
      );
      q(o, blob(2.1, 0.22, 2.9, { b: 0.05 }), O, 0, -1.35, 0.05);
      fist(r, s, E, W2, 1.1);
    }
    tagAll(r);
    return {
      r,
      H: [1.75, 10.0, 0],
      N: [2.4, 6.1, 0.7],
      A: [2.95, 1.6, -0.3],
      W: 11.35,
      K: 15.65,
      Sh: [3.4, 14.4, 0],
      E: [4.15, 11.2, -0.25],
      w: [4.25, 8.2, 0.7]
    };
  };
  /* 素骨: 装甲を着る前の内部フレーム。太い骨と大きな関節、装甲はところどころだけ */
  B.proto = P => {
    EK = 0.35;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      F = lite('#9aa2ab'),
      F2 = lite('#5b626c'),
      Y = lite('#e2852e');
    /* 関節: 大きな円盤と、外から見える軸 */
    const hub = (a, w, d) => {
        q(r, cyl(w, w, d, 'x', 20), F2, ...a);
        q(r, cyl(w * 0.74, w * 0.74, d + 0.26, 'x', 20), Y, ...a);
        q(r, cyl(w * 0.36, w * 0.36, d + 0.46, 'x', 6), st, ...a);
      },
      /* 骨: 角ばった芯に、左右の肉抜きした側板 */
      beam = (o, l, w, d) => {
        q(o, blob(w * 0.72, l, d * 0.8, { b: 0.1 }), dk);
        for (const x of S2) {
          q(
            o,
            wedge(
              0.26,
              [
                [d * 0.5, l * 0.42],
                [d * 0.36, 0.0],
                [d * 0.52, -l * 0.42],
                [-d * 0.52, -l * 0.42],
                [-d * 0.36, 0.0],
                [-d * 0.5, l * 0.42]
              ],
              0.07
            ),
            F,
            (x * w) / 2
          );
          for (const y of [0.2, -0.2])
            q(o, blob(0.1, l * 0.22, d * 0.36, { b: 0.04 }), rb, x * (w / 2 + 0.13), y * l, 0);
        }
        for (const y of [0.36, -0.36]) q(o, blob(w * 0.9, 0.24, d * 1.04, { b: 0.06 }), F, 0, y * l, 0);
      };
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.7, 10.0, 0],
        N = [s * 2.25, 6.15, 0.7],
        A = [s * 2.7, 1.65, -0.3],
        on = s > 0;
      hub(H, 1.12, 1.35);
      let o = seg(r, H, N);
      beam(o, 2.9, 1.4, 1.6);
      piston(r, [H[0] - s * 0.05, 9.3, 1.15], [N[0], 7.0, 1.5], 0.32);
      piston(r, [H[0], 9.2, -1.15], [N[0], 6.9, -0.35], 0.3);
      if (on)
        q(
          o,
          wedge(
            1.85,
            [
              [1.0, 1.35],
              [1.35, 0.3],
              [1.1, -1.0],
              [0.55, -1.0],
              [0.5, 1.35]
            ],
            0.18
          ),
          W,
          s * 0.05,
          0.1
        );
      hub(N, 1.02, 1.5);
      /* 膝の装甲は両方 */
      q(
        r,
        wedge(
          1.5,
          [
            [0.8, -0.95],
            [1.35, -0.45],
            [1.5, 0.45],
            [0.95, 1.35],
            [0.6, 0.9]
          ],
          0.18,
          (z, y) => (y > 1 ? 0.7 : 1)
        ),
        on ? W : K,
        N[0],
        N[1],
        N[2] + 0.1
      );
      o = seg(r, N, A);
      beam(o, 3.3, 1.35, 1.5);
      if (on) {
        q(
          o,
          wedge(
            2.05,
            [
              [0.95, 1.1],
              [1.5, 0.2],
              [1.5, -1.6],
              [0.6, -1.7],
              [0.5, 1.0]
            ],
            0.2,
            (z, y) => (y > 0.7 ? 0.78 : 1)
          ),
          W
        );
        q(o, blob(0.8, 0.9, 0.16, { b: 0.05 }), K, 0, -0.9, 1.52);
      } else
        q(
          o,
          wedge(
            0.34,
            [
              [0.7, 0.9],
              [0.95, -0.2],
              [0.7, -1.4],
              [-0.7, -1.4],
              [-0.9, 0.0],
              [-0.6, 0.9]
            ],
            0.09
          ),
          K,
          s * 1.0,
          -0.1,
          0
        );
      /* ふくらはぎは太い緩衝器2本 */
      for (const x of S2) piston(r, [N[0] + x * 0.42, 5.4, -0.75], [A[0] + x * 0.42, 1.95, -1.5], 0.36);
      nozzle(r, [(N[0] + A[0]) / 2, 4.3, -1.75], 0.46, 0.95, [0.45, 0, 0]);
      hose(
        r,
        [
          [H[0] + s * 0.7, 9.3, -0.8],
          [N[0] + s * 1.0, 7.8, -0.9],
          [N[0] + s * 0.95, 5.6, -0.6],
          [A[0] + s * 0.8, 3.0, -0.5]
        ],
        0.12,
        on ? rb : lite('#b3392c')
      );
      hub(A, 0.82, 1.7);
      /* 足: 太い枠に2本の先 */
      q(r, blob(1.9, 0.75, 2.2, { b: 0.16 }), dk, A[0], 0.62, -0.1);
      for (const x of S2)
        q(
          r,
          wedge(
            0.98,
            [
              [0.5, 0.06],
              [0.4, 1.0],
              [1.3, 1.25],
              [2.7, 0.7],
              [2.95, 0.06]
            ],
            0.14,
            z => (z > 2.2 ? 0.8 : 1)
          ),
          F,
          A[0] + x * 0.62,
          0,
          0,
          0,
          x * 0.06
        );
      q(
        r,
        wedge(
          1.5,
          [
            [-0.5, 0.06],
            [-0.4, 1.05],
            [-1.4, 1.1],
            [-2.2, 0.5],
            [-2.2, 0.06]
          ],
          0.16
        ),
        F,
        A[0],
        0,
        0
      );
      if (on)
        q(
          r,
          wedge(
            2.2,
            [
              [0.6, 0.95],
              [0.6, 1.6],
              [1.6, 1.4],
              [2.5, 0.9],
              [2.2, 0.75]
            ],
            0.12
          ),
          W,
          A[0],
          0,
          0.05
        );
    }
    tag('hips');
    q(r, blob(2.0, 1.2, 1.7, { b: 0.2 }), dk, 0, 10.25, 0);
    q(r, cyl(0.62, 0.62, 3.0, 'x', 14), F2, 0, 10.0, 0);
    for (const s of S2)
      q(
        r,
        wedge(
          0.3,
          [
            [1.1, 0.7],
            [1.25, -0.2],
            [0.5, -0.8],
            [-0.6, -0.8],
            [-1.2, -0.1],
            [-1.0, 0.7]
          ],
          0.08
        ),
        F,
        s * 0.98,
        10.35,
        0
      );
    q(
      r,
      wedge(
        1.0,
        [
          [1.0, 0.6],
          [1.45, 0.0],
          [0.95, -1.4],
          [0.6, -1.4],
          [0.5, 0.6]
        ],
        0.13,
        (z, y) => (y < -0.8 ? 0.6 : 1)
      ),
      K,
      0,
      10.2,
      0
    );
    q(
      r,
      wedge(
        1.25,
        [
          [1.15, 0.6],
          [1.45, -0.2],
          [1.2, -1.5],
          [0.85, -1.5],
          [0.8, 0.5]
        ],
        0.12,
        (z, y) => (y < -1 ? 0.8 : 1)
      ),
      W,
      1.3,
      10.3,
      0.1,
      -0.08,
      0,
      0.08
    );
    q(r, cyl(0.95, 1.05, 0.4, 'y', 20), Y, 0, 11.0, 0);
    for (const s of S2)
      for (const [x, z, w] of [
        [0.95, 1.3, 0.4],
        [1.75, 0.05, 0.46],
        [1.0, -1.2, 0.4]
      ]) {
        q(r, cyl(w * 0.95, w * 0.95, w * 1.9, 'x', 14), Y, s * x, 10.65, z);
        q(r, blob(w * 1.3, 0.7, w * 1.6, { b: 0.1 }), F2, s * x * 0.9, 10.35, z * 0.92);
      }
    tag('torso');
    /* 腹: 太い背骨のまわりを、腰と胴をつなぐ6本の油圧が支える。体のひねりに合わせて伸び縮みする */
    for (let i = 0; i < 4; i++)
      q(
        r,
        blob(1.2 - (i % 2) * 0.3, 0.36, 1.1 - (i % 2) * 0.25, { b: 0.08 }),
        i % 2 ? rb : F,
        0,
        11.35 + i * 0.36,
        -0.1
      );
    const WP = S2.flatMap(s => [
      [[s * 1.45, 13.0, 1.2], [s * 0.95, 10.75, 1.3], 0.4],
      [[s * 2.1, 12.95, 0.1], [s * 1.75, 10.65, 0.05], 0.46],
      [[s * 1.4, 12.95, -1.15], [s * 1.0, 10.65, -1.2], 0.4]
    ]);
    for (const [a, b, w] of WP) {
      piston(r, a, b, w);
      q(r, cyl(w * 0.95, w * 0.95, w * 1.9, 'x', 14), Y, ...a);
    }
    /* 胸: 角ばった芯を、前後に通る2枚のフレームで挟む */
    q(r, blob(3.3, 2.2, 2.0, { b: 0.24 }), dk, 0, 13.95, 0);
    for (const s of S2) {
      q(
        r,
        wedge(
          0.55,
          [
            [1.15, -1.25],
            [1.75, -0.4],
            [1.6, 0.7],
            [0.9, 1.35],
            [-1.1, 1.35],
            [-1.6, 0.4],
            [-1.3, -1.2]
          ],
          0.14
        ),
        F,
        s * 1.25,
        13.95,
        0,
        0,
        0,
        s * 0.1
      );
      q(r, blob(1.3, 0.55, 1.5, { b: 0.12 }), F, s * 2.25, 14.75, 0);
      q(r, blob(1.1, 0.4, 1.2, { b: 0.1 }), F2, s * 2.1, 13.45, 0, 0, 0, s * 0.5);
      hose(
        r,
        [
          [s * 0.75, 14.6, 1.1],
          [s * 1.0, 15.25, 1.6],
          [s * 1.9, 15.3, 1.1],
          [s * 2.5, 14.9, 0.6]
        ],
        0.13,
        s > 0 ? rb : lite('#b3392c')
      );
      bkIn(r);
      nozzle(r, [s * 0.85, 12.75, -1.9], 0.6, 1.2, [0.35, 0, 0]);
      bkOut(r, r);
    }
    /* 炉 */
    q(r, cyl(0.86, 0.86, 0.6, 'z', 22), F2, 0, 13.85, 1.05);
    q(r, new T.TorusGeometry(0.68, 0.12, 8, 24), Y, 0, 13.85, 1.36);
    q(r, new T.CircleGeometry(0.58, 22), lit('#ff9a3c'), 0, 13.85, 1.36);
    for (const a of [0, 1, 2]) q(r, blob(0.12, 1.2, 0.12, { b: 0.03 }), dk, 0, 13.85, 1.42, 0, 0, (a * PI) / 3);
    /* 装甲: 右胸と、鎖骨まわり */
    q(
      r,
      wedge(
        1.7,
        [
          [1.35, -1.0],
          [2.0, -0.3],
          [1.85, 0.75],
          [1.1, 1.4],
          [0.9, -0.8]
        ],
        0.18,
        (z, y) => (y < -0.6 ? 0.72 : 1)
      ),
      W,
      1.65,
      14.05,
      0,
      0,
      0.16
    );
    label(r, '試', '#d9482e', 1.0, [1.95, 14.25, 2.03], [-0.14, 0.16, 0]);
    q(
      r,
      wedge(
        2.0,
        [
          [0.9, 0.0],
          [0.8, 0.5],
          [-0.8, 0.55],
          [-1.0, 0.0]
        ],
        0.13
      ),
      K,
      -1.35,
      15.15,
      0,
      0,
      0,
      0.06
    );
    q(r, blob(2.5, 1.9, 1.1, { b: 0.18 }), F2, 0, 14.1, -1.5);
    bkIn(r);
    /* 背中に折りたたんだ整備アームが2本 */
    for (const s of S2) {
      q(r, cyl(0.42, 0.42, 0.7, 'x', 14), Y, s * 1.45, 15.0, -1.9);
      let o = seg(r, [s * 1.6, 15.0, -1.9], [s * 2.1, 16.6, -3.0]);
      q(o, blob(0.42, 1.8, 0.5, { b: 0.1 }), F);
      q(r, cyl(0.36, 0.36, 0.7, 'x', 14), Y, s * 2.1, 16.6, -3.0);
      o = seg(r, [s * 2.15, 16.6, -3.0], [s * 2.4, 13.9, -3.3]);
      q(o, blob(0.36, 2.6, 0.42, { b: 0.08 }), F2);
      q(o, blob(0.6, 0.4, 0.6, { b: 0.1 }), dk, 0, -1.4, 0);
      for (const z of S2)
        q(
          o,
          wedge(
            0.22,
            [
              [0.1, 0.1],
              [0.42, -0.2],
              [0.36, -0.8],
              [0.05, -1.05],
              [0.18, -0.4]
            ],
            0.04
          ),
          Y,
          0,
          -1.55,
          0,
          0,
          z > 0 ? 0 : PI
        );
    }
    bkOut(r, r);
    tag('head');
    q(r, cyl(0.45, 0.55, 0.45, 'y', 12), rb, 0, 15.4, -0.1);
    q(r, blob(1.25, 0.85, 1.45, { b: 0.16 }), dk, 0, 16.0, -0.1);
    for (const s of S2) {
      q(
        r,
        wedge(
          0.18,
          [
            [0.75, 0.3],
            [0.8, -0.2],
            [0.2, -0.45],
            [-0.8, -0.3],
            [-0.8, 0.35]
          ],
          0.05
        ),
        F,
        s * 0.68,
        16.0,
        0
      );
      q(r, cyl(0.24, 0.24, 0.24, 'x', 12), Y, s * 0.82, 15.95, -0.2);
    }
    EYEO = lens(r, [-0.05, 16.05, 0.72], 0.36, '#ffb347');
    q(r, cyl(0.14, 0.14, 0.3, 'z', 10), lit('#ff5a48'), 0.46, 16.2, 0.68);
    q(
      r,
      wedge(
        1.05,
        [
          [0.85, 0.2],
          [0.55, 0.62],
          [-0.9, 0.62],
          [-1.05, -0.05],
          [-0.2, 0.15]
        ],
        0.12
      ),
      W,
      0.22,
      16.12,
      0
    );
    q(r, blob(0.75, 0.26, 0.5, { b: 0.08 }), F, 0, 15.62, 0.5);
    for (const [x, h] of [
      [-0.5, 1.4],
      [-0.66, 0.9]
    ])
      q(r, cyl(0.035, 0.05, h, 'y', 6), rb, x, 16.3 + h / 2, -0.5, -0.1);
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 3.25, 14.45, 0],
        E = [s * 4.0, 11.35, -0.25],
        W2 = [s * 4.1, 8.4, 0.65],
        on = s > 0;
      hub([s * 3.3, 14.45, 0], 1.05, 1.15);
      if (on) {
        q(
          r,
          wedge(
            2.0,
            [
              [1.4, -0.95],
              [1.75, 0.0],
              [1.4, 1.15],
              [-1.3, 1.15],
              [-1.7, 0.0],
              [-1.35, -0.95]
            ],
            0.24,
            (z, y) => (y < -0.5 ? 0.8 : 1)
          ),
          W,
          4.4,
          14.8,
          0,
          0,
          0,
          0.06
        );
        q(
          r,
          wedge(
            0.3,
            [
              [0.9, -0.55],
              [1.15, 0.0],
              [0.9, 0.7],
              [-0.9, 0.7],
              [-1.15, 0.0],
              [-0.9, -0.55]
            ],
            0.08
          ),
          K,
          5.45,
          14.85,
          0,
          0,
          0,
          0.06
        );
      } else {
        /* 左肩は、装甲を留める太い枠だけ */
        for (const z of S2)
          q(
            r,
            wedge(
              1.9,
              [
                [-0.16, 1.0],
                [0.16, 1.0],
                [0.16, 0.66],
                [-0.16, 0.66]
              ],
              0.05
            ),
            Y,
            -4.25,
            14.75,
            z * 1.05
          );
        for (const z of S2) q(r, blob(0.34, 1.8, 0.34, { b: 0.07 }), Y, -5.05, 14.75, z * 1.05, 0, 0, -0.1);
        q(r, blob(0.34, 0.34, 2.4, { b: 0.07 }), Y, -5.1, 15.4, 0);
        q(r, blob(0.3, 0.7, 1.3, { b: 0.07 }), F, -5.0, 14.6, 0);
      }
      let o = seg(r, Sh, E);
      beam(o, 2.1, 1.1, 1.2);
      piston(r, [s * 3.6, 13.9, 1.0], [E[0], 11.9, 0.75], 0.26);
      hub(E, 0.8, 1.25);
      o = seg(r, E, W2);
      beam(o, 2.0, 1.15, 1.25);
      if (!on) {
        q(
          o,
          wedge(
            1.75,
            [
              [0.8, 1.0],
              [1.15, 0.1],
              [1.15, -1.3],
              [-0.3, -1.3],
              [-0.3, 1.0]
            ],
            0.18
          ),
          W
        );
        q(
          o,
          wedge(
            0.28,
            [
              [0.6, 0.7],
              [0.8, -1.0],
              [-0.6, -1.0],
              [-0.7, 0.6]
            ],
            0.07
          ),
          K,
          s * 0.92
        );
      } else
        q(
          o,
          wedge(
            0.3,
            [
              [0.6, 0.9],
              [0.8, 0.0],
              [0.6, -1.1],
              [-0.6, -1.1],
              [-0.75, 0.0],
              [-0.5, 0.9]
            ],
            0.08
          ),
          K,
          s * 0.88
        );
      piston(r, [E[0] - s * 0.1, 10.8, -0.85], [W2[0], 8.9, -0.15], 0.24);
      q(o, cyl(0.7, 0.7, 0.34, 'y', 16), F2, 0, -1.35, 0);
      fist(r, s, E, W2, 1.1, dk, st);
    }
    tagAll(r);
    return {
      r,
      H: [1.7, 10.0, 0],
      N: [2.25, 6.15, 0.7],
      A: [2.7, 1.65, -0.3],
      W: 11.05,
      K: 15.25,
      Sh: [3.25, 14.45, 0],
      E: [4.0, 11.35, -0.25],
      w: [4.1, 8.4, 0.65]
    };
  };
  /* 潜り: 水陸両用の強襲機。潜水艦の船首のような胴、低い司令塔の頭、蛇腹の手足、4本の大爪 */
  B.diver = P => {
    EK = 0.7;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      C = lite('#c98d4a');
    const bel = (p, rr, n, y0, dy, k = 0) => {
      for (let i = 0; i < n; i++)
        q(p, cyl(rr + k * i, rr + k * i, dy * 0.7, 'y', 16), i % 2 ? dk : rb, 0, y0 - i * dy, 0);
    };
    const bolts = (p, R0, n, z, y, x = 0, s = 0.12) => {
      for (let i = 0; i < n; i++)
        q(p, cyl(s, s, 0.16, 'z', 6), st, x + Math.cos((i / n) * 6.283) * R0, y + Math.sin((i / n) * 6.283) * R0, z);
    };
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.9, 9.3, 0],
        N = [s * 2.45, 5.75, 0.55],
        A = [s * 2.8, 1.75, -0.2];
      q(r, orb(1.12, 1.12, 1.12), K, ...H);
      let o = seg(r, H, N);
      bel(o, 1.02, 8, 1.2, 0.36);
      q(o, orb(1.35, 1.0, 1.4), W, s * 0.1, 0.25, 0.05);
      q(r, orb(1.12, 1.12, 1.12), W, N[0], N[1], N[2] + 0.1);
      q(r, cyl(0.6, 0.6, 0.3, 'z', 14), C, N[0], N[1], N[2] + 1.12);
      o = seg(r, N, A);
      bel(o, 0.95, 4, 1.4, 0.3);
      q(o, orb(1.65, 1.75, 1.75, 16, 10), W, 0, -0.65, -0.05);
      q(o, cyl(1.72, 1.72, 0.3, 'y', 18), C, 0, -0.75, -0.05);
      q(o, blob(0.3, 1.5, 1.2, { b: 0.1 }), K, s * 1.6, -0.55, 0);
      /* 足: 鉛の靴 */
      q(r, cyl(1.05, 1.05, 1.5, 'x', 16), dk, A[0], 1.6, -0.2);
      q(
        r,
        wedge(
          2.9,
          [
            [-1.9, 0.08],
            [-1.9, 0.9],
            [-1.1, 1.5],
            [1.0, 1.55],
            [2.3, 1.1],
            [2.8, 0.6],
            [2.8, 0.08]
          ],
          0.3,
          z => (z > 2 ? 0.84 : 1)
        ),
        K,
        A[0],
        0,
        0
      );
      q(
        r,
        wedge(
          3.0,
          [
            [1.5, 0.1],
            [1.5, 1.25],
            [2.4, 1.15],
            [2.95, 0.6],
            [2.95, 0.1]
          ],
          0.2,
          z => (z > 2 ? 0.84 : 1)
        ),
        C,
        A[0],
        0,
        0
      );
    }
    tag('hips');
    q(r, orb(2.2, 1.0, 1.75, 18, 9), W, 0, 9.85, 0);
    q(r, blob(1.5, 1.2, 1.7, { b: 0.3 }), dk, 0, 9.2, 0);
    q(r, cyl(2.2, 2.35, 0.55, 'y', 20), C, 0, 10.35, 0);
    for (const s of S2) q(r, blob(1.1, 1.0, 0.8, { b: 0.2 }), K, s * 1.2, 9.75, 1.35, -0.1);
    q(r, blob(1.0, 0.9, 0.5, { b: 0.14 }), W, 0, 9.75, 1.75);
    tag('torso');
    bel({ add: o => ((o.position.y += 0), r.add(o)) }, 2.15, 3, 11.1, 0.3);
    /* 胴: 大きな球 */
    q(r, orb(3.05, 2.6, 2.55, 22, 14), W, 0, 13.4, 0);
    q(r, skinG(new T.TorusGeometry(2.92, 0.16, 6, 28).rotateX(PI / 2).scale(1.02, 1, 0.86)), C, 0, 13.0, 0);
    /* 正面の丸窓 */
    q(r, cyl(1.6, 1.6, 0.7, 'z', 22), K, 0, 13.75, 2.15, -0.1);
    q(r, new T.TorusGeometry(1.36, 0.2, 8, 26), C, 0, 13.78, 2.52, -0.1);
    q(r, orb(1.2, 1.2, 0.55, 18, 10), gl, 0, 13.77, 2.4, -0.1);
    bolts(r, 1.36, 10, 2.72, 13.78);
    q(r, new T.CircleGeometry(0.42, 18), lit('#8df0ff'), 0.0, 13.7, 2.965, -0.1);
    for (const x of S2) q(r, blob(0.13, 2.5, 0.13, { b: 0.03 }), C, x * 0.5, 13.8, 2.95, -0.1);
    for (const s of S2) {
      q(r, cyl(0.5, 0.5, 0.45, 'z', 14), dk, s * 1.95, 14.85, 1.35, -0.4, s * 0.45);
      q(r, new T.CircleGeometry(0.36, 16), lit('#fff3cf'), s * 2.05, 14.95, 1.6, -0.4, s * 0.45);
      /* 気蓄器と推進器 */
      bkIn(r);
      q(r, cyl(0.8, 0.8, 2.6, 'y', 16), K, s * 1.15, 13.7, -2.5);
      q(r, orb(0.8, 0.5, 0.8, 14, 7), C, s * 1.15, 15.0, -2.5);
      nozzle(r, [s * 1.15, 12.1, -2.5], 0.62, 1.0, [0.2, 0, 0], '#8fe8ff');
      hose(
        r,
        [
          [s * 1.15, 15.3, -2.5],
          [s * 1.9, 16.1, -1.4],
          [s * 1.5, 15.9, 0.2],
          [s * 0.8, 15.7, 0.5]
        ],
        0.15,
        rb
      );
      bkOut(r, r);
      label(r, s > 0 ? '09' : '200m', '#20262e', 1.3, [s * 2.55, 13.3, 1.35], [0, s * 1.05, 0]);
    }
    tag('head');
    q(r, cyl(1.0, 1.15, 0.35, 'y', 18), C, 0, 15.8, 0);
    q(r, orb(1.05, 0.95, 1.05, 18, 11), W, 0, 16.45, 0);
    q(r, blob(1.45, 0.5, 1.2, { b: 0.18 }), gl, 0, 16.5, 0.35);
    EYEO = q(
      r,
      two(
        [new T.SphereGeometry(0.17, 12, 8), -0.32, 16.52, 0.93, 0, 0],
        [new T.SphereGeometry(0.17, 12, 8), 0.32, 16.52, 0.93, 0, 0]
      ),
      lit('#8df0ff')
    );
    q(r, new T.TorusGeometry(0.42, 0.08, 6, 16), C, 0, 17.55, 0, 0, PI / 2);
    q(r, cyl(0.3, 0.36, 0.24, 'y', 12), st, 0, 17.3, 0);
    for (const s of S2) q(r, cyl(0.36, 0.36, 0.3, 'x', 14), C, s * 1.05, 16.45, 0);
    q(r, cyl(0.12, 0.12, 1.3, 'y', 8), K, -0.75, 17.4, -0.5);
    q(r, cyl(0.17, 0.17, 0.5, 'z', 8), K, -0.75, 18.0, -0.35);
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 3.4, 13.9, 0],
        E = [s * 4.25, 10.8, -0.2],
        W2 = [s * 4.4, 7.95, 0.65];
      q(r, orb(1.0, 1.0, 1.0), dk, s * 3.15, 13.9, 0);
      q(r, orb(1.35, 1.35, 1.45, 16, 10), W, s * 3.85, 14.0, 0);
      q(r, skinG(new T.TorusGeometry(1.2, 0.14, 6, 20).rotateY(PI / 2)), C, s * 4.35, 14.0, 0);
      q(r, cyl(0.5, 0.5, 0.3, 'x', 12), K, s * 5.15, 14.0, 0);
      let o = seg(r, Sh, E);
      bel(o, 0.78, 8, 0.6, 0.27);
      q(r, orb(0.92, 0.92, 0.92), W, ...E);
      q(r, cyl(0.45, 0.45, 2.0, 'x', 12), C, ...E);
      o = seg(r, E, W2);
      bel(o, 0.72, 3, 1.0, 0.24);
      q(o, orb(1.2, 1.35, 1.25, 16, 10), W, 0, -0.25, 0);
      q(o, cyl(1.18, 1.18, 0.35, 'y', 18), C, 0, -1.05, 0);
      q(o, cyl(1.0, 0.8, 0.5, 'y', 16), dk, 0, -1.4, 0);
      /* 大爪: 前後左右に4本。銃は手のひらの金具でつかむ */
      const d = V(...W2)
          .sub(V(...E))
          .normalize(),
        e = V(...W2).addScaledVector(d, 1.6),
        g = seg(r, W2, [e.x, e.y, e.z]);
      g.scale.setScalar(1.22);
      q(g, cyl(0.85, 0.7, 0.7, 'y', 12), dk, 0, 0.35, 0);
      for (let i = 0; i < 4; i++) {
        const f = new T.Group();
        f.rotation.y = i * (PI / 2) + PI / 4;
        g.add(f);
        q(f, cyl(0.3, 0.3, 0.66, 'x', 10), st, 0, 0.3, 0.85);
        q(
          f,
          wedge(
            0.6,
            [
              [0.55, 0.55],
              [1.15, 0.25],
              [1.4, -0.5],
              [1.15, -1.05],
              [0.8, -0.95],
              [0.85, -0.3],
              [0.5, 0.1]
            ],
            0.1
          ),
          W
        );
        q(
          f,
          wedge(
            0.5,
            [
              [1.42, -0.5],
              [1.2, -1.3],
              [0.15, -2.15],
              [0.72, -1.2],
              [0.9, -0.7]
            ],
            0.07,
            (z, y) => (y < -1.8 ? 0.3 : 1)
          ),
          C
        );
      }
    }
    tagAll(r);
    return {
      r,
      H: [1.9, 9.3, 0],
      N: [2.45, 5.75, 0.55],
      A: [2.8, 1.75, -0.2],
      W: 10.6,
      K: 15.6,
      Sh: [3.4, 13.9, 0],
      E: [4.25, 10.8, -0.2],
      w: [4.4, 7.95, 0.65]
    };
  };
  /* 鈴蘭: 令嬢型。花を伏せた形の裾、ふくらんだ袖、花びらの帽子。右の耳元に鈴が3つ */
  B.belle = P => {
    EK = 0.55;
    const r = (CUR = new T.Group()),
      W = ((TG = []), M(P[0])),
      K = M(P[1]),
      O = lite('#cfa850');
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.12, 10.5, 0],
        N = [s * 1.35, 6.5, 0.55],
        A = [s * 1.5, 2.05, -0.35];
      q(r, orb(0.6, 0.6, 0.6, 14, 9), dk, ...H);
      let o = seg(r, H, N, blob(1.95, 4.0, 2.05, { bot: 0.62, b: 0.44 }), W);
      q(o, cyl(0.9, 0.86, 0.26, 'y', 16), O, 0, -1.42, 0);
      q(o, cyl(0.84, 0.6, 0.55, 'y', 16), K, 0, -1.8, 0);
      q(r, orb(0.56, 0.56, 0.56, 14, 9), dk, ...N);
      q(r, cyl(0.26, 0.26, 1.1, 'x', 12), O, ...N);
      o = seg(r, N, A);
      q(o, blob(0.98, 4.1, 1.18, { bot: 0.4, b: 0.24, sh: -0.04 }), W, 0, 0.05, 0);
      q(o, blob(0.5, 1.5, 0.3, { bot: 0.5, b: 0.1 }), K, 0, 0.9, 0.5, 0.06);
      q(o, cyl(0.36, 0.33, 0.14, 'y', 14), O, 0, -1.35, 0);
      /* 足首から先: 靴はなく、細くなっていって先端に小さな猫足 */
      q(r, orb(0.235, 0.235, 0.235, 12, 8), W, ...A);
      o = seg(r, A, [A[0], 0.45, 0.12]);
      q(o, cyl(0.215, 0.13, 1.6, 'y', 12), W, 0, 0, 0);
      q(o, cyl(0.185, 0.185, 0.12, 'y', 12), O, 0, -0.5, 0);
      q(r, orb(0.4, 0.31, 0.48, 16, 10), W, A[0], 0.31, 0.24);
      for (const [x, z] of [
        [-0.3, 0.55],
        [-0.105, 0.69],
        [0.105, 0.69],
        [0.3, 0.55]
      ])
        q(r, orb(0.145, 0.17, 0.19, 10, 7), K, A[0] + x, 0.17, z);
    }
    tag('hips');
    q(r, blob(1.9, 1.2, 1.7, { b: 0.3 }), dk, 0, 10.7, 0);
    /* 裾: 伏せた花。前だけ少し開く。白い花びらの内側に濃い色の重ね */
    const petal = (a, w, m, R0, drop, tip) => {
      const g = new T.Group();
      g.position.set(0, 11.35, 0);
      g.rotation.y = a;
      r.add(g);
      const pts = [
        [0.95, 0],
        [R0 * 0.78, -drop * 0.3],
        [R0, -drop * 0.68],
        [R0 + tip, -drop]
      ];
      for (let i = 0; i < 3; i++) {
        const [z0, y0] = pts[i],
          [z1, y1] = pts[i + 1],
          l = Math.hypot(z1 - z0, y1 - y0);
        q(
          g,
          blob(w * [0.8, 1.08, 1.0][i], l + 0.16, 0.2, { b: 0.06, top: [0.62, 0.86, 1.08][i], bot: [1, 1, 0.62][i] }),
          m,
          0,
          (y0 + y1) / 2,
          (z0 + z1) / 2,
          -Math.atan2(z1 - z0, y0 - y1)
        );
      }
      q(g, blob(w * 0.62, 0.14, 0.3, { b: 0.04 }), O, 0, -drop, R0 + tip);
    };
    for (let i = 0; i < 9; i++)
      petal(
        0.62 + (i * (PI * 2 - 1.24)) / 8,
        1.95,
        i % 2 ? K : W,
        i % 2 ? 2.35 : 2.6,
        i % 2 ? 3.7 : 3.3,
        i % 2 ? 0.35 : 0.75
      );
    for (const s of S2) petal(s * 0.24, 0.95, K, 1.75, 2.0, 0.35);
    q(r, cyl(0.95, 1.1, 0.36, 'y', 18), O, 0, 11.4, 0);
    tag('torso');
    /* 胴着: 細い腰。前に編み上げ */
    q(r, blob(1.55, 1.7, 1.35, { top: 1.12, bot: 0.92, b: 0.26 }), K, 0, 12.3, 0);
    for (let i = 0; i < 4; i++) q(r, blob(0.5, 0.08, 0.1, { b: 0.02 }), O, 0, 11.85 + i * 0.32, 0.73 + i * 0.03);
    q(
      r,
      wedge(
        2.7,
        [
          [0.85, -1.05],
          [1.4, -0.2],
          [1.25, 0.65],
          [0.7, 1.15],
          [-0.85, 1.15],
          [-1.1, 0.2],
          [-0.75, -1.05]
        ],
        0.3,
        (z, y) => (y < -0.7 ? 0.62 : 1)
      ),
      W,
      0,
      14.0,
      0
    );
    q(
      r,
      wedge(
        0.8,
        [
          [0.9, -1.0],
          [1.52, -0.15],
          [1.32, 0.8],
          [0.8, 1.2],
          [0.6, 0.0]
        ],
        0.12,
        (z, y) => (y < -0.5 ? 0.6 : 1)
      ),
      K,
      0,
      14.0,
      0
    );
    q(r, orb(0.24, 0.3, 0.16, 12, 8), lit('#ffe2a0'), 0, 14.45, 1.45);
    q(r, new T.TorusGeometry(0.3, 0.06, 6, 18), O, 0, 14.45, 1.42);
    /* 襟: 小さな花びらを一周 */
    for (let i = 0; i < 11; i++) {
      const a = 0.5 + (i * (PI * 2 - 1.0)) / 10,
        g = new T.Group();
      g.position.set(0, 15.2, 0);
      g.rotation.y = a;
      r.add(g);
      q(g, blob(0.62, 0.75, 0.13, { b: 0.04, bot: 0.7 }), i % 2 ? W : K, 0, 0.18, 0.95, 0.75);
    }
    bkIn(r);
    /* 背中: 大きな結び目の形の推進器 */
    q(r, blob(1.0, 1.0, 0.8, { b: 0.2 }), O, 0, 13.3, -1.35);
    for (const s of S2) {
      q(
        r,
        wedge(
          0.5,
          [
            [0.0, 0.3],
            [-0.2, 1.0],
            [-1.0, 1.35],
            [-1.3, 0.2],
            [-0.9, -0.8],
            [-0.1, -0.3]
          ],
          0.14
        ),
        K,
        s * 0.95,
        13.5,
        -1.15,
        0,
        s * -0.95,
        s * -0.3
      );
      q(
        r,
        wedge(
          0.22,
          [
            [0.1, 0.0],
            [-0.5, 0.1],
            [-1.8, -3.0],
            [-1.1, -3.3],
            [-0.3, -1.2]
          ],
          0.06
        ),
        K,
        s * 0.45,
        13.1,
        -1.3,
        0,
        s * 0.35,
        s * 0.16
      );
      nozzle(r, [s * 0.6, 12.5, -1.65], 0.36, 0.8, [0.45, 0, 0]);
    }
    bkOut(r, r);
    tag('head');
    q(r, cyl(0.24, 0.3, 0.75, 'y', 12), rb, 0, 15.6, 0);
    q(r, orb(0.92, 0.98, 0.95, 18, 12), W, 0, 16.6, 0);
    q(r, orb(0.72, 0.68, 0.5, 18, 11), gl, 0, 16.5, 0.52);
    EYEO = q(
      r,
      two(
        [orb(0.11, 0.2, 0.06, 12, 8), -0.27, 16.5, 0.985, 0, -0.2],
        [orb(0.11, 0.2, 0.06, 12, 8), 0.27, 16.5, 0.985, 0, 0.2]
      ),
      lit('#ffd98a')
    );
    /* 帽子: 顔を囲む花びら */
    for (let i = 0; i < 7; i++) {
      const a = -1.75 + (i * 3.5) / 6,
        g = new T.Group();
      g.position.set(0, 16.55, 0);
      g.rotation.z = -a;
      r.add(g);
      q(g, blob(0.86, 1.15, 0.16, { b: 0.05, top: 1.15, bot: 0.8 }), i % 2 ? K : W, 0, 1.12, 0.36, 1.05);
      q(g, blob(0.7, 0.1, 0.2, { b: 0.03 }), O, 0, 1.41, 0.86, 1.05);
      q(g, blob(0.84, 0.75, 0.16, { b: 0.05 }), W, 0, 0.92, -0.35, -0.6);
    }
    q(r, orb(0.6, 0.62, 0.4, 14, 9), K, 0, 16.75, -0.75);
    /* 右の耳元に鈴が3つ */
    hose(
      r,
      [
        [0.95, 17.0, 0.35],
        [1.55, 17.35, 0.4],
        [1.95, 16.8, 0.45],
        [2.05, 15.9, 0.45]
      ],
      0.05,
      O
    );
    for (const [x, y, k] of [
      [1.45, 16.95, 1],
      [1.88, 16.55, 0.88],
      [2.06, 15.75, 0.76]
    ]) {
      q(r, cyl(0.12 * k, 0.32 * k, 0.42 * k, 'y', 12), W, x, y, 0.45);
      q(r, orb(0.1 * k, 0.1 * k, 0.1 * k, 8, 6), lit('#ffd98a'), x, y - 0.24 * k, 0.45);
    }
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 1.75, 14.55, 0],
        E = [s * 2.45, 11.7, -0.25],
        W2 = [s * 2.7, 9.0, 0.55];
      q(r, orb(0.5, 0.5, 0.5, 12, 8), dk, s * 1.65, 14.55, 0);
      /* ふくらんだ袖 */
      q(r, orb(0.92, 0.95, 0.98, 12, 8), W, s * 2.25, 14.45, 0);
      for (let i = -2; i < 3; i++)
        q(
          r,
          wedge(
            0.12,
            [
              [0.5, 0.75],
              [1.02, 0.1],
              [0.6, -0.75],
              [-0.6, -0.75],
              [-1.02, 0.1],
              [-0.5, 0.75]
            ],
            0.03
          ),
          K,
          s * (2.3 + i * 0.3),
          14.5,
          0,
          0,
          0,
          s * (0.14 - i * 0.02)
        ).scale.setScalar(1 - Math.abs(i) * 0.1);
      q(r, cyl(0.6, 0.6, 0.2, 'y', 14), O, s * 2.38, 13.6, -0.02, 0, 0, s * 0.24);
      let o = seg(r, Sh, E, blob(0.62, 2.9, 0.66, { b: 0.16 }), W);
      q(r, orb(0.4, 0.4, 0.4, 12, 8), dk, ...E);
      o = seg(r, E, W2, blob(0.62, 2.4, 0.68, { b: 0.16, bot: 0.8 }), W);
      /* 袖口: 小さな花 */
      for (let i = 0; i < 6; i++) {
        const g = new T.Group();
        g.rotation.y = (i * PI) / 3;
        o.add(g);
        q(g, blob(0.6, 1.0, 0.12, { b: 0.04, top: 0.6 }), i % 2 ? W : K, 0, -0.75, 0.56, -0.38);
      }
      q(o, cyl(0.42, 0.42, 0.16, 'y', 14), O, 0, -0.3, 0);
      fist(r, s, E, W2, 0.72, dk, W);
    }
    tagAll(r);
    return {
      r,
      H: [1.12, 10.5, 0],
      N: [1.35, 6.5, 0.55],
      A: [1.5, 2.05, -0.35],
      W: 11.55,
      K: 15.45,
      Sh: [1.75, 14.55, 0],
      E: [2.45, 11.7, -0.25],
      w: [2.7, 9.0, 0.55]
    };
  };
  /* 陣営ごとの塗装 */
  /* 流線型の重い急襲機(見本)。曲面は hull で張る */
  /* S=[軸の位置, 横のずれ, もう一方のずれ, 横の半径, もう一方の半径, 角ばり(2=楕円)] を滑らかにつなぐ */
  /* 横の並びは角のある断面(CR=角の位置)。前後には滑らか、角には長い稜線が通る */
  const CR8 = [18, 62, 118, 162, 208, 250, 290, 332];
  function hull(ax, S, { a = 0, b = 1, grow = 0, m = 0, cr = CR8, bul = 0.45 } = {}) {
    const N = S.length - 1,
      /* 細かさは大きさで決める。小さい部品や平らな面を細かく割っても、重くなるだけで見えない */
      big = Math.max(...S.map(q => Math.max(q[3], q[4]))),
      len = Math.abs(S[N][0] - S[0][0]);
    ((at = t => {
      const f = clamp(t * N, 0, N - 1e-6),
        i = Math.floor(f),
        k = f - i,
        p = j => S[clamp(j, 0, N)];
      return S[0].map((_, c) => {
        const [A, B, C, D] = [p(i - 1)[c], p(i)[c], p(i + 1)[c], p(i + 2)[c]];
        return 0.5 * (2 * B + (C - A) * k + (2 * A - 5 * B + 4 * C - D) * k * k + (3 * B - A - 3 * C + D) * k * k * k);
      });
    }),
      (P = []),
      (I = []),
      (d = bul < 0.12 || big < 0.3 ? 1 : big < 1.1 ? 2 : 3),
      (el = (g, q) => [
        Math.sign(Math.cos(g)) * Math.abs(Math.cos(g)) ** q,
        Math.sign(Math.sin(g)) * Math.abs(Math.sin(g)) ** q
      ]));
    if (!m) m = N * (len / N > 1.4 ? 4 : len / N > 0.45 ? 3 : 2);
    const f0 = (ax === 'z' ? 1 : -1) * (S[N][0] - S[0][0]) > 0,
      T3 = (i, j, k) => (f0 ? I.push(i, j, k) : I.push(i, k, j)),
      pt = (r, c, k) => {
        const [t, x, y, w, h, e] = at(lerp(a, b, r / m)),
          q = 2 / (e || 2),
          g0 = (cr[c % cr.length] * PI) / 180,
          g1 = ((cr[(c + 1) % cr.length] + (c + 1 >= cr.length ? 360 : 0)) * PI) / 180,
          A = el(g0, q),
          B = el(g1, q),
          E = el(lerp(g0, g1, k), q),
          X = x + lerp(lerp(A[0], B[0], k), E[0], bul) * (Math.max(w, 0.02) + grow),
          Y = y + lerp(lerp(A[1], B[1], k), E[1], bul) * (Math.max(h, 0.02) + grow);
        return ax === 'z' ? [X, Y, t] : [X, t, Y];
      };
    for (let c = 0; c < cr.length; c++) {
      const o = P.length / 3;
      for (let r = 0; r <= m; r++) for (let k = 0; k <= d; k++) P.push(...pt(r, c, k / d));
      for (let r = 0; r < m; r++)
        for (let k = 0; k < d; k++) {
          const A = o + r * (d + 1) + k,
            C = A + d + 1;
          T3(A, A + 1, C + 1);
          T3(A, C + 1, C);
        }
    }
    for (const r of [0, m]) {
      const o = P.length / 3,
        l = [];
      for (let c = 0; c < cr.length; c++) for (let k = 0; k < d; k++) l.push(pt(r, c, k / d));
      P.push(...[0, 1, 2].map(k => l.reduce((q, v) => q + v[k], 0) / l.length));
      for (const v of l) P.push(...v);
      for (let k = 0; k < l.length; k++) {
        const A = o + 1 + k,
          B = o + 1 + ((k + 1) % l.length);
        r ? T3(o, A, B) : T3(o, B, A);
      }
    }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    g = g.toNonIndexed();
    const no = g.attributes.normal.clone();
    g = skinG(g);
    g.setAttribute('normal', no);
    g.attributes.color.array.fill(1);
    return g;
  }
  /* 急襲型の手直し。e={k:大きさ l:長さ w:横 h:もう一方の太さ r:丸さ x,y,z:位置 d:輪切りごとの差} */
  /* 急襲型の形。機体エディタで決めた物 */
  const RAID_SHAPE = {
    e: {
      head: { y: -0.37 },
      foot: { d: { 3: [-0.153, -0.076, 0.044, -0.076, 0.044], 4: [-0.234, 0, -0.082, 0, -0.082] } },
      thigh: {
        d: {
          0: [0.407, -0.546, 0, 0.207, 0],
          1: [0.158, -0.437, -0.312, 0.17, 0.312],
          2: [-0.362, -0.283, -0.103, -0.018, 0.103],
          3: [0.049, -0.323, 0.018, -0.054, 0.018]
        }
      },
      shin: {
        d: {
          0: [0.231, -0.27, 0.004, 0, 0],
          1: [0.146, -0.103, -0.006, 0.103, -0.006],
          2: [0.218, -0.003, 0, -0.003, 0]
        }
      },
      chest: {
        d: {
          0: [-0.346, 0, 0.148, 0, 0],
          1: [-1.024, 0, -0.43, 0.491, 0.722],
          2: [-1.536, 0, -0.809, -0.394, 0.809],
          3: [-0.191, 0, 0, -0.251, 0]
        }
      },
      shoulder: {
        d: {
          0: [-0.891, 0.339, 0.067, 0, 0],
          2: [-0.219, -0.16, 0, 0.16, 0],
          3: [-0.043, -0.145, 0, 0.145, 0],
          5: [1.397, 0.713, -0.43, 0, 0]
        }
      },
      waistF: {
        d: {
          0: [0.219, 0, 0.018, 0.479, 0.018],
          1: [-0.052, 0, 0, -0.136, 0],
          2: [0.15, 0, 0, -0.064, 0],
          3: [0.028, 0, 0.306, 0, 0]
        }
      },
      cannon: { x: -0.57 },
      waistS: {
        d: {
          0: [2.218, -1.173, -0.115, 0, 0],
          1: [0.644, 0, -0.132, 0, 0.132],
          2: [-0.315, 0, -0.104, 0, 0.527],
          3: [-0.669, 0.029, -0.501, 0.029, 0.097],
          4: [-1.228, -0.309, -0.35, 0, 0]
        },
        x: 0.04
      },
      crest: { d: { 3: [0.149, 0, -0.249, 0, 0] } },
      ridge: {
        d: { 0: [-1.03, 0, 0.507, 0, 0], 2: [-0.161, 0, 0.097, 0.429, 0.097], 3: [-0.031, 0, 0, 0.389, 0] },
        y: -0.59
      },
      uparm: { d: { 0: [0.687, 0.132, 0, -0.132, 0] } },
      forearm: { d: { 2: [0.671, -0.163, 0, -0.163, 0] } },
      knee: {
        d: {
          0: [0.761, 0.021, -0.464, 0, 0],
          1: [0.624, 0.055, 0, 0.317, 0],
          2: [0.608, 0.053, 0.085, 0.172, 0.085],
          3: [0.388, 0, 0.005, 0, 0.005]
        }
      }
    },
    c: ['#59302c', '#e2d6bb', '#7f8a8c', '#ffb84a']
  };
  const raidE = (rd, id, s) => (rd.e && (rd.e[id + (s > 0 ? '+' : '-')] || rd.e[id])) || {},
    raidC = S => [(S[0][0] + S[S.length - 1][0]) / 2, ...[1, 2].map(c => S.reduce((a, q) => a + q[c], 0) / S.length)],
    raidK = e => [(e.k || 1) * (e.l || 1), (e.k || 1) * (e.w || 1), (e.k || 1) * (e.h || 1)],
    raidS = (S, e, s) => {
      const C = raidC(S),
        [kl, kw, kh] = raidK(e);
      return S.map((q, i) => {
        const v = (e.d && e.d[i]) || [0, 0, 0, 0, 0],
          b = [0, 1, 2, 3, 4].map(c => q[c] + (v[c] || 0));
        return [
          C[0] + (b[0] - C[0]) * kl,
          s * (C[1] + (b[1] - C[1]) * kw),
          C[2] + (b[2] - C[2]) * kh,
          Math.max(0.02, b[3] * kw),
          Math.max(0.02, b[4] * kh),
          q[5]
        ];
      });
    },
    raidF = (o, e) => {
      const C = raidC(o.S),
        [kl, kw, kh] = raidK(e),
        c = o.ax === 'z' ? V(o.s * C[1], C[2], C[0]) : V(o.s * C[1], C[0], C[2]),
        R = new T.Quaternion().setFromEuler(new T.Euler(...o.rot)),
        A = V(...o.pos),
        [g, h] = o.f;
      g.quaternion.copy(R);
      g.position
        .copy(c)
        .applyQuaternion(R)
        .add(A)
        .add(V(o.s * (e.x || 0), e.y || 0, e.z || 0));
      o.ax === 'z' ? g.scale.set(kw, kh, kl) : g.scale.set(kw, kl, kh);
      h.quaternion.copy(R).invert();
      h.position.copy(A).negate().applyQuaternion(h.quaternion).sub(c);
    };
  B.raid = P => {
    EK = 0.4;
    const full = !window.RAID_BARE;
    const r = (CUR = new T.Group()),
      cv = c => ({ k: 'curve', c }),
      CC = (RIGX.raid && RIGX.raid.c) || [P[0], P[1], P[2]],
      W = ((TG = []), cv(CC[0])),
      K = cv(CC[1]),
      Q = cv(CC[2]),
      D = cv('#2a2b30'),
      O = lite('#b9bec2'),
      LT = lit((RIGX.raid && RIGX.raid.c && RIGX.raid.c[3]) || '#ffb84a'),
      rd = RIGX.raid || RAID_SHAPE,
      reg = [],
      /* 曲面の部品。S は右左共通(s=1)で書き、横のずれだけ s を掛ける。
         rd.e に入れた手直し(raidS)を重ねるので、エディタで直した形をそのまま持ち込める */
      body = (p, id, s, m, ax, S, bands = [], pos = [0, 0, 0], rot = [0, 0, 0]) => {
        const e = raidE(rd, id, s),
          o = { id, s, ax, S, bands, pos, rot, p, m };
        const U = raidS(S, e, s),
          x = [pos[0] + s * (e.x || 0), pos[1] + (e.y || 0), pos[2] + (e.z || 0)];
        o.o = q(p, hull(ax, U, { bul: e.r ?? 0.45 }), m, ...x, ...rot);
        o.b = bands.map(([a, w, c]) =>
          q(p, hull(ax, U, { a, b: a + w, grow: 0.02, m: 3, bul: e.r ?? 0.45 }), c || D, ...x, ...rot)
        );
        reg.push(o);
      },
      /* 親の部品を大きくしたり動かしたりした時に、一緒に付いていく組 */
      fol = (p, id, s) => {
        const o = reg.find(q => q.id === id && q.s === s && q.p === p);
        if (!o.f) {
          o.f = [new T.Group(), new T.Group()];
          o.f[0].add(o.f[1]);
          p.add(o.f[0]);
          raidF(o, raidE(rd, id, s));
        }
        return o.f[1];
      };
    if (RIGX.raidReg) RIGX.raidReg.list = reg;
    tag('leg');
    for (const s of S2) {
      const H = [s * 1.75, 10.0, 0],
        N = [s * 2.3, 6.2, 0.95],
        A = [s * 2.75, 1.7, -0.55];
      q(r, cyl(0.95, 0.95, 1.7, 'x', 24), D, ...H);
      let o = seg(r, H, N, blob(1.1, 4.0, 1.2), dk);
      body(
        o,
        'thigh',
        s,
        W,
        'y',
        [
          [1.7, 0.2, 0.1, 0.7, 0.9, 2.2],
          [0.8, 0.24, 0.22, 0.98, 1.3, 2.3],
          [-0.4, 0.18, 0.2, 0.9, 1.15, 2.3],
          [-1.5, 0.1, 0.1, 0.66, 0.8, 2.2]
        ],
        [[0.45, 0.02]]
      );
      q(r, cyl(0.8, 0.8, 1.7, 'x', 24), D, ...N);
      q(r, cyl(0.5, 0.5, 1.95, 'x', 24), O, ...N);
      /* 膝から脛: 前輪の泥よけのように、後ろへ流れる一体の覆い */
      o = seg(r, N, A, blob(1.0, 4.6, 1.1), dk);
      body(
        o,
        'shin',
        s,
        W,
        'y',
        [
          [3.3, 0, 1.0, 0.1, 0.12, 2],
          [2.4, 0, 0.75, 0.62, 0.6, 2.1],
          [1.2, 0, 0.2, 0.95, 1.2, 2.2],
          [-0.2, 0, -0.3, 1.12, 1.6, 2.2],
          [-1.6, 0, -0.45, 1.3, 1.85, 2.3],
          [-2.55, 0, -0.55, 1.42, 1.95, 2.3]
        ],
        [
          [0.4, 0.008],
          [0.75, 0.008]
        ]
      );
      body(fol(o, 'shin', s), 'knee', s, K, 'y', [
        [3.5, 0, 1.2, 0.05, 0.05, 2],
        [2.6, 0, 1.2, 0.34, 0.3, 2],
        [1.5, 0, 1.05, 0.36, 0.42, 2],
        [0.4, 0, 0.98, 0.16, 0.3, 2],
        [-0.6, 0, 1.0, 0.03, 0.1, 2]
      ]);
      for (const x of S2) nozzle(fol(o, 'shin', s), [x * 0.55, -2.2, -1.75], 0.45, 1.0, [0.5, 0, 0]);
      q(r, new T.SphereGeometry(0.8, 20, 14), D, ...A);
      /* 足: 低く長い靴 */
      body(
        r,
        'foot',
        s,
        W,
        'z',
        [
          [-2.5, 0, 0.5, 0.3, 0.35, 2.4],
          [-1.4, 0, 0.75, 0.85, 0.7, 2.5],
          [0.2, 0, 0.88, 1.1, 0.88, 2.5],
          [2.0, 0, 0.6, 1.05, 0.58, 2.4],
          [3.9, 0, 0.25, 0.3, 0.2, 2.2]
        ],
        [[0.66, 0.008]],
        [A[0], 0, 0]
      );
      body(
        fol(r, 'foot', s),
        'sole',
        s,
        D,
        'z',
        [
          [-2.2, 0, 0.12, 0.4, 0.14, 3],
          [-1.0, 0, 0.12, 0.9, 0.14, 3],
          [1.6, 0, 0.12, 1.0, 0.14, 3],
          [3.5, 0, 0.12, 0.35, 0.12, 3]
        ],
        [],
        [A[0], 0, 0]
      );
    }
    tag('hips');
    body(r, 'pelvis', 1, D, 'y', [
      [11.1, 0, 0, 1.2, 1.1, 2.4],
      [10.4, 0, 0, 1.6, 1.3, 2.5],
      [9.6, 0, 0, 1.2, 1.1, 2.4],
      [9.0, 0, 0, 0.5, 0.6, 2]
    ]);
    body(
      r,
      'waistF',
      1,
      W,
      'y',
      [
        [11.0, 0, 0.7, 0.7, 0.5, 2.2],
        [10.2, 0, 1.0, 0.85, 0.65, 2.2],
        [9.0, 0, 1.0, 0.6, 0.5, 2],
        [8.2, 0, 0.75, 0.08, 0.1, 2]
      ],
      []
    );
    for (const s of S2)
      body(
        r,
        'waistS',
        s,
        W,
        'z',
        [
          [-3.4, 0, -1.1, 0.04, 0.1, 2],
          [-1.7, 0, -0.5, 0.3, 0.6, 2.1],
          [0.2, 0, 0, 0.42, 0.85, 2.2],
          [1.4, 0, 0.1, 0.26, 0.5, 2.1],
          [2.1, 0, 0.1, 0.04, 0.08, 2]
        ],
        [],
        [s * 2.35, 10.4, 0.1],
        [0, 0, s * 0.2]
      );
    tag('torso');
    for (let i = 0; i < 5; i++)
      q(r, new T.TorusGeometry(1.15 - i * 0.02, 0.2, 10, 28), i % 2 ? st : rb, 0, 11.2 + i * 0.3, 0, PI / 2);
    /* 胴: 前へ張り出した丸い胸が、そのまま背中へ流れ落ちる */
    const TS = [
      [4.1, 0, -0.75, 0.12, 0.15, 2],
      [3.0, 0, -0.35, 1.05, 0.75, 2.1],
      [1.6, 0, 0.05, 2.0, 1.45, 2.2],
      [0.1, 0, 0.35, 2.45, 1.75, 2.3],
      [-1.6, 0, 0.45, 1.95, 1.5, 2.2],
      [-3.4, 0, 0.4, 0.9, 0.95, 2],
      [-5.0, 0, 0.35, 0.08, 0.15, 2]
    ];
    body(
      r,
      'chest',
      1,
      W,
      'z',
      TS,
      [
        [0.3, 0.006],
        [0.55, 0.006]
      ],
      [0, 14.0, 0]
    );
    body(r, 'belly', 1, D, 'y', [
      [13.0, 0, 0.1, 1.7, 1.5, 2.4],
      [12.5, 0, 0.05, 1.35, 1.25, 2.3],
      [12.0, 0, 0, 1.0, 1.0, 2.2]
    ]);
    body(
      fol(r, 'chest', 1),
      'ridge',
      1,
      K,
      'z',
      [
        [4.35, 0, -0.75, 0.04, 0.12, 2],
        [3.2, 0, 0.0, 0.3, 0.55, 2],
        [1.9, 0, 0.85, 0.4, 0.75, 2],
        [0.6, 0, 1.5, 0.3, 0.6, 2],
        [-0.6, 0, 1.75, 0.05, 0.3, 2]
      ],
      [],
      [0, 14.0, 0]
    );
    for (const s of S2) {
      /* 胸の脇の吸気口: 流れに沿って開いた細い口が3段 */
      for (let i = 0; i < 3; i++) {
        const y = 14.35 - i * 0.42;
        body(
          fol(r, 'chest', 1),
          'vent' + i,
          s,
          D,
          'z',
          [
            [2.9 - i * 0.05, 0, 0, 0.05, 0.05, 2],
            [2.2, 0.3, 0.02, 0.24, 0.17, 2],
            [1.0, 0.72, 0.05, 0.26, 0.17, 2],
            [-0.1, 0.92, 0.08, 0.05, 0.05, 2]
          ],
          [],
          [s * (1.18 - i * 0.03), y - 0.25, 0]
        );
        q(
          fol(r, 'chest', 1),
          blob(0.2, 0.05, 0.9, { b: 0.02 }),
          LT,
          s * (1.88 - i * 0.03),
          y - 0.22,
          1.75,
          0,
          s * -0.36
        );
      }
      /* 襟: 頭の両脇で立ち上がり、後ろへ流れる */
      body(
        fol(r, 'chest', 1),
        'collar',
        s,
        W,
        'z',
        [
          [1.9, 0, -0.5, 0.05, 0.1, 2],
          [1.0, 0.05, 0, 0.3, 0.55, 2.1],
          [-0.6, 0.1, 0.25, 0.36, 0.75, 2.1],
          [-1.6, 0, 0.3, 0.22, 0.5, 2],
          [-2.4, 0, 0.45, 0.03, 0.08, 2]
        ],
        [],
        [s * 1.35, 15.55, 0],
        [0, 0, s * -0.25]
      );
      hose(
        r,
        [
          [s * 0.8, 12.9, 1.3],
          [s * 1.45, 12.1, 1.15],
          [s * 1.2, 11.3, 0.7]
        ],
        0.15
      );
      piston(r, [s * 1.25, 12.8, -0.5], [s * 1.1, 10.8, -0.5], 0.18);
    }
    tag('head');
    q(r, cyl(0.6, 0.75, 0.6, 'y', 20), rb, 0, 15.95, 0.35);
    /* 頭: 後ろへ長く流れる水滴。目は左右へ回り込む細い1本の硝子 */
    const HS = [
      [1.9, 0, -0.3, 0.08, 0.08, 2],
      [1.2, 0, -0.12, 0.45, 0.4, 2.1],
      [0.3, 0, 0.05, 0.74, 0.6, 2.2],
      [-0.7, 0, 0.18, 0.66, 0.55, 2.1],
      [-2.0, 0, 0.3, 0.3, 0.3, 2],
      [-3.2, 0, 0.42, 0.04, 0.06, 2]
    ];
    body(r, 'head', 1, W, 'z', HS, [], [0, 16.6, 0.45]);
    body(
      fol(r, 'head', 1),
      'crest',
      1,
      K,
      'z',
      [
        [0.9, 0, 0.42, 0.03, 0.06, 2],
        [0.2, 0, 0.68, 0.09, 0.2, 2],
        [-1.2, 0, 0.8, 0.09, 0.34, 2],
        [-3.3, 0, 0.85, 0.02, 0.1, 2]
      ],
      [],
      [0, 16.6, 0.45]
    );
    /* 目: 鼻先から左右へ切れ上がる2本の細い硝子 */
    for (const s of S2) {
      body(
        fol(r, 'head', 1),
        'socket',
        s,
        D,
        'z',
        [
          [1.45, 0, -0.1, 0.05, 0.08, 2],
          [0.95, 0.16, 0.0, 0.16, 0.17, 2],
          [0.3, 0.3, 0.12, 0.14, 0.17, 2],
          [-0.3, 0.32, 0.2, 0.04, 0.05, 2]
        ],
        [],
        [s * 0.4, 16.62, 0.5]
      );
      EYEO = q(
        fol(r, 'head', 1),
        hull('z', [
          [1.25, s * 0.09, -0.05, 0.03, 0.03, 2],
          [0.95, s * 0.2, 0.0, 0.16, 0.06, 2],
          [0.4, s * 0.33, 0.1, 0.15, 0.07, 2],
          [0.0, s * 0.36, 0.16, 0.04, 0.03, 2]
        ]),
        LT,
        s * 0.4,
        16.62,
        0.5
      );
    }
    tag('torso');
    for (const s of S2) {
      /* 肩: 前が丸く後ろが細い、しずくの形 */
      const SS = [
        [3.5, 0, -0.55, 0.06, 0.1, 2],
        [2.4, 0, -0.25, 0.62, 0.6, 2.1],
        [0.8, 0, 0.05, 1.15, 1.2, 2.2],
        [-0.8, 0, 0.3, 1.1, 1.15, 2.2],
        [-2.8, 0, 0.75, 0.6, 0.65, 2],
        [-5.0, 0, 1.4, 0.05, 0.08, 2]
      ];
      const g = new T.Group();
      g.position.set(s * 3.75, 14.75, 0);
      g.rotation.set(-0.06, s * -0.07, s * -0.12);
      r.add(g);
      body(g, 'shoulder', s, W, 'z', SS, [
        [0.36, 0.006],
        [0.62, 0.006]
      ]);
      body(fol(g, 'shoulder', s), 'shoulderK', s, K, 'z', [
        [1.6, 0.8, 0.1, 0.03, 0.05, 2],
        [0.4, 0.98, 0.15, 0.24, 0.4, 2],
        [-1.2, 0.9, 0.35, 0.24, 0.42, 2],
        [-3.4, 0.45, 0.95, 0.04, 0.08, 2]
      ]);
    }
    bkIn(r);
    for (const s of S2) {
      nozzle(r, [s * 0.75, 12.75, -1.9], 0.55, 1.1, [0.55, 0, 0]);
      if (!full) continue;
      /* 使い捨ての加速器: 魚雷のような細長い胴 */
      const g = new T.Group();
      g.userData.drop = 'B';
      g.position.set(s * 1.75, 13.6, -3.3);
      g.rotation.set(0.5, 0, s * 0.14);
      r.add(g);
      body(
        g,
        'booster',
        s,
        Q,
        'y',
        [
          [4.6, 0, 0, 0.05, 0.05, 2],
          [3.9, 0, 0, 0.55, 0.55, 2],
          [2.4, 0, 0, 0.98, 0.98, 2],
          [0, 0, 0, 1.08, 1.08, 2],
          [-2.2, 0, 0, 0.88, 0.88, 2],
          [-3.3, 0, 0, 0.62, 0.62, 2]
        ],
        [
          [0.36, 0.03, K],
          [0.66, 0.03, K]
        ]
      );
      for (let i = 0; i < 3; i++) {
        const f = new T.Group();
        f.rotation.y = (i * PI * 2) / 3 + PI;
        fol(g, 'booster', s).add(f);
        body(f, 'fin', s, K, 'y', [
          [-0.6, 0, 0.8, 0.03, 0.1, 2],
          [-1.9, 0, 1.15, 0.1, 0.55, 2],
          [-3.1, 0, 1.45, 0.08, 0.6, 2],
          [-3.7, 0, 1.75, 0.02, 0.2, 2]
        ]);
      }
      nozzle(fol(g, 'booster', s), [0, -3.4, 0], 0.68, 1.2);
      q(r, blob(0.5, 0.7, 1.6, { b: 0.1 }), dk, s * 1.3, 14.6, -2.1).userData.drop = 'B';
    }
    bkOut(r, r);
    tag('arm');
    for (const s of S2) {
      const Sh = [s * 3.1, 14.3, 0],
        E = [s * 4.0, 11.0, -0.3],
        W2 = [s * 4.1, 7.9, 0.75];
      q(r, new T.SphereGeometry(0.85, 20, 14), D, s * 3.05, 14.3, 0);
      let o = seg(r, Sh, E, blob(0.8, 3.4, 0.9), dk);
      body(o, 'uparm', s, W, 'y', [
        [0.6, 0, 0, 0.5, 0.55, 2],
        [-0.2, 0, 0, 0.72, 0.8, 2.2],
        [-1.0, 0, 0, 0.66, 0.74, 2.2],
        [-1.4, 0, 0, 0.45, 0.5, 2]
      ]);
      q(r, cyl(0.6, 0.6, 1.4, 'x', 24), D, ...E);
      q(r, cyl(0.36, 0.36, 1.6, 'x', 24), O, ...E);
      /* 前腕: ひじの後ろへ尾が伸びる */
      o = seg(r, E, W2, blob(0.85, 3.1, 0.95), dk);
      body(
        o,
        'forearm',
        s,
        W,
        'y',
        [
          [4.0, 0, -1.9, 0.04, 0.06, 2],
          [2.6, 0, -1.1, 0.4, 0.45, 2],
          [1.0, 0, -0.25, 0.8, 0.98, 2.2],
          [-0.5, 0, 0, 0.92, 1.08, 2.2],
          [-1.6, 0, 0.05, 0.78, 0.85, 2.2]
        ],
        [
          [0.62, 0.008],
          [0.85, 0.008]
        ]
      );
      body(fol(o, 'forearm', s), 'forearmK', s, K, 'y', [
        [2.0, 0.45, -0.75, 0.03, 0.06, 2],
        [0.9, 0.68, -0.2, 0.2, 0.3, 2],
        [-0.3, 0.78, 0, 0.18, 0.28, 2],
        [-1.3, 0.72, 0, 0.03, 0.05, 2]
      ]);
      if (full) {
        /* 前腕に抱かせた1発きりの砲 */
        const g = new T.Group();
        g.position.set(s * 1.55, -0.2, 0.05);
        o.add(g);
        body(
          g,
          'cannon',
          s,
          Q,
          'y',
          [
            [3.4, 0, 0, 0.08, 0.08, 2],
            [2.6, 0, 0, 0.42, 0.42, 2],
            [0.8, 0, 0, 0.6, 0.6, 2],
            [-1.6, 0, 0, 0.58, 0.58, 2],
            [-3.0, 0, 0, 0.5, 0.5, 2]
          ],
          [[0.5, 0.03, K]]
        );
        q(fol(g, 'cannon', s), cyl(0.4, 0.4, 0.1, 'y', 20), rb, 0, -3.02);
        q(g, blob(0.7, 1.2, 0.6, { b: 0.1 }), dk, -s * 0.55, 0.1);
        /* 切り離せるように、腕とは別の部品にする */
        r.updateMatrixWorld(true);
        r.attach(g);
        g.userData.drop = 'C';
      }
      fist(r, s, E, W2, 1.08);
    }
    tagAll(r);
    return {
      r,
      H: [1.75, 10.0, 0],
      N: [2.3, 6.2, 0.95],
      A: [2.75, 1.7, -0.55],
      W: 11.2,
      K: 15.9,
      Sh: [3.1, 14.3, 0],
      E: [4.0, 11.0, -0.3],
      w: [4.1, 7.9, 0.75]
    };
  };
  /* ===== パージした後の中身 =====
     細い骨組みに、機体ごとの胴・頭・飾りを付ける。関節の場所は脱ぐ前とほぼ同じ。
     o: tk=太さ、leg/arm=板の形、body(r,c)・head(r,c)=機体ごとの形 */
  function naka(P, o) {
    EK = 0.4;
    const r = (CUR = new T.Group()),
      cv = c => ({ k: 'curve', c }),
      c = {
        W: ((TG = []), { k: o.metal ? 'curvem' : 'curve', c: P[0] }),
        K: cv(P[1]),
        C: cv(P[2]),
        D: cv('#24262c'),
        S: { k: 'curvem', c: '#a9afb6' },
        L: lit(P[3])
      },
      /* fx=胴と腰の太さの倍率 */
      hu = (p, ax, S, m, pos = [0, 0, 0], rot = [0, 0, 0], e) => {
        const f = c.fx;
        return q(
          p,
          hull(
            ax,
            S.map(a =>
              ax === 'y'
                ? [a[0], a[1] * f, a[2] * f, a[3] * f, a[4] * f, a[5]]
                : [a[0] * f, a[1] * f, a[2], a[3] * f, a[4], a[5]]
            ),
            { bul: o.bul === undefined ? 0.4 : o.bul, ...e }
          ),
          m,
          pos[0] * f,
          pos[1],
          pos[2] * f,
          ...rot
        );
      },
      ring = (p, R1, t, m, pos, rot = [PI / 2, 0, 0]) => q(p, new T.TorusGeometry(R1, t, 8, 24), m, ...pos, ...rot),
      J = o.J,
      k = o.tk || 1,
      /* 手足の太さの倍率。関節の玉も同じだけ太くする */
      gs = o.gs || 1,
      jk = k * gs,
      fat = g => g.scale.set(gs, 1, gs);
    Object.assign(c, { hu, ring, fx: 1 });
    tag('leg');
    for (const s of S2) {
      const m = a => [s * a[0], a[1], a[2]],
        H = m(J.H),
        N = m(J.N),
        A = m(J.A);
      q(r, new T.SphereGeometry(0.78 * jk, 16, 12), c.D, ...H);
      let g = seg(r, H, N);
      fat(g);
      hu(
        g,
        'y',
        [
          [1.9, 0, 0, 0.42 * k, 0.5 * k, 2.2],
          [0.8, 0, 0.05, 0.62 * k, 0.78 * k, 2.2],
          [-0.6, 0, 0, 0.5 * k, 0.62 * k, 2.2],
          [-1.9, 0, 0, 0.36 * k, 0.42 * k, 2.2]
        ],
        c.D
      );
      o.thigh(g, s, c);
      piston(g, [s * 0.1, 1.3, -0.75 * k], [s * 0.1, -1.5, -0.62 * k], 0.15);
      q(r, cyl(0.62 * jk, 0.62 * jk, 1.25 * jk, 'x', 18), c.S, ...N);
      g = seg(r, N, A);
      fat(g);
      hu(
        g,
        'y',
        [
          [2.1, 0, 0, 0.38 * k, 0.45 * k, 2.2],
          [0.9, 0, -0.18, 0.5 * k, 0.74 * k, 2.2],
          [-0.8, 0, -0.08, 0.36 * k, 0.5 * k, 2.2],
          [-2.2, 0, 0, 0.3 * k, 0.34 * k, 2.2]
        ],
        c.D
      );
      o.shin(g, s, c);
      nozzle(g, [0, -0.5, -0.95 * k], 0.36, 0.8, [0.45, 0, 0], o.hot);
      q(r, new T.SphereGeometry(0.52 * jk, 14, 10), c.S, ...A);
      const F = new T.Group();
      F.position.set(A[0], 0, A[2] + 0.45);
      F.scale.set(o.ft || 1, 1, o.ft || 1);
      r.add(F);
      o.foot(F, s, c);
    }
    tag('hips');
    c.fx = o.fx || 1;
    hu(
      r,
      'y',
      [
        [J.H[1] + 1.2, 0, 0, 0.8, 0.8, 2.4],
        [J.H[1] + 0.4, 0, 0, 1.15 * k, 1.0 * k, 2.5],
        [J.H[1] - 0.5, 0, 0, 0.8 * k, 0.85 * k, 2.4],
        [J.H[1] - 1.1, 0, 0, 0.3, 0.4, 2]
      ],
      c.D
    );
    o.hips(r, c);
    tag('torso');
    o.body(r, c);
    c.fx = 1;
    tag('head');
    o.head(r, c);
    tag('arm');
    for (const s of S2) {
      const m = a => [s * a[0], a[1], a[2]],
        A = m(J.Sh),
        E = m(J.E),
        X = m(J.w);
      q(r, new T.SphereGeometry(0.72 * jk, 16, 12), c.D, ...A);
      let g = seg(r, A, E);
      fat(g);
      hu(
        g,
        'y',
        [
          [1.5, 0, 0, 0.36 * k, 0.42 * k, 2.2],
          [0.4, 0, 0, 0.5 * k, 0.56 * k, 2.2],
          [-1.5, 0, 0, 0.32 * k, 0.36 * k, 2.2]
        ],
        c.D
      );
      o.shoulder(g, s, c);
      piston(g, [s * 0.05, 1.0, -0.55 * k], [s * 0.05, -1.2, -0.45 * k], 0.12);
      q(r, cyl(0.48 * jk, 0.48 * jk, 1.0 * jk, 'x', 16), c.S, ...E);
      g = seg(r, E, X);
      fat(g);
      hu(
        g,
        'y',
        [
          [1.4, 0, 0, 0.32 * k, 0.4 * k, 2.2],
          [0.3, 0, 0, 0.44 * k, 0.55 * k, 2.2],
          [-1.3, 0, 0, 0.3 * k, 0.36 * k, 2.2]
        ],
        c.D
      );
      o.fore(g, s, c);
      fist(r, s, E, X, o.hand || 1);
    }
    tagAll(r);
    return { r, ...J };
  }
  /* ===== 隼: 飛行形態へ変形する機体(動きは src/game/henkei.js) =====
     背中に、長い機首と2枚の翼を下げて立つ。流線形の殻で、足首へ向かって細くなる */
  B.haya = P =>
    naka(P, {
      tk: 1.0,
      gs: 1.16,
      fx: 1,
      ft: 1.06,
      hand: 1.1,
      bul: 0.3,
      hot: '#9fe8ff',
      J: {
        H: [1.6, 10.2, 0],
        N: [2.05, 6.3, 0.75],
        A: [2.35, 1.7, -0.5],
        W: 11,
        K: 15.7,
        Sh: [3.2, 14.4, 0],
        E: [4.0, 11.3, -0.35],
        w: [4.15, 8.5, 0.6]
      },
      thigh(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.8, s * 0.1, 0.05, 0.42, 0.6, 2],
            [0.8, s * 0.14, 0.2, 0.82, 1.02, 1.8],
            [-0.7, s * 0.06, 0.16, 0.62, 0.8, 1.8],
            [-1.5, 0, 0.1, 0.4, 0.5, 2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [1.0, s * 0.74, 0, 0.1, 0.24, 2],
            [0.1, s * 0.86, 0.05, 0.16, 0.42, 2],
            [-1.0, s * 0.62, 0, 0.06, 0.14, 2]
          ],
          c.C
        );
      },
      shin(g, s, c) {
        /* 膝からすねへ、一続きの流線形。後ろは大きな推進器 */
        c.hu(
          g,
          'y',
          [
            [3.0, 0, 0.55, 0.12, 0.14, 2],
            [2.2, 0, 0.5, 0.62, 0.62, 1.8],
            [0.8, 0, 0.12, 0.86, 1.12, 1.7],
            [-0.9, 0, -0.05, 0.66, 0.92, 1.8],
            [-2.3, 0, 0, 0.42, 0.5, 2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [2.5, 0, 1.02, 0.1, 0.1, 1.6],
            [1.4, 0, 1.14, 0.3, 0.2, 1.5],
            [-0.6, 0, 0.84, 0.18, 0.14, 1.6],
            [-1.8, 0, 0.52, 0.04, 0.05, 2]
          ],
          c.K
        );
        c.hu(
          g,
          'y',
          [
            [1.7, 0, -1.0, 0.36, 0.36, 2.2],
            [0.5, 0, -1.24, 0.72, 0.62, 2.2],
            [-0.9, 0, -1.2, 0.68, 0.6, 2.2],
            [-1.5, 0, -1.16, 0.56, 0.5, 2.2]
          ],
          c.K
        );
        nozzle(g, [0, -1.75, -1.16], 0.56, 1.0, [0, 0, 0], '#9fe8ff');
        /* 外側の小さな尾翼 */
        c.hu(
          g,
          'y',
          [
            [0.9, s * 0.86, -0.7, 0.07, 0.3, 2],
            [-0.4, s * 1.16, -1.35, 0.08, 0.66, 2],
            [-2.2, s * 1.5, -2.35, 0.03, 0.22, 2]
          ],
          c.C
        );
      },
      foot(F, s, c) {
        c.hu(
          F,
          'z',
          [
            [-1.5, 0, 0.42, 0.28, 0.36, 2.2],
            [-0.5, 0, 0.74, 0.56, 0.7, 2],
            [0.9, 0, 0.46, 0.6, 0.46, 1.9],
            [1.9, 0, 0.3, 0.5, 0.3, 2.2],
            [2.7, 0, 0.18, 0.26, 0.17, 2.4]
          ],
          c.K
        );
        c.hu(
          F,
          'z',
          [
            [-0.4, 0, 1.0, 0.3, 0.36, 2],
            [0.6, 0, 0.78, 0.46, 0.36, 1.8],
            [1.7, 0, 0.52, 0.24, 0.14, 1.8]
          ],
          c.W
        );
      },
      hips(r, c) {
        c.hu(
          r,
          'y',
          [
            [11.1, 0, 0.1, 0.9, 0.86, 2.2],
            [10.2, 0, 0.3, 1.16, 1.12, 2],
            [9.0, 0, 0.62, 0.62, 0.62, 1.8],
            [8.0, 0, 0.7, 0.1, 0.16, 2]
          ],
          c.W
        );
        for (const s of S2)
          c.hu(
            r,
            'y',
            [
              [0.4, 0, 0, 0.22, 0.6, 1.9],
              [-0.8, 0, 0, 0.32, 0.98, 1.8],
              [-2.6, 0, -0.3, 0.2, 0.6, 1.8],
              [-3.7, 0, -0.6, 0.04, 0.1, 2]
            ],
            c.K,
            [s * 2.15, 10.6, -0.2],
            [0, 0, s * 0.16]
          );
      },
      body(r, c) {
        /* 胸: 鳥の胸骨のように前へ張り、腰へ細く絞る */
        c.hu(
          r,
          'y',
          [
            [15.5, 0, 0, 0.9, 0.86, 2.1],
            [14.7, 0, 0.36, 2.15, 1.3, 1.9],
            [13.6, 0, 0.66, 2.05, 1.66, 1.6],
            [12.6, 0, 0.5, 1.45, 1.36, 1.7],
            [12.1, 0, 0.4, 1.1, 1.05, 1.8]
          ],
          c.W
        );
        c.hu(
          r,
          'y',
          [
            [12.7, 0, 0.35, 1.2, 1.1, 2],
            [11.8, 0, 0.2, 1.02, 0.98, 2],
            [11.0, 0, 0.1, 0.92, 0.9, 2]
          ],
          c.K
        );
        c.hu(
          r,
          'y',
          [
            [15.0, 0, 1.5, 0.2, 0.2, 1.6],
            [13.9, 0, 2.05, 0.52, 0.42, 1.5],
            [12.5, 0, 1.55, 0.3, 0.3, 1.6],
            [11.4, 0, 0.95, 0.05, 0.08, 2]
          ],
          c.K
        );
        for (const s of S2) {
          /* 空気の取り入れ口 */
          c.hu(
            r,
            'y',
            [
              [15.0, s * 1.5, 0.9, 0.3, 0.3, 2.4],
              [14.4, s * 1.55, 1.3, 0.5, 0.42, 2.4],
              [13.5, s * 1.3, 1.45, 0.26, 0.24, 2.2]
            ],
            c.K
          );
          c.hu(
            r,
            'y',
            [
              [14.75, s * 1.56, 1.45, 0.3, 0.24, 2.4],
              [14.3, s * 1.56, 1.64, 0.36, 0.14, 2.4],
              [13.9, s * 1.46, 1.62, 0.2, 0.1, 2.2]
            ],
            c.L
          );
          c.hu(
            r,
            'y',
            [
              [15.7, s * 1.3, 0.1, 0.2, 0.3, 2],
              [15.2, s * 1.9, 0, 0.6, 0.72, 2],
              [14.4, s * 2.35, 0, 0.42, 0.8, 2]
            ],
            c.C
          );
        }
        bkIn(r);
        c.hu(
          r,
          'y',
          [
            [15.2, 0, -1.0, 0.9, 0.5, 2.1],
            [14.0, 0, -1.4, 1.36, 0.82, 2.1],
            [12.4, 0, -1.25, 1.05, 0.7, 2.1],
            [11.4, 0, -0.95, 0.6, 0.4, 2]
          ],
          c.K
        );
        for (const s of S2) nozzle(r, [s * 0.62, 11.9, -1.55], 0.46, 0.9, [0.2, 0, 0], '#9fe8ff');
        /* 背中の殻: 飛ぶ時は、胴と畳んだ脚を上から隠す胴体になる */
        c.hu(
          r,
          'y',
          [
            [15.7, 0, -1.5, 1.0, 0.3, 2],
            [14.6, 0, -1.95, 2.5, 0.5, 2.1],
            [12.0, 0, -2.05, 2.7, 0.55, 2.1],
            [9.6, 0, -1.85, 2.1, 0.42, 2.1],
            [7.6, 0, -1.6, 1.1, 0.24, 2]
          ],
          c.W
        );
        for (const s of S2)
          c.hu(
            r,
            'y',
            [
              [14.4, s * 1.5, -2.42, 0.34, 0.12, 2],
              [12.0, s * 1.7, -2.6, 0.42, 0.12, 2],
              [9.4, s * 1.2, -2.2, 0.2, 0.1, 2]
            ],
            c.K
          );
        /* 機首: 立っている間は、背骨に沿って下を向いている。飛ぶ時は頭をすっぽり包む */
        {
          const n = new T.Group();
          n.userData.drop = 'S';
          r.add(n);
          c.hu(
            n,
            'y',
            [
              [16.0, 0, -3.0, 0.95, 0.5, 2.1],
              [15.0, 0, -3.1, 1.3, 1.05, 2],
              [12.8, 0, -3.15, 1.18, 1.0, 1.9],
              [10.0, 0, -3.1, 0.72, 0.66, 1.8],
              [7.4, 0, -3.0, 0.05, 0.07, 2]
            ],
            c.W
          );
          c.hu(
            n,
            'y',
            [
              [14.6, 0, -4.0, 0.36, 0.16, 1.8],
              [12.8, 0, -4.12, 0.52, 0.24, 1.7],
              [11.0, 0, -3.85, 0.34, 0.18, 1.7],
              [9.6, 0, -3.5, 0.05, 0.05, 2]
            ],
            c.K
          );
          for (const s of S2)
            c.hu(
              n,
              'y',
              [
                [14.8, s * 1.22, -3.1, 0.12, 0.16, 2],
                [12.4, s * 1.14, -3.15, 0.16, 0.26, 2],
                [9.0, s * 0.5, -3.05, 0.05, 0.08, 2]
              ],
              c.C
            );
        }
        /* 翼: 立っている間は、背中に重ねて下げている。広くて、飛ぶ時は三角の大きな主翼になる */
        for (const s of S2) {
          const n = new T.Group();
          n.userData.drop = 'W';
          r.add(n);
          c.hu(
            n,
            'y',
            [
              [15.3, s * 1.5, -2.6, 0.7, 0.3, 2],
              [13.8, s * 1.9, -2.7, 2.0, 0.3, 2.2],
              [9.6, s * 2.7, -2.7, 1.55, 0.18, 2.2],
              [5.4, s * 3.6, -2.65, 0.85, 0.09, 2.2],
              [2.6, s * 4.2, -2.6, 0.3, 0.04, 2]
            ],
            c.W
          );
          c.hu(
            n,
            'y',
            [
              [13.6, s * 3.55, -2.7, 0.24, 0.34, 2],
              [9.4, s * 4.05, -2.7, 0.24, 0.22, 2],
              [5.2, s * 4.35, -2.65, 0.16, 0.12, 2],
              [2.4, s * 4.46, -2.6, 0.04, 0.04, 2]
            ],
            c.C
          );
          c.hu(
            n,
            'y',
            [
              [13.0, s * 1.2, -2.98, 0.6, 0.08, 2.2],
              [9.8, s * 2.0, -2.88, 0.5, 0.07, 2.2],
              [6.4, s * 3.1, -2.76, 0.24, 0.05, 2]
            ],
            c.K
          );
        }
        bkOut(r, r);
      },
      head(r, c) {
        q(r, cyl(0.4, 0.5, 1.3, 'y', 14), rb, 0, 15.85, 0.05);
        c.hu(
          r,
          'z',
          [
            [-1.5, 0, 16.9, 0.14, 0.16, 2],
            [-0.7, 0, 16.7, 0.6, 0.6, 2],
            [0.2, 0, 16.55, 0.72, 0.74, 1.9],
            [0.85, 0, 16.3, 0.5, 0.5, 1.7],
            [1.35, 0, 16.05, 0.1, 0.16, 1.8]
          ],
          c.W
        );
        /* 目: 横に細い一本線 */
        EYEO = c.hu(
          r,
          'z',
          [
            [0.45, 0, 16.53, 0.72, 0.13, 2],
            [0.86, 0, 16.47, 0.54, 0.13, 2],
            [1.12, 0, 16.41, 0.26, 0.08, 2]
          ],
          c.L
        );
        /* 後ろへ流れる冠羽 */
        c.hu(
          r,
          'z',
          [
            [0.7, 0, 17.1, 0.08, 0.1, 2],
            [-0.6, 0, 17.5, 0.12, 0.3, 2],
            [-2.2, 0, 18.05, 0.04, 0.12, 2]
          ],
          c.C
        );
        for (const s of S2)
          c.hu(
            r,
            'z',
            [
              [0.5, s * 0.7, 16.35, 0.08, 0.2, 2],
              [-0.6, s * 0.82, 16.55, 0.12, 0.3, 2],
              [-2.0, s * 0.95, 17.05, 0.03, 0.08, 2]
            ],
            c.K
          );
      },
      shoulder(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [2.55, s * 0.2, 0, 0.36, 0.5, 2],
            [1.9, s * 0.5, 0, 1.0, 1.16, 1.9],
            [0.7, s * 0.62, 0, 0.94, 1.1, 1.8],
            [-0.7, s * 0.6, 0, 0.36, 0.5, 1.9],
            [-1.3, s * 0.6, 0, 0.06, 0.1, 2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [1.9, s * 1.42, 0, 0.1, 0.3, 2],
            [0.9, s * 1.54, 0, 0.14, 0.46, 1.9],
            [-0.5, s * 1.02, 0, 0.05, 0.12, 2]
          ],
          c.C
        );
      },
      fore(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.7, s * 0.1, 0, 0.42, 0.5, 2],
            [0.7, s * 0.16, -0.05, 0.72, 0.84, 1.8],
            [-0.9, s * 0.12, 0, 0.52, 0.62, 1.8],
            [-1.6, s * 0.08, 0, 0.4, 0.46, 2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [1.9, s * 0.74, -0.3, 0.06, 0.16, 2],
            [0.4, s * 0.92, -0.3, 0.1, 0.46, 2],
            [-1.4, s * 0.72, -0.1, 0.05, 0.12, 2]
          ],
          c.K
        );
      }
    });
  /* ===== 割符: 真ん中から左右に割れて、2機になる(動きは src/game/aibou.js) =====
     wari=合体 wariL=白い側 wariR=黒い側。割れた所は、中の骨組みがむき出しになる */
  /* ===== 椿: 白磁の姉。流線形の殻と、見せる機械の関節 ===== */
  B.tsubaki = P =>
    naka(P, {
      tk: 0.8,
      gs: 1.02,
      fx: 0.86,
      ft: 0.86,
      bul: 0.4,
      hot: '#ffb46a',
      hand: 0.95,
      J: {
        H: [1.42, 10.75, 0],
        N: [1.5, 6.6, 0.75],
        A: [1.5, 2.3, -0.55],
        W: 11.9,
        K: 15.5,
        Sh: [1.86, 14.5, 0],
        E: [2.6, 11.7, -0.4],
        w: [3.1, 8.9, 0.5]
      },
      thigh(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [2.35, s * 0.3, -0.05, 0.62, 0.8, 2],
            [1.5, s * 0.3, 0.02, 0.98, 1.08, 2],
            [0.2, s * 0.2, 0.12, 0.88, 1.0, 2],
            [-1.2, s * 0.05, 0.14, 0.56, 0.66, 2],
            [-2.1, 0, 0.12, 0.38, 0.46, 2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [1.9, s * 1.2, 0, 0.05, 0.16, 2],
            [0.6, s * 1.14, 0.08, 0.08, 0.36, 2],
            [-1.3, s * 0.6, 0.12, 0.04, 0.08, 2]
          ],
          c.K
        );
      },
      shin(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [2.9, 0, 0.75, 0.08, 0.1, 2],
            [2.1, 0, 0.55, 0.5, 0.52, 1.7],
            [0.9, 0, 0.05, 0.68, 0.98, 1.6],
            [-0.9, 0, 0, 0.42, 0.6, 1.7],
            [-2.4, 0, 0.05, 0.26, 0.32, 2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [2.5, 0, 0.98, 0.06, 0.06, 2],
            [1.4, 0, 1.0, 0.16, 0.12, 1.8],
            [-1.6, 0, 0.5, 0.03, 0.04, 2]
          ],
          c.C
        );
        /* ふくらはぎから後ろへ流れる羽 */
        c.hu(
          g,
          'y',
          [
            [1.4, s * 0.45, -0.7, 0.08, 0.2, 2],
            [0.2, s * 0.55, -1.2, 0.1, 0.5, 2],
            [-2.0, s * 0.6, -1.9, 0.03, 0.1, 2]
          ],
          c.K
        );
        nozzle(g, [0, -0.5, -0.95], 0.3, 0.7, [0.25, 0, 0], '#ffb46a');
      },
      foot(F, s, c) {
        /* かかとの高い、細い足。足首は機械の軸を見せる */
        q(F, cyl(0.2, 0.24, 1.0, 'y', 12), st, 0, 1.85, -0.35);
        c.hu(
          F,
          'y',
          [
            [2.0, 0, -0.4, 0.34, 0.4, 2],
            [1.5, 0, -0.3, 0.42, 0.52, 2],
            [0.9, 0, -0.1, 0.3, 0.4, 2]
          ],
          c.W
        );
        c.hu(
          F,
          'z',
          [
            [-0.9, 0, 1.15, 0.26, 0.42, 2],
            [0, 0, 1.0, 0.44, 0.6, 1.9],
            [1.1, 0, 0.5, 0.46, 0.42, 1.9],
            [2.4, 0, 0.2, 0.2, 0.17, 2],
            [2.8, 0, 0.14, 0.04, 0.06, 2]
          ],
          c.W
        );
        c.hu(
          F,
          'y',
          [
            [1.3, 0, -0.85, 0.24, 0.26, 2],
            [0.6, 0, -1.0, 0.13, 0.15, 2],
            [0.02, 0, -1.05, 0.12, 0.14, 2]
          ],
          c.K
        );
        c.hu(
          F,
          'z',
          [
            [1.0, 0, 0.12, 0.42, 0.1, 2.4],
            [2.3, 0, 0.1, 0.2, 0.08, 2.2]
          ],
          c.K
        );
      },
      hips(r, c) {
        c.hu(
          r,
          'y',
          [
            [12.4, 0, 0, 0.6, 0.55, 2],
            [11.8, 0, 0, 1.15, 0.85, 2],
            [11.1, 0, 0, 1.95, 1.15, 2.1],
            [10.5, 0, 0.02, 1.9, 1.15, 2.1],
            [9.8, 0, 0.1, 0.95, 0.9, 2],
            [9.1, 0, 0.2, 0.2, 0.4, 2]
          ],
          c.W
        );
        /* 腰から後ろへ流れる、長い燕尾の装甲。前は開けて脚を見せる */
        for (const s of S2) {
          c.hu(
            r,
            'y',
            [
              [0.5, 0, 0, 0.2, 0.6, 2],
              [-0.8, s * 0.35, -0.3, 0.26, 1.0, 1.8],
              [-4.0, s * 0.95, -1.5, 0.18, 0.95, 1.8],
              [-7.2, s * 1.2, -2.6, 0.03, 0.14, 2]
            ],
            c.W,
            [s * 1.75, 11.1, -0.45],
            [0, 0, s * 0.14]
          );
          c.hu(
            r,
            'y',
            [
              [-0.9, s * 0.62, -0.3, 0.05, 0.5, 2],
              [-4.0, s * 1.14, -1.5, 0.05, 0.5, 2],
              [-6.4, s * 1.22, -2.3, 0.03, 0.14, 2]
            ],
            c.C,
            [s * 1.75, 11.1, -0.45],
            [0, 0, s * 0.14]
          );
        }
      },
      body(r, c) {
        /* 腰は殻をかぶせず、背骨の輪と細い油圧棒を見せる */
        for (let i = 0; i < 4; i++) q(r, cyl(0.5, 0.5, 0.2, 'y', 18), i % 2 ? st : rb, 0, 12.0 + i * 0.27, 0.02);
        for (const s of S2) q(r, cyl(0.1, 0.1, 1.5, 'y', 8), st, s * 0.6, 12.5, 0.25, 0, 0, s * -0.12);
        /* 胸: 一枚の甲羅のように、前へなめらかに張る */
        c.hu(
          r,
          'y',
          [
            [15.5, 0, -0.05, 0.42, 0.42, 2],
            [14.95, 0, 0.1, 1.3, 0.82, 2],
            [14.1, 0, 0.3, 1.3, 1.02, 1.9],
            [13.3, 0, 0.18, 0.84, 0.78, 2],
            [12.8, 0, 0.05, 0.56, 0.54, 2]
          ],
          c.W
        );
        c.hu(
          r,
          'y',
          [
            [15.0, 0, 0.86, 0.12, 0.1, 2],
            [14.2, 0, 1.26, 0.3, 0.14, 2],
            [13.3, 0, 0.92, 0.12, 0.1, 2],
            [12.8, 0, 0.56, 0.04, 0.05, 2]
          ],
          c.K
        );
        q(r, new T.SphereGeometry(0.2, 16, 12), c.L, 0, 14.4, 1.1);
        /* 高い襟 */
        for (const s of S2)
          c.hu(
            r,
            'y',
            [
              [16.5, s * 0.7, -0.35, 0.04, 0.14, 2],
              [15.9, s * 0.62, -0.1, 0.08, 0.44, 2],
              [15.1, s * 0.58, 0.05, 0.18, 0.52, 2]
            ],
            c.K
          );
        bkIn(r);
        c.hu(
          r,
          'y',
          [
            [15.1, 0, -0.6, 0.5, 0.34, 2],
            [14.1, 0, -0.85, 0.72, 0.48, 2],
            [12.9, 0, -0.6, 0.4, 0.28, 2]
          ],
          c.K
        );
        for (const s of S2) nozzle(r, [s * 0.42, 13.0, -1.15], 0.3, 0.7, [0.35, 0, 0], '#ffb46a');
        bkOut(r, r);
      },
      head(r, c) {
        q(r, cyl(0.24, 0.3, 1.1, 'y', 14), rb, 0, 16.0, 0);
        for (const y of [15.75, 16.1]) q(r, cyl(0.32, 0.32, 0.1, 'y', 16), st, 0, y, 0);
        /* 小さな流線形の頭。顔は細い一本の面と、右目のレンズ */
        c.hu(
          r,
          'z',
          [
            [-1.35, 0, 17.55, 0.16, 0.2, 2],
            [-0.6, 0, 17.4, 0.62, 0.7, 2],
            [0.2, 0, 17.3, 0.7, 0.8, 1.9],
            [0.72, 0, 17.05, 0.46, 0.6, 1.7],
            [0.98, 0, 16.85, 0.12, 0.24, 1.8]
          ],
          c.W
        );
        c.hu(
          r,
          'z',
          [
            [0.2, 0, 17.36, 0.73, 0.2, 2.1],
            [0.66, 0, 17.3, 0.58, 0.2, 2],
            [0.96, 0, 17.22, 0.26, 0.13, 2]
          ],
          c.D
        );
        EYEO = q(r, new T.SphereGeometry(0.15, 16, 12).scale(1.5, 0.8, 0.7), c.L, 0.3, 17.3, 0.82);
        q(r, new T.SphereGeometry(0.09, 12, 8).scale(1.5, 0.8, 0.7), c.L, -0.3, 17.3, 0.84);
        for (const s of S2)
          c.hu(
            r,
            'y',
            [
              [17.9, s * 0.66, 0.2, 0.06, 0.12, 2],
              [17.2, s * 0.78, 0.15, 0.1, 0.3, 2],
              [15.9, s * 0.72, 0.35, 0.03, 0.06, 2]
            ],
            c.K
          );
        /* 節でつながった長い一つ結び。機械の尾のように、しなって垂れる */
        q(r, cyl(0.34, 0.34, 0.3, 'z', 16), c.C, 0, 17.95, -1.1);
        const L = [
          [17.9, -1.75, 0.5, -0.9],
          [16.4, -2.75, 0.56, -0.35],
          [14.7, -3.2, 0.54, -0.12],
          [13.0, -3.35, 0.5, 0.02],
          [11.4, -3.25, 0.44, 0.12],
          [9.9, -2.95, 0.36, 0.24]
        ];
        L.forEach(([y, z, w, a], i) => {
          const o = new T.Group();
          o.position.set(0, y, z);
          o.rotation.x = -a;
          r.add(o);
          c.hu(
            o,
            'y',
            [
              [0.75, 0, 0, w * 0.55, w * 0.4, 2],
              [0.35, 0, 0, w, w * 0.62, 1.8],
              [-0.6, 0, 0, w * 0.72, w * 0.46, 1.8],
              [-0.95, 0, 0, w * 0.3, w * 0.2, 2]
            ],
            i > 3 ? c.C : c.W
          );
          q(o, new T.SphereGeometry(w * 0.4, 12, 8), rb, 0, 0.85, 0);
        });
      },
      shoulder(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.62, -s * 0.12, 0, 0.14, 0.2, 2],
            [1.25, s * 0.06, 0, 0.46, 0.52, 2],
            [0.4, s * 0.14, -0.03, 0.44, 0.52, 2],
            [-0.9, s * 0.1, -0.05, 0.26, 0.3, 2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [1.2, s * 0.5, 0, 0.04, 0.16, 2],
            [0.4, s * 0.56, -0.05, 0.06, 0.24, 2],
            [-0.7, s * 0.36, -0.1, 0.03, 0.05, 2]
          ],
          c.C
        );
      },
      fore(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.5, 0, 0, 0.22, 0.26, 2],
            [0.6, s * 0.03, -0.05, 0.38, 0.46, 2],
            [-1.4, 0, 0, 0.25, 0.29, 2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [2.1, s * 0.4, -0.6, 0.03, 0.04, 2],
            [0.5, s * 0.5, -0.4, 0.08, 0.36, 2],
            [-1.3, s * 0.36, -0.1, 0.04, 0.1, 2]
          ],
          c.K
        );
      }
    });
  /* ===== 轟: 背中に丸いスピーカーを背負った、音で戦う機体 ===== */
  B.todoro = P =>
    naka(P, {
      tk: 0.8,
      gs: 1.02,
      fx: 0.9,
      ft: 0.95,
      bul: 0.35,
      hot: '#7dffd0',
      hand: 1.0,
      J: {
        H: [1.12, 10.2, 0],
        N: [1.18, 6.3, 0.75],
        A: [1.2, 2.0, -0.5],
        W: 11.4,
        K: 15.1,
        Sh: [1.8, 14.0, 0],
        E: [2.62, 11.3, -0.35],
        w: [3.0, 8.6, 0.6]
      },
      thigh(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.9, s * 0.1, 0.05, 0.45, 0.55, 2],
            [0.8, s * 0.16, 0.12, 0.92, 1.0, 2],
            [-0.8, s * 0.06, 0.14, 0.66, 0.76, 2],
            [-1.8, 0, 0.1, 0.32, 0.38, 2]
          ],
          c.K
        );
      },
      shin(g, s, c) {
        /* 下へ広がる、一枚の長い殻 */
        c.hu(
          g,
          'y',
          [
            [2.8, 0, 0.72, 0.1, 0.12, 2],
            [2.0, 0, 0.5, 0.56, 0.56, 1.9],
            [0.6, 0, 0.1, 0.64, 0.84, 1.9],
            [-1.0, 0, 0.1, 0.66, 0.8, 1.9],
            [-2.7, 0, 0.12, 0.84, 1.02, 1.9]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [-2.5, 0, 0.12, 0.86, 1.04, 1.9],
            [-2.6, 0, 0.12, 0.9, 1.08, 1.9],
            [-2.72, 0, 0.12, 0.86, 1.04, 1.9]
          ],
          c.L
        );
        nozzle(g, [0, -0.6, -0.95], 0.36, 0.8, [0.25, 0, 0], '#7dffd0');
      },
      foot(F, s, c) {
        c.hu(
          F,
          'y',
          [
            [2.3, 0, -0.45, 0.4, 0.46, 2],
            [1.4, 0, -0.35, 0.46, 0.6, 2],
            [0.7, 0, -0.2, 0.4, 0.6, 2]
          ],
          c.K
        );
        c.hu(
          F,
          'z',
          [
            [-1.2, 0, 0.55, 0.34, 0.45, 2.1],
            [-0.2, 0, 0.8, 0.56, 0.68, 2],
            [1.0, 0, 0.5, 0.56, 0.46, 1.9],
            [2.3, 0, 0.24, 0.32, 0.22, 2],
            [2.8, 0, 0.18, 0.06, 0.1, 2]
          ],
          c.K
        );
        q(F, blob(0.9, 0.28, 0.9, { b: 0.08 }), c.D, 0, 0.16, -0.7);
      },
      hips(r, c) {
        c.hu(
          r,
          'y',
          [
            [11.6, 0, 0, 0.6, 0.55, 2],
            [10.8, 0, 0, 1.4, 1.0, 2],
            [10.0, 0, 0.1, 1.5, 1.0, 2],
            [9.0, 0, 0.3, 0.3, 0.4, 2]
          ],
          c.D
        );
        /* 腰骨の上に、細い板を左右1枚ずつ */
        c.hu(
          r,
          'y',
          [
            [11.5, 0, 0, 0.7, 0.62, 2],
            [10.9, 0, 0, 1.42, 1.0, 2],
            [10.35, 0, 0.04, 1.5, 1.02, 2.1],
            [9.6, 0, 0.12, 0.8, 0.86, 2],
            [8.9, 0, 0.2, 0.2, 0.4, 2]
          ],
          c.W
        );
        for (const s of S2) {
          c.hu(
            r,
            'y',
            [
              [0.6, 0, 0, 0.12, 0.4, 2],
              [-0.4, s * 0.22, 0, 0.2, 0.9, 2],
              [-1.9, s * 0.42, -0.1, 0.14, 0.7, 2],
              [-2.9, s * 0.4, -0.25, 0.03, 0.12, 2]
            ],
            c.K,
            [s * 1.42, 10.9, 0],
            [0, 0, s * 0.06]
          );
          c.hu(
            r,
            'y',
            [
              [-0.3, s * 0.42, 0, 0.04, 0.12, 2],
              [-1.6, s * 0.58, -0.1, 0.05, 0.16, 2],
              [-2.5, s * 0.46, -0.2, 0.02, 0.05, 2]
            ],
            c.L,
            [s * 1.42, 10.9, 0],
            [0, 0, s * 0.06]
          );
        }
      },
      body(r, c) {
        for (let i = 0; i < 4; i++) q(r, cyl(0.5, 0.5, 0.18, 'y', 18), i % 2 ? st : rb, 0, 11.5 + i * 0.24, 0);
        c.hu(
          r,
          'y',
          [
            [15.0, 0, -0.05, 0.45, 0.42, 2],
            [14.45, 0, 0.08, 1.2, 0.82, 2],
            [13.6, 0, 0.26, 1.3, 1.02, 2],
            [12.8, 0, 0.12, 0.9, 0.78, 2],
            [12.3, 0, 0, 0.6, 0.55, 2]
          ],
          c.K
        );
        /* 胸の前合わせ */
        for (const s of S2)
          c.hu(
            r,
            'y',
            [
              [14.8, s * 0.5, 0.55, 0.12, 0.12, 2],
              [13.8, s * 0.52, 1.14, 0.22, 0.14, 2],
              [12.6, s * 0.22, 0.72, 0.05, 0.06, 2]
            ],
            c.W
          );
        bkIn(r);
        /* 背中の丸い低音スピーカー */
        q(r, cyl(1.25, 1.05, 0.7, 'z', 32), c.W, 0, 13.6, -1.15);
        q(r, cyl(1.0, 0.45, 0.35, 'z', 32), c.D, 0, 13.6, -1.42);
        q(r, new T.TorusGeometry(1.1, 0.08, 8, 40), c.L, 0, 13.6, -1.52);
        for (const s of S2) nozzle(r, [s * 0.75, 12.4, -1.0], 0.3, 0.7, [0.35, 0, 0], '#7dffd0');
        bkOut(r, r);
      },
      head(r, c) {
        q(r, cyl(0.26, 0.32, 0.5, 'y', 14), rb, 0, 15.06, 0);
        c.hu(
          r,
          'z',
          [
            [-0.9, 0, 16.25, 0.3, 0.4, 2],
            [-0.2, 0, 16.2, 0.72, 0.82, 2],
            [0.45, 0, 16.05, 0.66, 0.74, 1.9],
            [0.86, 0, 15.85, 0.24, 0.4, 1.9]
          ],
          c.W
        );
        /* 頭の後ろから、あごの横へ丸く回り込む殻(短い髪の形) */
        c.hu(
          r,
          'y',
          [
            [17.25, 0, -0.15, 0.2, 0.25, 2],
            [16.95, 0, -0.18, 0.72, 0.8, 2],
            [16.25, 0, -0.35, 0.95, 0.86, 2],
            [15.55, 0, -0.5, 0.92, 0.66, 2],
            [15.3, 0, -0.55, 0.6, 0.4, 2]
          ],
          c.K
        );
        for (const s of S2)
          c.hu(
            r,
            'y',
            [
              [16.75, s * 0.7, 0.3, 0.1, 0.3, 2],
              [16.05, s * 0.84, 0.3, 0.14, 0.44, 2],
              [15.25, s * 0.8, 0.45, 0.05, 0.12, 2]
            ],
            c.K
          );
        /* 横一本の目 */
        EYEO = c.hu(
          r,
          'z',
          [
            [0.35, 0, 16.15, 0.66, 0.11, 2.4],
            [0.8, 0, 16.11, 0.4, 0.1, 2.2],
            [0.93, 0, 16.09, 0.16, 0.06, 2]
          ],
          c.L
        );
      },
      shoulder(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.7, -s * 0.05, 0, 0.18, 0.24, 2],
            [1.3, s * 0.1, 0, 0.54, 0.6, 2],
            [0.5, s * 0.15, 0, 0.52, 0.58, 2],
            [-0.5, s * 0.14, 0, 0.3, 0.34, 2]
          ],
          c.W
        );
      },
      fore(g, s, c) {
        /* 手首へ向かって広がる袖 */
        c.hu(
          g,
          'y',
          [
            [1.4, 0, 0, 0.26, 0.3, 2],
            [0.4, 0, 0, 0.44, 0.52, 2],
            [-1.3, 0, 0, 0.7, 0.8, 2],
            [-1.42, 0, 0, 0.55, 0.62, 2]
          ],
          c.K
        );
        q(g, new T.TorusGeometry(0.68, 0.07, 8, 32).rotateX(PI / 2).scale(1, 1, 1.13), c.L, 0, -1.32, 0);
      }
    });

  const wari = side => P => {
    /* その側に殻があるか。色は左が白、右が黒 */
    const has = s => !side || s === side,
      col = (c, s) => (s > 0 ? c.W : c.K),
      sub = (c, s) => (s > 0 ? c.K : c.W);
    const rod = (g, x, y, z, l, k = 0.13, rx = 0, rz = 0) => q(g, cyl(k, k, l, 'y', 8), st, x, y, z, rx, 0, rz);
    return naka(P, {
      tk: 1.05,
      gs: 1.12,
      fx: 1,
      ft: 1.05,
      bul: 0.35,
      hot: '#d8ff5a',
      hand: 1.12,
      J: {
        H: [1.6, 10.2, 0],
        N: [2.1, 6.3, 0.75],
        A: [2.4, 1.7, -0.45],
        W: 11,
        K: 15.5,
        Sh: [3.3, 14.3, 0],
        E: [4.15, 11.2, -0.35],
        w: [4.25, 8.4, 0.6]
      },
      thigh(g, s, c) {
        if (!has(s)) {
          rod(g, s * 0.45, 0, 0.3, 3.0);
          rod(g, -s * 0.35, 0, -0.35, 3.0);
          q(g, cyl(0.5, 0.42, 1.2, 'y', 12), rb, 0, 0.7, 0);
          return;
        }
        c.hu(
          g,
          'y',
          [
            [1.8, s * 0.12, 0.05, 0.5, 0.66, 2],
            [0.7, s * 0.2, 0.2, 0.98, 1.14, 1.7],
            [-0.8, s * 0.1, 0.18, 0.76, 0.94, 1.7],
            [-1.5, 0, 0.1, 0.42, 0.54, 2]
          ],
          col(c, s)
        );
        c.hu(
          g,
          'y',
          [
            [1.2, s * 0.98, 0.1, 0.06, 0.26, 2],
            [0.2, s * 1.12, 0.14, 0.12, 0.44, 2],
            [-1.0, s * 0.8, 0.12, 0.04, 0.14, 2]
          ],
          sub(c, s)
        );
      },
      shin(g, s, c) {
        nozzle(g, [0, -1.0, -1.05], 0.42, 0.9, [0.25, 0, 0], '#d8ff5a');
        if (!has(s)) {
          rod(g, s * 0.4, 0, 0.35, 3.6);
          rod(g, -s * 0.4, 0, 0.35, 3.6);
          q(g, cyl(0.42, 0.34, 1.6, 'y', 12), rb, 0, 0.9, -0.3);
          return;
        }
        c.hu(
          g,
          'y',
          [
            [3.1, 0, 0.7, 0.12, 0.14, 2],
            [2.2, 0, 0.6, 0.72, 0.7, 1.6],
            [0.7, 0, 0.2, 0.98, 1.18, 1.5],
            [-1.0, 0, 0.1, 0.84, 1.0, 1.6],
            [-2.4, 0, 0.05, 0.58, 0.64, 1.9]
          ],
          col(c, s)
        );
        c.hu(
          g,
          'y',
          [
            [2.4, 0, 1.16, 0.05, 0.06, 2],
            [0.9, 0, 1.32, 0.1, 0.1, 2],
            [-1.8, 0, 0.84, 0.04, 0.05, 2]
          ],
          c.C
        );
      },
      foot(F, s, c) {
        if (!has(s)) {
          q(F, cyl(0.3, 0.34, 1.2, 'y', 12), rb, 0, 1.0, -0.4);
          c.hu(
            F,
            'z',
            [
              [-1.2, 0, 0.35, 0.3, 0.3, 2.2],
              [0, 0, 0.55, 0.34, 0.5, 2.2],
              [1.9, 0, 0.22, 0.34, 0.2, 2.2]
            ],
            c.D
          );
          return;
        }
        c.hu(
          F,
          'z',
          [
            [-1.4, 0, 0.5, 0.36, 0.44, 2.2],
            [-0.4, 0, 0.74, 0.62, 0.68, 2],
            [1.0, 0, 0.46, 0.66, 0.44, 1.9],
            [2.6, 0, 0.2, 0.28, 0.18, 2]
          ],
          col(c, s)
        );
      },
      hips(r, c) {
        for (const s of S2) {
          if (!has(s)) {
            q(r, cyl(0.45, 0.45, 1.0, 'x', 14), rb, s * 0.7, 10.2, 0);
            continue;
          }
          c.hu(
            r,
            'y',
            [
              [11.1, s * 0.56, 0.05, 0.5, 0.95, 2.1],
              [10.2, s * 0.66, 0.25, 0.6, 1.2, 2],
              [8.9, s * 0.4, 0.55, 0.34, 0.62, 1.8],
              [8.0, s * 0.16, 0.6, 0.08, 0.12, 2]
            ],
            col(c, s)
          );
          c.hu(
            r,
            'y',
            [
              [0.5, 0, 0, 0.26, 0.7, 2],
              [-1.0, s * 0.18, 0, 0.32, 1.1, 1.7],
              [-3.0, s * 0.25, -0.3, 0.16, 0.6, 1.8],
              [-3.9, s * 0.2, -0.5, 0.03, 0.08, 2]
            ],
            sub(c, s),
            [s * 1.95, 10.7, -0.1],
            [0, 0, s * 0.18]
          );
        }
      },
      body(r, c) {
        /* 割れ目の光る芯。割れた後は、ここがむき出しになる */
        c.hu(
          r,
          'y',
          [
            [15.3, 0, 0.1, 0.07, 0.7, 2.4],
            [13.6, 0, 0.5, 0.07, 1.36, 2.4],
            [11.2, 0, 0.1, 0.07, 0.76, 2.4]
          ],
          c.L
        );
        for (const s of S2) {
          if (!has(s)) {
            for (let i = 0; i < 4; i++) {
              const y = 14.7 - i * 0.85,
                w = 1.7 - i * 0.24;
              q(
                r,
                new T.TorusGeometry(0.75 + (3 - i) * 0.08, 0.13, 8, 18, PI).rotateY(PI / 2),
                st,
                s * w * 0.42,
                y,
                0.1,
                PI / 2,
                0,
                s > 0 ? 0 : 0
              );
              q(r, cyl(0.12, 0.12, w, 'x', 8), st, s * w * 0.5, y, 0.75);
              q(r, cyl(0.12, 0.12, w, 'x', 8), st, s * w * 0.5, y, -0.6);
              rod(r, s * w, y - 0.1, 0.08, 0.5, 0.16);
            }
            q(r, cyl(0.62, 0.62, 1.5, 'y', 18), c.D, s * 0.7, 13.4, 0.1);
            q(r, cyl(0.66, 0.66, 0.16, 'y', 18), c.L, s * 0.7, 13.6, 0.1);
            continue;
          }
          c.hu(
            r,
            'y',
            [
              [15.5, s * 0.62, 0, 0.48, 0.9, 2.2],
              [14.7, s * 1.18, 0.36, 1.05, 1.34, 1.9],
              [13.5, s * 1.1, 0.62, 1.0, 1.66, 1.6],
              [12.2, s * 0.76, 0.36, 0.68, 1.22, 1.7],
              [11.1, s * 0.56, 0.08, 0.48, 0.92, 2]
            ],
            col(c, s)
          );
          c.hu(
            r,
            'y',
            [
              [14.8, s * 1.3, 1.36, 0.36, 0.2, 2.1],
              [14.1, s * 1.34, 1.72, 0.5, 0.2, 2],
              [13.0, s * 0.92, 1.68, 0.18, 0.14, 2]
            ],
            sub(c, s)
          );
        }
        bkIn(r);
        for (const s of S2) {
          if (has(s))
            c.hu(
              r,
              'y',
              [
                [15.4, s * 0.8, -1.1, 0.4, 0.4, 2],
                [14.0, s * 1.0, -1.6, 0.72, 0.8, 2],
                [12.0, s * 0.8, -1.4, 0.5, 0.6, 2]
              ],
              sub(c, s)
            );
          nozzle(r, [s * 0.8, 12.0, -1.6], 0.46, 0.9, [0.3, 0, 0], '#d8ff5a');
        }
        bkOut(r, r);
      },
      head(r, c) {
        q(r, cyl(0.4, 0.48, 0.8, 'y', 14), rb, 0, 15.8, 0.05);
        q(r, blob(0.12, 1.0, 1.5, { b: 0.05 }), c.L, 0, 16.75, 0);
        for (const s of S2) {
          if (!has(s)) {
            /* 殻のない側: 中身の頭と、丸いレンズ */
            c.hu(
              r,
              'z',
              [
                [-0.9, s * 0.22, 16.7, 0.2, 0.4, 2],
                [0, s * 0.3, 16.7, 0.3, 0.6, 2],
                [0.7, s * 0.26, 16.6, 0.24, 0.4, 2]
              ],
              c.D
            );
            const e = q(r, cyl(0.24, 0.24, 0.4, 'z', 18), c.L, s * 0.32, 16.75, 0.72);
            EYEO = EYEO && side ? e : e;
            continue;
          }
          c.hu(
            r,
            'z',
            [
              [-1.4, s * 0.24, 17.2, 0.12, 0.2, 2],
              [-0.6, s * 0.4, 16.95, 0.36, 0.7, 2],
              [0.3, s * 0.42, 16.85, 0.38, 0.8, 1.9],
              [0.95, s * 0.3, 16.6, 0.26, 0.5, 1.7],
              [1.35, s * 0.12, 16.4, 0.05, 0.14, 2]
            ],
            col(c, s)
          );
          const v = c.hu(
            r,
            'z',
            [
              [0.35, s * 0.46, 16.88, 0.38, 0.1, 2],
              [0.9, s * 0.34, 16.8, 0.26, 0.1, 2],
              [1.12, s * 0.2, 16.74, 0.12, 0.06, 2]
            ],
            c.L
          );
          if (!side || s === side) EYEO = v;
          c.hu(
            r,
            'z',
            [
              [0.5, s * 0.42, 17.55, 0.05, 0.08, 2],
              [-0.6, s * 0.52, 17.9, 0.08, 0.26, 2],
              [-1.9, s * 0.6, 18.5, 0.02, 0.06, 2]
            ],
            sub(c, s)
          );
        }
      },
      shoulder(g, s, c) {
        if (!has(s)) {
          q(g, cyl(0.62, 0.62, 0.9, 'x', 16), rb, s * 0.2, 1.3, 0);
          rod(g, s * 0.4, -0.2, 0.2, 2.2);
          return;
        }
        c.hu(
          g,
          'y',
          [
            [2.7, s * 0.2, 0, 0.3, 0.45, 2],
            [1.9, s * 0.52, 0, 1.08, 1.24, 1.8],
            [0.6, s * 0.66, 0, 1.0, 1.16, 1.6],
            [-0.9, s * 0.6, 0, 0.3, 0.44, 1.8]
          ],
          col(c, s)
        );
        c.hu(
          g,
          'y',
          [
            [2.0, s * 1.54, 0, 0.06, 0.3, 2],
            [0.8, s * 1.64, 0, 0.1, 0.46, 2],
            [-0.5, s * 0.98, 0, 0.04, 0.1, 2]
          ],
          c.C
        );
      },
      fore(g, s, c) {
        if (!has(s)) {
          rod(g, s * 0.32, 0, 0.2, 2.8);
          rod(g, -s * 0.3, 0, -0.2, 2.8);
          return;
        }
        c.hu(
          g,
          'y',
          [
            [1.7, 0, 0, 0.44, 0.52, 2],
            [0.6, s * 0.12, -0.05, 0.78, 0.9, 1.7],
            [-1.0, s * 0.08, 0, 0.58, 0.7, 1.7],
            [-1.6, 0, 0, 0.42, 0.48, 2]
          ],
          col(c, s)
        );
        c.hu(
          g,
          'y',
          [
            [1.9, s * 0.7, -0.4, 0.05, 0.12, 2],
            [0.4, s * 0.88, -0.3, 0.1, 0.42, 2],
            [-1.3, s * 0.64, -0.1, 0.04, 0.12, 2]
          ],
          sub(c, s)
        );
      }
    });
  };
  B.wari = wari(0);
  B.wariL = wari(1);
  B.wariR = wari(-1);
  /* ===== 騎士: 西洋の板金鎧。うね(稜線)の立った板を何枚も重ね、背中に板のマントを下げる =====
     S の6つ目(四角さ)を1.5前後にすると、まん中に稜線が立つ */
  B.kishi = P =>
    naka(P, {
      tk: 1.05,
      gs: 1.22,
      fx: 1,
      ft: 1.12,
      hand: 1.15,
      metal: 1,
      bul: 0.08,
      hot: '#ffd9a0',
      J: {
        H: [1.7, 9.8, 0],
        N: [2.25, 6.0, 0.7],
        A: [2.65, 1.6, -0.4],
        W: 11,
        K: 15.55,
        Sh: [3.35, 14.35, 0],
        E: [4.25, 11.35, -0.3],
        w: [4.4, 8.6, 0.7]
      },
      thigh(g, s, c) {
        /* 腿当て: 前をおおう1枚と、裏の板 */
        c.hu(
          g,
          'y',
          [
            [1.8, s * 0.12, 0.1, 0.5, 0.62, 1.7],
            [0.9, s * 0.16, 0.16, 0.86, 0.96, 1.6],
            [-0.6, s * 0.08, 0.14, 0.7, 0.82, 1.6],
            [-1.35, 0, 0.12, 0.56, 0.66, 1.7]
          ],
          c.W
        );
        for (const y of [0.35, -0.35])
          c.hu(
            g,
            'y',
            [
              [y + 0.12, s * 0.12, 0.15, 0.74, 0.84, 1.6],
              [y, s * 0.12, 0.16, 0.9, 1.0, 1.6],
              [y - 0.12, s * 0.12, 0.15, 0.74, 0.84, 1.6]
            ],
            c.C
          );
      },
      shin(g, s, c) {
        /* 膝当て: 外へ張り出す翼つき */
        c.hu(
          g,
          'y',
          [
            [3.05, 0, 0.62, 0.12, 0.1, 1.5],
            [2.5, 0, 0.72, 0.66, 0.5, 1.5],
            [1.95, 0, 0.62, 0.6, 0.46, 1.5],
            [1.5, 0, 0.45, 0.3, 0.3, 1.6]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [2.95, s * 0.82, 0.1, 0.06, 0.12, 2],
            [2.4, s * 0.98, 0.0, 0.12, 0.72, 2],
            [1.8, s * 0.82, 0.1, 0.06, 0.12, 2]
          ],
          c.C
        );
        /* すね当て */
        c.hu(
          g,
          'y',
          [
            [1.75, 0, 0.12, 0.6, 0.66, 1.6],
            [0.7, 0, 0.02, 0.8, 0.96, 1.5],
            [-0.8, 0, 0.05, 0.58, 0.68, 1.5],
            [-1.9, 0, 0.1, 0.52, 0.58, 1.6],
            [-2.35, 0, 0.12, 0.66, 0.7, 1.7]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [-2.0, 0, 0.12, 0.6, 0.66, 1.7],
            [-2.2, 0, 0.12, 0.74, 0.8, 1.7],
            [-2.42, 0, 0.12, 0.62, 0.68, 1.7]
          ],
          c.C
        );
      },
      foot(F, s, c) {
        /* 鉄靴: つま先へ重なる4枚 */
        c.hu(
          F,
          'z',
          [
            [-1.75, 0, 0.45, 0.34, 0.42, 2.2],
            [-0.7, 0, 0.8, 0.66, 0.78, 2],
            [0.4, 0, 0.62, 0.72, 0.62, 1.8]
          ],
          c.W
        );
        for (let i = 0; i < 3; i++) {
          const z = 0.35 + i * 0.72,
            w = 0.82 - i * 0.12,
            h = 0.62 - i * 0.15;
          c.hu(
            F,
            'z',
            [
              [z - 0.12, 0, h * 0.85, w * 0.86, h * 0.85, 1.7],
              [z + 0.2, 0, h, w, h, 1.7],
              [z + 0.95, 0, h * 0.72, w * 0.8, h * 0.6, 1.7]
            ],
            i === 1 ? c.K : c.W
          );
        }
        c.hu(
          F,
          'z',
          [
            [2.3, 0, 0.26, 0.42, 0.26, 1.8],
            [2.8, 0, 0.2, 0.26, 0.18, 1.8],
            [3.3, 0, 0.12, 0.06, 0.08, 2]
          ],
          c.C
        );
      },
      hips(r, c) {
        /* 腰の重ね板(蛇腹状に3段)と、左右前後の草摺り */
        for (let i = 0; i < 3; i++)
          c.hu(
            r,
            'y',
            [
              [11.15 - i * 0.42, 0, 0, 1.25 + i * 0.12, 1.05 + i * 0.08, 2.1],
              [10.86 - i * 0.42, 0, 0, 1.56 + i * 0.16, 1.32 + i * 0.1, 2.1],
              [10.7 - i * 0.42, 0, 0, 1.42 + i * 0.16, 1.2 + i * 0.1, 2.1]
            ],
            i === 1 ? c.C : c.W
          );
        for (const s of S2) {
          for (const [x, z, a, l] of [
            [1.05, 1.15, 0.32, 2.9],
            [1.15, -1.1, 2.75, 3.0]
          ])
            c.hu(
              r,
              'y',
              [
                [0.5, 0, 0, 0.5, 0.1, 1.8],
                [-0.3, 0, 0.2, 0.78, 0.2, 1.7],
                [-l * 0.62, 0, 0.34, 0.72, 0.18, 1.7],
                [-l, 0, 0.34, 0.2, 0.08, 1.8]
              ],
              c.W,
              [s * x, 10.0, z],
              [0, s * a, 0]
            );
          c.hu(
            r,
            'y',
            [
              [0.5, 0, 0, 0.5, 0.12, 1.8],
              [-0.4, 0, 0.12, 0.86, 0.2, 1.7],
              [-2.0, 0, 0.2, 0.66, 0.16, 1.7],
              [-2.7, 0, 0.18, 0.16, 0.06, 1.8]
            ],
            c.W,
            [s * 2.05, 10.0, 0],
            [0, s * 1.571, 0]
          );
        }
        /* 前に垂れる布の色の板 */
        c.hu(
          r,
          'y',
          [
            [10.3, 0, 1.25, 0.42, 0.12, 2.2],
            [9.4, 0, 1.5, 0.52, 0.12, 2.2],
            [7.6, 0, 1.55, 0.5, 0.1, 2.2],
            [6.7, 0, 1.45, 0.05, 0.04, 2]
          ],
          c.K
        );
      },
      body(r, c) {
        c.hu(
          r,
          'y',
          [
            [15.4, 0, -0.1, 0.8, 0.8, 2.2],
            [14.6, 0, 0, 2.4, 1.35, 2.3],
            [13.2, 0, 0, 1.9, 1.35, 2.3],
            [11.6, 0, 0, 1.15, 1.0, 2.3],
            [10.7, 0, 0, 1.0, 0.95, 2.2]
          ],
          c.D
        );
        /* 胸当て: まん中に稜線。下は細く絞る */
        c.hu(
          r,
          'y',
          [
            [15.3, 0, 0.35, 0.8, 0.5, 1.9],
            [14.7, 0, 0.6, 2.15, 1.0, 1.7],
            [13.6, 0, 0.72, 2.25, 1.45, 1.25],
            [12.4, 0, 0.5, 1.5, 1.15, 1.25],
            [11.3, 0, 0.2, 1.05, 0.85, 1.6]
          ],
          c.W
        );
        /* 胸の下に重ねるもう1枚と、金の縁 */
        c.hu(
          r,
          'y',
          [
            [13.0, 0, 1.5, 0.05, 0.1, 1.6],
            [12.5, 0, 0.72, 1.58, 1.28, 1.25],
            [11.5, 0, 0.35, 1.2, 1.05, 1.3],
            [11.0, 0, 0.2, 1.22, 0.95, 1.6]
          ],
          c.W
        );
        c.hu(
          r,
          'y',
          [
            [11.25, 0, 0.12, 1.1, 1.0, 1.8],
            [11.05, 0, 0.12, 1.4, 1.22, 1.8],
            [10.9, 0, 0.12, 1.25, 1.08, 1.8]
          ],
          c.C
        );
        /* 背当て */
        c.hu(
          r,
          'y',
          [
            [15.3, 0, -0.45, 0.85, 0.5, 1.9],
            [14.7, 0, -0.6, 2.2, 0.95, 1.9],
            [13.5, 0, -0.62, 2.05, 1.05, 1.9],
            [12.2, 0, -0.4, 1.35, 0.85, 1.8],
            [11.2, 0, -0.2, 1.1, 0.8, 1.8]
          ],
          c.W
        );
        /* 喉当て: 高い襟 */
        c.hu(
          r,
          'y',
          [
            [16.15, 0, 0.2, 0.95, 0.95, 2],
            [15.75, 0, 0.1, 0.86, 0.86, 2],
            [15.35, 0, 0.1, 1.15, 1.05, 2],
            [15.05, 0, 0.1, 1.5, 1.2, 1.9]
          ],
          c.W
        );
        c.ring(r, 0.96, 0.09, c.C, [0, 16.14, 0.2]);
        /* 胸の灯り */
        c.hu(
          r,
          'y',
          [
            [14.45, 0, 0, 0.03, 0.05, 2],
            [14.0, 0, 0.1, 0.14, 0.12, 2],
            [13.2, 0, 0.02, 0.03, 0.05, 2]
          ],
          c.L,
          [0, 0, 1.98]
        );
        bkIn(r);
        /* 推進器と、その上に下がる3枚の板のマント */
        for (const s of S2) nozzle(r, [s * 0.95, 12.3, -1.75], 0.55, 1.0, [0.42, 0, 0], '#ffd9a0');
        for (const [x, a, l, z] of [
          [0, 0, 7.6, -2.15],
          [1.45, 0.36, 7.0, -1.9],
          [-1.45, -0.36, 7.0, -1.9]
        ]) {
          c.hu(
            r,
            'y',
            [
              [0.5, 0, 0.1, 0.55, 0.14, 2.1],
              [-0.6, 0, -0.14, 0.86, 0.16, 2.1],
              [-l * 0.6, 0, -0.75, 0.98, 0.12, 2.2],
              [-l + 0.7, 0, -1.25, 0.95, 0.1, 2.2],
              [-l, 0, -1.35, 0.3, 0.05, 2]
            ],
            c.K,
            [x, 14.7, z],
            [0, -a, 0]
          );
          c.hu(
            r,
            'y',
            [
              [-l + 1.3, 0, -1.02, 1.0, 0.2, 2.2],
              [-l + 0.95, 0, -1.14, 1.08, 0.24, 2.2],
              [-l + 0.6, 0, -1.26, 1.0, 0.2, 2.2]
            ],
            c.C,
            [x, 14.7, z],
            [0, -a, 0]
          );
        }
        /* マントの留め具 */
        for (const s of S2) q(r, orb(0.42, 0.42, 0.24, 14, 8), c.C, s * 1.9, 14.9, -1.35, 0, s * -0.4 + PI, 0);
        bkOut(r, r);
      },
      head(r, c) {
        q(r, cyl(0.42, 0.5, 0.6, 'y', 14), rb, 0, 15.95, 0.05);
        /* 兜: 縦の稜線が通った鉢 */
        c.hu(
          r,
          'y',
          [
            [17.95, 0, -0.12, 0.12, 0.3, 1.6],
            [17.7, 0, -0.08, 0.52, 0.72, 1.5],
            [17.2, 0, -0.05, 0.8, 0.98, 1.5],
            [16.6, 0, -0.08, 0.82, 0.92, 1.6],
            [16.15, 0, -0.05, 0.6, 0.66, 1.8]
          ],
          c.W
        );
        /* 目の細い窓 */
        c.hu(
          r,
          'y',
          [
            [17.32, 0, 0.06, 0.8, 0.98, 1.4],
            [17.1, 0, 0.06, 0.82, 1.0, 1.4]
          ],
          c.D
        );
        EYEO = q(
          r,
          two(
            [blob(0.62, 0.09, 0.1, { b: 0.02 }), -0.36, 17.21, 0.8, 0, -0.72],
            [blob(0.62, 0.09, 0.1, { b: 0.02 }), 0.36, 17.21, 0.8, 0, 0.72]
          ),
          c.L
        );
        /* 面頬: 正面がくさび形に尖り、あごへ細くなる */
        c.hu(
          r,
          'y',
          [
            [17.12, 0, 0.1, 0.84, 1.02, 1.25],
            [16.85, 0, 0.14, 0.86, 1.2, 1.2],
            [16.4, 0, 0.12, 0.7, 1.0, 1.25],
            [16.05, 0, 0.08, 0.46, 0.66, 1.4]
          ],
          c.W
        );
        /* 額の庇 */
        c.hu(
          r,
          'y',
          [
            [17.52, 0, 0.0, 0.8, 0.96, 1.35],
            [17.38, 0, 0.1, 0.9, 1.1, 1.3],
            [17.3, 0, 0.08, 0.84, 1.02, 1.3]
          ],
          c.C
        );
        for (const s of S2) {
          q(r, cyl(0.26, 0.26, 0.14, 'x', 6), c.C, s * 0.84, 17.0, -0.05);
          for (let i = 0; i < 3; i++)
            q(r, blob(0.07, 0.34, 0.05, { b: 0.01 }), c.D, s * (0.24 + i * 0.17), 16.66, 0.98 - i * 0.17, 0, s * 0.75);
        }
        /* 前立てから後ろへ流れる羽根飾り */
        c.hu(
          r,
          'z',
          [
            [0.6, 0, 0.72, 0.04, 0.06, 2],
            [0.2, 0, 1.12, 0.1, 0.34, 2],
            [-0.7, 0, 1.24, 0.12, 0.5, 2],
            [-1.8, 0, 0.75, 0.1, 0.46, 2],
            [-2.7, 0, 0.05, 0.03, 0.1, 2]
          ],
          c.K,
          [0, 16.95, 0.05]
        );
      },
      shoulder(g, s, c) {
        /* 左は一枚の大きな肩当て(首を守る立ち板つき)、右は動かしやすい3枚重ね */
        if (s > 0) {
          c.hu(
            g,
            'y',
            [
              [2.75, s * 0.0, 0, 0.3, 0.4, 2],
              [2.2, s * 0.28, 0, 1.12, 1.22, 1.9],
              [1.2, s * 0.42, 0, 1.24, 1.38, 1.8],
              [0.3, s * 0.4, 0, 1.05, 1.2, 1.8],
              [-0.1, s * 0.36, 0, 0.8, 0.9, 1.9]
            ],
            c.W
          );
          c.hu(
            g,
            'y',
            [
              [0.42, s * 0.4, 0, 1.0, 1.14, 1.8],
              [0.2, s * 0.4, 0, 1.16, 1.32, 1.8],
              [0.0, s * 0.38, 0, 0.96, 1.08, 1.8]
            ],
            c.C
          );
          c.hu(
            g,
            'y',
            [
              [3.7, -s * 0.42, 0.1, 0.06, 0.5, 2],
              [3.2, -s * 0.34, 0.1, 0.12, 1.0, 2],
              [2.4, -s * 0.1, 0.1, 0.14, 1.1, 2]
            ],
            c.W
          );
        } else {
          for (let i = 0; i < 3; i++) {
            const y = 1.95 - i * 0.72,
              w = 1.12 - i * 0.12;
            c.hu(
              g,
              'y',
              [
                [y + 0.62, s * 0.12, 0, w * 0.5, w * 0.6, 2],
                [y + 0.2, s * 0.24, 0, w, w * 1.1, 1.8],
                [y - 0.42, s * 0.28, 0, w * 0.94, w * 1.04, 1.8]
              ],
              i === 1 ? c.K : c.W
            );
          }
        }
        /* 二の腕 */
        c.hu(
          g,
          'y',
          [
            [0.1, 0, 0, 0.5, 0.56, 1.8],
            [-0.6, 0, 0, 0.62, 0.7, 1.7],
            [-1.3, 0, 0, 0.5, 0.56, 1.8]
          ],
          c.W
        );
      },
      fore(g, s, c) {
        /* 肘当て: 後ろ外へ尖る */
        c.hu(
          g,
          'y',
          [
            [1.95, s * 0.2, -0.2, 0.1, 0.12, 2],
            [1.5, s * 0.42, -0.24, 0.42, 0.62, 1.6],
            [0.95, s * 0.3, -0.12, 0.3, 0.4, 1.7]
          ],
          c.C
        );
        /* 籠手: 手首へ向かって広がる */
        c.hu(
          g,
          'y',
          [
            [1.1, 0, 0, 0.5, 0.56, 1.8],
            [0.3, s * 0.03, 0, 0.66, 0.74, 1.6],
            [-0.7, s * 0.03, 0, 0.66, 0.72, 1.6],
            [-1.45, s * 0.04, 0, 0.9, 0.98, 1.7]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [-1.3, s * 0.04, 0, 0.8, 0.88, 1.7],
            [-1.48, s * 0.04, 0, 0.98, 1.06, 1.7],
            [-1.62, s * 0.04, 0, 0.84, 0.92, 1.7]
          ],
          c.C
        );
      }
    });
  /* 潜りの中身: 泳ぐための流線型の体。背びれとひれ、動力ケーブルつき */
  const DVJ = (o = {}) => ({
    H: [1.8, 9.5, 0],
    N: [2.3, 5.8, 0.6],
    A: [2.65, 1.55, -0.3],
    W: 10.6,
    K: 15.2,
    Sh: [3.4, 14.0, 0],
    E: [4.25, 11.2, -0.2],
    w: [4.35, 8.7, 0.7],
    ...o
  });
  const dvCable = (p, l, R0 = 0.17) => {
    hose(p, l, R0, rb);
    for (const [a, b] of [
      [l[0], l[1]],
      [l[l.length - 1], l[l.length - 2]]
    ]) {
      const d = V(...b)
          .sub(V(...a))
          .normalize(),
        m = q(p, cyl(R0 * 1.65, R0 * 1.4, R0 * 2.6, 'y', 12), { k: 'curve', c: '#c98d4a' }, ...a);
      m.quaternion.setFromUnitVectors(V(0, 1, 0), d);
    }
  };
  const dvEye = (r, y, z, w) =>
    (EYEO = q(
      r,
      two([new T.SphereGeometry(0.17, 12, 8), -w, y, z, 0, 0], [new T.SphereGeometry(0.17, 12, 8), w, y, z, 0, 0]),
      lit('#8df0ff')
    ));
  B.diverN = P =>
    naka(P, {
      tk: 1.02,
      gs: 1.3,
      fx: 1,
      ft: 1.15,
      hand: 1.15,
      hot: '#8fe8ff',
      J: DVJ({ Sh: [3.5, 14.2, 0], E: [4.35, 11.35, -0.2], w: [4.45, 8.85, 0.7] }),
      thigh(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [2.0, s * 0.1, 0, 0.5, 0.6, 2.2],
            [1.0, s * 0.14, 0.12, 0.82, 0.92, 2.3],
            [-0.5, s * 0.06, 0.08, 0.66, 0.74, 2.3],
            [-1.6, 0, 0.05, 0.42, 0.46, 2.2]
          ],
          c.K
        );
        c.hu(
          g,
          'y',
          [
            [1.6, s * 0.72, 0.1, 0.05, 0.1, 2],
            [0.6, s * 0.84, 0.16, 0.14, 0.36, 2],
            [-1.3, s * 0.5, 0.1, 0.03, 0.06, 2]
          ],
          c.W
        );
        dvCable(
          g,
          [
            [s * 0.35, 1.5, -0.75],
            [s * 0.6, 0.7, -1.15],
            [s * 0.5, -0.4, -1.1],
            [s * 0.3, -1.25, -0.5]
          ],
          0.14
        );
      },
      shin(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [2.5, 0, 0.6, 0.2, 0.16, 2],
            [1.7, 0, 0.3, 0.62, 0.66, 2.3],
            [0.5, 0, 0.0, 0.7, 0.86, 2.3],
            [-1.0, 0, 0.0, 0.5, 0.58, 2.3],
            [-2.1, 0, 0.1, 0.42, 0.44, 2.2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [1.3, s * 0.1, -0.7, 0.03, 0.06, 2],
            [0.2, s * 0.15, -1.25, 0.1, 0.55, 2],
            [-1.2, s * 0.2, -1.75, 0.08, 0.6, 2],
            [-2.2, s * 0.25, -2.4, 0.02, 0.06, 2]
          ],
          c.C
        );
      },
      foot(F, s, c) {
        c.hu(
          F,
          'z',
          [
            [-1.7, 0, 0.5, 0.3, 0.4, 2.2],
            [-0.4, 0, 0.75, 0.6, 0.7, 2.3],
            [1.2, 0, 0.45, 0.8, 0.44, 2.3],
            [3.0, 0, 0.16, 1.0, 0.13, 2.4],
            [3.5, 0, 0.12, 0.8, 0.06, 2.3]
          ],
          c.K
        );
      },
      hips(r, c) {
        c.hu(
          r,
          'y',
          [
            [11.0, 0, 0, 1.05, 0.95, 2.3],
            [10.2, 0, 0, 1.5, 1.2, 2.4],
            [9.3, 0, 0.1, 1.0, 1.05, 2.3],
            [8.3, 0, 0.2, 0.15, 0.3, 2]
          ],
          c.K
        );
        c.hu(
          r,
          'y',
          [
            [10.9, 0, 0.75, 0.5, 0.3, 2.1],
            [9.8, 0, 1.12, 0.6, 0.26, 2.1],
            [8.3, 0, 0.7, 0.05, 0.08, 2]
          ],
          c.W
        );
        /* 後ろ腰: 重なる3枚の板と、その上の留め具 */
        for (const s of S2)
          c.hu(
            r,
            'y',
            [
              [0.9, 0, 0, 0.42, 0.16, 2.2],
              [0.1, 0, -0.22, 0.72, 0.26, 2.2],
              [-1.2, s * 0.1, -0.34, 0.62, 0.2, 2.2],
              [-2.5, s * 0.22, -0.3, 0.05, 0.06, 2]
            ],
            c.W,
            [s * 1.02, 10.15, -0.95],
            [0, s * 0.5, s * 0.1]
          );
        c.hu(
          r,
          'y',
          [
            [11.1, 0, -0.8, 0.5, 0.3, 2.2],
            [10.3, 0, -1.38, 0.66, 0.3, 2.2],
            [9.2, 0, -1.6, 0.5, 0.24, 2.2],
            [7.7, 0, -1.55, 0.04, 0.06, 2]
          ],
          c.C
        );
        for (const s of S2) q(r, cyl(0.24, 0.24, 0.3, 'z', 12), c.S, s * 1.05, 10.45, -1.35, 0, s * 0.5, 0);
      },
      body(r, c) {
        c.hu(
          r,
          'y',
          [
            [15.3, 0, -0.1, 0.8, 0.8, 2.2],
            [14.6, 0, 0, 2.25, 1.15, 2.3],
            [13.5, 0, 0.1, 2.3, 1.55, 2.3],
            [12.2, 0, 0, 1.3, 1.1, 2.3],
            [10.9, 0, 0, 1.05, 0.95, 2.2]
          ],
          c.K
        );
        /* 胸の大きな1枚の殻。まん中に丸窓 */
        c.hu(
          r,
          'y',
          [
            [15.35, 0, 0.3, 0.7, 0.4, 2.1],
            [14.7, 0, 0.7, 2.2, 0.95, 2.2],
            [13.6, 0, 0.8, 2.0, 1.1, 2.2],
            [12.5, 0, 0.55, 1.0, 0.8, 2.1],
            [11.6, 0, 0.4, 0.2, 0.55, 2]
          ],
          c.W
        );
        c.ring(r, 0.78, 0.15, c.C, [0, 13.75, 1.9], [-0.1, 0, 0]);
        q(r, orb(0.7, 0.7, 0.26, 18, 10), c.L, 0, 13.75, 1.84, -0.1);
        /* 背中と脇: 肩甲骨の広い殻、脇腹、推進器の下 */
        c.hu(
          r,
          'y',
          [
            [15.3, 0, -0.55, 0.95, 0.42, 2.2],
            [14.65, 0, -0.95, 2.45, 0.62, 2.3],
            [13.6, 0, -1.0, 2.2, 0.72, 2.3],
            [12.7, 0, -0.75, 1.3, 0.55, 2.2],
            [11.7, 0, -0.62, 0.85, 0.48, 2.2],
            [11.1, 0, -0.55, 0.5, 0.3, 2]
          ],
          c.W
        );
        for (const s of S2)
          c.hu(
            r,
            'y',
            [
              [14.9, s * 2.0, -0.1, 0.3, 0.5, 2],
              [14.0, s * 2.2, 0.05, 0.42, 1.05, 2.2],
              [13.0, s * 1.72, 0.05, 0.4, 0.85, 2.2],
              [12.1, s * 1.2, 0, 0.12, 0.3, 2]
            ],
            c.W
          );
        /* 腰の上を守る背骨の板 */
        for (let i = 0; i < 3; i++)
          c.hu(
            r,
            'y',
            [
              [0.32, 0, 0, 0.3, 0.16, 2.3],
              [0, 0, -0.08, 0.72 - i * 0.06, 0.28, 2.4],
              [-0.34, 0, 0, 0.4, 0.16, 2.3]
            ],
            c.C,
            [0, 12.45 - i * 0.56, -1.3 + i * 0.13]
          );
        for (const s of S2) {
          dvCable(
            r,
            [
              [s * 0.5, 15.0, 0.75],
              [s * 1.35, 15.75, 0.25],
              [s * 1.65, 15.35, -1.1],
              [s * 1.2, 14.8, -2.1]
            ],
            0.18
          );
          dvCable(
            r,
            [
              [s * 1.5, 13.0, 0.75],
              [s * 1.95, 12.2, 0.5],
              [s * 1.75, 11.4, -0.4],
              [s * 1.0, 11.2, -0.85]
            ],
            0.17
          );
          dvCable(
            r,
            [
              [s * 0.75, 13.0, -1.6],
              [s * 1.05, 12.2, -1.75],
              [s * 0.95, 11.5, -1.5],
              [s * 0.55, 11.15, -1.05]
            ],
            0.13
          );
        }
        bkIn(r);
        /* 背びれと、左右の推進器 */
        c.hu(
          r,
          'y',
          [
            [15.6, 0, -2.6, 0.03, 0.1, 2],
            [14.8, 0, -2.0, 0.14, 0.8, 2],
            [13.4, 0, -1.5, 0.18, 0.95, 2],
            [11.8, 0, -1.0, 0.05, 0.3, 2]
          ],
          c.C
        );
        for (const s of S2) {
          c.hu(
            r,
            'y',
            [
              [1.3, 0, 0.1, 0.15, 0.2, 2],
              [0.5, 0, 0, 0.6, 0.62, 2.2],
              [-1.1, 0, 0, 0.5, 0.52, 2.2]
            ],
            c.W,
            [s * 1.15, 14.0, -1.95],
            [0.2, 0, s * 0.12]
          );
          nozzle(r, [s * 1.3, 12.65, -2.3], 0.5, 0.95, [0.45, 0, 0], '#8fe8ff');
        }
        bkOut(r, r);
      },
      head(r, c) {
        q(r, cyl(0.45, 0.6, 0.5, 'y', 14), rb, 0, 15.45, 0);
        c.hu(
          r,
          'z',
          [
            [1.15, 0, -0.1, 0.3, 0.3, 2.1],
            [0.6, 0, 0.02, 0.74, 0.66, 2.2],
            [-0.3, 0, 0.1, 0.8, 0.72, 2.2],
            [-1.4, 0, 0.25, 0.42, 0.42, 2.1],
            [-2.3, 0, 0.45, 0.04, 0.06, 2]
          ],
          c.W,
          [0, 16.3, 0.05]
        );
        c.hu(
          r,
          'z',
          [
            [1.24, 0, 0, 0.24, 0.12, 2.2],
            [0.7, 0, 0.06, 0.78, 0.26, 2.2],
            [0, 0, 0.12, 0.84, 0.2, 2.2],
            [-0.5, 0, 0.18, 0.8, 0.05, 2]
          ],
          gl,
          [0, 16.3, 0.05]
        );
        dvEye(r, 16.36, 1.0, 0.34);
      },
      shoulder(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [2.5, s * -0.1, 0, 0.2, 0.3, 2],
            [1.9, s * 0.15, 0, 0.92, 1.0, 2.2],
            [0.9, s * 0.25, 0, 0.86, 0.95, 2.2],
            [-0.2, s * 0.3, 0, 0.3, 0.45, 2.1],
            [-0.7, s * 0.3, 0, 0.04, 0.06, 2]
          ],
          c.W
        );
        dvCable(
          g,
          [
            [s * 0.1, 0.7, -0.8],
            [s * 0.2, 0.0, -1.1],
            [s * 0.1, -0.8, -0.95],
            [0, -1.35, -0.45]
          ],
          0.13
        );
      },
      fore(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.4, 0, 0, 0.36, 0.42, 2.2],
            [0.5, s * 0.06, 0, 0.72, 0.8, 2.3],
            [-0.8, 0, 0, 0.6, 0.66, 2.3],
            [-1.4, 0, 0, 0.46, 0.5, 2.2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [1.9, s * 0.7, -0.9, 0.02, 0.06, 2],
            [0.8, s * 0.72, -0.6, 0.08, 0.5, 2],
            [-0.8, s * 0.5, -0.3, 0.03, 0.1, 2]
          ],
          c.C
        );
        dvCable(
          g,
          [
            [-s * 0.3, 1.2, 0.35],
            [-s * 0.75, 0.6, 0.55],
            [-s * 0.8, -0.3, 0.5],
            [-s * 0.45, -1.0, 0.35]
          ],
          0.12
        );
      }
    });
  /* 重装の中身: 荷揚げ用の長い手足と、むき出しの太い背骨 */
  B.heavyN = P =>
    naka(P, {
      tk: 1.22,
      hot: '#ffb060',
      hand: 1.25,
      J: {
        H: [1.75, 9.9, 0],
        N: [2.35, 6.0, 0.8],
        A: [2.7, 1.7, -0.45],
        W: 11.0,
        K: 15.6,
        Sh: [3.35, 14.8, 0],
        E: [4.4, 11.55, -0.4],
        w: [4.5, 8.55, 0.8]
      },
      thigh(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.7, s * 0.5, 0, 0.1, 0.4, 2],
            [0.8, s * 0.72, 0.1, 0.2, 0.95, 2.6],
            [-0.7, s * 0.66, 0.1, 0.18, 0.7, 2.6],
            [-1.5, s * 0.5, 0.1, 0.05, 0.3, 2]
          ],
          c.W
        );
        /* 腿の裏 */
        c.hu(
          g,
          'y',
          [
            [1.5, s * 0.1, -0.72, 0.25, 0.14, 2.4],
            [0.7, s * 0.08, -0.98, 0.64, 0.3, 2.7],
            [-0.8, s * 0.04, -0.9, 0.54, 0.26, 2.7],
            [-1.6, 0, -0.66, 0.2, 0.12, 2.4]
          ],
          c.W
        );
        for (const z of [0.72, -0.85]) piston(g, [-s * 0.3, 1.5, z], [-s * 0.2, -1.6, z * 0.8], 0.2);
      },
      shin(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [2.9, 0, 0.95, 0.12, 0.1, 2],
            [2.0, 0, 0.85, 0.6, 0.34, 2.6],
            [0.0, 0, 0.62, 0.66, 0.3, 2.6],
            [-2.2, 0, 0.6, 0.78, 0.34, 2.6]
          ],
          c.W
        );
        /* ふくらはぎと、かかとの上 */
        c.hu(
          g,
          'y',
          [
            [2.0, 0, -0.5, 0.3, 0.2, 2.4],
            [1.2, 0, -0.86, 0.74, 0.46, 2.7],
            [0.3, 0, -0.84, 0.7, 0.42, 2.7],
            [-0.1, 0, -0.7, 0.55, 0.3, 2.6]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [-1.2, 0, -0.42, 0.5, 0.3, 2.6],
            [-1.8, 0, -0.5, 0.68, 0.36, 2.7],
            [-2.3, 0, -0.42, 0.6, 0.3, 2.6]
          ],
          c.W
        );
        for (const x of S2) piston(g, [x * 0.55, 1.4, -0.5], [x * 0.55, -1.9, -0.45], 0.18);
      },
      foot(F, s, c) {
        c.hu(
          F,
          'z',
          [
            [-2.1, 0, 0.5, 0.6, 0.42, 3],
            [-0.6, 0, 0.72, 1.0, 0.7, 3],
            [1.4, 0, 0.55, 1.1, 0.52, 3],
            [2.7, 0, 0.36, 0.9, 0.3, 3]
          ],
          c.K
        );
        c.hu(
          F,
          'z',
          [
            [1.7, 0, 0.62, 1.12, 0.3, 3],
            [2.8, 0, 0.4, 0.95, 0.32, 3],
            [3.2, 0, 0.3, 0.7, 0.2, 3]
          ],
          c.C
        );
      },
      hips(r, c) {
        q(r, cyl(0.7, 0.7, 4.3, 'x', 18), c.S, 0, 9.9, 0);
        q(r, cyl(0.8, 1.0, 0.9, 'y', 18), c.S, 0, 10.9, -0.2);
        c.hu(
          r,
          'y',
          [
            [10.9, 0, 0.9, 0.9, 0.3, 2.8],
            [9.6, 0, 1.15, 0.8, 0.26, 2.8],
            [8.2, 0, 0.95, 0.3, 0.16, 2.6]
          ],
          c.W
        );
        /* 後ろ腰の板。左右に分かれて、尻と腿の付け根をおおう */
        c.hu(
          r,
          'y',
          [
            [11.0, 0, -0.95, 0.55, 0.24, 2.7],
            [10.1, 0, -1.3, 0.7, 0.3, 2.8],
            [8.9, 0, -1.3, 0.5, 0.24, 2.7],
            [8.1, 0, -1.1, 0.16, 0.1, 2.4]
          ],
          c.C
        );
        for (const s of S2)
          c.hu(
            r,
            'y',
            [
              [0.9, 0, 0, 0.5, 0.2, 2.6],
              [0.1, 0, -0.22, 0.82, 0.32, 2.8],
              [-1.3, s * 0.06, -0.3, 0.74, 0.28, 2.8],
              [-2.2, s * 0.1, -0.2, 0.36, 0.14, 2.6]
            ],
            c.W,
            [s * 1.35, 10.1, -1.0],
            [0, s * 0.4, s * 0.06]
          );
      },
      body(r, c) {
        /* 背中: 肩甲骨をおおう大きな板と、腰まで続く背骨の板 */
        c.hu(
          r,
          'y',
          [
            [15.75, 0, -0.75, 1.3, 0.35, 2.8],
            [14.9, 0, -1.2, 2.45, 0.5, 2.9],
            [13.7, 0, -1.15, 2.15, 0.52, 2.9],
            [12.7, 0, -0.85, 1.15, 0.36, 2.7]
          ],
          c.W
        );
        for (let i = 0; i < 3; i++)
          c.hu(
            r,
            'y',
            [
              [0.34, 0, 0, 0.5, 0.2, 2.6],
              [0, 0, -0.1, 0.92 - i * 0.05, 0.34, 2.8],
              [-0.36, 0, 0, 0.6, 0.2, 2.6]
            ],
            c.W,
            [0, 12.45 - i * 0.58, -0.98]
          );
        /* 背骨と、その両脇の太い油圧 */
        for (let i = 0; i < 7; i++)
          q(
            r,
            blob(1.1 - (i % 2) * 0.25, 0.42, 1.2 - (i % 2) * 0.25, { b: 0.1 }),
            i % 2 ? c.S : c.D,
            0,
            11.1 + i * 0.5,
            -0.35
          );
        c.hu(
          r,
          'y',
          [
            [15.6, 0, -0.1, 1.3, 0.8, 2.6],
            [14.8, 0, 0.1, 2.7, 1.3, 2.7],
            [13.6, 0, 0.3, 2.1, 1.35, 2.7],
            [12.6, 0, 0.3, 0.9, 0.9, 2.4]
          ],
          c.D
        );
        c.hu(
          r,
          'y',
          [
            [15.4, 0, 0.9, 1.0, 0.3, 2.8],
            [14.5, 0, 1.35, 1.7, 0.5, 2.8],
            [13.4, 0, 1.5, 1.3, 0.42, 2.8],
            [12.5, 0, 1.2, 0.5, 0.2, 2.6]
          ],
          c.W
        );
        q(r, blob(1.5, 0.5, 0.4, { b: 0.1 }), c.D, 0, 14.0, 1.9);
        for (let i = -1; i < 2; i++) q(r, blob(0.32, 0.26, 0.2, { b: 0.05 }), c.L, i * 0.44, 14.0, 2.06);
        for (const s of S2) {
          piston(r, [s * 1.35, 13.4, 0.5], [s * 1.05, 10.4, 0.5], 0.26);
          piston(r, [s * 1.5, 13.6, -0.7], [s * 1.1, 10.4, -0.6], 0.22);
          c.hu(
            r,
            'z',
            [
              [1.4, 0, 0, 0.2, 0.12, 2.4],
              [0.4, 0, 0.22, 0.62, 0.3, 2.6],
              [-1.4, 0, 0.1, 0.4, 0.26, 2.6],
              [-2.2, 0, -0.1, 0.1, 0.1, 2]
            ],
            c.W,
            [s * 1.9, 15.55, 0],
            [0, 0, s * -0.16]
          );
        }
        bkIn(r);
        for (const s of S2) {
          q(r, cyl(0.62, 0.55, 2.2, 'y', 14), c.W, s * 1.0, 14.05, -2.1, 0.2);
          q(r, cyl(0.68, 0.68, 0.32, 'y', 14), c.K, s * 1.0, 13.5, -2.22, 0.2);
          q(r, orb(0.6, 0.34, 0.6, 14, 8), c.C, s * 1.0, 15.1, -1.9, 0.2);
          nozzle(r, [s * 1.0, 12.7, -2.4], 0.6, 1.0, [0.45, 0, 0]);
        }
        bkOut(r, r);
      },
      head(r, c) {
        q(r, cyl(0.5, 0.6, 0.5, 'y', 14), rb, 0, 15.7, 0.3);
        c.hu(
          r,
          'z',
          [
            [1.45, 0, 0, 0.3, 0.26, 2.6],
            [0.9, 0, 0.08, 0.72, 0.5, 2.8],
            [-0.4, 0, 0.12, 0.76, 0.52, 2.8],
            [-1.2, 0, 0, 0.4, 0.3, 2.6]
          ],
          c.W,
          [0, 16.4, 0.3]
        );
        q(r, blob(1.3, 0.3, 0.5, { b: 0.08 }), c.D, 0, 16.45, 1.35);
        EYEO = q(r, blob(1.0, 0.14, 0.2, { b: 0.04 }), c.L, 0, 16.46, 1.58);
        for (const s of S2) q(r, blob(0.2, 0.9, 0.5, { b: 0.06 }), c.C, s * 0.84, 16.5, 0.2);
      },
      shoulder(g, s, c) {
        q(g, cyl(1.02, 1.02, 1.2, 'x', 20), c.S, 0, 1.75, 0);
        c.hu(
          g,
          'z',
          [
            [1.5, 0, 0, 0.2, 0.1, 2.4],
            [0.6, 0, 0.4, 0.62, 0.36, 2.7],
            [-0.8, 0, 0.4, 0.62, 0.36, 2.7],
            [-1.6, 0, 0, 0.2, 0.1, 2.4]
          ],
          c.W,
          [s * 0.25, 2.35, 0],
          [0, 0, s * -0.2]
        );
        c.hu(
          g,
          'y',
          [
            [0.7, s * 0.5, 0, 0.08, 0.3, 2.4],
            [-0.2, s * 0.62, 0, 0.16, 0.62, 2.7],
            [-1.5, s * 0.5, 0, 0.1, 0.4, 2.6]
          ],
          c.W
        );
        /* 二の腕の裏 */
        c.hu(
          g,
          'y',
          [
            [0.6, s * 0.05, -0.55, 0.25, 0.12, 2.4],
            [-0.2, s * 0.06, -0.74, 0.5, 0.24, 2.7],
            [-1.4, s * 0.04, -0.55, 0.3, 0.16, 2.6]
          ],
          c.W
        );
      },
      fore(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.6, s * 0.1, -0.2, 0.3, 0.4, 2.4],
            [0.4, s * 0.12, 0, 0.78, 0.9, 2.7],
            [-1.0, s * 0.1, 0.05, 0.84, 0.92, 2.7],
            [-1.7, 0, 0, 0.66, 0.7, 2.7]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [-1.1, s * 0.1, 0.05, 0.9, 0.98, 2.7],
            [-1.45, 0.02, 0.02, 0.8, 0.88, 2.7]
          ],
          c.C
        );
      }
    });
  /* 将の中身: 鎧の下の剣士。鋭い板だけを残した細身 */
  B.chiefN = P =>
    naka(P, {
      tk: 1.02,
      gs: 1.2,
      fx: 1.18,
      ft: 1.12,
      hand: 1.08,
      hot: '#ff8a6a',
      J: {
        H: [1.65, 10.1, 0],
        N: [2.05, 6.1, 0.8],
        A: [2.5, 1.65, -0.5],
        W: 11.2,
        K: 16.0,
        Sh: [3.1, 14.7, 0],
        E: [3.95, 11.75, -0.35],
        w: [4.05, 9.05, 0.75]
      },
      thigh(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.9, s * 0.2, 0.55, 0.1, 0.1, 2],
            [0.8, s * 0.12, 0.78, 0.44, 0.26, 2.1],
            [-0.8, 0, 0.6, 0.3, 0.2, 2.1],
            [-1.9, 0, 0.5, 0.03, 0.04, 2]
          ],
          c.W
        );
      },
      shin(g, s, c) {
        /* 膝から上へ跳ねる刃 */
        c.hu(
          g,
          'y',
          [
            [3.7, 0, 0.7, 0.02, 0.06, 2],
            [2.6, 0, 0.85, 0.2, 0.26, 2.1],
            [1.2, 0, 0.62, 0.42, 0.36, 2.1],
            [-0.6, 0, 0.42, 0.34, 0.28, 2.1],
            [-2.4, 0, 0.5, 0.1, 0.08, 2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [0.9, s * 0.4, -0.5, 0.03, 0.06, 2],
            [-0.4, s * 0.52, -0.85, 0.09, 0.42, 2],
            [-1.9, s * 0.5, -1.35, 0.02, 0.08, 2]
          ],
          c.C
        );
      },
      foot(F, s, c) {
        c.hu(
          F,
          'z',
          [
            [-2.0, 0, 0.42, 0.14, 0.2, 2.1],
            [-0.8, 0, 0.72, 0.5, 0.62, 2.2],
            [0.8, 0, 0.58, 0.62, 0.54, 2.2],
            [3.3, 0, 0.12, 0.06, 0.1, 2]
          ],
          c.K
        );
        c.hu(
          F,
          'z',
          [
            [0.4, 0, 1.0, 0.1, 0.12, 2],
            [1.4, 0, 0.72, 0.34, 0.24, 2],
            [3.5, 0, 0.18, 0.03, 0.05, 2]
          ],
          c.C
        );
      },
      hips(r, c) {
        /* 帯。草摺はここから下がる */
        c.hu(
          r,
          'y',
          [
            [11.15, 0, 0, 1.0, 0.85, 2.4],
            [10.85, 0, 0, 1.62, 1.12, 2.4],
            [10.45, 0, 0, 1.55, 1.08, 2.4],
            [10.1, 0, 0, 1.0, 0.85, 2.4]
          ],
          c.K
        );
        /* 前後左右に垂れる細い刃の草摺 */
        for (const [x, z, a, l] of [
          [1.12, 0.7, 0.62, 3.6],
          [1.25, -0.6, 2.35, 4.4],
          [0, 1.0, 0, 2.9]
        ])
          for (const s of x ? S2 : [1])
            c.hu(
              r,
              'y',
              [
                [0.5, 0, 0, 0.3, 0.1, 2.2],
                [-0.4, 0, 0.18, 0.46, 0.12, 2.2],
                [-l * 0.6, 0, 0.42, 0.34, 0.09, 2.2],
                [-l, 0, 0.62, 0.02, 0.03, 2]
              ],
              x ? c.W : c.C,
              [s * x, 10.6, z],
              [0, s * a, 0]
            );
      },
      body(r, c) {
        /* 腰と胸をつなぐ軸 */
        q(r, cyl(0.64, 0.64, 2.2, 'y', 16), c.D, 0, 11.3, 0);
        for (let i = 0; i < 3; i++)
          c.hu(
            r,
            'y',
            [
              [11.9 + i * 0.5, 0, 0, 0.62 + i * 0.08, 0.6 + i * 0.06, 2.3],
              [11.4 + i * 0.5, 0, 0.05, 0.78 + i * 0.08, 0.72 + i * 0.06, 2.3]
            ],
            i % 2 ? c.S : c.D
          );
        c.hu(
          r,
          'y',
          [
            [15.7, 0, -0.1, 0.8, 0.6, 2.2],
            [14.9, 0, 0.1, 2.1, 1.05, 2.2],
            [13.8, 0, 0.2, 1.4, 1.05, 2.2],
            [12.8, 0, 0.05, 0.75, 0.72, 2.2]
          ],
          c.D
        );
        for (const s of S2) {
          /* 胸: 左右から合わさる2枚の鋭い板 */
          c.hu(
            r,
            'y',
            [
              [15.5, s * 0.5, -0.35, 0.1, 0.1, 2],
              [14.9, s * 0.35, 0.1, 0.72, 0.32, 2.1],
              [13.9, 0, 0.42, 0.6, 0.34, 2.1],
              [12.4, -s * 0.6, 0.1, 0.03, 0.05, 2]
            ],
            c.W,
            [s * 0.8, 0, 0.85]
          );
          /* 襟の刃 */
          c.hu(
            r,
            'z',
            [
              [0.9, -s * 0.1, -0.5, 0.04, 0.08, 2],
              [0, 0, 0, 0.12, 0.42, 2.1],
              [-1.2, s * 0.1, 0.7, 0.1, 0.4, 2.1],
              [-2.6, s * 0.3, 1.7, 0.02, 0.05, 2]
            ],
            c.C,
            [s * 0.95, 15.75, 0]
          );
        }
        c.hu(
          r,
          'y',
          [
            [14.7, 0, 0, 0.03, 0.05, 2],
            [14.1, 0, 0.18, 0.16, 0.16, 2],
            [13.2, 0, 0.1, 0.03, 0.05, 2]
          ],
          c.L,
          [0, 0, 1.3]
        );
        bkIn(r);
        for (const s of S2) {
          c.hu(
            r,
            'y',
            [
              [1.4, 0, 0, 0.1, 0.1, 2],
              [0.4, 0, -0.1, 0.4, 0.42, 2.1],
              [-1.2, 0, 0, 0.36, 0.36, 2.1]
            ],
            c.K,
            [s * 0.72, 14.1, -1.35],
            [0.3, 0, s * 0.18]
          );
          nozzle(r, [s * 1.05, 12.8, -2.05], 0.48, 0.95, [0.5, 0, 0], '#ff8a6a');
        }
        bkOut(r, r);
      },
      head(r, c) {
        q(r, cyl(0.36, 0.46, 0.6, 'y', 14), rb, 0, 16.0, 0.1);
        c.hu(
          r,
          'z',
          [
            [1.15, 0, -0.2, 0.05, 0.16, 2],
            [0.7, 0, 0, 0.42, 0.44, 2.1],
            [-0.2, 0, 0.1, 0.56, 0.56, 2.1],
            [-1.1, 0, 0.2, 0.3, 0.3, 2.1],
            [-1.9, 0, 0.35, 0.03, 0.05, 2]
          ],
          c.W,
          [0, 16.85, 0.2]
        );
        EYEO = q(
          r,
          two(
            [
              hull('z', [
                [1.05, 0.1, -0.02, 0.03, 0.02, 2],
                [0.75, 0.3, 0.06, 0.14, 0.05, 2],
                [0.3, 0.5, 0.18, 0.03, 0.02, 2]
              ]),
              0,
              16.86,
              0.26,
              0,
              0
            ],
            [
              hull('z', [
                [1.05, -0.1, -0.02, 0.03, 0.02, 2],
                [0.75, -0.3, 0.06, 0.14, 0.05, 2],
                [0.3, -0.5, 0.18, 0.03, 0.02, 2]
              ]),
              0,
              16.86,
              0.26,
              0,
              0
            ]
          ),
          c.L
        );
        /* 後ろへ流れる一枚の立物 */
        c.hu(
          r,
          'z',
          [
            [0.7, 0, 0.42, 0.03, 0.05, 2],
            [0.1, 0, 0.85, 0.1, 0.3, 2],
            [-1.1, 0, 1.25, 0.08, 0.3, 2],
            [-3.2, 0, 1.0, 0.02, 0.05, 2]
          ],
          c.C,
          [0, 16.85, 0.2]
        );
      },
      shoulder(g, s, c) {
        c.hu(
          g,
          'z',
          [
            [1.7, 0, -0.2, 0.04, 0.05, 2],
            [0.7, 0, 0.12, 0.6, 0.38, 2.1],
            [-0.5, s * 0.1, 0.3, 0.7, 0.42, 2.1],
            [-2.6, s * 0.5, 0.95, 0.03, 0.05, 2]
          ],
          c.W,
          [s * 0.35, 1.95, 0],
          [0, 0, s * -0.2]
        );
      },
      fore(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [2.6, s * 0.35, -0.7, 0.02, 0.04, 2],
            [1.2, s * 0.3, -0.35, 0.16, 0.36, 2.1],
            [0, s * 0.24, 0, 0.36, 0.52, 2.1],
            [-1.4, s * 0.1, 0.1, 0.3, 0.4, 2.1]
          ],
          c.W
        );
      }
    });
  /* ===== 機体工房のデータから機体を組む =====
     D=工房のデータ、o={ pal: 塗り替えられる色の並び, bk: 背中の部品か, drop: 専用の節へ入れる部品の印 } */
  const KB_SEG = {
      uarm: ['shoulder', 'elbow'],
      farm: ['elbow', 'wrist'],
      thigh: ['hip', 'knee'],
      shin: ['knee', 'ankle']
    },
    /* 工房の骨の元の長さと場所(kobo/data.js の J0) */
    KB_J0 = {
      neck: [0, 15.9, 0.35],
      waist: [0, 11.2, 0],
      shoulder: [3.1, 14.3, 0],
      elbow: [4, 11, -0.3],
      wrist: [4.1, 7.9, 0.75],
      hip: [1.75, 10, 0],
      knee: [2.3, 6.2, 0.95],
      ankle: [2.75, 1.7, -0.55]
    };
  function kbBone(b, j, stretch = true) {
    const T1 = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z),
      v = a => V(...a);
    if (KB_SEG[b]) {
      const [p, q] = KB_SEG[b],
        A = v(j[p]),
        E = v(j[q]),
        y = A.clone().sub(E).normalize(),
        x = V(1, 0, 0).addScaledVector(y, -y.x).normalize(),
        k = stretch ? A.distanceTo(E) / v(KB_J0[p]).distanceTo(v(KB_J0[q])) : 1;
      return new T.Matrix4()
        .makeBasis(x, y, x.clone().cross(y))
        .setPosition(A.add(E).multiplyScalar(0.5))
        .multiply(new T.Matrix4().makeScale(1, k, 1));
    }
    if (b === 'foot') return T1(j.ankle[0], j.ankle[1] - KB_J0.ankle[1], j.ankle[2] - KB_J0.ankle[2]);
    const n = { head: 'neck', torso: 'waist', hips: 'hip' }[b];
    return T1(0, j[n][1] - KB_J0[n][1], j[n][2] - KB_J0[n][2]);
  }
  /* 部品1つの形。噴射口と手は、動かせる作りのまま別に置くのでここでは作らない */
  function kbShape(p, col) {
    const g = new T.Group(),
      s = p.s,
      m = (c, sm, k = p.q) => ({
        k:
          k === 'glow'
            ? 'lit'
            : k === 'glass'
              ? 'glass'
              : k === 'metal'
                ? sm
                  ? 'curvem'
                  : 'mech'
                : k === 'matte'
                  ? sm
                    ? 'curve'
                    : 'mech'
                  : sm
                    ? 'curve'
                    : 'paint',
        c: col(c)
      }),
      put = (geo, sm, c = p.c, k) => add(g, geo, m(c, sm, k));
    if (p.t === 'curve') {
      put(hull(p.ax, p.S, { bul: p.bul }), 1);
      for (const [a, w, c] of p.bn || [])
        put(hull(p.ax, p.S, { a, b: Math.min(1, a + w), grow: 0.02, m: 3, bul: p.bul }), 1, c, 'matte');
      g.scale.set(...s);
    } else if (p.t === 'box') {
      put(blob(s[0], s[1], s[2], { b: Math.min(p.bv, Math.min(...s) * 0.3), top: p.tx, tz: p.tz, bz: 1, sh: p.sh }), 0);
    } else if (p.t === 'cyl') {
      put(cyl(Math.max(0.02, (s[0] / 2) * p.tp), s[0] / 2, s[1], 'y', 24), 1);
      g.scale.z = s[2] / s[0];
    } else if (p.t === 'ball') {
      const o = new T.SphereGeometry(0.5, 24, 16).toNonIndexed(),
        q = skinG(o.clone());
      q.setAttribute('normal', o.attributes.normal);
      put(q, 1);
      g.scale.set(...s);
    } else if (p.t === 'ring') {
      put(new T.TorusGeometry(0.5, p.tk * 0.5, 10, 32).rotateX(PI / 2), 1);
      g.scale.set(...s);
    } else if (p.t === 'pipe') {
      put(new T.TubeGeometry(new T.CatmullRomCurve3(p.P.map(q => V(...q))), 32, p.tk, 8), 1);
      g.scale.set(...s);
    } else if (p.t === 'nozzle') {
      nozzle(g, [0, 0, 0], s[0] / 2, s[1]);
      g.scale.z = s[2] / s[0];
    } else if (p.t === 'hand') {
      fist(g, 1, [0, 1, 0], [0, 0.75, 0], 1, { k: 'mech', c: col(p.c) });
      g.scale.set(...s);
    }
    if (p.g) KAGO.bend(g, p.g);
    return g;
  }
  const kbTRS = p =>
    new T.Matrix4().compose(
      V(...p.p),
      new T.Quaternion().setFromEuler(new T.Euler(...p.r.map(a => (a * PI) / 180))),
      V(1, 1, 1)
    );
  /* 組の中の形を、行列を掛けて親へ焼き直す。鏡写しなら面の向きも直す */
  function kbBake(par, g, M) {
    g.updateMatrixWorld(true);
    const l = [];
    g.traverse(o => {
      if (!o.isMesh) return;
      const m = M.clone().multiply(o.matrixWorld),
        q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      q.applyMatrix4(m);
      if (m.determinant() < 0)
        for (const k in q.attributes) {
          const a = q.attributes[k],
            n = a.itemSize;
          for (let i = 0; i < a.count; i += 3)
            for (let e = 0; e < n; e++) {
              const x = a.array[(i + 1) * n + e];
              a.array[(i + 1) * n + e] = a.array[(i + 2) * n + e];
              a.array[(i + 2) * n + e] = x;
            }
        }
      l.push(add(par, q, o.material));
    });
    return l;
  }
  const koboMech = (D, o) => P => {
    EK = 0.4;
    EYEO = null;
    const r = (CUR = new T.Group()),
      j = D.j,
      F = new T.Matrix4().makeScale(-1, 1, 1),
      col = c => {
        const i = o.pal.indexOf(c);
        return i < 0 ? c : P[i];
      },
      TAG = {
        head: 'head',
        torso: 'torso',
        hips: 'hips',
        uarm: 'arm',
        farm: 'arm',
        thigh: 'leg',
        shin: 'leg',
        foot: 'leg'
      };
    TG = [];
    const mark = (q, b, s, p) => {
      q.userData.tag = TAG[b];
      q.userData.at = [b, s];
      if (p && o.bk(p)) q.userData.bk = 1;
      const d = p && o.drop(p);
      if (d) q.userData.drop = d;
    };
    for (const p of D.parts) {
      const live = (p.t === 'nozzle' || p.t === 'hand') && !p.g,
        L = p.m === 'both' ? [1, -1] : p.m === 'R' ? [-1] : [1];
      if (live) {
        /* 首を振る噴射口と、開閉する手 */
        const B0 = kbBone(p.b, j),
          M = kbBone(p.b, j, false),
          k = V().setFromMatrixColumn(B0, 1).length(),
          q = kbTRS(p);
        q.setPosition(p.p[0], p.p[1] * k, p.p[2]);
        M.multiply(q);
        for (const s of L) {
          const N = s > 0 ? M : F.clone().multiply(M).multiply(F),
            n = r.children.length;
          if (p.t === 'nozzle') {
            const a = V(),
              e = new T.Quaternion();
            N.decompose(a, e, V());
            const u = new T.Euler().setFromQuaternion(e);
            nozzle(r, a.toArray(), p.s[0] / 2, p.s[1], [u.x, u.y, u.z]);
          } else {
            const z = (p.s[0] + p.s[1] + p.s[2]) / 3;
            fist(
              r,
              s,
              V(0, 1.75 * z, 0)
                .applyMatrix4(N)
                .toArray(),
              V(0, 0.75 * z, 0)
                .applyMatrix4(N)
                .toArray(),
              z,
              { k: 'mech', c: col(p.c) }
            );
          }
          for (const c of r.children.slice(n)) mark(c, p.b, s, p);
        }
        continue;
      }
      const M = kbBone(p.b, j).multiply(kbTRS(p));
      for (const s of L)
        for (const c of kbBake(r, kbShape(p, col), s > 0 ? M : F.clone().multiply(M))) {
          mark(c, p.b, s, p);
          if (p.n === '目') EYEO = c;
        }
    }
    /* 中の骨組み。工房で見えているのと同じ物 */
    const bar = (a, b, R0, w, s) => {
        const c = add(r, cyl(R0, R0, V(...a).distanceTo(V(...b)), 'y', 14), dk);
        c.position.copy(
          V(...a)
            .add(V(...b))
            .multiplyScalar(0.5)
        );
        c.quaternion.setFromUnitVectors(
          V(0, 1, 0),
          V(...a)
            .sub(V(...b))
            .normalize()
        );
        mark(c, w, s);
      },
      disc = (a, R0, w, b, s) => {
        mark(add(r, cyl(R0, R0, w, 'x', 22), dk, a), b, s);
        mark(add(r, cyl(R0 * 0.6, R0 * 0.6, w * 1.15, 'x', 22), st, a), b, s);
      };
    for (const s of S2) {
      const q = a => [a[0] * s, a[1], a[2]],
        z = a => [0, a[1], a[2]];
      bar(q(j.hip), q(j.knee), 0.5, 'thigh', s);
      bar(q(j.knee), q(j.ankle), 0.48, 'shin', s);
      bar(q(j.shoulder), q(j.elbow), 0.42, 'uarm', s);
      bar(q(j.elbow), q(j.wrist), 0.42, 'farm', s);
      bar(z(j.hip), q(j.hip), 0.55, 'hips', s);
      bar(z(j.shoulder), q(j.shoulder), 0.5, 'torso', s);
      disc(q(j.hip), 0.95, 1.5, 'thigh', s);
      disc(q(j.knee), 0.8, 1.7, 'shin', s);
      disc(q(j.ankle), 0.62, 1.4, 'foot', s);
      disc(q(j.shoulder), 0.75, 1.2, 'uarm', s);
      disc(q(j.elbow), 0.6, 1.4, 'farm', s);
    }
    bar([0, j.neck[1], j.neck[2]], j.waist, 0.5, 'torso', 1);
    bar(j.waist, [0, j.hip[1], j.hip[2]], 0.6, 'hips', 1);
    const n = j.waist[1];
    return { r, H: j.hip, N: j.knee, A: j.ankle, W: n, K: j.neck[1] - 0.2, Sh: j.shoulder, E: j.elbow, w: j.wrist };
  };
  /* 夜釉: 頭巾と長い外套の、忍ぶ体 */
  B.yoru = P =>
    naka(P, {
      tk: 0.88,
      gs: 1.05,
      fx: 0.94,
      ft: 0.95,
      bul: 0.3,
      hot: '#7dffe0',
      hand: 1,
      J: {
        H: [1.35, 10.4, 0],
        N: [1.95, 6.5, 0.8],
        A: [2.2, 1.7, -0.45],
        W: 11.3,
        K: 15.3,
        Sh: [2.7, 14.2, 0],
        E: [3.5, 11.3, -0.4],
        w: [3.6, 8.6, 0.5]
      },
      thigh(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.8, s * 0.08, 0.05, 0.405, 0.54, 2],
            [0.7, s * 0.12, 0.15, 0.765, 0.9, 1.9],
            [-0.8, s * 0.05, 0.12, 0.594, 0.738, 1.9],
            [-1.5, 0, 0.1, 0.378, 0.45, 2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [1.1, s * 0.702, 0, 0.1, 0.3, 2],
            [0, s * 0.792, 0, 0.14, 0.5, 2],
            [-1.1, s * 0.558, 0, 0.06, 0.16, 2]
          ],
          c.K
        );
      },
      shin(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [3.1, 0, 0.7, 0.04, 0.05, 2],
            [2.0, 0, 0.55, 0.52, 0.55, 1.7],
            [0.6, 0, 0.1, 0.72, 0.98, 1.6],
            [-1.0, 0, 0, 0.52, 0.7, 1.7],
            [-2.3, 0, 0, 0.36, 0.42, 2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [1.2, s * 0.66, -0.3, 0.06, 0.2, 2],
            [0, s * 0.8, -0.6, 0.08, 0.5, 2],
            [-2.3, s * 0.8, -1.3, 0.03, 0.1, 2]
          ],
          c.K
        );
      },
      foot(F, s, c) {
        c.hu(
          F,
          'z',
          [
            [-1.4, 0, 0.5, 0.24, 0.42, 2],
            [-0.4, 0, 0.72, 0.46, 0.62, 2],
            [1.0, 0, 0.4, 0.46, 0.38, 1.9],
            [2.4, 0, 0.17, 0.2, 0.15, 2]
          ],
          c.K
        );
      },
      hips(r, c) {
        c.hu(
          r,
          'y',
          [
            [11.3, 0, 0.05, 0.86, 0.8, 2],
            [10.4, 0, 0.15, 1.1, 1.05, 2],
            [9.4, 0, 0.35, 0.5, 0.55, 1.9]
          ],
          c.K
        );
        c.hu(
          r,
          'y',
          [
            [10.9, 0, 1.0, 0.5, 0.2, 2],
            [9.4, 0, 1.25, 0.56, 0.16, 2],
            [7.0, 0, 1.3, 0.36, 0.1, 2],
            [5.9, 0, 1.2, 0.04, 0.04, 2]
          ],
          c.C
        );
      },
      body(r, c) {
        c.hu(
          r,
          'y',
          [
            [15.0, 0, 0, 0.7, 0.7, 2],
            [14.3, 0, 0.25, 1.7, 1.1, 1.8],
            [13.4, 0, 0.4, 1.6, 1.3, 1.6],
            [12.3, 0, 0.2, 1.0, 0.95, 1.8],
            [11.4, 0, 0, 0.8, 0.75, 2]
          ],
          c.K
        );
        /* 胸で合わさる襟 */
        for (const s of S2)
          c.hu(
            r,
            'y',
            [
              [1.6, s * 0.75, -0.1, 0.42, 0.3, 2],
              [0.4, s * 0.45, 0.5, 0.55, 0.26, 2],
              [-1.6, s * 0.05, 0.42, 0.3, 0.16, 2],
              [-2.4, 0, 0.1, 0.05, 0.05, 2]
            ],
            c.W,
            [0, 14.0, 1.0]
          );
        bkIn(r);
        c.hu(
          r,
          'y',
          [
            [14.7, 0, -0.9, 0.9, 0.5, 2],
            [13.4, 0, -1.1, 1.1, 0.6, 2],
            [12.2, 0, -0.9, 0.7, 0.4, 2]
          ],
          c.K
        );
        for (const s of S2) nozzle(r, [s * 0.5, 12.5, -1.35], 0.32, 0.7, [0.35, 0, 0], '#7dffe0');
        /* 外套: 5枚の細い板が、背中から足首まで重なって垂れる */
        for (let i = -2; i <= 2; i++) {
          const a = i * 0.36,
            l = 1 - Math.abs(i) * 0.09;
          c.hu(
            r,
            'y',
            [
              [0.5, 0, 0.1, 0.5, 0.14, 2],
              [-1.0, 0, -0.5, 0.8, 0.16, 2],
              [-5.0 * l, 0, -1.25, 1.0, 0.12, 2],
              [-9.6 * l, 0, -1.7, 0.86, 0.08, 2],
              [-11.6 * l, 0, -1.75, 0.05, 0.03, 2]
            ],
            i % 2 ? c.K : c.W,
            [Math.sin(a) * 1.9, 14.5, -0.35 - Math.cos(a) * 1.35],
            [0, a, 0]
          );
        }
        bkOut(r, r);
      },
      head(r, c) {
        q(r, cyl(0.3, 0.36, 0.8, 'y', 14), rb, 0, 15.3, 0);
        /* 頭巾: 尖った庇が目を隠し、後ろへ流れる */
        c.hu(
          r,
          'z',
          [
            [-2.0, 0, 17.0, 0.06, 0.08, 2],
            [-1.0, 0, 16.7, 0.7, 0.72, 2],
            [0.0, 0, 16.6, 0.98, 1.0, 1.9],
            [0.7, 0, 16.85, 0.82, 0.7, 1.8],
            [1.45, 0, 16.75, 0.08, 0.1, 2]
          ],
          c.W
        );
        c.hu(
          r,
          'z',
          [
            [0.2, 0, 16.2, 0.7, 0.6, 2],
            [0.85, 0, 16.15, 0.55, 0.52, 2],
            [1.05, 0, 16.1, 0.3, 0.3, 2]
          ],
          c.D
        );
        EYEO = q(r, new T.SphereGeometry(0.17, 14, 10), c.L, 0.26, 16.3, 0.98);
        c.hu(
          r,
          'y',
          [
            [15.7, 0, 0, 0.62, 0.6, 2],
            [15.3, 0, 0.05, 1.0, 0.9, 2],
            [14.9, 0, 0.1, 1.25, 1.0, 2]
          ],
          c.C
        );
      },
      shoulder(g, s, c) {
        /* 肩掛け */
        c.hu(
          g,
          'y',
          [
            [2.3, -s * 0.2, 0, 0.5, 0.6, 2],
            [1.6, s * 0.3, 0, 1.0, 1.1, 1.8],
            [0.2, s * 0.7, -0.1, 0.7, 1.16, 1.7],
            [-1.7, s * 1.0, -0.4, 0.2, 0.66, 1.8],
            [-2.6, s * 1.05, -0.6, 0.04, 0.06, 2]
          ],
          c.W
        );
      },
      fore(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.5, 0, 0, 0.36, 0.42, 2],
            [0.4, s * 0.06, 0, 0.56, 0.66, 1.8],
            [-1.4, 0, 0, 0.36, 0.42, 2]
          ],
          c.K
        );
        c.hu(
          g,
          'y',
          [
            [2.3, s * 0.5, -0.5, 0.03, 0.04, 2],
            [0.6, s * 0.62, -0.2, 0.14, 0.46, 1.9],
            [-1.4, s * 0.46, 0, 0.1, 0.24, 2]
          ],
          c.C
        );
      }
    });
  /* 深海: 光る線で熱を感じ取る、深海の生き物。頭が肩に沈み、大きな背の殻をかぶる */
  B.shinkai = P =>
    naka(P, {
      tk: 1.02,
      gs: 1.3,
      fx: 1,
      ft: 1.1,
      hand: 1.35,
      hot: '#8fe8ff',
      J: DVJ({ H: [1.7, 9.3, -0.1], K: 14.2, Sh: [3.9, 14.0, 0.1], E: [5.0, 11.2, -0.1], w: [4.95, 8.5, 0.9] }),
      thigh(g, s, c) {
        for (let i = 0; i < 4; i++)
          c.hu(
            g,
            'y',
            [
              [1.9 - i * 0.7, s * 0.05, 0.1, 0.35, 0.4, 2.1],
              [1.55 - i * 0.7, s * 0.08, 0.1, 0.82 - i * 0.07, 0.9 - i * 0.08, 2.1],
              [1.15 - i * 0.7, 0, 0.1, 0.6 - i * 0.06, 0.66 - i * 0.06, 2.1]
            ],
            c.K
          );
      },
      shin(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [3.0, 0, 0.8, 0.04, 0.08, 2],
            [2.0, 0, 0.55, 0.46, 0.44, 2.1],
            [0.4, 0, 0.15, 0.68, 0.72, 2.2],
            [-1.4, 0, 0.1, 0.5, 0.5, 2.2],
            [-2.2, 0, 0.1, 0.4, 0.4, 2.1]
          ],
          c.K
        );
        c.hu(
          g,
          'y',
          [
            [1.6, s * 0.62, 0.4, 0.02, 0.03, 2],
            [0.4, s * 0.68, 0.3, 0.05, 0.08, 2],
            [-1.6, s * 0.5, 0.3, 0.02, 0.03, 2]
          ],
          c.L
        );
      },
      foot(F, s, c) {
        c.hu(
          F,
          'z',
          [
            [-1.7, 0, 0.4, 0.3, 0.3, 2.2],
            [-0.4, 0, 0.75, 0.65, 0.7, 2.3],
            [1.0, 0, 0.5, 0.85, 0.48, 2.3],
            [2.0, 0, 0.35, 0.8, 0.3, 2.3]
          ],
          c.K
        );
        for (const x of [-0.6, 0, 0.6])
          c.hu(
            F,
            'z',
            [
              [1.4, x, 0.5, 0.2, 0.2, 2],
              [2.4, x * 1.15, 0.36, 0.22, 0.24, 2],
              [3.4, x * 1.3, 0.08, 0.03, 0.05, 2]
            ],
            c.W
          );
      },
      hips(r, c) {
        c.hu(
          r,
          'y',
          [
            [10.8, 0, 0, 1.0, 0.95, 2.2],
            [10.0, 0, 0, 1.5, 1.2, 2.3],
            [9.0, 0, 0.1, 0.9, 1.0, 2.2],
            [8.0, 0, 0.3, 0.06, 0.1, 2]
          ],
          c.K
        );
      },
      body(r, c) {
        q(r, cyl(0.85, 0.85, 2.4, 'y', 18), c.D, 0, 11.0, 0);
        for (let i = 0; i < 2; i++) c.ring(r, 0.95, 0.18, c.K, [0, 10.95 + i * 0.32, 0]);
        /* 節のある腹 */
        for (let i = 0; i < 4; i++)
          c.hu(
            r,
            'y',
            [
              [11.9 + i * 0.55, 0, 0, 0.7, 0.7, 2.1],
              [11.55 + i * 0.55, 0, 0.12, 1.15 + i * 0.2, 1.05 + i * 0.12, 2.1],
              [11.1 + i * 0.55, 0, 0, 0.9 + i * 0.15, 0.8 + i * 0.1, 2.1]
            ],
            i % 2 ? c.K : c.D
          );
        c.hu(
          r,
          'y',
          [
            [15.2, 0, -0.3, 1.2, 0.9, 2.2],
            [14.4, 0, 0.1, 2.7, 1.5, 2.2],
            [13.4, 0, 0.2, 2.2, 1.5, 2.2],
            [12.6, 0, 0.1, 1.2, 1.0, 2.2]
          ],
          c.K
        );
        c.ring(r, 0.8, 0.14, c.C, [0, 13.5, 1.72], [-0.05, 0, 0]);
        q(r, orb(0.72, 0.72, 0.24, 18, 10), c.L, 0, 13.5, 1.66, -0.05);
        /* 肩から背をおおう、ひとつながりの殻 */
        c.hu(
          r,
          'z',
          [
            [2.3, 0, -0.9, 0.7, 0.12, 2.1],
            [1.4, 0, 0.0, 2.6, 0.5, 2.2],
            [0.0, 0, 0.45, 3.9, 0.85, 2.2],
            [-1.6, 0, 0.1, 3.3, 1.1, 2.2],
            [-2.8, 0, -1.0, 1.7, 0.8, 2.1],
            [-3.5, 0, -2.2, 0.3, 0.2, 2]
          ],
          c.W,
          [0, 15.35, -0.4]
        );
        for (const s of S2)
          for (let i = 0; i < 3; i++)
            q(
              r,
              orb(0.17 - i * 0.02, 0.1, 0.17 - i * 0.02, 10, 6),
              c.L,
              s * (1.5 + i * 0.65),
              16.3 - i * 0.16,
              0.35 - i * 0.35
            );
        bkIn(r);
        for (const s of S2) nozzle(r, [s * 1.0, 12.7, -2.0], 0.62, 1.0, [0.5, 0, 0], '#8fe8ff');
        bkOut(r, r);
      },
      head(r, c) {
        c.hu(
          r,
          'z',
          [
            [1.7, 0, -0.1, 0.35, 0.25, 2.1],
            [1.1, 0, 0.05, 0.85, 0.55, 2.2],
            [0.2, 0, 0.1, 0.95, 0.65, 2.2],
            [-0.8, 0, 0.1, 0.6, 0.45, 2.1]
          ],
          c.K,
          [0, 14.95, 1.2]
        );
        c.hu(
          r,
          'z',
          [
            [1.78, 0, 0.05, 0.3, 0.1, 2.1],
            [1.15, 0, 0.12, 0.88, 0.2, 2.1],
            [0.4, 0, 0.18, 0.96, 0.12, 2.1]
          ],
          gl,
          [0, 14.95, 1.2]
        );
        dvEye(r, 15.12, 2.62, 0.36);
      },
      shoulder(g, s, c) {
        for (let i = 0; i < 3; i++)
          c.hu(
            g,
            'y',
            [
              [1.9 - i * 0.75, 0, 0, 0.35, 0.4, 2.1],
              [1.45 - i * 0.75, s * 0.06, 0, 0.86 - i * 0.08, 0.92 - i * 0.08, 2.1],
              [1.0 - i * 0.75, 0, 0, 0.62 - i * 0.06, 0.66 - i * 0.06, 2.1]
            ],
            c.K
          );
      },
      fore(g, s, c) {
        c.hu(
          g,
          'y',
          [
            [1.9, s * 0.3, -0.5, 0.06, 0.1, 2],
            [1.0, s * 0.18, -0.1, 0.72, 0.85, 2.2],
            [-0.5, s * 0.1, 0, 0.9, 1.0, 2.2],
            [-1.5, 0, 0, 0.62, 0.68, 2.2]
          ],
          c.W
        );
        c.hu(
          g,
          'y',
          [
            [0.9, s * 0.95, 0.1, 0.02, 0.03, 2],
            [0, s * 1.02, 0.1, 0.05, 0.09, 2],
            [-1.1, s * 0.8, 0.1, 0.02, 0.03, 2]
          ],
          c.L
        );
      }
    });
  B.kou = koboMech(HAGANE, { pal: HAGANE.pal, bk: p => /背/.test(p.n), drop: () => '' });
  B.kouJ = koboMech(HAGANE_J, { pal: HAGANE.pal, bk: p => /背|羽/.test(p.n), drop: () => '' });
  B.kouN = koboMech(HAGANE_N, { pal: HAGANE.pal, bk: p => /背/.test(p.n), drop: () => '' });
  for (const k in GUNTAI) B[k] = koboMech(GUNTAI[k], { pal: GUNTAI[k].pal, bk: p => /^背/.test(p.n), drop: () => '' });
  B.saihyo = koboMech(SAIHYO, {
    pal: ['#3f4856', '#59636f', '#c9ced4', '#8feaff'],
    bk: p => /^(錨|背中)/.test(p.n),
    drop: p => (/^錨/.test(p.n) && p.n !== '錨の留め' ? 'A' : /^(船首の盾|盾)/.test(p.n) && p.n !== '盾の軸' ? 'S' : '')
  });
  /* 騎士の長剣。握りが原点、切っ先は -y の先 */
  function sword(team) {
    const g = new T.Group(),
      o = new T.Group(),
      P = PAL.kishi[team ? 1 : 0],
      cv = c => ({ k: 'curve', c }),
      A = (m, S, ax = 'y') => add(o, hull(ax, S, { bul: 0.2 }), m);
    A({ k: 'curvem', c: '#d5dbe2' }, [
      [-1.0, 0, 0, 0.12, 0.5, 1.4],
      [-1.6, 0, 0, 0.17, 0.62, 1.3],
      [-9.6, 0, 0, 0.13, 0.46, 1.3],
      [-11.4, 0, 0, 0.02, 0.03, 1.4]
    ]);
    A(cv(P[1]), [
      [-1.6, 0, 0, 0.18, 0.12, 2],
      [-2.2, 0, 0, 0.2, 0.17, 2],
      [-7.4, 0, 0, 0.16, 0.08, 2]
    ]);
    A(
      cv(P[2]),
      [
        [-2.3, 0, -1.25, 0.1, 0.16, 2],
        [-1.6, 0, -0.75, 0.2, 0.22, 2],
        [0, 0, -0.98, 0.26, 0.26, 2],
        [1.6, 0, -0.75, 0.2, 0.22, 2],
        [2.3, 0, -1.25, 0.1, 0.16, 2]
      ].map(([z, x, y, w, h, e]) => [z, x, y, w, h, e]),
      'z'
    );
    add(o, cyl(0.2, 0.2, 2.4, 'y', 12), dk, [0, 0.2, 0]);
    add(o, new T.SphereGeometry(0.4, 14, 10), cv(P[2]), [0, 1.6, 0]);
    o.updateMatrixWorld(true);
    bake(
      g,
      o.children.map(c => [c, c.matrixWorld.clone()]),
      []
    );
    return g;
  }
  /* 手に持つ錨の槍。握りが原点、爪は -y の先 */
  function anchor(team) {
    const g = new T.Group(),
      o = new T.Group(),
      P = PAL.saihyo[team ? 1 : 0],
      z = (-34 * PI) / 180,
      F = new T.Matrix4().makeRotationZ(-z).multiply(new T.Matrix4().makeTranslation(0.2, -14.6, 3));
    for (const p of SAIHYO.parts)
      if (/^錨/.test(p.n) && p.n !== '錨の留め')
        kbBake(
          o,
          kbShape(p, c => (c === '#8feaff' ? P[3] : c === '#c9ced4' ? P[2] : c)),
          F.clone().multiply(kbBone('torso', SAIHYO.j)).multiply(kbTRS(p))
        );
    /* 柄の上寄りを握る */
    const l = o.children.map(c => [c, new T.Matrix4().makeTranslation(0, -4.2, 0)]);
    bake(g, l, []);
    return g;
  }
  const PAL = (RIGX.PAL = {
    yoru: [
      ['#6f9c8b', '#1d2530', '#d9d2c2', '#ffa63a'],
      ['#6f9c8b', '#1d2530', '#d9d2c2', '#ffa63a']
    ],
    shinkai: [
      ['#d9c26a', '#203f49', '#c98d4a', '#8df0ff'],
      ['#a8657e', '#3d2a3a', '#c98d4a', '#ff9a7a']
    ],
    tsubaki: [
      ['#ece9e2', '#20242c', '#b5262f', '#ffb84a'],
      ['#ece9e2', '#20242c', '#b5262f', '#ffb84a']
    ],
    todoro: [
      ['#c3cad3', '#1b2547', '#3a4766', '#7dffd0'],
      ['#c3cad3', '#1b2547', '#3a4766', '#7dffd0']
    ],
    wari: [
      ['#e4e3dd', '#39434f', '#b9dc34', '#d8ff5a'],
      ['#cfc3ae', '#4a2f33', '#e07a2a', '#ffb070']
    ],
    wariL: [
      ['#e4e3dd', '#39434f', '#b9dc34', '#d8ff5a'],
      ['#cfc3ae', '#4a2f33', '#e07a2a', '#ffb070']
    ],
    wariR: [
      ['#e4e3dd', '#39434f', '#b9dc34', '#d8ff5a'],
      ['#cfc3ae', '#4a2f33', '#e07a2a', '#ffb070']
    ],
    haya: [
      ['#dfe3e6', '#27364a', '#ff8a2a', '#9fe8ff'],
      ['#9a948f', '#46283a', '#ffc23a', '#ffb070']
    ],
    kishi: [
      ['#aab3bf', '#2f4a86', '#c39a45', '#9fe0ff'],
      ['#8d8a90', '#7a2c34', '#d8b45a', '#ffb070']
    ],
    kou: [
      ['#cfc8b6', '#2b3a55', '#d8552e', '#8feaff'],
      ['#5a5f6b', '#6b2630', '#e0a63a', '#ffae5a']
    ],
    kouJ: [
      ['#cfc8b6', '#2b3a55', '#d8552e', '#8feaff'],
      ['#5a5f6b', '#6b2630', '#e0a63a', '#ffae5a']
    ],
    kouN: [
      ['#cfc8b6', '#2b3a55', '#d8552e', '#ff5a2a'],
      ['#5a5f6b', '#6b2630', '#e0a63a', '#ffb02a']
    ],
    iwato: [
      ['#9a7f58', '#43453c', '#b8492f', '#ffd27a'],
      ['#6f7480', '#3a2f3a', '#d0632c', '#ff9a6a']
    ],
    tomosi: [
      ['#e9e4d6', '#1f5a50', '#ff8a24', '#fff0a8'],
      ['#565c68', '#5a2430', '#f0c040', '#ffb08a']
    ],
    kuwa: [
      ['#5f6650', '#2f322f', '#d9a32b', '#ffb24a'],
      ['#7a6a5c', '#2d2a33', '#c8502f', '#ff7a5a']
    ],
    saihyo: [
      ['#3f4856', '#59636f', '#c9ced4', '#8feaff'],
      ['#5b3a35', '#7d564c', '#d8c49a', '#ffae5a']
    ],
    raid: [
      ['#59302c', '#e2d6bb', '#7f8a8c'],
      ['#39464e', '#e0863a', '#b5a88e']
    ],
    std: [
      ['#d8cfba', '#2f807a'],
      ['#cdbfae', '#b8502a']
    ],
    fast: [
      ['#7488a0', '#39465a', '#d0602c'],
      ['#8a5b58', '#3b2a33', '#f0b62e']
    ],
    heavy: [
      ['#c98a26', '#5b4f33'],
      ['#7c4a5e', '#3d2a3a']
    ],
    lady: [
      ['#f2f1ee', '#c22f3c'],
      ['#4a4753', '#ff6a3c']
    ],
    guard: [
      ['#dcd9cd', '#1f4e5e', '#e0b02e', '#f4f1e6'],
      ['#cbb9a4', '#6a4238', '#e8a32e', '#f6ead8']
    ],
    quad: [
      ['#b9bdb6', '#454d57', '#d8622c', '#e9e4d6'],
      ['#75594a', '#2e2a30', '#e8b02e', '#efe2c6']
    ],
    ace: [
      ['#e8e4d8', '#3f6f8c'],
      ['#cbb9a4', '#6a4238']
    ],
    edge: [
      ['#eceae4', '#2c4a8a'],
      ['#cbb9a4', '#6a4238']
    ],
    patrol: [
      ['#e6e3d8', '#2b5d8f'],
      ['#cbb9a4', '#6a4238']
    ],
    chief: [
      ['#3a3546', '#7a2434'],
      ['#7c4a5e', '#3d2a3a']
    ],
    proto: [
      ['#e4ded0', '#39465a'],
      ['#cbb9a4', '#6a4238']
    ],
    belle: [
      ['#f1ece0', '#3f6a4e'],
      ['#4a4753', '#c86a52']
    ],
    diver: [
      ['#d9c26a', '#2f5f66'],
      ['#7c4a5e', '#3d2a3a']
    ],
    diverN: [
      ['#d9c26a', '#24474f', '#c98d4a', '#8df0ff'],
      ['#a8657e', '#3d2a3a', '#c98d4a', '#ff9a7a']
    ],
    heavyN: [
      ['#d8962c', '#4a4232', '#d9d4c6', '#ffd06a'],
      ['#9a5f78', '#3d2a3a', '#d9d4c6', '#ff9a7a']
    ],
    chiefN: [
      ['#4a4458', '#2c2834', '#b8344a', '#ff8a5a'],
      ['#8f5a72', '#3d2a3a', '#e0b45a', '#ffd06a']
    ],
    grunt: [
      ['#8a8468', '#4f4a38'],
      ['#7c4a5e', '#3d2a3a']
    ],
    drone: [
      ['#ffffff', '#3a3f46', '#d9812c', '#f4f2ea'],
      ['#e0b7a0', '#372d2c', '#e0563c', '#f6e8dc']
    ]
  });
  const metal = tex((g, w, h) => {
    g.fillStyle = '#f2f2f2';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.strokeStyle = rnd() < 0.5 ? `rgba(30,32,38,${0.05 + rnd() * 0.14})` : `rgba(255,255,255,${0.1 + rnd() * 0.3})`;
      g.lineWidth = 0.6 + rnd() * 1.2;
      g.beginPath();
      const x = rnd() * w,
        y = rnd() * h,
        l = 20 + rnd() * 120;
      g.moveTo(x, y);
      g.lineTo(x + rnd() * 10 - 5, y + l);
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      const x = rnd() * w,
        y = rnd() * h,
        q = 14 + rnd() * 50,
        a = g.createRadialGradient(x, y, 0, x, y, q);
      a.addColorStop(0, `rgba(${rnd() < 0.5 ? '96,62,40' : '30,30,36'},.22)`);
      a.addColorStop(1, 'rgba(40,34,30,0)');
      g.fillStyle = a;
      g.fillRect(x - q, y - q, q * 2, q * 2);
    }
    g.strokeStyle = 'rgba(20,22,28,.55)';
    g.lineWidth = 2;
    for (const y of [90, 300, 410]) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    for (const x of [130, 390]) {
      g.beginPath();
      g.moveTo(x, 90);
      g.lineTo(x, 300);
      g.stroke();
    }
    for (let i = 0; i < 20; i++) {
      g.fillStyle = 'rgba(20,22,28,.6)';
      g.beginPath();
      g.arc(13 + i * 26, 100, 2.4, 0, 7);
      g.arc(13 + i * 26, 290, 2.4, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 70; i++) {
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 7, 1 + rnd() * 2);
    }
  });
  /* 都市迷彩: 灰色4色の角ばった斑を、板金の汚れの下に敷く */
  const camo = tex(
    (g, w, h) => {
      g.fillStyle = '#8b9096';
      g.fillRect(0, 0, w, h);
      const B0 = 32;
      for (const [c, n, z] of [
        ['#b9bdc0', 46, 5],
        ['#5c626a', 52, 5],
        ['#33383f', 30, 4],
        ['#c9ccce', 20, 3]
      ]) {
        g.fillStyle = c;
        for (let i = 0; i < n; i++) {
          let x = ((rnd() * w) / B0) | 0,
            y = ((rnd() * h) / B0) | 0;
          for (let k = 0; k < z * 2; k++) {
            const a = 1 + ((rnd() * 3) | 0),
              b = 1 + ((rnd() * 2) | 0);
            for (const ox of [0, -w]) for (const oy of [0, -h]) g.fillRect(x * B0 + ox, y * B0 + oy, a * B0, b * B0);
            x = (x + ((rnd() * 3) | 0) - 1 + 32) % 32;
            y = (y + ((rnd() * 3) | 0) - 1 + 32) % 32;
          }
        }
      }
      g.globalCompositeOperation = 'multiply';
      g.drawImage(panel.image, 0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
    },
    1024,
    1024
  );
  const mats = {
    curvem: new T.MeshStandardMaterial({
      map: metal,
      vertexColors: true,
      roughness: 0.38,
      metalness: 0.35,
      side: T.DoubleSide
    }),
    curve: new T.MeshStandardMaterial({
      map: panel,
      vertexColors: true,
      roughness: 0.5,
      metalness: 0.18,
      side: T.DoubleSide
    }),
    camo: new T.MeshStandardMaterial({
      map: camo,
      vertexColors: true,
      roughness: 0.66,
      metalness: 0.08,
      flatShading: true
    }),
    paint: new T.MeshStandardMaterial({
      map: panel,
      vertexColors: true,
      roughness: 0.6,
      metalness: 0.1,
      flatShading: true
    }),
    mech: new T.MeshStandardMaterial({
      map: metal,
      vertexColors: true,
      roughness: 0.48,
      metalness: 0.28,
      flatShading: true
    }),
    glass: new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.12,
      metalness: 0.4,
      emissive: '#123c46',
      emissiveIntensity: 0.7
    }),
    lit: new T.MeshBasicMaterial({ vertexColors: true })
  };
  const txt = (t, c) =>
      decal('r' + t + c, 256, 96, g => {
        g.fillStyle = c;
        g.font = '900 ' + (t.length > 3 ? 56 : 80) + 'px "Dela Gothic One",Impact,sans-serif';
        g.textAlign = 'center';
        g.fillText(t, 128, 78);
        chip(g, 256, 96, 30);
      }),
    tiger = () =>
      decal('tg', 256, 24, g => {
        g.fillStyle = '#e8b22e';
        g.fillRect(0, 0, 256, 24);
        g.fillStyle = '#201d20';
        for (let i = -1; i < 9; i++) {
          g.beginPath();
          g.moveTo(i * 32, 24);
          g.lineTo(i * 32 + 16, 24);
          g.lineTo(i * 32 + 32, 0);
          g.lineTo(i * 32 + 16, 0);
          g.fill();
        }
        chip(g, 256, 24, 20);
      });
  /* 部品の一覧を材質ごとに1つのメッシュへ */
  function bake(node, list, out, uk = 1) {
    const by = {};
    for (const [o, m] of list) {
      const k = o.material.k;
      if (k === 'txt' || k === 'tiger') {
        const q = new T.Mesh(o.geometry, k === 'txt' ? txt(o.material.t, o.material.c) : tiger());
        m.decompose(q.position, q.quaternion, q.scale);
        q.receiveShadow = true;
        node.add(q);
        out.push(q);
        continue;
      }
      (by[k] = by[k] || []).push([o, m]);
    }
    for (const k in by) {
      const P = [],
        N = [],
        C = [],
        U = [],
        v = V(),
        n3 = new T.Matrix3(),
        col = new T.Color(),
        /* どの頂点が何色で作られたか(iro.js が塗り替えに使う) */
        run = [];
      for (const [o, m] of by[k]) {
        let g = o.geometry;
        if (g.index) g = g.toNonIndexed();
        if (!g.attributes.normal) g.computeVertexNormals();
        n3.getNormalMatrix(m);
        col.set(o.material.c);
        const p = g.attributes.position,
          n = g.attributes.normal,
          c = g.attributes.color,
          u = g.attributes.uv;
        run.push([P.length / 3, p.count, '#' + col.getHexString(), k]);
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(m);
          P.push(v.x, v.y, v.z);
          v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize();
          N.push(v.x, v.y, v.z);
          const q = c ? c.getX(i) : 1;
          C.push(col.r * q, col.g * q, col.b * q);
          U.push(u ? u.getX(i) * uk : 0, u ? u.getY(i) * uk : 0);
        }
      }
      const g = new T.BufferGeometry();
      for (const [q, a, z] of [
        ['position', P, 3],
        ['normal', N, 3],
        ['color', C, 3],
        ['uv', U, 2]
      ])
        g.setAttribute(q, new T.Float32BufferAttribute(a, z));
      g.userData.run = run;
      const q = mesh(g, mats[k], k !== 'lit');
      node.add(q);
      out.push(q);
    }
  }
  const RX = a => new T.Matrix4().makeRotationX(a),
    TR = v => new T.Matrix4().makeTranslation(v.x, v.y, v.z),
    ang = (a, b) => Math.atan2(-(b.z - a.z), -(b.y - a.y)),
    plane = (a, b) => Math.hypot(b.y - a.y, b.z - a.z);
  const near = (p, a, b, out) => {
    const d = b.clone().sub(a),
      t = p.clone().sub(a).dot(d) / d.lengthSq();
    out.t = t;
    return p.distanceTo(a.clone().addScaledVector(d, clamp(t, 0, 1)));
  };
  /* 指が1本ずつ曲がる左手と、首を振る噴射口は、出撃の演出の間だけ見せる(ふだんは固まった軽い方を描く) */
  function mkHand(node, M0, { m, m2, s }, all) {
    const G = new T.Group(),
      I = (x, y, z, rz = 0) => new T.Matrix4().makeRotationZ(rz).setPosition(x, y, z),
      it = (geometry, material, ...p) => [{ geometry, material }, I(...p)],
      grp = (p, x, y, z) => {
        const g = new T.Group();
        g.position.set(x, y, z);
        p.add(g);
        return g;
      };
    M0.decompose(G.position, G.quaternion, G.scale);
    node.add(G);
    bake(
      G,
      [
        it(cyl(0.5, 0.44, 0.4, 'y', 12), m2, 0, 0.72, 0),
        it(blob(0.62, 1.15, 1.3, { b: 0.16, top: 0.86 }), m, 0.2, 0.05, 0),
        it(blob(0.5, 0.95, 1.15, { b: 0.14 }), m, -0.08, 0.08, -0.02),
        it(blob(0.12, 0.7, 0.9, { b: 0.04 }), m2, 0.53, 0.05, 0)
      ],
      all
    );
    const F = [];
    for (let i = 0; i < 4; i++) {
      const l = i === 3 ? 0.84 : i === 1 ? 1.06 : 1,
        a = grp(G, 0.2, -0.52, 0.47 - i * 0.315),
        b = grp(a, 0, -0.76 * l, 0),
        c = grp(b, 0, -0.58 * l, 0);
      bake(
        a,
        [
          it(cyl(0.19, 0.19, 0.27, 'z', 10), dk, 0, 0, 0),
          it(blob(0.36, 0.72 * l, 0.27, { b: 0.08 }), m2, 0, -0.38 * l, 0)
        ],
        all
      );
      bake(
        b,
        [
          it(cyl(0.16, 0.16, 0.26, 'z', 10), dk, 0, 0, 0),
          it(blob(0.31, 0.56 * l, 0.26, { b: 0.07 }), m, 0, -0.3 * l, 0)
        ],
        all
      );
      bake(
        c,
        [
          it(cyl(0.13, 0.13, 0.25, 'z', 10), dk, 0, 0, 0),
          it(blob(0.26, 0.42 * l, 0.24, { b: 0.07 }), m2, 0, -0.2 * l, 0)
        ],
        all
      );
      F.push([a, b, c]);
    }
    const t = grp(G, -0.05, 0.3, 0.66),
      t2 = grp(t, 0, -0.62, 0);
    bake(t, [it(blob(0.34, 0.66, 0.34, { b: 0.1 }), m, 0, -0.3, 0)], all);
    bake(t2, [it(blob(0.28, 0.52, 0.3, { b: 0.09 }), m2, 0, -0.22, 0)], all);
    /* k: 0=開く 1=握る。小指側から順に閉じる。[人差し指..小指, 親指] で1本ずつも渡せる */
    const set = k => {
      F.forEach((f, i) => {
        const q = Array.isArray(k) ? k[i] : clamp(k * 1.6 - (3 - i) * 0.2, 0, 1),
          e = q * q * (3 - 2 * q);
        f[0].rotation.z = -lerp(0.16, 1.5, e);
        f[1].rotation.z = -lerp(0.22, 1.6, e);
        f[2].rotation.z = -lerp(0.16, 1.35, e);
      });
      const q = Array.isArray(k) ? k[4] : clamp(k * 1.7 - 0.7, 0, 1),
        e = q * q * (3 - 2 * q);
      t.rotation.set(lerp(-0.85, -0.12, e), 0, -lerp(0.1, 0.35, e));
      t2.rotation.set(lerp(0.25, 0.1, e), 0, -lerp(0.1, 1.25, e));
    };
    set(1);
    G.visible = false;
    /* wr=手首の位置。右手は左手を鏡写しにして使う */
    const wr = V(0, 0.72, 0).applyMatrix4(M0);
    if (s < 0) G.scale.x *= -1;
    return { G, set, S: null, s, wr, k: Math.abs(G.scale.y) };
  }
  function show(rig, on) {
    const f = rig.fing;
    if (f) {
      f.G.visible = on;
      f.S.visible = !on;
    }
    for (const q of rig.piv) {
      q.children[0].visible = on;
      if (!on) q.quaternion.copy(q.userData.q);
    }
    for (const o of rig.nzS) o.visible = !on;
  }
  /* 噴射口の首振り。首振りモーターのように、全部そろって素早く回り、ぴたっと止まる。止まったら元の1つの塊に戻す。
     SV: 回る速さ、加速、無視する小さな差(rad) */
  const SV = { v: 17, a: 210, dead: 0.004 };
  const gF = V(),
    gA = V(),
    gT = V(),
    gQ = new T.Quaternion(),
    gM = new T.Matrix4(),
    DN = V(0, -1, 0);
  function gimbal(rs, st, m, dt, seen) {
    const act = seen && !m.dead && (m.boost || m.jet || m.zj || m.tb > 0);
    st.v = st.v || m.vel.clone();
    st.a = st.a || V();
    if (dt > 0) {
      gA.copy(m.vel).sub(st.v).divideScalar(Math.max(dt, 0.004)).clampLength(0, 420);
      st.a.lerp(gA, 1 - Math.exp(-14 * dt));
      st.v.copy(m.vel);
    }
    st.t = act ? 0.7 : Math.max(0, (st.t || 0) - dt);
    const on = st.t > 0 && seen;
    if (on !== !!st.on) {
      st.on = on;
      for (const r of rs) {
        for (const q of r.piv) {
          q.children[0].visible = on;
          if (!on) q.quaternion.copy(q.userData.q);
          q.userData.s = null;
        }
        for (const o of r.nzS) o.visible = !on;
      }
    }
    if (!on) return;
    /* 噴射を向ける向き: 進む向きの真後ろ。急に減速する間は前へ向けて逆噴射。止まったら元の向きへ戻す */
    const l = m.vel.length(),
      brake = l > 20 && st.a.dot(m.vel) / l < -110,
      home = !act && !brake;
    gF.set(0, 0, 0);
    if (brake) gF.addScaledVector(m.vel, 0.9 / l);
    else if (l > 8 && (m.boost || m.zj || m.tb > 0)) gF.addScaledVector(m.vel, -1 / l);
    gF.y -= m.jet ? 1.1 : 0.25;
    for (const r of rs)
      for (const q of r.piv) {
        const u = q.userData;
        /* カスタムで使わなかった部位の物 */
        if (!q.parent) continue;
        if (!u.d) u.d = DN.clone().applyQuaternion(u.q);
        if (!u.s) {
          u.s = u.d.clone();
          u.to = u.d.clone();
          u.w = 0;
        }
        gT.copy(u.d);
        if (!home) {
          gQ.setFromRotationMatrix(gM.extractRotation(q.parent.matrixWorld)).invert();
          gT.copy(gF).applyQuaternion(gQ).normalize();
          const a = Math.acos(clamp(gT.dot(u.d), -1, 1));
          if (a > 1.05) gT.lerp(u.d, 1 - 1.05 / a).normalize();
        }
        /* 向きが変わったら、全部いっせいに素早く回って、ぴたっと止まる */
        if (home || u.to.angleTo(gT) > SV.dead) u.to.copy(gT);
        const e = u.s.angleTo(u.to);
        u.w = Math.min(SV.v, u.w + SV.a * dt, Math.sqrt(2 * SV.a * e));
        if (e < 0.004 || u.w * dt >= e) {
          u.s.copy(u.to);
          u.w = 0;
        } else {
          gA.crossVectors(u.s, u.to);
          if (gA.lengthSq() < 1e-8) gA.set(1, 0, 0);
          u.s.applyAxisAngle(gA.normalize(), u.w * dt);
        }
        q.quaternion.setFromUnitVectors(u.d, u.s).multiply(u.q);
      }
  }
  const LIMBS = ['thigh', 'shin', 'foot', 'uarm', 'farm'];
  function build(kind, team, eyeC) {
    const D = B[kind](PAL[kind][team]),
      Y = new T.Matrix4().makeRotationY(PI),
      fl = q => V(-q[0], q[1], -q[2]),
      all = [];
    const rest = {},
      nodes = {},
      J = {}; /* 左(-x)と右(+x)の関節位置。前は -z */
    for (const s of S2) {
      const m = q => V(s * q[0], q[1], -q[2]),
        k = s < 0 ? 'L' : 'R';
      J[k] = { H: m(D.H), N: m(D.N), C: D.C && m(D.C), A: m(D.A), Sh: m(D.Sh), E: m(D.E), w: m(D.w) };
      if (D.quad) {
        const q = a => V(s * a[0], a[1], a[2]);
        J[s < 0 ? 'P' : 'Q'] = { H: q(D.H), N: q(D.N), A: q(D.A) };
      }
    }
    const hips = new T.Group();
    rest.hips = TR(V(0, D.H[1], 0));
    nodes.hips = hips;
    const mk = (n, par, m) => {
      const g = new T.Group();
      g.position.setFromMatrixPosition(rest[par].clone().invert().multiply(m));
      nodes[par].add(g);
      nodes[n] = g;
      rest[n] = m;
      return g;
    };
    mk('torso', 'hips', TR(V(0, D.W, 0)));
    mk('head', 'torso', TR(V(0, D.K, 0)));
    mk('back', 'torso', TR(V(0, D.W, 0)));
    const leg = {},
      arm = {};
    for (const k of D.quad ? ['L', 'R', 'P', 'Q'] : ['L', 'R']) {
      const j = J[k],
        p1 = ang(j.H, j.N),
        p2 = ang(j.N, j.C || j.A);
      mk('th' + k, 'hips', TR(j.H).multiply(RX(p1)));
      mk('kn' + k, 'th' + k, TR(j.N).multiply(RX(p2)));
      if (j.C) mk('mt' + k, 'kn' + k, TR(j.C).multiply(RX(ang(j.C, j.A))));
      mk('ft' + k, (j.C ? 'mt' : 'kn') + k, TR(j.A));
      leg[k] = { th: nodes['th' + k], kn: nodes['kn' + k], mt: nodes['mt' + k], ft: nodes['ft' + k] };
      if (k > 'L' && k < 'R') continue;
      mk('u' + k, 'torso', TR(j.Sh).multiply(RX(ang(j.Sh, j.E))));
      mk('f' + k, 'u' + k, TR(j.E).multiply(RX(ang(j.E, j.w))));
      arm[k] = { u: nodes['u' + k], f: nodes['f' + k] };
    }
    const o1 = {},
      pick0 = (p, tag) => {
        const rr = D.quad && p.z > 0 && (tag === 'leg' || tag === 'wheel'),
          k = p.x < 0 ? (rr ? 'P' : 'L') : rr ? 'Q' : 'R',
          j = J[k];
        if (tag === 'wheel') return 'ft' + k;
        if (tag === 'leg') {
          const c = [['th', j.H, j.N], ['kn', j.N, j.C || j.A], ...(j.C ? [['mt', j.C, j.A]] : [])];
          if (!D.quad && p.y < j.A.y + 0.25) return 'ft' + k;
          let b = '',
            bd = 1e9;
          for (const [n, a, q] of c) {
            const d = near(p, a, q, o1) + (o1.t < 0 ? 0.02 : 0);
            if (d < bd - 0.001) {
              bd = d;
              b = n;
              if (n === 'th' && o1.t < 0.06) b = 'hips';
            }
          }
          return b === 'hips' ? b : b + k;
        }
        if (tag === 'arm') {
          const d1 = near(p, j.Sh, j.E, o1),
            t1 = o1.t;
          if (Math.abs(p.x) < Math.abs(j.Sh.x) - 0.35 && p.y > j.E.y) return 'torso';
          const e = j.w.clone().add(j.w.clone().sub(j.E).multiplyScalar(0.6)),
            d2 = near(p, j.E, e, o1);
          return (d2 <= d1 + 0.01 || t1 > 0.97 ? 'f' : 'u') + k;
        }
        return tag || 'torso';
      },
      pick = (p, tag) => {
        const n = pick0(p, tag),
          k = p.x < 0 ? 'L' : 'R',
          j = J[k];
        return RIGX.on &&
          n === 'torso' &&
          (tag === 'arm' || tag === 'torso') &&
          !D.quad &&
          Math.abs(p.x) >= Math.abs(j.Sh.x) - 0.1 &&
          p.y > j.Sh.y - 2.2
          ? 'u' + k
          : n;
      };
    const seg = {},
      push = (n, o, m) => {
        (seg[n] = seg[n] || []).push([o, m]);
      },
      flames = [],
      piv = [],
      nz = {},
      nzS = [],
      pist = [],
      eyes = [];
    let slide = null,
      fing = null;
    const hands = {};
    D.r.applyMatrix4(Y);
    D.r.updateMatrixWorld(true);
    const walk = (c, tag) => {
      const u = c.userData;
      if (u.box) {
        for (const q of c.children) walk(q, q.userData.tag);
        return;
      }
      tag = u.tag || tag;
      if (u.p) {
        const A = u.p.a.clone().applyMatrix4(c.matrixWorld),
          E = u.p.b.clone().applyMatrix4(c.matrixWorld);
        const a = tag === 'torso' ? 'torso' : pick(A, tag),
          b = tag === 'torso' ? 'hips' : pick(E, tag);
        pist.push({
          a,
          b,
          A: A.applyMatrix4(rest[a].clone().invert()),
          E: E.applyMatrix4(rest[b].clone().invert()),
          r: u.p.r
        });
        return;
      }
      const bx = new T.Box3().setFromObject(c, true).getCenter(V());
      /* 使い捨ての装備: 消したり落としたりできるように、専用の節へ入れる */
      let dn = '';
      if (u.drop === 'B') dn = 'drB';
      if (u.drop === 'C') dn = 'dr' + (bx.x < 0 ? 'L' : 'R');
      if (u.drop === 'A') dn = 'drA';
      if (u.drop === 'S') dn = 'drS';
      if (u.drop === 'W') dn = 'drW' + (bx.x < 0 ? 'L' : 'R');
      if (dn && !nodes[dn]) {
        const q = { drA: 'back', drB: 'back', drS: 'torso', drWL: 'torso', drWR: 'torso' }[dn] || 'f' + dn[2];
        mk(dn, q, rest[q].clone());
      }
      /* 工房の機体は、付ける骨が決まっている */
      const at =
        u.at &&
        ({ thigh: 'th', shin: 'kn', foot: 'ft', uarm: 'u', farm: 'f' }[u.at[0]] || '') +
          (LIMBS.includes(u.at[0]) ? (u.at[1] > 0 ? 'L' : 'R') : u.at[0]);
      const n =
          dn || (u.bk ? 'back' : at ? at : u.noz ? pick(V().setFromMatrixPosition(c.matrixWorld), tag) : pick(bx, tag)),
        inv = rest[n].clone().invert();
      if (u.slide) {
        slide = { n, c, inv };
        return;
      }
      if (u.hand) {
        const l = [];
        const h = mkHand(nodes[n], inv.clone().multiply(c.matrixWorld), u.hand, all);
        if (u.hand.s > 0) fing = hands.L = h;
        else hands.R = h;
        c.traverse(o => o.isMesh && l.push([o, inv.clone().multiply(o.matrixWorld)]));
        h.S = new T.Group();
        nodes[n].add(h.S);
        bake(h.S, l, all);
        return;
      }
      c.traverse(o => {
        if (o.userData.noz) {
          const f = new T.Group(),
            m = inv.clone().multiply(o.matrixWorld);
          m.decompose(f.position, f.quaternion, f.scale);
          f.scale.setScalar(1);
          const { r, l } = o.userData.noz;
          f.translateY(-l * 0.55);
          const a = mesh(
              new T.ConeGeometry(r * 0.78, r * 6.4, 9, 1, true).rotateX(PI).translate(0, -r * 3.2, 0),
              FA,
              false
            ),
            w = mesh(new T.ConeGeometry(r * 0.42, r * 4, 8).rotateX(PI).translate(0, -r * 2, 0), FB, false);
          f.add(a, w);
          if (r > 0.55) {
            const g = glow('#ffb050', r * 5);
            f.add(g);
          }
          f.userData.r = r;
          const pv = new T.Group(),
            mv = new T.Group();
          m.decompose(pv.position, pv.quaternion, pv.scale);
          pv.scale.setScalar(1);
          pv.updateMatrix();
          mv.visible = false;
          pv.add(mv);
          pv.userData = { q: pv.quaternion.clone(), i: pv.matrix.clone().invert(), l: [] };
          nodes[n].add(pv);
          o.userData.pv = pv;
          piv.push(pv);
          f.applyMatrix4(pv.userData.i);
          pv.add(f);
          flames.push(f);
        }
        if (!o.isMesh) return;
        const m = inv.clone().multiply(o.matrixWorld);
        let w = o;
        while (w && !w.userData.pv) w = w.parent;
        if (o === EYEO) eyes.push([n, o, m]);
        else if (w) {
          w.userData.pv.userData.l.push([o, w.userData.pv.userData.i.clone().multiply(m)]);
          (nz[n] = nz[n] || []).push([o, m]);
        } else push(n, o, m);
      });
    };
    for (const c of [...D.r.children]) walk(c, c.userData.tag);
    let eye = null;
    const putEye = (par, o, m) => {
      eye = new T.Mesh(o.geometry, new T.MeshBasicMaterial({ color: eyeC }));
      eye.userData.c = eyeC;
      m.decompose(eye.position, eye.quaternion, eye.scale);
      par.add(eye);
      all.push(eye);
    };
    for (const [n, o, m] of eyes) putEye(nodes[n], o, m);
    let lens = null;
    if (slide) {
      const { n, c, inv } = slide;
      lens = new T.Group();
      const m0 = inv.clone().multiply(c.matrixWorld);
      lens.position.setFromMatrixPosition(m0);
      nodes[n].add(lens);
      const li = TR(lens.position).invert(),
        L = [];
      c.traverse(o => {
        if (!o.isMesh) return;
        const m = li.clone().multiply(inv).multiply(o.matrixWorld);
        if (o === EYEO) putEye(lens, o, m);
        else L.push([o, m]);
      });
      bake(lens, L, all);
      lens.userData.x = lens.position.x;
    }
    const fade = [];
    for (const q of piv) {
      const out = [];
      bake(q.children[0], q.userData.l, out);
      all.push(...out);
      if (q.parent === nodes.torso || q.parent === nodes.back) fade.push(...out);
      q.userData.l = null;
    }
    for (const n in nz) {
      const out = [];
      bake(nodes[n], nz[n], out);
      nzS.push(...out);
      all.push(...out);
      if (n === 'torso' || n === 'back' || n === 'drB') fade.push(...out);
    }
    for (const n in seg) {
      const out = [];
      bake(nodes[n], seg[n], out);
      all.push(...out);
      if (
        n === 'torso' ||
        n === 'back' ||
        n === 'drB' ||
        n === 'drA' ||
        n === 'drS' ||
        n === 'uL' ||
        n === 'uR' ||
        n === 'head'
      )
        fade.push(...out);
    }
    /* 関節をまたぐシリンダー: 筒は上側、棒は下側に付き、互いの方を向く */
    for (const q of pist) {
      const A = nodes[q.a],
        E = nodes[q.b],
        l = q.A.clone().applyMatrix4(rest[q.a]).distanceTo(q.E.clone().applyMatrix4(rest[q.b]));
      q.t = new T.Group();
      q.d = new T.Group();
      q.t.position.copy(q.A);
      q.d.position.copy(q.E);
      A.add(q.t);
      E.add(q.d);
      q.nA = A;
      q.nE = E;
      const I = new T.Matrix4(),
        b = (g, m, z) => [
          { geometry: g, material: m },
          I.clone()
            .makeRotationX(PI / 2)
            .setPosition(0, 0, z)
        ];
      bake(
        q.t,
        [
          b(cyl(q.r, q.r, l * 0.58), dk, l * 0.29),
          [{ geometry: cyl(q.r * 1.15, q.r * 1.15, q.r * 2.2, 'x'), material: st }, I.clone()]
        ],
        all
      );
      bake(
        q.d,
        [
          b(cyl(q.r * 0.55, q.r * 0.55, l * 0.72), ch, l * 0.36),
          [{ geometry: cyl(q.r * 1.15, q.r * 1.15, q.r * 2.2, 'x'), material: st }, I.clone()]
        ],
        all
      );
    }
    /* 足の裏の噴射口。地面に触れている面の真ん中に埋める */
    if (!D.quad)
      for (const q of [leg.L, leg.R]) {
        const c = V(),
          b = new T.Box3(),
          lo = new T.Box3(),
          P = [];
        for (const o of q.ft.children) {
          if (!o.isMesh || !o.geometry.attributes.position) continue;
          o.updateMatrix();
          const a = o.geometry.attributes.position;
          for (let i = 0; i < a.count; i++) P.push(c.fromBufferAttribute(a, i).applyMatrix4(o.matrix).clone());
        }
        if (!P.length) continue;
        b.setFromPoints(P);
        lo.setFromPoints(P.filter(v => v.y < b.min.y + 0.3));
        const w = lo.getSize(V()),
          m = lo.getCenter(V()),
          r = clamp(Math.min(w.x, w.z) * 0.33, 0.13, 0.62),
          y = b.min.y,
          at = (yy, g, mt) => [{ geometry: g, material: mt }, new T.Matrix4().setPosition(m.x, yy, m.z)];
        bake(
          q.ft,
          [
            at(y + 0.12, cyl(r * 0.86, r, 0.3, 'y', 14), st),
            at(y + 0.1, cyl(r * 0.7, r * 0.78, 0.3, 'y', 14), rb),
            at(y + 0.04, cyl(r * 0.3, r * 0.3, 0.24, 'y', 10), dk)
          ],
          all
        );
        const f = new T.Group();
        f.position.set(m.x, y - 0.02, m.z);
        f.add(
          mesh(new T.ConeGeometry(r * 0.78, r * 6.4, 9, 1, true).rotateX(PI).translate(0, -r * 3.2, 0), FA, false),
          mesh(new T.ConeGeometry(r * 0.42, r * 4, 8).rotateX(PI).translate(0, -r * 2, 0), FB, false)
        );
        f.userData.r = r;
        f.userData.sole = 1;
        f.scale.setScalar(0.001);
        q.ft.add(f);
        flames.push(f);
      }
    const j = J.L;
    const quad = D.quad
      ? ['L', 'R', 'P', 'Q'].map((k, i) => {
          const j = J[k],
            l1 = plane(j.H, j.N),
            l2 = plane(j.N, j.A),
            t = [1, -1].map(q => Math.abs(bend(j.A.y - j.H.y, j.A.z - j.H.z, l1, l2, q)[0] - ang(j.H, j.N)));
          return {
            ...leg[k],
            z: j.A.z,
            y: j.A.y,
            hz: j.H.z,
            l1,
            l2,
            s: t[0] < t[1] ? 1 : -1,
            q: { y: j.A.y, z: j.A.z }
          };
        })
      : null;
    const hv = {};
    for (const k of ['L', 'R']) {
      const q = J[k];
      hv[k] = V(q.w.x - q.E.x, -plane(q.E, q.w) - ({ lady: 0.42, fast: 0.62 }[kind] || 0.8), 0);
    }
    return {
      hv,
      kind,
      quad,
      spin: 0,
      ik: true,
      hips,
      L: leg.L,
      Rr: leg.R,
      torso: nodes.torso,
      head: nodes.head,
      bk: nodes.back,
      drop: (nodes.drB || nodes.drS) && {
        B: nodes.drB,
        L: nodes.drL,
        R: nodes.drR,
        A: nodes.drA,
        S: nodes.drS,
        WL: nodes.drWL,
        WR: nodes.drWR
      },
      aL: arm.L,
      aR: arm.R,
      flames,
      piv,
      nzS,
      fing,
      hands,
      pist,
      eye,
      lens,
      all,
      fade,
      ax: 0.12,
      hand: [D.w[0] - D.E[0], -plane(j.E, j.w) - 0.25],
      hy: D.H[1],
      ay: D.A[1],
      hz: -D.H[2],
      fz: -D.A[2],
      l1: plane(j.H, j.N),
      l2: plane(j.N, j.C || j.A),
      l3: j.C ? plane(j.C, j.A) : 0,
      p1: ang(j.H, j.N),
      ph: 0,
      f: [
        { y: D.A[1], z: -D.A[2], p: 0 },
        { y: D.A[1], z: -D.A[2], p: 0 }
      ],
      h: D.H[1]
    };
  }
  const FA = addM('#ffab4a', 0.7),
    FB = addM('#fff', 0.9);
  /* 立ち姿: 前足、後ろ足、腰の落とし、脚の開き */
  const STAND = {
    std: [0.35, 0.45, -0.1, 0.13],
    heavy: [0.5, 0.7, 0.2, 0.07],
    fast: [0.9, 0.6, 0.3, 0.1],
    lady: [0.75, 0.85, 0.1, 0.07],
    drone: [0.1, 0.14, -0.2, 0.13],
    guard: [0.5, 0.6, 0.1, 0.14],
    ace: [0.4, 0.6, -0.05, 0.14],
    grunt: [0.35, 0.5, 0.1, 0.13],
    edge: [0.6, 0.7, 0, 0.12],
    patrol: [0.35, 0.45, 0, 0.13],
    chief: [0.4, 0.5, 0, 0.14],
    proto: [0.45, 0.6, 0, 0.13],
    diver: [0.2, 0.3, 0, 0.1],
    diverN: [0.7, 0.8, 0.2, 0.1],
    heavyN: [0.5, 0.7, 0.1, 0.12],
    chiefN: [0.75, 0.8, 0.25, 0.13],
    belle: [0.5, 0.6, 0.02, 0.05],
    raid: [0.75, 0.75, 0.25, 0.13],
    kishi: [0.55, 0.65, 0.05, 0.12],
    haya: [0.7, 0.75, 0.1, 0.1],
    tsubaki: [0.85, 0.95, 0.1, 0.06],
    todoro: [0.7, 0.8, 0.08, 0.08],
    yoru: [0.8, 0.9, 0.16, 0.08],
    shinkai: [0.7, 0.8, 0.4, 0.12],
    wari: [0.6, 0.7, 0.08, 0.1],
    wariL: [0.6, 0.7, 0.08, 0.1],
    wariR: [0.6, 0.7, 0.08, 0.1],
    kou: [0.5, 0.6, 0, 0.14],
    kouJ: [0.5, 0.6, 0, 0.14],
    kouN: [0.6, 0.7, 0.05, 0.13],
    iwato: [0.3, 0.4, 0, 0.16],
    tomosi: [0.6, 0.7, 0.05, 0.1],
    kuwa: [0.35, 0.5, 0, 0.14],
    saihyo: [0.5, 0.7, 0, 0.12]
  };
  /* 腕の逆算: 手を置く場所と肘の向きから、上腕と前腕の角度を出す */
  const X1 = V(1, 0, 0),
    bm = (p, s) => {
      const y = p.clone().normalize(),
        x = s.clone().addScaledVector(y, -s.dot(y)).normalize();
      return new T.Matrix4().makeBasis(x, y, x.clone().cross(y));
    },
    qm = (p1, s1, p0, s0) => new T.Quaternion().setFromRotationMatrix(bm(p1, s1).multiply(bm(p0, s0).transpose()));
  function reach(a, h, t, pole) {
    const e = a.f.position,
      la = e.length(),
      lb = h.length(),
      D = t.clone().sub(a.u.position),
      d = clamp(D.length(), Math.abs(la - lb) + 0.05, la + lb - 0.03),
      n = D.normalize(),
      c = (la * la + d * d - lb * lb) / (2 * d),
      b = Math.sqrt(Math.max(0, la * la - c * c)),
      o = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(),
      E = n.clone().multiplyScalar(c).addScaledVector(o, b),
      F = n.clone().multiplyScalar(d).sub(E),
      N = E.clone().cross(F);
    if (N.lengthSq() < 1e-4) N.copy(X1);
    const qu = qm(E, N, e, X1),
      qf = qm(F, N, h, X1);
    return [qu, qu.clone().invert().multiply(qf)];
  }
  /* 銃の構え。g=銃の位置、r/l=右手と左手(銃から見て右・上・後ろ)、t=胴の開き */
  const HOLD = {
    pistol: { g: [0.1, 1.15, -4.0], r: [0, -1.15, 0.25], l: [-0.42, -1.35, 0.05], t: -0.12, b: 0 },
    futa: { g: [0.1, 1.15, -4.0], r: [0, -1.15, 0.25], l: [-0.42, -1.35, 0.05], t: -0.12, b: 0 },
    revolver: { g: [0.1, 1.15, -3.8], r: [0, -1.1, 0.6], l: [-0.42, -1.3, 0.4], t: -0.12, b: 0 },
    rifle: { g: [1.0, 0.5, -2.5], r: [0, -1.3, 0.85], l: [-0.1, -0.8, -1.95], t: -0.5, b: 4.2 },
    bounce: { g: [1.0, 0.4, -2.3], r: [0, -0.7, 0.7], l: [-0.1, -0.7, -2.0], t: -0.5, b: 3.1 },
    shotgun: { g: [1.0, 0.45, -2.4], r: [0, -0.75, 0.9], l: [-0.1, -0.8, -1.9], t: -0.5, b: 3.2 },
    sniper: { g: [1.0, 0.65, -3.4], r: [0, -0.85, 1.2], l: [-0.1, -0.85, -0.9], t: -0.5, b: 4.6 },
    bazooka: { g: [1.95, 1.75, -1.2], r: [-0.15, -1.45, -0.9], l: [-0.7, -1.2, -2.3], t: -0.35, b: 3.4 },
    charge: { g: [1.35, -0.9, -1.9], r: [0.2, -0.2, 1.0], l: [-1.0, -0.5, -1.5], t: -0.5, b: 3.6 },
    uzi: { g: [1.0, 0.75, -3.5], r: [0, -0.75, -0.1], l: null, t: 0, b: 0 }
  };
  for (const [k, b, l] of [
    ['mg', 4.1, [-0.1, -0.75, -3.0]],
    ['smg', 3.3, [-0.1, -0.8, -1.7]],
    ['burst', 3.6, [-0.1, -0.85, -2.4]],
    ['dmr', 4.3, [-0.1, -0.85, -3.2]],
    ['lmg', 4.2, [-0.1, -0.95, -3.2]],
    ['auto', 3.3, [-0.1, -0.95, -3.0]],
    ['beam', 4.2, [-0.1, -0.95, -2.6]],
    ['gat', 3.4, [-0.1, -1.0, -1.5]],
    ['coil', 4.0, [-0.1, -0.9, -2.7]],
    ['needle', 3.0, [-0.1, -0.9, -1.8]],
    ['arc', 3.4, [-0.1, -0.95, -2.2]],
    ['kugi', 3.0, [-0.1, -1.0, -1.7]],
    ['mori', 4.2, [-0.1, -0.95, -3.0]],
    ['yumi', 4.0, [-0.1, -0.9, -2.6]]
  ])
    HOLD[k] = { g: [1.0, 0.5, k === 'smg' ? -3.0 : -2.5], r: [0, -1.25, 0.9], l, t: -0.5, b };
  /* 休めの姿勢。d=銃口の向き、u=銃の上面の向き(体から見て右・上・後ろ)、one=右手だけで持つ */
  const REST = {
    /* 長い銃: 体の前で、銃口を斜め下へ。すぐ構えられる */
    port: { d: [-0.52, -0.46, -0.72], u: [-0.28, 0.88, -0.36] },
    /* 大きい銃: 腰だめで前へ */
    hip: { d: [-0.1, -0.13, -1], u: [0.05, 1, -0.13] },
    /* 片手の銃: 両手で前へ低く */
    low: { d: [-0.16, -0.52, -0.84], u: [0, 0.84, -0.52] },
    /* バズーカ: 肩にかつぐ */
    carry: { d: [0, 0.1, -1], u: [0, 1, 0.1] },
    side: { d: [0.06, -1, -0.14], u: [0, -0.14, -1], one: 1 },
    shoulder: { d: [0.16, 0.82, 0.56], u: [0, -0.54, 0.84], one: 1 }
  };
  const CF = { std: 2.5, fast: 4.4, lady: 1.15, drone: 2.7, guard: 3.3 },
    LONG = [
      'rifle',
      'bounce',
      'shotgun',
      'sniper',
      'charge',
      'mg',
      'burst',
      'dmr',
      'lmg',
      'auto',
      'beam',
      'gat',
      'coil',
      'arc',
      'mori',
      'yumi'
    ];
  const BIGG = ['gat', 'lmg', 'charge', 'arc'];
  const restOf = (k, w) =>
    w === 'uzi'
      ? 'side'
      : w === 'bazooka'
        ? 'carry'
        : k === 'fast'
          ? 'side'
          : BIGG.includes(w)
            ? 'hip'
            : k === 'guard'
              ? LONG.includes(w)
                ? 'port'
                : 'side'
              : !LONG.includes(w)
                ? 'low'
                : k === 'lady'
                  ? w === 'sniper'
                    ? 'shoulder'
                    : 'low'
                  : 'port';
  const look = (d, u) => {
    const z = V(...d)
        .normalize()
        .negate(),
      y = V(...u);
    y.addScaledVector(z, -y.dot(z)).normalize();
    return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z), y, z));
  };
  for (const k in REST) REST[k].q = look(REST[k].d, REST[k].u);
  const wc = V(),
    wd = V(),
    tz = V(),
    qA = new T.Quaternion(),
    qT = new T.Quaternion(),
    qY = new T.Quaternion(),
    qR = new T.Quaternion().setFromAxisAngle(X1, PI / 2),
    eA = new T.Euler();
  /* 武器を好きな位置と向きに置く。a=付いている腕、p=胴から見た位置、q=胴から見た向き */
  const put = (a, o, p, q, w) => {
    const M4 = new T.Matrix4()
        .compose(a.u.position, a.u.quaternion, V(1, 1, 1))
        .multiply(new T.Matrix4().compose(a.f.position, a.f.quaternion, V(1, 1, 1)))
        .invert(),
      z = p.clone().applyMatrix4(M4),
      h = new T.Quaternion().setFromRotationMatrix(M4).multiply(q).multiply(qR);
    o.position.copy(o.userData.p0).lerp(z, w);
    o.quaternion.identity().slerp(h, w);
  };
  /* 銃が体にめり込まないように: 体の表面を1度だけ測って(前面は奥行き、側面は幅)、銃が当たる分だけ外へずらす */
  const GC = 0.4,
    GN = 72,
    gi = v => clamp(Math.round(v / GC) + GN / 2, 0, GN - 1);
  function skinMap(g, org, qi) {
    const F = new Float32Array(GN * GN).fill(1e3),
      S = [new Float32Array(GN * GN).fill(-1e3), new Float32Array(GN * GN).fill(-1e3)],
      A = V(),
      B2 = V(),
      C = V(),
      m = new T.Matrix4(),
      M0 = new T.Matrix4()
        .makeRotationFromQuaternion(qi)
        .multiply(new T.Matrix4().makeTranslation(-org.x, -org.y, -org.z)),
      dot = (x, y, z) => {
        const f = gi(x) * GN + gi(y),
          q = gi(y) * GN + gi(z);
        if (z < F[f]) F[f] = z;
        if (x > S[1][q]) S[1][q] = x;
        if (-x > S[0][q]) S[0][q] = -x;
      };
    g.hips.updateWorldMatrix(true, true);
    const walk = o => {
      if (o === g.aL.u || o === g.aR.u || !o.visible) return;
      if (o.isMesh && !o.material.transparent) {
        const p = o.geometry.attributes.position,
          ix = o.geometry.index,
          n = ix ? ix.count : p.count;
        m.multiplyMatrices(M0, o.matrixWorld);
        for (let i = 0; i < n; i += 3) {
          A.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m);
          B2.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(m);
          C.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(m);
          const k = Math.min(20, Math.ceil(Math.max(A.distanceTo(B2), A.distanceTo(C), B2.distanceTo(C)) / 0.35));
          for (let a = 0; a <= k; a++)
            for (let b = 0; b <= k - a; b++) {
              const u = a / k,
                w = b / k,
                t = 1 - u - w;
              dot(A.x * t + B2.x * u + C.x * w, A.y * t + B2.y * u + C.y * w, A.z * t + B2.z * u + C.z * w);
            }
        }
      }
      for (const c of o.children) walk(c);
    };
    walk(g.hips);
    return { F, S };
  }
  /* p に置いた銃を、体に触れなくなるまで動かす量。ax='z'なら前へ、'x'なら外へ */
  function clear(g, o, p, q, s, ax, lim) {
    const Q = q.clone().multiply(qR),
      v = V(),
      sc = o.scale.x;
    let L = o.userData.gp;
    if (!L) {
      L = o.userData.gp = [];
      o.updateWorldMatrix(true, true);
      const inv = o.matrixWorld.clone().invert(),
        m = new T.Matrix4();
      o.traverse(c => {
        if (!c.isMesh || c.material.transparent) return;
        const a = c.geometry.attributes.position,
          st = Math.max(1, Math.floor(a.count / 160));
        m.multiplyMatrices(inv, c.matrixWorld);
        for (let i = 0; i < a.count; i += st) L.push(V().fromBufferAttribute(a, i).applyMatrix4(m));
      });
    }
    let d = 0;
    for (const w of L) {
      v.copy(w).multiplyScalar(sc).applyQuaternion(Q).add(p);
      if (ax === 'z') {
        const f = g.sk.F[gi(v.x) * GN + gi(v.y)];
        if (f < 900) d = Math.max(d, v.z - f + 0.22);
      } else {
        const f = g.sk.S[s > 0 ? 1 : 0][gi(v.y) * GN + gi(v.z)];
        if (f > -900 && v.x * s > -0.5) d = Math.max(d, f - v.x * s + 0.22);
      }
    }
    return Math.min(d, lim);
  }
  function hold(B, me, dt, on, busyL, mine) {
    const g = B.rig,
      k = g.kind,
      H = HOLD[me.wep],
      G = B.guns[me.wep],
      w = (g.ik = damp(g.ik || 0, on && H ? 1 : 0, on ? 13 : 16, dt));
    if (g.hw && (g.hw !== me.wep || w < 0.02))
      for (const o of B.guns[g.hw].o) {
        o.position.copy(o.userData.p0);
        o.quaternion.identity();
      }
    g.hw = H && w >= 0.02 ? me.wep : null;
    if (!g.hw) return;
    const sx = g.aR.u.position.x,
      cy = g.aR.u.position.y,
      len = g.aR.f.position.length() + g.hv.R.length(),
      lad = k === 'lady',
      big = lad ? 1 : len / 5.2,
      cf = g.cf || CF[k] || 2.5,
      sc = G.o[0].scale.x,
      two = H.l && !busyL,
      rn = me.side ? 'side' : restOf(k, me.wep),
      R = REST[rn];
    /* 撃っていない時は休める。撃つ・覗く時はすぐ構える */
    const act = me.recoil > 0.07 || me.ads > 0.1 || me.guard || (mine && btnL());
    g.rd = act ? 1.8 : Math.max(0, (g.rd || 0) - dt);
    g.lo = damp(g.lo === undefined ? 1 : g.lo, g.rd > 0 ? 0 : 1, act ? 32 : 5, dt);
    const lo = g.lo,
      rl = (g.rl = damp(g.rl || 0, me.rel > 0 ? 1 : 0, 10, dt)),
      sw = clamp((me.sw || 0) * 3, 0, 1),
      up = 1 - lo;
    /* 狙う位置。幅の広い機体は、長い銃を脇で抱える */
    const A = lad
      ? H.g
      : H.b
        ? [sx * 0.8, -1.4, -Math.max(2.5, H.b - 0.6) * Math.max(1, sc)]
        : H.l
          ? [k === 'guard' ? sx * 0.8 : sx * 0.28, 0.2, -3.9 * big]
          : [sx * 0.85, -0.2, -3.4 * big];
    const P0 = k === 'fast' ? [H.b ? A[0] : H.l ? sx * 0.5 : A[0], -2.5, A[2]] : A;
    if (rn === 'carry') P0.splice(0, 3, sx * 0.86, 2.0 * big, -1.3 * big);
    const P1 =
      rn === 'port'
        ? [sx * 0.42, -1.9 * big, -(cf + 1.2)]
        : rn === 'hip'
          ? [sx * 0.8, -2.9 * big, A[2] + 0.5 * big]
          : rn === 'carry'
            ? P0
            : rn === 'low'
              ? [0.35 * big, -1.7 * big, -(cf + 1.7)]
              : rn === 'side'
                ? [sx + 0.55, -len * 0.84, -0.55]
                : [sx * (lad ? 1.35 : 0.95), lad ? 0.35 : 0.2, -(cf - 0.2)];
    g.torso.rotation.y += (two ? (lad ? H.t : H.b ? -0.6 : -0.15) : H.b ? 0.12 : 0) * w * (R.one ? up : 1 - lo * 0.65);
    g.torso.updateWorldMatrix(true, false);
    g.torso.getWorldQuaternion(qT).invert();
    /* 休めの構えは、傾いた体に付いていく。狙う向き(qA)は照準のまま */
    B.root.getWorldQuaternion(qY);
    qA.setFromEuler(eA.set(clamp(me.pitch, -1.35, 1.35) - rl * 0.3 - sw * 0.5 + me.recoil * 0.05, me.face, 0, 'YXZ'));
    g.torso.localToWorld(wc.set(0, lad ? 2.75 : cy - 0.15, 0));
    if (!g.sk) {
      g.sk = skinMap(g, wc, qY.clone().invert());
      g.fx = {};
    }
    const fixOf = s => {
      const o = G.o[s < 0 ? 1 : 0] || G.o[0],
        key = me.wep + s + (two ? 2 : 1) + rn;
      if (g.fx[key]) return g.fx[key];
      const rq = s < 0 ? look([-R.d[0], R.d[1], R.d[2]], [-R.u[0], R.u[1], R.u[2]]) : R.q,
        I0 = new T.Quaternion(),
        a = V(P0[0] * s, P0[1], P0[2]),
        b = V(P1[0] * s, P1[1], P1[2]);
      if (rn !== 'carry') a.x += s * clear(g, o, a, I0, s, 'x', 2.8);
      if (R.one) {
        /* 体の横へ下ろす。手が届かない分は、少し持ち上げる */
        const l = len - 0.15;
        for (let i = 0; i < 3; i++) {
          b.x += s * clear(g, o, b, rq, s, 'x', 3.2);
          const h = V(H.r[0] * s, H.r[1], H.r[2])
              .multiplyScalar(sc)
              .applyQuaternion(rq)
              .add(b),
            dx = h.x - s * sx,
            y0 = 0.15 - Math.sqrt(Math.max(0.5, l * l - dx * dx - h.z * h.z));
          if (rn === 'side' && h.y < y0) b.y += y0 - h.y;
        }
      } else if (rn === 'carry') return (g.fx[key] = [a, a.clone()]);
      else if (rn === 'hip') b.x += s * clear(g, o, b, rq, s, 'x', 2.8);
      else b.z -= clear(g, o, b, rq, s, 'z', 2.4);
      return (g.fx[key] = [a, b]);
    };
    const qg = s =>
        qA
          .clone()
          .slerp(qY.clone().multiply(s < 0 ? look([-R.d[0], R.d[1], R.d[2]], [-R.u[0], R.u[1], R.u[2]]) : R.q), lo),
      pos = s =>
        fixOf(s)[0]
          .clone()
          .add(tz.set(0, 0, me.recoil * 0.3))
          .applyQuaternion(qA)
          .lerp(fixOf(s)[1].clone().applyQuaternion(qY), lo)
          .add(wc),
      loc = v => g.torso.worldToLocal(v),
      off = (x, y, z, q) => V(x * sc, y * sc, z * sc).applyQuaternion(q);
    const side = (a, h, s, u) => {
      const o = G.o[u] || G.o[0],
        q = qg(s),
        p = pos(s),
        t = loc(p.clone().add(off(H.r[0] * s, H.r[1], H.r[2], q))),
        [qu, qf] = reach(a, h, t, V(s * (two ? 0.55 : 0.35), -1, 0.25 + lo * 0.35));
      a.u.quaternion.slerp(qu, w);
      a.f.quaternion.slerp(qf, w);
      put(a, o, loc(p), qT.clone().multiply(q), w);
    };
    side(g.aR, g.hv.R, 1, 0);
    if (busyL) return;
    if (!H.l) {
      side(g.aL, g.hv.L, -1, 1);
      return;
    }
    const wl = w * (R.one ? clamp(up * 1.3, 0, 1) : 1);
    if (wl < 0.01) return;
    const q = qg(1),
      t = loc(pos(1).add(off(H.l[0], H.l[1], H.l[2], q)));
    if (rl > 0.01)
      t.lerp(
        loc(
          V(-0.6 * big, -2.2 * big, -(cf + 0.6))
            .applyQuaternion(qY)
            .add(wc)
        ),
        rl * (0.5 + 0.5 * Math.sin(clamp(me.rel * 2.2, 0, PI / 2)))
      );
    const [qu, qf] = reach(g.aL, g.hv.L, t, V(-0.6, -1, 0.15));
    g.aL.u.quaternion.slerp(qu, wl);
    g.aL.f.quaternion.slerp(qf, wl);
  }
  /* 忠誠のひざまずき: 左の前腕を左膝に横たえ、右こぶしを胸に当てる */
  function kneel(B, me, w) {
    const g = B.rig;
    g.hips.updateWorldMatrix(true, true);
    g.L.kn.getWorldPosition(wd);
    qY.setFromEuler(eA.set(0, me.face, 0));
    g.torso.getWorldQuaternion(qT).invert();
    const dir = (x, y, z) => V(x, y, z).applyQuaternion(qY),
      pl = (x, y, z) => dir(x, y, z).applyQuaternion(qT),
      set = (a, h, t, p) => {
        const [qu, qf] = reach(a, h, t, p);
        a.u.quaternion.slerp(qu, w);
        a.f.quaternion.slerp(qf, w);
      };
    set(g.aL, g.hv.L, g.torso.worldToLocal(wd.clone().add(dir(2.5, 1.75, -0.7))), pl(-1, 0.05, -0.35));
    set(g.aR, g.hv.R, V(-0.35, 3.1, -3.15), V(1, -0.75, -0.1));
  }
  /* 四脚の武器台座: 選んだ武器を全部載せておく。使っている物だけ少しせり上がって、狙う方へ上下する */
  function mount(B, me, L, dt) {
    const g = B.rig;
    g.torso.updateWorldMatrix(true, false);
    g.torso.getWorldQuaternion(qT).invert();
    const se = g.se || (g.se = {}),
      [far, near, mel] = L;
    const lay = (k, x, y, z, gap) => {
      const G = B.guns[k];
      if (!G) return;
      const on = me.wep === k,
        w = (se[k] = damp(se[k] || 0, on ? 1 : 0, 12, dt));
      qA.setFromEuler(eA.set((clamp(me.pitch, -1.3, 1.35) + (on ? me.recoil * 0.04 : 0)) * w, me.face, 0, 'YXZ'));
      const q = qT.clone().multiply(qA);
      G.o.forEach((o, i) => {
        o.visible = true;
        put(
          i ? g.aL : g.aR,
          o,
          V(x + (i ? gap : 0), y + w * 0.45, z).add(V(0, 0, on ? me.recoil * 0.35 : 0).applyQuaternion(q)),
          q,
          1
        );
      });
    };
    lay(far, 0, 6.6, -0.3, 0);
    lay(
      near,
      near === 'uzi' ? 2.3 : ['pistol', 'revolver', 'smg', 'shotgun'].includes(near) ? 2.95 : 3.1,
      5.9,
      -0.9,
      1.5
    );
    lay(mel, -3.05, 5.9, -0.6, 0);
    B.ball.visible = false;
  }
  /* 重装の隠し腕: 腹から生える細い2本 */
  function subs(team) {
    const [a, b] = PAL.heavy[team],
      W = M(a),
      K = M(b),
      Y = M('#e0a62e', 0, 0, false);
    EK = 0.3;
    const take = (r, n) => {
      r.updateMatrixWorld(true);
      const L = [];
      r.traverse(o => {
        if (o.isMesh) L.push([o, o.matrixWorld.clone()]);
      });
      bake(n, L, []);
    };
    return S2.map(s => {
      const u = new T.Group(),
        f = new T.Group(),
        p = new T.Group(),
        q = new T.Group();
      add(p, cyl(0.62, 0.62, 1.0, 'x', 14), st, [0, 0, 0]);
      add(p, cyl(0.28, 0.28, 1.15, 'x', 6), Y, [0, 0, 0]);
      add(p, blob(0.75, 2.6, 0.85), dk, [0, -1.3, 0]);
      add(p, blob(1.0, 1.6, 1.15, { b: 0.16 }), K, [0, -1.15, 0]);
      for (const z of S2) add(p, cyl(0.12, 0.12, 2.1), ch, [-s * 0.42, -1.4, z * 0.35]);
      add(q, cyl(0.5, 0.5, 0.95, 'x', 14), st, [0, 0, 0]);
      add(q, cyl(0.23, 0.23, 1.1, 'x', 6), Y, [0, 0, 0]);
      add(q, blob(0.75, 2.5, 0.8), dk, [0, -1.25, 0]);
      add(q, blob(1.15, 1.9, 1.25, { top: 0.85, b: 0.18 }), W, [0, -1.2, 0]);
      add(q, blob(0.2, 1.2, 0.8, { b: 0.05 }), K, [s * 0.6, -1.2, 0]);
      const g = new T.Group();
      q.add(g);
      g.rotation.y = PI;
      fist(g, -s, [0, -1.0, 0], [0, -2.5, 0], 0.82);
      take(p, u);
      take(q, f);
      f.position.set(0, -2.6, 0);
      u.add(f);
      return { u, f };
    });
  }
  /* 重装の4本腕: 右手はいつもミニガン、左手に遠・中距離の銃、隠し腕に近距離の銃とグレネード */
  function four(B, me, L, dt, ml, up, pt) {
    const g = B.rig,
      [far, near, mel] = L;
    if (B.fk !== far + near || (B.guns[near] && B.guns[near].o[0].parent === g.aL.f)) {
      B.fk = far + near;
      for (const q in B.guns) {
        if (q === 'mini' || q === 'swarm') continue;
        B.guns[q].o.forEach((o, i) => {
          if (q === near) {
            (q === 'uzi' && i ? B.sub[0] : B.sub[1]).f.add(o);
            o.position.set(0, -2.9, -0.35);
            o.scale.setScalar(['uzi', 'shotgun', 'pistol', 'revolver', 'smg'].includes(q) ? 0.92 : 0.74);
          } else {
            if (o.parent === B.sub[0].f || o.parent === B.sub[1].f) {
              (i && q !== 'uzi' ? g.aR : g.aL).f.add(o);
              o.scale.setScalar(1.22);
              o.position.set(-Math.abs(g.hand[0]), g.hand[1] - 0.35, 0);
            }
          }
          o.userData.p0 = o.position.clone();
        });
      }
    }
    const w = me.wep,
      left = w === mel && B.guns[mel] ? mel : far,
      vis = (k, v) => {
        if (B.guns[k]) for (const o of B.guns[k].o) o.visible = v;
      };
    vis('mini', true);
    vis(far, left === far);
    if (B.guns[mel]) vis(mel, left === mel);
    vis(near, true);
    const q1 = (g.q1 = damp(g.q1 || 0, w === 'mini' ? 1 : 0, 11, dt)),
      q2 = (g.q2 = damp(g.q2 || 0, w === left ? 1 : 0, 11, dt)),
      q3 = (g.q3 = damp(g.q3 || 0, w === near || w === 'nade' ? 1 : 0, 10, dt)),
      kk = me.recoil,
      rl = (g.rl = damp(g.rl || 0, me.rel > 0 ? 1 : 0, 10, dt)),
      aim = PI / 2 - up + pt * 0.35;
    if (!ml) {
      const a = g.aR,
        b = g.aL;
      a.u.rotation.x = lerp(0.1, up + pt * 0.35, q1);
      a.f.rotation.x = lerp(0.72, aim + (w === 'mini' ? kk * 0.12 : 0) - rl * 0.6, q1);
      a.u.rotation.z = 0.12;
      if (!(me.thr > 0)) {
        b.u.rotation.x = lerp(0.1, up + pt * 0.35, q2);
        b.f.rotation.x = lerp(left === 'sniper' ? 1.25 : 0.6, aim + (w === left ? kk * 0.3 : 0) - rl * 0.8, q2);
        b.u.rotation.z = -0.12;
        const hs = me.ham && me.ham.ph;
        if (w === 'pile' && me.charging) {
          b.u.rotation.x = -0.75;
          b.f.rotation.x = 2.1;
        } else if (w === 'hammer' && hs) {
          b.u.rotation.x = hs === 'spin' ? 2.7 : 1.3;
          b.f.rotation.x = hs === 'spin' ? 0.3 : 0.2;
        }
      }
    }
    B.sub.forEach((o, i) => {
      const s = i ? 1 : -1,
        n = q3 * (w === 'nade' && i ? 0 : 1);
      o.u.rotation.x = lerp(0.62, 1.02 + pt * 0.35, n);
      o.f.rotation.x = lerp(
        0.35,
        PI / 2 - 1.02 + pt * 0.6 + (w === near ? kk * 0.2 : 0) - (w === near ? rl * 0.7 : 0),
        n
      );
      o.u.rotation.z = s * lerp(0.42, 0.22, n);
      o.f.rotation.z = -s * lerp(0.5, 0.2, n);
    });
  }
  let btnL = () => false;
  /* 脚。足の置き場所を先に決めて、膝とかかとを逆算する */
  const bend = (ty, tz, a, b, s) => {
    const D = clamp(Math.hypot(ty, tz), Math.abs(a - b) + 0.02, a + b - 0.02),
      at = Math.atan2(-tz, -ty),
      q = Math.acos(clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1)),
      t = at + s * q,
      ky = -Math.cos(t) * a,
      kz = -Math.sin(t) * a,
      e = D / (Math.hypot(ty, tz) || 1);
    return [t, Math.atan2(-(tz * e - kz), -(ty * e - ky))];
  };
  const wa = V(),
    wb = V();
  const qF = new T.Quaternion(),
    qG = new T.Quaternion(),
    eF = new T.Euler();
  /* 四脚: 車輪で走る。速いほど脚を前後に開いて車体を沈める */
  /* 足元の坂: 前後左右の地面の高さから、傾き(sx,sz)と高さのずれ(sy)を出す */
  const gAt = (me, x, z, F) => {
    const c = Math.cos(F),
      s = Math.sin(F),
      p = me.pos;
    return clamp(floorAt(p.x + c * x + s * z, p.z - s * x + c * z, p.y + 1.5, 0) - p.y, -5.5, 5.5);
  };
  function tilt(g, me, r, k, dt) {
    let a = 0,
      b = 0,
      m = 0;
    if (me !== hm && me.ground) {
      const F = me.face,
        f = gAt(me, 0, -r, F),
        q = gAt(me, 0, r, F),
        w = gAt(me, r, 0, F),
        l = gAt(me, -r, 0, F);
      a = Math.atan2(f - q, 2 * r) * k;
      b = Math.atan2(w - l, 2 * r) * k;
      m = Math.max(0, (f + q + w + l) / 4);
    }
    g.sx = damp(g.sx || 0, clamp(a, -0.6, 0.6), 8, dt);
    g.sz = damp(g.sz || 0, clamp(b, -0.6, 0.6), 8, dt);
    g.sy = damp(g.sy || 0, m, 9, dt);
  }
  function wheels(B, me, dt, back, sp) {
    const g = B.rig,
      gr = me.ground,
      ds = gr && me.boost ? 1 : 0;
    g.run = false;
    g.d4 = damp(g.d4 || 0, ds, 5, dt);
    g.ja = gr ? 0 : (g.ja || 0) + dt;
    const e = g.d4 * (g.dk ?? 1),
      drop = 0.2 + e * 1.5 + Math.min(1.2, me.crouch) * 1.9,
      nz = gr ? Math.sin(time * 31) * 0.05 * clamp(sp / 60, 0, 1) : 0;
    const on = gr && me !== hm,
      G = [0, 0, 0, 0];
    if (on)
      g.quad.forEach((L, i) => {
        if (L.fx === undefined) {
          L.ft.updateWorldMatrix(true, false);
          L.fx = g.hips.worldToLocal(L.ft.getWorldPosition(new T.Vector3())).x;
        }
        const m = g.hips.matrix.elements,
          X = L.fx,
          Y = L.ly ?? -g.h,
          Z = L.q.z,
          x = m[0] * X + m[4] * Y + m[8] * Z,
          z = m[2] * X + m[6] * Y + m[10] * Z,
          F = me.face;
        /* 前のコマで足が実際にあった場所の地面。車輪の幅で一番高い所に乗る */ G[i] = Math.max(
          gAt(me, x, z, F),
          gAt(me, x, z - 1.3, F) - 0.5,
          gAt(me, x, z + 1.3, F) - 0.5
        );
      });
    {
      const F0 = me.legYaw || 0,
        a = Math.atan2((G[0] + G[1] - G[2] - G[3]) / 2, Math.abs(g.quad[0].z - g.quad[2].z)),
        b = Math.atan2((G[1] + G[3] - G[0] - G[2]) / 2, 12),
        c = Math.cos(F0),
        s = Math.sin(F0);
      g.sx = damp(g.sx || 0, clamp(a * c + b * s, -0.5, 0.5) * 0.8, 8, dt);
      g.sz = damp(g.sz || 0, clamp(b * c - a * s, -0.5, 0.5) * 0.8, 8, dt);
    }
    g.gm = damp(g.gm || 0, (G[0] + G[1] + G[2] + G[3]) / 4, 12, dt);
    g.h = damp(g.h, g.hy - drop + nz + g.gm, gr ? 16 : 9, dt);
    g.hips.position.y = g.h;
    if (gr) g.spin -= (sp / 1.95) * dt * (back ? -1 : 1);
    g.hips.updateMatrix();
    const e2 = g.hips.matrix.elements;
    g.quad.forEach((L, i) => {
      const f = i < 2 ? -1 : 1,
        q = L.q,
        tz = L.z + f * (gr ? e * 1.5 : -1.3),
        ty = gr ? L.y + G[i] + (i % 2 ? 1 : -1) * nz : g.h - lerp(8.3, 6.5, clamp(g.ja * 2.4, 0, 1));
      q.z = damp(q.z, tz, 9, dt);
      q.y = damp(q.y, ty, gr ? 26 : 8, dt);
      /* 胴が傾いていても、車輪は狙った高さに置く */ L.ly =
        (q.y - g.h - e2[1] * (L.fx ?? (i % 2 ? 1 : -1) * 6) - e2[9] * q.z) / e2[5];
      const a = bend(L.ly, q.z - L.hz, L.l1, L.l2, L.s);
      L.th.rotation.x = a[0];
      L.kn.rotation.x = a[1] - a[0];
      L.ft.rotation.x = g.spin;
    });
  }
  function legs(B, me, dt, mv, back, sp, ml, onStep) {
    if (me.wr) sp = Math.min(sp, 62);
    if (B.rig.quad) return wheels(B, me, dt, back, sp);
    const g = B.rig,
      k = g.kind,
      R1 = g.l1 + g.l2 + g.l3,
      big = g.hy / 9;
    let drop = 0.25,
      T0 = [],
      fast = 30,
      ab = 0;
    /* 体を倒して飛んでいる間は、脚を後ろへ流す */
    const ground = me.ground && !(me.la > 0.3 && !ml),
      dash = ground && (me.boost || me.skid || (ml && sp > 40)) && sp > 16,
      run = dash && (k === 'fast' || k === 'lady');
    g.run = run;
    g.wk = 0;
    if (run) {
      /* 大跳躍の走り: 高速機は1秒に1歩。宙ではゆっくり脚を運び、着く直前に振り下ろして、一瞬で強く蹴り抜く */
      const F = k === 'fast',
        cy = F ? 0.5 : 0.62,
        o = g.ph,
        be = F ? 0.055 : 0.075,
        HP = (F ? 3.8 : 2.4) * big,
        TL = F ? 2.9 : 2.2;
      g.ph = (g.ph + dt * cy * (back ? -1 : 1) + 10) % 1;
      const fs = (g.ph * 2) % 1,
        fl = clamp((fs - be * 2) / (1 - be * 2), 0, 1),
        hop = Math.pow(Math.sin(Math.PI * fl), 0.8) * HP,
        fr = F ? 1 : 0.72,
        KF = [
          [0, 8, 0, -1.2],
          [0.05, 12, 2.4, -1.6],
          [0.27, 11.4, 3.4, -1.6],
          [0.52, 3.4, 5.0, -1.3],
          [0.76, -6.2, 5.4, -0.7],
          [0.93, -9.6, 4.0, -0.2],
          [1, -6.4, 0, -0.5]
        ],
        toe = (z, y, q) => T0.push({ z: z + TL * (Math.cos(q) - 1), y: y + TL * Math.sin(-q), p: q });
      let snap = 0;
      for (let i = 0; i < 2; i++) {
        const u = (g.ph + i * 0.5) % 1,
          u0 = (o + i * 0.5) % 1;
        if (u < be) {
          const e = u / be;
          snap = 1;
          toe(lerp(-6.4, 8, e) * fr * big, 0, lerp(-0.5, -1.2, e * e));
        } else {
          const s = (u - be) / (1 - be);
          if (s < 0.09 || s > 0.9) snap = 1;
          let n = 1;
          while (n < 6 && s > KF[n][0]) n++;
          const a = KF[n - 1],
            b = KF[n],
            e = clamp((s - a[0]) / (b[0] - a[0]), 0, 1),
            q = n === 6 ? e * e : e * e * (3 - 2 * e);
          toe(lerp(a[1], b[1], lerp(e, q, 0.5)) * fr * big, lerp(a[2], b[2], q) * fr * big + hop, lerp(a[3], b[3], q));
        }
        if (Math.abs(u - u0) > 0.5) {
          g.kk = 1;
          onStep();
        }
      }
      fast = snap ? 80 : 20;
      g.kk = Math.max(0, (g.kk || 0) - dt * 2.2);
      const dip = fs < be * 2 ? Math.sin(Math.PI * Math.min(1, (fs / (be * 2)) * 0.9 + 0.1)) : 0;
      drop = (F ? 1.2 : 1.1) * big + dip * 0.9 * big - hop;
    } else if (ground && !ml && !me.boost && sp > 4) {
      /* 歩き: 接地中の足は、機体が進む速さとぴったり同じ速さで後ろへ動く(滑らない) */
      const A = clamp(sp * 0.17, 1.7, k === 'fast' ? 7 : 6.2) * big,
        be = 0.47,
        TL = k === 'heavy' ? 2.6 : k === 'fast' ? 2.8 : 2.3,
        fr = (sp * be) / (2 * A),
        o = g.ph,
        Z = 0.6 * big,
        toe = (z, y, q) => {
          z += Z;
          q < 0
            ? T0.push({ z: z + TL * (Math.cos(q) - 1), y: y + TL * Math.sin(-q), p: q })
            : T0.push({ z, y: y + 1.1 * Math.sin(q), p: q });
        };
      g.ph = (g.ph + dt * fr * (back ? -1 : 1) + 10) % 1;
      fast = 70;
      me.walk = (g.ph - 0.25) * Math.PI * 2;
      for (let i = 0; i < 2; i++) {
        const u = (g.ph + i * 0.5) % 1,
          u0 = (o + i * 0.5) % 1;
        if (u < be) {
          const e = u / be;
          toe(lerp(-A, A, e), 0, e < 0.18 ? lerp(0.24, 0, e / 0.18) : e > 0.68 ? lerp(0, -0.62, (e - 0.68) / 0.32) : 0);
        } else {
          const s = (u - be) / (1 - be),
            e = (1 - Math.cos(Math.PI * s)) / 2;
          toe(
            lerp(A, -A, lerp(s, e, 0.8)),
            Math.sin(Math.PI * Math.pow(s, 0.85)) * 2.3 * big,
            lerp(-0.62, 0.24, Math.min(1, e * 1.3))
          );
        }
        if (Math.abs(u - u0) > 0.5) onStep();
      }
      drop = (k === 'fast' ? 0.7 : 0.72) * big + 0.5 * big * Math.abs(Math.cos(g.ph * Math.PI * 2));
    } else if (dash) {
      T0 = [
        { z: -2.5 * big, y: 0, p: 0 },
        { z: 1.9 * big, y: 0, p: 0 }
      ];
      drop = 2.0 * big;
    } else if (ground) {
      const st = STAND[k] || [0.6, 0.7, 0.15, 0.1];
      T0 = ml
        ? [
            { z: -2.6 * big, y: 0, p: 0 },
            { z: 2.2 * big, y: 0, p: -0.1 }
          ]
        : [
            { z: -st[0] * big, y: 0, p: 0 },
            { z: st[1] * big, y: 0, p: 0 }
          ];
      drop = ml ? 1.5 * big : st[2] * big;
      if (!ml && sp <= 4) ab = st[3];
      fast = 16;
      if (me.drn && k === 'drone') {
        /* 操縦中: 片膝をつく */ T0 = [
          { z: -4.3, y: 0, p: 0 },
          { z: 4.5, y: 0.6, p: -1.15 }
        ];
        drop = 5.2;
        ab = 0.07;
        fast = 9;
      }
    } else {
      fast = 10;
    }
    drop += Math.min(1.2, me.crouch) * 2.9 * big;
    drop += (g.ab || 0) ** 2 * 0.5 * R1;
    const hh = Math.max(g.hy - drop, R1 * 0.45);
    g.h = damp(g.h, hh + Math.sin(time * 2) * 0.05, ground ? (run ? 45 : 24) : 12, dt);
    g.hips.position.y = g.h;
    if (!ground) {
      const w = Math.sin(time * 2.2) * 0.25,
        up = me.jet || me.boost;
      T0 = [
        { z: -1.7 * big + w, y: g.h - g.ay - R1 * 0.7, p: -0.35 },
        { z: (up ? 3.2 : 2.2) * big - w, y: g.h - g.ay - R1 * (up ? 0.8 : 0.88), p: -0.75 }
      ];
    }
    const th = g.hips.rotation.x,
      c = Math.cos(th),
      s = Math.sin(th);
    g.ab = damp(g.ab || 0, ab, 9, dt);
    for (let i = 0; i < 2; i++) {
      const q = g.f[i],
        t = T0[i],
        L = i ? g.Rr : g.L,
        n = k === 'fast';
      q.z = damp(q.z, t.z + (ground && !run ? g.fz : 0), fast, dt);
      q.y = damp(q.y, t.y + g.ay, fast, dt);
      q.p = damp(q.p, t.p, fast * 0.7, dt);
      /* 腰の傾きを戻した座標で、股関節から足首まで */
      const y0 = q.y - g.h,
        z0 = q.z,
        ty = y0 * c + z0 * s,
        tz = -y0 * s + z0 * c - g.hz;
      let a, b, d;
      if (n) {
        const at = Math.atan2(-tz, -ty);
        a = g.p1 + (run ? clamp(at * (at < 0 ? 1.1 : 0.6), -1.35, 0.6) : clamp(at * (at < 0 ? 0.9 : 0.6), -0.9, 0.55));
        const ky = ty + Math.cos(a) * g.l1,
          kz = tz + Math.sin(a) * g.l1;
        [b, d] = bend(ky, kz, g.l2, g.l3, -1);
      } else [a, b] = bend(ty, tz, g.l1, g.l2, 1);
      L.th.rotation.x = a;
      L.kn.rotation.x = b - a;
      if (n) {
        L.mt.rotation.x = d - b;
        b = d;
      }
      L.ft.rotation.x = -b - th + q.p;
      const e = (i ? 1 : -1) * g.ab;
      L.th.rotation.z = e;
      if (g.ab > 0.01) {
        /* 開いた脚でも足裏は地面と平行に */ const h = g.hips.quaternion;
        qF.copy(h).multiply(L.th.quaternion).multiply(L.kn.quaternion);
        if (n) qF.multiply(L.mt.quaternion);
        qF.invert();
        qG.setFromEuler(eF.set(q.p, g.hips.rotation.y - e * 1.3, 0, 'YXZ'));
        L.ft.quaternion.copy(qF.multiply(qG));
      } else {
        L.ft.rotation.y = L.ft.rotation.z = 0;
      }
    }
  }
  function pist(g) {
    g.hips.updateWorldMatrix(true, true);
    for (const p of g.pist) {
      p.nE.localToWorld(wa.copy(p.E));
      p.nA.localToWorld(wb.copy(p.A));
      p.t.lookAt(wa);
      p.d.lookAt(wb);
    }
  }
  /* 重装のミニガン。砲身は -y 向き */
  function mini() {
    const a = new T.Group(),
      b = new T.Group(),
      L = [],
      Q = [],
      I = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z),
      p = (l, g, m, x, y, z) => l.push([{ geometry: g, material: m }, I(x, y, z)]);
    EK = 0.35;
    p(L, blob(2.3, 3.1, 2.4), dk, 0, 0.5, 0);
    p(L, blob(1.5, 1.6, 0.7), M('#5b4f33'), 0, 0.6, 1.35);
    p(L, blob(2.6, 0.5, 2.7), st, 0, -0.8, 0);
    p(L, cyl(0.16, 0.16, 2.2, 'y', 8), st, 0, 0.6, -1.75);
    p(L, cyl(0.16, 0.16, 1, 'z', 8), st, 0, 1.6, -1.4);
    p(L, cyl(0.16, 0.16, 1, 'z', 8), st, 0, -0.4, -1.4);
    bake(a, L, []);
    p(Q, cyl(1.05, 1.15, 0.9), st, 0, 0, 0);
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * PI * 2;
      p(Q, cyl(0.23, 0.23, 5.4, 'y', 10), st, Math.cos(t) * 0.64, -2.9, Math.sin(t) * 0.64);
      p(Q, cyl(0.13, 0.13, 0.1, 'y', 8), rb, Math.cos(t) * 0.64, -5.64, Math.sin(t) * 0.64);
    }
    for (const y of [-1.4, -3.2, -5.0]) p(Q, cyl(0.98, 0.98, 0.26), dk, 0, y, 0);
    bake(b, Q, []);
    return { a, b };
  }

  /* ===== 武器。銃口は -y、上面は -z、弾倉は +z ===== */
  function arms(team) {
    const Kc = M(RIGX.gc ? RIGX.gc[1] : team ? '#a84a2a' : '#2f807a'),
      W = M(RIGX.gc ? RIGX.gc[0] : team ? '#c9bba8' : '#d2c8b4'),
      Y = M('#d9a02e', 0, 0, false),
      gm = M('#3b404a', 0, 0, false),
      bl = M('#24272e', 0, 0, false),
      ol = M('#5d6248'),
      rs = M('#7a4a35', 0, 0, false),
      br = M('#b98a3c', 0, 0, false),
      out = {};
    EK = 0.35;
    const mk = (k, f) => {
      const G = new T.Group(),
        L = [],
        C = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) =>
          L.push([
            { geometry: g, material: m },
            new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(1, 1, 1))
          ]),
        sub = ff => {
          const s = new T.Group(),
            l = [];
          ff((g, m, x, y, z, rx = 0, ry = 0, rz = 0) =>
            l.push([
              { geometry: g, material: m },
              new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(1, 1, 1))
            ])
          );
          bake(s, l, [], 2.2);
          G.add(s);
          return s;
        };
      G.userData.x = f(C, sub);
      bake(G, L, [], 2.2);
      out[k] = G;
    };
    const tx = (C, t, c, w, x, y, z) => {
        for (const s of S2)
          C(new T.PlaneGeometry(w, w * 0.375), { k: 'txt', t, c }, s * x, y, z, 0, (s * PI) / 2, (-PI / 2) * s);
      },
      vent = (C, x, y, z, n, st2 = 0.32, m = bl) => {
        for (let i = 0; i < n; i++) for (const s of S2) C(blob(0.08, 0.16, 0.8, { b: 0.02 }), m, s * x, y - i * st2, z);
      };
    mk('rifle', C => {
      C(blob(1.15, 4.2, 1.7), Kc, 0, -0.4, 0);
      C(blob(1.25, 1.5, 1.2), gm, 0, 1.1, 0.1);
      C(blob(0.8, 2.6, 1.3, { top: 0.8 }), W, 0, 2.9, 0.25);
      C(blob(0.95, 0.35, 1.6), bl, 0, 4.25, 0.35);
      C(blob(1.0, 3.6, 1.25), gm, 0, -4.1, -0.05);
      vent(C, 0.52, -3.0, -0.05, 8);
      C(cyl(0.2, 0.2, 3.4, 'y', 10), st, 0, -7.0, -0.15);
      C(cyl(0.36, 0.32, 1.1, 'y', 8), bl, 0, -8.7, -0.15);
      C(cyl(0.14, 0.14, 3.6, 'y', 8), st, 0, -4.4, 0.62);
      C(blob(0.7, 1.5, 2.4, { sh: 0.5 }), bl, 0, -0.9, 1.75, -0.18);
      C(blob(0.74, 0.3, 2.0), Y, 0, -0.55, 1.7, -0.18);
      C(blob(0.55, 0.9, 1.5), bl, 0, 0.9, 1.4, 0.3);
      C(blob(0.45, 4.4, 0.28), bl, 0, -1.4, -0.98);
      C(blob(0.75, 2.0, 0.8), gm, 0, -0.3, -1.5);
      C(cyl(0.34, 0.4, 0.4, 'y', 10), bl, 0, -1.45, -1.5);
      C(cyl(0.28, 0.28, 0.1, 'y', 10), { k: 'glass', c: '#2f6a72' }, 0, -1.68, -1.5);
      C(blob(0.5, 0.9, 0.5), bl, 0, -5.6, 0.8);
      tx(C, '35mm', '#e9e0c8', 1.5, 0.6, -0.2, -0.1);
    });
    mk('mg', C => {
      C(blob(1.25, 4.4, 1.7), Kc, 0, -0.5, 0);
      C(blob(1.0, 3.2, 0.5), gm, 0, -0.7, -1.0);
      C(blob(0.8, 2.5, 1.3, { top: 0.8 }), W, 0, 2.8, 0.25);
      C(blob(0.95, 0.35, 1.6), bl, 0, 4.15, 0.35);
      C(blob(1.75, 2.0, 1.9), ol, 0, -1.3, 1.85);
      C(blob(1.82, 0.3, 1.96), gm, 0, -0.7, 1.85);
      C(blob(0.55, 0.9, 1.5), bl, 0, 0.95, 1.4, 0.3);
      C(cyl(0.46, 0.46, 2.6, 'y', 14), gm, 0, -3.9, -0.1);
      vent(C, 0.4, -3.1, -0.1, 6);
      C(cyl(0.23, 0.23, 3.6, 'y', 10), st, 0, -6.2, -0.1);
      C(cyl(0.4, 0.34, 0.9, 'y', 8), bl, 0, -7.9, -0.1);
      C(blob(0.3, 0.5, 0.5), Y, 0, -5.2, -0.6);
      for (const s of S2) C(cyl(0.1, 0.1, 2.2, 'y', 6), st, s * 0.45, -4.4, 0.75, -0.1, 0, s * 0.1);
      tx(C, 'MG-60', '#e9e0c8', 1.7, 0.65, -0.3, -0.1);
    });
    mk('smg', C => {
      C(blob(1.05, 3.4, 1.5), W, 0, -0.8, 0);
      C(blob(1.1, 1.1, 1.56), Kc, 0, 0.4, 0);
      C(blob(0.55, 0.85, 2.7), bl, 0, -1.7, 1.7, 0.1);
      C(blob(0.6, 0.3, 0.9), Y, 0, -1.7, 2.5, 0.1);
      C(blob(0.5, 0.9, 1.5), bl, 0, 0.95, 1.3, 0.3);
      C(cyl(0.36, 0.36, 1.5, 'y', 12), gm, 0, -3.0, -0.05);
      C(cyl(0.18, 0.18, 1.2, 'y', 8), st, 0, -4.0, -0.05);
      for (const s of S2) C(cyl(0.1, 0.1, 2.4, 'y', 6), st, s * 0.4, 2.0, -0.2);
      C(blob(1.0, 0.3, 1.3), bl, 0, 3.2, 0.1);
      C(blob(0.35, 1.9, 0.3), bl, 0, -1.0, -0.88);
      C(blob(0.24, 0.3, 0.4), { k: 'lit', c: '#ff5a3a' }, 0, -2.0, -0.95);
      tx(C, 'SMG', '#3a3d44', 1.2, 0.55, -0.6, -0.1);
    });
    mk('burst', C => {
      C(blob(1.1, 5.4, 1.7), W, 0, 0.4, 0);
      C(blob(1.16, 1.6, 1.76), Kc, 0, 2.3, 0.02);
      C(blob(0.95, 0.35, 1.8), bl, 0, 3.4, 0.1);
      C(blob(0.6, 0.95, 1.9), bl, 0, 2.3, 1.6, -0.12);
      C(blob(0.55, 0.9, 1.4), bl, 0, 0.9, 1.4, 0.3);
      C(blob(0.9, 2.2, 1.2), gm, 0, -3.1, 0);
      vent(C, 0.46, -2.5, 0, 4);
      C(blob(0.34, 3.4, 0.3), gm, 0, -0.2, -1.45);
      for (const y of [1.3, -1.7]) C(blob(0.3, 0.35, 0.7), gm, 0, y, -1.1);
      for (let i = 0; i < 3; i++)
        C(cyl(0.17, 0.17, 2.6, 'y', 8), st, Math.sin(i * 2.094) * 0.24, -5.2, Math.cos(i * 2.094) * 0.24 - 0.05);
      C(cyl(0.5, 0.44, 0.7, 'y', 10), Y, 0, -6.5, -0.05);
      tx(C, 'III', '#3a3d44', 1.4, 0.57, 0.6, -0.1);
    });
    mk('dmr', C => {
      C(blob(1.0, 4.4, 1.5), ol, 0, -0.5, 0);
      C(blob(0.8, 2.8, 1.25, { top: 0.85 }), rs, 0, 3.0, 0.25);
      C(blob(0.95, 0.3, 1.55), bl, 0, 4.45, 0.35);
      C(blob(0.55, 0.9, 1.4), rs, 0, 0.95, 1.35, 0.3);
      C(blob(0.95, 3.0, 1.1), rs, 0, -4.0, 0.1);
      vent(C, 0.48, -3.2, 0, 5);
      C(cyl(0.2, 0.24, 4.6, 'y', 10), st, 0, -7.4, -0.1);
      C(cyl(0.34, 0.34, 1.3, 'y', 10), bl, 0, -10.1, -0.1);
      C(blob(0.5, 1.1, 1.5), bl, 0, -1.3, 1.4);
      C(cyl(0.34, 0.34, 2.2, 'y', 12), bl, 0, -0.8, -1.4);
      C(cyl(0.48, 0.4, 0.6, 'y', 12), bl, 0, -2.0, -1.4);
      C(cyl(0.38, 0.38, 0.1, 'y', 12), { k: 'glass', c: '#2f6a72' }, 0, -2.32, -1.4);
      for (const y of [-0.2, -1.4]) C(blob(0.4, 0.28, 0.7), st, 0, y, -1.0);
      tx(C, 'DM-10', '#e6dfc4', 1.6, 0.52, -0.3, 0);
    });
    mk('lmg', C => {
      C(blob(1.5, 5.0, 1.9), gm, 0, -0.6, 0);
      C(blob(1.56, 1.5, 1.96), Kc, 0, -2.0, 0);
      C(blob(0.9, 2.4, 1.4, { top: 0.85 }), bl, 0, 2.9, 0.25);
      C(blob(1.05, 0.35, 1.7), bl, 0, 4.2, 0.35);
      C(blob(2.3, 2.4, 2.2), ol, 0, -1.0, 2.15);
      C(blob(2.36, 0.3, 2.26), Y, 0, -0.2, 2.15);
      for (let i = 0; i < 5; i++)
        C(cyl(0.14, 0.14, 0.9, 'y', 6), br, 0.9 + Math.sin(i * 0.5) * 0.12, -1.1, 0.2 + i * 0.28, 0, 0, 0.5);
      C(blob(0.55, 0.9, 1.5), bl, 0, 1.0, 1.45, 0.3);
      C(cyl(0.58, 0.58, 3.6, 'y', 14), bl, 0, -4.9, -0.1);
      for (let i = 0; i < 6; i++) C(cyl(0.66, 0.66, 0.18, 'y', 14), gm, 0, -3.6 - i * 0.52, -0.1);
      C(cyl(0.28, 0.28, 2.4, 'y', 10), st, 0, -7.6, -0.1);
      C(cyl(0.5, 0.38, 1.0, 'y', 10), bl, 0, -9.0, -0.1);
      C(cyl(0.13, 0.13, 1.8, 'y', 8), st, 0, -2.4, -1.6);
      for (const y of [-1.6, -3.2]) C(blob(0.2, 0.2, 0.8), st, 0, y, -1.3);
      for (const s of S2) C(cyl(0.12, 0.12, 2.8, 'y', 6), st, s * 0.55, -6.6, 0.9, -0.25, 0, s * 0.16);
      tx(C, '100', '#e9e0c8', 1.5, 1.17, -1.0, 2.1);
    });
    mk('auto', C => {
      C(blob(1.4, 3.8, 1.9), Kc, 0, -0.4, 0);
      C(blob(0.95, 2.2, 1.4, { top: 0.85 }), bl, 0, 2.4, 0.25);
      C(cyl(1.35, 1.35, 1.5, 'x', 18), gm, 0, -1.5, 1.9);
      C(cyl(1.0, 1.0, 1.6, 'x', 18), W, 0, -1.5, 1.9);
      C(cyl(0.35, 0.35, 1.7, 'x', 6), Y, 0, -1.5, 1.9);
      C(blob(0.55, 0.9, 1.4), bl, 0, 0.95, 1.4, 0.3);
      C(cyl(0.62, 0.62, 3.4, 'y', 14), gm, 0, -4.0, -0.1);
      for (let i = 0; i < 4; i++) C(blob(1.35, 0.24, 1.35, { b: 0.05 }), bl, 0, -3.0 - i * 0.6, -0.1);
      C(cyl(0.72, 0.66, 0.7, 'y', 14), st, 0, -5.9, -0.1);
      C(cyl(0.48, 0.48, 0.08, 'y', 14), bl, 0, -6.27, -0.1);
      C(blob(0.35, 3.2, 0.3), bl, 0, -1.2, -1.05);
      tx(C, 'AUTO', '#e9e0c8', 1.6, 0.73, -0.2, -0.2);
    });
    mk('beam', C => {
      C(blob(1.25, 4.8, 1.6), W, 0, -0.4, 0);
      C(blob(1.32, 1.2, 1.7), Kc, 0, 1.2, 0);
      C(blob(0.9, 2.2, 1.2, { top: 0.7 }), W, 0, 3.1, 0.2);
      C(blob(0.55, 0.9, 1.4), bl, 0, 0.95, 1.4, 0.3);
      C(cyl(0.5, 0.5, 2.2, 'y', 14), { k: 'lit', c: '#ff9ad8' }, 0, -1.2, 1.15);
      for (let i = 0; i < 4; i++) C(cyl(0.62, 0.62, 0.16, 'y', 14), gm, 0, -0.35 - i * 0.58, 1.15);
      C(blob(0.9, 0.4, 1.4), gm, 0, -2.9, 0);
      for (const s of S2) {
        C(blob(0.36, 4.4, 1.2, { bot: 0.55 }), W, s * 0.5, -5.2, -0.05);
        C(blob(0.1, 3.6, 0.5, { bot: 0.6 }), { k: 'lit', c: '#ff9ad8' }, s * 0.29, -5.0, -0.05);
      }
      C(cyl(0.22, 0.22, 3.0, 'y', 10), bl, 0, -4.4, -0.05);
      C(blob(0.4, 2.0, 0.5), bl, 0, -0.6, -1.0);
      C(cyl(0.24, 0.24, 0.1, 'y', 10), { k: 'glass', c: '#7a2f6a' }, 0, -1.65, -1.05);
      for (let i = 0; i < 3; i++) C(blob(1.36, 0.12, 0.9, { b: 0.03 }), rb, 0, 0.2 - i * 0.3, -0.35);
      tx(C, '光', '#3a3d44', 1.4, 0.66, -1.4, -0.1);
    });
    mk('gat', (C, sub) => {
      C(blob(1.7, 3.4, 2.0), Kc, 0, 0.2, 0);
      C(blob(1.8, 0.8, 2.1), gm, 0, -1.3, 0);
      C(blob(1.0, 2.0, 1.3, { top: 0.85 }), bl, 0, 2.8, 0.25);
      /* 上の持ち手 */
      for (const y of [0.9, -0.9]) C(blob(0.3, 0.3, 0.9), gm, 0, y, -1.35);
      C(cyl(0.2, 0.2, 2.4, 'y', 8), bl, 0, 0, -1.75);
      /* 横の丸い弾倉 */
      C(cyl(1.35, 1.35, 1.3, 'x', 18), ol, 0, 0.2, 1.9);
      C(cyl(1.0, 1.0, 1.4, 'x', 18), gm, 0, 0.2, 1.9);
      C(cyl(0.3, 0.3, 1.5, 'x', 6), Y, 0, 0.2, 1.9);
      C(cyl(0.95, 0.95, 0.5, 'y', 16), st, 0, -1.9, 0);
      tx(C, 'GAT', '#e9e0c8', 1.6, 0.87, 0.3, -0.2);
      const b = sub(D => {
        for (let i = 0; i < 5; i++) {
          const t = (i / 5) * PI * 2;
          D(cyl(0.2, 0.2, 4.6, 'y', 10), st, Math.cos(t) * 0.52, -4.4, Math.sin(t) * 0.52);
          D(cyl(0.12, 0.12, 0.1, 'y', 8), rb, Math.cos(t) * 0.52, -6.74, Math.sin(t) * 0.52);
        }
        for (const y of [-2.9, -4.4, -6.2]) D(cyl(0.82, 0.82, 0.24, 'y', 14), bl, 0, y, 0);
      });
      b.userData.br2 = 1;
    });
    mk('coil', C => {
      C(blob(1.2, 4.2, 1.6), W, 0, 0.2, 0);
      C(blob(1.28, 1.2, 1.7), Kc, 0, 1.5, 0);
      C(blob(0.9, 2.0, 1.2, { top: 0.75 }), bl, 0, 3.2, 0.2);
      C(blob(0.55, 0.9, 1.4), bl, 0, 1.0, 1.4, 0.3);
      C(blob(0.8, 1.5, 1.6), gm, 0, -0.7, 1.4, -0.1);
      C(blob(0.36, 0.9, 1.2), { k: 'lit', c: '#5ac8ff' }, 0, -0.7, 1.62, -0.1);
      /* 2本のレールと、並んだコイル */
      for (const s of S2) C(blob(0.26, 6.2, 0.9, { bot: 0.7 }), gm, s * 0.42, -5.0, 0);
      for (let i = 0; i < 5; i++) {
        C(blob(1.25, 0.5, 1.35, { b: 0.1 }), i % 2 ? gm : Kc, 0, -2.4 - i * 1.05, 0);
        C(blob(1.32, 0.12, 0.7, { b: 0.03 }), { k: 'lit', c: '#5ac8ff' }, 0, -2.4 - i * 1.05, 0);
      }
      C(cyl(0.16, 0.16, 6.0, 'y', 8), bl, 0, -5.1, 0);
      C(blob(0.35, 2.2, 0.35), bl, 0, 0, -1.0);
      tx(C, 'EM-4', '#3a3d44', 1.5, 0.63, 0.2, -0.1);
    });
    /* 釘打ち機: 工具の形。上に釘の束、前に黄色い安全具 */
    mk('kugi', C => {
      C(blob(1.4, 3.0, 1.9), Y, 0, 0, 0);
      C(blob(1.48, 0.8, 2.0), bl, 0, -1.2, 0);
      C(blob(0.55, 1.0, 1.7), bl, 0, 0.9, 1.6, 0.25);
      C(cyl(0.85, 0.85, 1.5, 'x', 16), gm, 0, 1.2, -0.2);
      C(blob(0.7, 2.4, 0.9), gm, 0, -2.6, 0);
      C(cyl(0.3, 0.3, 1.8, 'y', 10), st, 0, -4.0, 0);
      C(blob(0.95, 0.5, 0.95), Y, 0, -4.7, 0);
      C(blob(0.5, 3.4, 1.3, { sh: 0.3 }), bl, 0, -1.6, 1.7, -0.25);
      for (let i = 0; i < 7; i++) C(cyl(0.07, 0.07, 1.5, 'x', 6), st, 0, -0.4 - i * 0.34, 2.15 - i * 0.03);
      tx(C, '釘', '#2a2d33', 1.4, 0.73, 0.1, -0.1);
    });
    /* 銛撃ち銃: 長い筒から、返しの付いた銛が突き出す。横に縄の巻き取り */
    mk('mori', C => {
      C(blob(1.1, 5.0, 1.5), Kc, 0, 0.2, 0);
      C(blob(0.9, 2.4, 1.3, { top: 0.8 }), rs, 0, 3.4, 0.25);
      C(blob(0.55, 0.9, 1.4), bl, 0, 1.0, 1.35, 0.3);
      C(cyl(0.5, 0.5, 4.2, 'y', 14), gm, 0, -3.6, -0.1);
      for (const y of [-2.0, -5.4]) C(cyl(0.62, 0.62, 0.4, 'y', 14), Y, 0, y, -0.1);
      C(cyl(0.95, 0.95, 0.5, 'x', 18), st, 0.85, -0.6, 0.3);
      C(cyl(0.7, 0.7, 0.7, 'x', 18), rs, 0.9, -0.6, 0.3);
      C(cyl(0.2, 0.2, 3.4, 'y', 8), st, 0, -7.0, -0.1);
      C(cyl(0.42, 0.02, 1.7, 'y', 6), st, 0, -9.0, -0.1);
      for (const s of S2) C(blob(0.16, 1.2, 0.3, { bot: 0.3 }), st, s * 0.42, -8.0, -0.1, 0, 0, s * 0.5);
    });
    /* 消音ピストル: 太い筒が主役 */
    mk('mute', C => {
      C(blob(0.85, 2.6, 1.25), W, 0, -0.6, -0.1);
      C(blob(0.9, 0.7, 1.3), Kc, 0, 0.5, -0.1);
      C(blob(0.6, 0.9, 2.2), bl, 0, -0.1, 1.2, 0.12);
      C(cyl(0.52, 0.52, 3.6, 'y', 18), bl, 0, -3.8, -0.2);
      for (let i = 0; i < 3; i++) C(cyl(0.56, 0.56, 0.12, 'y', 18), gm, 0, -2.6 - i * 1.0, -0.2);
      C(cyl(0.22, 0.22, 0.08, 'y', 12), rb, 0, -5.64, -0.2);
      C(blob(0.2, 0.3, 0.3), { k: 'lit', c: '#ff5a3a' }, 0, -1.6, -0.8);
    });
    /* 弩: 左右へ広がる弓と、太い矢 */
    mk('yumi', C => {
      C(blob(1.0, 5.6, 1.3), rs, 0, 0, 0.1);
      C(blob(0.9, 2.2, 1.4, { top: 0.8 }), Kc, 0, 3.4, 0.3);
      C(blob(0.55, 0.9, 1.4), bl, 0, 1.0, 1.35, 0.3);
      C(blob(1.3, 1.0, 1.5), Y, 0, -3.0, 0);
      for (const s of S2) {
        C(blob(2.6, 0.5, 0.6, { b: 0.12 }), st, s * 1.5, -3.2, -0.1, 0, 0, s * 0.22);
        C(blob(1.8, 0.36, 0.45, { b: 0.1 }), st, s * 3.3, -2.5, -0.1, 0, 0, s * 0.62);
        C(cyl(0.05, 0.05, 4.4, 'y', 6), Y, s * 2.0, -0.9, -0.5, 0, 0, s * 1.02);
      }
      C(cyl(0.16, 0.16, 6.4, 'y', 8), gm, 0, -3.4, -0.75);
      C(cyl(0.34, 0.02, 1.2, 'y', 6), st, 0, -7.0, -0.75);
      C(blob(0.4, 1.4, 0.5), bl, 0, 0.6, -0.9);
    });
    /* 誘導ライフル: 上下2段の銃身と、横に並んだ光る窓 */
    /* 片割れピストル: 縦に割れた、白と黒の角ばった小さな銃 */
    mk('futa', C => {
      C(blob(0.5, 3.8, 1.2), W, 0.27, -1.2, -0.3);
      C(blob(0.5, 3.4, 1.2), bl, -0.27, -1.0, -0.3);
      C(blob(0.12, 3.0, 0.3, { b: 0.03 }), { k: 'lit', c: '#cdea4a' }, 0, -1.1, -0.95);
      C(cyl(0.24, 0.24, 1.0, 'y', 10), st, 0, -3.4, -0.35);
      C(blob(0.8, 1.2, 2.2), bl, 0, 0.2, 1.1, 0.2);
      C(blob(0.4, 0.9, 0.5), gm, 0, -1.2, 0.7);
    });
    mk('needle', C => {
      C(blob(1.15, 3.6, 1.5), Kc, 0, -0.2, 0);
      C(blob(1.22, 0.8, 1.6), gm, 0, -1.7, 0);
      C(blob(0.55, 0.9, 1.4), bl, 0, 0.9, 1.3, 0.3);
      C(blob(0.8, 1.2, 1.1, { top: 0.8 }), bl, 0, 2.1, 0.15);
      /* 上に並んだ針 */
      C(blob(0.9, 3.0, 0.4), bl, 0, -0.2, -0.9);
      for (let i = 0; i < 5; i++)
        for (const s of S2)
          C(cyl(0.015, 0.1, 0.95, 'z', 6), { k: 'lit', c: '#9dffa0' }, s * 0.24, 0.9 - i * 0.55, -1.5);
      for (const s of S2) C(blob(0.3, 2.6, 0.9, { bot: 0.5 }), W, s * 0.42, -3.2, -0.05);
      C(cyl(0.2, 0.2, 2.6, 'y', 8), st, 0, -3.4, 0);
      for (let i = 0; i < 3; i++)
        C(
          cyl(0.12, 0.02, 1.7, 'y', 6),
          { k: 'lit', c: '#9dffa0' },
          Math.sin(i * 2.094) * 0.22,
          -5.1,
          Math.cos(i * 2.094) * 0.22
        );
      tx(C, '針', '#e9e0c8', 1.3, 0.6, -0.2, -0.1);
    });
    mk('arc', C => {
      C(blob(1.4, 3.6, 1.8), W, 0, 0, 0);
      C(blob(1.48, 1.0, 1.9), Kc, 0, -1.2, 0);
      C(blob(0.55, 0.9, 1.4), bl, 0, 1.0, 1.45, 0.3);
      C(blob(1.0, 1.6, 1.3, { top: 0.8 }), bl, 0, 2.4, 0.2);
      /* 蓄電器 */
      for (const s of S2) {
        C(cyl(0.48, 0.48, 2.2, 'y', 14), { k: 'lit', c: '#b48aff' }, s * 0.95, 0.1, 0.5);
        for (let i = 0; i < 3; i++) C(cyl(0.58, 0.58, 0.2, 'y', 14), gm, s * 0.95, 0.9 - i * 0.8, 0.5);
      }
      /* 音叉の形の電極 */
      C(blob(1.7, 0.7, 1.0), gm, 0, -2.4, 0);
      for (const s of S2) {
        C(blob(0.42, 4.2, 0.6, { bot: 0.6 }), st, s * 0.68, -4.7, 0, 0, 0, s * 0.03);
        for (let i = 0; i < 3; i++) C(blob(0.6, 0.18, 0.78, { b: 0.04 }), br, s * 0.7, -3.4 - i * 0.7, 0);
        C(new T.SphereGeometry(0.34, 12, 8), { k: 'lit', c: '#d9c2ff' }, s * 0.62, -6.8, 0);
      }
      tx(C, '放電', '#3a3d44', 1.5, 0.73, 0.6, -0.4);
    });
    /* 近接。握りが原点、刃は -y */
    mk('katana', C => {
      C(cyl(0.3, 0.32, 4.4, 'y', 10), rb, 0, 1.0, 0);
      for (let i = 0; i < 6; i++) C(blob(0.66, 0.16, 0.7, { b: 0.04 }), Kc, 0, 2.7 - i * 0.68, 0, 0.4);
      C(cyl(0.36, 0.36, 0.35, 'y', 10), Y, 0, 3.3, 0);
      C(blob(1.5, 0.26, 1.9, { b: 0.08 }), gm, 0, -1.35, 0);
      C(blob(0.5, 0.7, 0.9), Y, 0, -1.8, 0);
      C(
        hull('y', [
          [-2.0, 0, 0, 0.17, 0.66, 1.4],
          [-6.0, 0, 0.1, 0.16, 0.62, 1.35],
          [-10.0, 0, 0.5, 0.14, 0.56, 1.3],
          [-13.4, 0, 1.25, 0.11, 0.46, 1.3],
          [-15.4, 0, 1.95, 0.02, 0.06, 1.4]
        ]),
        { k: 'curvem', c: '#dfe5ea' },
        0,
        0,
        0
      );
      C(
        hull('y', [
          [-2.0, 0, 0.42, 0.2, 0.2, 2],
          [-6.0, 0, 0.5, 0.19, 0.18, 2],
          [-10.0, 0, 0.86, 0.17, 0.16, 2],
          [-13.2, 0, 1.52, 0.13, 0.12, 2]
        ]),
        bl,
        0,
        0,
        0
      );
    });
    /* 将の刀: 細身で、柄に組み紐、刃に焼けた色の筋 */
    mk('uchi', C => {
      C(cyl(0.26, 0.28, 3.8, 'y', 10), M('#7d1f24', 0, 0, false), 0, 0.8, 0);
      for (let i = 0; i < 6; i++) C(blob(0.6, 0.12, 0.62, { b: 0.03 }), bl, 0, 2.3 - i * 0.58, 0, i % 2 ? 0.55 : -0.55);
      C(cyl(0.33, 0.33, 0.3, 'y', 10), Y, 0, 2.8, 0);
      C(cyl(0.95, 0.95, 0.2, 'y', 18), bl, 0, -1.2, 0);
      C(cyl(0.72, 0.72, 0.26, 'y', 18), Y, 0, -1.2, 0);
      C(
        hull('y', [
          [-1.4, 0, 0, 0.13, 0.48, 1.4],
          [-5.6, 0, 0.12, 0.12, 0.45, 1.35],
          [-10.2, 0, 0.55, 0.1, 0.4, 1.3],
          [-13.6, 0, 1.2, 0.08, 0.32, 1.3],
          [-15.2, 0, 1.7, 0.02, 0.05, 1.4]
        ]),
        { k: 'curvem', c: '#eef2f5' },
        0,
        0,
        0
      );
      C(
        hull('y', [
          [-1.6, 0, -0.3, 0.15, 0.1, 2],
          [-5.6, 0, -0.18, 0.14, 0.09, 2],
          [-10.2, 0, 0.28, 0.12, 0.08, 2],
          [-13.6, 0, 0.98, 0.09, 0.06, 2]
        ]),
        { k: 'lit', c: '#ff6a3c' },
        0,
        0,
        0
      );
    });
    mk('spear', C => {
      C(cyl(0.26, 0.26, 15.5, 'y', 12), gm, 0, 0.2, 0);
      for (const y of [1.6, -1.4]) C(cyl(0.36, 0.36, 1.7, 'y', 12), rb, 0, y, 0);
      C(cyl(0.44, 0.2, 0.9, 'y', 10), Y, 0, 8.2, 0);
      C(cyl(0.5, 0.42, 0.9, 'y', 10), Kc, 0, -7.4, 0);
      for (const s of S2) C(blob(0.2, 1.6, 1.0, { bot: 0.5 }), Y, 0, -8.2, s * 0.62, s * -0.5);
      C(
        hull('y', [
          [-7.6, 0, 0, 0.2, 0.34, 1.4],
          [-8.8, 0, 0, 0.26, 0.86, 1.25],
          [-11.4, 0, 0, 0.17, 0.5, 1.25],
          [-13.8, 0, 0, 0.02, 0.05, 1.4]
        ]),
        { k: 'curvem', c: '#dfe5ea' },
        0,
        0,
        0
      );
      C(blob(0.56, 3.2, 0.16, { b: 0.04, bot: 0.4 }), { k: 'lit', c: '#8feaff' }, 0, -9.6, 0);
    });
    mk('saw', (C0, sub) => {
      /* こぶしが後ろの持ち手を握るので、本体はその先に置く */
      const C = (g, m, x, y, z, ...r) => C0(g, m, x, y - 2.7, z, ...r);
      C0(cyl(0.3, 0.3, 2.6, 'y', 10), rb, 0, 0, 0);
      C0(blob(0.7, 0.5, 2.2, { b: 0.1 }), gm, 0, 1.4, 0.7);
      C0(blob(0.6, 3.2, 0.5, { b: 0.1 }), gm, 0, -0.2, 1.7);
      C(blob(1.7, 3.0, 2.2), Kc, 0, -0.4, 0.2);
      C(blob(1.8, 0.6, 2.3), gm, 0, -1.7, 0.2);
      C(cyl(0.62, 0.62, 0.5, 'x', 14), Y, 1.0, -0.3, 0.3);
      for (let i = 0; i < 4; i++) C(blob(1.76, 0.14, 1.2, { b: 0.03 }), bl, 0, 0.7 - i * 0.34, 0.3);
      C(cyl(0.18, 0.18, 1.4, 'z', 8), st, -0.7, 0.4, 1.5);
      C(cyl(0.22, 0.22, 2.2, 'x', 8), bl, 0, -1.2, -1.5);
      for (const s of S2) C(blob(0.24, 0.4, 1.2), gm, s * 1.0, -1.2, -1.0);
      C(blob(0.34, 9.0, 1.5, { bot: 0.8 }), st, 0, -6.4, 0.1);
      C(blob(0.4, 6.6, 0.4), gm, 0, -5.6, 0.1);
      tx(C, '危険', '#e9e0c8', 1.6, 0.87, -0.3, 0.1);
      /* 回る刃。1つぶん(0.8)動かしては戻す */
      const o = sub(D => {
        for (let i = 0; i < 11; i++)
          for (const s of S2)
            D(blob(0.5, 0.42, 0.5, { b: 0.06, bot: 0.5 }), i % 2 ? st : bl, 0, -5.1 - i * 0.8, 0.1 + s * 0.9, s * 0.4);
        D(blob(0.42, 0.5, 1.9, { b: 0.08 }), bl, 0, -13.4, 0.1);
      });
      o.userData.saw = 1;
      return o;
    });
    /* 轟のベース。ネックを握り、角ばった胴で殴る */
    mk('bass', C => {
      const red = M('#1f63c8', 0, 0, false),
        dk = M('#23252c'),
        sh = new T.Shape(
          [
            [-0.7, -6.2],
            [-1.5, -5.6],
            [-2.3, -4.2],
            [-2.7, -5.6],
            [-1.9, -7.7],
            [-2.6, -10.2],
            [-1.2, -11.8],
            [1.6, -11.4],
            [2.5, -9.6],
            [1.7, -7.9],
            [2.2, -6.2],
            [1.3, -5.4],
            [0.7, -6.2]
          ].map(v => new T.Vector2(...v))
        ),
        ex = (o, d, b) =>
          new T.ExtrudeGeometry(o, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2 })
            .translate(0, 0, -d / 2)
            .rotateY(PI / 2);
      C(ex(sh, 0.6, 0.14), red, 0, 0, 0);
      const pg = new T.Shape(
        [
          [-1.3, -6.7],
          [1.0, -6.8],
          [1.1, -8.4],
          [0.2, -9.5],
          [-1.4, -8.8]
        ].map(v => new T.Vector2(...v))
      );
      C(ex(pg, 0.06, 0.03), dk, 0.46, 0, 0);
      C(blob(0.55, 12.4, 0.95, { b: 0.12 }), M('#d9b98a', 0, 0, false), 0.05, -0.6, 0);
      C(blob(0.16, 11.6, 0.86, { b: 0.05 }), dk, 0.4, -0.9, 0);
      for (let i = 0; i < 9; i++) C(blob(0.06, 0.06, 0.84, { b: 0.02 }), st, 0.5, 4.2 - i * 1.05, 0);
      /* 糸巻き側の頭 */
      C(
        ex(
          new T.Shape(
            [
              [-0.5, 5.4],
              [-0.9, 7.9],
              [0.5, 8.5],
              [0.95, 7.2],
              [0.5, 5.4]
            ].map(v => new T.Vector2(...v))
          ),
          0.35,
          0.06
        ),
        red,
        0.05,
        0,
        0
      );
      for (let i = 0; i < 4; i++) C(cyl(0.16, 0.16, 0.7, 'z', 10), st, 0.05, 6.1 + i * 0.55, i % 2 ? 1.05 : -1.0);
      for (const y of [-7.3, -8.9]) C(blob(0.22, 0.6, 1.5, { b: 0.08 }), bl, 0.62, y, 0);
      C(blob(0.3, 0.8, 1.5, { b: 0.08 }), st, 0.62, -10.4, 0);
      for (let i = 0; i < 4; i++) C(cyl(0.03, 0.03, 15.2, 'y', 5), st, 0.62, -2.9, -0.33 + i * 0.22);
      for (const [y, z] of [
        [-9.9, 1.6],
        [-10.7, 1.2]
      ])
        C(cyl(0.24, 0.24, 0.3, 'x', 14), st, 0.65, y, z);
    });
    mk('knuckle', C => {
      C(blob(2.5, 1.9, 2.3, { bot: 0.9 }), Kc, 0, -0.7, 0);
      C(blob(2.6, 0.5, 2.4), gm, 0, 0.3, 0);
      C(blob(2.2, 0.6, 2.0), bl, 0, -1.8, 0);
      for (const x of [-0.75, 0, 0.75]) C(cyl(0.34, 0.24, 1.1, 'y', 8), Y, x, -2.4, -0.1);
      for (const s of S2) {
        C(cyl(0.3, 0.3, 2.0, 'y', 10), st, s * 1.35, 0.4, 0.5);
        C(cyl(0.36, 0.36, 0.3, 'y', 10), { k: 'lit', c: '#ffb060' }, s * 1.35, 1.5, 0.5);
      }
    });
    mk('uzi', C => {
      C(blob(0.95, 3.0, 1.35), gm, 0, -0.9, 0);
      C(blob(1.02, 0.9, 1.42), Kc, 0, 0.1, 0);
      C(blob(0.7, 0.4, 1.0), bl, 0, 0.85, 0);
      C(cyl(0.22, 0.22, 1.2, 'y', 8), st, 0, -2.8, -0.1);
      C(cyl(0.34, 0.34, 0.7, 'y', 8), bl, 0, -3.4, -0.1);
      C(blob(0.55, 0.75, 2.7), bl, 0, -0.6, 1.6);
      C(blob(0.6, 0.8, 0.3), Y, 0, -0.6, 2.9);
      C(blob(0.3, 1.8, 0.2), bl, 0, -1.0, -0.78);
      C(blob(0.2, 0.3, 0.35), Y, 0, -2.1, -0.85);
      C(cyl(0.09, 0.09, 1.3, 'x', 6), st, 0, -1.5, -0.35);
      vent(C, 0.48, -1.6, 0.1, 3);
    });
    mk('shotgun', C => {
      C(blob(1.7, 3.4, 2.0), Kc, 0, -0.4, 0);
      C(blob(1.8, 1.0, 2.1), gm, 0, -2.3, 0);
      for (const s of S2) {
        C(cyl(0.44, 0.44, 4.0, 'y', 14), st, s * 0.5, -4.4, -0.3);
        C(cyl(0.5, 0.5, 0.4, 'y', 14), bl, s * 0.5, -6.2, -0.3);
        C(cyl(0.34, 0.34, 0.1, 'y', 12), bl, s * 0.5, -6.44, -0.3);
      }
      C(blob(1.7, 1.9, 1.1), W, 0, -4.0, 0.65);
      for (let i = 0; i < 4; i++) C(blob(1.8, 0.16, 1.0, { b: 0.04 }), bl, 0, -3.4 - i * 0.36, 0.72);
      C(cyl(0.3, 0.3, 3.2, 'y', 10), gm, 0, -4.4, 0.45);
      C(blob(1.1, 2.2, 1.5, { top: 0.85 }), bl, 0, 2.1, 0.3);
      for (let i = 0; i < 4; i++) C(cyl(0.2, 0.2, 0.8, 'z', 8), M('#a83a2c', 0, 0, false), 1.0, -1.3 + i * 0.55, 0);
      C(blob(0.3, 3.6, 0.25), bl, 0, -4.2, -0.85);
      tx(C, '12G', '#e9e0c8', 1.4, 0.88, -0.6, -0.35);
    });
    mk('sniper', C => {
      C(blob(1.05, 5.6, 1.6), ol, 0, -1.2, 0);
      C(blob(1.12, 1.4, 1.7), gm, 0, -3.4, 0);
      C(cyl(0.34, 0.42, 3.6, 'y', 12), gm, 0, -5.8, -0.15);
      C(cyl(0.24, 0.24, 6.4, 'y', 10), st, 0, -9.8, -0.15);
      C(blob(0.95, 1.4, 0.75), bl, 0, -13.1, -0.15);
      for (const y of [-12.8, -13.3]) C(blob(1.0, 0.18, 0.35, { b: 0.03 }), rb, 0, y, -0.15);
      C(cyl(0.42, 0.42, 3.0, 'y', 14), bl, 0, -1.6, -1.55);
      C(cyl(0.6, 0.5, 0.8, 'y', 14), bl, 0, -3.3, -1.55);
      C(cyl(0.5, 0.5, 0.1, 'y', 14), { k: 'glass', c: '#3a2c6a' }, 0, -3.72, -1.55);
      C(cyl(0.5, 0.45, 0.6, 'y', 14), bl, 0, 0.1, -1.55);
      for (const y of [-0.8, -2.4]) C(blob(0.5, 0.3, 0.8), st, 0, y, -1.1);
      C(blob(0.9, 3.0, 1.2, { top: 1.1 }), ol, 0, 3.0, 0.25);
      C(blob(0.8, 1.4, 0.5), gm, 0, 2.8, -0.6);
      C(blob(1.0, 0.35, 1.7), bl, 0, 4.6, 0.3);
      C(blob(0.6, 1.3, 1.4), bl, 0, -1.4, 1.4);
      for (const s of S2) {
        C(cyl(0.12, 0.12, 3.0, 'y', 8), st, s * 0.55, -5.2, 0.7, -0.15, 0, s * 0.12);
      }
      C(cyl(0.12, 0.12, 1.1, 'x', 8), st, 0.8, -0.2, -0.3);
      tx(C, '07-SR', '#e6dfc4', 1.7, 0.55, -0.8, 0);
    });
    mk('bazooka', C => {
      C(cyl(1.15, 1.15, 8.4, 'y', 18), ol, 0, -1.4, -0.6);
      C(cyl(1.5, 1.2, 1.3, 'y', 18), gm, 0, -6.2, -0.6);
      C(cyl(1.05, 1.05, 0.1, 'y', 18), rb, 0, -6.9, -0.6);
      C(cyl(1.2, 1.6, 1.5, 'y', 18), gm, 0, 3.3, -0.6);
      C(cyl(1.1, 1.1, 0.1, 'y', 18), rb, 0, 4.1, -0.6);
      for (const y of [-4.2, -1.2, 1.6]) C(cyl(1.26, 1.26, 0.3, 'y', 18), y === -1.2 ? Y : bl, 0, y, -0.6);
      C(blob(0.9, 1.4, 1.3), gm, 0, -1.0, 1.0);
      C(blob(0.5, 0.8, 1.3), bl, 0, 0.4, 1.3, 0.25);
      C(blob(0.9, 2.0, 1.0), gm, 1.3, -2.6, -1.2);
      C(cyl(0.32, 0.32, 0.1, 'y', 10), { k: 'glass', c: '#2f6a72' }, 1.3, -3.65, -1.2);
      C(cyl(0.7, 0.2, 1.3, 'y', 12), M('#a83a2c', 0, 0, false), 0, -7.2, -0.6);
      C(new T.PlaneGeometry(2.2, 0.2), { k: 'tiger' }, 0, -3.0, -1.76, 0, PI, 0);
      tx(C, '対艦', '#e6dfc4', 1.9, 1.17, 0.2, -0.6);
    });
    mk('charge', C => {
      C(blob(2.0, 5.2, 2.3), Kc, 0, -0.6, 0);
      C(blob(2.7, 1.8, 2.9), gm, 0, -3.2, 0);
      for (const s of S2) {
        C(blob(0.6, 4.8, 2.2, { bot: 0.6 }), W, s * 0.95, -6.6, 0);
        C(blob(0.2, 4.0, 1.2, { bot: 0.6 }), bl, s * 0.62, -6.5, 0);
        for (let i = 0; i < 5; i++) C(blob(0.75, 0.22, 1.7, { b: 0.04 }), br, s * 0.92, -4.9 - i * 0.75, -0.05);
        hoseG(
          C,
          [
            [s * 1.1, 1.4, 0.4],
            [s * 1.7, 0.2, 0.9],
            [s * 1.4, -1.8, 1.0],
            [s * 1.0, -3.0, 0.9]
          ],
          0.16,
          rb
        );
      }
      C(cyl(0.5, 0.5, 2.6, 'y', 12), { k: 'lit', c: '#57d6e6' }, 0, -1.2, -1.25);
      for (let i = 0; i < 4; i++) C(cyl(0.62, 0.62, 0.14, 'y', 12), bl, 0, -0.3 - i * 0.6, -1.25);
      C(blob(1.6, 2.2, 2.6), bl, 0, 2.6, 0.2);
      for (let i = 0; i < 4; i++) C(blob(1.7, 0.14, 0.2, { b: 0.03 }), st, 0, 1.9 + i * 0.42, -1.12);
      tx(C, '高圧', '#e9e0c8', 1.7, 1.03, -0.4, 0.3);
    });
    mk('pile', (C, sub) => {
      C(blob(2.7, 5.4, 3.0), Kc, 0, 1.0, 0.3);
      C(blob(2.9, 1.0, 3.2), gm, 0, -1.9, 0.3);
      C(cyl(0.95, 1.05, 1.8, 'y', 14), bl, 0, -3.0, 0.3);
      C(blob(2.8, 0.6, 3.1), Y, 0, 3.0, 0.3);
      C(cyl(0.75, 0.75, 3.0, 'y', 14), br, 0, 2.6, -1.5);
      for (let i = 0; i < 4; i++) C(cyl(0.8, 0.8, 0.16, 'y', 14), bl, 0, 1.5 + i * 0.7, -1.5);
      for (const s of S2) {
        C(cyl(0.3, 0.3, 3.6, 'y', 10), gm, s * 1.6, 0.2, 0.9);
        C(cyl(0.17, 0.17, 2.6, 'y', 8), ch, s * 1.6, -2.6, 0.9);
        hoseG(
          C,
          [
            [s * 0.7, 3.6, -1.2],
            [s * 1.7, 3.2, -0.6],
            [s * 1.7, 1.6, -0.4]
          ],
          0.18,
          rs
        );
        for (let i = 0; i < 3; i++)
          C(cyl(0.24, 0.2, 1.1, 'z', 8), i % 2 ? rs : bl, s * 0.95, 0.2 + i * 0.85, -1.55, -0.5);
      }
      tx(C, '杭', '#e9e0c8', 2.2, 1.38, 1.0, 0.4);
      /* 杭と、外したとき開く排気板 */ const sp = sub(D => {
          D(cyl(0.62, 0.62, 5.2, 'y', 12), ch, 0, -4.4, 0.3);
          D(cyl(0.7, 0.7, 0.4, 'y', 12), st, 0, -5.4, 0.3);
          D(cyl(0.72, 0.06, 2.0, 'y', 8), gm, 0, -7.9, 0.3);
          D(cyl(0.76, 0.76, 0.35, 'y', 12), Y, 0, -6.8, 0.3);
        }),
        fl = S2.map(s => {
          const f = sub(D => {
            D(blob(0.24, 3.2, 2.0), W, 0, 0, 0);
            for (let i = 0; i < 4; i++) D(blob(0.3, 0.16, 1.5, { b: 0.03 }), bl, s * 0.04, 0.9 - i * 0.6, 0);
          });
          f.position.set(s * 1.42, 1.0, 0.3);
          return f;
        });
      return { sp, fl };
    });
    mk('hammer', C => {
      C(blob(1.1, 3.2, 1.2), gm, 0, -0.6, 0);
      for (let i = 0; i < 5; i++) C(blob(1.2, 0.2, 1.3, { b: 0.05 }), bl, 0, 0.5 - i * 0.5, 0);
      C(cyl(0.9, 0.9, 0.9, 'y', 14), Kc, 0, -2.3, 0);
      C(cyl(0.55, 0.55, 1.0, 'x', 12), st, 0, -2.9, 0);
      C(blob(1.0, 0.7, 1.0), Y, 0, 1.3, 0);
    });
    mk('revolver', C => {
      C(blob(0.95, 3.0, 1.35), W, 0, -0.3, -0.1);
      C(cyl(0.95, 0.95, 1.9, 'y', 6), gm, 0, -1.7, 0.05);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2;
        C(cyl(0.22, 0.22, 1.96, 'y', 8), br, Math.sin(a) * 0.6, -1.7, 0.05 + Math.cos(a) * 0.6);
      }
      C(blob(0.8, 4.6, 1.1), gm, 0, -4.6, -0.35);
      C(cyl(0.28, 0.28, 4.7, 'y', 10), bl, 0, -4.65, -0.55);
      C(cyl(0.2, 0.2, 3.2, 'y', 8), st, 0, -4.0, 0.3);
      C(blob(0.25, 3.6, 0.3), bl, 0, -4.4, -1.05);
      for (let i = 0; i < 4; i++) C(blob(0.86, 0.3, 0.3, { b: 0.04 }), rb, 0, -3.4 - i * 0.75, -0.7);
      C(blob(0.75, 1.0, 2.4, { top: 0.9 }), rs, 0, 0.9, 1.25, 0.35);
      C(blob(0.4, 0.8, 0.7), bl, 0, 1.2, -0.7, -0.5);
      tx(C, '.90', '#3a3d44', 1.2, 0.5, -0.1, -0.15);
    });
    mk('pistol', C => {
      C(blob(0.95, 4.0, 1.15), W, 0, -1.3, -0.3);
      C(blob(1.0, 1.4, 0.8), gm, 0, -2.5, 0.35);
      C(cyl(0.26, 0.26, 0.8, 'y', 10), bl, 0, -3.6, -0.35);
      C(blob(0.8, 1.2, 2.2), bl, 0, 0.2, 1.1, 0.2);
      for (let i = 0; i < 5; i++) C(blob(1.0, 0.14, 0.8, { b: 0.03 }), bl, 0, 0.4 - i * 0.24, -0.45);
      C(blob(0.3, 0.35, 0.25), Y, 0, -3.0, -0.95);
      C(blob(0.5, 1.2, 0.6), gm, 0, -2.4, 0.95);
      C(cyl(0.2, 0.2, 0.1, 'y', 8), { k: 'lit', c: '#ff5a3a' }, 0, -3.05, 0.95);
      tx(C, '04', '#3a3d44', 1.1, 0.5, -1.2, -0.3);
    });
    mk('bounce', C => {
      C(blob(1.2, 4.0, 1.6), Kc, 0, -1.0, 0);
      C(blob(1.3, 1.0, 1.7), gm, 0, -2.9, 0);
      C(cyl(1.25, 1.25, 1.0, 'x', 16), gm, 0, -1.4, 1.55);
      C(cyl(0.9, 0.9, 1.1, 'x', 16), W, 0, -1.4, 1.55);
      C(cyl(0.4, 0.4, 1.24, 'x', 6), Y, 0, -1.4, 1.55);
      C(cyl(0.4, 0.4, 3.2, 'y', 12), st, 0, -4.7, -0.25);
      for (let i = 0; i < 5; i++) C(cyl(0.58, 0.58, 0.17, 'y', 12), bl, 0, -3.6 - i * 0.44, -0.25);
      C(cyl(0.56, 0.46, 0.9, 'y', 12), bl, 0, -6.4, -0.25);
      C(cyl(0.2, 0.2, 2.6, 'y', 8), ch, 0, -4.0, 0.5);
      C(blob(0.55, 1.4, 0.6), bl, 0, -0.8, -1.05);
      C(blob(0.85, 1.8, 1.2, { top: 0.85 }), W, 0, 1.6, 0.2);
      hoseG(
        C,
        [
          [0.55, 0.4, 0.9],
          [0.95, -0.6, 1.6],
          [0.6, -1.2, 2.0]
        ],
        0.11,
        rs
      );
      tx(C, '跳', '#e9e0c8', 1.4, 0.62, -0.6, -0.2);
    });
    mk('drone', C => {
      C(blob(1.7, 3.6, 0.95, { top: 0.8, b: 0.22 }), W, 0, 0, 0);
      C(blob(1.1, 1.8, 0.5), Kc, 0, 0.4, -0.6);
      C(cyl(0.62, 0.16, 1.7, 'y', 10), M('#a83a2c', 0, 0, false), 0, -2.5, 0.05);
      C(cyl(0.66, 0.66, 0.3, 'y', 10), Y, 0, -1.75, 0.05);
      C(cyl(0.34, 0.34, 0.3, 'y', 12), bl, 0, -1.6, -0.62);
      C(cyl(0.24, 0.24, 0.1, 'y', 12), { k: 'lit', c: '#ff4a2a' }, 0, -1.78, -0.62);
      C(blob(0.8, 1.2, 0.5), bl, 0, 0.6, 0.7);
      for (const s of S2)
        for (const q of S2) {
          C(blob(1.9, 0.26, 0.3, { b: 0.06 }), gm, s * 1.4, q * 0.95 + 0.1, -0.05, 0, 0, s * q * 0.35);
          C(cyl(0.95, 0.95, 0.16, 'z', 18), bl, s * 2.3, q * 1.35 + 0.1, -0.35);
          C(cyl(1.02, 1.02, 0.08, 'z', 18), Kc, s * 2.3, q * 1.35 + 0.1, -0.22);
          C(cyl(0.2, 0.2, 0.5, 'z', 8), st, s * 2.3, q * 1.35 + 0.1, -0.25);
        }
      for (const s of S2) C(cyl(0.09, 0.09, 1.6, 'y', 6), st, s * 0.6, 0.2, 1.1);
    });
    /* グレネード4種。上が +y */
    const lever = (C, y, c) => {
      C(cyl(0.34, 0.42, 0.5, 'y', 10), st, 0, y, 0);
      C(blob(0.42, 0.3, 0.5, { b: 0.06 }), gm, 0, y + 0.35, 0.05);
      C(blob(0.34, 1.5, 0.1, { b: 0.03 }), st, 0, y - 0.4, 0.78, -0.16);
      C(new T.TorusGeometry(0.3, 0.06, 6, 14), Y, 0.55, y + 0.3, 0, 0, PI / 2, 0);
      C(cyl(0.05, 0.05, 0.7, 'x', 6), Y, 0.2, y + 0.3, 0);
      if (c) C(cyl(0.36, 0.36, 0.12, 'y', 10), c, 0, y - 0.28, 0);
    };
    mk('n_shell', C => {
      C(cyl(0.78, 0.72, 2.9, 'y', 16), br, 0, 0, 0);
      C(cyl(0.95, 0.95, 0.22, 'y', 16), br, 0, 1.45, 0);
      C(cyl(0.62, 0.62, 0.1, 'y', 14), rb, 0, -1.47, 0);
      C(cyl(0.3, 0.3, 0.12, 'y', 10), st, 0, 1.55, 0);
      C(cyl(0.8, 0.8, 0.3, 'y', 16), M('#a5382a'), 0, 0.6, 0);
    });
    mk('n_frag', C => {
      const b = M('#56613a'),
        h = M('#434d2d');
      C(blob(1.55, 1.9, 1.55, { top: 0.72, bot: 0.7, belly: 0.12, b: 0.3 }), b, 0, 0, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2;
        for (let k = 0; k < 3; k++)
          C(
            blob(0.42, 0.42, 0.2, { b: 0.06 }),
            h,
            Math.sin(a) * (k === 1 ? 0.86 : 0.76),
            0.55 - k * 0.55,
            Math.cos(a) * (k === 1 ? 0.86 : 0.76),
            0,
            a,
            0
          );
      }
      C(cyl(0.62, 0.62, 0.16, 'y', 12), Y, 0, 0.92, 0);
      lever(C, 1.22);
    });
    mk('n_flash', C => {
      C(cyl(0.68, 0.68, 2.3, 'y', 14), M('#c9ced2'), 0, 0, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2;
        C(cyl(0.17, 0.17, 0.1, 'x', 8), rb, Math.sin(a) * 0.67, 0.35, Math.cos(a) * 0.67, 0, a + PI / 2, 0);
        C(
          cyl(0.17, 0.17, 0.1, 'x', 8),
          rb,
          Math.sin(a + 0.5) * 0.67,
          -0.4,
          Math.cos(a + 0.5) * 0.67,
          0,
          a + 0.5 + PI / 2,
          0
        );
      }
      for (const y of [1.15, -1.2]) C(cyl(0.8, 0.8, 0.3, 'y', 6), gm, 0, y, 0);
      C(cyl(0.72, 0.72, 0.2, 'y', 14), M('#4a7dc9'), 0, 0.86, 0);
      lever(C, 1.5);
    });
    mk('n_emp', C => {
      const y2 = M('#d8b62c');
      C(cyl(0.72, 0.72, 2.1, 'y', 16), gm, 0, 0, 0);
      for (let i = 0; i < 4; i++) C(new T.TorusGeometry(0.78, 0.12, 8, 20), br, 0, -0.6 + i * 0.4, 0, PI / 2, 0, 0);
      C(cyl(0.5, 0.5, 1.7, 'y', 12), { k: 'lit', c: '#fff08a' }, 0, 0, 0);
      for (const e of [-1.05, 1.0]) C(cyl(0.86, 0.86, 0.3, 'y', 16), y2, 0, e, 0);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + 0.4;
        C(blob(0.16, 1.9, 0.16, { b: 0.04 }), st, Math.sin(a) * 0.92, 0, Math.cos(a) * 0.92, 0, a, 0);
      }
      lever(C, 1.4);
    });
    mk('n_smoke', C => {
      const g1 = M('#c3c7c6');
      C(cyl(0.74, 0.74, 2.3, 'y', 18), g1, 0, -0.05, 0);
      C(cyl(0.76, 0.76, 0.34, 'y', 18), M('#6f7c86'), 0, 0.55, 0);
      C(cyl(0.8, 0.8, 0.16, 'y', 18), st, 0, 1.08, 0);
      C(cyl(0.8, 0.8, 0.16, 'y', 18), st, 0, -1.16, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2;
        C(cyl(0.12, 0.12, 0.1, 'y', 8), rb, Math.sin(a) * 0.5, 1.17, Math.cos(a) * 0.5);
      }
      for (const s of S2)
        C(
          new T.PlaneGeometry(1.5, 0.56),
          { k: 'txt', t: '発煙', c: '#2d3338' },
          0,
          -0.3,
          s * 0.77,
          0,
          s < 0 ? PI : 0,
          0
        );
      lever(C, 1.4);
    });
    mk('n_therm', C => {
      const rd = M('#a5382a');
      C(cyl(0.78, 0.78, 2.0, 'y', 8), rd, 0, 0, 0);
      C(cyl(0.82, 0.82, 0.24, 'y', 8), bl, 0, 0.75, 0);
      C(cyl(0.86, 0.7, 0.3, 'y', 8), gm, 0, -1.1, 0);
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * PI * 2;
        C(blob(0.14, 0.8, 0.12, { b: 0.03 }), rb, Math.sin(a) * 0.76, -0.45, Math.cos(a) * 0.76, 0, a, 0);
      }
      for (const s of S2)
        C(
          new T.PlaneGeometry(1.4, 0.52),
          { k: 'txt', t: '焼夷', c: '#f2e6cf' },
          0,
          0.3,
          s * 0.76,
          0,
          s < 0 ? PI : 0,
          0
        );
      C(cyl(0.5, 0.5, 0.1, 'y', 12), { k: 'lit', c: '#ff7a3a' }, 0, -1.27, 0);
      lever(C, 1.3, Y);
    });
    mk('hilt', C => {
      C(cyl(0.5, 0.5, 2.0, 'y', 10), bl, 0, 0.3, 0);
      for (let i = 0; i < 4; i++) C(cyl(0.58, 0.58, 0.16, 'y', 10), gm, 0, 0.9 - i * 0.4, 0);
      C(blob(2.2, 0.6, 1.2), Kc, 0, -0.9, 0);
      C(cyl(0.62, 0.8, 0.7, 'y', 10), st, 0, -1.3, 0);
      C(cyl(0.3, 0.3, 0.2, 'z', 8), { k: 'lit', c: '#ff9a5c' }, 0, -0.9, -0.65);
    });
    mk('iron', C => {
      C(skinG(new T.IcosahedronGeometry(3.1, 1)), gm, 0, 0, 0);
      C(cyl(3.2, 3.2, 0.7, 'y', 14), rs, 0, 0, 0);
      for (const [x, y, z] of [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
        [0.6, 0.6, 0.6],
        [-0.6, 0.6, 0.6],
        [0.6, -0.6, 0.6],
        [-0.6, -0.6, 0.6],
        [0.6, 0.6, -0.6],
        [-0.6, 0.6, -0.6],
        [0.6, -0.6, -0.6],
        [-0.6, -0.6, -0.6]
      ]) {
        const d = V(x, y, z).normalize(),
          q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d));
        C(cyl(0.12, 0.85, 2.2, 'y', 6), st, d.x * 3.7, d.y * 3.7, d.z * 3.7, q.x, q.y, q.z);
        C(cyl(1.0, 1.0, 0.4, 'y', 6), Y, d.x * 2.9, d.y * 2.9, d.z * 2.9, q.x, q.y, q.z);
      }
    });
    return out;
  }
  const hoseG = (C, pts, r, m) =>
    C(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => V(...q))), 16, r, 7), m, 0, 0, 0);

  return {
    tilt,
    gimbal,
    reach,
    HOLD,
    X: {
      fist,
      blob,
      cyl,
      wedge,
      M,
      bake,
      dk,
      st,
      ch,
      rb,
      mats,
      nozzle,
      add,
      lens,
      hand,
      hose,
      label,
      joint,
      I: (x, y, z) => new T.Matrix4().makeTranslation(x, y, z)
    },
    build,
    anchor,
    sword,
    show,
    legs,
    pist,
    mini,
    arms,
    hold,
    mount,
    kneel,
    subs,
    four,
    aim(f) {
      btnL = f;
    },
    kinds: Object.keys(B)
  };
})();
