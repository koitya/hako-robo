/* ===== 一人称視点 =====
   T で、いつもの後ろからの視点と切り替え。機体のメインカメラがそのまま画面になる。
   手前の腕と武器は、本物の機体の部品を毎コマ写しているので、回る銃身や指の動きもそのまま出る */
const FPV = (() => {
  const S = new T.Scene(),
    C = new T.PerspectiveCamera(58, 16 / 9, 0.05, 30),
    amb = new T.HemisphereLight('#b9cbe0', '#2a2f38', 1.15),
    kl = new T.DirectionalLight('#fff0dc', 1.5),
    all = new T.Group(),
    fl = glow0('#9ff3ff');
  kl.position.set(-0.6, 1.4, 0.7);
  S.add(amb, kl, all);
  fl.scale.setScalar(0.34);
  let on = false,
    n = 0,
    lx = 0,
    ly = 0,
    yaw0 = 0,
    pit0 = 0,
    bob = 0,
    kick = 0;
  /* 片腕ぶん。hold=動かす台、fit=向きと大きさ、list=[写し, 本物] */
  const side = () => {
      const hold = new T.Group(),
        fit = new T.Group();
      hold.add(fit);
      all.add(hold);
      /* ひじから先が宙に浮かないよう、画面の外の肩までつなぐ上腕 */
      const up = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 1), new T.MeshLambertMaterial({ color: '#2b323b' }));
      up.frustumCulled = false;
      all.add(up);
      return { hold, fit, up, list: [], key: '', src: null, limb: null, tip: V(0, 0, -0.7) };
    },
    RT = side(),
    LF = side(),
    inv = new T.Matrix4(),
    bx = new T.Box3(),
    b1 = new T.Box3();
  const seen = (o, top) => {
    for (let p = o; p; p = p.parent) {
      if (!p.visible) return false;
      if (p === top) return true;
    }
    return true;
  };
  /* limb=腕、grip=持っている物(なければ腕そのもの)。持っている物の先が画面の奥を向くように置く */
  function copy(A, limb, grip, id) {
    if (A.key === id) return;
    A.key = id;
    A.fit.clear();
    A.list = [];
    A.src = grip || limb;
    A.limb = limb;
    if (!limb) return;
    limb.traverse(o => {
      if (!o.isMesh || !o.geometry || o.isSprite) return;
      const c = new T.Mesh(o.geometry, o.material);
      c.matrixAutoUpdate = false;
      c.frustumCulled = false;
      A.fit.add(c);
      A.list.push([c, o]);
    });
    inv.copy(A.src.matrixWorld).invert();
    bx.makeEmpty();
    A.src.traverse(o => {
      if (!o.isMesh || !o.geometry || o.material.transparent || !seen(o, A.src)) return;
      o.geometry.computeBoundingBox();
      bx.union(b1.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv));
    });
    const f = V(0, -1, 0),
      u = V(0, 0, -1);
    let l = 6,
      mz = null;
    A.tip.set(0, 0, -0.5);
    if (grip && !bx.isEmpty()) {
      const z = bx.getSize(V()),
        c = bx.getCenter(V()),
        g = my.guns[me.wep],
        m = g && g.m && g.o && g.m[g.o.indexOf(grip)],
        e = m ? m.getWorldPosition(V()).applyMatrix4(inv) : c.clone().multiplyScalar(2),
        ax = ['x', 'y', 'z'].reduce((a, b) => (z[a] > z[b] ? a : b));
      l = z[ax];
      if (m) mz = e;
      f.set(0, 0, 0);
      f[ax] = Math.sign(e[ax] - (m ? c[ax] : 0)) || -1;
      if (ax === 'z') u.set(0, 1, 0);
    }
    /* f を奥(-z)、u を上(+y)へ */
    const r = V().crossVectors(f, u).normalize(),
      M = new T.Matrix4().makeBasis(r, u, f.clone().negate());
    A.fit.quaternion.setFromRotationMatrix(M).invert();
    const s = Math.min(clamp(l * 0.1, 0.62, 1.05) / Math.max(l, 1), W0().type === 'melee' ? 0.1 : 1);
    A.fit.scale.setScalar(grip ? s : 0.1);
    if (mz) A.tip.copy(mz).multiplyScalar(s).applyQuaternion(A.fit.quaternion);
  }
  function sync(A) {
    if (!A.src) return;
    inv.copy(A.src.matrixWorld).invert();
    for (const [c, o] of A.list) {
      c.visible = seen(o, my.root.parent) || seen(o, A.src.parent);
      c.material = (o.userData && o.userData.m0) || o.material;
      c.matrix.multiplyMatrices(inv, o.matrixWorld);
    }
  }
  /* 今の武器を、どちらの腕が持っているか */
  function gear() {
    const w = me.wep,
      g = my.guns[w],
      t = W0().type,
      own = { blade: my.blade, dagger: my.dag[0] },
      G = t === 'drone' ? null : (g && g.o && g.o[0]) || (my.cu ? null : own[w]) || null,
      G2 = (g && g.o && g.o[1]) || (w === 'dagger' && !my.cu ? my.dag[1] : null),
      of = o => {
        for (let p = o; p; p = p.parent) if (p === my.aR.f || p === my.aL.f) return p;
        return o;
      },
      a = G ? of(G) : ['bash', 'tackle'].includes(w) ? my.aL.f : my.aR.f,
      k = me.mech + w + me.guard;
    copy(RT, a, G, k + (G ? G.uuid : ''));
    const other = a === my.aL.f ? my.aR.f : my.aL.f;
    copy(LF, G2 ? of(G2) : other, G2, k + 'L' + (G2 ? G2.uuid : ''));
    return { t, G2, two: !G2 && t === 'gun' && !['pistol', 'revolver', 'uzi', 'mini', 'swarm'].includes(w) };
  }
  const live = () => on && !photo && !me.drn && !me.dead && playing && !LAUNCH.on;
  return {
    get on() {
      return on;
    },
    toggle() {
      on = !on;
      tone('square', on ? 420 : 300, on ? 760 : 200, 0.09, 0.12);
    },
    set(v) {
      on = v;
    },
    live,
    /* 目の位置へカメラを移す */
    view(dt) {
      if (!live()) return false;
      const y = clamp(my.eye.getWorldPosition(tmp2).y - me.pos.y, 9, 24);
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
      const dy = Math.atan2(Math.sin(me.yaw - yaw0), Math.cos(me.yaw - yaw0)),
        dp = me.pitch - pit0;
      yaw0 = me.yaw;
      pit0 = me.pitch;
      lx = damp(lx + clamp(dy, -0.2, 0.2) * 0.3, 0, 9, dt);
      ly = damp(ly + clamp(dp, -0.2, 0.2) * 0.3, 0, 9, dt);
      /* スコープを覗いている間は、照準器の画面だけにする */
      if (W0().scope && me.ads > 0.45) return;
      C.aspect = innerWidth / innerHeight;
      C.updateProjectionMatrix();
      const q = gear(),
        h = me.ads,
        ml = me.mel,
        sp = Math.hypot(me.vel.x, me.vel.z),
        go = me.ground && !me.boost ? clamp(sp / 50, 0, 1) : 0,
        dn = me.sw > 0 ? 1 : 0,
        rl = me.rel > 0 ? 1 : 0,
        s = calm ? 0 : shake;
      sync(RT);
      sync(LF);
      bob += dt * (4 + go * 5);
      kick = damp(kick, me.recoil, 30, dt);
      /* 全体: 歩きの揺れ、振り向きの遅れ、ダッシュの傾き */
      all.position.set(
        clamp(lx, -0.09, 0.09) + Math.sin(bob) * 0.014 * go * (1 - h) + Math.sin(time * 71) * s * 0.008,
        clamp(-ly, -0.07, 0.07) -
          Math.abs(Math.cos(bob)) * 0.018 * go * (1 - h) +
          Math.sin(time * 1.7) * 0.003 +
          clamp(-me.vel.y * 0.0005, -0.03, 0.04),
        0
      );
      all.rotation.z = damp(all.rotation.z, clamp(lx * 0.8, -0.08, 0.08) + (me.boost ? 0.03 : 0), 10, dt);
      const set = (A, x, y, z, a, b, c, k = 16) => {
        const p = A.hold.position,
          r = A.hold.rotation;
        p.set(damp(p.x, x, k, dt), damp(p.y, y, k, dt), damp(p.z, z, k, dt));
        r.set(damp(r.x, a, k, dt), damp(r.y, b, k, dt), damp(r.z, c, k, dt));
      };
      LF.hold.visible = true;
      if (ml) {
        /* 近接: 刃物は左右へ振り抜き、それ以外は前へ突き出す */
        const u = clamp((ml.swing || 0) / 0.2, 0, 1),
          e = ml.swing < 0 ? 0 : u * u * (3 - 2 * u),
          d = (ml.i | 0) % 2 ? -1 : 1;
        if (['blade', 'dagger', 'saber'].includes(ml.k))
          set(
            RT,
            d * lerp(0.55, -0.5, e),
            lerp(-0.02, -0.38, e),
            -1.1,
            lerp(0.95, 0.1, e),
            d * lerp(-0.5, 1.1, e),
            d * lerp(-0.5, 0.7, e),
            40
          );
        else set(RT, 0.22, -0.32, lerp(-0.8, -1.5, Math.sin(e * PI)), 0.05, 0.1, 0, 40);
        LF.hold.visible = !!q.G2;
        if (q.G2) set(LF, -d * lerp(0.55, -0.4, e), -0.3, -1, lerp(0.9, 0.1, e), -d * lerp(-0.5, 1, e), 0, 40);
      } else {
        const gun = q.t === 'gun';
        set(
          RT,
          lerp(gun ? 0.34 : 0.42, gun && !q.G2 ? 0.02 : 0.3, h),
          lerp(q.t === 'drone' ? -0.5 : -0.34, -0.285, h) - dn * 0.4 - rl * 0.1,
          lerp(-0.92, -0.8, h),
          (gun ? 0 : q.t === 'drone' ? -0.15 : 0.35) - dn * 0.6 - rl * 0.35,
          lerp(0.05, 0, h),
          rl * -0.35 + (gun ? 0 : -0.15)
        );
        if (q.G2) set(LF, -0.36, -0.34 - dn * 0.4 - rl * 0.2, -0.92, -dn * 0.6 - rl * 0.4, -0.05, rl * 0.3);
        else if (me.guard) set(LF, -0.24, -0.16, -0.95, 0.9, 0.5, 0);
        else if (q.two) {
          /* 銃身の下へ左手を添える。リロード中は弾倉のあたりへ動く */
          const v = RT.hold.position;
          set(LF, v.x - 0.3, v.y - 0.26 + rl * Math.sin(time * 9) * 0.06, v.z + 0.14 + rl * 0.1, 0.35, -0.55, 0.25);
        } else set(LF, -0.5, -0.5, -0.85, 0.3, -0.2, 0.1);
      }
      RT.fit.position.z = kick * 0.09;
      RT.hold.rotation.x += kick * 0.035;
      for (const [A, x] of [
        [RT, 0.5],
        [LF, -0.5]
      ]) {
        A.up.visible = (!!ml || (me.guard && A === LF)) && !!A.limb && A.hold.visible && A.list.length > 0;
        if (!A.up.visible) continue;
        A.hold.updateMatrix();
        A.fit.updateMatrix();
        inv.copy(A.src.matrixWorld).invert();
        const e = A.limb.getWorldPosition(tmp).applyMatrix4(inv).applyMatrix4(A.fit.matrix).applyMatrix4(A.hold.matrix),
          b = tmp2.set(x, -0.95, -0.15);
        A.up.scale.z = e.distanceTo(b);
        A.up.position.copy(e).add(b).multiplyScalar(0.5);
        A.up.quaternion.setFromUnitVectors(V(0, 0, 1), b.sub(e).normalize());
      }
      fl.visible = me.recoil > 0.75 && q.t === 'gun';
      if (fl.parent !== RT.hold) RT.hold.add(fl);
      fl.position.copy(RT.tip);
      fl.material.rotation = R() * 6;
      amb.color.copy(hemi.color);
      amb.intensity = 0.7 + hemi.intensity * 0.5;
      kl.color.copy(sun.color);
      kl.intensity = sun.intensity * 0.6;
      ren.autoClear = false;
      ren.clearDepth();
      const u = ren.shadowMap.autoUpdate;
      ren.shadowMap.autoUpdate = false;
      ren.render(S, C);
      ren.shadowMap.autoUpdate = u;
      ren.autoClear = true;
    }
  };
})();
