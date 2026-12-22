# The warm island, scored for real recorded instruments (VSCO 2 Community Edition, public domain). 
# python score/fetch.py, then score.py, mix.py, master.py
import json,os,sys,numpy as np,soundfile as sf
from scipy import signal
from scipy.ndimage import map_coordinates
SR=48000;DUR=45.;N=int(SR*(DUR+4));R=np.random.default_rng(11)
H=os.path.dirname(os.path.abspath(__file__));D=os.path.join(H,'samples','')
BAD={'violinsS_G2','violinsS_B2','violinsS_C4','celloS_C1','brass_F2','brass_As0'}
bank={};one={}
for q in json.load(open(os.path.join(H,'samples.json'))):
    b=q['name']
    if b in BAD:continue
    x,r=sf.read(D+b+'.wav',always_2d=True);x=x.astype('f8')
    # bring each recording to the middle first, so the seat in the orchestra is mine to choose
    x=x/np.maximum(np.sqrt((x**2).mean(0)),1e-9)*np.sqrt((x**2).mean());mid=x.mean(1,keepdims=True);x=.62*mid*np.sqrt((x**2).mean()/((mid**2).mean()+1e-12))+.38*x
    m=q.get('midi')
    if m is None:one[b]=(x,r);continue
    s=int(max(0,q['start']-.02)*r);x=x[s:];lvl=q['rms']
    bank.setdefault(q['key'],[]).append(dict(x=x/lvl,r=r,m=m+q['cents']/100,lead=min(.16,max(0,q['early']-q['start']))))
one={k:(v[0]/abs(v[0]).max(),v[1]) for k,v in one.items()}
def hold(x,r,ratio,n):
    p=np.arange(n)*ratio*r/SR;p=p[p<len(x)-3]
    return np.stack([map_coordinates(x[:,c],[p],order=3,mode='nearest') for c in(0,1)],1)
st={}
def bus(k):return st.setdefault(k,np.zeros((N,2)))
def put(k,t,y,g,pan=0.):
    i=int(round(t*SR));j=0
    if i<0:j=-i;i=0
    y=y[j:j+N-i];a=(pan+1)*np.pi/4;w=np.array([np.cos(a),np.sin(a)])*1.414
    bus(k)[i:i+len(y)]+=y*g*w
def note(k,t,m,d,g=.1,pan=0.,a=.02,rel=.35,b=None,swell=None,lp=None,pick=0,det=0.):
    """k instrument, t seconds, m midi, d seconds held; swell=(from,to) shapes the bow over the note"""
    S=sorted(bank[k],key=lambda s:abs(s['m']-m));s=S[min(pick,len(S)-1)] if pick and abs(S[min(pick,len(S)-1)]['m']-m)<6 else S[0]
    ratio=2**((m+det-s['m'])/12);L=s['lead']/ratio;n=int((d+L+rel)*SR);y=hold(s['x'],s['r'],ratio,n);n=len(y)
    e=np.ones(n);A=max(2,int(a*SR));e[:min(A,n)]=np.sin(np.linspace(0,np.pi/2,A))[:n]**2
    h=int((d+L)*SR);h=min(h,n-int(.12*SR)) if h>n-10 else h
    if h>0:e[h:]*=np.cos(np.linspace(0,np.pi/2,n-h))**2
    if swell:e*=np.interp(np.arange(n)/SR,np.linspace(0,d+L,len(swell)),swell)
    y=y*e[:,None]
    if lp:y=signal.sosfilt(signal.butter(1,lp,'low',fs=SR,output='sos'),y,axis=0)
    put(b or k,t-L+R.normal(0,.006),y,g,pan)
def hit(k,t,g,semi=0.,b='drums',d=None,pan=0.,rev=False,lp=None):
    x,r=one[k];y=hold(x,r,2**(semi/12),int(12*SR))
    if d:n=min(len(y),int(d*SR));y=y[:n]*np.minimum(1,np.linspace(6,0,n))[:,None]
    if lp:y=signal.sosfilt(signal.butter(2,lp,'low',fs=SR,output='sos'),y,axis=0)
    if rev:y=y[::-1];t=t-len(y)/SR
    put(b,t,y,g,pan)
def root(k): # the drum's own note, so it can be tuned to the harmony
    x,r=one[k];y=x[int(.08*r):int(1.6*r)].mean(1);S=abs(np.fft.rfft(y*np.hanning(len(y)),1<<19));f=np.arange(len(S))*r/(1<<19);w=(f>55)&(f<230);h=f[w][S[w].argmax()];return 69+12*np.log2(h/440)
TM={'timpani':49.45,'timpaniLow':41.5,'roll':49.0} # read from their spectra
def timp(t,m,g,k='timpani'):
    s=m-TM[k];s-=12*round(s/12) if abs(s)>7 else 0;hit(k,t,g,s)
n_=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def M(s):
    a=n_[s[0]];i=1
    while s[i] in '#b':a+=1 if s[i]=='#' else -1;i+=1
    return a+12*(int(s[i:])+1)
def chord(t,d,notes,g,swell=(1,1),soft=True,a=.25,rel=.7,lp=None):
    """bass..top spread over the string section"""
    P=[('bass',-.0+.35,1.0),('celloP' if soft else 'cello',.38,1.0),('celloP' if soft else 'cello',.25,.75),('viola',.12,.62),('violinsP' if soft else 'violins',-.35,.62),('violinsP' if soft else 'violins',-.5,.55)]
    for x,(k,p,w) in zip(notes,P):
        if x:note(k,t,M(x),d,g*w,p,a=a,rel=rel,b='strings',swell=swell,lp=lp)
def line(k,seq,g,pan,b,a=.06,rel=.28,leg=.10,dbl=None,lp=None):
    for t,m,d,v in seq:
        note(k,t,M(m),d+leg,g*v,pan,a=a,rel=rel,b=b,lp=lp,swell=(.82,1,.92) if d>.9 else None)
        if dbl:note(k,t+.012,M(m),d+leg,g*v*.7,pan+dbl,a=a*1.4,rel=rel,b=b,lp=lp,pick=1,det=.05)
def beats(t0,bt,s,v=1.):
    o=[];t=t0
    for m,n in s:
        if m:o.append((t,m,n*bt,v))
        t+=n*bt
    return o
# ---- 0  a letter falls out of the dawn
hit('shimmer',1.12,.10,0,rev=False,d=6);hit('shimmer',1.10,.11,-2,d=1.6,rev=True)
for i,m in enumerate(['D6','A5','F#5','E5','D5','A4','F#4','D4']):note('harp',.10+i*.118,M(m),2.2,.055+.006*i,-.25+.07*i,a=.003,rel=1.2)
chord(-.1,1.5,[None,None,'D3','A3','D5','A5'],.055,(.3,1),a=.5)
# ---- 1.1  the island writes itself: five bars, one letter one string of the harp
B=2.6;T0=1.1
CH=[['D2','D3','A3','F#4','A4','D5'],['B1','B2','F#3','D4','F#4','D5'],['G2','G2','D3','B3','D5','G5'],['F#2','F#2','D3','A3','A4','D5'],['G2','G2','D3','B3','B4','E5']]
for i,c in enumerate(CH):
    g=.072+.018*i
    if i<4:chord(T0+i*B,B+.15,c,g,(.75,1,.9),a=.35)
chord(T0+4*B,1.4,CH[4],.15,(.8,1));chord(T0+4*B+1.3,1.35,['A1','A2','E3','C#4','A4','E5'],.16,(.85,1.15))
bt=B/4
mel=[('F#4',1),('A4',1),('D5',2),('C#5',1.5),('B4',.5),('F#4',2),('B4',1),('D5',1),('G5',2),('F#5',1.5),('E5',.5),('D5',1),('A4',1),('B4',1),('C#5',1),('E5',2)]
q=beats(T0,bt,mel)
line('piano',q[:9],.12,-.1,'piano',a=.002,rel=.9,leg=.7)
line('violins',[x for x in q[6:]],.10,-.35,'violins',dbl=.25,lp=6500);line('flute',q[3:9],.075,.15,'flute')
line('horn',[(T0+3*B,'A3',B,.8),(T0+4*B,'B3',B/2,.9),(T0+4.5*B,'C#4',B/2,1)],.05,-.55,'horn',a=.2,rel=.5)
TYPE=[1.12,2.35,2.85,3.4,4.1,4.7,5.5,6.0,6.45,6.95,7.45,7.95,8.5,9.15,9.45,9.75,10.0,10.25,10.5,10.75,10.95,11.2,11.4,11.6,11.8,11.95,12.1,12.3,12.5,12.7,12.9,13.0,13.15,13.3,13.45,13.6,13.75,14.0]
TN=[['D4','F#4','A4','D5'],['B3','D4','F#4','B4'],['G4','B4','D5','G5'],['F#4','A4','D5','F#5'],['G4','B4','D5','G5'],['A4','C#5','E5','A5']]
for i,t in enumerate(TYPE):
    u=(t-T0+.02)/B;c=TN[5 if u>=4.5 else int(u)];m=c[[0,2,1,3][i%4]]
    note('harp',t,M(m)+(12 if t>10 and i%4==3 else 0),1.6,.10+.02*(i%3==0),[-.35,.2,-.1,.35][i%4],a=.003,rel=1.0)
for i in range(5):note('bass',T0+i*B,M(CH[i][0]),.5,.05+.012*i,.3,a=.01,rel=.4,b='low')
hit('shimmer',14.05,.16,0,d=2.6,rev=True);timp(11.5,M('G2'),.06);timp(12.8,M('A2'),.10);timp(13.45,M('A2'),.11);timp(13.77,M('A2'),.13)
# ---- 14.1  the bay in daylight: the tune in full
B2=(21.5-14.1)/3;b2=B2/4;T1=14.1
hit('deep',T1,.30,0,d=3);timp(T1,M('D2')+12,.20);hit('cymbal',T1,.10,-1,d=4)
C2=[['D2','D3','A3','F#4','A4','D5'],['G2','G2','D3','B3','D5','G5'],['E2','E3','B3','G4','B4','E5']]
for i,c in enumerate(C2[:2]):chord(T1+i*B2,B2+.12,c,.165,(1,.9,1),soft=False,a=.10,lp=5200)
chord(T1+2*B2,B2/2+.1,C2[2],.17,(.9,1.05),soft=False,a=.1,lp=5200);chord(T1+2.5*B2,B2/2+.05,['A1','A2','E3','C#4','E5','A5'],.18,(.9,1.35),soft=False,a=.1,lp=6000)
q=beats(T1,b2,[('F#5',2),('A5',1.5),('G5',.5),('G5',1),('F#5',1),('D5',1),('B4',1),('E5',1),('G5',1),('A5',1),('C#6',1)])
line('violins',q,.17,-.38,'violins',dbl=.3,lp=8000);line('viola',[(t,m[:-1]+str(int(m[-1])-1),d,v) for t,m,d,v in q],.05,.15,'strings')
line('horn',beats(T1,b2,[('A3',2),('D4',2),('B3',2),('G3',2),('B3',2),('C#4',2)]),.075,-.55,'horn',a=.08)
for i in range(24):
    c=[['D3','A3','D4','F#4','A4','F#4','D4','A3'],['G3','B3','D4','G4','B4','G4','D4','B3'],['E3','B3','E4','G4','A3','C#4','E4','A4']][i//8];note('harp',T1+i*b2/2,M(c[i%8]),1.,.075,-.2+.05*(i%8),a=.003,rel=.8)
for i in range(3):timp(T1+i*B2,M(['D3','G2','E2'][i]),.10)
# the whale, far below: a cello and a horn sliding, slowed down
def slide(k,t,m0,m1,d,g,pan,b='whale'):
    s=min(bank[k],key=lambda s:abs(s['m']-m0-7));n=int(d*SR);u=np.linspace(0,1,n);c=m0+(m1-m0)*(.5-.5*np.cos(np.pi*np.clip(u*1.25-.1,0,1)))+.12*np.sin(u*d*2*np.pi*3.1);p=np.cumsum(2**((c-s['m'])/12))*s['r']/SR;p=p[p<len(s['x'])-3]
    y=np.stack([map_coordinates(s['x'][:,j],[p],order=3) for j in(0,1)],1);e=np.sin(np.linspace(0,np.pi,len(y)))**.8;y=signal.sosfilt(signal.butter(2,1300,'low',fs=SR,output='sos'),y*e[:,None],axis=0);put(b,t,y,g,pan)
slide('cello',18.75,M('D3'),M('A3'),2.0,.085,-.1);slide('horn',20.0,M('A3'),M('E3'),1.7,.06,.2);slide('cello',24.6,M('A3'),M('D3'),1.6,.05,.1)
# ---- 21.5  it leaps: the harmony lifts out of the key and hangs
hit('roll',19.9,.10,M('A2')-TM['roll']-12*round((M('A2')-TM['roll'])/12),d=1.7);hit('shimmer',21.5,.30,1,d=2.4,rev=True)
hit('deep',21.5,.42,1,d=3);timp(21.5,M('Bb2'),.24)
chord(21.5,2.1,['Bb1','Bb2','F3','D4','F5','Bb5'],.19,(1,.7,.95),soft=False,a=.05,rel=.3)
line('violins',[(21.5,'D6',1.35,1),(22.85,'C6',.36,.9),(23.2,'Bb5',.36,.95)],.20,-.38,'violins',dbl=.3)
line('horn',[(21.5,'D4',1.0,1),(22.5,'F4',1.05,1.1)],.13,-.5,'horn',a=.05);note('horn',21.5,M('Bb3'),2.05,.10,-.6,b='horn');note('brass',21.5,M('Bb2'),2.05,.07,.45,a=.06)
for i in range(10):note('harp',21.48+i*.062,M(['Bb3','D4','F4','Bb4','D5','F5','Bb5','D6','F6','Bb6'][i]),1.6,.07,-.4+.08*i,a=.003,rel=1)
hit('roll',22.3,.22,M('A2')-TM['roll']-12*round((M('A2')-TM['roll'])/12),d=1.35)
# ---- 23.58  and comes down
X=23.58
hit('boom',X,1.15,-2,d=5);hit('deep',X,.5,-4,d=5);hit('cymbal',X,.62,-1,d=7);hit('toms',X,.25,-3);timp(X,M('D3'),.55);hit('gong',X,.10,-2,d=6)
chord(X,1.35,['D2','D3','A3','F#4','A5','D6'],.29,(1.15,.8),soft=False,a=.03,rel=.5);chord(X+1.25,1.35,['G2','G2','D3','B3','B4','D5'],.13,(1,.6),a=.25,rel=.9)
line('violins',[(X,'F#6',1.2,1.25),(X+1.2,'E6',.4,.7),(X+1.6,'D6',.9,.6)],.13,-.35,'violins',dbl=.3)
line('horn',[(X,'A4',.62,1),(X+.62,'D5',.7,.9),(X+1.32,'B4',1.1,.55)],.13,-.5,'horn',a=.03);note('horn',X,M('F#4'),1.3,.09,-.6,b='horn');note('brass',X,M('D3'),1.3,.10,.45,a=.03);note('brass',X,M('A2'),1.3,.09,.5,a=.03)
# ---- 26  the light goes: storm
chord(25.85,2.1,['D2','D2','A2','D4','F4','A4'],.12,(.4,.8,1.4),soft=False,a=.5,rel=.2,lp=3500)
for i in range(16):note('celloS',26.12+i*(27.85-26.12)/16,M('D3') if i%4 else M('D2')+12,.12,.03+.0045*i,.3,a=.003,rel=.12,b='spicc')
hit('roll',26.4,.20,M('D3')-TM['roll']-12*round((M('D3')-TM['roll'])/12),d=1.5);hit('shimmer',27.85,.32,-2,d=2.0,rev=True)
ST=[(27.85,6,['D2','D3','A3','F4'],['D3','D3','A3','D3','F3','E3']),(29.20,7,['Bb1','Bb2','F3','D4'],['Bb2','D3','F3','Bb2','D3','F3','Bb3']),(30.70,5,['G2','G2','D3','Bb3'],['G2','Bb2','D3','G3','D3']),(31.90,8,['A1','A2','E3','C#4'],['A2','C#3','E3','A3','E3','C#3','E3','G3'])]
hl=[('D4','F4'),('F4','D4'),('G4','Bb4'),('A4','C#5')]
for i,(t,n,c,o) in enumerate(ST):
    e=ST[i+1][0] if i<3 else 33.70;s=(e-t)/n;k=[1,1.08,1.12,.9][i]
    hit('boom',t,.62*k,-3,d=4);hit('deep',t+.03,.4*k,-5,d=4);timp(t,M(c[1]),.30*k);hit('stick',t,.22*k,-4)
    chord(t,e-t,c+[['A4','D5'],['Bb4','D5'],['Bb4','D5'],['A4','E5']][i],.14*k,(1.25,.65,.9) if i<3 else (1.1,.8,.55),soft=False,a=.03,rel=.2,lp=6000)
    note('brass',t,M(c[1]),min(1.1,e-t),.14*k,.45,a=.02,rel=.3);note('brass',t,M(c[2]),min(1.0,e-t),.09*k,.5,a=.02,rel=.3)
    for j in range(n*2):
        a=1. if j%4==0 else .62;f=1 if i<3 else 1-.55*j/(2*n)
        note('celloS',t+j*s/2,M(o[j//2]),.13,.105*a*k*f,.3,a=.002,rel=.12,b='spicc')
        if j%2==0:note('violinsS',t+j*s/2,M(o[j//2])+12,.13,.075*a*k*f,-.35,a=.002,rel=.12,b='spicc')
        if j in(4,6,10,12) and i<3:hit(['toms','hightom'][j%4==0],t+j*s/2,.17*k,-3,pan=.2 if j%4 else -.2)
        if j in(4,10):timp(t+j*s/2,M(c[1]),.11*k)
    h=hl[i];line('horn',[(t+.0,h[0],(e-t)*.6,1),(t+(e-t)*.6,h[1],(e-t)*.4,.95)],.145*k*(1 if i<3 else .7),-.5,'horn',a=.04)
    line('violins',[(t,h[0][:-1]+str(int(h[0][-1])+1),(e-t)*.6,1),(t+(e-t)*.6,h[1][:-1]+str(int(h[1][-1])+1),(e-t)*.4,.95)],.13*k*(1 if i<3 else .75),-.38,'violins',a=.05,dbl=.25,lp=7000)
hit('cymbal',27.85,.24,-2,d=4);hit('cymbal',30.70,.24,-2,d=4)
# ---- 33.7  the rainbow: the tune, wide and slow
hit('shimmer',33.7,.24,2,d=1.7,rev=True);hit('cymbal',33.7,.16,0,d=5);hit('deep',33.7,.34,0,d=4);timp(33.7,M('D3'),.16)
chord(33.7,1.65,['D2','D3','A3','F#4','A4','D5'],.19,(.9,1.05),soft=False,a=.12,lp=6000);chord(35.3,.85,['G2','G2','D3','B3','D5','G5'],.18,(1,1),soft=False,a=.12,lp=6000);chord(36.1,.9,['A1','A2','E3','C#4','E5','A5'],.17,(1,.8),soft=False,a=.12,lp=5500)
line('violins',[(33.7,'F#5',.8,1),(34.5,'A5',.4,1),(34.9,'D6',.42,1.05),(35.3,'B5',.8,1),(36.1,'A5',.45,.9),(36.5,'E5',.42,.8)],.175,-.38,'violins',dbl=.3,lp=8000)
line('horn',[(33.7,'D4',.8,1),(34.5,'F#4',.82,1),(35.3,'G4',.8,1),(36.1,'E4',.8,.8)],.10,-.5,'horn',a=.06)
for i in range(16):
    c=[['D4','F#4','A4','D5','F#5','A5','D6','A5'],['G4','B4','D5','G5','A4','C#5','E5','A5']][i//8];note('harp',33.7+i*.2,M(c[i%8]),1.3,.085,-.35+.09*(i%8),a=.003,rel=.9)
# ---- 36.9  evening: a cello alone
chord(36.9,1.35,['B1','B2','F#3','D4','F#4','A4'],.10,(.9,1),a=.3);chord(38.15,1.3,['G2','G2','D3','B3','D4','A4'],.095,(1,.8),a=.3,rel=1)
line('cello',[(36.9,'D4',.62,1),(37.52,'C#4',.32,.9),(37.84,'B3',.34,.9),(38.18,'A3',.5,.95),(38.68,'B3',.6,.85)],.105,.18,'solo',a=.05,rel=.45,leg=.06,lp=5200)
# ---- 39.3  lanterns
B4=1.65;chord(39.3,B4+.1,['D2','D3','A3','F#4','A4','D5'],.095,(.8,1),a=.3);chord(39.3+B4,B4+.1,['G2','G2','D3','B3','D5','G5'],.09,(1,.9),a=.3);chord(42.6,1.6,['A1','A2','E3','D4','E4','A4'],.075,(1,.7),a=.35,rel=.8);chord(44.1,.6,['D2','D3','A3','F#4','A4','D5'],.06,(1,.6),a=.3,rel=.5)
for i,(t,m,g) in enumerate([(39.3,'F#5',1),(39.71,'A5',.9),(40.12,'D6',1),(40.95,'C#6',.9),(41.36,'B5',.85),(41.77,'G5',.8),(42.6,'E5',.8),(43.1,'A5',.7)]):
    note('harp',t,M(m),2,.13*g,-.15,a=.003,rel=1.4);note('piano',t,M(m)-12,2,.085*g,.1,a=.002,rel=1.4);note('bell',t+.01,M(m)+12,2.4,.022*g,.3,a=.002,rel=1.5)
for i in range(16):
    c=[['D4','A4','D5','F#5','A4','D5','F#5','A5'],['G4','B4','D5','G5','B4','D5','G5','B5']][i//8];note('harp',39.3+i*B4/8,M(c[i%8]),1.4,.042,.1+.05*(i%8),a=.003,rel=1)
line('cello',[(40.95,'D4',.82,.8),(41.77,'B3',.8,.7),(42.6,'A3',1.4,.65)],.07,.18,'solo',a=.12,rel=.7,lp=4500)
for i,m in enumerate(['F#6','D6','A5','F#5','D5']):note('harp',44.12+i*.13,M(m),1.6,.055,-.3+.08*i,a=.003,rel=.8)
np.savez(os.path.join(H,'stems.npz'),**{k:v.astype('f4') for k,v in st.items()});print('stems',list(st),{k:round(float(20*np.log10(np.sqrt((v[:int(45*SR)]**2).mean())+1e-9)),1) for k,v in st.items()})
