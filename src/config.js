/* ===== 手触りの調整はここ ===== */
const TUNE={
 walk:45, boost:87, dash:132,       // 歩き / ブーストの最高速 / 連撃から抜ける時の速さ
 wind:.15, accel:.8,                 // ダッシュの溜め秒 / 最高速までの秒
 jump:48, jet:95, gravity:62,        // ジャンプ / 上昇の力 / 重力
 flyV:50, rise:34, useBoost:25, useJet:46, useDash:13, airUse:1.7,  // ゲージ消費(airUse=空中でダッシュする時の倍率)
 recover:60, wallRec:1.1, airRec:.18,   // ゲージ回復(地面) / 壁走り中と空中の割合(噴射していない時だけ)
 kick:1.43, fall:195,                // 踏み出しの速さ(ダッシュ比)、急降下の速さ
 shake:1, sens:.0021, targets:14,
 slide:1.1, brake:2.4,                // 走りより速い時の勢いの減り方。進む向きへ押している時 / 手を離した時(小さいほど長く滑る)
 adsWalk:.6, switchT:.3,             // 狙い中の歩き倍率 / 武器の持ち替え秒
 escCost:10, meleeGuard:2.2,         // 連撃から抜ける時のブースト消費 / 連撃を食らい切った後にひるまない秒
 /* 対戦 */ hp:125, winAt:3, lead:2, last:5, count:3, pick:45, repick:30, // 耐久 / 先取 / 必要な差 / 最終決着の本数 / カウントダウン / 最初の武器選択 / 合間の武器選択
 stunGuard:2, ringWait:100, ringR:480, ringDmg:7.5       // スタン後の耐性秒 / リング開始秒 / 最初の半径 / 外にいる時の毎秒ダメージ
};
/* 武器。dmg は1発の最大値。hip は覗かずに撃った時の倍率、near〜far で威力が far 倍率 low まで落ちる(覗くと落ちない) */
const WEAPONS={
 uzi:{name:'ウージー2丁',type:'gun',tag:'近',dmg:4.6,hip:1,rate:.055,mag:40,reload:1.3,spread:.06,tight:.25,zoom:50,speed:580,near:45,far:130,low:.25,fall:true,info:'左右別々のサイト。狙うと1つに重なり、弾がまとまる'},
 shotgun:{name:'ショットガン',type:'gun',tag:'近',dmg:44,hip:1,rate:.85,mag:5,reload:1.6,spread:.085,tight:.45,pellets:8,zoom:50,speed:560,near:45,far:120,low:.12,fall:true,push:95,info:'近くでまとめて当てると、相手を大きく押し返す'},
 rifle:{name:'ライフル',type:'gun',own:1,tag:'中',dmg:7.5,hip:1,rate:.125,mag:30,reload:1.6,spread:.022,tight:.18,zoom:36,speed:900,near:170,far:420,low:.6,info:'素直に当たる連射銃。覗くとよくまとまり、中距離で一番安定する'},
 sniper:{name:'スナイパー',type:'gun',tag:'遠',min:45,dmg:78,hip:.4,rate:1.25,mag:4,reload:2.0,spread:.05,zoom:15,speed:1500,near:200,far:500,low:.8,scope:'lens',info:'覗くと光学迷彩。撃つと1.5秒だけ姿が出る。近すぎると威力半減'},
 bazooka:{name:'バズーカ',type:'gun',tag:'中',dmg:0,hip:1,rate:1.3,mag:3,reload:3.2,spread:.015,zoom:46,speed:200,rocket:true,scope:'box',near:999,far:1000,low:1,info:'着弾で爆発。直撃なら3発。爆風だけだと軽い'},
 hammer:{name:'チェーンハンマー',type:'hammer',tag:'中',dmg:90,zoom:62,info:'最大2秒溜めて投げる。溜め中はダッシュできず、外すと1秒の隙。当たるとスタン、盾に1.8倍'},
 charge:{name:'チャージ砲',type:'charge',tag:'遠',min:45,dmg:106,mag:1,reload:2.6,time:4,zoom:44,info:'4秒溜めて壁を貫くビーム。溜め中は動けず、向きもほとんど変えられない'},
 pile:{name:'パイルバンカー',type:'pile',tag:'近',time:1.3,info:'溜めながらダッシュできる。最大まで溜めて当てれば一撃必殺'},
 /* ここから機体ごとの固有武器 */
 bounce:{name:'跳弾ガン',type:'gun',tag:'中',dmg:12,hip:1,rate:.2,mag:18,reload:1.2,spread:.012,tight:.2,zoom:42,speed:430,near:150,far:340,low:.6,bounce:3,info:'壁や床で3回跳ね、跳ねるたびに威力1.35倍'},
 revolver:{name:'リボルバー',type:'gun',own:1,tag:'近',semi:true,dmg:40,hip:1,rate:.42,mag:6,reload:1.5,spread:.012,tight:.2,zoom:50,speed:760,near:48,far:100,low:.2,fall:true,info:'1クリック1発、近距離で40。離れるとほぼ効かない'},
 mini:{name:'ミニガン',type:'gun',own:1,tag:'中',dmg:5,hip:1,rate:.05,mag:200,reload:4,spin:1.5,spread:.034,tight:.6,zoom:48,speed:640,near:90,far:240,low:.4,info:'200連発。回るほど速くなり、毎秒20発に達する'},
 pistol:{name:'ピストル',type:'gun',own:1,tag:'中',dmg:34,hip:.9,rate:.6,mag:7,reload:1.2,spread:.012,zoom:50,speed:800,near:130,far:300,low:.5,info:'1発が重め。連射は遅い'},
 swarm:{name:'追尾ミサイル',type:'gun',own:1,tag:'中',dmg:0,hip:1,rate:.09,mag:8,reload:3.6,spread:.05,zoom:52,speed:95,rocket:true,blast:'missile',near:999,far:1000,low:1,info:'右クリックで狙い、約1秒とらえるとロック。真上に8発打ち上げ、高い所から降らせる。壁越しでもロックは続くが、一度撃つと外れる。落ちてくる時にダッシュされると当たらない'},
 drone:{name:'自爆ドローン',type:'drone',own:1,time:16,cd:9,info:'クリックで発進。もう一度クリックか体当たりで起爆、右クリックで中止'},
 blade:{name:'ブレード',type:'melee',own:1,info:'振るたびに前へ進む3連撃'},
 dagger:{name:'ダガー',type:'melee',own:1,info:'軽くて速い3連撃'},
 tackle:{name:'タックル',type:'melee',own:1,info:'溜めて突進し、吹き飛ばす'},
 bash:{name:'盾殴り',type:'melee',own:1,info:'2連撃。威力は低いがスタンが長い'},
 flamer:{name:'火炎放射器',type:'gun',own:1,tag:'近',dmg:3.2,hip:1,rate:.05,mag:100,reload:2.2,spread:.05,tight:.7,zoom:54,speed:165,life:.46,flame:true,near:48,far:76,low:.45,info:'炎を吹き続ける。届くのは目の前だけ'},
 launcher:{name:'グレネード銃',type:'gun',own:1,tag:'中',dmg:0,hip:1,rate:.6,mag:6,reload:2.6,spread:.012,zoom:50,speed:190,lob:true,near:999,far:1000,low:1,info:'弾んで転がり、少し経つと爆発。直撃ならすぐ爆発'},
 drill:{name:'ドリル',type:'melee',own:1,info:'押している間、前へ進みながら削り続ける'},
 mortar:{name:'迫撃砲',type:'gun',own:1,tag:'遠',dmg:0,hip:1,rate:1.1,mag:3,reload:3.2,spread:.01,zoom:46,speed:200,lob:true,near:999,far:1000,low:1,info:'山なりに飛んで、壁の裏へ落ちる。点線が落ちる場所'},
 cannon:{name:'連装機関砲',type:'gun',own:1,tag:'中',dmg:8,hip:1,rate:.11,mag:40,reload:3.2,spread:.026,tight:.45,zoom:42,speed:760,near:120,far:320,low:.5,info:'肩の2門で交互に撃つ'},
 mg:{name:'マシンガン',type:'gun',tag:'中',dmg:6.2,hip:1,rate:.1,mag:60,reload:2.1,spread:.022,tight:.22,zoom:42,speed:840,near:150,far:380,low:.6,info:'一番安定した銃。反動が小さく、60発を撃ち続けられる'},
 smg:{name:'サブマシンガン',type:'gun',tag:'近',dmg:5.4,hip:1,rate:.07,mag:36,reload:1.2,spread:.028,tight:.4,zoom:50,speed:680,near:75,far:180,low:.4,run:0.3,info:'走り撃ち専用。ダッシュ中と空中では、かえって弾がまとまる'},
 burst:{name:'3点バースト',type:'gun',tag:'中',semi:true,burst:3,dmg:8,hip:1,rate:0.42,mag:24,reload:1.7,spread:.012,tight:.15,zoom:34,speed:980,near:190,far:440,low:.65,trio:0.6,info:'1クリックで3発。3発全部当てると追加ダメージ'},
 dmr:{name:'狙撃ライフル',type:'gun',tag:'遠',semi:true,dmg:22,hip:.7,rate:.36,mag:10,reload:1.9,spread:.022,tight:.04,zoom:24,speed:1250,near:280,far:540,low:.75,streak:0.15,info:'外さず続けて当てるほど威力が上がる(最大1.45倍)。覗いても姿は消えない'},
 lmg:{name:'軽機関銃',type:'gun',tag:'中',dmg:6.2,hip:1,rate:.095,mag:100,reload:3.8,spread:.06,tight:.5,focus:.72,zoom:44,speed:820,near:130,far:360,low:.55,still:0.25,info:'100発。止まって撃つと弾がまとまり、威力も上がる。動くと散る'},
 auto:{name:'オートショットガン',type:'gun',tag:'近',dmg:20,hip:1,rate:.33,mag:10,reload:2.3,spread:.085,tight:.5,pellets:6,zoom:50,speed:560,near:40,far:105,low:.12,fall:true,ramp:0.62,info:'撃ち続けるほど連射が速くなる散弾。1発は軽い'},
 beam:{name:'ビームライフル',type:'gun',tag:'中',dmg:13.5,hip:1,rate:.22,mag:14,reload:2.6,heat:true,spread:.008,tight:.2,zoom:34,speed:2600,near:260,far:520,low:.7,info:'弾がほぼ一瞬で届く。撃たないと冷えて回復、撃ちすぎると止まる'},
 saber:{name:'光の剣',type:'melee',own:1,info:'軽くて間合いが長い4連撃。1発は軽い'},
 mega:{name:'大型ビームライフル',type:'gun',own:1,tag:'遠',semi:true,hold:1.1,min:20,dmg:78,hip:1,rate:.75,mag:5,reload:2.5,spread:.006,tight:.1,zoom:30,speed:2400,near:300,far:560,low:.75,info:'長押しで溜めて、離すと撃つ。すぐ離せば軽い1発、1.1秒溜めれば太い1発'},
 twin:{name:'両肩キャノン',type:'gun',own:1,tag:'中',semi:true,burst:2,dmg:30,hip:1,rate:1.15,mag:6,reload:3,spread:.014,tight:.3,zoom:40,speed:640,near:140,far:380,low:.6,info:'1クリックで左右の肩から1発ずつ。重い弾'},
 nade:{name:'グレネード',type:'nade'},
 gat:{name:'ハンドガトリング',type:'gun',tag:'中',dmg:4.3,hip:1,rate:.06,mag:120,reload:3.4,spin:.7,spread:.036,tight:.6,zoom:46,speed:700,near:90,far:240,low:.45,info:'0.7秒で回りきり、毎秒20発。弾が多く、撃ち続けて押さえ込む'},
 coil:{name:'電磁機銃',type:'gun',tag:'中',dmg:5,hip:1,rate:.1,mag:44,reload:2.6,heat:true,surge:.7,spread:.02,tight:.25,zoom:38,speed:1500,near:160,far:400,low:.6,info:'撃ち続けるほど威力が上がる(最大1.7倍)。止めると冷えて弾が戻る'},
 needle:{name:'ニードルガン',type:'gun',tag:'近',dmg:3.2,hip:1,rate:.08,mag:32,reload:1.5,stick:[8,20],spread:.03,tight:.4,zoom:48,speed:330,near:100,far:220,low:.5,info:'まっすぐ飛ぶ針。8本刺さると破裂して、追加で20ダメージ'},
 arc:{name:'アーク放電銃',type:'gun',tag:'近',dmg:4,hip:1,rate:.08,mag:70,reload:2,cone:.2,zap:1.8,life:.05,spread:.004,zoom:54,speed:1300,near:60,far:66,low:.3,info:'60mまでの相手へ勝手につながる電撃。シールドに1.8倍、本体には弱い'},
 katana:{name:'大太刀',type:'melee',info:'重い2連撃。間合いが広いが、空振りの隙が大きい'},
 spear:{name:'槍',type:'melee',info:'遠くから一直線に突く3連撃。狙える幅は狭い'},
 saw:{name:'チェーンソー',type:'melee',info:'押している間、削り続ける。盾に3倍'},
 knuckle:{name:'ナックル',type:'melee',info:'一番速い5連撃。間合いは短いが、すぐ次を出せる'},
 /* 初期武器だけの銃(選ぶ枠には出ない) */
 kugi:{name:'釘打ち機',type:'gun',own:1,tag:'近',dmg:5,hip:1,rate:.11,mag:28,reload:1.5,stick:[5,14],spread:.03,tight:.35,zoom:48,speed:520,near:60,far:150,low:.4,fall:true,info:'太い釘を連射。5本刺さるごとに、まとめて14ダメージの追い打ち'},
 mori:{name:'銛撃ち銃',type:'gun',own:1,tag:'中',semi:true,dmg:36,hip:1,rate:.7,mag:4,reload:2,push:-62,spread:.008,tight:.2,zoom:42,speed:430,near:110,far:240,low:.6,info:'重い銛を1本ずつ。当てた相手を手前へ引き寄せる'},
 mute:{name:'消音ピストル',type:'gun',own:1,tag:'中',semi:true,quiet:1,dmg:17,hip:.95,rate:.25,mag:12,reload:1.3,spread:.012,tight:.2,zoom:44,speed:900,near:110,far:260,low:.5,info:'撃った音が相手にほとんど届かず、弾の光も細い。離れた所から気づかれずに撃てる'},
 yumi:{name:'弩(いしゆみ)',type:'gun',own:1,tag:'中',semi:true,hold:.65,dmg:52,hip:1,rate:.45,mag:5,reload:2,spread:.004,tight:.1,zoom:34,speed:640,near:170,far:360,low:.7,info:'長押しで弦を引き、離すと太い矢を撃つ。引ききると1本52'},
 futa:{name:'片割れピストル',type:'gun',own:1,tag:'近',semi:true,dmg:13,hip:1,rate:.34,mag:10,reload:1.4,spread:.014,tight:.25,zoom:46,speed:720,near:70,far:190,low:.4,info:'1発ずつ撃つ、軽くて弱いピストル'},
 uchi:{name:'将の刀',type:'melee',own:1,info:'パージした時だけ抜ける刀。踏み込みが一番長い、鋭い3連撃'},
 bass:{name:'青いベース',type:'melee',own:1,info:'轟だけの武器。ネックを両手で握り、胴で殴る重い3連撃'},
 kata:{name:'体術',type:'melee',own:1,info:'武器を持たず、長い脚で戦う5連撃。回し蹴り、後ろ回し、かかと落とし、宙返り'}
};
/* 近接の動きの種類。書いていない物は自分の名前のまま */
const MELB={katana:'blade',uchi:'blade',bass:'blade',knuckle:'dagger',kata:'dagger'},melBase=k=>MELB[k]||k,HELD=['drill','saw'];
/* 近接。hits が連撃の1発ごと: d=威力 st=スタン kb=吹き飛ばし。gap=次が出るまで rec=当てた後の隙 miss=空振りの隙 wind=溜め */
const MEL={
 saber:{range:115,speed:255,reach:29,hits:[{d:11,st:.42,kb:12},{d:11,st:.42,kb:12},{d:11,st:.42,kb:12},{d:20,st:.36,kb:110}],gap:.27,rec:.5,miss:.85,cool:2.6},
 blade:{range:95,speed:215,reach:23,hits:[{d:12,st:.42,kb:20},{d:12,st:.42,kb:20},{d:20,st:.36,kb:120}],gap:.34,rec:.55,miss:.9,cool:2.8},
 dagger:{range:100,speed:290,reach:22,hits:[{d:10,st:.34,kb:12},{d:10,st:.34,kb:12},{d:18,st:.3,kb:85}],gap:.22,rec:.42,miss:.6,cool:1.9},
 tackle:{range:0,dur:.5,speed:200,reach:18,hits:[{d:45,st:.5,kb:150}],wind:.32,rec:.6,miss:.9,cool:2.4},
 bash:{range:80,speed:190,reach:23,hits:[{d:12,st:.62,kb:14},{d:20,st:.55,kb:95}],gap:.42,rec:.6,miss:.8,cool:1.7},
 drill:{range:95,speed:210,reach:22,hits:[{d:9,st:.24,kb:6},{d:9,st:.24,kb:6},{d:9,st:.24,kb:6},{d:9,st:.24,kb:6},{d:9,st:.24,kb:6},{d:14,st:.36,kb:80}],gap:.15,rec:.5,miss:.6,cool:1.6},
 katana:{range:88,speed:200,reach:30,hits:[{d:24,st:.46,kb:30},{d:36,st:.42,kb:150}],gap:.5,rec:.75,miss:1.25,cool:3.1},
 uchi:{range:125,speed:290,reach:27,hits:[{d:15,st:.42,kb:12},{d:15,st:.42,kb:12},{d:28,st:.38,kb:130}],gap:.3,rec:.5,miss:.85,cool:2.3},
 bass:{range:95,speed:230,reach:27,hits:[{d:16,st:.46,kb:30},{d:16,st:.46,kb:30},{d:28,st:.42,kb:170}],gap:.4,rec:.62,miss:1.0,cool:2.7},
 spear:{range:125,speed:300,reach:30,cone:.38,hits:[{d:16,st:.4,kb:10},{d:16,st:.4,kb:10},{d:24,st:.36,kb:130}],gap:.36,rec:.6,miss:1.05,cool:2.7},
 saw:{range:80,speed:190,reach:21,hits:[{d:7,st:.22,kb:4},{d:7,st:.22,kb:4},{d:7,st:.22,kb:4},{d:7,st:.22,kb:4},{d:7,st:.22,kb:4},{d:7,st:.22,kb:4},{d:14,st:.34,kb:70}],gap:.13,rec:.55,miss:.8,cool:2},
 knuckle:{range:80,speed:270,reach:19,hits:[{d:8,st:.32,kb:6},{d:8,st:.32,kb:6},{d:8,st:.32,kb:6},{d:8,st:.32,kb:6},{d:18,st:.3,kb:90}],gap:.17,rec:.36,miss:.5,cool:1.4},
 kata:{range:100,speed:285,reach:25,hits:[{d:9,st:.34,kb:10},{d:10,st:.36,kb:12},{d:10,st:.36,kb:14},{d:12,st:.4,kb:16},{d:19,st:.34,kb:135}],gap:.26,rec:.44,miss:.62,cool:1.9},
 pile:{range:70,speed:290,reach:20,hits:[{d:300,st:.6,kb:150}],rec:.7,miss:1.3,cool:2.6}
};
/* 特技の数値: run=ダッシュ中と空中の散り方の倍率 push=近くで当てた時の押し返し ramp=撃ち続けた時の間隔の倍率
   surge=撃ち続けた時の威力アップ stick=[本数, 破裂の追加ダメージ] cone=勝手に狙う角度 zap=シールドへの倍率
   trio=3発当てた時の追加(1発分に対する割合) streak=続けて当てるごとの威力アップ still=止まって撃つ時の威力アップ
   mg(マシンガン)と bounce(跳弾ガン)は選べる銃から外した。番号が通信に使われるので表には残す */
/* 当たりの申告が1を超えてよい銃と、その上限 */
const TOPA={bounce:2.5,lmg:1.35,dmr:1.65,burst:2.85,coil:1.75,needle:8,kugi:4.5};
const WK=Object.keys(WEAPONS),GUNS=WK.filter(k=>WEAPONS[k].type==='gun'),PICKS=WK.filter(k=>!WEAPONS[k].own&&k!=='nade');
/* 選べる枠: 2=遠・中距離、3=近距離の銃、4=近接(own は機体の固有近接) */
/* 2枠とも、ここから好きな物を選ぶ。前半が素直な銃、後半が癖のある銃 */
const POOL=['rifle','smg','burst','dmr','lmg','auto','beam','shotgun','uzi','pistol','revolver','gat','coil','needle','arc','sniper','bazooka','charge'],SL={far:POOL,near:POOL,mel:['own','katana','spear','saw','knuckle','pile','hammer']};
const NADES={
 frag:{name:'通常',color:'#ff7a3c',fuse:1.4,r:52,dmg:72,n:3,info:'広い爆発。直撃で72'},
 emp:{name:'スタン',color:'#ffe14a',fuse:1.0,r:54,dmg:0,stun:1.6,n:3,info:'1.6秒動けなくする'},
 smoke:{name:'スモーク',color:'#e9e4ee',r:105,time:14,n:2,info:'1区画を丸ごと隠す特大の煙'},
 flash:{name:'フラッシュ',color:'#ffffff',fuse:.85,r:110,dmg:0,n:3,info:'見ている相手の画面を2秒ほど真っ白にする。自分も見るとまぶしい'},
 therm:{name:'テルミット',color:'#ff4a30',half:36,time:7,dmg:13,n:3,info:'7秒燃える炎の壁。1秒32ダメージ'}
};
/* 盾を構えたまま撃てる片手銃と、1発ごとに減る盾の耐久 */
const ONE={pistol:5,uzi:1.1,rifle:2.2,revolver:9,bounce:3,flamer:1.4,mg:1.9,smg:1.3,burst:3.2,dmr:7,auto:6,beam:4.4,coil:1.8,needle:1,arc:1};
/* 撃ち出す爆発物。弾は手投げのグレネードと同じ計算で飛ぶ */
const LOB={gl:{fuse:1.2,r:28,dmg:42,v:190,gv:1},ms:{fuse:9,r:36,dmg:58,gv:2.5,hit:1}};
const SKILL={toss:{name:'盾投げ',dmg:44,stun:.5},shock:{name:'衝撃波',dmg:62,stun:.45},pull:{name:'引き寄せ',dmg:6},ram:{name:'砕氷前進',dmg:34,stun:.5,push:120},purge:{name:'装甲パージ',dmg:14,push:125},amp:{name:'大音量',dmg:32,stun:.5,push:150},roll:{name:'転がり体当たり',dmg:32,stun:.45,push:130}};
const BLAST={...NADES,rocket:{r:25,dmg:50},missile:{r:15,dmg:10},drone:{r:32,dmg:82},...LOB},NK=Object.keys(NADES);
const MECHS={
 std:{name:'標準',hp:125,speed:1,jump:1,gun:'rifle',mel:'blade',rage:8,info:'素直に当たるライフルと、追い込まれてからの逆転。本体が半分を切ると8秒間、赤熱化して速くなる'},
 fast:{name:'高速',hp:93,speed:1.25,dash:1.62,accel:.55,jump:1,tank:.6,gun:'revolver',mel:'dagger',therm:1,info:'Cで熱視界。4秒だけ、壁の向こうの相手が熱で光って見え、光学迷彩も見破る。使うと相手に気づかれる。速さは別格だが、装甲は紙'},
 heavy:{name:'重装',hp:200,df:.85,speed:.78,dash:.82,accel:1.25,jump:.82,fly:.5,air:.65,side:13.5,up:25.5,gun:'mini',mel:'tackle',info:'4本腕の巨体。硬くて鈍い。傷ついたらCで装甲を全部捨てて、2本腕の速い機体になれる。右手はいつもミニガン、左手と腹の隠し腕で残りの銃を撃つ。装甲は一番厚い'},
 guard:{name:'ガード',hp:138,speed:.92,jump:1,gun:'pistol',mel:'bash',guard:true,info:'右クリックで盾。Cで盾投げ、C長押しで衝撃波。投げている間は盾がない'},
 lady:{name:'白磁',hp:100,speed:1.12,dash:1.2,jump:1.1,tank:.9,gun:'mute',mel:'kata',cloak:9,info:'Cで光学迷彩。銃を撃つと解ける。速く動くほど輪郭が揺らぐ。被弾すると一瞬だけ姿が出る'},
 quad:{name:'四脚',kg:1.3,hp:150,speed:1.15,dash:1.86,accel:1.25,jump:1.28,fly:.45,air:.6,tank:1.25,up:21,side:8,gun:'swarm',mel:'tackle',info:'車輪で走る4本脚。地上では最速。脚力で高く跳べるが、噴射での上昇は苦手。選んだ武器は全部、円盤の上に載せたまま戦う'},
 drone:{name:'ドローン',hp:118,speed:.94,jump:1,gun:'drone',mel:'blade',info:'自爆ドローンを一人称で操縦して突っ込ませる。操縦中、本体は片膝をついて隠れるが、動けず無防備'},
 ace:{name:'エース',hp:118,speed:1.06,dash:1.08,air:1.12,jump:1.05,gun:'beam',mel:'blade',miki:1,info:'Cで見切り。押した瞬間だけ攻撃をかわし、成功すると一気に加速して、すぐまた使える。外すと6秒待つ'},
 edge:{name:'疾刃',hp:98,speed:1.12,dash:1.34,accel:.8,air:1.2,jump:1.1,tank:.9,gun:'smg',mel:'blade',info:'走り撃ちと斬り込みが得意。空中のダッシュは一番伸びるが、装甲は薄い'},
 proto:{name:'素骨',hp:92,speed:1.14,dash:1.2,jump:1.08,tank:1.45,gun:'burst',mel:'dagger',emp:1,info:'CでEMP。残りのエネルギーを全部使い、近くの相手のエネルギーとシールドを消して、能力を3秒止める。装甲を捨てた骨組みで、エネルギーは一番多い'},
 patrol:{name:'現場番',hp:132,speed:1,jump:1,tank:1.15,gun:'kugi',mel:'tackle',info:'丈夫で燃費がいい現場の機体。近づいてリボルバーで仕留める'},
 grunt:{name:'重歩兵',hp:160,speed:.89,dash:1.02,accel:1.05,jump:.95,gun:'auto',mel:'tackle',info:'撃ち続けるほど速くなる散弾で押し込む。硬いが足は遅い'},
 chief:{name:'将',hp:180,df:.85,speed:.81,dash:.86,accel:1.2,jump:.84,air:.75,pw:1.1,gun:'lmg',mel:'blade',info:'全部の攻撃が1割強い。硬くて鈍い。傷ついたらCで鎧を脱ぎ捨て、足の速い斬り込み役に変わる'},
 diver:{name:'潜り',hp:186,df:.85,speed:.79,dash:.84,accel:1.2,jump:.82,air:.75,tank:1.25,gun:'bazooka',mel:'tackle',info:'深海用の分厚い丸い殻。最初からバズーカを持つ。硬くて鈍い。傷ついたらCで殻を脱ぎ捨て、泳ぐように速く飛べる'},
 belle:{name:'鈴蘭',hp:104,speed:1.06,dash:1.14,accel:.85,jump:1.1,gun:'dmr',mel:'dagger',bell:1,info:'回復型。Cで足元に鈴の花を置き、輪の中にいる間だけ毎秒9回復する(7秒、再使用20秒)'},
 raid:{name:'急襲',hp:112,speed:1,dash:1.12,accel:.75,jump:1.04,gun:'shotgun',mel:'blade',raid:1,info:'使い捨ての装備で一気に攻める。Cで腕の砲を2発撃つ。背中の加速器はダッシュで減っていく。使い切った物から捨てて、どんどん速くなる'},
 saihyo:{name:'砕氷',first:1,mn:'錨の鎌',hp:138,speed:.94,dash:1.16,accel:.8,jump:1.02,gun:'mori',mel:'blade',bow:1,info:'ふだんはゆったり、攻める時だけ鋭い。Cで船首の盾を構えて一直線に突っ込み、正面の弾を4分の1にする(横と後ろは無防備)。近接は錨の槍で、3発目は相手を引っかけて引き寄せる'},
 dango:{name:'団子',hp:146,speed:.76,dash:.96,jump:1,fly:.7,air:.85,up:17,side:8,gun:'cannon',mel:'tackle',dango:1,info:'ダンゴムシ型。地面のダッシュは丸まって転がり、弾をほとんど弾く(その間は撃てない)。壁へ歩けばそのまま登れて、張り付いたまま撃てる。Cは跳ね返る体当たり。歩きは一番遅く、開いた直後と腹の下が弱点'}
};
/* 騎士: plate=[正面から, 背中から]受けるダメージの倍率 */
MECHS.kishi={name:'騎士',hp:136,plate:[.7,1.25],speed:.97,dash:1.14,accel:.9,jump:1,gun:'yumi',mel:'blade',info:'全身を板金で固めた騎士。正面の装甲が厚く、正面からのダメージは3割減。背中は弱い。近接は長剣'};
/* 隼: haya=C で飛行形態へ変形する(src/game/henkei.js) */
MECHS.haya={name:'隼',haya:1,hp:106,speed:1.08,dash:1.2,accel:.8,air:1.15,jump:1.1,tank:1.1,gun:'coil',mel:'blade',info:'Cで飛行形態へ変形する。見ている方へ飛び続け、Shiftでさらに加速。飛行中は撃てるが、急には曲がれず、少し打たれ弱い'};
/* 割符: wari=C で左右に割れて2機になる(src/game/aibou.js)。wariL は割れた後の自分の側で、選ぶ画面には出ない(hide) */
MECHS.wari={name:'割符',wari:1,hp:130,speed:1,dash:1.12,accel:.85,jump:1.02,gun:'futa',mel:'blade',info:'Cで左右に割れて2機になる。片方は相棒になり、敵を見つけると真っすぐ突っ込む。耐久は半分ずつ。分離中のCで呼び寄せ、近くでもう一度押すと合体。20秒たつと自動で戻る'};
MECHS.wariL={...MECHS.wari,wari:0,wa:1,hide:1,kg:1.05,speed:.9,dash:.98,accel:1,jump:.9,tank:.65};
MECHS.wariR={...MECHS.wariL,wa:0};
/* 椿: C で影が2体走り出す(src/game/bunshin.js)。轟: C で音の輪(src/game/oto.js)。first=固有武器が近接。1番の枠に入る */
MECHS.tsubaki={name:'椿',bun:1,hp:98,speed:1.1,dash:1.24,accel:.78,jump:1.12,air:1.05,tank:1,gun:'needle',mel:'kata',info:'Cで自分そっくりの影が2体、左右へ走り出す。撃たれるか7秒で消える。素早いが打たれ弱い。近接は、長い脚の体術'};
MECHS.todoro={name:'轟',amp:1,first:1,hp:128,speed:1.02,dash:1.16,accel:.85,jump:1.06,tank:1.05,gun:'shotgun',mel:'bass',info:'青いベースで殴る機体。Cでベースを地面に叩きつけ、音の輪で周りの相手を吹き飛ばす'};
/* 夜釉: wire=E でワイヤー(src/game/chips.js。カスタムのチップと同じ動き)。深海: therm=C で熱視界(src/game/thermal.js) */
MECHS.yoru={name:'夜釉',wire:1,hp:95,speed:1.12,dash:1.26,accel:.76,jump:1.12,air:1.15,tank:1.05,gun:'uzi',mel:'dagger',info:'Eを押している間、狙った壁へワイヤーを撃ち込んで振り子で飛ぶ。離した勢いで壁走りへつながる。素早いが打たれ弱い'};
MECHS.shinkai={name:'深海',therm:1,hp:148,speed:.93,dash:1.06,accel:.95,jump:.98,tank:1.15,gun:'arc',mel:'tackle',info:'Cで熱視界。4秒だけ、壁の向こうの相手が熱で光って見え、光学迷彩も見破る。使うと相手に気づかれる。少し重くて丈夫'};
MECHS.kou={name:'鋼凪',hp:158,df:.9,speed:.9,dash:.98,accel:1.05,jump:.92,air:.85,gun:'burst',mel:'pile',info:'初期の無骨な箱の装甲の下に、流線型の体を隠した機体。Cで装甲を脱ぐと、身軽になってE でワイヤーも使える'};
/* 岩戸: 正面の装甲が厚い(plate)。灯火: 探照灯(therm)。黒鍬: 発電機の放電(emp)。形は src/robots/guntai.js */
MECHS.iwato={name:'岩戸',plate:[.75,1.15],hp:158,speed:.88,dash:1,accel:1.05,jump:.9,air:.85,tank:1.1,gun:'mg',mel:'tackle',info:'正面の厚い板で、前からのダメージを25%減らす。背中は少し弱い。60発の安定したマシンガンを持つ、重い量産機'};
MECHS.tomosi={name:'灯火',therm:1,hp:116,speed:1.04,dash:1.14,accel:.9,jump:1.06,tank:1.05,gun:'dmr',mel:'spear',info:'Cで探照灯。4秒だけ、壁の向こうの相手が光って見える。背が高く足も速い、遠くから見張る警備機'};
MECHS.kuwa={name:'黒鍬',emp:1,hp:146,speed:.93,dash:1.04,accel:1,jump:.94,tank:1.2,gun:'auto',mel:'bash',info:'Cで背中の発電機から放電。近くの相手は5秒、能力が使えない。左腕の排土板で殴る、頭のない工兵'};
/* 1番の枠の武器と、その名前 */
const nameM=(m,k)=>(MECHS[m]&&k===MECHS[m].mel&&MECHS[m].mn)||(WEAPONS[k]||{}).name;
const handM=k=>MECHS[k].first?MECHS[k].mel:MECHS[k].gun;
const hidM=k=>!!(MECHS[k].pn||MECHS[k].hide);
/* パージ(src/game/purge.js)で脱いだ後の姿。選ぶ画面には出ない。脱ぐ前は硬くて鈍く、脱ぐと全部逆になる。
   df=受けるダメージの倍率。本体の残りの上限とシールドも減る(PURGE の low と cut) */
const PGK={
 diver:{df:1.2,kg:.8,speed:1.16,dash:1.46,accel:.7,jump:1.16,air:1.22},
 heavy:{df:1.2,kg:.8,speed:1.12,dash:1.4,accel:.75,jump:1.14,fly:1,air:1.08,side:undefined,up:undefined,gun:'revolver'},
 kou:{df:1.2,kg:.7,wire:1,mel:'uchi',speed:1.2,dash:1.42,accel:.7,jump:1.16,air:1.18},
 chief:{df:1.2,kg:.76,mel:'uchi',speed:1.2,dash:1.48,accel:.68,jump:1.15,air:1.15}
};
for(const k in PGK){MECHS[k].pg=1;MECHS[k+'N']={...MECHS[k],...PGK[k],pg:0,pn:k};}
const SHIELD=80;
/* シールド: 機体の耐久 hp のうち part を、自動で戻るシールドにする(残りが本体。合計は変わらない)。
   wait 秒撃たれなければ、fill 秒かけてゆっくり満タンまで戻る。ガード機の盾(SHIELD)とは別物。heal=回復スポットで本体に戻る量 */
const BAR={part:.4,wait:6.5,fill:9,heal:42},barOf=k=>Math.round(MECHS[k].hp*BAR.part);
/* カスタム機に1枚だけ挿せる特殊能力チップ。E で使う。動きは src/game/chips.js */
const CHIPS={
 wire:{name:'ワイヤー',info:'Eを押している間、照準の先の壁へつながって振り子で飛ぶ。離した勢いのまま壁走りへ'},
 decoy:{name:'おとり',info:'Eで自分そっくりの残像を走らせる。撃たれるか5.5秒で消える(再使用15秒)'},
 pull:{name:'引き寄せ',info:'Eで75m以内の相手を捕まえて、手前へ引っぱる(再使用9秒)'}
};
