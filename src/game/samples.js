/* ===== 本物の音 =====
   sounds/ の録音(Kenney、CC0)を、その場で合成している音(sound.js)に重ねる。録音だけだと軽いので、合成した低い音は残す。
   読み込めていない間は、合成の音だけで鳴る */
const SMP = (() => {
  const L = {
      /* 名前: [ファイルの一覧(順番に鳴らす), 音量, 速さの既定] */
      boom: [['explosionCrunch_000', 'explosionCrunch_002', 'explosionCrunch_003'], 1, 0.8],
      low: [['lowFrequency_explosion_000', 'lowFrequency_explosion_001'], 1, 0.9],
      shotL: [['explosionCrunch_001'], 0.8, 1.7],
      shotM: [['impactPunch_heavy_000', 'impactPunch_heavy_002'], 0.8, 1.5],
      shotS: [['impactMining_000', 'impactPunch_medium_003'], 0.6, 1.9],
      beam: [['laserLarge_000', 'laserLarge_002'], 0.55, 0.8],
      zap: [['laserSmall_001', 'laserSmall_002', 'laserRetro_002'], 0.45, 0.8],
      hit: [['impactMetal_000', 'impactMetal_002', 'impactMetal_003', 'impactMetal_light_001'], 0.6, 1],
      clang: [['impactMetal_heavy_002', 'impactMetal_heavy_004'], 1, 0.75],
      punch: [['impactPunch_heavy_000', 'impactPunch_heavy_002'], 1, 0.75],
      plate: [['impactPlate_heavy_001', 'impactPlate_medium_002'], 0.8, 0.6],
      step: [['impactPlate_medium_002', 'impactMetal_medium_000'], 0.34, 0.5],
      glass: [['impactGlass_heavy_003'], 0.9, 0.8],
      bell: [['impactBell_heavy_003'], 0.5, 0.6],
      slash: [['knifeSlice2', 'drawKnife1', 'drawKnife3'], 0.8, 0.62],
      mag: [['metalLatch', 'metalClick'], 0.6, 0.8],
      door: [['doorClose_000', 'doorOpen_001'], 0.6, 0.9],
      field: [['forceField_000', 'forceField_002'], 0.6, 0.8],
      jet: [['thrusterFire_003'], 0.5, 1],
      eng: [['spaceEngineLow_002'], 0.5, 1]
    },
    buf = {},
    turn = {};
  let went = false,
    n = 0;
  async function load() {
    if (went || !AC) return;
    went = true;
    const F = [...new Set(Object.values(L).flatMap(q => q[0]))];
    /* 少しずつ読む */
    const next = async () => {
      const f = F.shift();
      if (!f) return;
      try {
        const r = await fetch('sounds/' + f + '.mp3');
        if (r.ok) buf[f] = await AC.decodeAudioData(await r.arrayBuffer());
      } catch {}
      return next();
    };
    await Promise.all([next(), next(), next(), next()]);
    loop();
  }
  /* 噴射の音: 合成の雑音に、録音した噴射音の輪を足す */
  function loop() {
    const b = buf.thrusterFire_003;
    if (!b || !jetG) return;
    const s = AC.createBufferSource(),
      g = AC.createGain();
    s.buffer = b;
    s.loop = true;
    s.loopStart = b.duration * 0.25;
    s.loopEnd = b.duration * 0.75;
    s.playbackRate.value = 0.8;
    g.gain.value = 1.5;
    s.connect(g).connect(jetG);
    s.start();
  }
  function play(k, v = 1, rate = 1, dur = 0) {
    const q = L[k];
    if (!q || !AC || n > 26 || v < 0.02) return;
    const t = (turn[k] = ((turn[k] || 0) + 1) % q[0].length),
      b = buf[q[0][t]];
    if (!b) return;
    const s = AC.createBufferSource(),
      g = AC.createGain(),
      w = AC.currentTime;
    s.buffer = b;
    s.playbackRate.value = q[2] * rate * (0.95 + R() * 0.1);
    g.gain.value = Math.min(1.4, q[1] * v);
    if (dur) {
      g.gain.setValueAtTime(g.gain.value, w + dur * 0.5);
      g.gain.exponentialRampToValueAtTime(0.001, w + dur);
    }
    s.connect(g).connect(dest());
    n++;
    s.onended = () => n--;
    s.start();
    if (dur) s.stop(w + dur + 0.02);
  }
  return { load, play, buf };
})();
/* 銃ごとの録音 [名前, 音量, 速さ, 切る長さ] */
const GSMP = {
    rifle: ['shotM', 0.75, 1.1, 0.16],
    smg: ['shotS', 0.7, 1.15, 0.1],
    uzi: ['shotS', 0.6, 1.3, 0.09],
    burst: ['shotM', 0.75, 1.25, 0.13],
    dmr: ['shotL', 0.75, 1.05, 0.35],
    lmg: ['shotM', 0.8, 0.85, 0.17],
    auto: ['shotL', 0.7, 1.1, 0.25],
    beam: ['beam', 0.8, 1.1, 0.3],
    shotgun: ['shotL', 1, 0.8, 0.5],
    pistol: ['shotM', 0.7, 1.4, 0.15],
    revolver: ['shotL', 0.85, 0.95, 0.4],
    gat: ['shotS', 0.65, 0.95, 0.1],
    mini: ['shotS', 0.65, 0.9, 0.1],
    coil: ['zap', 0.8, 0.8, 0.18],
    needle: ['hit', 0.35, 1.9, 0.1],
    arc: ['zap', 0.9, 0.6, 0.2],
    sniper: ['shotL', 1.1, 0.6, 0.9],
    bazooka: ['boom', 0.9, 1.15, 0.6],
    charge: ['beam', 1.3, 0.55, 0.9],
    kugi: ['hit', 0.6, 0.9, 0.2],
    mori: ['clang', 0.7, 1.2, 0.4],
    futa: ['shotM', 0.75, 1.2, 0.16],
    cannon: ['shotL', 0.95, 0.75, 0.5],
    mg: ['shotM', 0.7, 1, 0.14],
    swarm: ['jet', 0.8, 1.3, 0.5],
    mega: ['beam', 1.1, 0.6, 0.7],
    twin: ['shotL', 0.8, 1, 0.3]
  },
  /* 近接を振った音と、当てた音 */
  MSMP = {
    kata: ['jet', 0.3, 1.8, 0.16],
    knuckle: ['jet', 0.3, 1.8, 0.14],
    bass: ['plate', 0.5, 0.9, 0.4],
    saw: ['hit', 0.3, 0.6, 0.12],
    drill: ['hit', 0.3, 0.7, 0.12]
  };
for (const k in SND) {
  const f = SND[k],
    q = GSMP[k];
  if (q)
    SND[k] = v => {
      SMP.play(q[0], q[1] * v, q[2], q[3]);
      f(v * 0.55);
    };
}
