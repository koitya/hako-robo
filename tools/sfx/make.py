import sys;sys.path.insert(0,'tools/sfx')
from lib import *
g=lambda n:cut(onset(P(n),.25,.002),1.6)
A,Y,AK,AR,SPR,SMG,PPS,SG1,SG2,SG3,REV,TIK,SAV,PPQ,MOS,MK=[g(n) for n in['A_42','A_42','C_28','D_32','B_24','G_31','P_30','H_21','O_21','N_30','V_27','W_29','T_27','X_39','M_21','R_35']]
bolt=onset(MT('D_14')[int(.7*SR):],.2);rack=onset(MT('C_1')[int(.3*SR):],.2);slide=onset(MT('A_24')[int(.38*SR):],.2)
clk=lambda r,t=.22:cut(lp(pitch(rack,r),6500),t)
HV1,HV3=G('HeavyShot_01'),G('HeavyShot_03')
def shot(b,r,t,f0=110,f1=38,s60=.25,crack=.5,sg=.8,mech=.22,mr=.55,md=.055,rev=.22,t60=.9,extra=None,dr=2.2,low=5200):
    """実銃の録音を低くして胴鳴りに、元の高さを破裂に、合成した腹の低音と、重い遊底の音を重ねる"""
    body=lp(pitch(b,r),low);cr=hp(cut(b,.09,.05),1500)
    L=[(norm(drive(norm(body),dr)),1),(norm(cr),crack),(sub(f0*2.2,f1,min(t,.6),s60),sg),(norm(clk(mr)),mech,md)]
    if extra is not None:L.append(extra)
    return cut(verb(mix(*L),t60,rev,2200,.018),t,.12)
R1={}
def two(n,f,db,br='80k'):
    save(n+'1',f(0),db,br);save(n+'2',f(1),db,br)
v=lambda i,a,b:a if i==0 else b
two('g_rifle',lambda i:shot(v(i,AK,AR),v(i,.62,.6),.55,sg=.75,mech=.25),-13)
two('g_smg',lambda i:shot(v(i,SMG,PPS),v(i,.78,.76),.34,130,55,.12,.6,.5,.25,.8,.04,.12,.5),-14.5)
two('g_mg',lambda i:shot(v(i,AK,MOS),v(i,.55,.56),.5,105,40,.2,.45,.85,.3,.5,.05,.16,.7),-13)
two('g_gat',lambda i:shot(v(i,PPS,SMG),v(i,.6,.62),.3,120,48,.1,.5,.65,.2,.65,.03,.1,.4),-14.5)
save('g_burst1',shot(AR,.7,.42,125,48,.16,.65,.6,.25,.7,.045,.15,.6),-13.5)
save('g_dmr1',shot(TIK,.6,1.15,95,32,.4,.8,.95,.28,.45,.12,.34,1.3),-11.5)
save('g_sniper1',cut(mix((shot(SPR,.42,2.2,85,24,.8,1.,1.2,.0,rev=.5,t60=2.2),1),(norm(clk(.42,.4)),.16,.55)),2.2,.4),-10.5)
two('g_shotgun',lambda i:shot(v(i,SG1,SG2),v(i,.55,.52),1.1,100,30,.4,.55,1.1,.3,.45,.16,.3,1.1),-11)
save('g_auto1',shot(SG3,.62,.65,110,36,.28,.5,1.,.32,.55,.07,.18,.8),-12)
save('g_revolver1',shot(REV,.5,1.0,105,32,.35,.75,1.,.2,.6,.14,.3,1.1),-11.5)
save('g_pistol1',shot(A,.6,.6,120,42,.2,.7,.75,.28,.7,.05,.18,.8),-13)
save('g_twin1',shot(PPQ,.58,.55,120,40,.2,.6,.9,.2,.6,.05,.2,.8,(norm(cut(lp(pitch(AK,.5),4000),.4)),.7,.012)),-12.5)
save('g_cannon1',cut(mix((shot(MOS,.36,1.5,78,24,.6,.5,1.35,.35,.36,.12,.36,1.6,low=3400),1),(norm(lp(pitch(HV3,.7),1800)),.6)),1.5,.3),-11)
save('g_mortar1',cut(verb(mix((sub(210,34,.7,.4),1),(norm(lp(pitch(SG2,.34),1500)),.8),(norm(clk(.35,.4)),.25,.1)),1.2,.3,1500),1.3,.3),-12)
save('g_rocket1',cut(mix((norm(lp(pitch(SG1,.4),2400)),.7),(sweep(1.3,300,1500,260,.7,.22,1.5),.8,.02),(sub(120,34,.6,.4),.8)),1.4,.4),-12.5)
save('g_nail1',shot(PPQ,.95,.26,160,70,.07,.5,.4,.7,1.1,.02,.06,.25),-14.5)
save('g_hush1',cut(mix((norm(lp(pitch(MK,.7),1500)),1),(sub(150,60,.15,.08),.6),(norm(clk(.9,.15)),.5,.045)),.26),-17)
save('g_bow1',cut(mix((modal([92,185,277,410],.5,.3),.8),(norm(clk(.6,.2)),.7),(sweep(.4,900,3200,1200,.6,.3),.4,.02)),.6),-13.5)
save('g_harp1',cut(verb(mix((norm(lp(pitch(REV,.45),2600)),.8),(sub(130,38,.4,.25),.9),(sweep(.6,500,2200,700,.6,.25),.5,.03),(norm(clk(.4,.4)),.35,.09)),1,.25),1.1,.2),-12.5)
# エネルギー系: 実弾の低音を混ぜて、軽く聞こえないように
LB,LR,LP1,HZ,PZ,EX,ZL=G('Laser Beam 1'),G('Laser Rifle 1'),G('Laser Pistol 1'),G('HeavyZap'),G('PowerZap'),G('ElectricExplosion'),G('ZapLauncher_01')
two('g_beam',lambda i:cut(mix((norm(pitch(onset(LR if i else LP1),.75)),.7),(sub(260,46,.4,.25),.8),(norm(hp(cut(AR,.08),1800)),.35)),.75,.25),-13.5)
save('g_coil1',cut(mix((norm(pitch(onset(ZL),1.1)),.6),(shot(PPS,.8,.3,170,60,.12,.6,.6,.1),.8)),.32),-14)
save('g_mega1',cut(verb(mix((norm(pitch(onset(LB),.6)),.8),(sub(160,26,1.2,.9),1.1),(norm(lp(pitch(EX,.6),2500)),.6)),1.6,.35),2.0,.5),-11)
save('g_arc1',cut(mix((norm(pitch(onset(HZ),.9)),.8),(sub(120,60,.2,.12),.5)),.28),-15)
save('g_needle1',cut(mix((norm(hp(pitch(MK,1.2),900)),.7),(norm(clk(1.4,.12)),.6),(sub(220,90,.1,.06),.4)),.2),-17)
# 装填: 弾倉を抜く / 重い弾倉を入れる / 遊底を引く。関節のモーター音つき
def servo(t,a,b):
    n=int(t*SR);u=np.arange(n)/SR;f=np.linspace(a,b,n);p=2*np.pi*np.cumsum(f)/SR;x=np.sin(p)+.5*np.sin(2*p+.4)+.33*np.sin(3*p)+.2*np.sign(np.sin(p*.5));return norm(lp(x,2400))*np.sin(np.pi*np.arange(n)/n)**.4
IM=lambda k,r:norm(lp(pitch(onset(G('impact_punch_heavy_00%d'%k)),r),2600))
o1,i1,i2,rk=[onset(x,.18) for x in(MT('D_5')[int(1.2*SR):],MT('C_10')[int(.25*SR):],MT('D_4')[int(1.2*SR):],MT('C_2')[int(.5*SR):])]
save('r_out1',cut(verb(mix((norm(lp(pitch(o1,.5),5000)),1),(servo(.3,150,95),.16,.02),(IM(1,.5),.4,.12)),.4,.12),.65,.12),-16)
save('r_in1',cut(verb(mix((servo(.2,90,150),.14),(norm(lp(pitch(i1,.42),5200)),1,.13),(IM(0,.42),.9,.14),(sub(140,48,.25,.15),.7,.14)),.5,.14),.75,.15),-14)
save('r_in2',cut(verb(mix((servo(.2,100,160),.14),(norm(lp(pitch(i2,.45),5200)),1,.13),(IM(2,.45),.8,.14),(sub(150,50,.25,.15),.6,.14)),.5,.14),.75,.15),-14)
save('r_rack1',cut(verb(mix((norm(lp(pitch(rk,.52),6000)),1),(IM(3,.55),.5,.02),(norm(lp(pitch(bolt,.45),5200)),.8,.3),(sub(150,52,.22,.12),.7,.31)),.5,.14),.85,.15),-14)
# 剣: 録音の打ち合いを低くして、巨大な刃に
sw=load(SW);cl=[onset(sw[int(a*SR):int(b*SR)],.2) for a,b in((.1,.62),(.65,1.3),(1.33,2.03),(2.06,2.75),(2.78,3.42),(4.03,4.7),(5.85,6.25))]
def whoosh(t,a,b,c,low,pk=.42):
    return mix((sweep(t,a,b,c,.55,pk),1),(sweep(t,a*.35,b*.3,c*.3,.45,pk),low),(norm(lp(noise(t),110))*np.exp(-((np.arange(int(t*SR))/int(t*SR)-pk)/.2)**2),.5*low))
save('s_swing1',cut(whoosh(.5,260,1500,240,.9),.5,.1),-15)
save('s_swing2',cut(whoosh(.46,300,1900,280,.8,.38),.46,.1),-15)
save('s_heavy1',cut(mix((whoosh(.85,150,1000,130,1.2,.5),1),(servo(.4,70,130),.12),(sub(70,38,.5,.4),.4,.3)),.85,.15),-13.5)
save('s_light1',cut(whoosh(.3,600,3000,700,.4,.4),.3,.06),-16)
save('s_space1',cut(mix((sweep(.6,120,520,90,.8,.35),1),(norm(lp(pitch(G('Laser Beam 1'),.5),900))[:int(.6*SR)],.35),(sub(90,42,.5,.4),.6)),.65,.15),-14)
def cutfx(c,r,t,db,n,big=0):
    gr=norm(bp(noise(.35),700,3600))*np.abs(np.sin(np.arange(int(.35*SR))/SR*2*np.pi*46))**.6*10**(-3*np.arange(int(.35*SR))/SR/.32)
    L=[(norm(lp(pitch(c,r),7000)),1),(IM(big,.5),1.),(sub(150 if not big else 120,30,.5,.3+.15*big),1.),(gr,.42,.015),(modal([210*r,533*r,861*r,1290*r],t,.55+big*.35),.22)]
    if big:L.append((norm(lp(pitch(SG2,.4),1700)),.8))
    save(n,cut(verb(mix(*L),.8+big*.6,.2+.1*big,2400),t,.2),db)
cutfx(cl[0],.52,.8,-12,'s_cut1');cutfx(cl[3],.55,.8,-12,'s_cut2');cutfx(cl[5],.5,.8,-12,'s_cut3');cutfx(cl[6],.4,1.5,-10,'s_kill1',1)
save('s_clash1',cut(verb(mix((norm(lp(pitch(cl[4],.6),8000)),1),(modal([330,791,1240,1933],1.1,1.0),.45),(sub(160,60,.2,.12),.6)),1.2,.3),1.3,.3),-12)
save('s_fist1',cut(verb(mix((IM(0,.42),1),(IM(3,.6),.7,.01),(sub(140,30,.5,.3),1.2),(norm(lp(pitch(cl[1],.35),2500)),.35)),.7,.2,1800),.8,.2),-11.5)
save('s_fist2',cut(verb(mix((IM(2,.45),1),(IM(4,.6),.7,.01),(sub(150,32,.5,.3),1.2),(norm(lp(pitch(cl[2],.35),2500)),.35)),.7,.2,1800),.8,.2),-11.5)
# 被弾: 装甲に食い込む音。軽い弾と重い弾、装甲の欠片
def armor(c,r,f,t,db,n,hv=0):
    deb=np.zeros(int(.5*SR))
    for k in range(7+hv*6):
        a=int(rng.uniform(.03,.32)*SR);x=modal([rng.uniform(900,2600),rng.uniform(2600,5200)],.09,.06)*rng.uniform(.2,.7);deb[a:a+len(x)]+=x[:len(deb)-a]
    save(n,cut(verb(mix((norm(lp(pitch(c,r),5200)),.8),(IM(1+hv,.62-.15*hv),1),(sub(170-50*hv,42-12*hv,.35,.16+.14*hv),.9),(modal([f,f*2.32,f*3.9],.5,.25+.2*hv),.4),(deb,.16+.1*hv)),.5+.5*hv,.14+.08*hv,2200),t,.12),db)
armor(rack,.5,260,.42,-15,'h_arm1');armor(bolt,.55,310,.42,-15,'h_arm2');armor(slide,.45,230,.42,-15,'h_arm3');armor(cl[2],.42,170,1.1,-11,'h_big1',1);armor(cl[0],.38,150,1.1,-11,'h_big2',1)
save('h_barrier1',cut(mix((norm(pitch(onset(G('ElectroZap')),.7)),.6),(sub(300,90,.2,.12),.6),(modal([620,1410,2300],.3,.15),.3)),.35),-17)
save('h_mark1',cut(mix((norm(hp(pitch(slide,.95),900)),.8),(modal([1850,2900],.12,.08),.5),(sub(260,120,.07,.05),.5)),.14),-19)
# 足音・着地・爆発
save('m_step1',cut(verb(mix((IM(1,.36),1),(sub(92,30,.4,.2),1.3),(norm(lp(pitch(rack,.3),1500)),.4,.02),(servo(.22,120,70),.07,.08)),.5,.15,1200),.6,.15),-15)
save('m_step2',cut(verb(mix((IM(4,.34),1),(sub(86,29,.4,.2),1.3),(norm(lp(pitch(bolt,.3),1500)),.4,.02),(servo(.22,110,66),.07,.08)),.5,.15,1200),.6,.15),-15)
# 着地は雑音だけで作る。金属の録音や正弦波を混ぜると、小さいスピーカーで「コン」と高さのある音に聞こえる
def land(i):
    b=lambda t,lo,hi,t60,h=0:dec(bp(noise(t),lo,hi),t60,h)
    return cut(verb(mix((norm(b(.9,38,130,.42,.03)),1.25),(norm(b(.5,120,420,.2,.012)),.95),(norm(lp(onset(G('explosion_crunch_00%d'%(1+i*2)),.1),900)),.7),(norm(b(.3,420,1500,.11)),.34),(norm(b(.7,700,2600,.5)),.07,.05)),.6,.12,700),1.0,.3)
two('m_land',land,-12)
# 水: 飛び込む音(w_splash)と、川の中の一歩・かき分け(w_step)。水の録音に、泡立つ雑音を重ねる
WT=lambda n,a,t:load([p for p in glob.glob(Z+'**/*.wav',recursive=True) if 'Water Spell Impact %d_'%n in p][0],a,t)
two('w_splash',lambda i:cut(verb(mix((norm(lp(pitch(WT(v(i,3,5),.42,1.6),.78),6500)),1),(norm(dec(bp(noise(.8),90,500),.45,.02)),.75),(norm(dec(bp(noise(1.2),1500,6000),.9,.05)),.16,.03)),.7,.15,2600),1.5,.5),-13)
for i,(n,a) in enumerate([(5,.45),(3,.45),(2,.62)]):
    save('w_step%d'%(i+1),cut(mix((norm(hp(pitch(WT(n,a,.6),.95+.08*i),160)),1),(norm(dec(bp(noise(.35),150,700),.2,.01)),.5),(norm(dec(bp(noise(.5),1800,6500),.35,.02)),.14,.02)),.5,.28),-16)
two('b_boom',lambda i:cut(verb(mix((norm(lp(pitch(onset(G('explosion_crunch_00%d'%(2+i*2)),.1),.55),4200)),1),(norm(lp(pitch(SPR,.25),1600)),.9),(sub(90,20,1.4,1.),1.4),(norm(lp(noise(1.6),700))*10**(-3*np.arange(int(1.6*SR))/SR/1.3),.35,.05)),2.0,.35,1600),2.3,.6),-10)
