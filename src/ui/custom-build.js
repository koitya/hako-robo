/* ===== カスタム機の武器選び(試合前) ===== */
const armS = () => (armSel === 'near' ? 'left' : 'right'),
  nmP = (k, id) => CUS.part(k, id).n;
function drawArmsC() {
  const b = CUS.mine(),
    p = b.p,
    s = armS(),
    w = CUS.load(p),
    t = CUS.stats(p),
    o = s === 'left' ? 'right' : 'left';
  $('ag').innerHTML = `<div class="two">${[
    ['far', 'right', 'メイン'],
    ['near', 'left', 'サブ']
  ]
    .map(
      ([q, k, n]) =>
        `<button data-q="${q}" aria-pressed="${armSel === q}"><b>${n}</b>${ICON[p[k]] || ''}<span>${nmP(k, p[k])}</span></button>`
    )
    .join('')}</div><div class="pool cw">${grouped(
    CUS.PARTS[s].map(q => q.id),
    id => {
      const q = CUS.part(s, id);
      return `<button data-c="${q.id}" aria-pressed="${p[s] === q.id}"${CUS.noArm(s, q.id, p) ? ' disabled title="腕がないと使えない"' : ''} class="${p[o] === q.id && q.id !== 'none' ? 'oth' : ''}">${ICON[q.id] || ''}<span>${q.n}</span></button>`;
    }
  )}</div>`;
  $('awc').innerHTML =
    `<span>速さ <b>×${t.sp.toFixed(2)}</b></span><span>エネルギー <b>${t.en}%</b></span><span>火力 <b>${t.fp}</b></span><span>${w.disc && w.c ? '左クリックでメイン、右クリックでサブ' : 'ホイールで持ち替え'}${w.s ? '、Cで肩の' + WEAPONS[w.s].name : ''}</span><span class="chp">チップ(E) ${Object.keys(
      CHIPS
    )
      .map(k => `<button data-chip="${k}" aria-pressed="${(b.chip || 'wire') === k}">${CHIPS[k].name}</button>`)
      .join('')}<em>${CHIPS[b.chip || 'wire'].info}</em></span>`;
}
function infoC(id = CUS.mine().p[armS()]) {
  const q = CUS.part(armS(), id),
    d = WEAPONS[q.id];
  $('ad').innerHTML = `<b>${q.n}</b>${spec(q.id)}<span>${(d && d.info) || q.d || ''}</span>${nadeInfo()}`;
}
function pickC(id) {
  const n = CUS.clone(CUS.mine());
  n.p[armS()] = id;
  CUS.fix(n.p);
  const b = CUS.clean(n);
  if (!b) return;
  CUS.set(b);
  MECHS.cus = CUS.mech(b);
  /* 保存した機体も、最後に選んだ武器を覚える */ const i = CUS.store.save.findIndex(
    q => q && q.name && q.name === b.name
  );
  if (i >= 0) {
    CUS.store.save[i].p.right = b.p.right;
    CUS.store.save[i].p.left = b.p.left;
    CUS.keep();
  }
  CUI.hold();
  CUI.sendB();
  hm.sw = 0.3;
  tone('square', 260, 520, 0.08, 0.12);
  drawPick();
  infoC();
  const e = document.querySelector(`#ag [data-c="${id}"]`);
  if (e) e.focus();
}
$('awc').onclick = e => {
  const q = e.target.closest('button[data-chip]');
  if (!q || deciding) return;
  const b = CUS.clean({ ...CUS.clone(CUS.mine()), chip: q.dataset.chip });
  if (!b) return;
  CUS.set(b);
  const s = CUS.store.save.find(z => z && z.name && z.name === b.name);
  if (s) {
    s.chip = b.chip;
    CUS.keep();
  }
  CUI.sendB();
  tone('square', 260, 520, 0.08, 0.12);
  drawArmsC();
  $('awc').querySelector(`[data-chip="${b.chip}"]`).focus();
};
/* ===== 組み立て画面 ===== */
Object.assign(ICON, {
  saber: svg('M2 11h16v5H2zM19 9h3v9h-3zM23 11h40l5 2.5-5 2.5H23z'),
  mega: svg('M1 9l9-4h22v3h26v2h11v5H58v2H34v8h-8v-8h-6l-3 6h-6l2-6H1z'),
  twin: svg('M2 3h20v3h40v5H22v2H2zM2 15h20v3h40v5H22v2H2z'),
  flamer: svg('M2 9h9V4h12v5h6v3h22V9h5v9h-5v-3H29l-3 4h-8l-2 6h-6l2-6H2zM60 8l8 5-8 6 2-5z'),
  launcher: svg('M2 9h12V4h20v4h22V6h6v12h-6v-2H34v4H22l-3 6h-7l2-6H2z'),
  drill: svg('M2 6h26v3h4l36 5-36 5h-4v3H2zM8 22h7v5H8z'),
  mortar: svg('M4 25l8-8L48 2l6 11-34 13H4zM54 4l8-3 5 9-8 4z'),
  cannon: svg('M2 6h26v3h40v4H28v2h40v4H28v4H2z'),
  none: svg(''),
  shield: svg('M22 2h26v14l-13 10-13-10z')
});
/* 腕のない円盤だけの短い呼び名 */
const nmW = k => (k === 'none' ? 'なし' : WEAPONS[k].name);
const CUI = (() => {
  const {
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
    clone,
    clean,
    store,
    made,
    own,
    weapon,
    backUnit,
    box
  } = CUS;
  let tab = 'body',
    undo = [],
    seat = 0,
    spin = 0;
  const cur = () => CUS.cur(),
    THUMB = {},
    queue = [];
  const YAW = {
    head: 0.35,
    body: 0.4,
    arms: 0.75,
    legs: 0.4,
    back: 2.9,
    right: -0.55,
    left: 0.75,
    shoulder: 0.6,
    paint: 0.3,
    look: 0.45
  };
  const sendB = () => {
    if (net.on) send({ t: 'k', c: 'cus', b: cur() });
  };
  function hold(v = scr) {
    if (kit.mech !== 'cus') return;
    const w = CUS.load(cur().p),
      a = v === 'arm',
      l = a && armSel === 'near';
    hm.wep = l && w.c ? w.c : !a && tab === 'shoulder' && w.s ? w.s : w.a;
    hm.sl = l ? 'left' : 'right';
    hm.ads = a ? 1 : 0;
    hm.bare = v === 'cus';
  }
  function bars(o) {
    const s = stats(cur().p),
      q = o && stats(o);
    $('cst').innerHTML = ROWS.map(([k, n, mx, f]) => {
      const d = q ? s[k] - q[k] : 0,
        z = Math.abs(d) > 0.004;
      return `<div><span>${n}</span><i><u style="width:${clamp((s[k] / mx) * 100, 2, 100)}%"></u></i><b class="${z ? (d > 0 ? 'pl' : 'mi') : ''}">${f(s[k])}${z ? (d > 0 ? '▲' : '▼') : ''}</b></div>`;
    }).join('');
  }
  const short = k =>
    k === 'paint'
      ? '色と柄'
      : k === 'look'
        ? '飾りなど'
        : off(k, cur().p)
          ? '―'
          : part(k, cur().p[k]).n.replace(/ヘッド|コア|アーム|レッグ/, '');
  function tabs() {
    $('ctb').innerHTML = SLOTS.filter(([k]) => k !== 'right' && k !== 'left')
      .map(
        ([k, n]) =>
          `<button role="tab" data-k="${k}" aria-selected="${tab === k}">${n}<small>${short(k)}</small></button>`
      )
      .join('');
  }
  function delta(k, q) {
    const a = stats(cur().p),
      b = stats({ ...cur().p, [k]: q.id }),
      o = [];
    for (const [f, n] of ROWS) {
      const d = b[f] - a[f];
      if (Math.abs(d) > 0.004)
        o.push(
          `<em class="${d > 0 ? 'pl' : 'mi'}">${n}${d > 0 ? '+' : '−'}${f === 'sp' || f === 'up' ? Math.abs(d).toFixed(2) : Math.abs(d)}</em>`
        );
    }
    return o.join('');
  }
  /* seat: 塗る場所。0=全体、1〜4=頭・胴・腕・脚 */
  const SEAT = ['全体', '頭', '胴', '腕', '脚'],
    SIZE = ['頭', '胴', '腕', '脚の太さ'],
    WHERE = ['頭の飾り', '肩の飾り', '腰の飾り'],
    tint = (b = cur()) => (seat && b.x.c[seat - 1]) || b.c;
  const sw = (i, L, n) => {
    const v = i < 2 ? tint()[i] : cur().c[i];
    return `<fieldset><legend>${n}</legend><div class="sw"><label style="--c:${v}">自由<input type="color" data-ci="${i}" value="${v}"></label>${L.map(c => `<button data-ci="${i}" data-c="${c}" style="background:${c}" aria-label="${n} ${c}" aria-pressed="${v === c}"></button>`).join('')}</div></fieldset>`;
  };
  const chips = (n, L) =>
    `<fieldset><legend>${n}</legend><div class="sw">${L.map(([d, t, on]) => `<button class="pt" ${d} aria-pressed="${on}">${t}</button>`).join('')}</div></fieldset>`;
  function setColor(q, i, v) {
    if (i > 1 || !seat) q.c[i] = v;
    else {
      const c = [...tint(q)].slice(0, 2);
      c[i] = v;
      q.x.c[seat - 1] = c;
    }
  }
  function looks() {
    const b = cur(),
      x = b.x,
      Q = b.p.body === 'quad',
      F = ['quad', 'hover', 'track'].includes(b.p.legs),
      no = [Q, Q, Q, F];
    return (
      (Q ? '<p>四脚ディスクは円盤だけの体なので、変えられるものが少ない</p>' : '') +
      `<fieldset><legend>大きさ</legend>${SIZE.map((n, i) => `<label class="sz"><span>${n}</span><input type="range" data-s="${i}" min="${LOOKS.LIM[i][0]}" max="${LOOKS.LIM[i][1]}" step="0.05" value="${x.s[i]}"${no[i] ? ' disabled' : ''}><output>${Math.round(x.s[i] * 100)}%</output></label>`).join('')}</fieldset>` +
      (Q
        ? ''
        : `<fieldset><legend>左腕</legend><label class="sz"><select data-al aria-label="左腕の種類"><option value="">右腕と同じ</option>${PARTS.arms.map(q => `<option value="${q.id}"${x.al === q.id ? ' selected' : ''}>${q.n}</option>`).join('')}</select></label></fieldset>`) +
      LOOKS.DECO.map((L, i) =>
        (i < 2 ? Q : F)
          ? ''
          : chips(
              WHERE[i],
              L.map(([id, n]) => [`data-d="${i}" data-v="${id}"`, n, x.d[i] === id])
            )
      ).join('')
    );
  }
  function list() {
    const L = $('cls'),
      b = cur();
    if (tab === 'paint') {
      L.className = 'paint';
      L.innerHTML =
        chips(
          '塗る場所',
          SEAT.map((n, i) => [`data-seat="${i}"`, n + (i && b.x.c[i - 1] ? ' ●' : ''), seat === i])
        ) +
        (seat && b.x.c[seat - 1]
          ? `<div class="sw rs"><button class="pt" data-rs>${SEAT[seat]}を全体と同じ色に戻す</button></div>`
          : '') +
        sw(0, MAIN, 'メイン') +
        sw(1, MAIN, 'サブ') +
        sw(2, EYES, '目の光') +
        `<fieldset><legend>柄</legend><div class="sw">${PATS.map(([k, n]) => `<button class="pt" data-pt="${k}" aria-pressed="${b.pt === k}">${n}</button>`).join('')}</div></fieldset>`;
      return;
    }
    if (tab === 'look') {
      L.className = 'paint';
      L.innerHTML = looks();
      return;
    }
    if (off(tab, b.p)) {
      L.className = 'nope';
      L.textContent = NOPE[tab];
      return;
    }
    L.className = '';
    L.innerHTML = PARTS[tab]
      .map(q => {
        const on = b.p[tab] === q.id,
          na = noArm(tab, q.id, b.p);
        return `<button data-id="${q.id}" aria-pressed="${on}"${na ? ' disabled' : ''}><span class="th" data-th="${tab}:${q.id}"></span><b>${q.n}</b><span>${na ? '腕がないと使えない' : on ? q.d : delta(tab, q) || q.d}</span></button>`;
      })
      .join('');
    for (const e of L.querySelectorAll('.th')) {
      const k = e.dataset.th;
      if (THUMB[k]) e.style.backgroundImage = `url(${THUMB[k]})`;
      else if (!queue.includes(k)) queue.push(k);
    }
  }
  let nt = 0;
  const note = t => {
    clearTimeout(nt);
    $('cnt').textContent = t;
    if (t) nt = setTimeout(() => ($('cnt').textContent = ''), 5000);
  };
  function draw(o) {
    bars(o);
    tabs();
    $('cnm').value = cur().name;
    $('cun').disabled = !undo.length;
    $('csa').textContent = same() < 0 ? '新しく保存' : '上書き保存';
  }
  function change(f) {
    const old = cur(),
      b = clone(old);
    f(b);
    const m = fix(b.p),
      n = clean(b);
    if (!n || JSON.stringify(old) === JSON.stringify(n)) return;
    undo.push(old);
    if (undo.length > 40) undo.shift();
    put1(n, old.p);
    if (m.length) note(m.map(k => k).join('と') + 'は腕がないと使えないので、銃に替えた');
  }
  function put1(n, o) {
    CUS.set(n);
    MECHS.cus = CUS.mech(n);
    hold();
    draw(o);
    const y = $('cls').scrollTop;
    list();
    $('cls').scrollTop = y;
    tone('square', 300, 520, 0.06, 0.1);
    sendB();
  }
  $('ctb').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    tab = b.dataset.k;
    tabs();
    list();
    $('cls').scrollTop = 0;
    const s = $('cls').querySelector('[aria-pressed=true]');
    if (s && tab !== 'look' && tab !== 'paint') s.scrollIntoView({ block: 'nearest' });
    hold();
    $('ctb').querySelector('[aria-selected=true]').focus();
  };
  $('cls').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.id)
      change(q => {
        q.p[tab] = d.id;
      });
    else if (d.c)
      change(q => {
        setColor(q, +d.ci, d.c);
      });
    else if (d.seat) {
      seat = +d.seat;
      list();
    } else if ('rs' in d)
      change(q => {
        q.x.c[seat - 1] = null;
      });
    else if (d.v)
      change(q => {
        q.x.d[+d.d] = d.v;
      });
    else if (d.pt)
      change(q => {
        q.pt = d.pt;
      });
  };
  $('cls').addEventListener('change', e => {
    if (e.target.type === 'color')
      change(q => {
        setColor(q, +e.target.dataset.ci, e.target.value);
      });
    else if ('al' in e.target.dataset)
      change(q => {
        q.x.al = e.target.value;
      });
    else if (e.target.dataset.s) {
      drop();
      if (old0) undo.push(old0);
      old0 = null;
      draw();
      sendB();
    }
  });
  /* 大きさは、つまみを動かしている間も機体に反映する。「戻す」には動かし始めの形を1回だけ積む */
  let old0 = null,
    want = null,
    raf = 0;
  const drop = () => {
    raf = 0;
    if (!want) return;
    const n = clone(cur());
    n.x.s[want[0]] = want[1];
    want = null;
    CUS.set(clean(n));
    MECHS.cus = CUS.mech(cur());
    hold();
  };
  $('cls').addEventListener('input', e => {
    const t = e.target;
    if (!t.dataset.s) return;
    old0 = old0 || cur();
    want = [+t.dataset.s, +t.value];
    t.nextElementSibling.textContent = Math.round(t.value * 100) + '%';
    if (!raf) raf = setTimeout(drop, 60);
  });
  $('cnm').onchange = () =>
    change(q => {
      q.name = $('cnm').value.trim();
    });
  $('cnm').onkeydown = e => {
    if (e.key === 'Enter') e.target.blur();
  };
  $('cun').onclick = () => {
    const o = undo.pop();
    if (o) put1(o, cur().p);
  };
  $('crn').onclick = () =>
    change(q => {
      const pick = a => a[(R() * a.length) | 0];
      for (const [k] of SLOTS.slice(0, 8)) if (k !== 'right' && k !== 'left') q.p[k] = pick(PARTS[k]).id;
      q.c = [pick(MAIN), pick(MAIN), pick(EYES)];
      q.pt = pick(PATS)[0];
      q.x = {
        s: LOOKS.LIM.map(([a, b]) => (R() < 0.5 ? 1 : a + R() * (b - a))),
        c: SEAT.slice(1).map(() => (R() < 0.2 ? [pick(MAIN), q.c[1]] : null)),
        al: R() < 0.3 ? pick(PARTS.arms).id : '',
        d: LOOKS.DECO.map(L => (R() < 0.5 ? 'none' : pick(L)[0]))
      };
      q.name =
        pick(['試作', '改', '零号', '野良', '深夜', '鉄骨', '暴走', '特売', '休日', '残業', 'ご近所']) +
        pick(['くん', '機', 'カスタム', 'スペシャル', 'ワークス', '号']);
    });
  const costOf = b => part('body', b.p.body).n + '＋' + part('legs', b.p.legs).n;
  const same = () => store.save.findIndex(b => b.name && b.name === cur().name);
  let ask = -1;
  function sheet() {
    const L = $('csv');
    L.replaceChildren();
    if (!store.save.length) {
      const e = document.createElement('li');
      e.textContent = 'まだない。下の「保存する」で、今の機体がここに並ぶ';
      L.append(e);
    }
    store.save.forEach((b, i) => {
      const e = document.createElement('li');
      e.innerHTML = `<div><b></b><small>${costOf(b)}</small></div><button data-d="${i}">${ask === i ? '本当に消す' : '消す'}</button><button data-l="${i}" class="go">呼び出す</button>`;
      e.querySelector('b').textContent = b.name || '名無し';
      L.append(e);
    });
    $('csn').textContent = store.save.length ? store.save.length + '機' : '';
    $('cpr').innerHTML = PRESET.map(
      (b, i) => `<button data-p="${i}">${b.name}<small>${costOf(b)}</small></button>`
    ).join('');
  }
  /* 同じ名前があれば上書き、なければ新しく1機ふえる */
  $('csa').onclick = () => {
    let b = clone(cur());
    if (!b.name) {
      let i = 1;
      while (store.save.some(q => q.name === '機体' + i)) i++;
      change(q => {
        q.name = '機体' + i;
      });
      b = clone(cur());
    }
    const i = same();
    if (i < 0 && store.save.length >= CUS.MAX) {
      note('保存できるのは' + CUS.MAX + '機まで。一覧からどれかを消してね');
      return;
    }
    if (i < 0) store.save.push(b);
    else store.save[i] = b;
    CUS.keep();
    ask = -1;
    sheet();
    draw();
    note(i < 0 ? `「${b.name}」を保存した(${store.save.length}機目)` : `「${b.name}」を上書きした`);
    tone('square', 500, 900, 0.09, 0.12);
  };
  $('cop').onclick = () => {
    const h = $('cbx').hidden;
    $('cbx').hidden = !h;
    $('cop').setAttribute('aria-expanded', h);
    ask = -1;
    if (h) sheet();
  };
  $('cbx').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.d) {
      const i = +d.d;
      if (ask === i) {
        const q = store.save.splice(i, 1)[0];
        CUS.keep();
        ask = -1;
        note('「' + (q.name || '名無し') + '」を消した');
        draw();
      } else ask = i;
      sheet();
    } else if (d.l || d.p) {
      const q = clean(clone(d.l ? store.save[+d.l] : PRESET[+d.p]));
      if (q) {
        undo.push(cur());
        put1(q, cur().p);
        $('cbx').hidden = true;
        $('cop').setAttribute('aria-expanded', false);
      }
    }
  };
  /* パーツの小さな絵。画面を開いている間に1枚ずつ描く */
  let tr = null;
  const BC = ['#d9d3c4', '#54606a', '#7ff5ff'];
  function thumb() {
    const k = queue.shift();
    if (!k) return;
    const [s, id] = k.split(':');
    if (id === 'none') return;
    CUS.neutral(() => {
      const o = new T.Group();
      if (s === 'right' || s === 'left' || s === 'shoulder') {
        const w = weapon(id);
        if (id === 'mortar') w.rotation.z = -PI / 2 - 0.6;
        if (id === 'swarm') w.rotation.set(0.5, 0.5, 0);
        else if (id === 'shield') w.rotation.y = PI * 0.85;
        else {
          w.rotation.z = -PI / 2 - 0.35;
          o.rotation.y = 0.25;
        }
        o.add(w);
      } else if (s === 'back') {
        const b = backUnit(id);
        b.rotation.y = -0.5;
        o.add(b);
      } else if (own(s, id)) {
        if (s === 'arms') {
          const f = own(s, id)(BC, 4, 4),
            u = f[0](1),
            w = f[1](1);
          w.position.y = -4;
          w.rotation.x = 0.5;
          o.add(u, w);
        } else o.add(own(s, id)(BC, 4.2, 3.2));
        o.rotation.y = PI - 0.55;
      } else {
        const r = made(id, BC, BC[2]);
        if (r.step) r.step(0, 0);
        for (const f of r.flames) f.visible = false;
        const a = s === 'head' ? r.head : s === 'body' ? r.torso : s === 'arms' ? r.aR.u : r.hips;
        if (s === 'body') for (const q of [r.head, r.aL.u, r.aR.u]) q.removeFromParent();
        if (s === 'legs') r.torso.removeFromParent();
        if (s === 'head' && !a.children.length) return;
        a.removeFromParent();
        if (s !== 'legs') a.position.set(0, 0, 0);
        if (s === 'arms') a.rotation.x = 0.2;
        o.add(a);
        o.rotation.y = PI - 0.55;
      }
      const b = box(o),
        c = b.getCenter(V()),
        z = b.getSize(V()),
        sc = new T.Scene();
      sc.add(new T.HemisphereLight('#ffffff', '#7d756c', 2.4));
      const d = new T.DirectionalLight('#fff', 2.6);
      d.position.set(-6, 9, 10);
      sc.add(d, o);
      const q = Math.max(z.x, z.y) * 0.56 + 0.2,
        cm = new T.OrthographicCamera(-q, q, q, -q, 0.1, 200);
      cm.position.set(c.x, c.y + z.y * 0.12, c.z + 60);
      cm.lookAt(c);
      const S = 128;
      if (!tr) {
        tr = new T.WebGLRenderTarget(S, S, { samples: 4 });
        tr.texture.colorSpace = T.SRGBColorSpace;
      }
      const cc = ren.getClearColor(new T.Color()),
        ca = ren.getClearAlpha();
      ren.setRenderTarget(tr);
      ren.setClearColor(0, 0);
      ren.clear();
      ren.render(sc, cm);
      const px = new Uint8Array(S * S * 4);
      ren.readRenderTargetPixels(tr, 0, 0, S, S, px);
      ren.setRenderTarget(null);
      ren.setClearColor(cc, ca);
      const cn = document.createElement('canvas');
      cn.width = cn.height = S;
      const g = cn.getContext('2d'),
        im = g.createImageData(S, S);
      for (let y = 0; y < S; y++) im.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
      g.putImageData(im, 0, 0);
      THUMB[k] = cn.toDataURL();
      for (const e of document.querySelectorAll(`[data-th="${k}"]`)) e.style.backgroundImage = `url(${THUMB[k]})`;
      CUS.free(o);
    });
  }
  /* 機体選びの画面に出す、保存した機体 */
  function quickList() {
    const o = $('cqs');
    o.hidden = $('cgo').hidden = kit.mech !== 'cus';
    if (o.hidden) return;
    o.replaceChildren();
    store.save.forEach((b, i) => {
      if (!b) return;
      const e = document.createElement('button');
      e.className = 'sub';
      e.textContent = b.name || '名無し';
      e.setAttribute('aria-pressed', JSON.stringify(b) === JSON.stringify(cur()));
      e.onclick = () => {
        if (deciding) return;
        CUS.set(clean(clone(b)));
        MECHS.cus = CUS.mech(cur());
        hold();
        sendB();
        drawPick();
        tone('square', 300, 520, 0.06, 0.1);
      };
      o.append(e);
    });
  }
  $('cgo').onclick = () => {
    if (!deciding) show('cus');
  };
  $('cok').onclick = () => show('mech');
  $('cus0').onclick = () => {
    audio();
    solo = true;
    setMechPick0('cus');
    show('cus');
    say('');
  };
  const setMechPick0 = k => {
    kit.mech = k;
    saveKit();
    hm.mech = k;
  };
  return {
    open() {
      undo = [];
      seat = 0;
      $('cbx').hidden = true;
      hold();
      draw();
      list();
      for (const [k] of SLOTS) if (PARTS[k]) for (const q of PARTS[k]) 0;
    },
    hold,
    quickList,
    sendB,
    yaw: () => YAW[tab] ?? 0.3,
    tick() {
      if (queue.length && drag === null) thumb();
    },
    thumbs() {
      while (queue.length) thumb();
    },
    tab(k) {
      tab = k;
      tabs();
      list();
      hold();
    },
    change
  };
})();
