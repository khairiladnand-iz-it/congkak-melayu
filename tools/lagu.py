"""LAMA (0.9.29): lagu semasa datang daripada ElevenLabs; menjalankan skrip ini menimpanya.
Jana muzik latar permainan -> src/assets/muzik/{senja,riang,wira}.mp3 + lagu.json
  python3 tools/lagu.py        (perlu numpy, scipy, ffmpeg)
Lagu asal, disintesis: gambus = tali Karplus-Strong, seruling/tali gesek = satu garis nada berterusan,
kulintang/gong/rebana = mod bertala. Ekor gema dilipat ke permulaan, dan fail diberi sedikit lebihan di
kedua-dua hujung, jadi gelung [MULA, MULA+T] tidak bersambung walaupun MP3 menambah senyap di depan.
Paras: -18 LUFS dengan gandaan TETAP (penormal dinamik akan merosakkan sambungan gelung)."""
import json, os, re, subprocess
import numpy as np
DIR=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'src','assets','muzik');MULA=.15;INFO={}
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR=44100; R=np.random.default_rng(7)
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def m(s):
    if s is None or isinstance(s,(int,float)): return s
    k=N[s[0]];i=1
    if s[1]=='#':k+=1;i=2
    elif s[1]=='b':k-=1;i=2
    return k+12*(int(s[i:])+1)
hz=lambda n:440*2**((n-69)/12)
def filt(x,kind,f,o=2): return sosfilt(butter(o,np.array(f)/(SR/2),kind,output='sos'),x)
def pluck(f,d,v=1,cerah=.5,redam=.996,badan=(210,430)):
    """tali dipetik (Karplus-Strong) dengan resonans badan kayu"""
    n=int(d*SR);P=SR/f-1;k=int(P);fr=P-k;L=int(SR/f)+2
    ex=np.zeros(n);b=R.uniform(-1,1,L);b=lfilter([cerah],[1,cerah-1],b);p=max(1,int(L*.18));b=b-np.roll(b,p);ex[:L]=b*np.hanning(L*2)[L:]**.15
    h=np.convolve([.09,.82,.09],[1-fr,fr])*redam**(220/max(f,110)*.5+.5)
    a=np.zeros(k+4);a[0]=1;a[k:k+4]-=h
    y=lfilter([1],a,ex)
    y=y+sum(.5*filt(y,'bandpass',[c*.88,c*1.13],1) for c in badan)
    y*=np.minimum(1,np.arange(n)/60);e=int(.05*SR);y[-e:]*=np.linspace(1,0,e)
    return v*y/(np.abs(y).max()+1e-9)
def loceng(f,v=1,d=2.2,keras=.5):
    """kulintang / canang: logam bertala, dipalu kayu berbalut"""
    t=np.arange(int(d*SR))/SR;y=0
    for r,a,q in[(1,1,1),(2.0,.32,.7),(2.93,.26*keras*2,.38),(4.1,.12*keras*2,.22),(5.6,.06*keras*2,.12)]:
        if f*r<16000:y=y+a*np.sin(2*np.pi*f*r*t+R.uniform(0,6))*np.exp(-t/(d*.24*q))
    y[:900]+=filt(R.normal(0,1,900),'lowpass',2600)*np.exp(-np.arange(900)/160)*.35*keras
    return v*.6*y*np.minimum(1,t/.002)
def rebana(j,v=1):
    f,d,sl={'dum':(82,.42,.12),'tung':(165,.26,.2),'pak':(240,.1,1.),'tik':(420,.05,.6),'besar':(54,.95,.18)}[j]
    t=np.arange(int(d*3*SR))/SR;y=0
    for r,a in[(1,1),(1.59,.5),(2.14,.3),(2.65,.2)]:
        y=y+a*np.sin(2*np.pi*f*r*(t+.012*(1-np.exp(-t/.03))*1.6))*np.exp(-t/(d*.42/r**.7))
    y*=.35 if j in('pak','tik') else 1
    n=filt(R.normal(0,1,len(t)),'bandpass',[700 if j!='tik' else 3000,3800 if j!='tik' else 8000])
    y=y+n*np.exp(-t/(.018 if j!='pak' else .03))*sl*1.1
    return v*y*np.minimum(1,t/.0012)*.6
def gong(f,v=1,d=6):
    t=np.arange(int(d*SR))/SR;y=0
    for r,a,q in[(1,1,1),(1.007,.6,1),(2.02,.4,.6),(2.71,.22,.4),(3.9,.1,.25)]:y=y+a*np.sin(2*np.pi*f*r*t)*np.exp(-t/(d*.25*q))
    return v*.5*y*np.minimum(1,t/.02)
def garis(nota,bpm,jenis,v=1,total=None):
    """satu suara berterusan (seruling / tali gesek): nada mengalir, tiada not terputus"""
    B=60/bpm;n=int(total*SR);f=np.zeros(n);g=np.zeros(n);last=None;t=0
    for p,b in nota:
        a,z=int(t*B*SR),min(n,int((t+b)*B*SR));t+=b
        if p is None:continue
        q=m(p);f[a:z]=q;L=z-a;at=min(L//2,int((.055 if jenis=='suling' else .14)*SR));rl=min(L//3,int(.09*SR))
        e=np.ones(L);e[:at]=np.sin(np.linspace(.25 if last and last==a else 0,1,at)*np.pi/2);e[-rl:]*=np.linspace(1,.25,rl);e*=1-.18*np.linspace(0,1,L)
        g[a:z]=e;last=z
    i=np.where(f>0)[0]
    if not len(i):return np.zeros(n)
    f=np.interp(np.arange(n),i,f[i]) if len(i)<n else f
    al=1-np.exp(-1/(SR*.018));f=lfilter([al],[1,al-1],f,zi=[f[0]*(1-al)])[0]
    g=lfilter([al],[1,al-1],g)
    tt=np.arange(n)/SR;long=lfilter([1/(SR*.25)],[1,1/(SR*.25)-1],(g>.5).astype(float))
    vib=np.sin(2*np.pi*(5.1*tt+.3*np.sin(tt*.7)))*np.clip(long-.45,0,1)*(.42 if jenis=='suling' else .3)
    F=440*2**((f+vib-69)/12);ph=2*np.pi*np.cumsum(F)/SR
    if jenis=='suling':
        y=np.sin(ph)+.30*g*np.sin(2*ph)+.13*g*np.sin(3*ph)+.03*np.sin(4*ph)
        w=R.normal(0,1,n);nf=filt(w,'bandpass',[900,5200],1);y=y+nf*.055
        y=filt(y,'lowpass',5200,1)
    else:
        y=0
        for dt in(-.09,-.04,0,.05,.1):
            p2=2*np.pi*np.cumsum(F*2**(dt/12))/SR+R.uniform(0,6)
            for h in range(1,13):y=y+np.sin(h*p2)/h**1.35*np.where(F*h<9000,1,0)
        y=filt(y,'lowpass',2600,1)*.3
    return v*y*g*.5
def pad(akord,d,v=1,lp=1300):
    n=int((d+.9)*SR);t=np.arange(n)/SR;out=np.zeros((n,2))
    for q in akord:
        for c,dt in[(0,-.07),(1,.07),(0,.03),(1,-.03)]:
            f=hz(q+dt);ph=2*np.pi*f*t+R.uniform(0,6);y=sum(np.sin(h*ph)/h**1.5 for h in range(1,9) if h*f<6000);out[:,c]+=y
    out=np.stack([filt(out[:,c],'lowpass',lp,1) for c in(0,1)],1)
    e=np.minimum(1,t/.7)*np.minimum(1,(n/SR-t)/.9);return v*.1*out*e[:,None]
class Mix:
    def __init__(s,bpm,bar,ekor=4):s.B=60/bpm;s.bpm=bpm;s.T=bar*4*s.B;s.n=int(s.T*SR);s.k=np.zeros((s.n+ekor*SR*2,2));s.w=np.zeros_like(s.k)
    def add(s,y,beat,pan=0,basah=.25,g=1,goyang=.006):
        a=max(0,int((beat*s.B+(R.normal(0,goyang) if beat>0 else 0))*SR))
        if y.ndim==1:th=(pan+1)*np.pi/4;y=np.stack([y*np.cos(th),y*np.sin(th)],1)*1.2
        z=min(len(s.k),a+len(y));y=y[:z-a]*g;s.k[a:z]+=y;s.w[a:z]+=y*basah
    def siap(s,nama,ruang=2.0,kbps=64,lufs=-18):
        L=int(ruang*1.3*SR);t=np.arange(L)/SR;ir=np.stack([filt(R.normal(0,1,L),'lowpass',5200,1)*np.exp(-t*6.9/ruang)*np.minimum(1,t/.012) for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
        w=np.stack([fftconvolve(filt(s.w[:,c],'highpass',180,1),ir[:,c]) for c in(0,1)],1)
        y=np.zeros((len(w),2));y[:len(s.k)]+=s.k;y+=w*1.1
        o=y[:s.n].copy();r=y[s.n:];          # ekor dilipat ke permulaan: gelung tanpa sambungan
        q=min(len(r),s.n);o[:q]+=r[:q]
        o=np.stack([filt(o[:,c],'highpass',32,1) for c in(0,1)],1);o/=np.abs(o).max();o=np.tanh(o*1.5)/np.tanh(1.5)*.89
        d=np.concatenate([o[-int(MULA*SR):],o,o[:int(.35*SR)]]);t='/tmp/_lagu.wav';wavfile.write(t,SR,d.astype(np.float32))
        q=subprocess.run(['ffmpeg','-hide_banner','-i',t,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
        g=10**((lufs-float(re.findall(r'I:\s+(-?[\d.]+) LUFS',q)[-1]))/20);assert np.abs(d).max()*g<.98,'puncak terlalu tinggi'
        wavfile.write(t,SR,(d*g).astype(np.float32));f=os.path.join(DIR,nama+'.mp3')
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',t,'-ar','32000' if kbps<80 else '44100','-b:a',f'{kbps}k','-map_metadata','-1',f],check=True)
        INFO[nama]=round(s.n/SR,6);print(nama,round(s.T,1),'s gelung',os.path.getsize(f)//1024,'KB')
def A():
    """Senja di Kampung: tenang, mesra; gambus, suling, kulintang lembut"""
    X=Mix(74,16);C=[('D3','A3','D4','F#4'),('C#3','A3','C#4','E4'),('B2','F#3','B3','D4'),('G2','D3','B3','D4'),('D3','A3','D4','F#4'),('G2','D3','G3','B3'),('A2','E3','A3','C#4'),('D3','A3','D4','F#4'),
      ('B2','F#3','B3','D4'),('F#2','C#3','A3','C#4'),('G2','D3','G3','B3'),('D3','A3','D4','F#4'),('G2','D3','B3','D4'),('A2','E3','A3','C#4'),('B2','F#3','B3','D4'),('A2','E3','A3','C#4')]
    pola=[0,1,2,3,2,1,2,3]
    for b,c in enumerate(C):
        for i,k in enumerate(pola):X.add(pluck(hz(m(c[k])),2.6,.30 if i%4 else .40,.42),b*4+i*.5,-.22+.1*k,.28)
        X.add(pluck(hz(m(c[0])),3.2,.34,.22,.998),b*4,0,.12)
        X.add(pad([m(c[1]),m(c[2]),m(c[3])],4*X.B,.3,1100),b*4,0,.4,goyang=0)
        if b>=4:
            X.add(rebana('dum',.24),b*4,0,.2);X.add(rebana('tung',.10),b*4+1.5,.2,.25);X.add(rebana('pak',.085),b*4+2,.15,.3);X.add(rebana('dum',.14),b*4+2.5,0,.2);X.add(rebana('tung',.08),b*4+3.5,.2,.25)
    X.add(gong(73.4,.35),0,0,.3);X.add(gong(73.4,.25),32,0,.3)
    for bt,p in[(1,'A5'),(2.5,'F#5'),(5,'E5'),(6.5,'A5'),(9,'D5'),(10.5,'F#5'),(13,'B5'),(14.5,'A5')]+[(48+x,p) for x,p in[(0,'B5'),(1,'A5'),(1.5,'G5'),(2,'D5'),(4,'A5'),(5,'G5'),(5.5,'E5'),(6,'C#5'),(8,'F#5'),(9,'E5'),(9.5,'D5'),(10,'B4'),(12,'C#5'),(13,'E5'),(14,'A5')]]:X.add(loceng(hz(m(p)),.20,2.6,.25),bt,.35,.5)
    S=[(None,16),('A4',1.5),('B4',.5),('A4',1),('F#4',1),('G4',1),('A4',.5),('B4',.5),('D5',2),('C#5',1),('B4',.5),('A4',.5),('E4',2),('F#4',1),('E4',.5),('F#4',.5),('D4',1.5),(None,.5),
       ('F#5',1.5),('E5',.5),('D5',1),('B4',1),('C#5',1),('D5',.5),('C#5',.5),('A4',2),('B4',1),('D5',1),('E5',.5),('D5',.5),('B4',1),('A4',3),(None,1),(None,16)]
    X.add(garis([(p if p is None else m(p)+0,b) for p,b in S],74,'suling',.42,X.T),0,.08,.42,goyang=0)
    X.siap('senja',2.2)
def Bb():
    """Riang Gelanggang: rancak, ceria; kulintang bersahutan, gambus, kompang"""
    X=Mix(112,16);C=[('G','B','D'),('G','B','D'),('C','E','G'),('G','B','D'),('E','G','B'),('C','E','G'),('D','F#','A'),('G','B','D')]*2
    ak={'G':'G2','C':'C3','E':'E2','D':'D3'}
    ost=['G4','D5','B4','D5','E5','D5','B4','A4'];osc={'C':['G4','E5','C5','E5','G5','E5','C5','D5'],'E':['G4','E5','B4','E5','G5','E5','B4','D5'],'D':['A4','D5','F#4','D5','E5','D5','A4','F#4'],'G':ost}
    for b,c in enumerate(C):
        r=ak[c[0]];X.add(pluck(hz(m(r)),1.2,.46,.25,.992),b*4,0,.1);X.add(pluck(hz(m(r)),.8,.34,.25,.99),b*4+1.5,0,.1);X.add(pluck(hz(m(r)+7),.9,.38,.25,.99),b*4+2.5,0,.1)
        for h in(1,2,3,3.5):
            for k,q in enumerate(c):X.add(pluck(hz(m(q+('4' if q in'CDEF#' else '3'))),.5,.17,.5,.975),b*4+h+k*.012,-.3,.2,goyang=.003)
        for i in range(8):
            X.add(loceng(hz(m(osc[c[0]][i])),.17 if i%2 else .24,1.1,.45),b*4+i*.5,.38 if i%2 else -.38,.25,goyang=.004)
        for t,j,v in[(0,'dum',.42),(.75,'pak',.12),(1,'pak',.24),(1.5,'dum',.26),(2,'tung',.16),(2.5,'dum',.32),(3,'pak',.26),(3.5,'tung',.16),(3.75,'pak',.12)]:X.add(rebana(j,v),b*4+t,.12 if j=='pak' else 0,.16,goyang=.004)
        for i in range(8):X.add(rebana('tik',.05 if i%2 else .03),b*4+i*.5,-.5,.15,goyang=.004)
        if b%4==3:
            for i in range(4):X.add(rebana('tung',.12+.05*i),b*4+3+i*.25,-.1+.1*i,.2,goyang=.003)
    X.add(gong(98,.3,4),0,0,.25);X.add(gong(98,.3,4),32,0,.25)
    L=[('D5',.75),('E5',.25),('G5',1),('E5',.5),('D5',.5),('B4',1),('D5',.5),('B4',.5),('A4',.5),('B4',.5),('G4',2),('C5',.75),('D5',.25),('E5',1),('G5',.5),('E5',.5),('C5',1),('D5',1),('B4',.5),('A4',.5),('G4',1.5),(None,.5),
       ('E5',.75),('D5',.25),('B4',1),('G4',.5),('B4',.5),('E5',1),('G5',1),('E5',.5),('D5',.5),('C5',1),('E5',1),('D5',.5),('E5',.5),('F#5',1),('A5',1),('F#5',.5),('D5',.5),('G5',3),(None,1)]
    t=0
    for p,d in L:
        if p:X.add(pluck(hz(m(p)),1.3,.5,.6,.99,(300,620)),t,.1,.25);
        t+=d
    X.add(garis([(None,32)]+[(None if p is None else m(p),d) for p,d in L],112,'suling',.36,X.T),0,.15,.35,goyang=0)
    t=32
    for p,d in L:
        if p:X.add(pluck(hz(m(p)-12),1.0,.26,.5,.985),t,-.15,.22)
        t+=d
    X.siap('riang',1.3,80)
def Cc():
    """Wira Nusantara: epik, sinematik; tali gesek, gendang besar, suling"""
    X=Mix(90,16);C=[('D3','A3','D4','F4'),('Bb2','F3','D4','F4'),('F2','C3','A3','C4'),('C3','G3','C4','E4'),('D3','A3','D4','F4'),('G2','D3','Bb3','D4'),('A2','E3','A3','C#4'),('D3','A3','D4','F4'),
      ('Bb2','F3','D4','F4'),('C3','G3','C4','E4'),('D3','A3','D4','F4'),('F2','C3','A3','C4'),('Bb2','F3','D4','F4'),('G2','D3','Bb3','D4'),('A2','E3','A3','C#4'),('A2','E3','A3','C#4')]
    for b,c in enumerate(C):
        q=[m(x) for x in c];X.add(pad(q,4*X.B,.62 if b>=8 else .45,1700 if b>=8 else 1000),b*4,0,.4,goyang=0)
        X.add(garis([(q[0]-12 if q[0]>43 else q[0],4)],90,'gesek',.3,4*X.B),b*4,0,.15,goyang=0)
        if b>=2:
            for i,k in enumerate([1,2,3,2,1,2,3,2]):
                X.add(pluck(hz(q[k]),.9,.24 if i%4==0 else .16,.4,.985),b*4+i*.5,-.35,.3)
        if b>=4:
            for t,j,v in[(0,'besar',.75),(1.5,'besar',.4),(2,'tung',.2),(2.5,'besar',.55),(3,'pak',.18),(3.5,'tung',.16)]:X.add(rebana(j,v),b*4+t,0,.3)
        if b>=8:
            for t,v in[(.5,.1),(1,.2),(1.75,.1),(2.25,.1),(3,.22),(3.75,.12)]:X.add(rebana('pak',v),b*4+t,.3,.3)
        if b in(7,15):
            for i in range(8):X.add(rebana('besar',.25+.07*i),b*4+2+i*.25,-.3+.08*i,.3)
    for b in(0,4,8,12):X.add(gong(73.4,.6,7),b*4,0,.4)
    S=[(None,8),('A4',1),('C5',1),('F5',2),('E5',1.5),('D5',.5),('C5',2),('D5',1.5),('E5',.5),('F5',1),('A5',1),('G5',1.5),('F5',.5),('D5',2),('E5',1),('C#5',1),('A4',2),('D5',3),(None,1)]
    X.add(garis([(None if p is None else m(p),d) for p,d in S]+[(None,32)],90,'suling',.42,X.T),0,.1,.5,goyang=0)
    V=[(None,32),('F5',2),('D5',1),('F5',1),('G5',2),('E5',1),('C5',1),('A5',3),('G5',1),('F5',2),('C5',2),('D5',1.5),('F5',.5),('Bb5',2),('A5',1),('G5',1),('D5',2),('C#5',2),('E5',2),('A5',2),('E5',1),(None,1)]
    X.add(garis([(None if p is None else m(p),d) for p,d in V],90,'gesek',.72,X.T),0,-.12,.45,goyang=0);X.add(garis([(None if p is None else m(p)-12,d) for p,d in V],90,'gesek',.5,X.T),0,.2,.4,goyang=0)
    X.add(garis([(None if p is None else m(p),d) for p,d in V],90,'suling',.2,X.T),0,.1,.5,goyang=0)
    X.siap('wira',2.8)
A();Bb();Cc()
json.dump({'mula':MULA,'T':INFO},open(os.path.join(DIR,'lagu.json'),'w'))
