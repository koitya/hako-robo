function tick(dt) {
  SKN.T0.value = time;
  if (hangar()) {
    hangarTick(dt);
    return;
  }
  /* 相手へ送る位置が、いつの物か */
  net.tk = performance.now();
  if (STG.tick(dt)) {
    camera(dt);
    cam.updateMatrixWorld();
    return;
  }
  if (LAUNCH.tick(dt)) {
    me.started = true;
    return;
  }
  if (playing || net.on) me.started = true;
  if (scr === 'none') (my.eye.userData.m0 || my.eye.material).color.set(my.eye.userData.c);
  const sim = playing || net.on;
  let r = dt;
  if (stop > 0) {
    const u = Math.min(stop, r);
    stop -= u;
    r = r - u + u * 0.04;
  }
  if (net.on) r *= slow();
  holdTick(dt);
  if (sim) for (let n = Math.ceil(r / 0.0167 - 0.01), i = 0; i < n; i++) step(r / n);
  else if (!me.started) {
    time += dt;
    pose(my, me, dt, false, 0, 0);
    for (const f of foes) {
      f.o.position.copy(f.pos);
      f.o.scale.setScalar(1);
    }
  }
  camera(dt);
  cam.updateMatrixWorld();
  gadgets(r);
  if (playing) hud();
}
let grab = null;
const O2 = new T.Vector2(),
  Z2 = new T.Vector2();
/* 影の絵は1コマおきに描き直す(見た目はほとんど変わらず、影の手間が半分になる) */
let shOdd = false;
const halfShadow = () => {
  shOdd = !shOdd;
  ren.shadowMap.autoUpdate = shOdd;
};
function draw() {
  /* マップ選びは写真だけなので、3Dは描かない */
  if (scr === 'map') return;
  if (hangar()) {
    halfShadow();
    ren.render(hg, hcam);
    ren.shadowMap.autoUpdate = true;
    return;
  }
  if (STG.draw()) return;
  if (STG.on) {
    halfShadow();
    ren.render(scene, cam);
    ren.shadowMap.autoUpdate = true;
    return;
  }
  if (LAUNCH.draw()) return;
  const mo = LAUNCH.outlet();
  if (!mo || mo.length) {
    halfShadow();
    if (mo) {
      ren.setScissorTest(true);
      ren.setScissor(...mo);
    }
    sceneDraw();
    if (mo) ren.setScissorTest(false);
    ren.shadowMap.autoUpdate = true;
  } else ren.clear();
  LAUNCH.over();
  if (LAUNCH.on) FPV.draw(LAUNCH.rise());
  else FPV.draw();
}
/* いまの画面を、迷彩の下地として写し取る */
function grabScreen() {
  ren.getDrawingBufferSize(O2);
  if (!grab || grab.image.width !== O2.x || grab.image.height !== O2.y) {
    if (grab) grab.dispose();
    grab = new T.FramebufferTexture(O2.x, O2.y);
    grab.minFilter = grab.magFilter = T.LinearFilter;
    CLOAK.uniforms.b.value = grab;
    CLOAK.uniforms.r.value.copy(O2);
  }
  ren.copyFramebufferToTexture(Z2, grab);
}
function sceneDraw() {
  bodyDraw();
  TH.draw();
}
function bodyDraw() {
  ren.render(scene, cam);
  if (!((my.sk === CLOAK && my.root.visible) || (op.sk === CLOAK && op.root.visible))) return;
  /* 迷彩中の機体だけ、描き終わった画面を写してから重ねて描く */
  grabScreen();
  const bg = scene.background;
  scene.background = null;
  ren.autoClear = false;
  ren.shadowMap.autoUpdate = false;
  cam.layers.set(1);
  ren.render(scene, cam);
  cam.layers.set(0);
  ren.autoClear = true;
  ren.shadowMap.autoUpdate = true;
  scene.background = bg;
}
/* 遅いPCでは、描く細かさを少しずつ下げる(1.5秒の平均が毎秒51枚を切ったら)。
   下げても速くならなければ、原因は描く量ではないので元に戻してやめる。マップが変わったら最初から */
const FINE = { top: Math.min(devicePixelRatio, 1.5), k: 1, t: 0, n: 0, was: 0, off: false };
const fineSet = k => {
  FINE.k = k;
  ren.setPixelRatio(FINE.top * k);
};
function fine(ms) {
  if (FINE.off || document.hidden || !(playing || hangar() || STG.on) || LAUNCH.on || ms > 200) return;
  FINE.t += ms;
  FINE.n++;
  if (FINE.t < 1500) return;
  const a = FINE.t / FINE.n;
  FINE.t = FINE.n = 0;
  if (FINE.was && a > FINE.was * 0.94) {
    FINE.off = true;
    fineSet(Math.min(1, FINE.k / 0.85));
    return;
  }
  FINE.was = 0;
  if (a > 19.6 && !DET.off) detOff();
  else if (a > 19.6 && FINE.k > 0.62) {
    FINE.was = a;
    fineSet(FINE.k * 0.85);
  }
}
const fineNew = () => {
  Object.assign(FINE, { t: 0, n: 0, was: 0, off: false });
  if (FINE.k !== 1) fineSet(1);
};
onMap.push(fineNew);
let last = performance.now(),
  auto = true;
const loop = t => {
  if (!auto) return;
  requestAnimationFrame(loop);
  fine(t - last);
  const dt = clamp((t - last) / 1000, 0, 0.05);
  last = t;
  if (playing || net.on || !me.started || hangar() || STG.on || ['title', 'sel', 'match', 'opt'].includes(scr)) {
    tick(dt);
    draw();
  }
};
SKN.init();
requestAnimationFrame(loop);
/* 開発用: コンソールから調整できる */
window.game = {
  LAUNCH,
  STG,
  theirs,
  CUS,
  LOOKS,
  ZERO,
  balls,
  zeroFree,
  CUI,
  lobV,
  get aimN() {
    return aimN;
  },
  setMap,
  groundH,
  buildMap,
  MAPS,
  get mapId() {
    return mapId;
  },
  get spots() {
    return spots;
  },
  navInit,
  navTo,
  navNext,
  navNode,
  NG,
  WORLD,
  COM,
  comStart,
  shells,
  net,
  ri,
  get ref() {
    return ref;
  },
  PH,
  dirs,
  stats,
  hm,
  hcam,
  skin,
  CLOAK,
  SKILL,
  quick,
  claim,
  judge,
  share,
  show,
  decide,
  get scr() {
    return scr;
  },
  get hT() {
    return hT;
  },
  get hFlash() {
    return hFlash;
  },
  MEL,
  MECHS,
  PICKS,
  ref2() {
    return ref;
  },
  beams,
  kit,
  applyKit,
  shots,
  HEALS,
  cast,
  floorAt,
  TUNE,
  WEAPONS,
  NADES,
  nades,
  clouds,
  fires,
  toss,
  pick,
  my,
  op,
  V,
  smoky,
  ringNow,
  round,
  aimN(v) {
    aimN = v;
  },
  me,
  foes,
  key,
  btn,
  tick,
  draw,
  cam,
  begin,
  solids,
  manual() {
    auto = false;
  },
  melee() {
    atkQ = true;
  },
  dash() {
    dashQ = true;
  }
};
