RIG.aim(() => !!btn.l);
applyKit();
const put = (i, t) => {
  if ($(i).textContent !== t) $(i).textContent = t;
};
let seeT = -9999;
/* 照準の助け。
   hitdot: 銃口のすぐ前の壁や角に弾が当たってしまう時だけ、実際に当たる場所を赤で示す
   lead: 見えている相手の近くを狙っている時だけ、弾が届くころの場所を点で示す */
const sgA = V(),
  sgB = V(),
  sgC = V();
let ldT = 0;
function sights(wp) {
  const gun = wp.type === 'gun' && !me.drn && !me.dead && !me.mel && me.stun <= 0 && me.sw <= 0,
    o = cam.position,
    dot = (id, p) => {
      const e = $(id);
      if (p) p.project(cam);
      if (!p || p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) {
        e.style.display = 'none';
        return false;
      }
      e.style.display = 'block';
      e.style.transform = `translate(${(p.x * 0.5 + 0.5) * innerWidth}px,${(0.5 - p.y * 0.5) * innerHeight}px)`;
      return true;
    };
  /* 弾が出る場所と向きは shoot() と同じ */
  let hit = null;
  const g = gun && !wp.lob && me.wep !== 'swarm' && (my.cu ? cuM(my, me.wep) : (my.guns[me.wep] || {}).m);
  if (g && g[0]) {
    const w = cast(o, camDir, 900),
      h = castFoe(o, camDir, w);
    sgA.copy(o).addScaledVector(camDir, h.f ? h.t : Math.max(w, camDist + 26));
    g[0].getWorldPosition(sgB);
    sgC.set(0, 12, 0).applyQuaternion(my.root.quaternion).add(my.root.position);
    const e = tmp2.copy(sgB).sub(sgC),
      el = e.length();
    const c = cast(sgC, e.normalize(), el);
    if (c < el) sgB.copy(sgC).addScaledVector(e, Math.max(0, c - 1));
    const L = sgB.distanceTo(sgA),
      d = tmp2.copy(sgA).sub(sgB).normalize(),
      q = cast(sgB, d, L);
    if (q < L - 5) hit = sgB.addScaledVector(d, q);
  }
  $('aim').classList.toggle('blocked', dot('hitdot', hit));
  /* 相手の先を示す点 */
  const dt = clamp(time - ldT, 0.001, 0.1);
  ldT = time;
  let best = 0.2,
    f0 = null;
  for (const f of foes) {
    if (!f.rival) {
      f.lv = f.lv || V();
      if (f.lp) f.lv.lerp(sgA.copy(f.pos).sub(f.lp).divideScalar(dt).clampLength(0, 200), 0.25);
      f.lp = (f.lp || V()).copy(f.pos);
    }
    if (!gun || wp.lob || me.wep === 'swarm' || !f.alive || f.cloak > 0.35) continue;
    sgA.set(f.pos.x, f.pos.y + 9.5, f.pos.z).sub(o);
    const l = sgA.length(),
      a = sgA.normalize().angleTo(camDir);
    if (a < best && l < 600 && !smoky(o, f.pos) && cast(o, sgA, l) > l - 10) {
      best = a;
      f0 = f;
    }
  }
  dot('lead', f0 && leadAt(f0, wp, sgA));
}
function hud() {
  showTip();
  $('gB').style.strokeDashoffset = 100 - me.gauge;
  $('gB').style.stroke = me.over ? '#ff5a3c' : '#ffcf4a';
  $('ouch').style.opacity = ouch;
  $('hit').style.opacity = hitT > 0 ? 1 : 0;
  $('cross').setAttribute('transform', `scale(${1.35 - me.ads * 0.7 + me.recoil * 0.35})`);
  const wp = W0(),
    gun = wp.type === 'gun';
  sights(wp);
  {
    const u = me.wep === 'uzi',
      k = me.ads * me.ads * (3 - 2 * me.ads),
      o = lerp(40, 0, k),
      c = k > 0.92 ? '#8ff0e4' : '#fff6e6',
      j = me.recoil * 5;
    $('cross').style.display = u ? 'none' : '';
    $('cross2').style.display = u ? '' : 'none';
    if (u) {
      $('cross2').style.stroke = $('cross2').style.color = c;
      $('cL').setAttribute('transform', `translate(${-o} ${-j * (my.alt ? 1 : 0)})`);
      $('cR').setAttribute('transform', `translate(${o} ${-j * (my.alt ? 0 : 1)})`);
    }
  }
  {
    const m = wp.mag,
      left = m ? me.mags[me.wep] : 0,
      M = MEL[me.mel ? me.mel.k : me.wep];
    let t,
      x = '',
      g = 1,
      c = '#8ff0e4',
      st = '';
    if (m && me.hc > 0) {
      t = Math.round(me.hc * 100) + '%';
      g = me.hc;
      c = g >= 1 ? '#fff' : '#7fe9ff';
    } else if (m && me.chg) {
      t = Math.round((me.chg / wp.time) * 100) + '%';
      g = me.chg / wp.time;
      c = g >= 1 ? '#fff' : '#ffcf4a';
    } else if (m && me.rel) {
      t = '装填中';
      g = 1 - me.rel / wp.reload;
      c = '#ffffff99';
    } else if (m) {
      t = left;
      x = '/ ∞';
      g = left / m;
      st = g <= 0.1 || (m < 8 && left <= 1 && m > 1) ? 'crit' : g <= 0.25 ? 'low' : '';
      c = st === 'crit' ? '#ff5a3c' : st ? '#ffcf4a' : c;
    } else if (wp.type === 'drone') {
      const d = me.drn;
      t = d ? d.t.toFixed(1) : me.dcd > 0 ? me.dcd.toFixed(1) : '発進';
      g = d ? d.t / wp.time : clamp(1 - (me.dcd || 0) / wp.cd, 0, 1);
      c = d ? '#ffcf4a' : g >= 1 ? c : '#ffffff99';
    } else if (wp.type === 'nade') {
      t = me.nn;
      x = '個';
      g = me.nn / NADES[me.nk].n;
    } else if (wp.type === 'pile') {
      const q = me.pc / wp.time;
      t = me.mel ? '—' : me.pc ? Math.round(q * 100) + '%' : me.melCool > 0 ? me.melCool.toFixed(1) : '溜める';
      g = me.pc ? q : clamp(1 - me.melCool / MEL.pile.cool, 0, 1);
      c = me.pc ? (q >= 1 ? '#ff5a3c' : '#ffcf4a') : g >= 1 ? '#8ff0e4' : '#ffffff99';
    } else if (wp.type === 'hammer') {
      const q = me.ham && me.ham.ph === 'spin' ? clamp(me.ham.t / 2, 0, 1) : 0;
      t = me.ham ? (q ? Math.round(q * 100) + '%' : '—') : '投げれる';
      g = me.ham ? q : 0;
      c = q >= 1 ? '#ff5a3c' : '#ffcf4a';
    } else {
      const cd = me.melCool / (M ? M.cool : 1);
      t = me.mel ? (M.hits.length > 1 ? me.mel.i + 1 + '連' : '—') : me.melCool > 0 ? me.melCool.toFixed(1) : '使える';
      g = clamp(1 - cd, 0, 1);
      c = g >= 1 ? '#8ff0e4' : '#ffffff99';
    }
    put('am', String(t));
    put('ax', x);
    const w = String(t).length > 3 || (typeof t === 'string' && !m) ? 'w' : '';
    put('an', me.wep === 'nade' ? NADES[me.nk].name : nameM(me.mech, me.wep) || '');
    if ($('am').className !== w) $('am').className = w;
    if ($('arms').className !== st) $('arms').className = st;
    $('gA').style.strokeDashoffset = 100 - g * 100;
    $('gA').style.stroke = c;
    put(
      'gT',
      (m && !me.rel) || wp.type === 'nade' || (wp.type === 'hammer' && me.ham) || (wp.type === 'pile' && me.pc)
        ? String(t)
        : ''
    );
    $('gT').style.fill = c;
  }
  $('gB')
    .parentNode.querySelectorAll('path')
    .forEach(p => (p.style.opacity = p.classList.contains('ra') ? 1 : 1 - me.ads * 0.65));
  me.slots.forEach((k, i) => {
    const o = $('sl' + i),
      c = (i === me.slot ? 'on ' : '') + (k === 'nade' && !me.nn ? 'no' : '');
    if (me.cs) {
      const S = me.s2 && i === 1 ? me.s2 : null,
        sh = i === 1 && k === 'none' && MECHS.cus.guard,
        hide = (k === 'none' && !sh) || (i === 3 && me.slots.indexOf(k) < 2),
        q = S ? (S.rel ? '装填中' : '残り' + S.mag) : '',
        t = 'c' + k + me.nk + q + hide + sh;
      if (o.dataset.k !== t) {
        o.dataset.k = t;
        o.style.display = hide ? 'none' : '';
        o.dataset.n = i === 2 ? 'C' : i + 1;
        o.toggleAttribute('data-s', !!S);
        o.innerHTML = `${sh ? ICON.shield : ICON[k]}<span>${sh ? '盾' : k === 'none' ? '' : k === 'nade' ? NADES[me.nk].name : nameM(me.mech, k)} ${q}</span>`;
      }
      const z = (i === me.slot || (S && me.slot === 0) ? 'on ' : '') + (k === 'nade' && !me.nn ? 'no' : '');
      if (o.className !== z) o.className = z;
      return;
    }
    /* 固有武器が近接の機体は、4番(近接)が1番と同じなので出さない */
    const dup = i === 3 && !!MECHS[me.mech].first,
      kk = k + me.nk + me.mech;
    if (o.dataset.k !== kk) {
      o.dataset.k = kk;
      o.style.display = dup ? 'none' : '';
      o.dataset.n = i + 1;
      o.innerHTML = `${ICON[k]}<span>${k === 'nade' ? NADES[me.nk].name : nameM(me.mech, k)}</span>`;
    }
    if (o.className !== c) o.className = c;
  });
  put(
    'skl',
    me.cs
      ? MECHS.cus.guard
        ? '右クリック 盾を構える'
        : ''
      : MECHS[me.mech].guard
        ? me.tos
          ? '盾を投げている'
          : me.wv > 0.28
            ? '衝撃波 ' + Math.round(clamp((me.wv - 0.28) / 0.92, 0, 1) * 100) + '%'
            : me.cd > 0
              ? 'C あと' + me.cd.toFixed(1) + '秒'
              : 'C 盾投げ / 長押し 衝撃波'
        : ''
  );
  {
    const o = $('ckg'),
      M = MECHS[me.mech],
      ch = me.cs ? me.chip : M.wire && 'wire',
      on =
        !me.dead &&
        !!(
          M.cloak ||
          M.bell ||
          M.raid ||
          M.bow ||
          M.dango ||
          M.pg ||
          M.pn ||
          M.wari ||
          M.bun ||
          M.amp ||
          M.wa ||
          M.haya ||
          M.miki ||
          M.therm ||
          M.emp ||
          ch
        );
    o.hidden = !on;
    if (on) {
      let e,
        c,
        t,
        ky = 'C';
      if (M.cloak) {
        e = me.ce === undefined ? 1 : me.ce;
        c = me.hid ? 'on' : e >= 1 ? '' : 'no f';
        t = me.hid
          ? '迷彩中 撃つかCで解除 あと' + (e * M.cloak).toFixed(1) + '秒'
          : e >= 1
            ? 'C 光学迷彩 使える'
            : '光学迷彩 充電中 ' + Math.round(e * 100) + '%';
      } else if (M.bow) {
        const q = me.wcd || 0;
        e = bowOn(me) ? me.bow.t / BOW.time : 1 - q / BOW.cool;
        c = bowOn(me) ? 'on f' : q > 0 ? 'no f' : 'f';
        t = bowOn(me) ? '砕氷前進!' : q > 0 ? '砕氷前進 あと' + Math.ceil(q) + '秒' : 'C 砕氷前進 使える';
      } else if (M.dango) {
        const g = me.dg || dgNew();
        e = g.c > 0 ? g.c / DG.time : 1 - g.cd / DG.cool;
        c = g.c > 0 ? 'on f' : g.cd > 0 ? 'no f' : 'f';
        t =
          g.c > 0
            ? '体当たり!'
            : (g.n ? 'スペースで降りる / ' : '') + (g.cd > 0 ? '体当たり ' + Math.ceil(g.cd) + '秒' : 'C 体当たり');
      } else if (M.wari || M.wa) {
        [e, c, t] = ptnHud(M);
      } else if (M.pg || M.pn) {
        [e, c, t] = purgeHud(M);
      } else if (M.raid) {
        const d = me.rd || { c: 2, b: 1 };
        e = d.b;
        c = d.b > 0 ? 'f' : 'no f';
        t =
          d.c > 0
            ? 'C 腕の砲 あと' + d.c + '発' + (d.b > 0 ? ' / 加速器' : '')
            : d.b > 0
              ? 'C 加速器を切り離す'
              : '全部捨てた! 身軽';
      } else if (me.jam > 0) {
        e = me.jam / EMP.jam;
        c = 'no f';
        t = 'EMP 能力が使えない';
      } else if (M.bun) {
        [e, c, t] = bunHud();
      } else if (M.amp) {
        [e, c, t] = ampHud();
      } else if (M.therm) {
        e = me.tv > 0 ? me.tv / THERM.time : 1 - (me.tvc || 0) / THERM.cool;
        c = me.tv > 0 ? 'on f' : me.tvc > 0 ? 'no f' : 'f';
        t = me.tv > 0 ? '熱視界' : me.tvc > 0 ? '熱視界 あと' + Math.ceil(me.tvc) + '秒' : 'C 熱視界 使える';
      } else if (M.emp) {
        e = 1 - (me.epc || 0) / EMP.cool;
        c = me.ec > 0 ? 'on f' : me.epc > 0 || me.gauge < EMP.need || me.over ? 'no f' : 'f';
        t =
          me.epc > 0
            ? 'EMP あと' + Math.ceil(me.epc) + '秒'
            : me.gauge < EMP.need
              ? 'EMP エネルギー不足'
              : 'C EMP 使える';
      } else if (M.miki) {
        e = 1 - (me.mkc || 0) / MIKI.cool;
        c = me.mk > 0 ? 'on f' : me.mkc > 0 ? 'no f' : 'f';
        t = me.mkc > 0 ? 'C 見切り ' + Math.ceil(me.mkc) : 'C 見切り';
      } else if (M.haya) {
        const q = me.fcd || 0;
        e = me.fm ? me.gauge / 100 : 1 - q / HAYA.cool;
        c = me.fm ? 'on f' : q > 0 || me.gauge < HAYA.min || me.over ? 'no f' : 'f';
        t = me.fm ? 'C 人型へ / Shift 加速 / S 減速' : q > 0 ? '変形 あと' + Math.ceil(q) + '秒' : 'C 飛行形態へ変形';
      } else if (M.bell) {
        const q = me.bcd || 0;
        e = me.bell ? me.bell.t / BELL.time : 1 - q / BELL.cool;
        c = me.bell ? 'on f' : q > 0 ? 'no f' : 'f';
        t = me.bell
          ? inBell(me)
            ? '回復中'
            : '輪の中へ戻ると回復'
          : q > 0
            ? '鈴の花 あと' + Math.ceil(q) + '秒'
            : 'C 鈴の花 使える';
      } else {
        const q = me.xcd || 0,
          m = CH[ch].cool;
        ky = 'E';
        e = me.wire ? 1 - me.wire.t / CH.wire.max : 1 - Math.min(1, q / m);
        c = me.wire ? 'on f' : q > 0 ? 'no f' : 'f';
        t = CHIPS[ch].name;
        t = me.wire ? t + ' 離すと飛び出す' : q > 0 ? t + ' あと' + q.toFixed(1) + '秒' : 'E ' + t + ' 使える';
      }
      if (o.className !== c) o.className = c;
      /* キーは左の札で見せるので、文からは省く */
      t = t.replace(/^[CE] /, '').replace(' 使える', '');
      if (o.children[1].textContent !== ky) o.children[1].textContent = ky;
      if (o.firstChild.textContent !== t) o.firstChild.textContent = t;
      o.querySelector('u').style.width = clamp(e, 0, 1) * 100 + '%';
    }
  }
  {
    const d = me.drn,
      f = $('fpv');
    f.hidden = !d;
    if (d) {
      put('fp1', '電池 ' + Math.max(0, d.t).toFixed(1) + '秒');
      put('fp2', ouch > 0.15 ? '本体が攻撃されている!' : '本体まで ' + Math.round(d.p.distanceTo(me.pos)) + 'm');
      $('fp2').className = ouch > 0.15 ? 'hot' : '';
    }
  }
  const inp = Object.keys(key)
    .filter(k => key[k])
    .map(k => k.replace(/^Key|^Digit/, '').replace(/Left$|Right$/, ''))
    .join(' ');
  put(
    'in',
    '入力: ' +
      (inp || 'なし') +
      (HOLD1.lost ? ' / 離した知らせが消えた ' + HOLD1.lost + '回 [' + HOLD1.log.join(' ') + ']' : '')
  );
  flowHud();
  unitHud();
  modeHud();
  $('zap').style.opacity = clamp(me.stun * 2, 0, 0.8);
  healF = Math.max(0, healF - 0.02);
  $('fog').style.background = '#5dffa0';
  $('fog').style.opacity = healF * 0.3;
  [...$('dirs').children].forEach((o, i) => {
    const q = dirs[i];
    q.t = Math.max(0, q.t - 1 / 60);
    o.style.opacity = Math.min(1, q.t * 1.6);
    if (q.t > 0) {
      const sy = Math.sin(me.yaw),
        cy = Math.cos(me.yaw);
      o.setAttribute('transform', `rotate(${(Math.atan2(q.x * cy - q.z * sy, -q.x * sy - q.z * cy) * 180) / PI})`);
    }
  });
  {
    const q = wp.scope,
      k = q ? clamp((me.ads - 0.45) / 0.4, 0, 1) : 0,
      o = $('scope');
    o.style.opacity = k;
    $('aim').style.opacity = 1 - k;
    if (q && k > 0) {
      if (o.className !== 'm-' + q) o.className = 'm-' + q;
      const w = o.children[q === 'lens' ? 0 : 1];
      w.style.transform = `scale(${lerp(1.9, 1, k * k * (3 - 2 * k))}) translate(${me.recoil * (q === 'lens' ? 0 : 0.6)}vmin,${me.recoil * 2.2}vmin)`;
      const c = cast(cam.position, camDir, 900),
        f = castFoe(cam.position, camDir, c),
        m = Math.round(f.t) >= 900 ? '---' : Math.round(f.t) + 'm';
      const am = me.rel ? ' 装填中' : '  残' + me.mags[me.wep];
      if (q === 'lens') {
        put('ld', m + am);
        $('ld').style.color = f.f ? '#ff8a6a' : '';
      } else {
        const L = me.lockT >= 1,
          g = me.lockF;
        put('bd', (g && me.lockT > 0 ? Math.round(g.pos.distanceTo(cam.position)) + 'm' : m) + am);
        put('bs', L ? 'ロック完了' : me.lockT > 0 ? '捕捉中…' : '相手を枠の中央へ');
        $('bp').style.width = me.lockT * 100 + '%';
        w.classList.toggle('on', L);
      }
    }
  }
  {
    const l = $('lock'),
      f = me.lockF;
    if (
      f &&
      me.lockT > 0 &&
      tmp
        .copy(f.pos)
        .setY(f.pos.y + 9)
        .project(cam).z < 1
    ) {
      const z = lerp(150, 74, me.lockT);
      l.style.display = 'block';
      l.style.width = l.style.height = z + 'px';
      l.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * innerWidth - z / 2}px,${(0.5 - tmp.y * 0.5) * innerHeight - z / 2}px) rotate(${(1 - me.lockT) * 90}deg)`;
      l.className = me.lockT >= 1 ? 'on' : '';
      l.dataset.t = me.lockT >= 1 ? (me.wep === 'swarm' && me.lkS < 9.8 ? 'LOCK ' + Math.ceil(me.lkS) : 'LOCK') : '';
    } else l.style.display = 'none';
  }
  let b = null,
    d = 1e9;
  for (const f of foes)
    if (f.alive) {
      const l = f.pos.distanceTo(me.pos);
      if (l < d) {
        d = l;
        b = f;
      }
    }
  const m = $('mark');
  if (b && (b.rival || b.decoy || b.bot || b.ball)) b = null;
  if (0) {
    /* 名札は出さない */ const see = [3, 10, 16].some(h => {
      const q = V(b.pos.x, b.pos.y + h, b.pos.z).sub(cam.position),
        l = q.length();
      return cast(cam.position, q.normalize(), l) > l - 5;
    });
    if (see && !(ri.cloak > 0.35) && !smoky(cam.position, b.pos)) seeT = performance.now();
    if (performance.now() - seeT > 250) b = null;
  }
  if (!b || (wp.scope && me.ads > 0.6) || smoky(cam.position, b.pos)) {
    m.style.display = 'none';
    return;
  }
  tmp
    .copy(b.pos)
    .setY(b.pos.y + 20)
    .applyMatrix4(cam.matrixWorldInverse);
  const behind = tmp.z > 0;
  tmp.applyMatrix4(cam.projectionMatrix);
  let x = tmp.x,
    y = tmp.y;
  if (behind) {
    x = x > 0 ? -1 : 1;
    y = -0.2;
  }
  x = (clamp(x, -0.9, 0.9) * 0.5 + 0.5) * innerWidth;
  y = (0.5 - clamp(y, -0.8, 0.8) * 0.5) * innerHeight;
  m.style.display = '';
  m.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
  $('mh').style.width = clamp(b.hp, 0, 100) + '%';
  $('md').textContent = (b.rival ? net.name + ' ' : '') + Math.round(d / 10) * 10 + 'm';
}
