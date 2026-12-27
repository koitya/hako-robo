/* 公開前の動作確認。 npm install → npx playwright install chromium → npm test
   画面の写真は test-shots/ に入る。ゲームの時間を手で進めるので、遅いPCでも結果は変わらない */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { PeerServer } = require('peer');
const LIB = {
  'npm/three': fs.readFileSync('node_modules/three/build/three.min.js', 'utf8'),
  'npm/peerjs': fs.readFileSync('node_modules/peerjs/dist/peerjs.min.js', 'utf8')
};
const errors = [];
let failed = 0;
const check = (name, ok, note = '') => {
  if (!ok) failed++;
  console.log((ok ? '  OK  ' : '  NG  ') + name + (note ? '  ' + note : ''));
};

const { server, port } = await serve();
const PEER = 9137;
const peer = PeerServer({ port: PEER, path: '/x', host: '127.0.0.1' });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-features=WebRtcHideLocalIpsWithMdns',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling'
  ]
});

async function open(name) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  page.on('pageerror', e => errors.push(name + ': ' + (e.stack || e).toString().slice(0, 400)));
  await page.addInitScript(p => {
    window.PEER_OPT = { host: '127.0.0.1', port: p, path: '/x', config: { iceServers: [] } };
  }, PEER);
  await page.route('**/*', r => {
    const u = r.request().url();
    const lib = Object.keys(LIB).find(k => u.includes(k));
    if (lib) return r.fulfill({ body: LIB[lib], contentType: 'text/javascript' });
    return u.includes('127.0.0.1') ? r.continue() : r.abort();
  });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.evaluate(() => game.manual());
  return page;
}
fs.mkdirSync('test-shots', { recursive: true });
const shot = async (page, name) => {
  await page.evaluate(() => game.draw());
  await page.screenshot({ path: `test-shots/${name}.png` });
};

try {
  console.log('1. 全機体を全部のマップで乱暴に動かす');
  const A = await open('A');
  for (const map of await A.evaluate(() => Object.keys(game.MAPS))) {
    const r = await A.evaluate(map => {
      const g = game;
      g.setMap(map);
      for (const mech of Object.keys(g.MECHS).filter(k => k !== 'cuo')) {
        g.kit.mech = mech;
        g.applyKit();
        g.show('none');
        g.begin();
        for (let i = 0; i < 700; i++) {
          if (i % 7 === 0) {
            for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'KeyC'])
              g.key[k] = Math.random() < 0.4 ? 1 : 0;
            g.btn.l = Math.random() < 0.5 ? 1 : 0;
            g.btn.r = Math.random() < 0.2 ? 1 : 0;
            if (g.btn.l) g.me.trig = 0.2;
            if (Math.random() < 0.15) g.pick((Math.random() * 5) | 0);
            g.me.yaw += Math.random() - 0.5;
          }
          try {
            g.tick(1 / 60);
          } catch (e) {
            return `${mech}/${g.me.wep}: ${e.stack.slice(0, 300)}`;
          }
          if (!isFinite(g.me.pos.x + g.me.pos.y + g.me.pos.z)) return mech + ': 位置が壊れた';
        }
      }
      for (const k in g.key) g.key[k] = 0;
      g.btn.l = g.btn.r = 0;
      return '';
    }, map);
    check(map, !r, r);
    await shot(A, 'map-' + map);
  }

  console.log('2. カスタム機をランダムに60機組んで動かす');
  const c = await A.evaluate(() => {
    const g = game;
    const pick = a => a[(Math.random() * a.length) | 0];
    for (let n = 0; n < 60; n++) {
      const b = g.CUS.clone(g.CUS.PRESET[0]);
      for (const k in g.CUS.PARTS) b.p[k] = pick(g.CUS.PARTS[k]).id;
      b.x = {
        s: [0, 1, 2, 3].map(() => 0.7 + Math.random() * 0.7),
        c: [0, 1, 2, 3].map(() => (Math.random() < 0.3 ? ['#c8323c', '#20262e'] : null)),
        al: Math.random() < 0.5 ? pick(g.CUS.PARTS.arms).id : '',
        d: g.LOOKS.DECO.map(L => pick(L)[0])
      };
      g.CUS.fix(b.p);
      try {
        g.CUS.set(g.CUS.clean(b));
        g.kit.mech = 'cus';
        g.applyKit();
        for (let i = 0; i < 60; i++) {
          g.btn.l = i % 20 < 10 ? 1 : 0;
          if (i % 20 === 0) {
            g.me.trig = 0.2;
            g.pick((i / 20) | 0);
          }
          g.tick(1 / 60);
        }
      } catch (e) {
        return JSON.stringify(b.p) + e.stack.slice(0, 300);
      }
    }
    g.btn.l = 0;
    return '';
  });
  check('60機', !c, c);

  console.log('3. COM戦');
  const C = await open('COM');
  await C.evaluate(() => {
    Object.assign(game.TUNE, { count: 0.4, pick: 20, repick: 20, skipMap: 1 });
    game.comStart(2);
  });
  await C.waitForFunction(() => game.ref.phase === 'mech', null, { timeout: 15000 });
  await C.evaluate(() => game.decide());
  await C.waitForFunction(() => game.ref.phase === 'arm', null, { timeout: 20000 });
  await C.evaluate(() => game.decide());
  await C.waitForFunction(() => game.ref.phase === 'fight', null, { timeout: 20000 });
  const moved = await C.evaluate(() => {
    const a = game.ri.pos.clone();
    for (let i = 0; i < 400; i++) game.tick(1 / 60);
    return a.distanceTo(game.ri.pos);
  });
  check('COMが動く', moved > 5, moved.toFixed(0));
  await shot(C, 'com');

  for (const m of ['race', 'ball', 'royale', 'team', 'rikut']) {
    await C.evaluate(m => {
      drop('');
      pickMode = m;
      game.comStart(2);
    }, m);
    await C.waitForFunction(() => game.scr === 'mech', null, { timeout: 15000 });
    await C.evaluate(() => game.decide());
    if (m !== 'race') {
      await C.waitForFunction(() => game.scr === 'arm', null, { timeout: 20000 });
      await C.evaluate(() => game.decide());
    }
    await C.waitForFunction(() => game.ref.phase === 'fight', null, { timeout: 20000 });
    const q = await C.evaluate(() => {
      const a = game.ri.pos.clone();
      for (let i = 0; i < 300; i++) game.tick(1 / 60);
      return a.distanceTo(game.ri.pos);
    });
    check('遊び方 ' + m, q > 3, q.toFixed(0));
    await shot(C, 'mode-' + m);
  }

  console.log('4. 画面のボタン');
  check(
    '版の番号がそろっている(index.html の VER と src/ver.js)',
    /VER = (\d+)/.exec(fs.readFileSync('index.html', 'utf8'))[1] ===
      /LATEST = (\d+)/.exec(fs.readFileSync('src/ver.js', 'utf8'))[1]
  );
  {
    /* 前に選んだマップと機体が保存されている人の画面 */
    const S = await open('S');
    for (const [k, v] of [
      ...(await S.evaluate(() => [...Object.keys(MAPS), 'rand'])).map(m => ['hako-map', m]),
      ...(await S.evaluate(() => MK)).map(m => ['hako-kit', JSON.stringify({ mech: m })])
    ]) {
      await S.evaluate(([k, v]) => (localStorage.clear(), localStorage.setItem(k, v)), [k, v]);
      await S.reload();
      const ok = await S.evaluate(() => !!window.game && loaded && !document.getElementById('err'));
      check('保存した状態で開く ' + v, ok);
    }
    const ink = await S.evaluate(() => {
      const bad = [];
      for (const k of MK.filter(k => k !== 'cus')) {
        kit.mech = k;
        show('mech');
        for (let i = 0; i < 3; i++) game.tick(1 / 60);
        IRO.set(k, 0, '#a03fd0');
        my.ink(k);
        const L = (k === 'dango' ? [my.dg.root] : my.rig.ink0).flatMap(o => {
          const q = [];
          o.traverse(m => m.geometry && m.geometry.userData.org && q.push(m.geometry));
          return q;
        });
        const same = () => L.every(g => g.attributes.color.array.every((v, i) => v === g.userData.org[i]));
        if (same()) bad.push(k + ' 塗れない');
        IRO.reset(k);
        my.ink(k);
        if (!same()) bad.push(k + ' 戻らない');
      }
      return bad.join('、');
    });
    check('全機体の色を変えて、元に戻せる', !ink, ink);
    await S.close();
    const F = await open('F');
    const at = async (name, scr, ms = 9000) =>
      check(
        name,
        await F.waitForFunction(s => game.scr === s, scr, { timeout: ms }).then(
          () => true,
          () => false
        )
      );
    const press = q => F.evaluate(q => document.querySelector(q).click(), q);
    await press('#vs');
    await press('#match .quit');
    await at('友達と対戦 → 戻る', 'title');
    await press('#solo');
    await at('マップ選び', 'map');
    await press('#mpo');
    await at('マップ → ロボ選択', 'mech');
    await press('#mech .quit');
    await at('ロボ選択 → 抜ける', 'title');
    await press('#solo');
    await press('#mpo');
    await press('#mok');
    await at('練習: このロボで出る', 'arm');
    await press('#aok');
    await at('練習: 出撃準備よし', 'none');
    await F.evaluate(() => unlock());
    await F.evaluate(() => game.show('mech'));
    await press('#mech .quit');
    await at('遊んだ後に抜ける', 'title');
    await press('#lvs [data-l="1"]');
    await at('COM: 強さを選ぶ', 'map');
    await press('#mpg [data-m="wild"]');
    await press('#mpo');
    await at('COM: マップを決める', 'mech');
    await press('#mok');
    await at('COM: このロボで出る', 'arm');
    await press('#aok');
    await at('COM: 出撃準備よし', 'none', 20000);
  }

  console.log('5. 2人対戦');
  const B = await open('B');
  const D = await open('D');
  for (const q of [B, D]) await q.evaluate(() => Object.assign(game.TUNE, { count: 1, pick: 30 }));
  await B.click('#start');
  await B.click('#vs');
  await B.click('#make');
  await B.waitForFunction(() => /^[A-Z0-9]{4}$/.test(document.querySelector('#room').textContent));
  await D.click('#start');
  await D.click('#vs');
  await D.fill('#code', await B.innerText('#room'));
  await D.click('#join');
  /* 票が割れたらルーレット。2人とも同じマップに決まる */
  for (const [q, m] of [
    [B, 'city'],
    [D, 'moon']
  ]) {
    await q.waitForFunction(() => game.scr === 'map', null, { timeout: 20000 });
    await q.click(`#mpg [data-m="${m}"]`);
  }
  for (const q of [B, D]) await q.click('#mpo');
  await D.waitForSelector('#rou:not([hidden])');
  await shot(D, 'roulette');
  for (const step of ['mech', 'arm']) {
    for (const q of [B, D]) await q.waitForFunction(s => game.scr === s, step, { timeout: 20000 });
    for (const q of [B, D]) await q.evaluate(() => game.decide());
  }
  for (const q of [B, D]) await q.waitForFunction(() => game.ref.phase === 'fight', null, { timeout: 20000 });
  const both = async n => {
    for (let i = 0; i < n; i++) {
      for (const q of [B, D]) await q.evaluate(() => [1, 2, 3].forEach(() => game.tick(1 / 60)));
      await B.waitForTimeout(45);
    }
  };
  const ms = await Promise.all([B, D].map(q => q.evaluate(() => game.ref.map)));
  check('投票とルーレット', ms[0] === ms[1] && ['city', 'moon'].includes(ms[0]), ms.join(' / '));
  await both(6);
  const gap = await D.evaluate(() => game.ri.pos.toArray());
  const real = await B.evaluate(() => game.me.pos.toArray());
  check('相手の位置が届く', Math.hypot(gap[0] - real[0], gap[2] - real[2]) < 8);
  const hp0 = await D.evaluate(() => game.ref.hp.map((v, i) => v + game.ref.bar[i]));
  await B.evaluate(() => game.claim('rifle', 1));
  await both(8);
  const hp1 = await D.evaluate(() => game.ref.hp.map((v, i) => v + game.ref.bar[i]));
  check('ダメージが届く', hp1[1] < hp0[1], hp0.map(Math.round) + ' → ' + hp1.map(Math.round));
  await shot(B, 'versus');
} catch (e) {
  check('最後まで進む', false, String(e).slice(0, 500));
}
check('画面のエラーなし', !errors.length, errors.slice(0, 3).join('\n'));
await browser.close();
server.close();
console.log(failed ? `\n${failed}件の失敗。直してから公開してください` : '\n全部OK。公開して大丈夫です');
process.exit(failed ? 1 : 0);
