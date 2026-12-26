/* 機体工房の画面。形のデータは data.js、部品の形の計算は model.js */
{
  const $ = i => document.getElementById(i),
    KEY = 'hako-kobo-v2',
    DEG = PI / 180,
    cp = q => JSON.parse(JSON.stringify(q)),
    r3 = v => Math.round(v * 1000) / 1000;
  let D = null,
    sel = -1,
    side = 1,
    tool = 'move',
    jsel = 'shoulder',
    dot = -1,
    /* 曲面とパイプも、断面の点ではなく「かご」で直す時は true */
    cage = false,
    /* かごを左右対称に動かす */
    sym = true,
    /* Shift で一緒に選んだ部品。選んでいる物(sel)の動きについてくる */
    more = [],
    hist = [],
    redos = [];
  try {
    D = parseMech(localStorage.getItem(KEY) || '');
  } catch {}
  let mt = 0;
  const say = t => {
    $('msg').textContent = t;
    clearTimeout(mt);
    if (t) mt = setTimeout(() => ($('msg').textContent = ''), 4500);
  };
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(D));
    } catch {}
  };
  const mark = () => {
    const j = JSON.stringify(D);
    if (hist[hist.length - 1] === j) return;
    hist.push(j);
    if (hist.length > 100) hist.shift();
    redos = [];
  };
  const step = (A, B, t) => {
    const now = JSON.stringify(D);
    let q = A.pop();
    while (q === now) q = A.pop();
    if (!q) return say(t);
    B.push(now);
    D = JSON.parse(q);
    more = [];
    if (sel >= D.parts.length) sel = -1;
    all();
  };
  const undo = () => step(hist, redos, 'これ以上は戻せないよ'),
    redo = () => step(redos, hist, 'やり直せる物はないよ');

  /* ===== 3D ===== */
  const ren = new T.WebGLRenderer({ canvas: $('gl'), antialias: true });
  ren.setPixelRatio(Math.min(devicePixelRatio, 2));
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color('#e79c7b');
  scene.add(new T.HemisphereLight('#fff3e6', '#a08a80', 1.7));
  const sun = new T.DirectionalLight('#fff2dc', 2.1);
  sun.position.set(-16, 34, 24);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 24, bottom: -10, far: 100 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const back = new T.DirectionalLight('#cfe0ff', 1);
  back.position.set(18, 12, -22);
  scene.add(back);
  const floor = new T.Mesh(
    new T.CircleGeometry(14, 64).rotateX(-PI / 2),
    new T.MeshLambertMaterial({ color: '#d68a6b' })
  );
  floor.receiveShadow = true;
  scene.add(floor);
  const cam = new T.PerspectiveCamera(28, 1, 0.5, 300),
    orb = { a: 0.6, p: 0.12, d: 45, t: V(0, 9.4, 0) };
  const mats = {};
  function matOf(q, c, col, smooth) {
    const k = [q, c, col, smooth].join();
    if (mats[k]) return mats[k];
    if (q === 'glow' || q === 'lit') return (mats[k] = new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }));
    return (mats[k] = new T.MeshStandardMaterial({
      color: c,
      map: q === 'paint' ? MODEL.panel : q === 'metal' || q === 'mech' ? MODEL.metal : null,
      vertexColors: col && q !== 'glass',
      roughness: { glass: 0.1, metal: 0.4, matte: 0.85 }[q] ?? 0.5,
      metalness: { glass: 0.5, metal: 0.45, matte: 0.05 }[q] ?? 0.18,
      flatShading: !smooth,
      side: T.DoubleSide
    }));
  }
  /* model.js の道具が返す {種類,色} を本物の材質にする */
  const dress = g =>
    g.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      const m = o.material;
      if (!m.isMaterial) o.material = matOf(m.k, m.c, !!o.geometry.attributes.color, false);
    });
  const free = g => g.traverse(o => o.geometry && o.geometry.dispose());
  /* 部品1つの形。s は中で掛ける */
  function shape(p) {
    const g = new T.Group(),
      s = p.s,
      add = (geo, smooth, c = p.c, q = p.q) => {
        const m = new T.Mesh(geo, matOf(q, c, !!geo.attributes.color, smooth));
        g.add(m);
        return m;
      };
    if (p.t === 'curve') {
      add(MODEL.hull(p.ax, p.S, { bul: p.bul }), true);
      for (const [a, w, c] of p.bn || [])
        add(MODEL.hull(p.ax, p.S, { a, b: Math.min(1, a + w), grow: 0.02, m: 3, bul: p.bul }), true, c, 'matte');
      g.scale.set(...s);
    } else if (p.t === 'box') {
      const b = Math.min(p.bv, Math.min(...s) * 0.3);
      add(MODEL.blob(s[0], s[1], s[2], { b, top: p.tx, tz: p.tz, bz: 1, sh: p.sh }), false);
    } else if (p.t === 'cyl') {
      add(MODEL.cyl(Math.max(0.02, (s[0] / 2) * p.tp), s[0] / 2, s[1], 'y', 24), true);
      g.scale.z = s[2] / s[0];
    } else if (p.t === 'ball') {
      add(MODEL.skinG(new T.SphereGeometry(0.5, 28, 18)), true).geometry.setAttribute(
        'normal',
        new T.SphereGeometry(0.5, 28, 18).toNonIndexed().attributes.normal
      );
      g.scale.set(...s);
    } else if (p.t === 'ring') {
      add(new T.TorusGeometry(0.5, p.tk * 0.5, 12, 40).rotateX(PI / 2), true);
      g.scale.set(...s);
    } else if (p.t === 'nozzle') {
      MODEL.nozzle(g, [0, 0, 0], s[0] / 2, s[1]);
      g.scale.z = s[2] / s[0];
    } else if (p.t === 'pipe') {
      add(new T.TubeGeometry(new T.CatmullRomCurve3(p.P.map(q => V(...q))), 40, p.tk, 10), true);
      g.scale.set(...s);
    } else if (p.t === 'hand') {
      MODEL.fist(g, 1, [0, 1, 0], [0, 0.75, 0], 1, { k: 'mech', c: p.c });
      g.scale.set(...s);
    }
    dress(g);
    if (p.g) g.userData.bb = KAGO.bend(g, p.g);
    return g;
  }
  const world = new T.Group(),
    sides = { 1: new T.Group(), '-1': new T.Group() };
  sides[-1].scale.x = -1;
  world.add(sides[1], sides[-1]);
  scene.add(world);
  let bones = {},
    obj = [],
    core = [],
    dirty = true;
  for (const s of [1, -1])
    for (const [b] of BONES) {
      const g = new T.Group();
      g.matrixAutoUpdate = false;
      sides[s].add(g);
      bones[b + s] = g;
    }
  const limb = b => LIMB.includes(b);
  /* 部品を出す側。真ん中の骨で「これ1つ」なら、置いた所にだけ */
  const where = p => (p.m === 'both' ? [1, -1] : p.m === 'R' ? [-1] : [1]);
  function place(i) {
    for (const o of obj[i] || []) {
      const p = D.parts[i];
      o.position.set(...p.p);
      o.rotation.set(...p.r.map(a => a * DEG));
    }
  }
  function make(i) {
    for (const o of obj[i] || []) {
      o.removeFromParent();
      free(o);
    }
    const p = D.parts[i];
    obj[i] = where(p).map(s => {
      const o = new T.Group();
      o.add(shape(p));
      o.userData = { i, s };
      bones[p.b + s].add(o);
      return o;
    });
    place(i);
    dirty = true;
  }
  /* 中の骨組み。関節に合わせて自動で付く */
  function skeleton() {
    for (const o of core) {
      o.removeFromParent();
      free(o);
    }
    core = [];
    const J = D.j,
      bar = (a, b, r, q = '#2a2d35') => {
        const A = V(...a),
          B = V(...b),
          l = A.distanceTo(B),
          g = new T.Group();
        g.add(new T.Mesh(MODEL.cyl(r, r, Math.max(l, 0.05), 'y', 14), matOf('mech', q, true, false)));
        g.position.copy(A).add(B).multiplyScalar(0.5);
        g.quaternion.setFromUnitVectors(V(0, 1, 0), A.sub(B).normalize());
        return g;
      },
      disc = (a, r, w) => {
        const g = new T.Group();
        g.add(new T.Mesh(MODEL.cyl(r, r, w, 'x', 24), matOf('mech', '#2a2d35', true, false)));
        g.add(new T.Mesh(MODEL.cyl(r * 0.6, r * 0.6, w * 1.15, 'x', 24), matOf('mech', '#b9bec2', true, false)));
        g.position.set(...a);
        return g;
      };
    for (const s of [1, -1]) {
      const l = [
        bar(J.hip, J.knee, 0.5),
        bar(J.knee, J.ankle, 0.48),
        bar(J.shoulder, J.elbow, 0.42),
        bar(J.elbow, J.wrist, 0.42),
        bar([0, J.hip[1], J.hip[2]], J.hip, 0.55),
        bar([0, J.shoulder[1], J.shoulder[2]], J.shoulder, 0.5),
        disc(J.hip, 0.95, 1.5),
        disc(J.knee, 0.8, 1.7),
        disc(J.ankle, 0.62, 1.4),
        disc(J.shoulder, 0.75, 1.2),
        disc(J.elbow, 0.6, 1.4)
      ];
      if (s > 0) l.push(bar([0, J.neck[1], J.neck[2]], J.waist, 0.5), bar(J.waist, [0, J.hip[1], J.hip[2]], 0.6));
      for (const o of l) {
        sides[s].add(o);
        dress(o);
        core.push(o);
      }
    }
  }
  function rig() {
    for (const s of [1, -1]) for (const [b] of BONES) bones[b + s].matrix.copy(boneM(b, D.j));
    skeleton();
    world.updateMatrixWorld(true);
    dirty = true;
  }
  function all() {
    for (const l of obj)
      for (const o of l || []) {
        o.removeFromParent();
        free(o);
      }
    obj = [];
    D.parts.forEach((_, i) => make(i));
    rig();
    save();
    list();
    panel();
  }

  /* ===== 左: 部品の一覧 ===== */
  const HT = {
    move: '矢印を引っ張ると、その向きへ動く。真ん中の丸は自由に動く',
    rot: '輪を引っ張ると回る',
    size: '四角を引っ張ると、その向きに伸びる。真ん中は全体',
    shape: '白い点を引っ張ると形が変わる。四角い点は、その段を丸ごと動かす。右の欄で段や断面を足せる',
    joint: '水色の点を引っ張ると、腕や脚の長さと関節の場所が変わる'
  };
  const P = () => D.parts[sel],
    el = (t, o = {}, ...k) => {
      const e = Object.assign(document.createElement(t), o);
      e.append(...k);
      return e;
    };
  $('adds').append(el('h2', { textContent: '部品を足す' }));
  for (const t in TYPES) $('adds').append(el('button', { textContent: TYPES[t].n, onclick: () => addPart(t) }));
  function list() {
    $('mname').value = D.name;
    const L = $('list');
    L.replaceChildren(el('h2', { textContent: '部品 ' + D.parts.length + '個' }));
    for (const [b, n] of BONES) {
      const l = D.parts.map((p, i) => [p, i]).filter(q => q[0].b === b);
      if (!l.length) continue;
      L.append(el('h3', { textContent: n }));
      for (const [p, i] of l) {
        const c = el('i');
        c.style.background = p.c;
        const e = el('button', { onclick: e => pick(i, 1, e.shiftKey) }, c, el('span', { textContent: p.n }));
        e.setAttribute('aria-pressed', i === sel || more.includes(i));
        e.dataset.i = i;
        L.append(e);
      }
    }
  }
  function addPart(t) {
    if (D.parts.length >= PMAX) return say('部品は' + PMAX + '個まで');
    const Y = TYPES[t],
      b = P() ? P().b : 'torso',
      p = cleanPart({
        t: Y.of || t,
        n: Y.n,
        b,
        m: limb(b) ? 'both' : 'L',
        c: Y.c || (P() && P().c) || '#8a4038',
        q: Y.q,
        s: Y.s,
        ...cp(Y.x)
      });
    /* 選んでいる部品(なければ胸)の、すぐ前の見える所に置く */
    const o = P() && inst(),
      B = new T.Box3().setFromObject(o || world),
      c = B.getCenter(V());
    if (!o) c.set(0, 14, 0);
    c.z = B.max.z + 0.8;
    if (side < 0) c.x *= -1;
    p.p = c.applyMatrix4(boneM(b, D.j).invert()).toArray().map(r3);
    mark();
    D.parts.push(p);
    make(D.parts.length - 1);
    world.updateMatrixWorld(true);
    save();
    pick(D.parts.length - 1);
  }
  const hasPts = () => P() && (P().t === 'curve' || P().t === 'pipe'),
    caging = () => P() && (cage || !hasPts()),
    midPart = p => p.m !== 'both' && !limb(p.b) && Math.abs(p.p[0]) < 0.01,
    cageOf = p => p.g || KAGO.fresh('y', p.t === 'box' ? 0 : 1);
  function pick(i, s = 1, plus = false) {
    if (plus && P() && tool !== 'joint') {
      if (i === sel) return;
      more = more.includes(i) ? more.filter(k => k !== i) : [...more, i];
      list();
      panel();
      return;
    }
    more = [];
    sel = i;
    dot = -1;
    side = P() && where(P()).includes(s) ? s : P() ? where(P())[0] : 1;
    if (tool === 'joint') tool = 'move';
    cage = !!(P() && P().g);
    sym = !!P() && midPart(P());
    list();
    panel();
    const e = document.querySelector('#list [aria-pressed=true]');
    if (e) e.scrollIntoView({ block: 'nearest' });
  }
  function drop() {
    if (!P()) return;
    mark();
    D.parts = D.parts.filter((_, i) => i !== sel && !more.includes(i));
    sel = -1;
    more = [];
    all();
  }
  function dup() {
    if (!P() || D.parts.length >= PMAX) return;
    mark();
    /* 選んだ順番を保ったまま、全部を少し上へ写す */
    const l = [sel, ...more].slice(0, PMAX - D.parts.length),
      n = D.parts.length;
    for (const i of l) {
      const q = cp(D.parts[i]);
      q.n = q.n.slice(0, 14) + '2';
      q.p[1] = r3(q.p[1] + 0.8);
      D.parts.push(q);
    }
    sel = n;
    more = l.slice(1).map((_, i) => n + 1 + i);
    all();
    say('複製した。少し上に置いてあるよ');
  }

  /* ===== 右: 選んだ物の欄 ===== */
  let held = false,
    base = null;
  const change = (f, how) => {
    if (!held) {
      mark();
      base = P() && [cp(P()), more.map(i => cp(D.parts[i]))];
    }
    held = true;
    f();
    if (how === 'place') place(sel);
    else if (how === 'rig') rig();
    else make(sel);
    if (how === 'place' || how === 'size') follow(...base);
    world.updateMatrixWorld(true);
    save();
    dirty = true;
  };
  const done = () => (held = false);
  function slider(n, id, v, a, b, f, show = x => x.toFixed(2)) {
    const o = el('output', { textContent: show(v) }),
      i = el('input', { type: 'range', id, min: a, max: b, step: 0.01, value: v });
    i.oninput = () => {
      change(() => f(+i.value));
      o.textContent = show(+i.value);
    };
    i.onchange = done;
    return el('div', { className: 'r' }, el('label', { textContent: n, htmlFor: id }), o, i);
  }
  let nums = [];
  const sh = (n, v) => (n === '角度' ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100);
  function grid(rows) {
    const g = el('div', { className: 'g' }, el('span'), ...['横', '縦', '奥'].map(q => el('b', { textContent: q })));
    nums = [];
    for (const [n, get, set, st, how] of rows) {
      g.append(el('span', { textContent: n }));
      for (let k = 0; k < 3; k++) {
        const i = el('input', { type: 'number', step: st, value: sh(n, get()[k]), id: 'n' + n + k });
        i.setAttribute('aria-label', n + ['横', '縦', '奥'][k]);
        i.oninput = () => i.value !== '' && isFinite(+i.value) && change(() => set(k, +i.value), how);
        i.onchange = () => {
          done();
          nup();
        };
        nums.push([i, () => sh(n, get()[k])]);
        g.append(i);
      }
    }
    return g;
  }
  const nup = () => {
    for (const [i, f] of nums) if (document.activeElement !== i) i.value = f();
  };
  const btn = (t, f, o = {}) => el('button', { textContent: t, onclick: f, ...o }),
    seg = (l, cur, f) =>
      el(
        'div',
        { className: 'row' },
        ...l.map(([k, n]) => {
          const b = btn(n, () => f(k));
          b.setAttribute('aria-pressed', k === cur);
          return b;
        })
      ),
    fld = (n, e) => el('div', { className: 'f' }, el('label', { textContent: n, htmlFor: e.id }), e);
  function panel() {
    const S = $('side');
    S.replaceChildren();
    document.querySelectorAll('#tools button').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.t === tool);
      b.hidden = b.dataset.t === 'shape' && !P();
    });
    $('hint').textContent =
      (tool === 'joint' || P() ? HT[tool] : '機体か左の一覧から、部品を選んでね') +
      ' / 何もない所を引っ張ると回る、ホイールで近づく、右ボタンでずらす / Shift+クリックで部品を一緒に選ぶ';
    dirty = true;
    nums = [];
    if (tool === 'joint') {
      S.append(
        el('h2', { textContent: '関節: ' + JOINTS[jsel] }),
        seg(Object.entries(JOINTS), jsel, k => {
          jsel = k;
          panel();
        }),
        grid([['位置', () => D.j[jsel], (k, v) => moveJ(jsel, k, clamp(v, -40, 40) - D.j[jsel][k]), 0.1, 'rig']]),
        el('p', {
          textContent: '先につながる関節は一緒に動く。骨を伸ばすと、付いている部品も一緒に伸びる。左右は同じ形になる。'
        }),
        btn('関節を全部元の場所に', () => {
          mark();
          D.j = cp(J0);
          all();
        })
      );
      return;
    }
    const p = P();
    if (!p)
      return void S.append(
        el('h2', { textContent: '部品を選んでね' }),
        el('p', { textContent: '左の「部品を足す」で新しく置くこともできる。' })
      );
    const nm = el('input', { type: 'text', id: 'pn', maxLength: 16, value: p.n });
    nm.oninput = () => {
      if (!held) mark();
      held = true;
      p.n = nm.value || TYPES[p.t].n;
      save();
      document.querySelector(`#list [data-i="${sel}"] span`).textContent = p.n;
    };
    nm.onchange = done;
    const bs = el(
      'select',
      { id: 'pb' },
      ...BONES.map(([k, n]) => el('option', { value: k, textContent: n, selected: k === p.b }))
    );
    bs.onchange = () => {
      mark();
      /* 見た目の場所を保ったまま、付ける骨だけ変える */
      const M = boneM(bs.value, D.j)
          .invert()
          .multiply(boneM(p.b, D.j))
          .multiply(
            new T.Matrix4().compose(
              V(...p.p),
              new T.Quaternion().setFromEuler(new T.Euler(...p.r.map(a => a * DEG))),
              V(1, 1, 1)
            )
          ),
        a = V(),
        q = new T.Quaternion();
      M.decompose(a, q, V());
      const e = new T.Euler().setFromQuaternion(q);
      p.p = a.toArray().map(r3);
      p.r = [e.x, e.y, e.z].map(x => r3(x / DEG));
      p.b = bs.value;
      if (limb(p.b) && p.m === 'L' && Math.abs(p.p[0]) < 0.01) p.m = 'both';
      all();
    };
    if (more.length)
      S.append(
        el('p', {
          textContent:
            'ほかに' + more.length + '個を一緒に選んでいる。動かす・回す・大きさ・色・複製・消すが、まとめて効く。'
        })
      );
    S.append(
      fld('名前', nm),
      fld('付ける所', bs),
      seg(
        limb(p.b)
          ? [
              ['both', '左右両方'],
              ['L', '左だけ'],
              ['R', '右だけ']
            ]
          : [
              ['L', 'これ1つ'],
              ['both', '左右に2つ']
            ],
        limb(p.b) ? p.m : p.m === 'both' ? 'both' : 'L',
        k => {
          mark();
          p.m = k;
          side = where(p)[0];
          all();
        }
      ),
      grid([
        ['位置', () => p.p, (k, v) => (p.p[k] = clamp(v, -40, 40)), 0.1, 'place'],
        ['角度', () => p.r, (k, v) => (p.r[k] = clamp(v, -360, 360)), 5, 'place'],
        ['大きさ', () => p.s, (k, v) => (p.s[k] = clamp(v, 0.02, 40)), 0.1, 'size']
      ]),
      el('div', { className: 'row' }, btn('複製', dup), btn('消す', drop))
    );
    if (p.t === 'curve') {
      S.append(slider('角ばる ↔ 丸い', 'v_bul', p.bul, 0, 1, v => (p.bul = v)));
      if (dot >= 0 && p.S[dot] && !caging())
        S.append(slider('この断面の四角さ', 'v_e', p.S[dot][5], 1.4, 5, v => (p.S[dot][5] = v)));
    }
    if (p.t === 'box')
      S.append(
        slider('角の丸み', 'v_bv', p.bv, 0.01, 1, v => (p.bv = v)),
        slider('上の幅', 'v_tx', p.tx, 0.02, 2, v => (p.tx = v)),
        slider('上の奥行き', 'v_tz', p.tz, 0.02, 2, v => (p.tz = v)),
        slider('上を前後にずらす', 'v_sh', p.sh, -4, 4, v => (p.sh = v))
      );
    if (p.t === 'cyl') S.append(slider('上の太さ', 'v_tp', p.tp, 0, 2, v => (p.tp = v)));
    if (p.t === 'ring') S.append(slider('輪の太さ', 'v_tk', p.tk, 0.02, 0.8, v => (p.tk = v)));
    if (p.t === 'pipe') S.append(slider('パイプの太さ', 'v_tk', p.tk, 0.02, 1, v => (p.tk = v)));
    if (tool === 'shape' && hasPts())
      S.append(
        seg(
          [
            ['p', p.S ? '断面の点' : '通り道の点'],
            ['c', 'かご']
          ],
          cage ? 'c' : 'p',
          k => {
            cage = k === 'c';
            dot = -1;
            panel();
          }
        )
      );
    if (tool !== 'shape') S.append(btn('この形をいじる', () => setTool('shape')));
    else if (caging()) cagePanel(S, p);
    if (tool === 'shape' && !caging()) {
      const A = p.S || p.P,
        w = p.S ? '断面' : '点';
      S.append(
        el(
          'div',
          { className: 'row' },
          btn(w + 'を足す', () => {
            if (A.length >= (p.S ? 24 : 16)) return say('これ以上は足せないよ');
            mark();
            const i = clamp(dot < 0 ? Math.floor(A.length / 2) - 1 : dot, 0, A.length - 2);
            A.splice(
              i + 1,
              0,
              A[i].map((v, k) => r3((v + A[i + 1][k]) / 2))
            );
            tool = 'shape';
            dot = i + 1;
            fin();
          }),
          btn(w + 'を消す', () => {
            if (dot < 0) return say('先に「形」で、消したい所の白い点を選んでね');
            if (A.length <= 2) return say('これ以上は消せないよ');
            mark();
            A.splice(dot, 1);
            dot = -1;
            fin();
          })
        )
      );
    }
    const col = el('input', { type: 'color', id: 'pc', value: p.c });
    col.oninput = () => {
      change(() => (p.c = col.value));
      for (const i of more) {
        D.parts[i].c = p.c;
        make(i);
      }
      save();
      document.querySelector(`#list [data-i="${sel}"] i`).style.background = p.c;
    };
    col.onchange = () => {
      done();
      panel();
    };
    const used = [...new Set(D.parts.map(q => q.c))].slice(0, 14),
      sw = el('div', { id: 'sw' });
    for (const c of used) {
      const b = btn('', () => {
        mark();
        p.c = c;
        for (const i of more) {
          D.parts[i].c = c;
          make(i);
        }
        fin();
        list();
      });
      b.style.background = c;
      b.setAttribute('aria-label', 'この機体で使っている色 ' + c);
      sw.append(b);
    }
    S.append(el('hr'), fld('色', col), sw);
    if (p.t !== 'nozzle')
      S.append(
        seg(Object.entries(QUAL), p.q, k => {
          mark();
          p.q = k;
          fin();
        })
      );
  }
  /* 段の向きを変える。外側の形はそのまま引き継ぎ、段を同じ数だけ切り直す */
  function turn(g, a) {
    const n = g.L.length,
      ax = KAGO.AX[a],
      [x, y] = KAGO.BC(a),
      cut = u => [
        u,
        KAGO.SG.map(q => {
          const v = [0, 0, 0];
          v[ax] = u * 2 - 1;
          v[x] = q[0];
          v[y] = q[1];
          return KAGO.point(g, v).map(r3);
        })
      ],
      L = Array.from({ length: n }, (_, i) => cut(i / (n - 1)));
    g.a = a;
    g.L = L;
  }
  /* かごの欄 */
  function cagePanel(S, p) {
    const put = f => {
        mark();
        p.g = cp(cageOf(p));
        f(p.g);
        fin();
      },
      G = cageOf(p),
      ck = el('input', { type: 'checkbox', id: 'sym', checked: sym });
    ck.onchange = () => (sym = ck.checked);
    S.append(
      el(
        'div',
        { className: 'row' },
        btn('段を足す', () => {
          if (G.L.length >= 9) return say('段は9つまで');
          put(g => {
            const i = clamp(dot < 0 ? Math.floor((g.L.length - 1) / 2) : dot, 0, g.L.length - 2);
            KAGO.add(g, i);
            dot = i + 1;
          });
        }),
        btn('段を消す', () => {
          if (G.L.length <= 2) return say('これ以上は消せないよ');
          if (dot <= 0 || dot >= G.L.length - 1) return say('先に、消したい途中の段の点を選んでね');
          put(g => {
            g.L.splice(dot, 1);
            dot = -1;
          });
        }),
        btn('歪みを元に戻す', () => {
          mark();
          delete p.g;
          dot = -1;
          fin();
        })
      ),
      el('p', { textContent: '段を並べる向き' }),
      seg(
        [
          ['x', '横'],
          ['y', '縦'],
          ['z', '奥']
        ],
        G.a,
        a =>
          put(g => {
            turn(g, a);
            dot = -1;
          })
      ),
      seg(
        [
          [0, 'かくかく曲げる'],
          [1, 'なめらかに曲げる']
        ],
        G.sm,
        k => put(g => (g.sm = k))
      ),
      el('label', { className: 'ck' }, ck, '左右対称にいじる')
    );
  }
  const fin = () => {
    make(sel);
    world.updateMatrixWorld(true);
    save();
    panel();
  };
  function moveJ(j, k, d) {
    if (!d) return;
    if (k === 0 && (j === 'neck' || j === 'waist')) return;
    for (const q of [j, ...TAIL[j]])
      if (!(k === 0 && (q === 'neck' || q === 'waist'))) D.j[q][k] = r3(clamp(D.j[q][k] + d, -40, 40));
  }

  /* ===== 画面に重ねる矢印・輪・点 ===== */
  let W = 1,
    H = 1,
    hs = [],
    hot = null;
  const CX = ['#e8413c', '#1d9a50', '#2f6fe0'],
    LB = ['横', '縦', '奥'];
  const scr = v => {
    const q = v.clone().project(cam);
    return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H];
  };
  const inst = () => (obj[sel] || []).find(o => o.userData.s === side) || (obj[sel] || [])[0];
  function handles() {
    hs = [];
    if (tool === 'joint') {
      for (const j in JOINTS) {
        const w = V(...D.j[j]),
          [x, y] = scr(w);
        hs.push({ k: 'joint', j, w, x, y, r: j === jsel ? 9 : 7 });
      }
      return;
    }
    const o = P() && inst();
    if (!o) return;
    const p = P();
    if (tool === 'shape' && caging()) {
      const g = o.children[0],
        G = cageOf(p),
        bb = g.userData.bb || (g.userData.bb = KAGO.bounds(g)),
        w = q =>
          g.localToWorld(
            V(...q)
              .multiply(bb.h)
              .add(bb.c)
          ),
        eye = cam.position,
        mid = w([0, 1, 2].map(k => G.L.reduce((a, l) => a + l[1].reduce((b, q) => b + q[k], 0) / 4, 0) / G.L.length));
      G.L.forEach((l, i) => {
        const pt = l[1].map(w),
          sc2 = pt.map(scr);
        hs.push({ k: 'wire', l: [...sc2, sc2[0]] });
        if (i) hs.push(...pt.map((q, c) => ({ k: 'wire', l: [scr(w(G.L[i - 1][1][c])), sc2[c]] })));
        pt.forEach((q, c) => {
          const f = q.clone().sub(mid).normalize().dot(eye.clone().sub(q).normalize());
          hs.push({ k: 'cage', i, c, w: q, x: sc2[c][0], y: sc2[c][1], dim: f < -0.1, r: i === dot ? 7 : 6 });
        });
        const c = pt[0].clone().add(pt[1]).add(pt[2]).add(pt[3]).multiplyScalar(0.25),
          [x, y] = scr(c);
        hs.push({ k: 'cage', i, c: 4, w: c, x, y, r: 7, sq: 1 });
      });
      return;
    }
    if (tool === 'shape') {
      const g = o.children[0],
        bb = g.userData.bb,
        /* かごで歪めてある時は、点も歪んだ先に出す */
        w = (x, y, z) => {
          const v = V(x, y, z);
          if (p.g)
            v.fromArray(KAGO.point(p.g, v.sub(bb.c).divide(bb.h).toArray()))
              .multiply(bb.h)
              .add(bb.c);
          return g.localToWorld(v);
        };
      if (p.t === 'pipe') {
        p.P.forEach((q, i) => {
          const v = w(...q),
            [x, y] = scr(v);
          hs.push({ k: 'pipe', i, w: v, x, y, r: i === dot ? 8 : 6 });
        });
        return;
      }
      const at = (t, x, y) => (p.ax === 'z' ? w(x, y, t) : w(x, t, y));
      p.S.forEach((q, i) => {
        const tip = q[3] < 0.22 && q[4] < 0.22,
          c = at(q[0], q[1], q[2]);
        for (const [u, v] of tip
          ? [[0, 0]]
          : [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1]
            ]) {
          const a = at(q[0], q[1] + u * q[3], q[2] + v * q[4]),
            f = tip ? 1 : a.clone().sub(c).normalize().dot(cam.position.clone().sub(a).normalize()),
            [x, y] = scr(a);
          if (f > -0.35) hs.push({ k: 'sec', i, u, v, w: a, x, y, dim: f < 0.05, r: i === dot ? 7 : 5.5 });
        }
      });
      return;
    }
    const c = o.getWorldPosition(V()),
      L = (c.distanceTo(cam.position) * Math.tan((cam.fov * PI) / 360) * 2 * 78) / H,
      M = tool === 'move' ? o.parent.matrixWorld : o.matrixWorld,
      [x, y] = scr(c);
    for (let k = 0; k < 3; k++) {
      const a = V().setFromMatrixColumn(M, k).normalize();
      if (tool === 'rot') {
        const u = V(k === 0 ? 0 : 1, k === 0 ? 1 : 0, 0),
          b1 = u.addScaledVector(a, -u.dot(a)).normalize(),
          b2 = a.clone().cross(b1),
          l = [];
        for (let i = 0; i < 48; i++) {
          const g = (i / 48) * PI * 2,
            e = b1.clone().multiplyScalar(Math.cos(g)).addScaledVector(b2, Math.sin(g));
          l.push([...scr(c.clone().addScaledVector(e, L)), e.dot(cam.position.clone().sub(c)) > 0]);
        }
        hs.push({ k: 'rot', a: k, ax: a, c: [x, y], l });
      } else {
        const e = scr(c.clone().addScaledVector(a, L));
        hs.push({ k: tool, a: k, x: e[0], y: e[1], c: [x, y], L, r: 9 });
      }
    }
    if (tool !== 'rot') hs.push({ k: tool, a: 3, x, y, c: [x, y], w: c, r: 9 });
  }
  const X2 = $('ov').getContext('2d');
  function overlay() {
    const q = ren.getPixelRatio();
    X2.setTransform(q, 0, 0, q, 0, 0);
    X2.clearRect(0, 0, W, H);
    X2.lineJoin = 'round';
    const same = h =>
      hot &&
      hot.k === h.k &&
      hot.c === h.c &&
      hot.a === h.a &&
      hot.i === h.i &&
      hot.u === h.u &&
      hot.v === h.v &&
      hot.j === h.j;
    for (const h of hs) {
      if (h.k === 'wire') {
        X2.beginPath();
        h.l.forEach((p, i) => (i ? X2.lineTo(...p) : X2.moveTo(...p)));
        X2.lineWidth = 1.5;
        X2.strokeStyle = 'rgba(253,243,223,.75)';
        X2.stroke();
        continue;
      }
      const on = same(h);
      if (h.k === 'rot') {
        for (const f of [false, true]) {
          X2.beginPath();
          h.l.forEach((p, i) => {
            const n = h.l[(i + 1) % h.l.length];
            if (p[2] !== f) return;
            X2.moveTo(p[0], p[1]);
            X2.lineTo(n[0], n[1]);
          });
          X2.lineWidth = on ? 6 : 3.5;
          X2.globalAlpha = f ? 1 : 0.35;
          X2.strokeStyle = on ? '#ffcf4a' : CX[h.a];
          X2.stroke();
        }
        X2.globalAlpha = 1;
        continue;
      }
      if (h.a < 3) {
        X2.beginPath();
        X2.moveTo(...h.c);
        X2.lineTo(h.x, h.y);
        X2.lineWidth = 4;
        X2.strokeStyle = on ? '#ffcf4a' : CX[h.a];
        X2.stroke();
      }
      X2.beginPath();
      if (h.k === 'size' || h.sq) X2.rect(h.x - 7, h.y - 7, 14, 14);
      else X2.arc(h.x, h.y, on ? h.r + 2 : h.dim ? 4 : h.r, 0, 7);
      const chosen = (h.i !== undefined && h.i === dot) || (h.j && h.j === jsel);
      X2.fillStyle =
        on || chosen
          ? '#ffcf4a'
          : h.a < 3
            ? CX[h.a]
            : h.k === 'joint'
              ? '#7fe3f2'
              : h.dim
                ? 'rgba(255,255,255,.55)'
                : '#fff';
      X2.fill();
      X2.lineWidth = 2;
      X2.strokeStyle = '#22242d';
      X2.stroke();
      if (h.a < 3 || (h.k === 'joint' && (on || chosen))) {
        const t = h.a < 3 ? LB[h.a] : JOINTS[h.j];
        X2.font = '700 13px sans-serif';
        X2.lineWidth = 4;
        X2.strokeStyle = '#fdf3df';
        X2.strokeText(t, h.x + 12, h.y + 5);
        X2.fillStyle = '#22242d';
        X2.fillText(t, h.x + 12, h.y + 5);
      }
    }
  }
  const near = (x, y) => {
    let b = null,
      m = 14;
    for (const h of hs) {
      if (h.k === 'wire') continue;
      let d = 1e9;
      if (h.k === 'rot') for (const p of h.l) d = Math.min(d, Math.hypot(p[0] - x, p[1] - y) + (p[2] ? 0 : 5));
      else d = Math.hypot(h.x - x, h.y - y) + (h.dim ? 5 : 0);
      if (d < m) {
        m = d;
        b = h;
      }
    }
    return b;
  };

  /* ===== 操作 ===== */
  const ray = new T.Raycaster(),
    pl = new T.Plane(),
    aim = (x, y) => (ray.setFromCamera(new T.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), cam), ray),
    view = $('view'),
    pts = new Map();
  let drag = null,
    moved = 0,
    pin = 0;
  const xy = e => {
      const r = view.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    },
    face = w => pl.setFromNormalAndCoplanarPoint(cam.getWorldDirection(V()).negate(), w);
  view.oncontextmenu = e => e.preventDefault();
  view.onpointerdown = e => {
    if (e.target.closest('button')) return;
    if (document.activeElement) document.activeElement.blur();
    view.setPointerCapture(e.pointerId);
    const [x, y] = xy(e);
    pts.set(e.pointerId, [x, y]);
    moved = 0;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pin = Math.hypot(a[0] - b[0], a[1] - b[1]);
      drag = { k: 'pinch' };
      return;
    }
    const h = e.button === 0 ? near(x, y) : null;
    if (h) {
      mark();
      hot = h;
      drag = { k: h.k, h, x, y };
      if (h.w) face(h.w);
      if (h.k === 'joint') {
        jsel = h.j;
        drag.j0 = cp(D.j);
        panel();
      } else {
        const o = inst();
        drag.p0 = cp(P());
        drag.bb = o.children[0].userData.bb;
        drag.L0 = more.map(i => cp(D.parts[i]));
        /* 部品の中の動きに直すための行列 */
        drag.I = (
          h.k === 'move' ? o.parent : h.k === 'sec' || h.k === 'pipe' || h.k === 'cage' ? o.children[0] : o
        ).matrixWorld
          .clone()
          .invert();
        drag.neg = o.matrixWorld.determinant() < 0 ? -1 : 1;
        if (h.i !== undefined && dot !== h.i) {
          dot = h.i;
          panel();
        }
      }
    } else drag = { k: e.button || e.shiftKey ? 'pan' : 'turn' };
    dirty = true;
  };
  /* 選んでいる部品が p0 から今の形へ変わった分を、一緒に選んだ部品にも同じだけ与える */
  const mtx = (p, k) =>
    boneM(p.b, D.j).multiply(
      new T.Matrix4().compose(V(...p.p), new T.Quaternion().setFromEuler(new T.Euler(...p.r.map(a => a * DEG))), k)
    );
  function follow(p0, L0) {
    if (!more.length) return;
    const p = P(),
      d = mtx(p, V(...p.s.map((v, k) => v / p0.s[k]))).multiply(mtx(p0, V(1, 1, 1)).invert());
    more.forEach((i, n) => {
      const o = D.parts[i],
        o0 = L0[n],
        a = V(),
        q = new T.Quaternion(),
        s = V();
      boneM(o.b, D.j)
        .invert()
        .multiply(d)
        .multiply(mtx(o0, V(1, 1, 1)))
        .decompose(a, q, s);
      const e = new T.Euler().setFromQuaternion(q);
      o.p = a.toArray().map(v => r3(clamp(v, -40, 40)));
      o.r = [e.x, e.y, e.z].map(v => r3(v / DEG));
      o.s = s.toArray().map((v, k) => r3(clamp(v * o0.s[k], 0.02, 40)));
      make(i);
    });
  }
  const local = (I, w0, w1) => w1.clone().applyMatrix4(I).sub(w0.clone().applyMatrix4(I));
  function act(x, y) {
    const { h, p0 } = drag,
      p = P(),
      hit = h.w && aim(x, y).ray.intersectPlane(pl, V());
    if (h.k === 'joint') {
      if (!hit) return;
      const d = hit.sub(h.w).toArray();
      D.j = cp(drag.j0);
      d.forEach((v, k) => moveJ(h.j, k, v));
      rig();
      return;
    }
    if (h.k === 'move') {
      if (h.a === 3) {
        if (!hit) return;
        const m = local(drag.I, h.w, hit).toArray();
        p.p = p0.p.map((v, k) => r3(clamp(v + m[k], -40, 40)));
      } else {
        const ex = h.x - h.c[0],
          ey = h.y - h.c[1],
          l = Math.max(ex * ex + ey * ey, 100),
          d = (((x - drag.x) * ex + (y - drag.y) * ey) / l) * h.L;
        /* 骨が伸びている時は、その分を割り引く */
        const k = V().setFromMatrixColumn(inst().parent.matrixWorld, h.a).length();
        p.p = [...p0.p];
        p.p[h.a] = r3(clamp(p0.p[h.a] + d / k, -40, 40));
      }
      place(sel);
    } else if (h.k === 'rot') {
      const a0 = Math.atan2(drag.y - h.c[1], drag.x - h.c[0]),
        a1 = Math.atan2(y - h.c[1], x - h.c[0]),
        s = h.ax.dot(cam.position.clone().sub(inst().getWorldPosition(V()))) > 0 ? 1 : -1;
      let d = -(a1 - a0) * s * drag.neg;
      d = Math.round(Math.atan2(Math.sin(d), Math.cos(d)) / DEG / 5) * 5 * DEG;
      const q = new T.Quaternion()
          .setFromEuler(new T.Euler(...p0.r.map(v => v * DEG)))
          .multiply(new T.Quaternion().setFromAxisAngle(V(+(h.a === 0), +(h.a === 1), +(h.a === 2)), d)),
        e = new T.Euler().setFromQuaternion(q);
      p.r = [e.x, e.y, e.z].map(v => Math.round((v / DEG) * 10) / 10);
      place(sel);
    } else if (h.k === 'size') {
      const ex = h.a === 3 ? 0.7 : h.x - h.c[0],
        ey = h.a === 3 ? -0.7 : h.y - h.c[1],
        l = Math.hypot(ex, ey) || 1,
        f = Math.exp((((x - drag.x) * ex + (y - drag.y) * ey) / l) * 0.01);
      p.s = p0.s.map((v, k) => (h.a === 3 || h.a === k ? r3(clamp(v * f, 0.02, 40)) : v));
      make(sel);
    } else if (hit && h.k === 'cage') {
      const G = cp(cageOf(p0)),
        bb = drag.bb,
        d = local(drag.I, h.w, hit).divide(bb.h).toArray(),
        go = (i, c, v) => {
          const q = G.L[i] && G.L[i][1][c];
          if (q) v.forEach((x, k) => (q[k] = r3(clamp(q[k] + x, -20, 20))));
        },
        cs = h.c === 4 ? [0, 1, 2, 3] : [h.c],
        /* 左右対称: 反対側の点は、横だけ逆へ */
        v = [...d];
      if (sym && h.c === 4 && G.a !== 'x') v[0] = 0;
      for (const c of cs) go(h.i, c, v);
      if (sym && (h.c !== 4 || G.a === 'x')) {
        const f = [-d[0], d[1], d[2]];
        if (G.a === 'x') {
          const j = G.L.length - 1 - h.i;
          if (j !== h.i) for (const c of cs) go(j, c, f);
        } else {
          /* 横は必ず1つ目の軸なので、角の並びは 0⇔1、2⇔3 */
          go(h.i, [1, 0, 3, 2][h.c], f);
        }
      }
      p.g = G;
      make(sel);
    } else if (hit && h.k === 'pipe') {
      const m = local(drag.I, h.w, hit).toArray();
      p.P[h.i] = p0.P[h.i].map((v, k) => r3(clamp(v + m[k], -40, 40)));
      make(sel);
    } else if (hit && h.k === 'sec') {
      const m = local(drag.I, h.w, hit),
        q0 = p0.S[h.i],
        q = (p.S[h.i] = [...q0]),
        Y = p.ax === 'z' ? m.y : m.z,
        A = p.ax === 'z' ? m.z : m.y,
        up = p0.S[p0.S.length - 1][0] > p0.S[0][0] ? 1 : -1,
        lo = h.i > 0 ? p0.S[h.i - 1][0] + up * 0.05 : -up * 40,
        hi = h.i < p0.S.length - 1 ? p0.S[h.i + 1][0] - up * 0.05 : up * 40,
        /* 真ん中に1つだけの部品は、左右対称のまま広げる */
        mid = p.m !== 'both' && !limb(p.b) && Math.abs(p.p[0]) < 0.01 && Math.abs(q0[1]) < 0.01;
      q[0] = r3(clamp(q0[0] + A, Math.min(lo, hi), Math.max(lo, hi)));
      if (!h.u && !h.v) {
        if (!mid) q[1] = r3(q0[1] + m.x);
        q[2] = r3(q0[2] + Y);
      } else if (h.v) {
        const g = Math.max((h.v * Y) / 2, 0.03 - q0[4]);
        q[4] = r3(q0[4] + g);
        q[2] = r3(q0[2] + h.v * g);
      } else {
        const g = Math.max(mid ? h.u * m.x : (h.u * m.x) / 2, 0.03 - q0[3]);
        q[3] = r3(q0[3] + g);
        if (!mid) q[1] = r3(q0[1] + h.u * g);
      }
      make(sel);
    }
    if (h.k === 'move' || h.k === 'rot' || h.k === 'size') follow(p0, drag.L0);
    world.updateMatrixWorld(true);
  }
  view.onpointermove = e => {
    const [x, y] = xy(e),
      l = pts.get(e.pointerId);
    if (!l) {
      const h = near(x, y);
      if (h !== hot) {
        hot = h;
        dirty = true;
      }
      view.style.cursor = h ? 'grab' : '';
      return;
    }
    const dx = x - l[0],
      dy = y - l[1];
    pts.set(e.pointerId, [x, y]);
    moved += Math.abs(dx) + Math.abs(dy);
    if (!drag) return;
    dirty = true;
    if (drag.k === 'turn') {
      orb.a -= dx * 0.008;
      orb.p = clamp(orb.p + dy * 0.006, -0.9, 1.5);
    } else if (drag.k === 'pan') {
      const k = (orb.d * 0.5) / H;
      orb.t
        .addScaledVector(V(1, 0, 0).applyQuaternion(cam.quaternion), -dx * k)
        .addScaledVector(V(0, 1, 0).applyQuaternion(cam.quaternion), dy * k);
    } else if (drag.k === 'pinch') {
      if (pts.size < 2) return;
      const [a, b] = [...pts.values()],
        n = Math.hypot(a[0] - b[0], a[1] - b[1]);
      orb.d = clamp((orb.d * pin) / n, 4, 110);
      pin = n;
    } else if (moved > 3) {
      act(x, y);
      nup();
    }
  };
  view.onpointerup = view.onpointercancel = e => {
    if (!pts.has(e.pointerId)) return;
    const [x, y] = pts.get(e.pointerId);
    pts.delete(e.pointerId);
    if (drag && drag.h) {
      save();
      panel();
    } else if (drag && drag.k === 'turn' && moved < 6) {
      let got = null;
      for (const q of aim(x, y).intersectObject(world, true)) {
        let o = q.object;
        while (o && o.userData.i === undefined) o = o.parent;
        if (o) {
          got = o.userData;
          break;
        }
      }
      if (got) pick(got.i, got.s, e.shiftKey);
    }
    drag = pts.size ? { k: 'turn' } : null;
    hot = null;
    dirty = true;
  };
  view.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      orb.d = clamp(orb.d * Math.exp(e.deltaY * 0.0012), 4, 110);
      dirty = true;
    },
    { passive: false }
  );
  const setTool = t => {
    if (t === 'shape' && !P()) return;
    tool = t;
    panel();
  };
  $('tools').onclick = e => e.target.dataset.t && setTool(e.target.dataset.t);
  $('cams').onclick = e => {
    if (!e.target.dataset.c) return;
    Object.assign(orb, { a: +e.target.dataset.c, p: 0.12, d: 45 });
    orb.t.set(0, 9.4, 0);
    dirty = true;
  };
  $('undo').onclick = undo;
  $('redo').onclick = redo;
  addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('dlg').open) return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (k === 'z' || k === 'y') {
        e.preventDefault();
        k === 'y' || e.shiftKey ? redo() : undo();
      }
      if (k === 'd') {
        e.preventDefault();
        dup();
      }
    } else if (k === 'delete' || k === 'backspace') drop();
  });
  $('mname').oninput = () => {
    D.name = $('mname').value || '名無し';
    save();
  };

  /* ===== 作る・読み込む・渡す ===== */
  const open = (...k) => {
      $('dbody').replaceChildren(...k);
      $('dlg').showModal();
    },
    start = d => {
      mark();
      D = d;
      sel = -1;
      more = [];
      tool = 'move';
      $('dlg').close();
      all();
      say('「' + D.name + '」を開いた。「戻す」で前の機体に戻れるよ');
    };
  $('dx').onclick = () => $('dlg').close();
  $('bnew').onclick = () =>
    open(
      el('h2', { textContent: '新しく作る' }),
      el('p', { textContent: '今の機体を残したい時は、先に「渡す・保存」でファイルにしてね。' }),
      el(
        'div',
        { className: 'row' },
        btn('急襲型から始める', () => start(fromRaid())),
        btn('砕氷から始める', () => start(cleanMech(cp(SAIHYO)))),
        btn('骨だけから始める', () => start(blank()))
      )
    );
  const load = t => {
    const d = parseMech(t);
    if (d) start(d);
    else say('機体のデータとして読めなかった。最初から最後まで貼れているか見てみて');
  };
  $('bload').onclick = () => {
    const t = el('textarea', { id: 'lt', placeholder: 'もらった文字をここに貼る' });
    open(
      el('h2', { textContent: '読み込む' }),
      btn('ファイルを選ぶ', () => $('file').click()),
      el('p', {
        textContent: 'または、文字を貼り付けて読み込む。前の「急襲型の機体エディタ」でコピーした形も読めるよ。'
      }),
      t,
      btn('この文字を読み込む', () => load(t.value), { className: 'go' })
    );
  };
  $('file').onchange = async () => {
    const f = $('file').files[0];
    $('file').value = '';
    if (f) load(await f.text());
  };
  $('bsave').onclick = () => {
    const s = '機体 v2 ' + JSON.stringify(cleanMech(D)),
      t = el('textarea', { id: 'st', value: s, readOnly: true });
    open(
      el('h2', { textContent: '渡す・保存' }),
      el('p', {
        textContent: 'ファイルか文字を渡せば、相手の「読み込む」で同じ機体が開く。ゲームに入れたい時は、AIに渡してね。'
      }),
      el(
        'div',
        { className: 'row' },
        btn(
          'ファイルに保存',
          () => {
            const a = el('a', {
              href: URL.createObjectURL(new Blob([s], { type: 'text/plain' })),
              download: D.name.replace(/[\\/:*?"<>|]/g, '') + '.txt'
            });
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
          },
          { className: 'go' }
        ),
        btn('文字をコピー', async () => {
          try {
            await navigator.clipboard.writeText(s);
            say('コピーした!');
            $('dlg').close();
          } catch {
            t.select();
            say('下の文字を全部選んでコピーしてね');
          }
        })
      ),
      t
    );
  };

  const size = () => {
    W = view.clientWidth || 1;
    H = view.clientHeight || 1;
    ren.setSize(W, H, false);
    $('ov').width = W * ren.getPixelRatio();
    $('ov').height = H * ren.getPixelRatio();
    cam.aspect = W / H;
    cam.fov = cam.aspect < 0.72 ? 38 : 28;
    cam.updateProjectionMatrix();
    dirty = true;
  };
  const ro = new ResizeObserver(size);
  const loop = () => {
    requestAnimationFrame(loop);
    if (!dirty) return;
    dirty = false;
    cam.position
      .set(Math.sin(orb.a) * Math.cos(orb.p), Math.sin(orb.p), Math.cos(orb.a) * Math.cos(orb.p))
      .multiplyScalar(orb.d)
      .add(orb.t);
    cam.lookAt(orb.t);
    cam.updateMatrixWorld();
    ren.render(scene, cam);
    handles();
    overlay();
  };
  setTimeout(() => {
    try {
      D = D || fromRaid();
      ro.observe(view);
      size();
      all();
      const i = D.parts.findIndex(p => p.n === '肩');
      if (i >= 0) pick(i);
      say('');
      loop();
    } catch (e) {
      $('msg').textContent = '3D画面を出せなかった。別のブラウザで開いてみてね(' + e.message + ')';
      throw e;
    }
  }, 30);
}
