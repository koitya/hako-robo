/* ===== 団子: ダンゴムシ型の装甲機 =====
   9枚の殻板、腹の中心の軸から広がる6本脚、背中の2門の砲。丸まると球になる。
   骨組みは標準機の物を見えないまま借り(武器や照準の計算用)、見た目は全部ここで作って動かす。
   動きの状態は m.dg = { b:球か, o:開いた直後の弱点の残り秒, n:張り付いた壁の外向き, h:壁の上で頭が向く方 }。動かす側は game/roll.js */
const DANGO = (() => {
  const N = 9,
    R0 = 6.4,
    L = PI / N,
    UP = V(0, 1, 0),
    AX = V(1, 0, 0),
    FW = V(0, 0, -1),
    PAL = [
      { a: '#93492f', b: '#7c3b27', e: '#d8d2c4', d: '#2b2c31', m: '#565a62', g: '#ffb347', h: '#ff7a2c' },
      { a: '#5a4468', b: '#4a3756', e: '#cfc8d4', d: '#29272f', m: '#575562', g: '#ff6a5a', h: '#ff4a38' }
    ],
    sm = x => x * x * (3 - 2 * x);
  let MT = null;
  const mats = () =>
    MT ||
    (MT = ['paint', 'mech', 'lit'].reduce((o, k) => {
      o[k] = RIG.X.mats[k].clone();
      o[k].side = T.DoubleSide;
      return o;
    }, {}));
  /* 三角形の列を色ごとにためて、材質ごとに1つのメッシュへまとめる */
  class Pile {
    constructor() {
      this.q = { paint: [], mech: [], lit: [] };
    }
    tri(v, c, k = 'paint') {
      this.q[k].push([v, new T.Color(c)]);
      return this;
    }
    geo(g, c, k = 'paint', x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) {
      const n = g.index ? g.toNonIndexed() : g,
        m = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(...s));
      n.applyMatrix4(m);
      return this.tri([...n.attributes.position.array], c, k);
    }
    to(p) {
      const out = [];
      for (const k in this.q) {
        const P = [],
          C = [],
          U = [],
          run = [];
        for (const [v, c] of this.q[k]) {
          run.push([P.length / 3, v.length / 3, '#' + c.getHexString(), k]);
          for (let i = 0; i < v.length; i += 9) {
            const e = [v[i + 3] - v[i], v[i + 4] - v[i + 1], v[i + 5] - v[i + 2]],
              f = [v[i + 6] - v[i], v[i + 7] - v[i + 1], v[i + 8] - v[i + 2]],
              n = [
                Math.abs(e[1] * f[2] - e[2] * f[1]),
                Math.abs(e[2] * f[0] - e[0] * f[2]),
                Math.abs(e[0] * f[1] - e[1] * f[0])
              ];
            for (let j = 0; j < 3; j++) {
              const x = v[i + j * 3],
                y = v[i + j * 3 + 1],
                z = v[i + j * 3 + 2];
              P.push(x, y, z);
              C.push(c.r, c.g, c.b);
              if (n[1] > n[0] && n[1] > n[2]) U.push(x / 9, z / 9);
              else if (n[0] > n[2]) U.push(z / 9, y / 9);
              else U.push(x / 9, y / 9);
            }
          }
        }
        if (!P.length) continue;
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
        g.userData.run = run;
        g.computeVertexNormals();
        const o = mesh(g, mats()[k], k !== 'lit');
        p.add(o);
        out.push(o);
      }
      return out;
    }
  }
  const quad = (v, a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d),
    rad = x => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.25)), 1 / 2.25);
  /* 弧の板。a0..a1=左右の軸まわりの角度(0=真上、+=後ろ) */
  function lune(r0, r1, a0, a1, x0, x1, nx, na, st = 0) {
    const v = [],
      at = (r, u, w) => {
        const x = x0 + (x1 - x0) * u,
          a = a0 + (a1 - a0) * w,
          k = r * (1 + st * w),
          q = k * rad(x * 0.985);
        return [x * k, Math.cos(a) * q, Math.sin(a) * q];
      };
    for (let i = 0; i < nx; i++) {
      const u = i / nx,
        U = (i + 1) / nx;
      for (let j = 0; j < na; j++) {
        const w = j / na,
          W = (j + 1) / na;
        quad(v, at(r1, u, w), at(r1, u, W), at(r1, U, W), at(r1, U, w));
        quad(v, at(r0, u, w), at(r0, U, w), at(r0, U, W), at(r0, u, W));
      }
      for (const w of [0, 1]) quad(v, at(r0, u, w), at(r1, u, w), at(r1, U, w), at(r0, U, w));
    }
    for (let j = 0; j < na; j++)
      for (const u of [0, 1])
        quad(v, at(r0, u, j / na), at(r0, u, (j + 1) / na), at(r1, u, (j + 1) / na), at(r1, u, j / na));
    return v;
  }
  /* 断面を並べた筒。ax=並べる向き。S=[軸の位置, 横, もう一方, もう一方のずれ] */
  function tube(S, ax, n = 8, e = 0.6) {
    const row = S.map(([t, w, h, o = 0]) =>
        [...Array(n)].map((_, a) => {
          const A = ((a + 0.5) / n) * PI * 2,
            C = Math.cos(A),
            B = Math.sin(A),
            x = Math.sign(C) * Math.abs(C) ** e * w,
            y = o + Math.sign(B) * Math.abs(B) ** e * h;
          return ax === 'y' ? [x, t, y] : [x, y, t];
        })
      ),
      v = [];
    for (let a = 0; a < row.length - 1; a++)
      for (let b = 0; b < n; b++) quad(v, row[a][b], row[a + 1][b], row[a + 1][(b + 1) % n], row[a][(b + 1) % n]);
    for (const r of [row[0], row[row.length - 1]])
      for (let b = 1; b < n - 1; b++) v.push(...r[0], ...r[b], ...r[b + 1]);
    return v;
  }
  function make(team) {
    const C = PAL[team ? 1 : 0],
      root = new T.Group(),
      /* 球の時に転がす軸(中心の高さ R0) */
      body = new T.Group(),
      B = new T.Group(),
      cyl = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n),
      box = (x, y, z) => new T.BoxGeometry(x, y, z),
      segs = [];
    body.position.y = R0;
    B.position.y = -R0;
    body.add(B);
    root.add(body);
    for (let i = 0; i < N; i++) {
      const k = i - (N - 1) / 2,
        e = Math.abs(k) / 4,
        s = new T.Group(),
        sh = new T.Group(),
        c = i % 2 ? C.b : C.a,
        c2 = i % 2 ? C.a : C.b,
        p = new Pile();
      p.tri(lune(R0 * 0.84, R0 * 0.985, -L, L * 1.04, -0.985, 0.985, 20, 3, 0.028), c);
      p.tri(lune(R0 * 0.99, R0 * 1.018, L * 0.8, L * 1.05, -0.96, 0.96, 20, 1, 0.01), C.e);
      p.tri(lune(R0 * 0.97, R0 * 1.045, -L * 0.8, L * 0.72, -0.17, 0.17, 4, 2, 0.02), C.d, 'mech');
      for (const x of [-1, 1])
        p.tri(lune(R0 * 0.97, R0 * 1.03, -L * 0.55, L * 0.6, x * 0.52 - 0.13, x * 0.52 + 0.13, 4, 2, 0.02), c2);
      if (i > 1 && i < N - 2) p.geo(box(0.9, 0.12, 0.36), C.g, 'lit', 0, R0 * 1.05, 0.1);
      p.to(sh);
      s.add(sh);
      const o = { s, sh, k, e, sk: [], be: null, cap: null };
      /* 球の軸の留め具 */
      if (i === 4) {
        o.cap = new T.Group();
        const q = new Pile();
        for (const x of [-1, 1]) q.geo(cyl(1.0, 1.25, 0.5, 10), C.m, 'mech', x * R0 * 0.97, 0, 0, 0, 0, PI / 2);
        q.to(o.cap);
        sh.add(o.cap);
      }
      /* すその装甲。脚の付け根を隠し、丸まる時は内側へ引っ込む */
      for (const x of [-1, 1]) {
        const top = 3.5 - e,
          H = 2 - e * 1.35,
          v = [],
          ro = [
            [top, 1.02, 5.72],
            [top - 1.3, 1.16, 6.22],
            [0.5, 1.22, 6.5],
            [-H * 0.55, 1.2, 6.52],
            [-H, 0.86, 6.3]
          ],
          at = (a, f, d) => [x * (ro[a][2] - d + (f > 0 ? 0.16 : 0)), ro[a][0], ro[a][1] * f],
          g = new T.Group();
        for (let a = 0; a < 4; a++) {
          for (const d of [0, 0.45]) quad(v, at(a, -1, d), at(a + 1, -1, d), at(a + 1, 1, d), at(a, 1, d));
          for (const f of [-1, 1]) quad(v, at(a, f, 0), at(a + 1, f, 0), at(a + 1, f, 0.45), at(a, f, 0.45));
        }
        quad(v, at(4, -1, 0), at(4, 1, 0), at(4, 1, 0.45), at(4, -1, 0.45));
        new Pile()
          .tri(v, c)
          .geo(box(0.2, 0.26, 2.1), C.e, 'paint', x * 6.6, -H * 0.55, 0)
          .to(g);
        s.add(g);
        o.sk.push([g, x]);
      }
      if (i > 0 && i < N - 1) {
        o.be = new T.Group();
        new Pile()
          .geo(box(6.6, 2.2, 1.72), C.d, 'mech')
          .geo(box(4.6, 0.5, 1.35), C.m, 'mech', 0, -1.2, 0)
          .geo(box(2.4, 0.34, 0.9), C.h, 'lit', 0, -1.42, 0)
          .to(o.be);
        s.add(o.be);
      }
      B.add(s);
      segs.push(o);
    }
    /* 腹の中心の軸。先の光が弱点 */
    const hub = new T.Group();
    new Pile()
      .geo(cyl(2.5, 2.9, 1.5, 12), C.d, 'mech')
      .geo(cyl(2.95, 2.6, 0.5, 12), C.m, 'mech', 0, -0.5, 0)
      .geo(cyl(1.75, 1.2, 0.9, 12), C.d, 'mech', 0, -1.1, 0)
      .geo(cyl(1.0, 0.9, 0.2, 12), C.h, 'lit', 0, -1.6, 0)
      .to(hub);
    segs[4].s.add(hub);
    /* 脚。長さ1の骨を、毎コマ関節の間に合わせて伸び縮みさせる */
    const legs = [];
    for (const c of [-1, 0, 1])
      for (const x of [-1, 1]) {
        const a = c * 0.92,
          th = new T.Group(),
          sn = new T.Group(),
          ft = new T.Group(),
          p = new Pile();
        new Pile()
          .geo(new T.SphereGeometry(1.15, 8, 6), C.d, 'mech')
          .tri(
            tube(
              [
                [0, 0.8, 0.8],
                [1.4, 0.95, 0.95],
                [2.9, 1.15, 1.05],
                [4.4, 0.62, 0.7]
              ],
              'y'
            ),
            C.d,
            'mech'
          )
          .to(th);
        new Pile()
          .tri(
            tube(
              [
                [-0.5, 0.6, 0.65],
                [1.8, 1.05, 0.88],
                [4.3, 0.6, 0.6],
                [5.4, 0.45, 0.5]
              ],
              'y'
            ),
            C.m,
            'mech'
          )
          .to(sn);
        p.geo(cyl(0.75, 1.0, 0.5), C.d, 'mech').geo(cyl(0.7, 0.7, 0.12, 10), C.g, 'lit', 0, -0.28, 0);
        for (let k = 0; k < 3; k++) {
          const r = (x > 0 ? 0 : PI) + (k - 1) * 1.15,
            g = new T.ConeGeometry(0.3, 1.6, 5).rotateZ(-PI / 2 - 0.22).translate(1.25, -0.08, 0);
          p.geo(g.rotateY(r), C.e);
        }
        p.to(ft);
        B.add(th, sn, ft);
        legs.push({
          x,
          c,
          ca: Math.cos(a),
          sa: Math.sin(a),
          th,
          sn,
          ft,
          /* 3本ずつの組 */
          t: (c + (x > 0 ? 2 : 1)) % 2 ? 1 : 0,
          f: V(x * (c ? 7.2 : 8.0), 0.55, Math.sin(a) * 10.2)
        });
      }
    /* 頭 */
    const head = new T.Group();
    {
      const p = new Pile();
      p.geo(cyl(1.5, 2.5, 3, 6), C.d, 'mech', 0, 0, -0.2, PI / 2, 0, 0, [1.25, 1, 0.62]);
      p.geo(box(3.9, 0.5, 1.3), C.e, 'paint', 0, 0.82, -1.15, 0.22);
      for (const x of [-1, 1]) {
        p.geo(cyl(0.09, 0.2, 3.6, 5), C.m, 'mech', x * 2, 0.9, -2.5, -1.05, 0, -x * 0.5);
        p.geo(box(0.3, 0.3, 0.7), C.h, 'lit', x * 2.85, 1.75, -3.95, -0.4, -x * 0.3, 0);
        p.geo(cyl(0.34, 0.4, 3.6), C.m, 'mech', x * 1.5, -0.75, -2.2, PI / 2);
        p.geo(cyl(0.48, 0.48, 0.8), C.d, 'mech', x * 1.5, -0.75, -3.7, PI / 2);
      }
      p.to(head);
    }
    const eye = new T.Mesh(box(3.3, 0.36, 0.5), new T.MeshBasicMaterial({ color: C.g }));
    eye.position.set(0, 0.25, -1.62);
    eye.userData.c = C.g;
    head.add(eye);
    segs[0].s.add(head);
    /* 背中の砲 */
    const guns = [-1, 1].map(x => {
      const g = new T.Group(),
        r = new T.Group(),
        m = new T.Object3D();
      new Pile()
        .tri(
          tube(
            [
              [-3.4, 0.12, 0.12, -0.1],
              [-2.2, 0.62, 0.5, 0],
              [0, 1, 0.8, 0.1],
              [2, 0.8, 0.6, -0.05],
              [4.4, 0.08, 0.08, -0.5]
            ],
            'z',
            12,
            0.8
          ),
          C.a
        )
        .tri(
          tube(
            [
              [-3.6, 0.05, 0.05, 0.1],
              [-2, 0.34, 0.14, 0.52],
              [0, 0.5, 0.16, 0.88],
              [2.2, 0.3, 0.12, 0.55],
              [4.6, 0.04, 0.04, -0.35]
            ],
            'z',
            12,
            0.8
          ),
          C.e
        )
        .to(g);
      new Pile()
        .geo(cyl(0.27, 0.4, 5.2), C.m, 'mech', 0, -0.05, -4.6, PI / 2)
        .geo(cyl(0.42, 0.42, 1), C.d, 'mech', 0, -0.05, -7, PI / 2)
        .to(r);
      m.position.set(0, -0.05, -7.9);
      r.add(m);
      g.add(r);
      segs[3].s.add(g);
      return { g, r, m, x };
    });
    return {
      root,
      body,
      B,
      segs,
      hub,
      legs,
      head,
      eye,
      guns,
      tail: segs[7].s,
      q: 0,
      ro: 0,
      ph: 0,
      sw: 0,
      off: V(),
      Q: null,
      lv: V(),
      w: 0,
      yw: 0,
      air: 0,
      snd: 0
    };
  }
  const a1 = V(),
    a2 = V(),
    a3 = V(),
    H = V(),
    K = V(),
    F = V(),
    q1 = new T.Quaternion(),
    q2 = new T.Quaternion(),
    m1 = new T.Matrix4();
  /* a から b へ骨を渡す。len は形を作った時の長さ */
  function bone(o, a, b, len, side) {
    a1.copy(b).sub(a);
    const l = a1.length() || 0.01;
    a1.multiplyScalar(1 / l);
    a2.set(b.x - a.x, 0, b.z - a.z);
    if (a2.lengthSq() < 0.05) a2.set(side, 0, 0);
    a2.addScaledVector(a1, -a2.dot(a1)).normalize();
    o.position.copy(a);
    o.quaternion.setFromRotationMatrix(m1.makeBasis(a2, a1, a3.crossVectors(a2, a1)));
    o.scale.set(1, l / len, 1);
  }
  function pose(B, m, dt) {
    if (!B.dg || !B.dg.root.visible) B.setMech(m.mech);
    const g = B.dg,
      d = m.dg || {},
      v = m.vel,
      mine = B === my,
      lab = m === hm;
    if (B.mech !== m.mech) {
      B.mech = m.mech;
      B.setMech(m.mech);
    }
    g.root.visible = true;
    m.up = null;
    m.lx = m.la = 0;
    m.skid = false;
    m.crouch = damp(m.crouch || 0, 0, 6, dt);
    m.recoil = damp(m.recoil, 0, 13, dt);
    B.wall.visible = false;
    B.arc.material.opacity = 0;
    const ml = m.mel,
      want = ml && ml.d ? Math.atan2(-ml.d.x, -ml.d.z) : m.yaw,
      hv = Math.hypot(v.x, v.z),
      df = Math.atan2(Math.sin(want - m.face), Math.cos(want - m.face)),
      f0 = m.face;
    m.face += df * (1 - Math.exp(-(d.b ? 9 : 11) * dt));
    /* 丸まり具合。0.2秒で切り替わる */
    g.q = clamp(g.q + (d.b ? dt : -dt) / 0.2, 0, 1);
    const q = sm(g.q),
      on = !!d.n;
    /* 体の向き。壁の上では壁が床になる。球の間は転がる方を向く */
    if (on) {
      a1.copy(d.n);
      a2.copy(d.h);
    } else {
      a1.copy(UP);
      if (hv > 8) g.yw = Math.atan2(-v.x, -v.z);
      else if (!d.b) g.yw = m.face;
      const y = d.b ? g.yw : m.face;
      a2.set(-Math.sin(y), 0, -Math.cos(y));
      /* 飛んでいる間は、進む方へ少しだけ頭を下げる */
      if (!m.ground && !d.b && !lab) a2.y -= clamp((v.x * a2.x + v.z * a2.z) / 330, -0.25, 0.4);
      a2.normalize();
      a1.addScaledVector(a2, -a1.dot(a2)).normalize();
    }
    a3.crossVectors(a2, a1).normalize();
    q1.setFromRotationMatrix(m1.makeBasis(a3, a1, a2.clone().negate()));
    if (!g.Q || lab) g.Q = q1.clone();
    else g.Q.slerp(q1, 1 - Math.exp(-(on || g.was ? 11 : 22) * dt));
    if (on) g.was = 0.35;
    else g.was = Math.max(0, (g.was || 0) - dt);
    B.root.quaternion.copy(g.Q);
    /* 壁では、壁の面に足をつける。体の真ん中の高さは変えない */
    a2.set(0, 0, 0);
    if (on) a2.copy(d.n).multiplyScalar(-4).setY(8.5);
    if (lab) g.off.copy(a2);
    else g.off.lerp(a2, 1 - Math.exp(-13 * dt));
    B.root.position.copy(m.pos).add(g.off);
    if (m.stun > 0) B.root.position.x += Math.sin(time * 38) * 0.25;
    /* 転がる。開く時は、ちょうど足が下に来る所まで回って止まる */
    if (d.b) g.ro += (Math.max(hv, 6) / R0) * dt;
    else if (g.q > 0 || g.ro % (PI * 2) > 0.001) {
      const e = Math.ceil(g.ro / (PI * 2) - 0.02) * PI * 2;
      g.ro = lerp(e, g.ro, Math.exp(-16 * dt));
      if (g.q === 0 && Math.abs(e - g.ro) < 0.02) g.ro = 0;
    }
    g.body.rotation.x = -g.ro;
    const lunge = ml ? (ml.swing < 0 ? 0.14 : -0.1) : 0;
    g.lu = damp(g.lu || 0, lunge, 12, dt);
    g.B.rotation.x = -g.lu;
    /* 殻 */
    const dip = m.crouch * 1.6 * (1 - q),
      br = Math.sin(time * 1.8) * 0.07 * (1 - q);
    for (const o of g.segs) {
      const { k, e } = o,
        wa = k * 0.25 * (1 + 0.1 * e);
      o.s.position.set(
        0,
        lerp(5.75 + Math.cos(k * 0.235) * 1.5 - dip + br, R0, q),
        lerp(Math.sin(k * 0.235) * 8.6, 0, q)
      );
      o.s.rotation.x = lerp(wa, k * 2 * L, q);
      o.sh.scale.setScalar(lerp(1 - 0.2 * e * e * e, 1, q));
      if (o.cap) o.cap.visible = q > 0.8;
      for (const [s, x] of o.sk) {
        s.visible = q < 0.85;
        s.rotation.x = -o.s.rotation.x * 0.62 * (1 - q);
        s.position.set(-x * (q * 1.9 + e * e * 0.95), q * 1.5, 0);
        s.scale.setScalar(1 - q * 0.35);
      }
      if (o.be) o.be.position.y = lerp(1.6, 2.9, q);
    }
    g.hub.position.y = lerp(-0.35, 0.7, q);
    g.hub.scale.setScalar(lerp(1, 0.72, q));
    /* 頭 */
    const s0 = g.segs[0].s.rotation.x;
    g.head.visible = q < 0.8;
    g.head.rotation.x = -s0 * (1 - q) + (on ? 0 : clamp(m.pitch, -0.35, 0.3) * 0.5) * (1 - q);
    g.head.position.set(0, lerp(0.1, 1.5, q), lerp(-4.3, -1, q)).applyAxisAngle(AX, -s0 * (1 - q));
    /* 脚: 3本ずつ交互に出す。地面(壁)に着いている足は滑らせない */
    g.air = damp(g.air, m.ground || on || lab ? 0 : 1, 9, dt);
    q2.copy(g.Q).invert();
    a1.copy(v).applyQuaternion(q2);
    a1.y = 0;
    if (lab || g.air > 0.5 || d.b) a1.set(0, 0, 0);
    g.lv.lerp(a1, 1 - Math.exp(-14 * dt));
    if (dt > 0) g.w = damp(g.w, on || d.b ? 0 : (m.face - f0) / dt, 12, dt);
    const sp = Math.max(g.lv.length(), Math.abs(g.w) * 8),
      stp = 2.9,
      T0 = sp > 1.5 ? clamp((4 * stp) / sp, 0.26, 0.9) : 0.5,
      mv = clamp(sp / 5, 0, 1),
      half = Math.floor(g.ph * 2);
    if (sp > 1.5) g.ph += dt / T0;
    if (Math.floor(g.ph * 2) !== half && q < 0.3 && g.air < 0.3) {
      const z = f => {
        tone('sine', 120, 52, 0.09, 0.3 * f);
        hiss('bandpass', 1500, 500, 0.05, 0.16 * f);
      };
      if (mine) {
        bump(0.05);
        z(0.8);
      } else from(m.pos, 170, n => z(1.4 * n));
    }
    const cy = g.segs[4].s.position.y,
      fold = clamp(q * 2.2, 0, 1);
    for (const l of g.legs) {
      const u = (g.ph + l.t * 0.5) % 1,
        air = u < 0.5,
        /* 着いている間は前から後ろへ、上げている間は後ろから前へ */
        k = air ? -Math.cos(u * 2 * PI) : 1 - (u - 0.5) * 4,
        up = air ? Math.sin(u * 2 * PI) * 1.5 * mv : 0,
        A = (T0 / 4) * k * mv;
      H.set(l.x * 2 * l.ca, cy - 0.35, 2 * l.sa);
      F.copy(l.f);
      F.x += (g.lv.x + g.w * l.f.z) * A;
      F.z += (g.lv.z - g.w * l.f.x) * A;
      F.y += up;
      /* 空中では足を下げて畳み気味に */
      F.x = lerp(F.x, l.x * (l.c ? 5 : 5.8), g.air);
      F.z = lerp(F.z, l.sa * 7, g.air);
      F.y = lerp(F.y, 0.4 + Math.sin(time * 3 + l.c + l.x) * 0.25, g.air);
      K.set(l.x * (l.c ? 4.5 : 5.2), cy - 1.25 + up * 0.5, l.sa * 6.6 + (F.z - l.f.z) * 0.4);
      if (fold > 0) {
        H.lerp(a1.set(l.x * 1.3 * l.ca, cy + 0.7, 1.3 * l.sa), fold);
        K.lerp(a1.set(l.x * 3.7 * l.ca, cy + 0.1, 3.4 * l.sa), fold);
        F.lerp(a1.set(l.x * 2 * l.ca, cy - 1.7, 2.4 * l.sa), fold);
      }
      l.th.visible = l.sn.visible = l.ft.visible = q < 0.97;
      bone(l.th, H, K, 3.6, l.x);
      bone(l.sn, K, F, 5.2, l.x);
      l.ft.position.copy(F);
      l.ft.scale.setScalar(lerp(1, 0.65, fold));
    }
    /* 砲: 照準の方を向く。丸まる時は殻の中へしまう */
    g.root.updateWorldMatrix(true, false);
    const s3 = g.segs[3].s;
    s3.updateWorldMatrix(true, false);
    q2.setFromRotationMatrix(m1.extractRotation(s3.matrixWorld)).invert();
    a1.set(
      -Math.sin(m.yaw) * Math.cos(m.pitch || 0),
      Math.sin(m.pitch || 0),
      -Math.cos(m.yaw) * Math.cos(m.pitch || 0)
    );
    a1.applyQuaternion(q2);
    /* 自分の殻は撃たないよう、下を向きすぎない */
    a1.y = Math.max(a1.y, -0.32);
    a1.normalize();
    q1.setFromRotationMatrix(m1.lookAt(a2.set(0, 0, 0), a1, UP));
    for (const o of g.guns) {
      o.g.visible = q < 0.55;
      o.g.position.set(o.x * lerp(3.6, 2.4, fold), R0 * lerp(0.98, 0.5, fold), 0.6);
      if (fold > 0.05) o.g.quaternion.slerp(q2.identity(), 0.3);
      else if (lab) o.g.quaternion.copy(q1);
      else o.g.quaternion.slerp(q1, 1 - Math.exp(-18 * dt));
      o.r.position.z = m.recoil * 0.9;
    }
    B.mzT -= dt;
    B.mz.visible = B.mzT > 0;
    /* 噴射の炎。宇宙空間では burner.js の青い炎だけ */
    const jet = !m.zj && !d.b && !m.ground && !on && (m.jet || m.boost);
    for (const o of B.jets) {
      const n = jet ? 1.5 + R() * 0.7 : 0.001;
      o.scale.set(jet ? 1.2 : 0.001, n, jet ? 1.2 : 0.001);
    }
    if (!B.root.visible) return;
    /* 転がる砂ぼこりと音。体当たりの間は火花も出す */
    if (d.b && m.ground && hv > 20) {
      if (R() < dt * 60)
        emit(
          puffs,
          tmp.copy(m.pos).add(a1.set((R() - 0.5) * 8, 0.8, (R() - 0.5) * 8)),
          V(-v.x * 0.2, 7 + R() * 8, -v.z * 0.2).add(rv(9)),
          0.5 + R() * 0.4,
          1.7,
          1.8,
          '#c4baa8',
          '#8b867d',
          0,
          2.3
        );
      g.snd -= dt;
      if (g.snd < 0) {
        g.snd = clamp(9 / hv, 0.06, 0.2);
        const z = f => {
          tone('sine', 74, 44, 0.12, 0.34 * f);
          hiss('lowpass', 520, 160, 0.12, 0.3 * f);
        };
        if (mine) {
          z(0.7);
          bump(0.045);
        } else from(m.pos, 260, n => z(1.4 * n));
      }
    }
    if (d.b && d.f && R() < dt * 80)
      emit(
        bits,
        tmp.copy(m.pos).add(a1.set((R() - 0.5) * 10, 1 + R() * 11, (R() - 0.5) * 10)),
        V(-v.x * 0.3, 12, -v.z * 0.3).add(rv(30)),
        0.4,
        0.9,
        0,
        '#ffe9a8',
        '#ff7a2c',
        50
      );
  }
  /* 色替え用: メイン・サブ・差し色(脚の金属)。alt はメインと同じ枠で塗る色 */
  const INKP = PAL.map(c => Object.assign([c.a, c.e, c.m], { alt: c.b }));
  return { make, pose, R: R0, PAL: INKP };
})();
