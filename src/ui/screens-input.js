/* 入力 */
const key = {},
  btn = {},
  /* 上下に見られる角度。ほぼ真上・真下(88度)まで */
  LOOK = 1.54;
let playing = false,
  free = false,
  locked = false,
  wasLocked = false,
  dashQ = false,
  atkQ = false,
  aimN = false,
  fails = 0,
  failAt = 0,
  wheelAt = 0;
const say = t => ($('msg').textContent = t);
/* 画面: title → match → mech(ロボ選択) → arm(武器選択) → 試合 */
/* 的の練習: 次に始める時、カタパルトから出る */
let soloGo = false;
let photo = false;
const PH = { y: 0.7, p: 0.42, r: 42, on: true };
let scr = 'title',
  solo = false,
  autoTry = false;
const hangar = () => scr === 'mech' || scr === 'arm' || scr === 'cus',
  PICKING = () => net.on && (ref.phase === 'map' || ref.phase === 'mech' || ref.phase === 'arm');
/* 覗いている間だけ重装の上半身を透かす */
function ghost(on) {
  for (const o of my.fade)
    if (o.isMesh) {
      {
        const u = o.userData;
        if (!u.mg) u.mg = o.material;
        o.material = on ? GHOST : u.m0 || u.mg;
      }
    }
}
function show(v) {
  if (v !== 'none') {
    wantIn = false;
    if (v !== 'ready' && v !== 'arm') soloGo = false;
  }
  /* 倉庫と試合では重さが違うので、描く細かさを決め直す */
  const h0 = hangar();
  scr = v;
  if (h0 !== hangar()) fineNew();
  if (v === 'sel') setTimeout(drawModes);
  setTimeout(() => {
    if (scr === v) drawMaps();
  });
  if (v !== 'none' && photo) {
    photo = false;
    document.body.classList.remove('photo');
  }
  for (const i of ['title', 'sel', 'opt', 'match', 'map', 'mech', 'cus', 'arm', 'ready', 'res']) $(i).hidden = i !== v;
  document.body.classList.toggle('play', v === 'none');
  document.body.classList.toggle('hang', hangar());
  (hangar() ? hg : scene).add(my.root, my.ham);
  my.gh = false;
  if (hangar()) skin(my, null);
  ghost(false);
  if (hangar()) enterHangar(v);
  if (v === 'match') {
    $('lob').hidden = false;
    $('wait').hidden = true;
  }
}
const dmgName = k =>
  k === 'rocket'
    ? 'バズーカ'
    : k === 'gl'
      ? 'グレネード銃'
      : k === 'ms'
        ? '迫撃砲'
        : k === 'missile'
          ? '追尾ミサイル'
          : WEAPONS[k]
            ? WEAPONS[k].name
            : SKILL[k]
              ? SKILL[k].name
              : NADES[k]
                ? 'グレネード(' + NADES[k].name + ')'
                : k;
/* 試合後: どの武器で何ダメージ与えたか */
function stats(a) {
  const col = (t, g) => {
    const L = Object.keys(g || {})
        .filter(
          k =>
            Object.hasOwn(WEAPONS, k) ||
            Object.hasOwn(NADES, k) ||
            Object.hasOwn(SKILL, k) ||
            k === 'rocket' ||
            k === 'missile' ||
            Object.hasOwn(LOB, k)
        )
        .map(k => [dmgName(k), num(g[k], 99999)])
        .sort((x, y) => y[1] - x[1]),
      sum = L.reduce((x, y) => x + y[1], 0),
      d = document.createElement('div'),
      h = document.createElement('h3');
    h.textContent = t + 'の与ダメージ 合計' + Math.round(sum);
    d.append(h);
    for (const [n, v] of L) {
      const p = document.createElement('p'),
        i = document.createElement('i'),
        u = document.createElement('u'),
        x = document.createElement('span'),
        y = document.createElement('b');
      x.textContent = n;
      y.textContent = Math.round(v);
      u.style.width = (v / (L[0][1] || 1)) * 100 + '%';
      i.append(u);
      p.append(x, i, y);
      d.append(p);
    }
    if (!L.length) {
      const p = document.createElement('p');
      p.textContent = 'なし';
      d.append(p);
    }
    return d;
  };
  $('stat').replaceChildren(col('自分', ref.log && ref.log[a]), col(net.name, ref.log && ref.log[1 - a]));
}
const panel = (h, b) => {
  $('head').textContent = h;
  $('go').textContent = b;
  $('chg').hidden = net.on;
  show('ready');
};
/* 離した知らせが届かない時の見張り(歩き続けるのを防ぐ)。
   1. キーを押し続けると、同じキーの知らせがくり返し届く。ほかのキーに触っていないのに急に止まったら、もう離している
   2. 押したままのはずのキーが、新しく押された = 離した知らせが消えた証拠。そのPCを覚えておき(bad)、早めに離す
   3. 反対向きのキーを押したら、前の向きは必ず離れる。入りっぱなしになっても、後ろへ入れれば止まる */
const HOLD1 = { c: '', n: 0, w: 0, idle: 0, bad: false, own: {}, lost: 0, log: [] },
  MOVK = /^(Key[WASD]|Arrow\w+)$/,
  /* 反対向きのキー。後から押した方を優先し、前の方は離したことにする */
  ANTI = {
    KeyW: 'KeyS',
    KeyS: 'KeyW',
    KeyA: 'KeyD',
    KeyD: 'KeyA',
    ArrowUp: 'ArrowDown',
    ArrowDown: 'ArrowUp',
    ArrowLeft: 'ArrowRight',
    ArrowRight: 'ArrowLeft'
  };
try {
  HOLD1.bad = localStorage.getItem('hako-hold') === '1';
} catch {}
const holdBad = v => {
  HOLD1.bad = v;
  try {
    localStorage.setItem('hako-hold', v ? '1' : '0');
  } catch {}
  if ($('oH')) $('oH').checked = v;
};
const holdLog = t => {
  HOLD1.log.push(t);
  if (HOLD1.log.length > 14) HOLD1.log.shift();
};
const holdSee = (c, rep) => {
  /* 押したままのはずのキーが、間を置いて新しく押された = 離した知らせが消えていた */
  if (!rep && key[c] && MOVK.test(c) && performance.now() - (HOLD1.own[c] || 0) > 700) {
    HOLD1.lost++;
    holdLog('消えた:' + c);
    holdBad(true);
  }
  HOLD1.own[c] = performance.now();
  if (!rep) {
    holdLog(c);
    if (ANTI[c]) key[ANTI[c]] = 0;
  }
  /* くり返しの印を付けないPCもあるので、短い間に同じキーが来た時もくり返しとみなす */
  HOLD1.n = HOLD1.c === c && (rep || (key[c] && HOLD1.idle <= 0.7)) ? HOLD1.n + 1 : 0;
  HOLD1.c = c;
  HOLD1.w = HOLD1.idle = 0;
};
const holdTick = dt => {
  /* 画面が固まっていた時間は数えない */
  const d = Math.min(dt, 0.05),
    now = performance.now();
  HOLD1.idle += d;
  /* 一度でも消えたPC: そのキー自身の知らせが2.5秒来なければ離す(ほかのキーを押していても) */
  if (HOLD1.bad)
    for (const k in key)
      if (key[k] && MOVK.test(k) && now - (HOLD1.own[k] || 0) > 2500) {
        key[k] = 0;
        holdLog('自動で離した:' + k);
      }
  if (HOLD1.n < 4 || !key[HOLD1.c]) return;
  HOLD1.w += d;
  if (HOLD1.w < (HOLD1.bad ? 0.25 : 0.7)) return;
  key[HOLD1.c] = 0;
  HOLD1.n = 0;
};
const quiet = () => {
  for (const k in key) key[k] = 0;
  HOLD1.n = 0;
  btn.l = btn.r = 0;
  aimN = false;
  atkQ = dashQ = false;
  if (jetG) jetG.gain.value = 0;
};
const tipped = {},
  TIP0 = $('tip').textContent;
let tipT = 0;
const showTip = () => {
  /* 操作の案内。初めてのマップの種類(地面あり・無重力)ごとに1回だけ出す */
  const tk = HV() ? 'h' : MP.zero ? 'z' : 'g';
  if (!tipped[tk]) {
    tipped[tk] = true;
    $('tip').textContent = HV()
      ? '陸戦: 機体が重い。Shiftは地上だけ、スペースは短い噴射。木や岩に隠れて撃ち、壊れた腕と脚は回復か補給で直す'
      : MP.zero
        ? 'WASDで噴射、手を離すと止まる。スペースで上、Vで下。Shift長押しでアフターバーナー'
        : TIP0;
    $('tip').style.opacity = 1;
    clearTimeout(tipT);
    tipT = setTimeout(() => ($('tip').style.opacity = 0), 9000);
  }
};
const begin = () => {
  playing = true;
  wantIn = false;
  clearTimeout(lockT);
  if (PICKING()) {
    say(ref.ready[1 - ME()] ? '' : net.name + 'の決定を待ってる…');
    return;
  }
  say('');
  show('none');
  if (soloGo) soloLaunch();
};
const unlock = () => {
  playing = false;
  quiet();
  if (document.pointerLockElement) document.exitPointerLock();
};
const pause = () => {
  playing = false;
  quiet();
  if (PICKING() || (net.on && ref.phase === 'over')) return;
  panel('一時停止中', 'つづける');
  say(net.on ? '試合は止まらないので、早めに戻ろう' : '');
};
/* マウスを固定できない時(Escで抜けた直後や、固定を許さないブラウザ)。
   少し待って1回だけ自動でやり直し、それでもだめなら固定なしで始める。画面が止まったままにはしない */
let lockT = 0;
const noLock = () => {
  if (playing || locked || autoTry) return;
  const n = performance.now();
  if (n - failAt < 250) return;
  failAt = n;
  clearTimeout(lockT);
  if (++fails < 2) {
    say('マウスを固定してる…');
    lockT = setTimeout(() => {
      if (wantIn && !playing && !locked) enter();
    }, 1400);
    return;
  }
  fails = 0;
  free = true;
  begin();
};
let rawTry = false;
const plainLock = () => {
  rawTry = false;
  try {
    const p = ren.domElement.requestPointerLock();
    if (p && p.catch) p.catch(noLock);
  } catch {
    noLock();
  }
};
/* マウスの生の動きを使う(Windowsの拡大表示でカーソルが流れるのを防ぐ)。非対応なら普通の固定にする */
let wantIn = false;
const enter = () => {
  audio();
  if (free || locked) {
    begin();
    return;
  }
  wantIn = true;
  /* 返事が来ないブラウザでも、必ず先へ進む */
  clearTimeout(lockT);
  lockT = setTimeout(() => wantIn && noLock(), 2500);
  rawTry = true;
  try {
    const p = ren.domElement.requestPointerLock({ unadjustedMovement: true });
    if (p && p.catch)
      p.then(
        () => (rawTry = false),
        e => {
          if (e && e.name === 'NotSupportedError') plainLock();
          else {
            rawTry = false;
            noLock();
          }
        }
      );
    else rawTry = false;
  } catch {
    plainLock();
  }
};
const autoEnter = () => {
  autoTry = true;
  enter();
  /* ここはボタンを押していないので、固定できなくても待つだけ */
  wantIn = false;
  clearTimeout(lockT);
  setTimeout(() => (autoTry = false), 600);
};
$('go').onclick = () => {
  enter();
};
document.addEventListener('pointerlockerror', () => {
  if (!rawTry) noLock();
});
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === ren.domElement;
  if (locked) {
    wasLocked = true;
    fails = 0;
    free = false;
    autoTry = false;
    begin();
  } else if (playing) pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) quiet();
});
addEventListener('blur', () => {
  /* 窓を離れると、キーを離した知らせが届かない。押しっぱなしのまま歩き続けないようにする */
  quiet();
  if (playing) {
    pause();
    if (locked) document.exitPointerLock();
  }
});
addEventListener('mousemove', e => {
  if (!playing || Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return;
  if (photo) {
    PH.y -= e.movementX * 0.004;
    PH.p = clamp(PH.p + e.movementY * 0.004, -0.15, 1.5);
    return;
  }
  if (me.drn) {
    const q = me.drn,
      k = TUNE.sens * (free ? 1.6 : 1) * 1.05;
    q.yaw -= e.movementX * k;
    q.pitch = clamp(q.pitch - e.movementY * k, -1.35, 1.25);
    return;
  }
  const k =
    TUNE.sens *
    (free ? 1.6 : 1) *
    lerp(1, ((W0().zoom || 62) / 62) * 1.15, me.ads) *
    (me.chg > 0 ? 0.15 / (me.ads > 0.5 ? 0.7 : 1) : 1);
  if (!e.shiftKey) key.ShiftLeft = key.ShiftRight = 0;
  me.yaw -= e.movementX * k;
  me.pitch = clamp(me.pitch - e.movementY * k, -LOOK, LOOK);
});
addEventListener(
  'wheel',
  e => {
    if (!playing) return;
    const n = performance.now();
    if (Math.abs(e.deltaY) < 4 || n - wheelAt < 130) return;
    wheelAt = n;
    if (photo) PH.r = clamp(PH.r + Math.sign(e.deltaY) * 4, 16, 90);
    else {
      /* 銃・近接・グレネードを順に回す。残り0個のグレネードは飛ばす */
      const L = (me.cs ? (me.disc ? [0, 2, 4] : [0, 1, 4]) : [0, 1, 2, 3, 4]).filter(
          i =>
            i === me.slot ||
            (!(i === 3 && MECHS[me.mech].first) &&
              me.slots[i] !== 'none' &&
              !(i === 1 && me.cs && me.s2) &&
              (i < 4 || me.nn > 0))
        ),
        i = L.indexOf(me.slot),
        q = i < 0 ? me.hd : L[(i + (e.deltaY > 0 ? 1 : L.length - 1)) % L.length];
      if (q !== me.slot) pick(q);
    }
  },
  { passive: true }
);
let abDown = '';
/* この機体の能力のキー */
const abKey = () => {
  const M = MECHS[me.mech];
  if (me.cs) return me.chip ? 'KeyE' : 'cus';
  return M.wire && !['cloak', 'pg'].some(k => M[k]) ? 'KeyE' : 'KeyC';
};
addEventListener('mousedown', e => {
  if (!playing) return;
  if (photo) {
    PH.on = !PH.on;
    return;
  }
  /* 固定なしで始めた時は、撃つたびに、そっと固定を試す */
  if (free && !locked) {
    try {
      const p = ren.domElement.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch {}
  }
  if (e.button === 0) {
    btn.l = 1;
    me.trig = 0.2;
    atkQ = true;
    if (me.wep === 'nade') aimN = true;
  }
  if (e.button === 2) btn.r = 1;
  /* 横のボタン: 手前=能力(C か E)、奥=近接 */
  if (e.button === 3) {
    e.preventDefault();
    const k = abKey();
    if (k === 'cus') pick(me.slot === 2 ? me.hd : 2);
    else key[(abDown = k)] = 1;
  }
  if (e.button === 4) {
    e.preventDefault();
    quick();
  }
});
addEventListener('mouseup', e => {
  if (e.button === 0) {
    btn.l = 0;
    if (aimN && me.wep === 'nade') {
      aimN = false;
      const n = me.nn;
      toss();
      if (me.nn < n) me.back = me.gun;
    }
  }
  if (e.button === 2) btn.r = 0;
});
addEventListener('mouseup', e => {
  if (e.button > 2) e.preventDefault();
  if (e.button === 3 && abDown) {
    key[abDown] = 0;
    abDown = '';
  }
});
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (!playing) return;
  if (e.code === 'Escape' && free) return pause();
  if (['Space', 'Tab'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault();
  holdSee(e.code, e.repeat);
  if (e.repeat) {
    /* くり返し届くのは、本当に押している証拠 */
    if (MOVK.test(e.code) && !(ANTI[e.code] && key[ANTI[e.code]]) && !e.metaKey && !e.altKey && !e.ctrlKey)
      key[e.code] = 1;
    return;
  }
  if (e.metaKey || e.altKey) {
    quiet();
    return;
  }
  key[e.code] = 1;
  if (e.code.startsWith('Shift')) dashQ = true;
  if (e.code === 'KeyT') FPV.toggle();
  if (e.code === 'KeyP' && !net.on) {
    photo = !photo;
    PH.y = me.yaw + 0.7;
    PH.p = 0.5;
    PH.on = true;
    document.body.classList.toggle('photo', photo);
    me.ads = 0;
    btn.l = btn.r = 0;
  }
  if (photo) return;
  if (e.code === 'KeyR') reload();
  if (e.code === 'KeyF' || (e.code === 'KeyV' && !MP.zero)) quick();
  if (/^Digit[1-5]$/.test(e.code)) pick(+e.code[5] - 1);
  if (e.code === 'KeyC' && me.cs) pick(me.slot === 2 ? me.hd : 2);
  if (e.code === 'KeyQ') pick(me.slot === 4 ? me.gun : 4);
});
/* 拡張機能などに横取りされる前に受け取る(最後の true) */
addEventListener(
  'keyup',
  e => {
    HOLD1.idle = 0;
    holdLog('離:' + e.code);
    /* 日本語入力などで、どのキーか分からない時は全部離す。本当に押しているキーは、くり返しの知らせで戻る */
    if (!e.code || e.code === 'Unidentified') quiet();
    key[e.code] = 0;
    if (e.key === 'Meta' || e.key === 'Alt') quiet();
  },
  true
);
