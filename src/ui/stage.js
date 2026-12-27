/* ===== 見せ場 =====
   試合の外で、機体を街に立たせて見せる場面。
   title=タイトル、vs=ラウンド前の対面、win=試合後の勝者。
   場面の間は、いつもの更新(step)を止めて、専用の姿勢とカメラで描く */
const STG = (() => {
  /* 機体の立つ場所と、機体から見たカメラの向き。景色に奥行きがあって、顔に日が当たる所を選んである */
  const AT = {
    dome: [0, 0, 60, 0.35],
    city: [-351, 0, -119, 5.24],
    towers: [-293, 0, -3, 5.24],
    shibuya: [-24, 7.72, -24, 5.24],
    wild: [-148, 14, -61, 5.24],
    jungle: [186, 2, 150, 5.24],
    yama: [372, 0, 150, 5.24],
    moon: [316, 0, 26, 5.76],
    orbit: [-160, 150, 225, 5.24],
    grave: [110, 172, 90, 0.885],
    fort: [-330, 150, -200, 4.17]
  };
  const VS = 2.7,
    A = { ...hm, pos: V(), vel: V() },
    B = { ...hm, pos: V(), vel: V() },
    at = V(),
    f = V(),
    s = V(),
    ease = q => 1 - (1 - clamp(q, 0, 1)) ** 3;
  let mode = '',
    t = 0,
    left = 0,
    who = 0;
  const titled = () =>
    !net.on &&
    ['title', 'sel', 'match', 'opt'].includes(scr) &&
    !(scr === 'opt' && !['title', 'sel'].includes(optBack));
  /* 前の試合の名残(分身・相棒・変形など)を片付けて、素の機体に戻す */
  const clean = () => {
    for (const i of [0, 1]) {
      ptnOff(i);
      bunOff(i);
    }
    my.fw = op.fw = 0;
    raidNew(me);
    raidNew(ri);
    skin(my, null);
    skin(op, null);
    ghost(false);
    op.ham.visible = op.disk.visible = op.dr.visible = false;
    for (const q of [A, B]) Object.assign(q, { pitch: 0, ads: 0, recoil: 0, rel: 0, sw: 0, mel: null, legYaw: 0 });
    photo = false;
  };
  const spot = () => {
    const q = AT[mapId] || AT.city;
    at.set(q[0], q[1], q[2]);
    f.set(Math.sin(q[3]), 0, Math.cos(q[3]));
    s.set(f.z, 0, -f.x);
    return q[3] + PI;
  };
  const stand = (q, m, yaw, off) => {
    q.mech = m;
    q.wep = handM(m);
    q.pos.copy(at).addScaledVector(s, off);
    q.ground = !MP.zero;
    q.yaw = yaw;
    if (!q.on) q.face = yaw;
    q.on = true;
  };
  function enter(m) {
    if (mode === m) return;
    mode = m;
    t = 0;
    A.on = B.on = false;
    clean();
  }
  function leave() {
    if (!mode) return;
    mode = '';
    op.root.visible = net.on && ri.alive;
    if (!net.on) for (const q of dummies) q.o.visible = q.alive;
    my.root.visible = true;
  }
  /* 対面が終わったら、出撃の演出へ */
  function vs(sec) {
    left = sec;
    enter('vs');
    const a = ME(),
      card = (id, m, n, won) => {
        const e = $(id);
        e.innerHTML = `${badge(m === 'cuo' ? 'cus' : m)}<b></b><p><span></span>${isDuel() ? pips(won) : ''}</p>`;
        e.querySelector('b').textContent =
          m === 'cus' ? CUS.mine().name || 'カスタム' : m === 'cuo' ? 'カスタム' : MECHS[m].name;
        e.querySelector('span').textContent = n;
      };
    card('vA', ref.mech[a], '自分', ref.score[a]);
    card('vB', ref.mech[1 - a], net.name, ref.score[1 - a]);
    $('vR').textContent = isDuel() ? 'ラウンド ' + ref.round : modeOf().name;
    $('vsb').hidden = false;
    document.body.classList.add('vs');
    hiss('bandpass', 300, 2600, 0.4, 0.5);
    tone('sine', 90, 45, 0.5, 0.5);
    setTimeout(
      () => mode === 'vs' && (tone('square', 130, 60, 0.18, 0.3), hiss('highpass', 2500, 900, 0.25, 0.4)),
      380
    );
  }
  function vsEnd() {
    $('vsb').hidden = true;
    document.body.classList.remove('vs');
    leave();
  }
  function win(w) {
    who = w;
    mode = '';
    enter('win');
    tone('square', 392, 392, 0.14, 0.16);
    setTimeout(() => tone('square', 523, 523, 0.14, 0.16), 140);
    setTimeout(() => tone('square', w === ME() ? 784 : 330, w === ME() ? 784 : 262, 0.5, 0.18), 280);
  }
  /* true の間は、場面の側で動かす */
  function tick(dt) {
    if (mode === 'vs' && (!net.on || ref.phase !== 'count')) vsEnd();
    if (mode === 'win' && (!net.on || ref.phase !== 'over')) leave();
    if (titled()) enter('title');
    else if (mode === 'title') leave();
    if (!mode) return false;
    t += dt;
    time += dt;
    const y = spot();
    for (const q of dummies) q.o.visible = false;
    if (mode === 'title') {
      stand(A, kit.mech, y - 0.25 + Math.sin(t * 0.3) * 0.12, 0);
      A.pitch = Math.sin(t * 0.45) * 0.08;
      A.crouch = 0;
      const dz = EGG.dance(dt, A);
      A.yaw += dz;
      pose(my, A, dt, false, 0, 0);
      my.root.visible = true;
      op.root.visible = false;
    } else if (mode === 'vs') {
      const a = ME(),
        g = 26 * (1 - ease(t / 0.55));
      stand(A, kit.mech, y + 0.62, -11 - g);
      stand(B, theirs.mech, y - 0.62, 11 + g);
      pose(my, A, dt, false, 0, 0);
      pose(op, B, dt, false, 0, 0);
      my.root.visible = op.root.visible = true;
      if (t >= VS) {
        vsEnd();
        LAUNCH.start(left - VS);
        return false;
      }
    } else {
      const mine = who === ME(),
        q = mine ? A : B,
        b = mine ? my : op;
      stand(q, mine ? kit.mech : theirs.mech, y - 0.2, 0);
      /* 決めポーズ: 前へ構えてから、武器を空へ突き上げる */
      const k = clamp((t - 0.55) / 0.35, 0, 1);
      q.ads = t > 0.15 ? 0.3 : 0;
      q.pitch = 1.02 * k * k * (3 - 2 * k) + Math.sin(t * 1.1) * 0.02 * k;
      pose(b, q, dt, false, 0, 0);
      my.root.visible = mine;
      op.root.visible = !mine;
    }
    return true;
  }
  /* 場面のカメラ。機体は画面の右寄りに立つ */
  function view() {
    const wide = innerWidth / innerHeight > 1.25 ? 1 : 0;
    if (mode === 'vs') {
      const d = 45 - 6 * ease(t / 0.7) - t * 0.9;
      cam.position.copy(at).addScaledVector(f, d);
      cam.position.y += 5.5;
      tmp.copy(at);
      tmp.y += 10.5;
      cam.fov = 40;
    } else {
      const w = mode === 'win',
        a = w ? -0.5 + 0.5 * ease(t / 1.6) + Math.sin(Math.max(0, t - 1.6) * 0.16) * 0.12 : 0,
        d = w ? 31 - 4 * ease(t / 1.6) : 27;
      tmp2.copy(f).applyAxisAngle(tmp.set(0, 1, 0), a);
      cam.position
        .copy(at)
        .addScaledVector(tmp2, d)
        .addScaledVector(s, -6 * wide);
      cam.position.y += w ? 2.6 : 3.6;
      tmp.copy(at).addScaledVector(s, -7 * wide);
      tmp.y += w ? 12.5 : 11;
      cam.fov = wide ? 48 : 62;
    }
    cam.updateProjectionMatrix();
    cam.lookAt(tmp);
  }
  /* タイトルの背景は動かないので、1度だけ描いて写しておき、毎コマは機体だけを描く(遅いPCでもなめらかに動く) */
  let shot = null,
    shotK = '',
    shotT = 0;
  const flatS = new T.Scene(),
    flatC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    flatM = new T.ShaderMaterial({
      uniforms: { m: { value: null } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'uniform sampler2D m;varying vec2 u;void main(){gl_FragColor=texture2D(m,u);}',
      depthTest: false,
      depthWrite: false
    }),
    size = new T.Vector2();
  const flatQ = new T.Mesh(new T.PlaneGeometry(2, 2), flatM);
  flatQ.frustumCulled = false;
  flatS.add(flatQ);
  function draw() {
    if (mode !== 'title') return false;
    ren.getDrawingBufferSize(size);
    const k = [mapId, size.x, size.y, kit.mech, FINE.k, DET.off].join();
    /* 開いた直後は絵や文字の用意が続くので、落ち着くまで何度か撮り直す */
    if (k !== shotK || (shotT < 3 && t > [0, 0.6, 2][shotT])) {
      if (k !== shotK) shotT = 0;
      shotK = k;
      shotT++;
      if (!shot || shot.image.width !== size.x || shot.image.height !== size.y) {
        if (shot) shot.dispose();
        shot = new T.FramebufferTexture(size.x, size.y);
        shot.minFilter = shot.magFilter = T.LinearFilter;
        flatM.uniforms.m.value = shot;
      }
      /* 機体は、地面に影だけ落とす */
      const M = new Set();
      my.root.traverse(o => o.isMesh && o.visible && [].concat(o.material).forEach(m => M.add(m)));
      const L = [...M].map(m => [m, m.colorWrite, m.depthWrite]);
      for (const m of M) m.colorWrite = m.depthWrite = false;
      ren.shadowMap.autoUpdate = true;
      ren.render(scene, cam);
      for (const [m, a, b] of L) {
        m.colorWrite = a;
        m.depthWrite = b;
      }
      ren.copyFramebufferToTexture(new T.Vector2(0, 0), shot);
    }
    const H = [];
    for (const o of scene.children)
      if (o !== my.root && !o.isLight && o !== sun.target && o.visible) {
        H.push(o);
        o.visible = false;
      }
    const bg = scene.background,
      ac = ren.autoClear;
    ren.autoClear = true;
    ren.shadowMap.autoUpdate = false;
    ren.render(flatS, flatC);
    ren.autoClear = false;
    ren.shadowMap.autoUpdate = true;
    scene.background = null;
    ren.render(scene, cam);
    ren.autoClear = ac;
    scene.background = bg;
    for (const o of H) o.visible = true;
    return true;
  }
  return {
    draw,
    vs,
    win,
    tick,
    view,
    VS,
    at,
    get on() {
      return !!mode;
    },
    get mode() {
      return mode;
    }
  };
})();
/* 取ったラウンドの数。勝ちに必要な数だけ、四角を並べる */
const pips = n =>
  `<i class="pp">${Array.from({ length: Math.max(TUNE.winAt, n | 0) }, (_, i) => `<u${i < n ? ' class="on"' : ''}></u>`).join('')}</i>`;
/* ----- 自分の記録(試合後に見せる) ----- */
const MYS = { shot: 0, hit: 0, wall: 0, n: -1, mel: 0, kill: 0 },
  mysNew = () => Object.assign(MYS, { shot: 0, hit: 0, wall: 0, n: -1, mel: 0, kill: 0 });
/* 散弾や連装は、引き金1回で1発と数える */
const mysHit = s => {
  if (s.n === MYS.n) return;
  MYS.n = s.n;
  MYS.hit++;
};
/* ----- ラウンドの決着: 少しスローになり、帯で見せる ----- */
const BND = { k: '', t0: -9e9 };
const slow = () => {
  const q = (performance.now() - BND.t0) / 1000;
  return q > 1.15 ? 1 : lerp(0.22, 1, clamp((q - 0.7) / 0.45, 0, 1));
};
function bandShow(r) {
  const a = ME(),
    won = resWin(r),
    w = r.win === 1 ? 1 : 0,
    hp = Math.ceil(num(r.hp[w], 500) + num(r.bar[w], 500));
  BND.t0 = performance.now();
  $('bdT').textContent = isDuel() ? (won ? '撃破' : '大破') : '決着';
  $('bd1').textContent = isDuel()
    ? 'ラウンド ' + r.round + (won ? ' を取った' : ' を取られた')
    : modeOf().name + (won ? ' 勝利' : ' 終了');
  $('bd2').textContent =
    (BND.k === 'ring' ? 'リングの外で力尽きた' : BND.k ? 'とどめ ' + dmgName(BND.k) : '') + ' / 残り体力 ' + hp;
  $('bdA').textContent = r.score[a] | 0;
  $('bdB').textContent = r.score[1 - a] | 0;
  $('band').className = won ? 'w' : '';
  $('band').hidden = false;
  tone('sine', 110, 40, 0.7, 0.5);
  hiss('lowpass', 1800, 120, 0.6, 0.5);
  setTimeout(() => tone('square', won ? 660 : 220, won ? 880 : 165, 0.22, 0.14), 520);
}
/* 勝ったか。協力の時は、2人の結果が同じ */
const resWin = r => (r.mode === 'coop' ? !!r.clear : r.win === ME());
const bandOff = () => ($('band').hidden = true);
/* ----- 試合後の画面 ----- */
function resShow(r) {
  const a = ME(),
    w = resWin(r),
    wn = r.mode === 'coop' ? a : r.win === 1 ? 1 : 0,
    m = r.mech[wn],
    L = Object.entries((r.log && r.log[a]) || {})
      .map(([k, v]) => [k, num(v, 99999)])
      .sort((x, y) => y[1] - x[1]),
    row = (n, v) => `<tr><td>${n}</td><td>${v}</td></tr>`;
  $('rw').textContent =
    r.mode === 'royale' ? (r.rank[a] || 1) + '位' : r.mode === 'coop' ? (w ? '突破' : '全滅') : w ? '勝利' : '敗北';
  $('res').className = w ? 'w' : '';
  $('rm').innerHTML =
    `${badge(m === 'cuo' ? 'cus' : m)}<b></b><span>${{ royale: '8機中', coop: '第' + (r.wave | 0) + '波まで', race: `<i>${r.lap && r.lap[a]}</i> - ${r.lap && r.lap[1 - a]}` }[r.mode] || `<i>${r.score[a] | 0}</i> - ${r.score[1 - a] | 0}`}</span>`;
  $('rm').querySelector('b').textContent =
    m === 'cus' ? CUS.mine().name || 'カスタム' : m === 'cuo' ? 'カスタム' : MECHS[m].name;
  $('rt').innerHTML =
    row('与えたダメージ', Math.round(L.reduce((x, y) => x + y[1], 0))) +
    row('命中', MYS.shot ? Math.min(100, Math.round((MYS.hit / MYS.shot) * 100)) + '%' : '-') +
    row('一番当てた武器', L.length ? dmgName(L[0][0]) : '-') +
    row('壁を走った距離', Math.round(MYS.wall) + 'm');
  $('reA').disabled = $('reB').disabled = false;
  $('rd').open = false;
  $('ryr').innerHTML = YARI.end(r);
  show('res');
  stats(a);
  STG.win(wn);
}
const again = chg => {
  audio();
  iAmReady('over', chg);
  $('reA').disabled = $('reB').disabled = true;
  say(net.name + 'を待ってる…');
};
$('reA').onclick = () => again(0);
$('reB').onclick = () => again(1);
/* ----- 設定と操作 ----- */
let optBack = 'title';
const OPT = { sens: 100, vol: 100, keys: false };
try {
  const o = JSON.parse(localStorage.getItem('hako-opt') || '{}');
  if (o.sens >= 20 && o.sens <= 300) OPT.sens = +o.sens;
  if (o.vol >= 0 && o.vol <= 150) OPT.vol = +o.vol;
  OPT.keys = !!o.keys;
} catch {}
const SENS0 = TUNE.sens;
function optApply() {
  TUNE.sens = (SENS0 * OPT.sens) / 100;
  volume(OPT.vol / 100);
  document.body.classList.toggle('keys', OPT.keys);
  $('oS').value = OPT.sens;
  $('oV').value = OPT.vol;
  $('oK').checked = OPT.keys;
  $('oSn').textContent = OPT.sens + '%';
  $('oVn').textContent = OPT.vol + '%';
}
for (const [id, k] of [
  ['oS', 'sens'],
  ['oV', 'vol'],
  ['oK', 'keys']
])
  $(id).oninput = e => {
    OPT[k] = k === 'keys' ? e.target.checked : +e.target.value;
    optApply();
    try {
      localStorage.setItem('hako-opt', JSON.stringify(OPT));
    } catch {}
  };
$('oV').onchange = () => {
  audio();
  tone('square', 440, 660, 0.12, 0.2);
};
const optOpen = () => {
  optBack = scr;
  say('');
  show('opt');
};
$('how').onclick = $('how2').onclick = optOpen;
/* ----- 遊び方を選ぶ画面 ----- */
function drawModes() {
  YARI.draw();
  $('mds').innerHTML = Object.entries(MODES)
    .map(([k, m]) => `<button data-m="${k}" aria-pressed="${k === pickMode}">${MIC[k]}<b>${m.name}</b></button>`)
    .join('');
  const m = MODES[pickMode];
  $('mdi').textContent = m.info;
  $('com').disabled = !!m.friend;
  if (m.friend) $('lvs').hidden = true;
  document.querySelector('#sel .mpk').style.visibility = m.map ? 'hidden' : '';
}
const mic = p => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${p}"/></svg>`,
  MIC = {
    duel: mic(
      'M4 6h7l27 27-3 4-3-3-4 4 6 6-3 3-6-6-4 4-3-3 4-4L4 13zM44 6h-7L27 16l5 5L44 13zM17 27l5 5-6 6 4 4-3 3-4-4-6 6-3-3 6-6-4-4 3-3 3 3z'
    ),
    team: mic('M9 8h8v8H9zM5 18h16v14h-4v12h-3V34h-2v10H9V32H5zM31 8h8v8h-8zM27 18h16v14h-4v12h-3V34h-2v10h-3V32h-4z'),
    riku: mic('M8 5h32v14c0 12-7 19-16 24C15 38 8 31 8 19zM14 11v8c0 9 4 13 10 17V11z'),
    rikut: mic(
      'M3 6h20v9c0 8-4 12-10 16C7 27 3 23 3 15zM25 6h20v9c0 8-4 12-10 16-6-4-10-8-10-16zM14 30h20v5c0 5-4 8-10 11-6-3-10-6-10-11z'
    ),
    royale: mic('M24 2l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1zM6 38h36v7H6z'),
    race: mic('M6 3h4v42H6zM12 5h8v7h8V5h8v7h8v7h-8v7h-8v-7h-8v7h-8v-7h8v-7h-8zM28 12v7h8v-7z'),
    ball: mic('M24 3a21 21 0 1 0 0 42 21 21 0 0 0 0-42zM24 12l9 7-3 11H18l-3-11z'),
    coop: mic('M12 4h10v10H12zM8 16h18v5h6v-4l12 7-12 7v-4h-6v17h-7V33h-4v11H8z')
  };
$('mds').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  pickMode = b.dataset.m;
  try {
    localStorage.setItem('hako-mode', pickMode);
  } catch {}
  tone('square', 300, 500, 0.07, 0.1);
  drawModes();
};
$('start').onclick = () => {
  audio();
  tone('square', 260, 520, 0.12, 0.14);
  drawModes();
  show('sel');
};
$('sback').onclick = () => show('title');
drawModes();
$('oback').onclick = () => show(optBack);
$('oH').checked = HOLD1.bad;
$('oH').onchange = e => holdBad(e.target.checked);
optApply();
