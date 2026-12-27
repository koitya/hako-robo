/* ===== 本物の音 =====
   sounds/ の録音(すべて CC0。出どころと作り方は sounds/README.md)を鳴らす。
   読み込めていない間は、合成の音だけで鳴る */
const SMP = (() => {
  const L = {
      /* 名前: [ファイルの一覧(順番に鳴らす), 音量, 速さの既定] */
      boom: [['b_boom1', 'b_boom2'], 1.3, 1],
      low: [['lowFrequency_explosion_000', 'lowFrequency_explosion_001'], 1, 0.9],
      hit: [['impactMetal_000', 'impactMetal_002', 'impactMetal_003', 'impactMetal_light_001'], 0.6, 1],
      plate: [['impactPlate_heavy_001', 'impactPlate_medium_002'], 0.8, 0.6],
      step: [['m_step1', 'm_step2'], 0.9, 1],
      land: [['m_land1', 'm_land2'], 1.2, 1],
      /* 水に入る音と、水の中の一歩 */
      splash: [['w_splash1', 'w_splash2'], 1.2, 1],
      wade: [['w_step1', 'w_step2', 'w_step3'], 0.9, 1],
      /* 装填: 抜く・入れる・引く */
      rOut: [['r_out1'], 1, 1],
      rIn: [['r_in1', 'r_in2'], 1, 1],
      rRack: [['r_rack1'], 1, 1],
      /* 近接: 振る音4種と、当たった音 */
      swing: [['s_swing1', 's_swing2'], 1.1, 1],
      swH: [['s_heavy1'], 1.3, 1],
      swL: [['s_light1'], 1, 1],
      swZ: [['s_space1'], 1, 1],
      cut: [['s_cut1', 's_cut2', 's_cut3'], 1.2, 1],
      kill: [['s_kill1'], 1.2, 1],
      clash: [['s_clash1'], 1.2, 1],
      fist: [['s_fist1', 's_fist2'], 1.2, 1],
      /* 被弾: 装甲・重い弾・シールド。mark=当てた合図 */
      arm: [['h_arm1', 'h_arm2', 'h_arm3'], 1, 1],
      big: [['h_big1', 'h_big2'], 1.2, 1],
      barr: [['h_barrier1'], 0.9, 1],
      mark: [['h_mark1'], 0.8, 1],
      glass: [['impactGlass_heavy_003'], 0.9, 0.8],
      bell: [['impactBell_heavy_003'], 0.5, 0.6],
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
  const add = (k, f, v, r) => (L[k] = [f, v, r]);
  return { load, play, buf, add };
})();
/* 銃ごとの録音 [ファイル, いくつあるか, 音量, 速さ]。作り方は sounds/README.md */
const GSMP = {
    rifle: ['g_rifle', 2, 1, 1],
    smg: ['g_smg', 2, 0.8, 1],
    uzi: ['g_smg', 2, 0.7, 1.15],
    burst: ['g_burst', 1, 0.95, 1],
    dmr: ['g_dmr', 1, 1.2, 1],
    lmg: ['g_mg', 2, 1, 0.94],
    mg: ['g_mg', 2, 1, 1],
    auto: ['g_auto', 1, 1.1, 1],
    beam: ['g_beam', 2, 0.95, 1],
    shotgun: ['g_shotgun', 2, 1.25, 1],
    pistol: ['g_pistol', 1, 1, 1],
    revolver: ['g_revolver', 1, 1.15, 1],
    gat: ['g_gat', 2, 0.75, 1],
    mini: ['g_gat', 2, 0.8, 0.9],
    coil: ['g_coil', 1, 0.85, 1],
    needle: ['g_needle', 1, 0.8, 1],
    arc: ['g_arc', 1, 0.75, 1],
    sniper: ['g_sniper', 1, 1.35, 1],
    bazooka: ['g_rocket', 1, 1.2, 1],
    charge: ['g_mega', 1, 1.3, 1],
    kugi: ['g_nail', 1, 0.9, 1],
    mori: ['g_harp', 1, 1.1, 1],
    futa: ['g_pistol', 1, 0.8, 1.2],
    cannon: ['g_cannon', 1, 1, 1.3],
    swarm: ['g_rocket', 1, 0.6, 1.25],
    mega: ['g_mega', 1, 1.15, 1.15],
    twin: ['g_twin', 1, 1.15, 1],
    mute: ['g_hush', 1, 0.9, 1],
    yumi: ['g_bow', 1, 1, 1],
    launcher: ['g_mortar', 1, 0.9, 1.25],
    mortar: ['g_mortar', 1, 1.15, 1]
  },
  /* 近接を振った音と、当てた音 */
  MSMP = {
    saw: ['hit', 0.3, 0.6, 0.12],
    drill: ['hit', 0.3, 0.7, 0.12]
  };
for (const k in GSMP) {
  const [f, n, v, r] = GSMP[k];
  SMP.add(
    'gun_' + k,
    Array.from({ length: n }, (_, i) => f + (i + 1)),
    v,
    r
  );
}
for (const k in SND) {
  const f = SND[k];
  /* 録音が主役。読み込めていない間だけ、合成の音で鳴らす */
  if (GSMP[k])
    SND[k] = v => {
      if (SMP.buf[GSMP[k][0] + '1'])
        SMP.play(
          'gun_' + k,
          v * (k === 'coil' ? 0.8 + (me.av || 0) * 0.4 : 1),
          k === 'coil' ? 1 + (me.av || 0) * 0.4 : 1
        );
      else f(v * 0.8);
    };
}
