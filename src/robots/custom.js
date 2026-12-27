/* ===== カスタム機 =====
   パーツの表・形・組み立て。自分の構成は CUS.mine()、相手の構成は theirs.b */
const CUS = (() => {
  let sd = 4242;
  const rnd = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  };
  const X = RIG.X,
    { blob, cyl, M, bake, dk, st, ch, rb, I } = X;
  const FA = addM('#ffab4a', 0.7),
    FB = addM('#fff', 0.9),
    flame = r => {
      const f = new T.Group();
      f.add(
        mesh(new T.ConeGeometry(r * 0.78, r * 6.4, 9, 1, true).rotateX(PI).translate(0, -r * 3.2, 0), FA, false),
        mesh(new T.ConeGeometry(r * 0.42, r * 4, 8).rotateX(PI).translate(0, -r * 2, 0), FB, false),
        glow('#ffb050', r * 5)
      );
      f.userData.r = r;
      f.userData.fl = 1;
      return f;
    };
  /* 追加パーツの形。前は +z で作り、最後に向きを直す ===== */
  const {
    add: A3,
    lens: LENS,
    hand: HAND3,
    fist: FIST,
    hose: HOSE,
    label: LABEL,
    joint: JOINT,
    nozzle: NOZ,
    wedge: WEDGE
  } = RIG.X;
  const cook = (f, turn = true) => {
    const r = new T.Group();
    f(r);
    if (turn) r.rotation.y = PI;
    r.updateMatrixWorld(true);
    const l = [],
      spin = [];
    const walk = o => {
      if (o.userData.spin) {
        spin.push(o);
        return;
      }
      if (o.isMesh) l.push([o, o.matrixWorld.clone()]);
      for (const c of o.children) walk(c);
    };
    walk(r);
    const g = new T.Group();
    RIG.X.bake(g, l, []);
    for (const s of spin) {
      const h = new T.Group();
      s.matrixWorld.decompose(h.position, h.quaternion, h.scale);
      const q = [],
        inv = s.matrixWorld.clone().invert();
      s.traverse(o => {
        if (o.isMesh) q.push([o, inv.clone().multiply(o.matrixWorld)]);
      });
      RIG.X.bake(h, q, []);
      const w = new T.Group();
      w.userData.spin = s.userData.spin;
      while (h.children.length) w.add(h.children[0]);
      h.add(w);
      g.add(h);
    }
    return g;
  };
  const spinG = (p, ax, v, pos, f) => {
    const g = new T.Group();
    g.position.set(...pos);
    g.userData.spin = [ax, v];
    p.add(g);
    f(g);
    return g;
  };
  const EXTRA = {
    head: {
      crt: c =>
        cook(p => {
          const { blob, cyl, M, dk, st, rb } = RIG.X,
            W = M(c[0]),
            K = M(c[1]),
            E = { k: 'lit', c: c[2] };
          A3(p, cyl(0.75, 0.9, 0.8), dk, [0, 0.2, 0]);
          A3(p, blob(3.5, 2.9, 2.4, { e: 0.4 }), W, [0, 1.95, 0.1]);
          A3(p, blob(2.5, 2.2, 1.6, { e: 0.5 }), K, [0, 1.9, -1.2]);
          A3(p, blob(2.75, 2.1, 0.3, { e: 0.6 }), rb, [-0.2, 2.0, 1.25]);
          for (const s of [-1, 1]) A3(p, blob(0.4, 0.62, 0.12), E, [-0.2 + s * 0.6, 2.25, 1.42]);
          A3(p, blob(0.95, 0.16, 0.12), E, [-0.2, 1.5, 1.42]);
          for (const s of [-1, 1]) A3(p, blob(0.16, 0.34, 0.12), E, [-0.2 + s * 0.52, 1.63, 1.42]);
          for (const y of [2.6, 2.0]) A3(p, cyl(0.17, 0.17, 0.2, 'z', 10), st, [1.45, y, 1.35]);
          for (let i = 0; i < 3; i++) A3(p, blob(0.34, 0.08, 0.1), dk, [1.45, 1.5 - i * 0.2, 1.33]);
          for (const s of [-1, 1]) A3(p, cyl(0.05, 0.07, 2.0, 'y', 6), st, [s * 0.6, 4.2, -0.2], [0, 0, s * -0.42]);
          A3(p, blob(1.0, 0.35, 0.8), dk, [0, 3.42, -0.2]);
        }),
      lamp: c =>
        cook(p => {
          const { blob, cyl, M, dk, st } = RIG.X,
            W = M(c[0]),
            K = M(c[1]);
          A3(p, cyl(0.8, 0.95, 0.8), dk, [0, 0.2, 0]);
          for (const s of [-1, 1]) A3(p, blob(0.35, 2.2, 0.9), K, [s * 1.75, 1.5, 0]);
          A3(p, blob(3.4, 0.45, 1.2), K, [0, 0.65, 0]);
          A3(p, cyl(1.55, 1.1, 1.9, 'z', 22), W, [0, 1.9, 0.1]);
          A3(p, cyl(1.65, 1.65, 0.3, 'z', 22), st, [0, 1.9, 1.05]);
          A3(p, cyl(1.38, 1.38, 0.12, 'z', 22), { k: 'lit', c: c[2] }, [0, 1.9, 1.18]);
          for (const x of [-0.7, 0, 0.7]) A3(p, blob(0.1, 2.9, 0.12), dk, [x, 1.9, 1.3]);
          A3(
            p,
            WEDGE(
              3.1,
              [
                [1.9, 3.2],
                [1.0, 3.75],
                [-0.6, 3.7],
                [-0.6, 3.5],
                [1.0, 3.55]
              ],
              0.08
            ),
            K
          );
          A3(p, cyl(0.3, 0.3, 3.9, 'x', 10), st, [0, 1.9, 0]);
        }),
      radar: c =>
        cook(p => {
          const { blob, cyl, M, dk, st, rb } = RIG.X,
            W = M(c[0]),
            K = M(c[1]);
          A3(p, cyl(0.7, 0.85, 0.7), dk, [0, 0.2, 0]);
          A3(p, blob(2.5, 1.5, 2.3, { e: 0.5 }), W, [0, 1.2, 0]);
          A3(p, blob(1.9, 0.5, 0.3), rb, [0, 1.3, 1.1]);
          LENS(p, [0.45, 1.3, 1.2], 0.2, c[2]);
          LENS(p, [-0.45, 1.3, 1.2], 0.2, c[2]);
          A3(p, cyl(0.2, 0.3, 1.0), st, [0, 2.4, -0.2]);
          spinG(p, 'y', 1.4, [0, 3.0, -0.2], g => {
            A3(g, blob(4.4, 1.3, 0.22), K, [0, 0.3, 0.35]);
            for (const s of [-1, 1]) A3(g, blob(1.2, 1.1, 0.2), W, [s * 2.5, 0.3, 0.6], [0, s * -0.45, 0]);
            A3(g, blob(0.4, 0.4, 1.2), dk, [0, 0, 0.1]);
            A3(g, cyl(0.1, 0.1, 1.3, 'z', 6), st, [0, 0.3, 1.0]);
            A3(g, blob(0.4, 0.4, 0.3), dk, [0, 0.3, 1.6]);
          });
        }),
      helm: c =>
        cook(p => {
          const { blob, cyl, M, dk, st, rb } = RIG.X,
            W = M(c[0]),
            K = M(c[1]),
            E = { k: 'lit', c: c[2] };
          A3(p, cyl(0.75, 0.9, 0.7), dk, [0, 0.2, 0]);
          A3(p, blob(2.5, 1.5, 2.4, { e: 0.5 }), dk, [0, 1.25, 0]);
          for (const s of [-1, 1]) A3(p, cyl(0.36, 0.36, 0.2, 'z', 14), E, [s * 0.58, 1.4, 1.2]);
          A3(p, blob(1.5, 0.4, 0.3), st, [0, 0.75, 1.15]);
          const dome = new T.SphereGeometry(1.75, 18, 7, 0, PI * 2, 0, PI / 2);
          dome.scale(1, 0.92, 1.08);
          A3(p, dome, W, [0, 1.95, 0]);
          A3(p, cyl(2.0, 2.05, 0.18, 'y', 24), W, [0, 1.95, 0.12]);
          A3(p, blob(1.7, 0.16, 0.9), W, [0, 1.92, 1.85], [0.12, 0, 0]);
          A3(p, blob(0.42, 0.3, 3.3), K, [0, 3.5, -0.05]);
          A3(p, blob(0.8, 0.6, 0.5), dk, [0, 2.75, 1.6], [-0.4, 0, 0]);
          A3(p, cyl(0.24, 0.24, 0.2, 'z', 12), { k: 'lit', c: '#fff3c4' }, [0, 2.82, 1.9], [-0.4, 0, 0]);
          LABEL(p, '安全', '#2a2d35', 1.3, [1.5, 2.55, 0.4], [0, 1.25, 0]);
        })
    },
    body: {
      box: (c, sy, sx) =>
        cook(p => {
          const { blob, cyl, M, dk, st } = RIG.X,
            W = M(c[0]),
            K = M(c[1]),
            w = sx * 2 - 1.5,
            h = sy + 1.4;
          A3(p, cyl(1.3, 1.5, 1.4), dk, [0, 0.2, 0]);
          A3(p, blob(w, h, 4.4, { b: 0.14 }), W, [0, h / 2 + 0.5, 0]);
          for (let i = 0; i < 9; i++)
            for (const z of [2.25, -2.25])
              A3(p, blob((w / 9) * 0.5, h - 1.2, 0.2, { b: 0.04 }), W, [((i - 4) * w) / 9.4, h / 2 + 0.5, z]);
          for (const a of [-1, 1])
            for (const b of [-1, 1])
              for (const y of [0.75, h + 0.25])
                A3(p, blob(0.8, 0.6, 0.8, { b: 0.08 }), K, [a * (w / 2 - 0.15), y, b * 2.0]);
          A3(p, blob(w + 0.1, 0.5, 4.6, { b: 0.06 }), K, [0, h * 0.62 + 0.5, 0]);
          A3(p, blob(1.7, 1.2, 0.4), dk, [0, h * 0.62 + 0.5, 2.3]);
          LENS(p, [0, h * 0.62 + 0.5, 2.5], 0.36, c[2]);
          LABEL(p, '積載', '#f2efe6', 1.5, [-w * 0.3, h * 0.62 + 0.5, 2.4]);
          for (const s of [-1, 1]) {
            A3(p, cyl(0.12, 0.12, h - 0.6, 'y', 8), st, [s * 0.7, h / 2 + 0.5, -2.5]);
            A3(p, blob(0.7, 0.16, 0.3), st, [s * 1.0, h * 0.45, -2.6]);
            A3(p, cyl(0.9, 0.9, 1.4, 'x', 16), dk, [s * (sx - 0.7), sy, 0]);
          }
        }),
      boil: (c, sy, sx) =>
        cook(p => {
          const { blob, cyl, M, dk, st, rb } = RIG.X,
            W = M(c[0]),
            K = M(c[1]),
            h = sy + 1.5;
          A3(p, cyl(1.3, 1.6, 1.4), dk, [0, 0.2, 0]);
          A3(p, cyl(2.65, 2.5, h, 'y', 26), W, [0, h / 2 + 0.4, 0]);
          const dome = new T.SphereGeometry(2.62, 24, 7, 0, PI * 2, 0, PI / 2);
          dome.scale(1, 0.42, 1);
          A3(p, dome, W, [0, h + 0.35, 0]);
          for (const y of [0.9, h * 0.5 + 0.3, h]) A3(p, cyl(2.78, 2.78, 0.34, 'y', 26), K, [0, y, 0]);
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * PI * 2;
            A3(p, cyl(0.12, 0.12, 0.12, 'y', 6), st, [Math.sin(a) * 2.78, h + 0.2, Math.cos(a) * 2.78]);
          }
          A3(p, cyl(1.35, 1.35, 0.5, 'z', 22), dk, [0, h * 0.7, 2.45]);
          A3(p, cyl(1.05, 1.05, 0.12, 'z', 20), { k: 'lit', c: '#ff8a3a' }, [0, h * 0.7, 2.72]);
          for (let i = 0; i < 4; i++) A3(p, blob(2.2, 0.16, 0.16), rb, [0, h * 0.7 - 0.6 + i * 0.4, 2.8]);
          for (const s of [-1, 1]) {
            A3(p, cyl(0.42, 0.5, 3.6, 'y', 14), dk, [s * 1.2, h + 1.0, -1.9]);
            A3(p, cyl(0.56, 0.56, 0.3, 'y', 14), K, [s * 1.2, h + 2.6, -1.9]);
            A3(p, cyl(0.95, 0.95, 1.5, 'x', 16), dk, [s * (sx - 0.75), sy, 0]);
            HOSE(
              p,
              [
                [s * 1.6, h * 0.35, 2.1],
                [s * 2.5, h * 0.25, 1.9],
                [s * 2.6, h * 0.6, 1.0]
              ],
              0.2,
              st
            );
          }
          A3(p, cyl(0.5, 0.5, 0.2, 'z', 14), st, [1.5, h * 0.3, 2.2]);
          A3(p, cyl(0.4, 0.4, 0.1, 'z', 14), { k: 'lit', c: c[2] }, [1.5, h * 0.3, 2.32]);
        })
    },
    arms: {
      /* [上腕, 前腕] を腕の長さに合わせて作る。手首は -y */
      hydra: (c, la, lb) => [
        s =>
          cook(p => {
            const { blob, cyl, M, dk, st, ch } = RIG.X,
              W = M(c[0]),
              K = M(c[1]);
            A3(p, cyl(1.25, 1.25, 1.7, 'x', 18), K, [s * 0.1, 0.1, 0]);
            A3(p, cyl(0.6, 0.6, 2.0, 'x', 6), st, [s * 0.1, 0.1, 0]);
            A3(p, blob(1.1, la - 0.4, 1.0), dk, [0, -la / 2, 0]);
            for (const z of [-0.8, 0.8]) {
              A3(p, cyl(0.34, 0.34, la * 0.55, 'y', 12), W, [s * 0.35, -la * 0.36, z]);
              A3(p, cyl(0.18, 0.18, la * 0.6, 'y', 8), ch, [s * 0.35, -la * 0.66, z]);
            }
          }, false),
        s =>
          cook(p => {
            const { blob, cyl, M, dk, st, ch } = RIG.X,
              W = M(c[0]),
              K = M(c[1]);
            JOINT(p, [0, 0, 0], 0.75, 1.7);
            A3(p, blob(1.7, lb * 0.62, 1.7, { e: 0.5, bot: 0.85 }), W, [0, -lb * 0.42, 0]);
            A3(p, blob(1.8, 0.5, 1.8), K, [0, -lb * 0.25, 0]);
            for (const q of [-1, 1]) A3(p, cyl(0.16, 0.16, lb * 0.5, 'y', 8), ch, [q * 0.5, -lb * 0.72, 0.55]);
            HOSE(
              p,
              [
                [s * 0.9, -0.2, 0.4],
                [s * 1.3, -lb * 0.35, 0.7],
                [s * 0.7, -lb * 0.75, 0.6]
              ],
              0.14
            );
            A3(p, blob(1.0, lb * 0.4, 1.0, { b: 0.14 }), dk, [0, -lb * 0.82, 0]);
            A3(p, cyl(0.62, 0.62, 0.4, 'y', 12), st, [0, -lb + 0.05, 0]);
            FIST(p, s, [0, 0, 0], [0, -lb + 0.15, 0], 1.05);
          }, false)
      ],
      plate: (c, la, lb) => [
        s =>
          cook(p => {
            const { blob, cyl, M, dk, st } = RIG.X,
              W = M(c[0]),
              K = M(c[1]);
            A3(p, cyl(0.95, 0.95, 1.6, 'x', 16), dk, [0, 0, 0]);
            A3(p, blob(1.0, la, 1.1), dk, [0, -la / 2, 0]);
            A3(p, blob(0.7, 6.0, 4.4, { e: 0.6, bot: 0.72 }), W, [s * 1.75, -0.6, 0], [0, 0, s * 0.1]);
            A3(p, blob(0.4, 4.3, 3.0, { e: 0.6, bot: 0.72 }), K, [s * 2.12, -0.5, 0], [0, 0, s * 0.1]);
            for (const y of [1.3, -2.6])
              for (const z of [-1.3, 1.3]) A3(p, cyl(0.2, 0.2, 0.3, 'x', 8), st, [s * 2.3 - y * s * 0.1, y, z * 0.8]);
            A3(p, blob(1.4, 0.5, 1.0), st, [s * 0.9, 0.2, 0]);
          }, false),
        s =>
          cook(p => {
            const { blob, M } = RIG.X,
              W = M(c[0]),
              K = M(c[1]);
            JOINT(p, [0, 0, 0], 0.7, 1.5);
            A3(p, blob(1.75, lb * 0.8, 1.9, { e: 0.5, bot: 0.8 }), W, [0, -lb * 0.46, 0]);
            A3(p, blob(0.3, lb * 0.5, 1.2), K, [s * 0.95, -lb * 0.42, 0]);
            A3(p, cyl(0.6, 0.6, 0.7, 'y', 12), st, [0, -lb + 0.1, 0]);
            FIST(p, s, [0, 0, 0], [0, -lb + 0.2, 0], 1.0);
          }, false)
      ]
    },
    back: {
      cape: c =>
        cook(p => {
          const { blob, cyl, M, dk, st } = RIG.X,
            W = M(c[0]),
            K = M(c[1]);
          A3(p, cyl(0.28, 0.28, 6.6, 'x', 10), st, [0, 1.7, -0.6]);
          for (const s of [-1, 1]) A3(p, blob(0.9, 0.9, 0.9), dk, [s * 3.2, 1.7, -0.6]);
          for (let i = 0; i < 7; i++) {
            const x = (i - 3) * 0.98,
              z = -1.0 - Math.abs(Math.cos(i * 1.9)) * 0.35;
            A3(
              p,
              blob(1.12, 8.6 - Math.abs(i - 3) * 0.35, 0.22, { b: 0.05, sh: -1.1 }),
              i % 2 ? K : W,
              [x * 1.05, -2.5, z - 0.4],
              [0, (i - 3) * 0.07, 0]
            );
            A3(
              p,
              blob(1.0, 0.5, 0.26, { b: 0.04 }),
              W,
              [x * 1.1, -6.3 + Math.abs(i - 3) * 0.18, z - 0.95],
              [0, (i - 3) * 0.07, 0]
            );
          }
        }),
      wing: c =>
        cook(p => {
          const { blob, cyl, M, dk, st } = RIG.X,
            W = M(c[0]),
            K = M(c[1]);
          A3(p, blob(2.4, 2.6, 1.4), dk, [0, 0.4, -0.6]);
          for (const s of [-1, 1]) {
            A3(p, cyl(0.6, 0.6, 1.2, 'x', 14), st, [s * 1.5, 1.0, -0.9]);
            for (let i = 0; i < 3; i++)
              A3(
                p,
                WEDGE(
                  0.34,
                  [
                    [0.9, -0.4],
                    [1.1, 1.2],
                    [-0.2, 6.4 - i * 1.1],
                    [-0.8, 6.0 - i * 1.1],
                    [-1.1, 0.6]
                  ],
                  0.1
                ),
                i === 1 ? K : W,
                [s * (1.9 + i * 0.55), 1.0 - i * 0.5, -1.2 - i * 0.5],
                [-0.45 - i * 0.12, 0, s * -(0.55 + i * 0.36)]
              );
            NOZ(p, [s * 0.65, -0.6, -1.5], 0.55, 1.4, [0.5, 0, 0]);
          }
        }),
      hilt: c => {
        const g = cook(p => {
          const { blob, cyl, M, dk, st, rb } = RIG.X,
            W = M(c[0]),
            K = M(c[1]);
          A3(p, blob(3.0, 3.2, 1.5, { b: 0.25 }), W, [0, 0.2, -0.9]);
          A3(p, blob(1.5, 1.5, 0.4, { b: 0.1 }), K, [0, 0.5, -1.75]);
          for (let i = 0; i < 3; i++) A3(p, blob(1.0, 0.13, 0.14, { b: 0.03 }), rb, [0, 0.85 - i * 0.32, -1.98]);
          for (const s of [-1, 1]) {
            A3(p, blob(1.1, 1.7, 1.3, { b: 0.2, top: 0.8 }), K, [s * 1.55, -0.6, -1.3]);
            NOZ(p, [s * 1.4, -1.75, -1.5], 0.72, 1.3, [0.4, 0, 0]);
            A3(p, blob(0.75, 1.0, 0.75, { b: 0.12 }), dk, [s * 1.35, 1.9, -1.0], [0, 0, s * -0.42]);
            const h = new T.Group();
            h.position.set(s * 1.75, 2.8, -1.0);
            h.rotation.z = s * -0.42;
            p.add(h);
            A3(h, cyl(0.24, 0.27, 1.9, 'y', 12), W);
            for (const y of [-0.4, 0, 0.4]) A3(h, cyl(0.31, 0.31, 0.14, 'y', 12), dk, [0, y, 0]);
            A3(h, cyl(0.33, 0.26, 0.3, 'y', 12), st, [0, 1.0, 0]);
          }
        });
        for (const s of [-1, 1]) {
          const f = flame(0.72);
          f.position.set(s * 1.4, -2.3, 1.8);
          f.rotation.x = -0.4;
          g.add(f);
        }
        return g;
      },
      fin: c => {
        const g = cook(p => {
          const { blob, cyl, M, dk, st } = RIG.X,
            W = M(c[0]),
            K = M(c[1]);
          A3(p, blob(2.4, 3.0, 1.4, { b: 0.22 }), dk, [0, 0.3, -0.8]);
          A3(p, blob(1.3, 2.2, 0.5, { b: 0.12 }), W, [0, 0.4, -1.6]);
          for (const s of [-1, 1])
            for (const y of [1.3, -0.6]) A3(p, cyl(0.5, 0.5, 0.9, 'x', 12), st, [s * 1.35, y, -1.1]);
        });
        for (const s of [-1, 1])
          for (const i of [0, 1]) {
            const f = new T.Group(),
              L = i ? 4.6 : 5.6;
            f.position.set(s * 1.75, i ? -0.6 : 1.3, 1.15 + (i ? 0 : 0.25));
            f.rotation.order = 'ZXY';
            f.userData.fin = [s, i];
            f.add(
              cook(p => {
                const { blob, cyl, M, dk, st, rb } = RIG.X,
                  W = M(c[0]),
                  K = M(c[1]);
                A3(p, cyl(0.42, 0.42, 0.8, 'x', 10), dk);
                A3(
                  p,
                  WEDGE(
                    0.62,
                    [
                      [0.55, 0.3],
                      [0.95, -1.2],
                      [0.8, -L + 0.5],
                      [0.3, -L],
                      [-0.6, -L],
                      [-0.95, -L + 0.9],
                      [-0.7, -0.6],
                      [-0.3, 0.3]
                    ],
                    0.16
                  ),
                  W
                );
                A3(
                  p,
                  WEDGE(
                    0.74,
                    [
                      [0.5, -1.2],
                      [0.55, -L + 1.4],
                      [-0.5, -L + 1.4],
                      [-0.45, -1.0]
                    ],
                    0.08
                  ),
                  K
                );
                A3(p, blob(0.5, 0.3, 1.0, { b: 0.06 }), rb, [0, -L - 0.05, -0.1]);
                A3(p, blob(0.7, 0.22, 1.5, { b: 0.05 }), { k: 'lit', c: c[2] }, [0, -L + 0.75, -0.05]);
              })
            );
            const q = flame(0.6);
            q.position.set(0, -L - 0.1, 0.1);
            f.add(q);
            f.rotation.set(-0.35, 0, s * (i ? 0.35 : 0.7));
            g.add(f);
          }
        return g;
      },
      dome: c =>
        cook(p => {
          const { blob, cyl, M, dk, st } = RIG.X,
            W = M(c[0]),
            K = M(c[1]);
          A3(p, blob(2.6, 2.4, 1.3), dk, [0, 0, -0.6]);
          A3(p, blob(0.9, 5.0, 0.8), st, [0, 2.6, -1.6], [-0.12, 0, 0]);
          spinG(p, 'y', 0.5, [0, 6.0, -1.9], g => {
            A3(g, cyl(3.0, 3.4, 0.5, 'y', 28), W, [0, 0.25, 0]);
            A3(g, cyl(3.4, 2.8, 0.5, 'y', 28), W, [0, -0.25, 0]);
            A3(g, blob(1.0, 1.04, 6.7, { b: 0.1 }), K, [0, 0, 0]);
          });
        })
    },
    gun: {
      /* 銃口は -y、上面は -z */
      /* 大型ビームライフル: 握りの位置はビームライフルと同じ */
      mega: () =>
        cook(p => {
          const { blob, cyl, M, dk, st, rb } = RIG.X,
            K = M(RIGX.gc[1]),
            W = M(RIGX.gc[0]),
            E = { k: 'lit', c: '#7fe9ff' };
          A3(p, blob(1.45, 5.2, 1.9, { b: 0.22 }), K, [0, -0.8, 0]);
          A3(p, blob(1.6, 1.7, 2.05, { b: 0.2 }), W, [0, 0.6, 0]);
          A3(p, blob(1.0, 2.4, 1.3, { b: 0.2, top: 0.75 }), dk, [0, 3.0, 0.25]);
          A3(p, blob(0.55, 0.9, 1.4, { b: 0.1 }), dk, [0, 0.95, 1.4], [0.3, 0, 0]);
          A3(p, cyl(0.72, 0.72, 1.9, 'y', 8), W, [0, -1.7, 1.5]);
          for (let i = 0; i < 3; i++) A3(p, cyl(0.8, 0.8, 0.16, 'y', 8), E, [0, -1.15 - i * 0.5, 1.5]);
          A3(p, blob(1.1, 2.6, 1.4, { b: 0.16, bot: 0.8 }), W, [0, -4.6, 0]);
          for (let i = 0; i < 4; i++) A3(p, blob(1.2, 0.14, 0.8, { b: 0.03 }), rb, [0, -3.8 - i * 0.42, -0.1]);
          A3(p, cyl(0.42, 0.46, 4.2, 'y', 12), st, [0, -7.4, -0.05]);
          A3(p, cyl(0.72, 0.62, 1.3, 'y', 8), dk, [0, -9.3, -0.05]);
          A3(p, cyl(0.4, 0.4, 0.1, 'y', 12), E, [0, -9.98, -0.05]);
          A3(p, cyl(0.42, 0.42, 2.4, 'y', 10), dk, [0, -0.6, -1.6]);
          A3(p, cyl(0.32, 0.32, 0.1, 'y', 12), { k: 'glass', c: '#2f6a72' }, [0, -1.82, -1.6]);
          A3(p, blob(0.35, 0.5, 0.7, { b: 0.06 }), st, [0, -0.4, -1.15]);
        }, false),
      twin: () =>
        cook(p => {
          const { blob, cyl, M, dk, st, rb } = RIG.X,
            K = M(RIGX.gc[1]),
            W = M(RIGX.gc[0]);
          A3(p, blob(1.7, 3.6, 1.9, { b: 0.25 }), W, [0, 1.0, 0]);
          A3(p, blob(1.8, 0.6, 2.0, { b: 0.12 }), K, [0, -0.3, 0]);
          A3(p, cyl(0.62, 0.7, 5.2, 'y', 10), K, [0, -3.4, 0]);
          A3(p, cyl(0.78, 0.78, 0.3, 'y', 10), dk, [0, -2.2, 0]);
          A3(p, blob(1.5, 1.3, 1.4, { b: 0.2 }), dk, [0, -6.3, 0]);
          A3(p, cyl(0.42, 0.42, 0.1, 'y', 12), rb, [0, -6.98, 0]);
          A3(p, cyl(0.6, 0.6, 1.9, 'x', 12), st, [0, 1.2, 0.4]);
        }, false),
      launcher: () =>
        cook(p => {
          const { blob, cyl, M, dk, st, rb } = RIG.X,
            K = M(RIGX.gc[1]),
            W = M(RIGX.gc[0]);
          A3(p, blob(1.2, 3.2, 1.5), K, [0, 0.2, 0]);
          A3(p, cyl(1.35, 1.35, 1.9, 'y', 18), W, [0, -1.7, 0.35]);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * PI * 2;
            A3(p, cyl(0.34, 0.34, 0.12, 'y', 12), rb, [Math.sin(a) * 0.85, -2.7, 0.35 + Math.cos(a) * 0.85]);
          }
          A3(p, cyl(0.62, 0.62, 3.0, 'y', 16), st, [0, -4.0, -0.4]);
          A3(p, cyl(0.78, 0.78, 0.5, 'y', 16), dk, [0, -5.4, -0.4]);
          A3(p, cyl(0.5, 0.5, 0.1, 'y', 14), rb, [0, -5.68, -0.4]);
          A3(p, blob(0.8, 1.9, 1.2), dk, [0, 2.5, 0.3]);
          A3(p, blob(0.4, 1.1, 0.5), dk, [0, -0.6, -1.0]);
        }, false),
      flamer: () =>
        cook(p => {
          const { blob, cyl, M, dk, st, ch } = RIG.X,
            K = M(RIGX.gc[1]),
            W = M(RIGX.gc[0]);
          A3(p, blob(1.1, 3.4, 1.4), K, [0, -0.2, 0]);
          for (const s of [-1, 1]) {
            A3(p, cyl(0.55, 0.55, 2.8, 'y', 14), W, [s * 0.62, 1.0, 1.2]);
            A3(p, cyl(0.6, 0.6, 0.2, 'y', 14), M('#c4452f'), [s * 0.62, 1.4, 1.2]);
          }
          A3(p, cyl(0.34, 0.34, 4.4, 'y', 12), ch, [0, -3.6, -0.1]);
          for (let i = 0; i < 5; i++) A3(p, cyl(0.46, 0.46, 0.14, 'y', 12), dk, [0, -2.4 - i * 0.5, -0.1]);
          A3(p, cyl(0.75, 0.45, 1.0, 'y', 14), dk, [0, -5.9, -0.1], [PI, 0, 0]);
          A3(p, cyl(0.16, 0.1, 0.5, 'y', 8), { k: 'lit', c: '#5fb8ff' }, [0, -6.3, -0.75]);
          HOSE(
            p,
            [
              [0.6, -0.3, 1.2],
              [0.9, -1.8, 0.8],
              [0.3, -3.0, 0.2]
            ],
            0.14
          );
        }, false),
      drill: () =>
        cook(p => {
          const { blob, cyl, M, dk, st, ch } = RIG.X,
            K = M(RIGX.gc[1]),
            W = M(RIGX.gc[0]);
          A3(p, cyl(1.35, 1.35, 3.2, 'y', 20), K, [0, 0.6, 0]);
          A3(p, cyl(1.45, 1.45, 0.4, 'y', 20), W, [0, -0.8, 0]);
          A3(p, cyl(1.45, 1.45, 0.4, 'y', 20), W, [0, 1.9, 0]);
          A3(p, blob(0.7, 2.4, 0.8), dk, [0, 0.8, -1.4]);
          spinG(p, 'y', 14, [0, -1.1, 0], g => {
            A3(g, cyl(1.2, 0.06, 5.6, 'y', 18), ch, [0, -2.9, 0]);
            for (let i = 0; i < 9; i++) {
              const r = 1.24 * (1 - i / 10);
              A3(g, new T.TorusGeometry(r, 0.15, 6, 18), st, [0, -0.3 - i * 0.55, 0], [PI / 2 + 0.22, 0, 0]);
            }
          });
        }, false),
      mortar: () =>
        cook(p => {
          const { blob, cyl, M, dk, st, rb } = RIG.X,
            K = M(RIGX.gc[1]),
            W = M(RIGX.gc[0]);
          A3(p, cyl(1.05, 1.25, 5.0, 'y', 20), W, [0, -1.0, 0], [PI, 0, 0]);
          for (const y of [0.6, -1.4, -3.0]) A3(p, cyl(1.3, 1.3, 0.36, 'y', 20), K, [0, y, 0]);
          A3(p, cyl(0.85, 0.85, 0.1, 'y', 18), rb, [0, -3.55, 0]);
          A3(p, blob(1.6, 1.2, 1.6), dk, [0, 1.7, 0]);
        }, false),
      cannon: () =>
        cook(p => {
          const { blob, cyl, M, dk, st, rb } = RIG.X,
            K = M(RIGX.gc[1]),
            W = M(RIGX.gc[0]);
          A3(p, blob(2.0, 4.0, 2.0, { e: 0.5 }), W, [0, 1.0, 0]);
          A3(p, blob(2.1, 0.7, 2.1), K, [0, -0.2, 0]);
          for (const s of [-1, 1]) {
            A3(p, cyl(0.34, 0.4, 6.4, 'y', 14), st, [s * 0.48, -4.0, 0]);
            A3(p, cyl(0.5, 0.5, 0.9, 'y', 14), dk, [s * 0.48, -7.0, 0]);
            A3(p, cyl(0.24, 0.24, 0.1, 'y', 12), rb, [s * 0.48, -7.5, 0]);
          }
          A3(p, blob(1.5, 0.3, 0.8), dk, [0, -4.4, 0]);
          A3(p, cyl(1.0, 1.0, 1.4, 'x', 18), K, [-1.5, 1.2, 0.2]);
        }, false)
    }
  };
  /* 歩かない脚。RIG.build と同じ形で返す */
  const RIDE = {
    track(c) {
      const hips = new T.Group(),
        torso = new T.Group(),
        hy = 4.7;
      hips.position.y = hy;
      hips.add(torso);
      const { blob, cyl, M, dk, st, rb } = RIG.X,
        W = M(c[0]),
        K = M(c[1]);
      hips.add(
        cook(p => {
          A3(p, blob(4.2, 1.9, 5.2, { e: 0.5 }), W, [0, 0, 0]);
          A3(p, cyl(2.2, 2.5, 0.8, 'y', 22), st, [0, 1.1, 0]);
          A3(p, blob(2.6, 0.9, 0.6), K, [0, 0.1, 2.6]);
          for (const s of [-1, 1]) {
            A3(p, cyl(0.32, 0.32, 0.2, 'z', 12), { k: 'lit', c: '#fff0c8' }, [s * 1.5, 0.35, 2.65]);
            A3(p, cyl(0.7, 0.7, 2.4, 'x', 14), dk, [s * 2.6, -0.7, 0]);
            A3(
              p,
              WEDGE(
                2.3,
                [
                  [4.9, 0.1],
                  [4.0, 0.6],
                  [-4.0, 0.6],
                  [-4.9, 0.1],
                  [-4.7, -0.15],
                  [4.7, -0.15]
                ],
                0.1
              ),
              W,
              [s * 3.9, -0.05, 0]
            );
            A3(p, blob(0.3, 1.1, 5.2), K, [s * 4.95, -1.9, 0]);
            A3(p, blob(1.0, 1.6, 7.0), dk, [s * 3.9, -2.3, 0]);
          }
        })
      );
      const wh = [];
      for (const s of [-1, 1])
        for (const [z, y, r] of [
          [3.7, -2.3, 1.15],
          [-3.7, -2.3, 1.15],
          [1.9, -3.35, 0.9],
          [0, -3.35, 0.9],
          [-1.9, -3.35, 0.9]
        ]) {
          const g = cook(p => {
            A3(p, cyl(r, r, 1.9, 'x', 16), st);
            A3(p, cyl(r * 0.55, r * 0.55, 2.1, 'x', 6), K);
            for (let i = 0; i < 5; i++) {
              const a = (i / 5) * PI * 2;
              A3(p, cyl(0.12, 0.12, 2.0, 'x', 6), dk, [0, Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75]);
            }
          });
          g.position.set(s * 3.9, y, z);
          hips.add(g);
          wh.push([g, r]);
        }
      /* 履帯: 長円の周りを回る板 */ const n = 30,
        B = new T.InstancedMesh(
          new T.BoxGeometry(2.1, 0.34, 0.78),
          new T.MeshStandardMaterial({ color: '#23262a', roughness: 0.8 }),
          n * 2
        ),
        m = new T.Matrix4(),
        e = new T.Euler();
      B.castShadow = true;
      hips.add(B);
      const PT = [
          [3.9, -1.0],
          [-3.9, -1.0],
          [-5.0, -2.0],
          [-4.6, -3.2],
          [-2.9, -4.4],
          [2.9, -4.4],
          [4.6, -3.2],
          [5.0, -2.0]
        ],
        SG = PT.map((a, i) => {
          const b = PT[(i + 1) % PT.length];
          return [a, b, Math.hypot(b[0] - a[0], b[1] - a[1])];
        }),
        TL = SG.reduce((a, q) => a + q[2], 0);
      let off = 0;
      const step = (dt, sp) => {
        /* 後ろへ下がる時もマイナスにしない(板がレールの外へ飛び出す) */
        off = (((off + sp * dt * 0.6) % TL) + TL) % TL;
        for (const [g, r] of wh) g.rotation.x -= (sp * dt * 0.6) / r;
        for (let i = 0; i < n; i++) {
          let d = ((i / n) * TL + off) % TL,
            k = 0;
          while (d > SG[k][2]) d -= SG[k++][2];
          const [a, b, l] = SG[k],
            t = d / l,
            z = lerp(a[0], b[0], t),
            y = lerp(a[1], b[1], t);
          for (const s of [0, 1])
            (m
              .makeRotationFromEuler(e.set(-Math.atan2(b[1] - a[1], b[0] - a[0]), 0, 0))
              .setPosition(s ? 3.9 : -3.9, y, z),
              B.setMatrixAt(i + s * n, m));
        }
        B.instanceMatrix.needsUpdate = true;
      };
      step(0, 0);
      return {
        custom: 'track',
        kind: 'track',
        hips,
        torso,
        hy,
        ph: 0,
        pist: [],
        flames: [],
        top: 1.45,
        step(dt, sp) {
          step(dt, sp);
          hips.position.y = hy + Math.sin(time * 27) * 0.02 * Math.min(1, sp / 20);
        }
      };
    },
    hover(c) {
      const hips = new T.Group(),
        torso = new T.Group(),
        hy = 5.0;
      hips.add(torso);
      const { blob, cyl, M, dk, st, rb } = RIG.X,
        W = M(c[0]),
        K = M(c[1]);
      hips.add(
        cook(p => {
          A3(p, cyl(2.3, 3.0, 1.2, 'y', 24), W, [0, 0.6, 0]);
          A3(p, cyl(2.0, 2.0, 0.4, 'y', 22), st, [0, 1.3, 0]);
          for (let i = 0; i < 8; i++) {
            const a = ((i + 0.5) / 8) * PI * 2,
              q = new T.Group();
            q.rotation.y = a;
            p.add(q);
            A3(
              q,
              WEDGE(
                3.1,
                [
                  [2.6, 0.9],
                  [3.6, 0.3],
                  [5.0, -2.6],
                  [4.6, -3.1],
                  [2.8, -0.6]
                ],
                0.16
              ),
              i % 2 ? K : W
            );
            A3(q, blob(0.3, 1.6, 0.24), rb, [0, -1.1, 4.45], [-0.45, 0, 0]);
          }
          A3(p, cyl(3.6, 2.6, 1.2, 'y', 24), dk, [0, -1.2, 0]);
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * PI * 2 + PI / 4;
            NOZ(p, [Math.sin(a) * 2.4, -1.8, Math.cos(a) * 2.4], 0.8, 1.5);
          }
          A3(p, cyl(1.9, 1.9, 0.15, 'y', 22), { k: 'lit', c: '#ffb060' }, [0, -1.95, 0]);
          for (const s of [-1, 1])
            A3(p, cyl(0.3, 0.3, 0.2, 'z', 12), { k: 'lit', c: '#fff0c8' }, [s * 0.9, -0.6, 4.1], [-0.45, 0, 0]);
        })
      );
      const gl = glow('#ffb060', 13);
      gl.position.y = -3.4;
      gl.material.opacity = 0.55;
      hips.add(gl);
      return {
        custom: 'hover',
        kind: 'hover',
        hips,
        torso,
        hy,
        ph: 0,
        pist: [],
        flames: [],
        top: 1.4,
        step(dt, sp) {
          hips.position.y = hy + Math.sin(time * 2.1) * 0.32;
          gl.scale.setScalar(12 + Math.sin(time * 31) * 1.2 + sp * 0.03);
        }
      };
    }
  };
  /* 小さい頭の案。前は +z */
  const SPH = (r, n = 26) => new T.SphereGeometry(r, n, 16);
  const HEAD2 = {
    /* 球眼: 首の装甲に球のカメラが埋まる。後ろに小さな球が2つ */
    crt: c =>
      cook(p => {
        const { blob, cyl, M, dk, st, rb } = RIG.X,
          W = M(c[0]),
          K = M(c[1]);
        A3(p, cyl(0.72, 0.85, 0.6), dk, [0, 0.1, 0]);
        A3(
          p,
          WEDGE(
            2.0,
            [
              [1.15, 0.35],
              [1.0, 0.95],
              [0.35, 1.3],
              [-1.0, 1.35],
              [-1.25, 0.9],
              [-1.1, 0.3]
            ],
            0.16
          ),
          W
        );
        for (const s of [-1, 1]) {
          A3(
            p,
            WEDGE(
              0.3,
              [
                [1.0, 0.35],
                [0.8, 1.15],
                [-0.5, 1.5],
                [-1.2, 1.1],
                [-1.0, 0.35]
              ],
              0.08
            ),
            K,
            [s * 1.05, 0, 0]
          );
        }
        A3(p, cyl(0.98, 1.02, 0.34, 'z', 28), dk, [0, 1.22, 0.42], [-0.32, 0, 0]);
        A3(p, SPH(0.86), W, [0, 1.3, 0.42]);
        A3(p, new T.TorusGeometry(0.865, 0.03, 6, 36), rb, [0, 1.3, 0.42], [0, PI / 2, 0]);
        A3(p, cyl(0.44, 0.5, 0.2, 'z', 22), st, [0, 1.32, 1.2]);
        LENS(p, [0, 1.32, 1.24], 0.27, c[2]);
        for (const s of [-1, 1]) {
          A3(p, cyl(0.42, 0.42, 0.2, 'x', 18), dk, [s * 0.72, 1.5, -0.62]);
          A3(p, SPH(0.36, 18), K, [s * 0.78, 1.62, -0.62]);
          LENS(p, [s * 0.98, 1.7, -0.42], 0.1, c[2], [0, s * 0.85, 0]);
        }
        A3(p, cyl(0.03, 0.045, 1.5, 'y', 6), st, [0.45, 2.1, -1.0], [-0.25, 0, -0.12]);
      }),
    /* 細面: 眉の装甲の下に細いのぞき窓。耳の板が後ろへ流れる */
    helm: c =>
      cook(p => {
        const { blob, cyl, M, dk, st, rb } = RIG.X,
          W = M(c[0]),
          K = M(c[1]),
          E = { k: 'lit', c: c[2] },
          G = { k: 'glass', c: '#12262c' };
        A3(p, cyl(0.6, 0.8, 0.6), dk, [0, 0.05, 0]);
        A3(
          p,
          WEDGE(
            1.2,
            [
              [0.72, 0.35],
              [0.9, 0.7],
              [0.8, 1.3],
              [-0.9, 1.3],
              [-1.0, 0.7],
              [-0.6, 0.3]
            ],
            0.12
          ),
          dk
        );
        A3(
          p,
          WEDGE(
            1.42,
            [
              [1.2, 1.2],
              [1.12, 1.36],
              [0.35, 1.76],
              [-0.85, 1.74],
              [-1.3, 1.4],
              [-1.2, 1.05],
              [0.2, 1.1]
            ],
            0.13
          ),
          W
        );
        A3(
          p,
          WEDGE(
            1.3,
            [
              [1.0, 0.92],
              [1.02, 1.18],
              [0.2, 1.2],
              [0.2, 0.9]
            ],
            0.05
          ),
          G
        );
        A3(p, blob(0.98, 0.075, 0.08, { b: 0.02 }), E, [0, 1.05, 1.02]);
        A3(
          p,
          WEDGE(
            0.86,
            [
              [1.0, 0.9],
              [0.84, 0.42],
              [0.55, 0.26],
              [0.3, 0.4],
              [0.3, 0.9]
            ],
            0.1
          ),
          W
        );
        A3(
          p,
          WEDGE(
            0.3,
            [
              [1.04, 0.86],
              [0.9, 0.4],
              [0.7, 0.4],
              [0.8, 0.86]
            ],
            0.04
          ),
          K
        );
        for (const s of [-1, 1]) {
          A3(
            p,
            WEDGE(
              0.2,
              [
                [0.92, 0.96],
                [0.66, 0.36],
                [-0.2, 0.3],
                [-0.85, 0.8],
                [-0.6, 1.25],
                [0.3, 1.2]
              ],
              0.06
            ),
            W,
            [s * 0.68, 0, 0],
            [0, s * 0.05, s * 0.05]
          );
          A3(p, cyl(0.27, 0.27, 0.22, 'x', 16), st, [s * 0.8, 1.12, -0.35]);
          A3(
            p,
            WEDGE(
              0.09,
              [
                [0.0, 1.0],
                [0.02, 1.3],
                [-1.5, 2.25],
                [-1.75, 2.24],
                [-0.6, 1.0]
              ],
              0.025
            ),
            K,
            [s * 0.88, 0, 0],
            [0, 0, s * -0.1]
          );
        }
        A3(
          p,
          WEDGE(
            0.2,
            [
              [1.05, 1.42],
              [0.32, 1.88],
              [-0.85, 1.86],
              [-0.85, 1.7],
              [0.3, 1.7]
            ],
            0.04
          ),
          K
        );
      }),
    /* 沈み単眼: 首がなく、装甲の屋根に守られた1つ目が片側に寄る */
    lamp: c =>
      cook(p => {
        const { blob, cyl, M, dk, st, rb } = RIG.X,
          W = M(c[0]),
          K = M(c[1]);
        A3(p, blob(2.2, 0.8, 2.0, { e: 0.5 }), dk, [0, 0.3, -0.1]);
        A3(p, blob(1.7, 0.8, 1.5, { e: 0.5 }), dk, [0, 0.85, 0]);
        A3(
          p,
          WEDGE(
            2.15,
            [
              [1.35, 1.18],
              [1.28, 1.4],
              [0.2, 1.72],
              [-1.2, 1.5],
              [-1.35, 0.85],
              [-1.0, 0.8],
              [0.2, 1.22]
            ],
            0.12
          ),
          W
        );
        for (const s of [-1, 1])
          A3(
            p,
            WEDGE(
              0.3,
              [
                [1.25, 1.2],
                [1.05, 0.45],
                [-0.2, 0.25],
                [-1.25, 0.6],
                [-1.2, 1.35],
                [0.2, 1.5]
              ],
              0.1
            ),
            K,
            [s * 1.08, 0, 0],
            [0, 0, s * 0.1]
          );
        A3(p, cyl(0.52, 0.56, 0.5, 'z', 24), st, [-0.32, 0.82, 0.82]);
        LENS(p, [-0.32, 0.82, 1.05], 0.31, c[2]);
        A3(p, blob(0.8, 0.1, 0.42), W, [-0.32, 1.2, 1.2], [0.15, 0, 0]);
        for (let i = 0; i < 3; i++) A3(p, blob(0.42, 0.08, 0.14, { b: 0.02 }), rb, [0.5, 0.62 + i * 0.17, 0.83]);
        A3(p, cyl(0.09, 0.09, 0.12, 'z', 10), { k: 'lit', c: c[2] }, [0.5, 1.14, 0.84]);
        A3(p, blob(0.5, 0.2, 0.7), K, [0.55, 1.62, -0.35], [-0.12, 0, 0]);
        A3(p, cyl(0.035, 0.045, 1.0, 'y', 6), st, [0.55, 2.1, -0.6], [-0.3, 0, 0]);
      }),
    /* アンテナ: 縦に並んだ2つ目の小さな頭に、細いアンテナと回る棒 */
    radar: c =>
      cook(p => {
        const { blob, cyl, M, dk, st, rb } = RIG.X,
          W = M(c[0]),
          K = M(c[1]),
          Y = -0.28;
        A3(p, cyl(0.7, 0.85, 0.4), dk, [0, 0.05, 0]);
        A3(
          p,
          WEDGE(
            1.25,
            [
              [1.25, 0.62 + Y],
              [1.2, 0.95 + Y],
              [0.55, 1.55 + Y],
              [-0.7, 1.62 + Y],
              [-1.25, 1.2 + Y],
              [-1.0, 0.45 + Y],
              [0.9, 0.42 + Y]
            ],
            0.16
          ),
          W
        );
        A3(
          p,
          WEDGE(
            0.7,
            [
              [1.34, 0.7 + Y],
              [1.3, 0.98 + Y],
              [0.66, 1.56 + Y],
              [0.5, 1.4 + Y],
              [1.0, 0.7 + Y]
            ],
            0.05
          ),
          rb
        );
        LENS(p, [-0.12, 1.12 + Y, 1.02], 0.23, c[2], [-0.7, 0, 0]);
        A3(p, cyl(0.075, 0.075, 0.1, 'z', 10), { k: 'lit', c: c[2] }, [0.2, 0.88 + Y, 1.3], [-0.4, 0, 0]);
        for (const s of [-1, 1]) {
          A3(
            p,
            WEDGE(
              0.24,
              [
                [0.75, 0.55 + Y],
                [0.4, 1.25 + Y],
                [-0.75, 1.35 + Y],
                [-1.0, 0.75 + Y],
                [-0.4, 0.4 + Y]
              ],
              0.08
            ),
            K,
            [s * 0.74, 0, 0],
            [0, 0, s * 0.06]
          );
          A3(p, cyl(0.2, 0.2, 0.2, 'x', 14), st, [s * 0.88, 1.0 + Y, -0.35]);
        }
        A3(p, cyl(0.024, 0.06, 2.7, 'y', 6), st, [1.0, 2.25 + Y, -0.75], [-0.3, 0, -0.1]);
        A3(p, cyl(0.1, 0.1, 0.34, 'y', 8), K, [0.93, 1.3 + Y, -0.46], [-0.3, 0, -0.1]);
        A3(p, cyl(0.024, 0.05, 1.4, 'y', 6), st, [-0.96, 1.65 + Y, -0.62], [-0.4, 0, 0.12]);
        A3(p, cyl(0.13, 0.17, 0.3, 'y', 12), st, [0, 1.72 + Y, -0.4]);
        spinG(p, 'y', 1.4, [0, 1.95 + Y, -0.4], g => {
          A3(
            g,
            WEDGE(
              1.7,
              [
                [0.16, -0.16],
                [0.06, 0.0],
                [0.16, 0.2],
                [0.05, 0.22],
                [-0.08, 0.0],
                [0.05, -0.18]
              ],
              0.02
            ),
            K
          );
          A3(g, cyl(0.03, 0.03, 0.45, 'z', 6), st, [0, 0, 0.25]);
          A3(g, blob(0.14, 0.14, 0.14), dk, [0, 0, 0.48]);
        });
      })
  };
  Object.assign(EXTRA.head, HEAD2);
  /* 各機体の背中。胴とは別の部品なので、どの胴にも付けられる */
  const BKS = [
      ['std', '冷却パック', '標準の背中。冷却板と燃料缶'],
      ['ace', '小型スラスター', 'エースの背中。小さくまとまった2基'],
      ['edge', '長尾翼', '疾刃の背中。後ろへ流れる長い翼'],
      ['lady', '主翼スラスター', '白磁の背中。折りたたんだ翼'],
      ['belle', '結び目スラスター', '鈴蘭の背中。大きな結び目の形'],
      ['raid', '魚雷形の加速器', '急襲の背中。太い加速器が2本'],
      ['saihyo', '錨の槍', '砕氷の背中。斜めに背負った長い錨'],
      ['proto', '整備アーム', '素骨の背中。折りたたんだ腕が2本'],
      ['patrol', '巻き上げ機', '現場番の背中。ワイヤーの巻き取り'],
      ['guard', '警備ブースター', 'ガードの背中。太い筒が2本'],
      ['drone', '発進台', 'ドローン機の背中。予備の1機つき'],
      ['grunt', '箱形ブースター', '重歩兵の背中。大きな箱と太い噴射口'],
      ['tsubaki', '細い背殻', '椿の背中。小さな噴射口が2つ'],
      ['todoro', '低音スピーカー', '轟の背中。丸いスピーカーと噴射口'],
      ['yoru', '忍びの外套', '夜釉の背中。足首まで垂れる5枚の板'],
      ['shinkai', '深海の噴射口', '深海の背中。大きな噴射口が2つ'],
      ['iwato', '岩戸の背負い箱', '岩戸の背中。丸めた幌と油缶'],
      ['tomosi', '回転灯', '灯火の背中。大きな丸い灯り'],
      ['kuwa', '発電機', '黒鍬の背中。放熱板と巻いた綱'],
      ['kou', '鋼凪の背負い箱', '鋼凪の背中。四角い箱と、2つの噴射口'],
      ['wari', '白黒スラスター', '割符の背中。左右で色が違う'],
      ['haya', '折りたたみの翼', '隼の背中。機首と翼を下げている(変形はしない)'],
      ['chief', '陣羽織', '将の背中。広がる3枚の板'],
      ['kishi', '板のマント', '騎士の背中。3枚の板と推進器'],
      ['diver', '気蓄器', '潜りの背中。空気のタンクと推進器'],
      ['heavy', '弾倉ドラム', '重装の背中。大きなドラムと4基の噴射口']
    ],
    bkOf = body => (BKS.some(q => q[0] === body) ? 'bk_' + body : 'none');
  const PARTS = {
    head: [
      { id: 'lady', n: '白磁ヘッド', hp: 5, en: 12, d: 'もろいが省エネ' },
      { id: 'drone', n: '偵察ヘッド', hp: 7, en: 8, d: '横に広いセンサー' },
      { id: 'ace', n: 'エースヘッド', hp: 9, en: 6, d: '双眼と、片側へ流れる刃アンテナ' },
      { id: 'grunt', n: '重歩兵ヘッド', hp: 15, en: -4, d: '胴に沈む低い兜。1つ目が横に動く' },
      { id: 'edge', n: '疾刃ヘッド', hp: 7, en: 8, d: '後ろへ流れる2枚の耳' },
      { id: 'patrol', n: '現場番ヘッド', hp: 12, en: 2, d: '頭の上に回転灯が1つ' },
      { id: 'chief', n: '将ヘッド', hp: 15, en: -4, d: '欠けた輪の前立て' },
      { id: 'proto', n: '素骨ヘッド', hp: 6, en: 10, d: 'カメラ1つと、半分だけの装甲' },
      { id: 'tsubaki', n: '椿ヘッド', hp: 6, en: 8, d: '節でつながった、長い一つ結び' },
      { id: 'yoru', n: '夜釉ヘッド', hp: 6, en: 6, d: '庇で目を隠した頭巾。目は1つ' },
      { id: 'shinkai', n: '深海ヘッド', hp: 10, en: 5, d: '低くかまえた、平たい頭' },
      { id: 'iwato', n: '岩戸ヘッド', hp: 12, en: 4, d: '平たい砲塔に、3つの小窓' },
      { id: 'tomosi', n: '灯火ヘッド', hp: 7, en: 8, d: '灯台のランプ' },
      { id: 'kuwa', n: '黒鍬ヘッド', hp: 9, en: 6, d: '頭の代わりの、観測の箱' },
      { id: 'kou', n: '鋼凪ヘッド', hp: 10, en: 5, d: '流れる頭に、箱のかぶと' },
      { id: 'todoro', n: '轟ヘッド', hp: 9, en: 5, d: '短い髪の形の殻と、横一本の目' },
      { id: 'wari', n: '割符ヘッド', hp: 9, en: 6, d: '真ん中で白と黒に分かれた頭' },
      { id: 'haya', n: '隼ヘッド', hp: 7, en: 8, d: '後ろへ流れる冠羽と、細い一本線の目' },
      { id: 'kishi', n: '騎士ヘッド', hp: 12, d: '面頬の付いた兜と羽根飾り' },
      { id: 'diver', n: '潜りヘッド', hp: 13, d: '丸窓から2つの目がのぞく丸い頭' },
      { id: 'belle', n: '鈴蘭ヘッド', hp: 8, en: 6, d: '花びらの帽子と、耳元の鈴' },
      { id: 'fast', n: '高速ヘッド', hp: 6, en: 8, d: '小さくとがった頭' },
      { id: 'raid', n: '急襲ヘッド', hp: 9, en: 4, d: '低く構えた、前に長い頭' },
      { id: 'saihyo', n: '砕氷ヘッド', hp: 12, d: '船首のように前へ張り出す頭' },
      { id: 'std', n: '標準ヘッド', hp: 10, en: 4, d: 'クセのない基本形' },
      { id: 'crt', n: '球眼ヘッド', hp: 6, en: 10, d: '球のカメラが埋まった頭。もろい' },
      { id: 'radar', n: 'アンテナヘッド', hp: 4, en: 14, d: '長いアンテナと回るレーダー。とてももろい' },
      { id: 'helm', n: '細面ヘッド', hp: 14, en: -3, d: '横一本の目と、流れる耳' },
      { id: 'guard', n: 'ガードヘッド', hp: 12, d: '装甲で囲った頭' },
      { id: 'lamp', n: '沈み単眼ヘッド', hp: 13, en: -1, d: '装甲に守られた一つ目' },
      { id: 'heavy', n: '重装ヘッド', hp: 16, en: -6, d: '分厚いが電気を食う' }
    ],
    body: [
      { id: 'fast', n: '高速コア', hp: 35, sp: 0.06, en: -10, d: '頭と一体の細い胴。上の頭は飾りになる' },
      { id: 'lady', n: '白磁コア', hp: 44, sp: 0.03, d: '細身で身軽' },
      { id: 'drone', n: '偵察コア', hp: 52, en: 12, d: '電池を多く積んだ現場向け' },
      { id: 'ace', n: 'エースコア', hp: 55, sp: 0.02, en: -4, d: '胸の排気口と腰の板。広い肩幅に細い腰' },
      { id: 'grunt', n: '重歩兵コア', hp: 78, sp: -0.07, en: 6, d: '動力パイプが回る樽の胴' },
      { id: 'edge', n: '疾刃コア', hp: 42, sp: 0.04, d: '舳先のような胸と、背中の長い翼' },
      { id: 'patrol', n: '現場番コア', hp: 62, sp: -0.01, en: 2, d: '大きな風防と保護枠' },
      { id: 'chief', n: '将コア', hp: 80, sp: -0.07, en: 4, d: '高い襟と、背に広がる3枚の板' },
      { id: 'proto', n: '素骨コア', hp: 46, sp: 0.02, en: 8, d: '炉がむき出し。装甲は右だけ' },
      { id: 'tsubaki', n: '椿コア', hp: 44, sp: 0.03, en: 4, d: '細くくびれた胴。腰から燕尾の装甲' },
      { id: 'yoru', n: '夜釉コア', hp: 43, sp: 0.03, en: 3, d: '襟を合わせた細い胴' },
      { id: 'shinkai', n: '深海コア', hp: 64, sp: -0.02, en: 6, d: '節のある腹と、肩まで覆う殻' },
      { id: 'iwato', n: '岩戸コア', hp: 70, sp: -0.03, d: '傾いた一枚の厚板' },
      { id: 'tomosi', n: '灯火コア', hp: 52, en: 6, d: '高い襟と、斜めの帯' },
      { id: 'kuwa', n: '黒鍬コア', hp: 66, sp: -0.02, en: 4, d: '横に長い箱の胴。大きなレンズ' },
      { id: 'kou', n: '鋼凪コア', hp: 64, sp: -0.02, en: 6, d: '細い腹と、四角い胸の装甲' },
      { id: 'todoro', n: '轟コア', hp: 54, sp: 0.01, d: '細身の胴に、胸の銀の合わせ' },
      { id: 'wari', n: '割符コア', hp: 55, d: '割れ目から芯の光がもれる胸' },
      { id: 'haya', n: '隼コア', hp: 47, sp: 0.03, en: 2, d: '鳥の胸骨のように張り出した胸' },
      { id: 'kishi', n: '騎士コア', hp: 70, sp: -0.02, en: 2, d: '稜線の立った胸当て' },
      { id: 'diver', n: '潜りコア', hp: 78, sp: -0.06, en: 4, d: '正面に丸窓が付いた、球の胴' },
      { id: 'belle', n: '鈴蘭コア', hp: 45, sp: 0.03, en: 2, d: '編み上げの胴着。背中に大きな結び目' },
      { id: 'raid', n: '急襲コア', hp: 52, sp: 0.02, d: '曲面でまとめた、前傾の胴' },
      { id: 'saihyo', n: '砕氷コア', hp: 68, sp: -0.02, d: '船首の形をした、分厚い胸' },
      { id: 'std', n: '標準コア', hp: 58, d: '迷ったらこれ' },
      { id: 'boil', n: 'ボイラーコア', hp: 60, sp: -0.04, en: 24, d: '蒸気で動く。エネルギーは一番多い' },
      { id: 'guard', n: 'ガードコア', hp: 68, sp: -0.04, d: '正面が硬い' },
      { id: 'quad', n: '四脚ディスク', hp: 76, sp: -0.03, d: '頭と腕がない円盤。メインとサブを同時に撃てる' },
      { id: 'box', n: 'コンテナコア', hp: 82, sp: -0.08, d: '荷物用の鉄の箱。四角くて頑丈' },
      { id: 'heavy', n: '重装コア', hp: 92, sp: -0.12, d: '圧倒的に硬いが、足が鈍る' }
    ],
    arms: [
      { id: 'fast', n: '高速アーム', hp: 8, sp: 0.03, d: '最軽量' },
      { id: 'lady', n: '白磁アーム', hp: 10, sp: 0.02, d: '細くて長い' },
      { id: 'ace', n: 'エースアーム', hp: 14, sp: 0.01, en: -4, d: '横へ張り出す大きな肩' },
      { id: 'grunt', n: '重歩兵アーム', hp: 24, sp: -0.05, d: '右肩は突進用の爪、左肩は盾' },
      { id: 'edge', n: '疾刃アーム', hp: 9, sp: 0.02, d: '3枚の羽根が重なる肩' },
      { id: 'patrol', n: '現場番アーム', hp: 14, d: '泥よけの形の肩' },
      { id: 'chief', n: '将アーム', hp: 22, sp: -0.04, d: '4段に重なる袖' },
      { id: 'proto', n: '素骨アーム', hp: 9, sp: 0.02, d: '左肩は枠だけ' },
      { id: 'tsubaki', n: '椿アーム', hp: 9, sp: 0.02, d: 'なで肩の細い腕' },
      { id: 'yoru', n: '夜釉アーム', hp: 9, sp: 0.02, d: '肩掛けをまとった細い腕' },
      { id: 'shinkai', n: '深海アーム', hp: 16, d: '節のある上腕と、光る前腕' },
      { id: 'iwato', n: '岩戸アーム', hp: 19, sp: -0.02, d: '左は盾の板、右は弾薬箱' },
      { id: 'tomosi', n: '灯火アーム', hp: 11, d: '細長い袖の腕' },
      { id: 'kuwa', n: '黒鍬アーム', hp: 17, d: '左腕に排土板。油圧がむき出し' },
      { id: 'kou', n: '鋼凪アーム', hp: 16, d: '大袖のような箱の肩' },
      { id: 'todoro', n: '轟アーム', hp: 13, d: '手首へ広がる袖' },
      { id: 'wari', n: '割符アーム', hp: 14, d: '左右で色が違う、しずく形の腕' },
      { id: 'haya', n: '隼アーム', hp: 11, sp: 0.02, d: 'しずく形の肩' },
      { id: 'kishi', n: '騎士アーム', hp: 18, sp: -0.01, d: '左右で形の違う肩当て' },
      { id: 'diver', n: '潜りアーム', hp: 19, sp: -0.03, d: '銃もつかめる4本の大爪' },
      { id: 'belle', n: '鈴蘭アーム', hp: 10, sp: 0.02, d: 'ふくらんだ袖と花の袖口' },
      { id: 'raid', n: '急襲アーム', hp: 13, sp: 0.01, d: '丸い肩と、砲を載せる太い前腕' },
      { id: 'saihyo', n: '砕氷アーム', hp: 18, sp: -0.02, d: '船体の曲面を写した、大きな肩' },
      { id: 'std', n: '標準アーム', hp: 13, d: '基本形' },
      { id: 'hydra', n: '油圧アーム', hp: 10, fp: 10, d: 'むき出しの油圧。力が強くて攻撃向き' },
      { id: 'drone', n: '偵察アーム', hp: 15, sp: -0.01, d: '大きな肩パーツ' },
      { id: 'guard', n: 'ガードアーム', hp: 18, sp: -0.02, d: '肩の装甲が厚い' },
      { id: 'plate', n: '大盾アーム', hp: 28, sp: -0.07, d: '肩に大きな装甲板' },
      { id: 'heavy', n: '重装アーム', hp: 23, sp: -0.04, d: '太くて長い、力仕事の腕' }
    ],
    legs: [
      { id: 'fast', n: '高速レッグ', hp: 14, v: 1.25, up: 1, d: '最速の逆関節。もろい' },
      { id: 'lady', n: '白磁レッグ', hp: 18, v: 1.12, up: 1.1, d: '大股で走る。よく跳ぶ' },
      { id: 'ace', n: 'エースレッグ', hp: 21, v: 1.06, up: 1.05, d: 'すそが広がる長い脚。バランス型' },
      { id: 'grunt', n: '重歩兵レッグ', hp: 35, v: 0.88, up: 0.95, d: '丸太のような脚に補助スラスター' },
      { id: 'edge', n: '疾刃レッグ', hp: 16, v: 1.12, up: 1.08, d: 'ふくらはぎに刃の細い脚' },
      { id: 'patrol', n: '現場番レッグ', hp: 25, v: 0.99, up: 1, d: '作業靴と道具箱' },
      { id: 'chief', n: '将レッグ', hp: 34, v: 0.9, up: 0.95, d: '長い草摺りつき' },
      { id: 'proto', n: '素骨レッグ', hp: 17, v: 1.08, up: 1.06, d: '太い内部フレームの脚' },
      { id: 'tsubaki', n: '椿レッグ', hp: 18, v: 1.08, up: 1.1, d: 'かかとの高い、長い脚' },
      { id: 'yoru', n: '夜釉レッグ', hp: 18, v: 1.09, up: 1.08, d: 'つま先のとがった、静かな脚' },
      { id: 'shinkai', n: '深海レッグ', hp: 28, v: 0.97, up: 1.0, d: '3本の爪で踏ん張る脚' },
      { id: 'iwato', n: '岩戸レッグ', hp: 32, v: 0.93, up: 0.96, d: '予備の履板をつけた太い脚' },
      { id: 'tomosi', n: '灯火レッグ', hp: 20, v: 1.05, up: 1.05, d: '長い裾と長い脚' },
      { id: 'kuwa', n: '黒鍬レッグ', hp: 28, v: 0.97, up: 1.0, d: '爪の足と、むき出しの油圧' },
      { id: 'kou', n: '鋼凪レッグ', hp: 28, v: 0.97, up: 1.0, d: '箱のすねと、流れる膝' },
      { id: 'todoro', n: '轟レッグ', hp: 23, v: 1.02, up: 1.05, d: '裾の光る、広がったすね' },
      { id: 'wari', n: '割符レッグ', hp: 24, v: 1.0, up: 1.02, d: '左右で色が違う、舳先形のすね' },
      { id: 'haya', n: '隼レッグ', hp: 18, v: 1.08, up: 1.1, d: 'ふくらはぎに大きな推進器' },
      { id: 'kishi', n: '騎士レッグ', hp: 28, v: 0.97, up: 1, d: '翼つきの膝当てと鉄靴' },
      { id: 'diver', n: '潜りレッグ', hp: 32, v: 0.9, up: 0.96, d: '球をつないだ脚と、重い鉛の靴' },
      { id: 'belle', n: '鈴蘭レッグ', hp: 19, v: 1.06, up: 1.08, d: '花を伏せた形の裾と、小さな猫足' },
      { id: 'raid', n: '急襲レッグ', hp: 21, v: 1.04, up: 1.05, d: '曲面の装甲で包んだ脚' },
      { id: 'saihyo', n: '砕氷レッグ', hp: 28, v: 0.96, up: 1, d: '氷を踏み割る重い脚' },
      { id: 'std', n: '標準レッグ', hp: 23, v: 1, up: 1, d: '基本形' },
      { id: 'drone', n: '偵察レッグ', hp: 26, v: 0.95, up: 1, d: 'どっしり歩く' },
      { id: 'guard', n: 'ガードレッグ', hp: 30, v: 0.9, up: 0.95, d: '幅広で安定' },
      { id: 'quad', n: '四脚', hp: 34, v: 1.15, up: 0.55, d: '速くて硬いが、ほとんど飛べない' },
      { id: 'hover', n: 'ホバー', hp: 16, v: 1.2, up: 0.8, en: -8, d: '浮いて滑る。足音がしない' },
      { id: 'track', n: 'キャタピラ', hp: 46, v: 0.86, up: 0.35, en: 10, d: '一番硬い足回り。空は苦手' },
      { id: 'heavy', n: '重装レッグ', hp: 40, v: 0.82, up: 0.75, d: '硬くて遅い、歩く要塞' }
    ],
    back: [
      { id: 'none', n: 'なし', d: '何も背負わない。一番身軽' },
      ...BKS.map(([k, n, d]) => ({ id: 'bk_' + k, n, d })),
      { id: 'tank', n: '予備タンク', en: 35, sp: -0.04, d: '長くダッシュできるが、少し重い' },
      { id: 'boost', n: '大型ブースター', sp: 0.08, up: 0.25, en: -25, d: '速くて高く飛べるが、すぐ息切れする' },
      { id: 'plate', n: '背面装甲', hp: 22, sp: -0.06, d: '背後からの奇襲に強い' },
      { id: 'cape', n: '装甲マント', hp: 12, sp: -0.02, d: '鉄板をつないだマント。見た目重視' },
      { id: 'hilt', n: '剣差しバックパック', up: 0.12, sp: 0.02, en: -4, d: '剣の柄が2本と、太い噴射口' },
      { id: 'fin', n: '可変スラスター', sp: 0.06, up: 0.28, en: -20, d: 'ダッシュで4枚の羽が開いて火を吹く' },
      { id: 'wing', n: 'ウイング', up: 0.35, hp: -6, d: '高く飛べるが、当たりやすい' },
      { id: 'dome', n: '大型レドーム', en: 22, hp: -4, d: '頭の上で回る円盤レーダー' }
    ],
    right: [],
    left: [],
    shoulder: [
      { id: 'none', n: 'なし', d: '何も載せない。一番身軽' },
      { id: 'drone', n: '自爆ドローン', fp: 30, sp: -0.02, en: -5, d: '飛ばして突っ込ませる' },
      { id: 'swarm', n: 'ミサイルポッド', fp: 40, sp: -0.04, d: '真上へ打ち上げる追尾弾' },
      { id: 'bazooka', n: 'バズーカ', fp: 45, sp: -0.05, d: '着弾で爆発' },
      { id: 'mortar', n: '迫撃砲', fp: 42, sp: -0.03, en: -6, d: '山なりに撃って、壁の裏を狙う' },
      { id: 'cannon', n: '連装機関砲', fp: 55, sp: -0.08, d: '2門で撃ちまくる' },
      { id: 'twin', n: '両肩キャノン', fp: 52, sp: -0.07, d: '左右の肩から大きな弾を1発ずつ' },
      { id: 'charge', n: 'チャージ砲', fp: 50, sp: -0.05, en: -12, d: '溜めて壁を貫くビーム' }
    ]
  };
  const HAND = [
    { id: 'none', n: 'なし', d: '持たない。一番身軽' },
    { id: 'pistol', n: 'ピストル', fp: 35, d: '軽い。1発が重め' },
    { id: 'blade', n: 'ブレード', fp: 40, d: '軽い。踏み込んで斬る' },
    { id: 'saber', n: '光の剣', fp: 48, sp: -0.01, en: -6, d: '軽くて長い光の刃。4連撃' },
    { id: 'uzi', n: 'ウージー', fp: 45, sp: -0.01, d: '近距離でばらまく' },
    { id: 'revolver', n: 'リボルバー', fp: 55, sp: -0.02, d: '近距離で1発45' },
    { id: 'shotgun', n: 'ショットガン', fp: 58, sp: -0.03, d: '近くで当てると押し返す' },
    { id: 'rifle', n: 'ライフル', fp: 60, sp: -0.03, d: '素直に当たる連射銃' },
    { id: 'smg', n: 'サブマシンガン', fp: 52, sp: -0.01, d: '走り撃ちでまとまる' },
    { id: 'burst', n: '3点バースト', fp: 60, sp: -0.03, d: '3発当てると追加ダメージ' },
    { id: 'dmr', n: '狙撃ライフル', fp: 62, sp: -0.04, d: '続けて当てるほど強い' },
    { id: 'lmg', n: '軽機関銃', fp: 70, sp: -0.07, d: '100発。止まって撃つと強い' },
    { id: 'auto', n: 'オートショットガン', fp: 64, sp: -0.05, d: '撃ち続けると速くなる散弾' },
    { id: 'beam', n: 'ビームライフル', fp: 62, sp: -0.03, en: -6, d: 'ほぼ一瞬で届く。熱に注意' },
    { id: 'gat', n: 'ハンドガトリング', fp: 74, sp: -0.08, d: '回りきると毎秒20発' },
    { id: 'coil', n: '電磁機銃', fp: 64, sp: -0.04, en: -6, d: '撃ち続けるほど威力が上がる' },
    { id: 'needle', n: 'ニードルガン', fp: 52, sp: -0.02, d: '8本刺さると破裂する針' },
    { id: 'arc', n: 'アーク放電銃', fp: 56, sp: -0.03, en: -4, d: '近くの相手に勝手につながる電撃' },
    { id: 'mega', n: '大型ビームライフル', fp: 72, sp: -0.06, en: -8, d: '長押しで溜めて、離すと太い一発' },
    { id: 'flamer', n: '火炎放射器', fp: 56, sp: -0.03, d: '近くを燃やし続ける' },
    { id: 'launcher', n: 'グレネード銃', fp: 60, sp: -0.04, d: '弾が弾んで爆発する' },
    { id: 'katana', n: '大太刀', fp: 52, sp: -0.03, d: '間合いの広い、重い2連撃' },
    { id: 'spear', n: '槍', fp: 48, sp: -0.02, d: '遠くから一直線に突く' },
    { id: 'saw', n: 'チェーンソー', fp: 60, sp: -0.05, d: '押し続けて削る。盾に強い' },
    { id: 'knuckle', n: 'ナックル', fp: 38, d: '一番速い5連撃' },
    { id: 'drill', n: 'ドリル', fp: 64, sp: -0.05, d: '押し当てて削り続ける' },
    { id: 'hammer', n: 'チェーンハンマー', fp: 62, sp: -0.04, d: '鉄球を投げつける' },
    { id: 'sniper', n: 'スナイパー', fp: 65, sp: -0.05, d: '覗いて撃つ一撃' },
    { id: 'pile', n: 'パイルバンカー', fp: 70, sp: -0.06, d: '最大溜めで一撃必殺' },
    { id: 'mini', n: 'ミニガン', fp: 90, sp: -0.12, d: '毎秒20発の弾幕。とにかく重い' }
  ];
  /* 手で振る・腕につける物は、腕のない円盤では使えない */
  const CUTS = ['blade', 'saber', 'drill', 'katana', 'spear', 'saw', 'knuckle'],
    ARM = [...CUTS, 'hammer', 'pile', 'shield'],
    noArm = (k, id, p = cur.p) => p.body === 'quad' && (k === 'right' || k === 'left') && ARM.includes(id);
  function fix(p) {
    const o = [];
    for (const [k, id] of [
      ['right', 'rifle'],
      ['left', 'uzi']
    ])
      if (noArm(k, p[k], p)) {
        o.push(part(k, p[k]).n);
        p[k] = id;
      }
    return o;
  }
  PARTS.right = HAND;
  PARTS.left = [
    ...HAND.slice(0, 4),
    { id: 'shield', n: '盾', sp: -0.04, d: '左腕につけたまま銃を撃てる' },
    ...HAND.slice(4)
  ];
  const SLOTS = [
    ['head', '頭'],
    ['body', '胴'],
    ['arms', '腕'],
    ['legs', '脚'],
    ['back', '背中'],
    ['right', 'メイン'],
    ['left', 'サブ'],
    ['shoulder', '肩武器'],
    ['paint', '塗装'],
    ['look', '見た目']
  ];
  const PRESET = [
    {
      name: '翠刃',
      p: {
        head: 'ace',
        body: 'ace',
        arms: 'ace',
        legs: 'ace',
        back: 'fin',
        right: 'mega',
        left: 'saber',
        shoulder: 'none'
      },
      c: ['#d8cfba', '#2f807a', '#ffe07a'],
      pt: 'plain'
    },
    {
      name: '鉄兵',
      p: {
        head: 'grunt',
        body: 'grunt',
        arms: 'grunt',
        legs: 'grunt',
        back: 'hilt',
        right: 'lmg',
        left: 'saber',
        shoulder: 'twin'
      },
      c: ['#a9553a', '#2b2f36', '#8dffb0'],
      pt: 'worn'
    },
    {
      name: '現場監督',
      p: {
        head: 'drone',
        body: 'std',
        arms: 'drone',
        legs: 'std',
        back: 'tank',
        right: 'rifle',
        left: 'shield',
        shoulder: 'none'
      },
      c: ['#e3dccb', '#d98a24', '#ffd24a'],
      pt: 'plain'
    },
    {
      name: '鉄の城',
      p: {
        head: 'heavy',
        body: 'heavy',
        arms: 'heavy',
        legs: 'heavy',
        back: 'none',
        right: 'uzi',
        left: 'pistol',
        shoulder: 'none'
      },
      c: ['#5d6b4a', '#39402f', '#ff6a3c'],
      pt: 'worn'
    },
    {
      name: '白鷺',
      p: {
        head: 'lady',
        body: 'lady',
        arms: 'lady',
        legs: 'fast',
        back: 'boost',
        right: 'blade',
        left: 'revolver',
        shoulder: 'none'
      },
      c: ['#f2f0ea', '#27406e', '#7fe8ff'],
      pt: 'plain'
    },
    {
      name: '砲台グモ',
      p: {
        head: 'std',
        body: 'quad',
        arms: 'fast',
        legs: 'quad',
        back: 'tank',
        right: 'sniper',
        left: 'uzi',
        shoulder: 'none'
      },
      c: ['#a9553a', '#2f3036', '#ffe07a'],
      pt: 'line'
    }
  ];
  const MAIN = [
      '#f2f0ea',
      '#d8cfba',
      '#a9b0b4',
      '#5a6068',
      '#2b2f36',
      '#7a2f2c',
      '#c4452f',
      '#d98a24',
      '#e3bd3c',
      '#5d6b4a',
      '#2f807a',
      '#27406e',
      '#5b4b86',
      '#c77a98'
    ],
    EYES = ['#7ff5ff', '#8dffb0', '#ffe07a', '#ff8a3c', '#ff4a3a', '#ff7ad0', '#b79cff', '#ffffff'],
    PATS = [
      ['plain', '無地'],
      ['camo', '都市迷彩'],
      ['line', 'ライン'],
      ['worn', '使い古し']
    ];

  const NOPE = {
      head: '四脚ディスクは頭と一体。別の胴にすると選べる',
      arms: '四脚ディスクには腕がつかない。武器は円盤の上に載る'
    },
    off = (k, p = cur.p) => p.body === 'quad' && k in NOPE;
  const part = (k, id = cur.p[k]) => PARTS[k].find(q => q.id === id);
  function stats(p) {
    const L = SLOTS.slice(0, 8)
        .filter(([k]) => !off(k, p))
        .map(([k]) => part(k, p[k])),
      sum = f => L.reduce((a, q) => a + (q[f] || 0), 0),
      leg = part('legs', p.legs);
    return {
      hp: Math.round(sum('hp') * 1.25),
      sp: +(leg.v + sum('sp')).toFixed(2),
      up: +(leg.up + (part('back', p.back).up || 0)).toFixed(2),
      en: 100 + sum('en'),
      fp: sum('fp')
    };
  }
  const ROWS = [
    ['hp', '耐久', 262, v => v],
    ['sp', '速さ', 1.45, v => '×' + v.toFixed(2)],
    ['up', '上昇', 1.4, v => '×' + v.toFixed(2)],
    ['en', 'エネルギー', 150, v => v + '%'],
    ['fp', '火力', 210, v => v]
  ];

  const patTex = f => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    f(c.getContext('2d'));
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const base = X.mats.paint.map.image,
    mk = map => {
      const m = X.mats.paint.clone();
      m.map = map;
      return m;
    };
  const paints = {
    plain: X.mats.paint,
    camo: mk(
      patTex(g => {
        g.drawImage(base, 0, 0, 512, 512);
        const B = 32;
        for (const [c, n, z] of [
          ['rgba(40,46,54,.30)', 46, 5],
          ['rgba(20,24,30,.42)', 34, 4],
          ['rgba(255,255,255,.34)', 26, 4]
        ]) {
          g.fillStyle = c;
          for (let i = 0; i < n; i++) {
            let x = ((rnd() * 16) | 0) * B,
              y = ((rnd() * 16) | 0) * B;
            for (let k = 0; k < z; k++) {
              g.fillRect(x, y, B * (1 + ((rnd() * 2) | 0)), B);
              x = (x + (((rnd() * 3) | 0) - 1) * B + 512) % 512;
              y = (y + B) % 512;
            }
          }
        }
      })
    ),
    line: mk(
      patTex(g => {
        g.drawImage(base, 0, 0, 512, 512);
        g.fillStyle = 'rgba(24,28,34,.72)';
        for (let i = -2; i < 4; i++) {
          g.save();
          g.translate(i * 256, 0);
          g.transform(1, 0, -0.5, 1, 0, 0);
          g.fillRect(120, 0, 46, 512);
          g.fillRect(182, 0, 14, 512);
          g.restore();
        }
      })
    ),
    worn: mk(
      patTex(g => {
        g.drawImage(base, 0, 0, 512, 512);
        for (let i = 0; i < 120; i++) {
          const x = rnd() * 512,
            y = rnd() * 512,
            l = 20 + rnd() * 110,
            q = g.createLinearGradient(0, y, 0, y + l);
          q.addColorStop(0, 'rgba(74,44,26,.5)');
          q.addColorStop(1, 'rgba(74,44,26,0)');
          g.fillStyle = q;
          g.fillRect(x, y, 2 + rnd() * 8, l);
        }
        for (let i = 0; i < 150; i++) {
          g.fillStyle = rnd() < 0.6 ? 'rgba(52,48,46,.62)' : 'rgba(120,74,48,.55)';
          g.beginPath();
          let x = rnd() * 512,
            y = rnd() * 512;
          g.moveTo(x, y);
          for (let k = 0; k < 5; k++) g.lineTo(x + (rnd() - 0.5) * 26, y + (rnd() - 0.5) * 18);
          g.fill();
        }
      })
    )
  };
  const ALT = {
    std: 2,
    fast: 3,
    heavy: 2,
    lady: 2,
    guard: 4,
    quad: 4,
    drone: 4,
    ace: 2,
    grunt: 2,
    edge: 2,
    patrol: 2,
    chief: 2,
    proto: 2,
    diver: 2,
    belle: 2,
    raid: 3,
    saihyo: 4,
    kishi: 3,
    haya: 3,
    wari: 3,
    tsubaki: 3,
    yoru: 3,
    shinkai: 3,
    kou: 3,
    iwato: 3,
    tomosi: 3,
    kuwa: 3,
    todoro: 3
  };
  const own = (k, id) => EXTRA[k] && EXTRA[k][id];
  function made(kind, c, eye) {
    if (RIDE[kind]) return RIDE[kind](c);
    if (!RIGX.PAL[kind]) kind = 'std';
    RIGX.on = 1;
    try {
      const [a, b] = c;
      RIGX.PAL[kind][2] = [a, b, b, a].slice(0, ALT[kind]);
      return RIG.build(kind, 2, eye);
    } finally {
      RIGX.on = 0;
    }
  }
  const free = o =>
    o &&
    o.traverse(q => {
      /* 手持ち武器の形は使い回すので捨てない(捨てると、次に組んだ機体の銃が消える) */
      if (q.geometry && !q.geometry.userData.keep) q.geometry.dispose();
    });
  const box = o => {
    const b = new T.Box3().setFromObject(o, true);
    return b;
  };
  /* 武器は銃口が -y。腕も手首が -y なので、そのまま沿わせて固定する */
  let GUNS = null,
    GC = '',
    MINI = null;
  function guns(c) {
    const k = c[0] + c[1];
    RIGX.gc = [c[0], c[1]];
    if (!MINI) {
      MINI = RIG.mini();
      for (const o of [MINI.a, MINI.b]) o.traverse(q => q.geometry && (q.geometry.userData.keep = 1));
    }
    if (k === GC) return;
    GC = k;
    GUNS = RIG.arms(0);
    for (const q in GUNS) GUNS[q].traverse(o => o.geometry && (o.geometry.userData.keep = 1));
    SPK = GUNS.pile.userData.x;
    SPI = [SPK.sp, ...SPK.fl].map(o => GUNS.pile.children.indexOf(o));
    GUNS.pile.userData = {};
  }
  let SPK, SPI;
  function weapon(id, held) {
    const g = new T.Group(),
      l = [],
      p = (ge, m, x, y, z, rx = 0) =>
        l.push([{ geometry: ge, material: m }, new T.Matrix4().makeRotationX(rx).setPosition(x, y, z)]);
    if (EXTRA.gun[id]) return EXTRA.gun[id]();
    if (id === 'saber') {
      p(cyl(0.27, 0.3, 2.3, 'y', 12), M(cur.c[0]), 0, -0.1, 0);
      for (const y of [-0.5, -0.05, 0.4]) p(cyl(0.35, 0.35, 0.15, 'y', 12), dk, 0, y, 0);
      p(cyl(0.36, 0.3, 0.35, 'y', 12), st, 0, -1.3, 0);
      bake(g, l, []);
      if (held) {
        const b = new T.Group();
        b.position.y = -1.45;
        b.userData.beam = 1;
        const a = new T.Mesh(
            cyl(0.2, 0.13, 10.4, 'y', 10).translate(0, -5.2, 0),
            new T.MeshBasicMaterial({ color: '#ffffff' })
          ),
          h = new T.Mesh(cyl(0.46, 0.3, 10.9, 'y', 10).translate(0, -5.3, 0), addM(cur.c[2], 0.55)),
          w = new T.Mesh(cyl(0.85, 0.55, 11.4, 'y', 10).translate(0, -5.4, 0), addM(cur.c[2], 0.2));
        b.add(a, h, w);
        g.add(b);
      }
      return g;
    }
    if (id === 'mini') {
      const a = MINI.a.clone(),
        b = MINI.b.clone();
      b.position.y = -1.5;
      b.userData.br = 1;
      g.add(a, b);
      return g;
    }
    if (id === 'shield') {
      p(blob(4.6, 8.6, 0.5, { e: 0.6, bot: 0.7 }), M(cur.c[0]), 0, 0, 0);
      p(blob(3.0, 6.4, 0.4, { e: 0.6, bot: 0.7 }), M(cur.c[1]), 0, 0.1, 0.36);
      p(blob(4.9, 0.7, 0.7), dk, 0, 2.9, 0.05);
      p(blob(0.5, 5.5, 0.3), M(cur.c[0]), 0, 0.1, 0.6);
      for (const s of [-1, 1]) for (const y of [-2.4, 2.0]) p(cyl(0.22, 0.22, 0.3, 'z', 8), st, s * 1.7, y, 0.35);
      bake(g, l, []);
      return g;
    }
    if (id === 'blade') {
      g.add(GUNS.hilt.clone());
      p(blob(0.34, 10, 1.5, { b: 0.12, bot: 0.45, sh: 0.2 }), ch, 0, -6.4, 0);
      p(blob(0.16, 9.2, 0.3, { b: 0.05 }), { k: 'lit', c: cur.c[2] }, 0, -6.2, -0.78);
      bake(g, l, []);
      return g;
    }
    if (id === 'hammer') {
      g.add(GUNS.hammer.clone());
      if (held) return g;
      const i = GUNS.iron.clone();
      i.scale.setScalar(0.46);
      i.position.y = -5.6;
      g.add(i);
      for (let k = 0; k < 3; k++)
        p(new T.TorusGeometry(0.34, 0.12, 6, 12).rotateY(k % 2 ? PI / 2 : 0), st, 0, -3.3 - k * 0.55, 0);
      bake(g, l, []);
      return g;
    }
    if (id === 'swarm') {
      p(blob(3.6, 2.9, 3.6), M(cur.c[0]), 0, 0, 0);
      p(blob(3.7, 0.5, 3.7), M(cur.c[1]), 0, -0.9, 0);
      for (let i = 0; i < 9; i++) {
        const x = ((i % 3) - 1) * 1.02,
          z = (((i / 3) | 0) - 1) * 1.02;
        p(cyl(0.42, 0.42, 0.3, 'y', 14), rb, x, 1.5, z);
        p(cyl(0.05, 0.3, 0.7, 'y', 10), M('#c4452f', 0, 0, false), x, 1.45, z);
      }
      bake(g, l, []);
      return g;
    }
    g.add(GUNS[id].clone());
    return g;
  }
  /* 胴の背面の位置(背中の部品を除いて測る) */
  function rearZ(list, ref, sh) {
    const v = V(),
      M4 = new T.Matrix4();
    ref.updateWorldMatrix(true, true);
    const inv = ref.matrixWorld.clone().invert();
    let z = 0.6;
    for (const o of list)
      o.traverse(q => {
        if (!q.isMesh || q.material.transparent || !q.geometry.attributes.position) return;
        const g = q.geometry.attributes.position;
        M4.multiplyMatrices(inv, q.matrixWorld);
        for (let i = 0; i < g.count; i++) {
          v.fromBufferAttribute(g, i).applyMatrix4(M4);
          if (Math.abs(v.x) < 1.5 && v.y > sh - 3.2 && v.y < sh + 0.1) z = Math.max(z, v.z);
        }
      });
    return z;
  }
  const bare = q => q.torso.children.filter(o => ![q.head, q.bk, q.aL.u, q.aR.u].includes(o));
  function backUnit(id, col = cur.c) {
    if (id.startsWith('bk_')) {
      const q = made(id.slice(3), [col[0], col[1]], col[2]),
        sh = q.aR.u.position.y,
        g = new T.Group();
      q.bk.position.set(0, 1.6 - sh, 0.7 - rearZ(bare(q), q.torso, sh));
      g.add(q.bk);
      g.userData.raw = q;
      return g;
    }
    if (EXTRA.back[id]) return EXTRA.back[id](col);
    const g = new T.Group(),
      l = [],
      p = (ge, m, x, y, z, rx = 0) =>
        l.push([{ geometry: ge, material: m }, new T.Matrix4().makeRotationX(rx).setPosition(x, y, z)]),
      A = M(col[0]),
      B = M(col[1]);
    if (id === 'tank') {
      for (const s of [-1, 1]) {
        p(cyl(1.05, 1.05, 4.6, 'y', 18), A, s * 1.2, 0, 1.0);
        p(cyl(0.7, 1.0, 0.6, 'y', 18), dk, s * 1.2, 2.55, 1.0);
        p(cyl(1.0, 0.6, 0.6, 'y', 18), dk, s * 1.2, -2.55, 1.0);
        for (const y of [-1.2, 1.2]) p(cyl(1.12, 1.12, 0.3, 'y', 18), B, s * 1.2, y, 1.0);
      }
      p(blob(2.2, 2.2, 0.9), dk, 0, 0, 0.2);
    }
    if (id === 'boost') {
      p(blob(2.6, 3.2, 1.6), dk, 0, 0.2, 0.5);
      for (const s of [-1, 1]) {
        p(blob(1.9, 4.4, 2.4, { e: 0.6, bot: 0.8 }), A, s * 1.9, 0.4, 1.3);
        p(blob(2.0, 0.9, 2.5), B, s * 1.9, 1.9, 1.3);
        p(cyl(0.8, 1.1, 1.6, 'y', 18), st, s * 1.9, -2.4, 1.3);
        p(cyl(0.9, 0.9, 0.1, 'y', 18), { k: 'lit', c: '#ffb060' }, s * 1.9, -3.18, 1.3);
        p(blob(0.35, 3.4, 2.6, { sh: -0.8 }), B, s * 3.1, 1.2, 1.9);
      }
    }
    if (id === 'plate') {
      p(blob(5.2, 5.6, 0.8, { e: 0.6, bot: 0.8 }), A, 0, 0.2, 1.0);
      p(blob(3.6, 3.6, 0.6, { e: 0.6, bot: 0.8 }), B, 0, 0.3, 1.6);
      for (const s of [-1, 1]) {
        p(blob(1.6, 4.6, 0.6, { e: 0.6 }), A, s * 3.0, 0.1, 0.6);
        for (const y of [-1.7, 2.0]) p(cyl(0.24, 0.24, 0.4, 'z', 8), st, s * 2.0, y, 1.5);
      }
      p(blob(2, 2, 1), dk, 0, 0, 0.3);
    }
    if (id === 'boost')
      for (const s of [-1, 1]) {
        const f = flame(0.95);
        f.position.set(s * 1.9, -3.2, 1.3);
        g.add(f);
      }
    bake(g, l, []);
    return g;
  }
  const inner = (rig, q) => {
    rig.hips.updateWorldMatrix(true, true);
    let m = 1e9;
    const v = V();
    rig[q].u.traverse(o => {
      if (!o.isMesh) return;
      const a = o.geometry.attributes.position;
      for (let i = 0; i < a.count; i += 3) {
        v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
        m = Math.min(m, Math.abs(v.x));
      }
    });
    return m;
  };
  let bot = null;
  function assemble(p, c, pt, x = LOOKS.NONE) {
    const o = cur;
    cur = { p, c, pt };
    try {
      return assemble0(p, c, pt, x);
    } finally {
      cur = o;
      RIGX.gc = null;
      RIGX.nobox = false;
    }
  }
  function assemble0(p, c, pt, x) {
    guns(c);
    RIGX.nobox = p.shoulder !== 'swarm';
    const cs = i => (x.c[i] ? [x.c[i][0], x.c[i][1], c[2]] : c),
      same = (i, j) => String(x.c[i]) === String(x.c[j]),
      kindOf = i => (i ? p.arms : x.al || p.arms),
      L = made(p.legs, cs(3), c[2]),
      B = made(p.body, cs(1), c[2]),
      H = p.head === p.body && same(0, 1) ? B : made(p.head, cs(0), c[2]),
      A0 = p.arms === p.body && same(1, 2) ? B : made(p.arms, cs(2), c[2]),
      Z = x.al && x.al !== p.arms && p.body !== 'quad' ? made(x.al, cs(2), c[2]) : null,
      raws = [...new Set([L, B, H, A0, ...(Z ? [Z] : [])])],
      ofArm = (q, a) => [a.u, a.f].includes(q.nA) || [a.u, a.f].includes(q.nE),
      /* 左腕だけ別の種類にする時は、左右を1組の腕としてまとめ直す */
      A = Z
        ? {
            ...A0,
            aL: Z.aL,
            hv: { L: Z.hv.L, R: A0.hv.R },
            hand: Z.hand,
            fing: Z.fing,
            hands: { L: Z.hands.L, R: A0.hands.R },
            pist: [...A0.pist.filter(q => ofArm(q, A0.aR)), ...Z.pist.filter(q => ofArm(q, Z.aL))]
          }
        : A0;
    RIGX.nobox = false;
    const root = new T.Group(),
      hips = L.hips,
      torso = L.torso;
    /* 素骨の腰と胴をつなぐ油圧は、どの脚と組んでも残す */
    const waist =
      p.body === 'proto' && !L.quad && !L.custom ? B.pist.filter(q => q.nA === B.torso && q.nE === B.hips) : [];
    for (const r of new Set([...raws, A])) {
      for (const q of r.pist)
        if ([r.torso].includes(q.nA) || [r.torso].includes(q.nE)) {
          q.t.removeFromParent();
          q.d.removeFromParent();
        }
      r.pist = r.pist.filter(q => q.nA !== r.torso && q.nE !== r.torso);
    }
    const shB = [B.aL.u.position.clone(), B.aR.u.position.clone()],
      inB = inner(B, 'aR'),
      inA = [inner(Z || A0, 'aL'), inner(A0, 'aR')],
      bodyY = B.torso.position.y,
      headAt = B.head.position.clone(),
      bw = B.torso.position.z;
    /* 砕氷の船首の盾は、C の突進に使う物なので付けない */
    if (B.drop && B.drop.S && !B.drop.WL) B.drop.S.removeFromParent();
    let T0 = [...B.torso.children].filter(o => o !== B.head && o !== B.aL.u && o !== B.aR.u && (o !== B.bk || !B.bk)),
      hk = [...H.head.children];
    if (own('body', p.body)) {
      T0 = [own('body', p.body)(cs(1), shB[1].y, Math.abs(shB[1].x))];
      headAt.y = shB[1].y + 1.9 + (p.body === 'boil' ? 1.25 : 0);
      headAt.z = 0;
    }
    if (own('head', p.head)) {
      hk = [own('head', p.head)(cs(0))];
    } else if (own('body', p.body)) headAt.y -= 0.1;
    [A.aL, A.aR].forEach((a, i) => {
      const w = own('arms', kindOf(i));
      if (!w) return;
      const f = w(cs(2), a.f.position.length(), (i ? A.hv.R : A.hv.L).length()),
        s = i ? 1 : -1;
      for (const o of [...a.u.children]) if (o !== a.f) o.removeFromParent();
      for (const o of [...a.f.children]) o.removeFromParent();
      a.u.add(f[0](s));
      a.f.add(f[1](s));
      A.pist = A.pist.filter(q => !ofArm(q, a));
    });
    /* 胴の大きさ。肩と首の位置も一緒に動かす */
    if (x.s[1] !== 1 && p.body !== 'quad') {
      const k = x.s[1];
      for (const o of T0) {
        o.position.multiplyScalar(k);
        o.scale.multiplyScalar(k);
      }
      for (const q of shB) q.multiplyScalar(k);
      headAt.multiplyScalar(k);
      for (const q of waist) {
        q.A.multiplyScalar(k);
        q.t.position.multiplyScalar(k);
      }
    }
    for (const o of [...torso.children]) o.removeFromParent();
    for (const o of T0) torso.add(o);
    for (const q of waist) {
      torso.add(q.t);
      hips.add(q.d);
      q.nA = torso;
      q.nE = hips;
    }
    torso.position.set(0, bodyY, bw);
    /* 四脚の胴か脚を使う時: 腰の上面と胴の下面を測って、すき間なく載せる。間は旋回台でつなぐ */
    if (L.quad || L.custom || p.body === 'quad') {
      const v = V(),
        ext = (list, ref, r, up) => {
          ref.updateWorldMatrix(true, true);
          const inv = ref.matrixWorld.clone().invert();
          let m = up ? -1e9 : 1e9;
          for (const o of list)
            o.traverse(q => {
              if (!q.isMesh || q.material.transparent) return;
              const g = q.geometry.attributes.position,
                M4 = inv.clone().multiply(q.matrixWorld);
              for (let i = 0; i < g.count; i++) {
                v.fromBufferAttribute(g, i).applyMatrix4(M4);
                if (Math.hypot(v.x, v.z) < r) m = up ? Math.max(m, v.y) : Math.min(m, v.y);
              }
            });
          return m;
        };
      const top = L.custom
          ? L.top
          : ext(
              hips.children.filter(o => o.isMesh),
              hips,
              1.9,
              true
            ),
        bot0 = ext(T0, torso, 2.1, false);
      torso.position.y = top - bot0 - 0.25;
      const l = [],
        r = p.body === 'quad' ? 2.1 : 1.5;
      l.push(
        [{ geometry: cyl(r, r * 1.12, 0.7, 'y', 20), material: st }, I(0, top - 0.05, 0)],
        [{ geometry: cyl(r * 0.86, r * 0.86, 1.5, 'y', 20), material: dk }, I(0, top - 0.1, 0)]
      );
      const c = new T.Group();
      bake(c, l, []);
      c.position.z = torso.position.z;
      hips.add(c);
    }
    const tb = (() => {
      torso.updateWorldMatrix(true, true);
      const g = new T.Group();
      const b = new T.Box3();
      torso.updateMatrixWorld(true);
      const inv = torso.matrixWorld.clone().invert();
      for (const o of T0)
        o.traverse(q => {
          if (!q.isMesh) return;
          q.geometry.computeBoundingBox();
          b.union(q.geometry.boundingBox.clone().applyMatrix4(q.matrixWorld).applyMatrix4(inv));
        });
      return b;
    })();
    const head = new T.Group();
    if (p.body !== 'quad') {
      head.position.copy(headAt);
      if (p.body === 'fast') {
        head.position.y = tb.max.y > 6 ? 4.3 : headAt.y - 0.2;
        head.scale.setScalar(0.8);
      }
      head.scale.multiplyScalar(x.s[0]);
      for (const o of hk) head.add(o);
      torso.add(head);
    }
    const wd = [A.aL, A.aR].map(
        (a, i) =>
          Math.max(0, Math.abs(a.u.position.x) - inA[i] - (B.aR.u.position.x - inB)) + Math.max(0, x.s[2] - 1) * 1.4
      ),
      wide = wd[1],
      arms = [A.aL, A.aR];
    arms.forEach((a, i) => {
      const s = i ? 1 : -1;
      a.u.position.copy(shB[i]);
      a.u.position.x += s * wd[i] * 0.85;
      if (p.body !== 'quad') torso.add(a.u);
    });
    /* 腕の長さ合わせ: 下ろした手が太ももの真ん中より下へ行くなら、腕全体を縮める */
    if (p.body !== 'quad')
      arms.forEach((a, i) => {
        const kind = kindOf(i);
        let k = 1;
        if (!(kind === p.body && p.legs === p.body && !/^(grunt|edge|patrol|chief|proto|belle)$/.test(kind))) {
          const all = a.f.position.length() - LOOKS.extent(a.f.children, a.f).min.y,
            drop = torso.position.y + a.u.position.y + (L.l1 && !L.custom && !L.quad ? L.l1 * 0.48 : 2);
          k = clamp(drop / all, 0.7, 1);
          if (k > 0.99) k = 1;
        }
        k *= x.s[2];
        if (k === 1) return;
        for (const g of [a.u, a.f])
          for (const o of g.children) {
            o.position.multiplyScalar(k);
            if (o !== a.f) o.scale.multiplyScalar(k);
          }
        for (const q of A.pist) {
          if (q.nA === a.u || q.nA === a.f) q.A.multiplyScalar(k);
          if (q.nE === a.u || q.nE === a.f) q.E.multiplyScalar(k);
        }
        A.hv[i ? 'R' : 'L'].multiplyScalar(k);
        if (!i) A.hand = A.hand.map(q => q * k);
      });
    if (x.s[3] !== 1 && !L.quad && !L.custom) LOOKS.thick(L, x.s[3]);
    if (p.body !== 'quad' && !L.quad && !L.custom) LOOKS.waist(torso, T0, hips);
    if (p.body !== 'quad') arms.forEach((a, i) => LOOKS.joint(torso, T0, a, i ? 1 : -1));
    const rest = arms.map(a => [a.u.rotation.x, a.f.rotation.x]);
    /* 武器: 背中のラックに背負い、使う時は手に持つ。手に持つ分は別に用意して切り替える */
    const Q = p.body === 'quad',
      gear = {},
      zb = Math.min(tb.max.z, 4.0),
      has = p.back !== 'none',
      top = (o, x, y, z) => {
        o.rotation.set(PI / 2, 0, 0);
        o.position.set(x, y, z);
        torso.add(o);
      };
    ['right', 'left'].forEach((k, i) => {
      const id = p[k];
      if (id === 'none') return;
      const s = i ? -1 : 1,
        G = (gear[k] = { id, back: [], hand: [] });
      if (Q) {
        /* 円盤: メインは右、サブは左。両方前を向いたまま */ const x = i ? -2.95 : 2.95,
          n = id === 'uzi' ? 2 : 1;
        for (let e = 0; e < n; e++) {
          const w = weapon(id);
          w.scale.setScalar(id === 'sniper' ? 0.85 : 0.95);
          top(w, x + (n > 1 ? (e ? 0.75 : -0.75) : 0), 5.9 + ({ mini: 0.5, launcher: 0.3 }[id] || 0), -0.9);
          G.back.push(w);
        }
        return;
      }
      if (id === 'shield') {
        const w = weapon(id);
        w.rotation.y = -PI / 2;
        w.scale.setScalar(0.95);
        w.position.set(
          -(
            {
              heavy: 2.0,
              guard: 1.6,
              drone: 1.6,
              std: 1.45,
              lady: 1.05,
              fast: 1.1,
              hydra: 1.2,
              plate: 1.3,
              ace: 1.35,
              grunt: 1.7,
              edge: 1.1,
              patrol: 1.45,
              chief: 1.6,
              proto: 1.35,
              diver: 1.6,
              kishi: 1.5,
              haya: 1.3,
              wari: 1.5,
              tsubaki: 1.1,
              yoru: 1.2,
              shinkai: 1.55,
              kou: 1.55,
              iwato: 1.55,
              tomosi: 1.2,
              kuwa: 1.5,
              todoro: 1.2,
              raid: 1.4,
              saihyo: 1.6,
              belle: 1.0
            }[kindOf(0)] + 0.5
          ),
          -Math.abs(A.hand[1]) * 0.45,
          0
        );
        A.aL.f.add(w);
        G.fix = true;
        return;
      }
      const n = id === 'uzi' && p.left !== 'shield' ? 2 : 1;
      for (let e = 0; e < n; e++) {
        const w = weapon(id),
          x = (has ? 3.5 : 1.75) + (e ? 1.4 : 0),
          up =
            {
              sniper: 3.4,
              saber: 1.6,
              mega: 2.0,
              blade: 4.0,
              hammer: 1.6,
              rifle: 1.6,
              mg: 1.6,
              burst: 1.4,
              dmr: 2.4,
              lmg: 1.6,
              beam: 1.6,
              mini: 1.2,
              pile: 1.2,
              charge: 2.0,
              drill: 2.2,
              launcher: 1.2,
              flamer: 1.6,
              gat: 1.4,
              coil: 1.6,
              arc: 1.4,
              needle: 1.2,
              katana: 5,
              spear: 1.5,
              saw: 3.4,
              knuckle: 1
            }[id] || 0.6;
        const lg = ['sniper', 'blade', 'katana', 'spear', 'saw'].includes(id);
        w.scale.setScalar(id === 'sniper' ? 0.82 : id === 'pile' ? 0.85 : id === 'katana' || id === 'spear' ? 0.9 : 1);
        w.rotation.set(-0.08, PI, s * (lg ? 0.5 : -0.16));
        w.position.set(
          s * (lg ? x + 1.2 : x),
          shB[0].y - 1.6 + up,
          zb + (has ? 0.6 : 0.9) + (id === 'mini' || id === 'pile' || id === 'charge' || id === 'mega' ? 0.6 : 0)
        );
        const l = [];
        l.push([{ geometry: blob(1.1, 0.7, 1.0), material: dk }, I(0, -0.4, -0.5)]);
        const m = new T.Group();
        bake(m, l, []);
        w.add(m);
        torso.add(w);
        G.back.push(w);
        const h = weapon(id, 1),
          a = e ? A.aL : A.aR,
          hd = e ? A.hv.L : A.hv.R;
        h.position.copy(hd);
        h.userData.p0 = hd.clone();
        if (id === 'pile') h.scale.setScalar(0.82);
        if (['blade', 'saber', 'katana', 'spear', 'saw'].includes(id)) h.rotation.x = 0.95;
        /* 刃は振る向き、峰は自分の側 */
        if (id === 'katana' || id === 'blade') for (const c of h.children) c.rotation.y = PI;
        if (id === 'pile') h.position.set(0, hd.y * 0.55, 0);
        if (id === 'pile' || id === 'mini') h.position.x += 0.2;
        if (id === 'drill') {
          h.position.set(0, hd.y * 0.8, 0);
          h.scale.setScalar(0.8);
        }
        h.visible = false;
        a.f.add(h);
        G.hand.push(h);
      }
    });
    const SH = [];
    if (p.shoulder !== 'none' && Q) {
      if (p.shoulder === 'swarm') {
        const w = new T.Group();
        w.position.set(3.55, 5.6, 2.6);
        w.userData.up = 1;
        torso.add(w);
        const v = w.clone();
        v.position.x *= -1;
        v.userData.up = 1;
        torso.add(v);
        SH.push(w, v);
      } else if (p.shoulder === 'twin') {
        for (const s of [1, -1]) {
          const w = weapon('twin');
          w.scale.setScalar(0.85);
          top(w, s * 2.6, 6.7, 0.4);
          SH.push(w);
        }
      } else {
        const w = weapon(p.shoulder);
        w.scale.setScalar(0.9);
        top(w, 0, 6.9, -0.2);
        if (p.shoulder === 'mortar') w.rotation.x = PI / 2 + 0.9;
        SH.push(w);
      }
    } else if (p.shoulder !== 'none') {
      const w = weapon(p.shoulder),
        g = new T.Group(),
        y = shB[0].y,
        x = Math.abs(shB[0].x) + wide * 0.4;
      g.add(w);
      if (p.shoulder === 'swarm') {
        for (const s of [-1, 1]) {
          const q = s > 0 ? w : w.clone();
          q.scale.setScalar(0.72);
          q.position.set(s * x * 0.92, y + 2.6, 2.0);
          q.userData.up = 1;
          g.add(q);
          SH.push(q);
        }
      } else if (p.shoulder === 'twin') {
        for (const s of [-1, 1]) {
          const q = s < 0 ? w : w.clone();
          q.rotation.x = PI / 2;
          q.scale.setScalar(0.85);
          q.position.set(s * x * 0.86, y + 2.75, 1.0);
          g.add(q);
          SH.push(q);
        }
      } else {
        w.rotation.x = PI / 2;
        w.scale.setScalar(p.shoulder === 'drone' ? 0.95 : 0.85);
        SH.push(w);
        if (p.shoulder === 'mortar') w.rotation.x = PI / 2 + 0.9;
        w.position.set(-x * 0.95, y + 2.15, p.shoulder === 'drone' ? 1.8 : 0.6);
      }
      const l = [],
        m = gx => l.push([{ geometry: blob(0.8, 2.4, 0.9), material: dk }, I(gx, y + 0.9, 1.4)]);
      m(-x * 0.9);
      if (p.shoulder === 'swarm' || p.shoulder === 'twin') m(x * 0.8);
      bake(g, l, []);
      torso.add(g);
    }
    if (p.back !== 'none') {
      const u = backUnit(p.back, c);
      if (u.userData.raw) {
        raws.push(u.userData.raw);
        if (!Q) u.scale.setScalar(x.s[1]);
      }
      u.position.set(0, shB[0].y - 1.6 * (u.scale.x || 1), Math.min(Q ? 3.4 : rearZ(T0, torso, shB[0].y), 3.8) - 0.7);
      if (p.body === 'fast') u.position.y += 0.4;
      if (Q) u.position.set(0, 2.6, 4.3);
      torso.add(u);
    }
    hips.traverse(o => {
      if (o.isMesh) {
        if (o.material === X.mats.paint || o.material === X.mats.camo) o.material = paints[pt];
      }
    });
    const FL = [];
    for (const r of raws)
      for (const f of r.flames) {
        let q = f;
        while (q && q !== hips) q = q.parent;
        if (q) FL.push(f);
      }
    hips.traverse(o => {
      if (o.userData.fl) FL.push(o);
    });
    if (!FL.length)
      for (const s of [-1, 1]) {
        const f = flame(0.8);
        f.position.set(s * 1.4, 1.5, Math.min(tb.max.z, 3.2));
        f.rotation.x = -0.35;
        torso.add(f);
        FL.push(f);
      }
    if (p.legs === 'quad') {
      /* 普段からダッシュ中と同じ脚の角度 */ L.hy += 2.5;
      L.dk = 0.4;
      for (const q of L.quad) {
        q.z = q.z * 0.84 + Math.sign(q.z) * 1.5;
        q.q.z = q.z;
      }
    }
    const CF2 = {
      std: 2.5,
      fast: 4.0,
      lady: 1.4,
      drone: 2.7,
      guard: 3.3,
      heavy: 3.6,
      quad: 3,
      ace: 3.0,
      grunt: 3.5,
      edge: 2.3,
      patrol: 2.6,
      chief: 3.2,
      proto: 2.4,
      diver: 3.4,
      kishi: 3.0,
      haya: 2.6,
      wari: 2.8,
      tsubaki: 2.2,
      yoru: 2.4,
      shinkai: 3.1,
      kou: 3.1,
      iwato: 3.2,
      tomosi: 2.6,
      kuwa: 3.2,
      todoro: 2.3,
      raid: 2.8,
      saihyo: 3.4,
      belle: 1.7
    };
    const G2 = {
      kind: p.arms === 'lady' ? 'lady' : p.body === 'fast' ? 'fast' : p.arms,
      cf: CF2[p.body] * x.s[1],
      torso,
      hips,
      aL: A.aL,
      aR: A.aR,
      hv: A.hv,
      hands: A.hands
    };
    root.add(hips);
    LOOKS.dress(x, cs, {
      head,
      hk,
      torso,
      arms,
      hips,
      shY: shB[0].y,
      back: Math.min(tb.max.z, 3.2),
      headOK: !Q,
      armOK: !Q,
      legOK: !L.quad && !L.custom
    });
    L.h = undefined;
    const pi = [...[...new Set([L, A])].map(r => r.pist), waist].map(pist => ({ hips, pist }));
    const eye =
      [H.eye, B.eye].find(e => {
        let q = e;
        while (q && q !== hips) q = q.parent;
        return q;
      }) || null;
    return {
      root,
      FL,
      eye,
      A,
      H,
      B,
      rig: Object.assign(L, { h: L.hy }),
      arms: Q ? [] : arms,
      rest,
      torso,
      head,
      w: {},
      gear,
      SH,
      disc: Q,
      hold: { rig: G2, guns: {} },
      rigs: raws.filter(r => r.piv),
      fing: A.fing,
      ty: torso.position.y,
      pi
    };
  }
  /* ===== 保存と検証 ===== */
  const clone = o => JSON.parse(JSON.stringify(o)),
    KEY = 'hako-cus',
    P8 = SLOTS.slice(0, 8).map(q => q[0]);
  /* 相手から届いた構成も必ずここを通す。知らないパーツや色は受け取らない */
  /* 選べなくなった銃を持つ保存機は、近い銃に持ち替えさせて残す */
  const GONE = { mg: 'rifle', bounce: 'smg' };
  function clean(b) {
    if (
      !b ||
      typeof b !== 'object' ||
      !b.p ||
      typeof b.p !== 'object' ||
      !Array.isArray(b.c) ||
      b.c.length !== 3 ||
      !b.c.every(c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) ||
      !PATS.some(p => p[0] === b.pt)
    )
      return null;
    const p = {};
    for (const k of P8) {
      const id = (k === 'right' || k === 'left') && Object.hasOwn(GONE, b.p[k]) ? GONE[b.p[k]] : b.p[k];
      if (!PARTS[k].some(q => q.id === id)) return null;
      p[k] = id;
    }
    if (!b.bv && p.back === 'none') p.back = bkOf(p.body);
    fix(p);
    return {
      name: String(b.name || '').slice(0, 12),
      p,
      c: [...b.c],
      pt: b.pt,
      /* bv: 胴と背中を分けた後の保存。それより前の「なし」は、胴に付いていた背中に読み替える */
      bv: 1,
      chip: Object.hasOwn(CHIPS, b.chip) ? b.chip : 'wire',
      x: LOOKS.clean(
        b.x,
        PARTS.arms.map(q => q.id)
      )
    };
  }
  let MAX = 40,
    store = { save: [] },
    cur = clean(clone(PRESET[0]));
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) {
      cur = clean(s.cur) || cur;
      store.save = (Array.isArray(s.save) ? s.save : []).slice(0, MAX).map(clean).filter(Boolean);
    }
  } catch {}
  const keep = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ cur, save: store.save }));
    } catch {}
  };
  /* ===== 性能。組み立て画面の数字がそのまま効く ===== */
  const LEG = {
    fast: { dash: 1.24, accel: 0.6, jump: 1.05 },
    lady: { dash: 1.08, accel: 0.75, jump: 1.12 },
    std: {},
    drone: {},
    ace: { dash: 1.06, jump: 1.05 },
    grunt: { dash: 1.06, jump: 0.94 },
    edge: { dash: 1.14, accel: 0.85, jump: 1.08 },
    patrol: {},
    chief: { dash: 1.05, jump: 0.94 },
    proto: { dash: 1.1, accel: 0.85, jump: 1.06 },
    kishi: { dash: 1.1, accel: 0.9 },
    wari: { dash: 1.1, accel: 0.85 },
    tsubaki: { dash: 1.14, accel: 0.8, jump: 1.08 },
    yoru: { dash: 1.16, accel: 0.8, jump: 1.1 },
    shinkai: { dash: 1.05, accel: 0.95 },
    kou: { dash: 1.05, accel: 0.95 },
    iwato: { dash: 1, accel: 1 },
    tomosi: { dash: 1.1, accel: 0.9 },
    kuwa: { dash: 1.04, accel: 0.95 },
    todoro: { dash: 1.1, accel: 0.85 },
    haya: { dash: 1.14, accel: 0.8, jump: 1.08 },
    raid: { dash: 1.12, accel: 0.8, jump: 1.04 },
    saihyo: { dash: 1.14, accel: 0.85 },
    diver: { dash: 1.02, accel: 1.05, jump: 0.96 },
    belle: { dash: 1.1, accel: 0.8, jump: 1.1 },
    guard: { jump: 0.97 },
    heavy: { dash: 1.04, accel: 1.05, jump: 0.88 },
    quad: { dash: 1.42, accel: 1.2, jump: 1.24, air: 0.7 },
    hover: { dash: 1.28, accel: 0.95, jump: 0.95 },
    track: { dash: 1.16, accel: 1.1, jump: 0.72, air: 0.8 }
  };
  const none = x => !x || x === 'none' || x === 'shield';
  /* 武器の割り当て。円盤はメインとサブを同時に撃つ */
  function load(p) {
    let a = none(p.right) ? null : p.right,
      c = none(p.left) ? null : p.left;
    const s = none(p.shoulder) ? null : p.shoulder,
      sh = p.left === 'shield',
      mel = [a, c].find(k => CUTS.includes(k)) || (sh ? 'bash' : 'tackle'),
      disc = p.body === 'quad';
    if (!a) {
      a = c;
      c = null;
    }
    return { a: a || mel, c, s, mel, sh, disc };
  }
  function mech(b) {
    const p = b.p,
      s = stats(p),
      L = LEG[p.legs],
      w = load(p),
      big = Math.max(
        {
          heavy: 7.8,
          box: 7.2,
          quad: 7.6,
          boil: 6.6,
          grunt: 6.8,
          chief: 6.8,
          kishi: 6.6,
          haya: 6.4,
          wari: 6.6,
          tsubaki: 6.0,
          yoru: 6.0,
          shinkai: 6.8,
          kou: 6.8,
          iwato: 7,
          tomosi: 6.4,
          kuwa: 7,
          todoro: 6.2,
          saihyo: 6.8,
          diver: 7,
          edge: 5.4,
          belle: 5
        }[p.body] || 6,
        { heavy: 7.8, plate: 7.4, guard: 6.6, drone: 6.6, grunt: 7.2, chief: 7 }[p.arms] && p.body !== 'quad'
          ? { heavy: 7.8, plate: 7.4, guard: 6.6, drone: 6.6, grunt: 7.2, chief: 7 }[p.arms]
          : 6
      ),
      sp = clamp(s.sp, 0.58, 1.4);
    return {
      name: b.name || 'カスタム',
      cus: true,
      hp: s.hp,
      speed: sp,
      dash: sp * (L.dash || 1),
      accel: L.accel || 0.8,
      jump: L.jump || 1,
      fly: clamp(s.up, 0.3, 1.6),
      air: L.air || 1,
      tank: clamp(s.en / 100, 0.45, 1.8),
      gun: w.a,
      mel: w.mel,
      guard: w.sh && !w.disc,
      pw: p.arms === 'hydra' ? 1.06 : 1,
      bkg: p.back === 'plate',
      bw: big,
      up: big > 7 ? 21.5 : 18.5,
      side: 6.5 + (big - 6) * 2,
      info: part('body', p.body).n + '＋' + part('legs', p.legs).n
    };
  }
  /* COM が乗る構成 */
  function forCom() {
    const pick = a => a[(R() * a.length) | 0],
      p = {};
    for (const k of P8) p[k] = pick(PARTS[k]).id;
    p.right = pick([
      'smg',
      'rifle',
      'burst',
      'dmr',
      'lmg',
      'auto',
      'beam',
      'rifle',
      'uzi',
      'revolver',
      'shotgun',
      'flamer',
      'launcher',
      'sniper',
      'mini',
      'pistol',
      'gat',
      'coil',
      'needle',
      'arc'
    ]);
    p.left = pick(
      [
        'smg',
        'burst',
        'auto',
        'beam',
        'uzi',
        'shotgun',
        'pistol',
        'revolver',
        'shield',
        'blade',
        'katana',
        'spear',
        'saw',
        'knuckle',
        'needle',
        'arc',
        'flamer',
        'launcher'
      ].filter(k => k !== p.right)
    );
    p.shoulder = pick(['none', 'swarm', 'bazooka', 'cannon', 'mortar', 'drone']);
    fix(p);
    return clean({ name: 'COM機', p, c: [pick(MAIN), pick(MAIN), pick(EYES)], pt: pick(PATS)[0] });
  }
  /* ===== 機体に載せる ===== */
  /* 銃口の位置を部品の端から求める */
  function tip(o) {
    const q = o.parent,
      p = o.position.clone(),
      r = o.quaternion.clone(),
      s = o.scale.clone();
    if (q) o.removeFromParent();
    o.position.set(0, 0, 0);
    o.quaternion.identity();
    o.scale.set(1, 1, 1);
    const b = box(o),
      m = new T.Object3D(),
      up = o.userData.up;
    m.position.set(0, b.isEmpty() ? 1 : up ? b.max.y : b.min.y, 0);
    o.position.copy(p);
    o.quaternion.copy(r);
    o.scale.copy(s);
    if (q) q.add(o);
    o.add(m);
    return m;
  }
  /* 当たり判定の大きさ [横の半分, 奥行きの半分, 高さ]: 武器を除いた体の表面を測り、とがった先の数%だけ除く。
     組んだ直後は腰が高さ0にあるので、足の裏からの高さで測る */
  function bodySize(n) {
    const skip = new Set(),
      A = [V(), V(), V()],
      X = [],
      Y = [],
      Z = [];
    for (const k in n.guns) for (const o of n.guns[k].o) o.traverse(q => skip.add(q));
    n.root.updateMatrixWorld(true);
    let low = 1e9;
    const see = o => {
      if (!o.visible || skip.has(o) || (o.userData.sl && o.userData.sl !== 'back')) return;
      if (o.isMesh && !o.isInstancedMesh && o.material.blending !== T.AdditiveBlending) {
        const a = o.geometry.attributes.position,
          x = o.geometry.index,
          c = x ? x.count : a.count;
        for (let i = 0; i + 2 < c; i += 3) {
          A.forEach((q, j) => q.fromBufferAttribute(a, x ? x.getX(i + j) : i + j).applyMatrix4(o.matrixWorld));
          const s = tmp.copy(A[1]).sub(A[0]).cross(tmp2.copy(A[2]).sub(A[0])).length();
          if (!(s > 0)) continue;
          for (const q of A) {
            low = Math.min(low, q.y);
            for (const [H, v] of [
              [X, Math.abs(q.x)],
              [Y, q.y + 20],
              [Z, Math.abs(q.z)]
            ]) {
              const h = clamp((v * 5) | 0, 0, 299);
              H[h] = (H[h] || 0) + s;
            }
          }
        }
      }
      for (const q of o.children) see(q);
    };
    see(n.root);
    const at = (H, p) => {
      let t = 0,
        s = 0;
      for (let i = 0; i < 300; i++) t += H[i] || 0;
      for (let i = 0; i < 300; i++) if ((s += H[i] || 0) >= t * p) return (i + 1) / 5;
      return 0;
    };
    return [clamp(at(X, 0.96), 5.5, 9.5), clamp(at(Z, 0.95), 4.8, 8.5), clamp(at(Y, 0.985) - 20 - low, 12, 23)];
  }
  function mount(b) {
    const n = assemble(b.p, b.c, b.pt, b.x),
      L = load(b.p),
      g = (n.guns = {}),
      fb = new T.Object3D();
    fb.position.set(0, 3.5, -4);
    n.torso.add(fb);
    const reg = (id, os, k) => {
      const e = g[id] || (g[id] = { o: [], m: [] });
      for (const o of os) {
        o.userData.sl = k;
        e.o.push(o);
        e.m.push(tip(o));
        if (o.userData.rx === undefined) {
          o.userData.rx = o.rotation.x;
          o.userData.rz = o.position.z;
          o.userData.k = 0;
        }
      }
    };
    for (const k of ['right', 'left']) {
      const q = n.gear[k];
      if (q && !q.fix) reg(q.id, q.hand.length ? q.hand : q.back, k);
    }
    if (b.p.shoulder !== 'none') reg(b.p.shoulder, n.SH, 'shoulder');
    for (const k of WK) if (!g[k]) g[k] = { o: [], m: [fb] };
    n.has = k => g[k].o.length > 0;
    n.spins = [];
    n.br = [];
    n.fins = [];
    n.beams = [];
    n.root.traverse(o => {
      if (o.userData.spin) n.spins.push(o);
      if (o.userData.br) n.br.push(o);
      if (o.userData.fin) n.fins.push(o);
      if (o.userData.beam) n.beams.push(o);
    });
    n.spike = null;
    if (n.has('pile')) {
      const w = g.pile.o[0].children[0],
        c = SPI.map(i => w.children[i]);
      n.spike = { sp: c[0], fl: [c[1], c[2]] };
    }
    if (!n.eye) {
      n.eye = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 0.05), new T.MeshBasicMaterial({ color: b.c[2] }));
      n.eye.position.set(0, 1.7, -1.2);
      n.eye.userData.c = b.c[2];
      (n.disc ? n.torso : n.head).add(n.eye);
    }
    n.fade = [];
    n.torso.traverse(o => {
      if (
        o.isMesh &&
        !o.isInstancedMesh &&
        o.material.vertexColors &&
        !n.arms.some(a => {
          let q = o;
          while (q && q !== a.f) q = q.parent;
          return q;
        })
      )
        n.fade.push(o);
    });
    n.wt = L;
    n.main = ['right', 'left'].find(k => n.gear[k] && !n.gear[k].fix) || null;
    n.last = n.main;
    n.hb = bodySize(n);
    return n;
  }
  return {
    MAX,
    mine: () => cur,
    set(b) {
      cur = b;
      keep();
    },
    store,
    keep,
    clean,
    clone,
    mech,
    load,
    forCom,
    mount,
    free,
    PARTS,
    SLOTS,
    PRESET,
    MAIN,
    EYES,
    PATS,
    ROWS,
    stats,
    off,
    NOPE,
    noArm,
    fix,
    part,
    made,
    own,
    weapon,
    backUnit,
    box,
    cur: () => cur,
    neutral(f) {
      guns(['#d9d3c4', '#54606a']);
      const o = cur;
      cur = { p: o.p, c: ['#d9d3c4', '#54606a', '#7ff5ff'], pt: 'plain' };
      try {
        return f();
      } finally {
        cur = o;
        RIGX.gc = null;
      }
    }
  };
})();
MECHS.cus = CUS.mech(CUS.mine());
MECHS.cuo = CUS.mech(CUS.PRESET[0]);
const isC = k => k === 'cus' || k === 'cuo';
/* makeBot の setMech に、カスタム機への切り替えを足す */
function cusWrap(api, root, mz, ball, rigs, set0) {
  const guns0 = api.guns,
    spike0 = api.spike;
  let fade0 = null,
    /* 倉庫で組んだカスタム機。設計が同じ間は、組み直さずに使い回す */
    kept = null;
  return (k, bd) => {
    const key = isC(k) && JSON.stringify(bd);
    if (api.cu) {
      root.add(mz);
      if (ball.parent) ball.removeFromParent();
      root.remove(api.cu.root);
      if (kept && kept.n !== api.cu) {
        CUS.free(kept.n.root);
        kept = null;
      }
      if (playing || api !== my) {
        CUS.free(api.cu.root);
        kept = null;
      } else kept = { n: api.cu, key: api.cuKey };
      api.cu = null;
      api.guns = guns0;
      api.spike = spike0;
      api.fade = fade0;
    }
    if (!isC(k)) {
      set0(k);
      return;
    }
    fade0 = api.fade;
    set0('std');
    fade0 = api.fade;
    api.rig.hips.visible = false;
    for (const b of [api.blade, ...api.dag]) b.visible = false;
    const old = kept && kept.key === key && !playing,
      n = old ? kept.n : CUS.mount(bd || CUS.PRESET[0]);
    api.cuKey = key;
    api.cu = n;
    api.bo = bd;
    root.add(n.root);
    api.guns = n.guns;
    api.spike = n.spike || spike0;
    api.fade = n.fade;
    api.hips = n.rig.hips;
    api.torso = n.torso;
    api.head = n.head;
    api.aL = n.A.aL;
    api.aR = n.A.aR;
    api.rig = n.rig;
    api.jets = n.FL;
    api.eye = n.eye;
    api.lens = null;
    api.sk = undefined;
    MECHS[k].hb = n.hb;
    if (n.arms.length) {
      n.A.aL.f.add(ball);
      ball.position.copy(n.A.hv.L);
    }
  };
}
