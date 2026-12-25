/* ===== コックピット視点 =====
   T で、いつもの後ろからの視点と切り替え。機体の目の位置から見て、手前に立体の操縦席を重ねて描く。
   計器は飾りではなく、耐久・エネルギー・残弾・速さ・向きが本当に出る */
const COCKPIT = (() => {
  const S = new T.Scene(),
    C = new T.PerspectiveCamera(58, 16 / 9, 0.05, 20),
    G = new T.Group(),
    CY = '#5fe6d4',
    AM = '#ffb238',
    RD = '#ff5a3c',
    INK = '#f3efe6';
  S.add(G);
  const amb = new T.HemisphereLight('#b9cbe0', '#2a2f38', 1.15),
    kl = new T.DirectionalLight('#fff0dc', 1.5),
    warn = new T.PointLight(RD, 0, 5, 1.2);
  kl.position.set(-0.6, 1.4, -1);
  warn.position.set(0, 0.5, -0.5);
  S.add(amb, kl, warn);
  for (const l of [amb, kl]) l.layers.enable(1);
  let on = false,
    want = false,
    k = 0,
    n = 0,
    lx = 0,
    ly = 0,
    yaw0 = 0,
    pit0 = 0,
    crack = 0;
  const D = '#28323d',
    M = '#394654',
    L = '#51606f',
    K = '#14191f',
    Y = '#c98a2c';
  /* 部品: [幅,高,奥,x,y,z,色,すぼみ,傾きx,傾きz] */
  const body = [];
  for (const s of [-1, 1]) {
    /* 斜めの柱と、外側の壁 */
    body.push(
      [0.1, 1.75, 0.14, s * 1.17, 0.12, -1.25, D, 1, 0, s * 0.2],
      [0.03, 1.7, 0.16, s * 1.105, 0.12, -1.23, L, 1, 0, s * 0.2],
      [1.2, 2.6, 0.1, s * 1.86, 0, -1.3, K, 1, 0, s * 0.2],
      [0.12, 0.05, 0.2, s * 1.13, 0.3, -1.16, Y, 1, 0, s * 0.2],
      [0.72, 0.09, 0.14, s * 0.92, 0.72, -1.25, D, 1, 0, s * -0.42],
      /* ひじ掛け側の箱 */
      [0.44, 0.34, 0.7, s * 0.98, -0.72, -0.98, D, 0.9],
      [0.38, 0.03, 0.5, s * 0.96, -0.545, -0.98, L]
    );
    for (let i = 0; i < 4; i++) body.push([0.05, 0.03, 0.05, s * (0.84 + i * 0.08), -0.52, -1.14, i % 3 ? L : Y]);
  }
  body.push(
    [1.5, 0.1, 0.16, 0, 0.8, -1.25, D],
    [0.62, 0.05, 0.2, 0, 0.735, -1.2, L],
    [2.1, 0.3, 0.5, 0, -0.82, -1.12, D, 0.94],
    [2.0, 0.03, 0.12, 0, -0.655, -1.24, L]
  );
  for (let i = -3; i <= 3; i++) body.push([0.045, 0.05, 0.05, i * 0.08, 0.7, -1.12, i % 2 ? Y : L]);
  G.add(mesh(boxes(body), new T.MeshLambertMaterial({ vertexColors: true }), false));
  /* 計器の画面 */
  const scr = (w, h, x, y, z, rx, ry, cw, ch) => {
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t }));
    const b = mesh(boxes([[w + 0.05, h + 0.05, 0.04, 0, 0, -0.025, K]]), MAT, false),
      q = new T.Group();
    q.add(b, o);
    q.position.set(x, y, z);
    q.rotation.set(rx, ry, 0);
    G.add(q);
    return { g: c.getContext('2d'), t, w: cw, h: ch };
  };
  const A1 = scr(0.42, 0.21, -0.54, -0.455, -1.04, -0.42, 0.25, 512, 256),
    A2 = scr(0.42, 0.21, 0.54, -0.455, -1.04, -0.42, -0.25, 512, 256),
    A3 = scr(0.44, 0.162, 0, -0.485, -1.06, -0.42, 0, 512, 188);
  /* 操縦桿: 本当の入力に合わせて倒れる */
  const stick = s => {
    const q = new T.Group();
    q.add(
      mesh(
        boxes([
          [0.05, 0.26, 0.05, 0, 0.13, 0, K],
          [0.075, 0.15, 0.085, 0, 0.3, 0, L, 1.1],
          [0.03, 0.03, 0.03, 0, 0.385, -0.01, RD],
          [0.13, 0.05, 0.13, 0, 0.01, 0, D]
        ]),
        MAT,
        false
      )
    );
    q.position.set(s * 0.275, -0.66, -0.9);
    q.scale.setScalar(0.62);
    G.add(q);
    return q;
  };
  const SL = stick(-1),
    SR = stick(1);
  /* 壊れかけのひび */
  const cr = canvas(1024, 576, g => {
    g.clearRect(0, 0, 1024, 576);
    let q = 5;
    const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (const [x, y, m] of [
      [830, 150, 13],
      [170, 400, 10]
    ]) {
      for (let i = 0; i < m; i++) {
        let a = (i / m) * 6.28 + r() * 0.4,
          X = x,
          Z = y;
        const e = 4 + r() * 5;
        for (let j = 0; j < e; j++) {
          const l = 12 + r() * 34;
          g.strokeStyle = `rgba(230,244,255,${0.75 - j * 0.07})`;
          g.lineWidth = 2.4 - j * 0.24;
          g.beginPath();
          g.moveTo(X, Z);
          X += Math.cos(a) * l;
          Z += Math.sin(a) * l;
          g.lineTo(X, Z);
          g.stroke();
          a += (r() - 0.5) * 0.9;
        }
      }
    }
  });
  const glass = new T.Mesh(
    new T.PlaneGeometry(2.5, 1.45),
    new T.MeshBasicMaterial({ map: cr, transparent: true, opacity: 0, depthWrite: false })
  );
  glass.position.z = -1.3;
  G.add(glass);
  /* 窓の外に出す銃。機体の体は視界をふさぐので描かず、今持っている物だけを写して置く */
  const arm = new T.Group(),
    fl = glow0('#9ff3ff');
  fl.scale.setScalar(0.5);
  G.add(arm);
  let armK = null;
  function held() {
    const q = my.guns[me.wep],
      own = { blade: my.blade, dagger: Array.isArray(my.dag) ? my.dag[0] : my.dag, bash: my.shield },
      src = W0().type === 'drone' ? null : (q && q.o && q.o[0]) || (my.cu ? null : own[me.wep]),
      id = me.mech + me.wep + (src ? src.uuid : '');
    if (id === armK) return;
    armK = id;
    arm.clear();
    if (!src) return;
    const inv = src.matrixWorld.clone().invert(),
      g = new T.Group();
    src.updateMatrixWorld(true);
    inv.copy(src.matrixWorld).invert();
    src.traverse(o => {
      if (!o.isMesh || !o.geometry || (o.material.transparent && me.wep !== 'saber')) return;
      const c = new T.Mesh(o.geometry, (o.userData && o.userData.m0) || o.material);
      c.matrixAutoUpdate = false;
      c.matrix.multiplyMatrices(inv, o.matrixWorld);
      g.add(c);
    });
    const bx = new T.Box3();
    for (const c of g.children) {
      c.geometry.computeBoundingBox();
      bx.union(c.geometry.boundingBox.clone().applyMatrix4(c.matrix));
    }
    if (bx.isEmpty()) return;
    /* 銃口の向きを正面(-z)へそろえ、長さを決まった大きさにする */
    const mz =
        q && q.m && q.m[0] ? q.m[0].getWorldPosition(V()).applyMatrix4(inv) : bx.getCenter(V()).multiplyScalar(2),
      c = bx.getCenter(V()),
      z = bx.getSize(V()),
      ax = ['x', 'y', 'z'].reduce((a, b) => (z[a] > z[b] ? a : b)),
      d = V();
    d[ax] = Math.sign(mz[ax] - c[ax]) || 1;
    const t = new T.Group(),
      sc = Math.min(
        1.25 / Math.max(z[ax], 1),
        0.36 / Math.max(...['x', 'y', 'z'].filter(k => k !== ax).map(k => z[k]))
      );
    t.quaternion.setFromUnitVectors(d, V(0, 0, -1));
    g.position.copy(c).negate();
    t.add(g);
    t.scale.setScalar(sc);
    arm.add(t);
    fl.position.set(0, 0.03, (-z[ax] * sc) / 2 - 0.05);
    arm.add(fl);
    arm.traverse(o => o.layers.set(1));
  }
  const F = z => `900 ${z}px "Dela Gothic One","Noto Sans JP",sans-serif`;
  function gauges() {
    const wp = W0(),
      a = net.on ? ref.hp[ME()] / ref.max[ME()] : 1,
      hp = net.on ? Math.ceil(ref.hp[ME()]) : MECHS[me.mech].hp,
      low = a < 0.35,
      bl = low && Math.sin(time * 9) > 0;
    /* 左: 機体の状態 */
    let { g, w, h, t } = A1;
    g.fillStyle = '#0d1419';
    g.fillRect(0, 0, w, h);
    g.fillStyle = bl ? RD : INK;
    g.font = F(104);
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.fillText(hp, 26, 116);
    const bar = (y, v, c, m) => {
      for (let i = 0; i < m; i++) {
        g.fillStyle = i / m < v ? c : '#ffffff18';
        g.fillRect(26 + i * ((w - 52) / m), y, (w - 52) / m - 6, 38);
      }
    };
    bar(146, a, low ? RD : CY, 15);
    bar(200, me.gauge / 100, me.over ? RD : AM, 15);
    /* 機体の絵: 傷つくほど赤い */
    g.save();
    g.translate(w - 84, 24);
    g.fillStyle = low ? RD : a < 0.7 ? AM : CY;
    for (const [x, y, p, q] of [
      [26, 0, 22, 16],
      [12, 20, 50, 34],
      [-6, 20, 14, 36],
      [66, 20, 14, 36],
      [16, 58, 18, 40],
      [40, 58, 18, 40]
    ])
      g.fillRect(x, y, p, q);
    g.restore();
    t.needsUpdate = true;
    /* 右: 武器 */
    ({ g, w, h, t } = A2);
    g.fillStyle = '#0d1419';
    g.fillRect(0, 0, w, h);
    const m = wp.mag,
      q = m ? me.mags[me.wep] : 0;
    g.textAlign = 'right';
    g.fillStyle = m && q / m <= 0.25 ? AM : INK;
    g.font = F(104);
    g.fillText(m ? (me.rel ? '--' : q) : wp.type === 'melee' ? '近接' : '●', w - 26, 116);
    g.textAlign = 'left';
    g.fillStyle = CY;
    g.font = F(wp.name.length > 7 ? 24 : 32);
    g.fillText(wp.name, 26, 60);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i === me.slot ? CY : '#ffffff22';
      g.fillRect(26 + i * 40, 88, 30, 14);
    }
    const f = m ? (me.rel ? 1 - me.rel / wp.reload : q / m) : 1,
      N = m ? Math.min(30, m) : 1;
    for (let i = 0; i < N; i++) {
      g.fillStyle = i / N < f ? (me.rel ? '#ffffff88' : CY) : '#ffffff18';
      g.fillRect(26 + (i * (w - 52)) / N, 150, (w - 52) / N - (N > 1 ? 4 : 0), 76);
    }
    t.needsUpdate = true;
    /* 中央: 方位と速さ */
    ({ g, w, h, t } = A3);
    g.fillStyle = '#0d1419';
    g.fillRect(0, 0, w, h);
    const y = ((-me.yaw * 180) / PI) % 360;
    g.textAlign = 'center';
    for (let i = -7; i <= 7; i++) {
      const d = Math.round(y / 10 + i) * 10,
        x = w / 2 + (d - y) * 5.2;
      g.fillStyle = '#ffffff77';
      g.fillRect(x - 2, 14, 4, d % 30 ? 16 : 28);
      if (d % 90 === 0) {
        g.fillStyle = INK;
        g.font = F(34);
        g.fillText('北東南西'[(((d / 90) % 4) + 4) % 4], x, 78);
      }
    }
    g.fillStyle = AM;
    g.beginPath();
    g.moveTo(w / 2 - 12, 0);
    g.lineTo(w / 2 + 12, 0);
    g.lineTo(w / 2, 16);
    g.fill();
    const v = clamp(me.vel.length() / 210, 0, 1);
    for (let i = 0; i < 24; i++) {
      g.fillStyle = i / 24 < v ? (i > 17 ? AM : CY) : '#ffffff18';
      const e = 18 + i * 2.6;
      g.fillRect(24 + i * 19.5, h - 12 - e, 14, e);
    }
    t.needsUpdate = true;
  }
  const live = () => k > 0 && !photo && !me.drn && !me.dead && playing && !LAUNCH.on;
  return {
    get on() {
      return on;
    },
    toggle() {
      on = !on;
      tone('square', on ? 420 : 300, on ? 760 : 200, 0.09, 0.12);
      if (on) hiss('bandpass', 500, 1500, 0.25, 0.18);
    },
    set(v) {
      on = v;
    },
    live,
    /* 目の位置へカメラを移す */
    view(dt) {
      k = on ? 1 : 0;
      if (!live()) return false;
      const e = my.eye.getWorldPosition(tmp2).sub(me.pos),
        y = clamp(e.y, 9, 24);
      n = n ? damp(n, y, 14, dt) : y;
      cam.position.set(me.pos.x, me.pos.y + n + 0.6, me.pos.z);
      const f = V(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)),
        w = cast(cam.position, f, 6);
      cam.position.addScaledVector(f, Math.min(2.4, w - 1.2));
      cam.lookAt(tmp.copy(cam.position).add(camDir));
      camDist = 1;
      my.root.visible = false;
      return true;
    },
    draw(dt = 1 / 60) {
      if (!live()) return;
      C.aspect = innerWidth / innerHeight;
      C.updateProjectionMatrix();
      /* 首を振ると、操縦席が少し遅れて付いてくる */
      const dy = Math.atan2(Math.sin(me.yaw - yaw0), Math.cos(me.yaw - yaw0)),
        dp = me.pitch - pit0;
      yaw0 = me.yaw;
      pit0 = me.pitch;
      lx = damp(lx + clamp(dy, -0.2, 0.2) * 0.35, 0, 7, dt);
      ly = damp(ly + clamp(dp, -0.2, 0.2) * 0.35, 0, 7, dt);
      /* スコープを覗いている間は、照準器の画面だけにする */
      if (W0().scope && me.ads > 0.45) return;
      const s = calm ? 0 : shake,
        z = time;
      G.position.set(
        clamp(lx, -0.07, 0.07) + Math.sin(z * 71) * s * 0.012,
        clamp(-ly, -0.06, 0.06) + Math.sin(z * 83) * s * 0.014 - (me.ground ? 0 : 0.012),
        me.ads * 0.03 + me.recoil * 0.006 + (me.boost ? 0.012 : 0)
      );
      G.rotation.z = clamp(lx, -0.07, 0.07) * 0.5;
      const kx = (key2('KeyD') - key2('KeyA')) * 0.3,
        kz = (key2('KeyS') - key2('KeyW')) * 0.3;
      SL.rotation.z = damp(SL.rotation.z, -kx, 14, dt);
      SL.rotation.x = damp(SL.rotation.x, kz, 14, dt);
      SR.rotation.z = damp(SR.rotation.z, clamp(lx * 7, -0.35, 0.35), 14, dt);
      SR.rotation.x = damp(SR.rotation.x, clamp(-ly * 7, -0.35, 0.35), 14, dt);
      const a = net.on ? ref.hp[ME()] / ref.max[ME()] : 1;
      glass.material.opacity = a < 0.35 ? 0.95 : a < 0.6 ? 0.4 : 0;
      warn.intensity = a < 0.35 ? 2.2 + Math.sin(time * 9) * 2 : 0;
      amb.color.copy(hemi.color);
      amb.intensity = 0.5 + hemi.intensity * 0.3;
      kl.color.copy(sun.color);
      kl.intensity = sun.intensity * 0.45;
      held();
      {
        /* 構えると中央へ寄り、撃つと跳ね、持ち替えとリロードで下がる */
        const dn = me.sw > 0 || me.rel > 0 ? 1 : 0,
          h = me.ads,
          ml = me.mel;
        if (ml) {
          /* 近接: 刃物は左右へ振り抜き、それ以外は前へ突き出す */
          const u = clamp((ml.swing || 0) / 0.2, 0, 1),
            q = ml.swing < 0 ? 0 : u * u * (3 - 2 * u),
            d = (ml.i | 0) % 2 ? -1 : 1,
            cut = ['blade', 'dagger', 'saber'].includes(ml.k),
            to = (o, k, v) => (o[k] = damp(o[k], v, 34, dt));
          to(arm.position, 'x', cut ? d * lerp(0.62, -0.62, q) : 0.3);
          to(arm.position, 'y', cut ? lerp(0.12, -0.24, q) : -0.3);
          to(arm.position, 'z', cut ? -1.62 : lerp(-1.4, -2.1, Math.sin(q * PI)));
          to(arm.rotation, 'x', cut ? lerp(0.9, 0.1, q) : 0.05);
          to(arm.rotation, 'y', cut ? d * lerp(-0.5, 1.1, q) : 0.1);
          to(arm.rotation, 'z', cut ? d * lerp(-0.5, 0.7, q) : 0);
        } else {
          arm.position.x = damp(arm.position.x, lerp(0.52, 0.3, h), 14, dt);
          arm.position.y = damp(arm.position.y, lerp(-0.44, -0.4, h) - dn * 0.35, 12, dt);
          arm.position.z = -1.62 + me.recoil * 0.07;
          arm.rotation.set(0.05 + me.recoil * 0.05, 0.1 - lx * 1.5, 0);
        }
        fl.visible = me.recoil > 0.75 && W0().type === 'gun';
        fl.material.rotation = R() * 6;
      }
      if (crack++ % 4 === 0) gauges();
      ren.autoClear = false;
      ren.clearDepth();
      const u = ren.shadowMap.autoUpdate;
      ren.shadowMap.autoUpdate = false;
      /* 銃は窓の外なので先に描き、操縦席をその上に重ねる */
      C.layers.set(1);
      ren.render(S, C);
      ren.clearDepth();
      C.layers.set(0);
      ren.render(S, C);
      ren.shadowMap.autoUpdate = u;
      ren.autoClear = true;
    }
  };
  function key2(c) {
    return key[c] ? 1 : 0;
  }
})();
