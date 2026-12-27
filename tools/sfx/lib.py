import numpy as np,subprocess,glob,os
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=44100
SRC=os.environ.get('SFX_SRC','.')+'/'   # 素材集を置いた場所
rng=np.random.default_rng(7)
def load(p,ss=0,t=None):
    c=['ffmpeg','-v','error','-ss',str(ss)]+(['-t',str(t)] if t else [])+['-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(c,capture_output=True).stdout,np.float32).astype(np.float64)
def norm(x,p=1.):m=np.abs(x).max();return x*(p/m) if m>1e-9 else x
def onset(x,th=.12,pre=.003):
    e=np.abs(x);i=np.argmax(e>th*e.max());return x[max(0,i-int(pre*SR)):]
def pitch(x,r):
    n=int(len(x)/r);return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def filt(x,k,f,o=2):return sosfilt(butter(o,np.array(f)/(SR/2),k,output='sos'),x)
lp=lambda x,f,o=2:filt(x,'low',f,o)
hp=lambda x,f,o=2:filt(x,'high',f,o)
bp=lambda x,a,b,o=2:filt(x,'band',[a,b],o)
drive=lambda x,g:np.tanh(x*g)/np.tanh(g)
def dec(x,t60,hold=0):
    t=np.arange(len(x))/SR;return x*np.where(t<hold,1,10**(-3*(t-hold)/t60))
def cut(x,t,f=.03):
    n=int(t*SR);y=np.zeros(n);m=min(n,len(x));y[:m]=x[:m];k=int(min(f,t*.5)*SR);y[-k:]*=np.linspace(1,0,k)**1.5;return y
def noise(t):return rng.standard_normal(int(t*SR))
def sub(f0,f1,t,t60,curve=5):
    n=int(t*SR);u=np.arange(n)/SR;f=f1+(f0-f1)*np.exp(-curve*u/t*2.2);return dec(np.sin(2*np.pi*np.cumsum(f)/SR),t60)
def verb(x,t60=1.2,wet=.3,lpf=2600,pre=.02,t=None):
    n=int(t60*1.1*SR);ir=dec(lp(hp(rng.standard_normal(n),120),lpf),t60);ir/=np.sqrt((ir**2).sum());ir=np.concatenate([np.zeros(int(pre*SR)),ir])
    y=fftconvolve(x,ir);y[:len(x)]+=0;return mix((x,1),(norm(y,np.abs(x).max()),wet))
def mix(*L):
    """(信号, 音量, 遅れ秒)"""
    q=[(a[0],a[1],int((a[2] if len(a)>2 else 0)*SR)) for a in L];n=max(len(x)+d for x,_,d in q);y=np.zeros(n)
    for x,g,d in q:y[d:d+len(x)]+=x*g
    return y
def sweep(t,f0,f1,f2,q=.5,pk=.45,sharp=2.2):
    """風切り: 中心の高さが f0→f1→f2 と動く雑音"""
    n=int(t*SR);u=np.arange(n)/n;f=np.where(u<pk,f0*(f1/f0)**(u/pk),f1*(f2/f1)**((u-pk)/(1-pk)));x=noise(t);y=np.zeros(n);lo=bd=0.
    g=2*np.sin(np.pi*np.minimum(f,9000)/SR)
    for i in range(n):
        lo+=g[i]*bd;h=x[i]-lo-q*bd;bd+=g[i]*h;y[i]=bd
    e=np.exp(-((u-pk)/(.5/sharp))**2);return norm(y*e)
def modal(fs,t,t60,sp=.6):
    n=int(t*SR);u=np.arange(n)/SR;y=np.zeros(n)
    for i,f in enumerate(fs):y+=np.sin(2*np.pi*f*u+rng.random()*6)*10**(-3*u/(t60/(1+i*sp*.35)))/(1+i*.35)
    return norm(y)
def loud(x):return np.sqrt((x[:int(.25*SR)]**2).mean())
OUT='sounds/'
def bal(x,mx):
    '''小さいスピーカーでも聞こえるように、低すぎる音の割合を mx までに抑え、その分を倍音で足す'''
    S=np.abs(np.fft.rfft(x))**2;f=np.fft.rfftfreq(len(x),1/SR);r=S[f<150].sum()/S.sum()
    if r<=mx:return x
    F=np.fft.rfft(x);g=np.sqrt(mx/(1-mx)*(1-r)/r);w=1/(1+(f/170)**6);low=np.fft.irfft(F*w,len(x));y=x-(1-g)*low
    har=bp(np.tanh(norm(low)*3.5),160,900);return y+har*np.abs(y).max()*.4
def save(n,x,db=-13.,br='80k'):
    x=bal(hp(x,28),.72 if n[0]=='m' else .5 if n[:2] in('g_','b_') else .4);x=drive(norm(x),1.6);g=10**(db/20)/max(loud(x),1e-6);x=x*g;m=np.abs(x).max()
    if m>.97:x=np.tanh(x/ m*1.6)/np.tanh(1.6)*.97
    x[:32]*=np.linspace(0,1,32)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',br,OUT+n+'.mp3'],input=x.astype(np.float32).tobytes(),check=True)
    S=np.abs(np.fft.rfft(x*1.))**2;f=np.fft.rfftfreq(len(x),1/SR);print(f'{n:10s} {len(x)/SR:.2f}s 重心{(S*f).sum()/S.sum():6.0f}Hz 低音<150 {S[f<150].sum()/S.sum():.2f} 音量{20*np.log10(loud(x)+1e-9):.1f} 山{np.abs(x).max():.2f} {os.path.getsize(OUT+n+".mp3")//1024}K')
FA=SRC+'buddingmonkey/freefirearmssfxlibrary/'
def P(n):return load(glob.glob(FA+'Prepared SFX/*/'+n+'P.wav')[0],0,2.5)
def MT(n):return load(glob.glob(FA+'Master Tracks/*/'+n+'.wav')[0],0,4)
Z=SRC+'zuujis-cc0/opengameart-sound-effect/150-combat-sound-effects/'
def G(s):return load([p for p in glob.glob(Z+'**/*.wav',recursive=True) if s in p][0])
SW=SRC+'pandermusubi/sound-effects-library-weapons/samples/axe-norse-sword-blade-on-blade.mp3'
