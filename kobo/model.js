/* 機体工房で使う形の道具と、お手本の急襲型。ゲームの src/robots/rig.js から必要な所だけを写した物 */
const T = THREE,
  PI = Math.PI,
  R = Math.random,
  RIGX = {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const MODEL = (() => {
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
  const q = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => add(p, g, m, [x, y, z], [rx, ry, rz]),
    /* 低い段数の丸い塊。面が見えるくらいに角を残す */
    orb = (a, b, c, n = 14, k = 9) => skinG(new T.SphereGeometry(1, n, k).scale(a, b, c)),
    lite = c => M(c, 0, 0, false);
  /* 流線型の重い急襲機(見本)。曲面は hull で張る */
  /* S=[軸の位置, 横のずれ, もう一方のずれ, 横の半径, もう一方の半径, 角ばり(2=楕円)] を滑らかにつなぐ */
  /* 横の並びは角のある断面(CR=角の位置)。前後には滑らか、角には長い稜線が通る */
  const CR8 = [18, 62, 118, 162, 208, 250, 290, 332];
  function hull(ax, S, { a = 0, b = 1, grow = 0, m = 30, cr = CR8, bul = 0.45 } = {}) {
    const N = S.length - 1,
      at = t => {
        const f = clamp(t * N, 0, N - 1e-6),
          i = Math.floor(f),
          k = f - i,
          p = j => S[clamp(j, 0, N)];
        return S[0].map((_, c) => {
          const [A, B, C, D] = [p(i - 1)[c], p(i)[c], p(i + 1)[c], p(i + 2)[c]];
          return (
            0.5 * (2 * B + (C - A) * k + (2 * A - 5 * B + 4 * C - D) * k * k + (3 * B - A - 3 * C + D) * k * k * k)
          );
        });
      },
      P = [],
      I = [],
      d = 4,
      el = (g, q) => [
        Math.sign(Math.cos(g)) * Math.abs(Math.cos(g)) ** q,
        Math.sign(Math.sin(g)) * Math.abs(Math.sin(g)) ** q
      ];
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
      CC = (RIGX.raid && RIGX.raid.c) || [P[0], P[1], '#7f8a8c'],
      W = ((TG = []), cv(CC[0])),
      K = cv(CC[1]),
      Q = cv(CC[2]),
      D = cv('#2a2b30'),
      O = lite('#b9bec2'),
      LT = lit((RIGX.raid && RIGX.raid.c && RIGX.raid.c[3]) || '#ffb84a'),
      rd = RIGX.raid || {},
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
      q(r, blob(0.5, 0.7, 1.6, { b: 0.1 }), dk, s * 1.3, 14.6, -2.1);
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
  return {
    blob,
    nozzle,
    fist,
    skinG,
    raid: () => B.raid(['#8a4038', '#e2d6bb']).r,
    hull,
    raidE,
    raidC,
    raidK,
    raidS,
    raidF,
    panel,
    metal,
    cyl
  };
})();
