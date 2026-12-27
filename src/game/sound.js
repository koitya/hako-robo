/* 音は全部その場で合成 */
let AC, out, noise, jetG, jetF, mainG;
let vol = 1;
const volume = v => {
  vol = v;
  if (mainG) mainG.gain.value = 0.5 * v;
};
function audio() {
  if (AC) {
    SMP.load();
    AC.resume();
    return;
  }
  try {
    AC = new (window.AudioContext || webkitAudioContext)();
  } catch {
    return;
  }
  out = AC.createDynamicsCompressor();
  const m = AC.createGain();
  mainG = m;
  m.gain.value = 0.5 * vol;
  m.connect(out);
  out.connect(AC.destination);
  out = m;
  noise = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
  const n = AC.createBufferSource();
  n.buffer = noise;
  n.loop = true;
  jetF = AC.createBiquadFilter();
  jetF.type = 'bandpass';
  jetF.frequency.value = 300;
  jetF.Q.value = 0.6;
  jetG = AC.createGain();
  jetG.gain.value = 0;
  n.connect(jetF).connect(jetG).connect(out);
  n.start();
  SMP.load();
}
let panV = 0;
const dest = () => {
  if (!panV || !AC.createStereoPanner) return out;
  const p = AC.createStereoPanner();
  p.pan.value = panV;
  p.connect(out);
  return p;
};
const from = (q, range, f) => {
  const n = clamp(1 - q.distanceTo(me.pos) / range, 0, 1);
  if (!n) return;
  const x = q.x - me.pos.x,
    z = q.z - me.pos.z,
    l = Math.hypot(x, z) || 1;
  panV = ((x * Math.cos(me.yaw) - z * Math.sin(me.yaw)) / l) * 0.85 || 0.01;
  f(n);
  panV = 0;
};
const env = (g, v, d) => {
  const t = AC.currentTime;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
};
const tone = (ty, a, b, d, v) => {
  if (!AC) return;
  const o = AC.createOscillator(),
    g = AC.createGain(),
    t = AC.currentTime;
  o.type = ty;
  o.frequency.setValueAtTime(a, t);
  o.frequency.exponentialRampToValueAtTime(b, t + d);
  env(g, v, d);
  o.connect(g).connect(dest());
  o.start();
  o.stop(t + d);
};
const hiss = (ty, a, b, d, v) => {
  if (!AC) return;
  const s = AC.createBufferSource(),
    f = AC.createBiquadFilter(),
    g = AC.createGain(),
    t = AC.currentTime;
  s.buffer = noise;
  f.type = ty;
  f.frequency.setValueAtTime(a, t);
  f.frequency.exponentialRampToValueAtTime(b, t + d);
  env(g, v, d);
  s.connect(f).connect(g).connect(dest());
  s.start(t, R());
  s.stop(t + d);
};
