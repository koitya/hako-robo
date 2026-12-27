/* ===== 隠しネタ =====
   見つけた人だけのお楽しみ。強さには関係しない。
   1. タイトルで ↑↑↓↓←→←→BA … 全員でか頭(もう一度で戻る)
   2. タイトルの「箱ロボ」を7回たたく … 機体が踊る
   3. 月面のどこかで、うさぎが餅をついている。撃つと逃げて、別の場所でまたつく
   4. 宇宙のどこかに、大きなアヒルが浮いている。撃つと鳴く。10回鳴かせると金色になる
   5. 発射基地の猫。たまに倉庫にも来る */
const EGG = (() => {
  const KONA = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight KeyB KeyA'.split(' ');
  let ki = 0,
    big = false,
    tap = 0,
    dance = 0;
  addEventListener('keydown', e => {
    if (!['title', 'sel'].includes(scr) || e.repeat) return;
    ki = e.code === KONA[ki] ? ki + 1 : e.code === KONA[0] ? 1 : 0;
    if (ki < KONA.length) return;
    ki = 0;
    big = !big;
    audio();
    [523, 659, 784, 1047].forEach((h, i) => setTimeout(() => tone('square', h, h, 0.16, 0.16), i * 90));
    say(big ? 'でか頭モード!' : 'ふつうの頭に戻った');
  });
  document.querySelector('#title h1').addEventListener('click', () => {
    audio();
    tone('square', 300 + tap * 60, 340 + tap * 60, 0.08, 0.14);
    if (++tap < 7) return;
    tap = 0;
    dance = 6;
  });
  /* 頭の大きさ。姿勢の計算の後に毎コマかける */
  const head = B => {
    const h = B.cu ? B.cu.head : B.head;
    if (!h) return;
    const s = big ? 2.3 : 1;
    if ((h.userData.big || 1) !== s) {
      h.userData.big = s;
      h.scale.setScalar(s);
    }
  };
  /* ----- うさぎとアヒル ----- */
  const box = L => {
      const g = new T.Group();
      g.add(mesh(boxes(L), new T.MeshLambertMaterial({ vertexColors: true })));
      return g;
    },
    W1 = '#f6f3ec',
    P1 = '#f3b6bd';
  let rab = null,
    duck = null;
  const makeR = () => {
    const g = new T.Group(),
      b = box([
        [3.2, 3.4, 3.4, 0, 2.6, 0, W1],
        [3, 2.8, 2.8, 0, 5.4, -0.6, W1],
        [0.8, 3.2, 0.6, -0.8, 8, -0.4, W1],
        [0.8, 3.2, 0.6, 0.8, 8, -0.4, W1],
        [0.4, 2.4, 0.2, -0.8, 8, -0.75, P1],
        [0.4, 2.4, 0.2, 0.8, 8, -0.75, P1],
        [0.35, 0.5, 0.2, -0.7, 5.7, -2.05, '#1d2027'],
        [0.35, 0.5, 0.2, 0.7, 5.7, -2.05, '#1d2027'],
        [1.1, 1.1, 1.1, 0, 2.2, 2, W1],
        [1.2, 0.8, 2, -0.9, 0.5, -0.4, W1],
        [1.2, 0.8, 2, 0.9, 0.5, -0.4, W1]
      ]),
      k = new T.Group();
    k.add(
      box([
        [0.5, 5.2, 0.5, 0, -2.6, 0, '#9a6a3c'],
        [1.6, 3, 1.6, 0, -5, 0, '#b98452']
      ])
    );
    k.position.set(0, 6.4, -1.6);
    const u = box([
      [4.4, 2.6, 4.4, 0, 1.3, -6.4, '#a9744a'],
      [3.2, 0.7, 3.2, 0, 2.7, -6.4, '#fffdf6']
    ]);
    g.add(b, k, u);
    g.scale.setScalar(1.25);
    scene.add(g);
    return { g, b, k, m: '', t: 0, run: 0, n: 0 };
  };
  const RAT = [
    [-300, 330],
    [360, -250],
    [250, 380],
    [-390, -180]
  ];
  const makeD = () => {
    const y = '#ffd23c',
      g = box([
        [13, 8, 17, 0, 4, 0, y],
        [9.5, 9, 9.5, 0, 12, -5, y],
        [5, 2, 4.4, 0, 11, -11, '#ff8a2c'],
        [1.2, 1.8, 0.8, -3, 13.4, -9.7, '#1d2027'],
        [1.2, 1.8, 0.8, 3, 13.4, -9.7, '#1d2027'],
        [2.2, 4.6, 9, -7, 5.4, 1, '#f6bd22'],
        [2.2, 4.6, 9, 7, 5.4, 1, '#f6bd22'],
        [5, 3.4, 4, 0, 8.6, 9, y]
      ]);
    scene.add(g);
    return { g, m: '', n: 0, sq: 0 };
  };
  const shotAt = (p, r) => shots.some(s => s.on && !s.enemy && s.o.position.distanceTo(p) < r + s.v * 0.017);
  function creatures(dt) {
    const mo = mapId === 'moon',
      sp = !!MP.zero;
    if (mo && !rab) rab = makeR();
    if (rab) {
      const q = rab;
      q.g.visible = mo;
      if (mo) {
        if (q.m !== mapId) {
          q.m = mapId;
          const [x, z] = RAT[q.n % RAT.length];
          q.g.position.set(x, floorAt(x, z, 60, 1), z);
          q.g.rotation.y = q.n * 1.7;
        }
        q.t += dt;
        if (q.run > 0) {
          /* 逃げる: 大きく跳ねて、見えなくなったら別の場所へ */
          q.run -= dt;
          const a = q.g.rotation.y;
          q.g.position.x -= Math.sin(a) * 46 * dt;
          q.g.position.z -= Math.cos(a) * 46 * dt;
          q.b.position.y = Math.abs(Math.sin(q.t * 7)) * 9;
          if (q.run <= 0) {
            q.n++;
            q.m = '';
            q.b.position.y = 0;
          }
        } else {
          const c = (q.t % 1.1) / 1.1;
          q.k.rotation.x =
            c < 0.6 ? lerp(0.95, 2.5, c / 0.6) : lerp(2.5, 0.95, (c - 0.6) / 0.12 > 1 ? 1 : (c - 0.6) / 0.12);
          q.b.position.y = c > 0.55 && c < 0.7 ? 0.7 : 0;
          if (shotAt(tmp.copy(q.g.position).setY(q.g.position.y + 6), 8)) {
            q.run = 3;
            flashMsg = '餅つきの じゃまをした!';
            flashT = performance.now();
            from(q.g.position, 500, v => tone('sine', 900, 1900, 0.18, 0.3 * v));
          }
        }
      }
    }
    if (sp && !duck) duck = makeD();
    if (duck) {
      const q = duck;
      q.g.visible = sp;
      if (sp) {
        if (q.m !== mapId) {
          q.m = mapId;
          q.a = { orbit: 2.4, grave: 0.4, fort: 4.0 }[mapId] || 0;
        }
        q.sq = Math.max(0, q.sq - dt * 3);
        const a = q.a + time * 0.01;
        q.g.position.set(Math.sin(a) * 500, 226 + Math.sin(time * 0.6) * 5, Math.cos(a) * 500);
        q.g.rotation.set(Math.sin(time * 0.5) * 0.12, a + PI + Math.sin(time * 0.3) * 0.5, Math.sin(time * 0.7) * 0.14);
        const s = 1 + Math.sin(q.sq * PI * 3) * 0.2 * q.sq;
        q.g.scale.set(s, 2 - s, s);
        if (q.sq < 0.5 && shotAt(tmp.copy(q.g.position).setY(q.g.position.y + 8), 13)) {
          q.sq = 1;
          q.n++;
          from(q.g.position, 900, v => {
            tone('sawtooth', 620, 380, 0.13, 0.3 * (0.4 + v));
            setTimeout(() => tone('sawtooth', 560, 330, 0.16, 0.26 * (0.4 + v)), 150);
          });
          if (q.n === 10) {
            flashMsg = 'アヒルが金色になった!';
            flashT = performance.now();
            q.g.traverse(
              o =>
                o.isMesh &&
                (o.material = new T.MeshStandardMaterial({
                  color: '#ffcf4a',
                  metalness: 0.9,
                  roughness: 0.25,
                  emissive: '#7a4a08'
                }))
            );
          }
        }
      }
    }
  }
  return {
    head,
    creatures,
    /* タイトルの踊り。返り値は体の向きに足す角度 */
    dance(dt, S) {
      if (dance <= 0) return 0;
      dance = Math.max(0, dance - dt);
      const b = time * 9;
      S.crouch = 0.35 + 0.35 * Math.sin(b);
      S.pitch = Math.sin(b / 2) * 0.5;
      if (R() < dt * 5) tone('square', [262, 330, 392, 523][(R() * 4) | 0], 262, 0.1, 0.07);
      return Math.sin(b / 4) * 1.5 + (dance < 1.2 ? (1.2 - dance) * 10.47 : 0);
    }
  };
})();
