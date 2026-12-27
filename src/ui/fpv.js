/* ===== 一人称視点 =====
   T で、いつもの後ろからの視点と切り替え。機体のメインカメラがそのまま画面になる。
   手前の腕と武器は本物の機体の部品を写すが、置き方は画面用に別に決める(本物の姿勢は使わない)。
   手はいつも武器を握り、ひじと肩は必ず画面の外。何も持っていない手は出さない */
const FPV = (() => {
  const S = new T.Scene(),
    C = new T.PerspectiveCamera(58, 16 / 9, 0.05, 30),
    amb = new T.HemisphereLight('#b9cbe0', '#2a2f38', 1.15),
    kl = new T.DirectionalLight('#fff0dc', 1.5),
    all = new T.Group(),
    fl = glow0('#9ff3ff');
  kl.position.set(-0.6, 1.4, 0.7);
  S.add(amb, kl, all);
  all.add(fl);
  fl.scale.setScalar(0.34);
  let on = false,
    n = 0,
    lx = 0,
    ly = 0,
    yaw0 = 0,
    pit0 = 0,
    bob = 0,
    kick = 0,
    dash = 0,
    drawn = 0,
    /* 光学迷彩で消えていく量(1=何も見えない)と、消える途中の見た目かどうか */
    fade = 0,
    glass = false,
    /* 壁走り: 壁についている手(0=なし、1=左、2=右)、出す量、持ち替えで下げる量 */
    wS = 0,
    wv = 0,
    wd = 0;
  const TB = Math.tan((29 * PI) / 180),
    I1 = V(1, 1, 1),
    inv = new T.Matrix4(),
    M = new T.Matrix4(),
    M2 = new T.Matrix4(),
    Qx = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), PI / 2),
    Q0 = new T.Quaternion(),
    BACK = V(0, 0.6, 0.8);
  /* 部品の写し。src から見た置き場所を毎コマ写すので、回る銃身や指もそのまま動く */
  class Copy {
    constructor() {
      this.g = new T.Group();
      this.g.matrixAutoUpdate = false;
      all.add(this.g);
      this.key = '';
      this.list = [];
      this.src = null;
    }
    of(src, key, skip) {
      this.g.visible = !!src;
      if (this.key === key) return;
      this.key = key;
      this.src = src;
      this.g.clear();
      this.list = [];
      const walk = o => {
        if (o !== src && skip && skip.has(o)) return;
        if (o.isMesh && o.geometry) {
          const c = new T.Mesh(o.geometry, o.material);
          c.matrixAutoUpdate = false;
          c.frustumCulled = false;
          this.g.add(c);
          this.list.push([c, o]);
        }
        for (const c of o.children) walk(c);
      };
      if (src) walk(src);
      this.top = 0;
    }
    /* 銃の一番高い所(銃から見て)。狙う時に、照準のすぐ下へ合わせる */
    high() {
      if (this.top) return this.top;
      let t = 0.5;
      const v = V();
      for (const [c, o] of this.list) {
        if (!c.visible || ((o.userData && o.userData.m0) || o.material).transparent) continue;
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) t = Math.max(t, -v.fromBufferAttribute(p, i).applyMatrix4(c.matrix).z);
      }
      return (this.top = t);
    }
    sync() {
      if (!this.g.visible) return;
      inv.copy(this.src.matrixWorld).invert();
      for (const [c, o] of this.list) {
        c.visible = true;
        for (let q = o; q && q !== this.src; q = q.parent) if (!q.visible) c.visible = false;
        const m = (o.userData && o.userData.m0) || o.material;
        c.material = glass ? CLOAK : m;
        if (glass && m.blending === T.AdditiveBlending) c.visible = false;
        c.matrix.multiplyMatrices(inv, o.matrixWorld);
      }
    }
  }
  /* 0=左、1=右。fo=前腕、up=上腕、it=持っている物 */
  /* 重装のミニガンの給弾ベルト。画面の右の外から、銃の上へ流れ込む */
  let blt = null;
  const bltG = new T.Group();
  all.add(bltG);
  const arm = [0, 1].map(() => ({ fo: new Copy(), up: new Copy(), it: new Copy(), h: V(), a: V() }));
  /* 手から肩への向き d に合わせて、骨 b(部品から見た向き)を回す。ひねりは画面の上を基準に決める */
  const bas = (y, x) => {
    const u = y.clone().normalize(),
      r = x.clone().addScaledVector(u, -x.dot(u)).normalize();
    return new T.Matrix4().makeBasis(r, u, r.clone().cross(u));
  };
  const turn = (b, d) =>
    new T.Quaternion().setFromRotationMatrix(bas(d, d.clone().cross(BACK)).multiply(bas(b, V(1, 0, 0)).transpose()));
  /* 腕をまっすぐ伸ばして置く。h=手、a=肩の目安。肩が画面に入る時は、入らなくなるまで目安を下げる */
  function reach(A, P, i, h, a, s) {
    const hv = P.hv[i],
      e = P.arms[i].f.position,
      l = (hv.length() + e.length()) * s,
      d = V();
    a = a.clone();
    for (let k = 0; k < 14; k++) {
      d.copy(h).sub(a).normalize();
      const y = h.y - d.y * l,
        z = Math.max(0, -(h.z - d.z * l));
      if (y < -TB * z - 0.1) break;
      a.y -= 0.15;
    }
    const q = turn(hv, d),
      el = h.clone().addScaledVector(d, -hv.length() * s),
      sc = I1.clone().multiplyScalar(s);
    A.fo.g.matrix.compose(el, q, sc);
    const q2 = turn(e, d);
    A.up.g.matrix.compose(el.clone().addScaledVector(d, -e.length() * s), q2, sc);
  }
  /* 腕と手の長さ。カスタム機は組んだ腕を使う */
  function body() {
    const c = my.cu && me.mech === 'cus' ? my.cu : null,
      g = c ? c.hold.rig : my.rig;
    if (!g || !g.hv || me.mech === 'quad' || me.mech === 'dango') return { arms: [], hv: [], c };
    return { arms: c ? c.arms : [my.aL, my.aR], hv: [g.hv.L, g.hv.R], c };
  }
  /* いま手にある物: [左, 右] と、銃の構え H */
  function gear(P) {
    const w = me.wep,
      ml = me.mel,
      out = [null, null],
      /* 団子の連装機関砲は、ライフルの形で見せる */
      G = my.guns[w === 'cannon' && !P.c ? 'rifle' : w];
    let id = w,
      o = (G && G.o) || [];
    if (P.c) {
      /* 肩の武器を使う間も、手の物はそのまま */
      const g = P.c.gear[P.c.last];
      if (g && g.hand.length) {
        id = g.id;
        o = g.hand;
      } else if (P.arms.length) o = [];
    }
    if (w === 'nade' || me.thr > 0) out[0] = my.ball;
    if (w === 'nade' && !P.c) return { id: w, out };
    if (P.c && w === 'nade') o = P.arms.length ? o : [];
    const al = { launcher: 'shotgun', flamer: 'rifle', mega: 'beam', cannon: 'rifle' }[id] || id,
      H = RIG.HOLD[al];
    if (me.mech === 'guard' && (w === 'bash' || me.guard)) out[0] = my.shield;
    if (P.c && ((ml && ml.k === 'bash') || me.guard)) out[0] = P.arms[0] ? P.arms[0].f : null;
    if (!P.c && ['blade', 'spear', 'saw'].includes(melBase(w))) out[0] = my.blade;
    else if (!P.c && melBase(w) === 'dagger') [out[0], out[1]] = my.dag;
    else if (o.length && id !== 'swarm' && id !== 'drone') {
      out[1] = o[0];
      if (o[1] && !out[0]) out[0] = o[1];
    }
    return { id, H, out };
  }
  /* 刃はこぶしの親指側から出るので、前腕に対して起こす */
  const QB = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.95),
    QC = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.3);
  /* 腕の写しから外す物(武器は別に写す) */
  function held(P) {
    const s = new Set([my.blade, ...my.dag, my.ball, my.shield]);
    for (const k in my.guns) for (const o of my.guns[k].o) s.add(o);
    if (P.c) for (const k in P.c.gear) for (const o of [...P.c.gear[k].hand, ...P.c.gear[k].back]) s.add(o);
    s.delete(undefined);
    return s;
  }
  const flying = () => LAUNCH.on && LAUNCH.out,
    live = () => on && !photo && !me.drn && !me.dead && (LAUNCH.on ? flying() : playing);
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
    S,
    arm,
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
    /* rise: 出撃の時に、下から構え上げる量(0=画面の外、1=いつもの位置) */
    draw(rise = live() ? 1 : 0) {
      if (rise <= 0) return;
      const dt = clamp(time - drawn, 0, 0.05),
        dy = Math.atan2(Math.sin(me.yaw - yaw0), Math.cos(me.yaw - yaw0)),
        dp = me.pitch - pit0;
      drawn = time;
      yaw0 = me.yaw;
      pit0 = me.pitch;
      lx = damp(lx + clamp(dy, -0.2, 0.2) * 0.3, 0, 9, dt);
      ly = damp(ly + clamp(dp, -0.2, 0.2) * 0.3, 0, 9, dt);
      /* スコープを覗いている間は、照準器の画面だけにする */
      if (W0().scope && me.ads > 0.45) return;
      /* 光学迷彩: ガラスのように透けてから、手も武器もすっかり消える */
      const hid = !!me.hid || my.sk === CLOAK;
      fade = damp(fade, hid ? 1 : 0, hid ? 9 : 16, dt);
      glass = hid || fade > 0.3;
      if (hid && fade > 0.96) return;
      C.aspect = innerWidth / innerHeight;
      C.updateProjectionMatrix();
      const P = body(),
        { id, H, out } = gear(P),
        h = me.ads,
        ml = me.mel,
        sp = Math.hypot(me.vel.x, me.vel.z),
        go = me.ground && !me.boost ? clamp(sp / 50, 0, 1) : 0,
        rl = me.rel > 0 ? 1 : 0,
        s0 = calm ? 0 : shake,
        /* 持ち替え: 下から構え上げる */
        up = 1 - clamp(me.sw * 4, 0, 1),
        /* 壁の向きを画面から見た向きに直す */
        wn = me.wr ? me.wr.n.clone().applyQuaternion(cam.quaternion.clone().invert()) : null,
        /* 手をつく先(少し前)に壁がなければ、手は出さない */
        ahead =
          wn &&
          cast(
            cam.position
              .clone()
              .addScaledVector(
                V(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)).addScaledVector(
                  me.wr.n,
                  me.wr.n.x * Math.sin(me.yaw) + me.wr.n.z * Math.cos(me.yaw)
                ),
                6
              ),
            me.wr.n.clone().negate(),
            9
          ) < 8,
        side = !ahead || ml || me.guard || !P.arms.length || Math.abs(wn.x) < 0.45 ? 0 : wn.x < 0 ? 2 : 1,
        want = me.thr > 0 && side === 1 ? 0 : side;
      if (want !== wS && (want === 2 || wS === 2)) {
        /* 銃を反対の手へ持ち替える: 一度下げて、上げ直す */
        wd = damp(wd, 1, 30, dt);
        if (wd > 0.75) wS = want;
      } else {
        if (want || wv < 0.05) wS = want;
        wd = damp(wd, 0, 14, dt);
      }
      wv = damp(wv, want && want === wS ? 1 : 0, 15, dt);
      if (wS === 2) {
        out[0] = out[1] || out[0];
        out[1] = null;
      } else if (wS === 1 && out[0]) {
        out[1] = out[1] || out[0];
        out[0] = null;
      }
      bob += dt * (4 + go * 5);
      kick = damp(kick, me.recoil, 30, dt);
      dash = damp(dash, me.boost && !h && me.recoil < 0.1 ? 1 : 0, 9, dt);
      all.position.set(
        clamp(lx, -0.07, 0.07) + Math.sin(bob) * 0.012 * go * (1 - h) + Math.sin(time * 71) * s0 * 0.006,
        clamp(-ly, -0.05, 0.05) -
          Math.abs(Math.cos(bob)) * 0.014 * go * (1 - h) +
          Math.sin(time * 1.7) * 0.003 -
          (1 - rise) * 0.7 -
          (ml ? 0 : (1 - up) * 0.35),
        0
      );
      all.rotation.z = damp(all.rotation.z, clamp(lx * 0.6, -0.06, 0.06), 10, dt);
      my.root.updateMatrixWorld(true);
      const skip = held(P),
        key = me.mech + id + (ref.round || 0);
      const show = i => {
        const A = arm[i],
          a = P.arms[i],
          it = out[i];
        A.it.of(it && a && it === a.f ? null : it, it ? key + it.uuid : '-');
        if (it && a && it === a.f) A.it.g.visible = false;
        return [A, a];
      };
      const limb = (i, yes) => {
        const A = arm[i],
          a = P.arms[i];
        if (!yes || !a) {
          A.fo.g.visible = A.up.g.visible = false;
          return false;
        }
        A.fo.of(a.f, key + a.f.uuid, skip);
        A.up.of(a.u, key + a.u.uuid, new Set([a.f]));
        return true;
      };
      fl.visible = bltG.visible = false;
      const flash = (A, w) => {
        const g = my.guns[w],
          m = g && g.m && g.m[A.it.src === g.o[1] ? 1 : 0];
        if (!m || glass || me.recoil < 0.75 || me.wep !== w) return;
        fl.visible = true;
        m.getWorldPosition(fl.position).applyMatrix4(M.copy(A.it.src.matrixWorld).invert()).applyMatrix4(A.it.g.matrix);
        fl.material.rotation = R() * 6;
      };
      for (const i of [0, 1]) show(i);
      /* 銃を持つ手。右の壁に手をついている間は左 */
      const hi = wS === 2 ? 0 : 1,
        mx = hi ? 1 : -1;
      if (H && out[hi] && !(ml && out[0])) {
        /* 銃: まっすぐ前へ向け、右手で握り、左手を前に添える */
        arm[hi].it.sync();
        const o = out[hi],
          sc = o.scale.x || 1,
          s = 0.115,
          two = H.l && !wS && !out[0] && !(me.mech === 'guard' && ['pistol', 'uzi'].includes(id)),
          big = H.b || 0,
          /* 2丁持ちの左の銃 */
          o2 = !wS && !!out[0] && out[0] === (my.guns[id] && my.guns[id].o[1]),
          px = lerp(id === 'bazooka' ? 0.38 : 0.31, o2 ? 0.2 : 0, h) * mx,
          py = lerp(id === 'bazooka' ? -0.33 : -0.29, -0.025 - arm[hi].it.high() * s * sc, h) - dash * 0.05 - wd * 0.5,
          pz = lerp(big ? -0.72 : -0.8, -0.66, h) + kick * 0.05,
          q = new T.Quaternion().setFromEuler(
            new T.Euler(
              kick * 0.05 - rl * 0.3 - dash * 0.1,
              (lerp(0.05, 0, h) + dash * 0.16) * mx,
              (rl * 0.3 + dash * 0.1) * mx
            )
          ),
          at = v =>
            V(v[0] * mx, v[1], v[2])
              .multiplyScalar(s * sc)
              .applyQuaternion(q)
              .add(V(px, py, pz));
        for (const i of [0, 1]) {
          const A = arm[i],
            pair = !wS && i === 0 && out[0] === (my.guns[id] && my.guns[id].o[1]) && !!out[0];
          if (i === hi || pair) {
            const p = V(pair ? -px : px, py, pz);
            A.it.g.matrix.compose(p, q.clone().multiply(Qx), I1.clone().multiplyScalar(s * sc));
            A.it.sync();
            const r = at(H.r);
            if (pair) r.x -= px * 2;
            if (limb(i, true)) reach(A, P, i, r, V(pair ? -0.62 : 0.62 * mx, -0.95, 0.1), s);
            flash(A, id);
          } else if (two) {
            /* リロード中は、左手だけ下へ弾倉を取りに行く */
            const t = at(H.l);
            if (rl) t.add(V(-0.05, -0.32 * Math.abs(Math.sin(me.rel * 3.2)), 0.12));
            if (limb(0, true)) reach(A, P, 0, t, V(-0.62, -0.95, 0), s);
          } else if (!out[i]) limb(i, false);
        }
        if (!wS && out[0] && out[0] !== (my.guns[id] && my.guns[id].o[1])) hand(0);
      } else {
        for (const i of [0, 1]) hand(i);
        /* 両手で持つ武器: 反対の手も、武器の握りへ伸ばす */
        const b = TWOH[id],
          i = out[0] ? 0 : 1;
        if (b && out[i] && !out[1 - i] && !wS && me.mech !== 'heavy' && limb(1 - i, true)) {
          const t = V(b.off[0], b.off[1], b.off[2]).applyMatrix4(arm[i].it.g.matrix);
          reach(arm[1 - i], P, 1 - i, t, V(i ? -0.55 : 0.55, -1, 0.1), 0.1);
        }
      }
      /* 手や前腕に付いている物: 刃、ダガー、盾、グレネード、ミニガンなど。腕ごと動かす */
      function hand(i) {
        const A = arm[i],
          o = out[i],
          m = i ? 1 : -1;
        if (!o) {
          limb(i, false);
          return;
        }
        const s = 0.1,
          p = V(0.4 * m, -0.36, -0.8),
          a = o === my.blade || (P.c && CUTK.includes(id)) ? V(0.62 * m, -0.8, 0.45) : V(0.5 * m, -1, -0.25),
          k = ml ? melBase(ml.k) : '',
          cut = ['blade', 'saber', 'dagger'].includes(k),
          mine = ml && (cut ? k !== 'dagger' || ((ml.i | 0) % 2 ? i === 1 : i === 0) : true);
        if (mine) {
          const u = clamp((ml.swing || 0) / 0.2, 0, 1),
            e = ml.swing < 0 ? 0 : u * u * (3 - 2 * u);
          if (cut) {
            if ((ml.i | 0) === (ml.k === 'katana' ? 1 : 2)) {
              /* とどめ: 上から振り下ろす */
              p.set(0.12 * m, lerp(0.05, -0.3, e), -0.85);
              a.set(0.3 * m, lerp(-1.1, -0.5, e), lerp(-0.75, 0.2, e));
            } else {
              const f = k !== 'dagger' && (ml.i | 0) % 2 ? 1 - e : e;
              p.set(lerp(0.5, -0.32, f) * m, lerp(-0.12, -0.3, f), -0.85);
              a.set(lerp(0.3, 0.45, f) * m, -0.95, lerp(-0.6, -0.55, f));
            }
          } else {
            /* 突く・殴る */
            p.set(0.16 * m, -0.24, lerp(-0.62, -1.15, Math.sin(e * PI * 0.75)));
            if (o === my.blade || (P.c && CUTK.includes(id))) a.set(0.5 * m, -0.12, 0.9);
            else a.set(0.5 * m, -0.75, 0.2);
          }
        } else if (o === my.shield || (P.arms[i] && o === P.arms[i].f)) {
          p.set(0.27 * m, -0.2, -0.85);
          a.set(0.4 * m, -1.1, -0.4);
        } else if (o === my.ball) {
          const t = me.thr > 0 ? clamp(1 - me.thr / 0.35, 0, 1) : 0;
          p.set(lerp(0.36, 0.12, t) * m, -0.3 + Math.sin(t * PI) * 0.22, lerp(-0.8, -1.05, t));
          a.set(0.5 * m, -1, -0.1);
        } else if (['mini', 'pile', 'hammer', 'drill', 'charge'].includes(id)) {
          p.set(0.36 * m, -0.36 - rl * 0.1, -0.78 + kick * 0.05);
          a.set(0.42 * m, -0.52, 0.2);
        }
        /* 両手持ち: もう片方の手も見えるように寄せる。チェーンソーは、腕が前をふさがないよう低くする */
        if (TWOH[id]) {
          if (id === 'saw') {
            p.y -= mine ? 0.16 : 0.2;
            p.x += 0.06 * m;
          } else if (!mine) {
            p.y += 0.1;
            p.x -= 0.08 * m;
          }
        }
        p.y -= wd * 0.5;
        const has = limb(i, true);
        if (!has) {
          /* 腕のない機体(四脚など)は、台座の銃だけを低く出す */
          A.it.g.matrix.compose(V(0.34 * m, -0.34, -0.85 + kick * 0.05), Qx, I1.clone().multiplyScalar(0.1));
          A.it.sync();
          flash(A, id);
          return;
        }
        reach(A, P, i, p, a, s);
        if (o === P.arms[i].f) return;
        if (o === my.ball && !my.ball.visible) A.it.g.visible = false;
        if (id === 'mini' && me.mech === 'heavy' && !glass) bltG.visible = true;
        /* 前腕から見た持ち物の位置。刃の向きは、本物の姿勢に合わせた回転を外して使う */
        M.identity();
        for (let q = o; q && q !== P.arms[0].f && q !== P.arms[1].f; q = q.parent)
          M.premultiply(
            M2.compose(
              q.userData.p0 || q.position,
              q === my.blade || (P.c && q === o && CUTK.includes(id))
                ? mine && !cut
                  ? QC
                  : QB
                : q.userData.p0
                  ? Q0
                  : q.quaternion,
              q.scale
            )
          );
        A.it.g.matrix.multiplyMatrices(A.fo.g.matrix, M);
        A.it.sync();
        if (bltG.visible) {
          if (!blt) bltG.add(...(blt = beltMake(30)));
          const e = V(0.2, -0.75, -1.05).applyMatrix4(A.it.g.matrix);
          for (const q of blt) q.scale.setScalar(s * 0.7);
          beltRun(
            blt,
            my.beltU || 0,
            my.beltV || 0,
            [
              [e.x + 0.72, e.y - 0.34, e.z + 0.1],
              [e.x + 0.5, e.y + 0.22, e.z + 0.02],
              [e.x + 0.1, e.y + 0.22, e.z],
              [e.x, e.y, e.z]
            ],
            s
          );
        }
        flash(A, id);
      }
      /* 壁についた手。画面の中の壁とぴったり合うように、本物の壁の位置から置き場所を出す */
      let undo = null;
      if (wS && wn && wv > 0.02) {
        const i = wS - 1,
          m = i ? 1 : -1,
          s = 0.115,
          g = P.c ? P.c.hold.rig : my.rig,
          hd = g.hands && g.hands[i ? 'R' : 'L'];
        if (hd && hd.G.parent && limb(i, true)) {
          const n = me.wr.n,
            l = Math.max(1.6, cam.position.clone().sub(me.pos).dot(n) + 4 + (me.wr.g || 0)),
            f = V(0, 0, -1).addScaledVector(wn, wn.z).normalize(),
            u = V(0, 1, 0).applyQuaternion(cam.quaternion.clone().invert()),
            fd = u.clone().addScaledVector(f, 0.55).normalize(),
            p = wn
              .clone()
              .multiplyScalar(-(l - 0.42 * hd.k) * s)
              .addScaledVector(f, 0.62 + Math.sin(time * 11) * 0.012)
              .addScaledVector(u, -0.1 - (1 - wv) * 0.7)
              .addScaledVector(fd, -0.72 * hd.k * s);
          reach(arm[i], { arms: P.arms, hv: [hd.wr, hd.wr] }, i, p, V(0.2 * m, -0.9, 0.1), s);
          undo = handUndo(hd);
          openHand(
            hd,
            new T.Quaternion().setFromRotationMatrix(M2.extractRotation(arm[i].fo.g.matrix)),
            wn.clone().negate(),
            fd
          );
          hd.G.parent.updateMatrixWorld(true);
        }
      }
      for (const A of arm) {
        A.fo.sync();
        A.up.sync();
      }
      if (undo) undo();
      if (glass) {
        grabScreen();
        CLOAK.uniforms.k.value = hid ? 1 - fade : 1;
      }
      amb.color.copy(hemi.color);
      amb.intensity = 0.7 + hemi.intensity * 0.5;
      kl.color.copy(sun.color);
      kl.intensity = sun.intensity * 0.6;
      ren.autoClear = false;
      ren.clearDepth();
      const u = ren.shadowMap.autoUpdate;
      ren.shadowMap.autoUpdate = false;
      ren.render(S, C);
      CLOAK.uniforms.k.value = 1;
      ren.shadowMap.autoUpdate = u;
      ren.autoClear = true;
    }
  };
})();
