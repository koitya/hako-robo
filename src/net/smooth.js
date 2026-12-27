/* ===== 相手の動きをなめらかにする =====
   相手の位置は「いつの時点の位置か」(送った側の時計)と一緒に届く。届いた順に並べておき、少しだけ昔の時点を
   前後の2つの間から求めて表示する。通信が揺れても、相手のPCが遅くても、行き過ぎて戻る動きが出ない。
   先の予想は、次の知らせが来ない時だけ、短い間だけ使う。COM には使わない */
const SMO = { back: 70, max: 190, guess: 110, L: [], off: null, late: 0, rt: null, at: 0 };
function smoClear() {
  SMO.L.length = 0;
  SMO.off = null;
  SMO.late = 0;
  SMO.rt = null;
}
/* 届いた時。t=相手の時計(ミリ秒) */
function smoPut(t, p, v, yaw, pitch) {
  const L = SMO.L,
    e = L[L.length - 1],
    now = performance.now(),
    d = now - t;
  /* 時計の差: 一番早く届いた物に合わせる。ゆっくりずれる分は、少しずつ追いかける */
  if (SMO.off === null || Math.abs(d - SMO.off) > 3000) {
    L.length = 0;
    SMO.off = d;
    SMO.late = 0;
  }
  SMO.off = Math.min(d, SMO.off + 0.05);
  /* 届くのが遅れがちな時ほど、余裕を持って昔を見せる */
  SMO.late = Math.max(d - SMO.off, SMO.late * 0.985);
  /* 相手の画面がまだ進んでいない(同じ時点の)知らせは使わない */
  if (e && L.length && t <= e.t) return;
  L.push({ t, p: p.clone(), v: v.clone(), yaw, pitch });
  if (L.length > 24) L.shift();
}
/* いま見せる位置を out に入れる。まだ何も届いていなければ false */
function smoAt(out) {
  const L = SMO.L;
  if (!L.length) return false;
  /* 見せる時点は、目標へ少し速く・少し遅く進めて近づける。飛ばしたり戻したりしない */
  const now = performance.now(),
    goal = now - SMO.off - clamp(SMO.back * 0.5 + SMO.late, SMO.back, SMO.max),
    el = now - SMO.at;
  if (SMO.rt === null || Math.abs(goal - SMO.rt) > 400) SMO.rt = goal;
  else SMO.rt += el * clamp(1 + (goal - SMO.rt) / 250, 0.85, 1.15);
  SMO.at = now;
  const t = SMO.rt;
  while (L.length > 2 && L[1].t <= t) L.shift();
  const a = L[0],
    b = L[1];
  if (b && t < b.t && t >= a.t && a.p.distanceTo(b.p) < 70) {
    const u = (t - a.t) / (b.t - a.t);
    out.p.copy(a.p).lerp(b.p, u);
    out.v.copy(a.v).lerp(b.v, u);
    out.yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * u;
    out.pitch = lerp(a.pitch, b.pitch, u);
    return true;
  }
  const e = b && t >= b.t ? b : a,
    w = clamp(t - e.t, 0, SMO.guess);
  out.p.copy(e.p).addScaledVector(e.v, w / 1000);
  /* 知らせが途切れたら、その場で止める */
  if (t - e.t > SMO.guess) out.v.set(0, 0, 0);
  else out.v.copy(e.v);
  out.yaw = e.yaw;
  out.pitch = e.pitch;
  return true;
}
const smoO = { p: V(), v: V(), yaw: 0, pitch: 0 };
