/* ===== 椿の C: 影分身 =====
   煙と一緒に、自分そっくりの影が2体、左右へ走り出す。撃たれるか、時間が切れると消える。
   相手の画面では本物と同じ的(foes)として扱う。見分けはつかず、当てた時の手ごたえで分かる */
const BUN = { time: 7, cool: 15, v: 50, n: 2, turn: 0.75 };
const BNB = [[], []],
  BNF = [[], []];
function bunBot(i) {
  const B = i
    ? makeBot('#e9dcc9', '#e8662a', '#5b3a8c', '#3b3140', '#857b86', '#ff5038', '#ffb070', 1)
    : makeBot('#f4ead8', '#1f8a86', '#ffc83d', '#39415a', '#7d8499', '#aefff2', '#7ffff0', 0);
  B.setMech('tsubaki');
  B.mech = 'tsubaki';
  B.root.visible = false;
  BNB[i].push(B);
}
const bunPuff = (p, n) => {
  for (let k = 0; k < n; k++)
    emit(
      bits,
      tmp.set(p.x + (R() - 0.5) * 9, p.y + R() * 17, p.z + (R() - 0.5) * 9),
      rv(20),
      0.7,
      1.7,
      0,
      '#ffffff',
      '#b9b4c4',
      0
    );
};
function bunOn(i, p, yaw) {
  bunOff(i);
  while (BNB[i].length < BUN.n) bunBot(i);
  const s = i ? ri : me;
  bunPuff(p, 60);
  for (let j = 0; j < BUN.n; j++) {
    const B = BNB[i][j],
      a = yaw + (j ? -1 : 1) * BUN.turn,
      f = {
        decoy: true,
        own: !i,
        o: B.root,
        B,
        pos: p.clone(),
        base: p.clone(),
        vel: V(),
        yaw: a,
        pitch: 0,
        face: yaw,
        legYaw: 0,
        walk: 0,
        crouch: 0,
        recoil: 0,
        mel: null,
        rel: 0,
        ground: true,
        wep: s.wep,
        mech: 'tsubaki',
        cloak: 0,
        rage: 0,
        ads: 0,
        guard: false,
        stun: 0,
        thr: 0,
        sw: 0,
        boost: false,
        jet: false,
        hp: 1,
        hit: 0,
        alive: true,
        t: BUN.time
      };
    B.ink('tsubaki');
    B.root.visible = true;
    BNF[i].push(f);
    if (i) foes.push(f);
  }
  const v = n => {
    hiss('bandpass', 600, 3400, 0.4, 0.45 * n);
    tone('triangle', 1500, 300, 0.22, 0.16 * n);
  };
  if (i) from(p, 260, v);
  else v(1);
}
function bunEnd(i, f) {
  f.alive = false;
  f.o.visible = false;
  const a = BNF[i].indexOf(f),
    b = foes.indexOf(f);
  if (a >= 0) BNF[i].splice(a, 1);
  if (b >= 0) foes.splice(b, 1);
}
function bunOff(i) {
  for (const f of [...BNF[i]]) bunEnd(i, f);
}
function bunSkill(dt, lk) {
  me.bnc = Math.max(0, (me.bnc || 0) - dt);
  const c = !!key.KeyC,
    hit = c && !me.kb2 && !lk;
  me.kb2 = c;
  if (!MECHS[me.mech].bun || !hit) return;
  if (me.bnc > 0) {
    tone('square', 200, 150, 0.1, 0.12);
    return;
  }
  me.bnc = BUN.cool;
  bunOn(0, me.pos, me.yaw);
  send({ t: 'y', k: 'b', p: me.pos.toArray(), y: me.yaw });
  if (COM.on) COM.fool = BUN.time;
}
/* COM がだまされて追いかける影 */
const bunLure = () => BNF[0][0] || null;
function bunDraw(dt) {
  /* 使う人がいる時だけ、影の体を先に1体ずつ組んでおく(出した瞬間に画面が止まらないように) */
  for (const i of [0, 1])
    if (BNB[i].length < BUN.n && (MECHS[(i ? ri : me).mech] || {}).bun && (!i || net.on)) {
      bunBot(i);
      break;
    }
  for (const i of [0, 1])
    for (const f of [...BNF[i]]) {
      const s = i ? ri : me;
      f.t -= dt;
      f.hit = Math.max(0, f.hit - dt);
      if (f.t <= 0 || f.hp <= 0 || s.dead || (i && !ri.alive) || (net.on && ref.phase !== 'fight')) {
        bunPuff(f.pos, 30);
        from(f.pos, 260, n => hiss('highpass', 2600, 6000, 0.3, 0.3 * n));
        bunEnd(i, f);
        continue;
      }
      const v = BUN.v,
        p = f.pos,
        x = p.x,
        z = p.z;
      f.wep = s.wep;
      f.vel.set(-Math.sin(f.yaw) * v, 0, -Math.cos(f.yaw) * v);
      p.x = clamp(x + f.vel.x * dt, -LIM, LIM);
      walls(p, 'x', 4, 17, f.vel);
      p.z = clamp(z + f.vel.z * dt, -LIM, LIM);
      walls(p, 'z', 4, 17, f.vel);
      f.vel.y = 0;
      if (dt > 0 && Math.hypot(p.x - x, p.z - z) < v * dt * 0.5) f.yaw += 9.5 * dt;
      if (!MP.zero) {
        const g = floorAt(p.x, p.z, p.y);
        p.y = g < p.y - 2 ? Math.max(g, p.y - 60 * dt) : g;
        f.ground = p.y <= g + 0.1;
      }
      pose(f.B, f, dt, true, 0, 1);
    }
}
function bunHud() {
  const on = BNF[0].length,
    q = me.bnc || 0;
  return [
    on ? BNF[0][0].t / BUN.time : 1 - q / BUN.cool,
    on ? 'on f' : q > 0 ? 'no f' : 'f',
    on ? '影分身 ' + on + '体' : q > 0 ? '影分身 あと' + Math.ceil(q) + '秒' : 'C 影分身 使える'
  ];
}
