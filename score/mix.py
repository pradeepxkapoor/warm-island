# Nature sounds, hall and final balance: python score/mix.py -> score/mix.wav
import os,numpy as np,soundfile as sf
from scipy import signal
H=os.path.dirname(os.path.abspath(__file__));SR=48000;Z=dict(np.load(os.path.join(H,'stems.npz')));N=len(next(iter(Z.values())));T=np.arange(N)/SR;R=np.random.default_rng(5)
f=lambda kind,hz,x,o=2:signal.sosfilt(signal.butter(o,hz,kind,fs=SR,output='sos'),x,axis=0)
def env(*p):return np.interp(T,[a for a,_ in p],[b for _,b in p])
def noise(tilt):
    S=np.fft.rfft(R.normal(size=(N,2)),axis=0);h=np.fft.rfftfreq(N,1/SR);S*=(1/np.maximum(h,30)**tilt)[:,None];y=np.fft.irfft(S,N,axis=0);return y/y.std()
# sea: separate waves, each rising, breaking and drawing back
deep=f('high',45,f('low',420,noise(.9)));foam=f('high',700,f('low',5200,noise(.75)));sea=np.zeros((N,2))
t=-3.
while t<48:
    d=R.uniform(3.6,5.4);p=R.uniform(.3,.7);u=(T-t)/d;w=np.where((u>0)&(u<1),np.where(u<.38,(np.clip(u,0,1)/.38)**2.2,((1-np.clip(u,0,1))/.62)**1.6),0);v=np.where((u>.26)&(u<1),np.clip((u-.26)/.14,0,1)*np.clip((1-u)/.6,0,1)**2.2,0)
    pan=np.array([1-p,p])*1.5;sea+=(deep*w[:,None]*.7+foam*v[:,None]*.32)*pan*R.uniform(.7,1.);t+=R.uniform(1.9,2.9)
sea*=env((0,.15),(14,.12),(16,.17),(21,.15),(25,.15),(27.5,.16),(32,.16),(35,.13),(40,.11),(44.4,.12),(45,.10))[:,None]
def splash(t,g,size,pan=0.):
    n=int(size*2.2*SR);u=np.arange(n)/SR;b=R.normal(size=(n,2));body=f('low',650,b)*np.exp(-u/(.30*size))[:,None]*2.4;spray=f('high',900,f('low',6500,b,1))*(np.exp(-u/(.42*size))*(1-np.exp(-u/.03)))[:,None]*.55
    y=body+spray # drops falling back
    for _ in range(int(130*size)):
        i=int(R.uniform(.12,1.7)*size*SR);m=int(.012*SR)
        if i+m<n:k=np.exp(-np.arange(m)/SR/R.uniform(.0015,.004));y[i:i+m]+=(f('low',R.uniform(1800,5000),R.normal(size=m))*k)[:,None]*R.uniform(.1,.6)*np.array([R.uniform(.4,1),R.uniform(.4,1)])
    y*=np.minimum(1,u/.006)[:,None];i=int(t*SR);W[i:i+n]+=y[:N-i]*g*np.array([1-pan,1+pan])
W=np.zeros((N,2));splash(1.10,.10,.45)
for a,g in [(2.35,.03),(4.1,.03),(5.5,.045),(9.15,.03),(10.25,.03),(12.1,.03),(13.0,.03)]:splash(a,g,.45,R.uniform(-.4,.4))
splash(21.62,.14,1.0,-.1);splash(23.58,.40,1.9,0);splash(23.85,.18,1.6,.2);splash(25.45,.15,.8,.1)
for a in(28.7,30.15,31.45):splash(a,.10,1.3,R.uniform(-.4,.4))
# rain: drops, not hiss
rain=np.zeros((N,2));re=env((27.2,0),(28.7,1),(32.2,1),(34.8,0));m=int(.02*SR);kern=[f('high',500,f('low',R.uniform(2200,6500),R.normal(size=m)))*np.exp(-np.arange(m)/SR/R.uniform(.0012,.005)) for _ in range(48)]
for _ in range(26000):
    i=int(R.uniform(27.2,34.8)*SR)
    if R.random()<re[i]:q=R.random();rain[i:i+m]+=kern[R.integers(48)][:,None]*(.02+.16*R.random()**6)*np.array([1-q,q])*1.6
rain+=f('high',250,f('low',2600,noise(.7)))*re[:,None]*.022;rain=f('low',7000,rain,1)*.85
wind=f('high',90,f('low',520,noise(.8)))*(env((25.5,0),(27.8,.045),(31.8,.040),(34,0))*(.75+.25*np.sin(T*1.7)*np.sin(T*.63+1)))[:,None]
# thunder rolls after each flash
th=np.zeros((N,2));base=f('low',150,noise(1.0));crack=f('high',120,f('low',1500,noise(.8)))
for a,g in [(27.85,1.),(29.2,1.1),(30.7,1.),(31.9,.7)]:
    u=T-a-.05;e=np.where(u>0,(1-np.exp(-np.maximum(u,0)/.03))*np.exp(-np.maximum(u,0)/.75),0)
    for q in range(4):c=u-.25-.3*q-R.uniform(0,.12);e+=np.where(c>0,(1-np.exp(-np.maximum(c,0)/.06))*np.exp(-np.maximum(c,0)/.4),0)*(.7-.14*q)
    th+=(base*e[:,None]*.16+crack*np.where(u>0,np.exp(-np.maximum(u,0)/.16)*(1-np.exp(-np.maximum(u,0)/.006)),0)[:,None]*.10)*g
# hall: early reflections, then a dark natural tail
n=int(3.0*SR);u=np.arange(n)/SR;ir=np.zeros((n,2))
for lo,hi,rt in((90,400,2.5),(400,1500,2.2),(1500,4000,1.5),(4000,9000,.8)):ir+=f('high',lo,f('low',hi,R.normal(size=(n,2))))*(10**(-3*u/rt)*np.clip((u-.018)/.05,0,1))[:,None]
ir/=np.sqrt((ir**2).sum(0))
for d,g in((.013,.25),(.021,.2),(.031,.16),(.043,.12)):
    ir[int(d*SR),0]+=g;ir[int((d+.004)*SR),1]+=g
hall=lambda x:np.stack([signal.fftconvolve(x[:,c],ir[:,c])[:N] for c in(0,1)],1)
G=dict(strings=.46,violins=1.3,flute=1.9,horn=1.15,brass=1.0,spicc=2.1,solo=3.0,piano=1.35,harp=1.2,bell=1.8,low=.8,drums=1.9,whale=2.2)
W_=dict(strings=.30,violins=.36,flute=.45,horn=.45,brass=.40,spicc=.24,solo=.40,piano=.38,harp=.38,bell=.5,low=.15,drums=.26,whale=.8)
mus=sum(f('high',32 if k in('drums','low','strings') else 90,Z[k])*G[k] for k in Z);wet=sum(Z[k]*G[k]*W_[k] for k in Z)
mus=mus+hall(f('high',110,wet))
nat=sea+W+rain+wind+th;nat=nat+hall(f('high',200,(W+th)*.25))
x=mus+nat*1.35;x=x[:45*SR]
lo=f('low',140,x);x=x-lo+lo.mean(1,keepdims=True);mid=x.mean(1,keepdims=True);x=mid*1.08+(x-mid)*.74
fade=np.interp(T[:45*SR],[0,.03,44.45,45],[0,1,1,0]);x=x*(fade**1.5)[:,None]
sf.write(os.path.join(H,'raw.wav'),x/abs(x).max()*.9,SR,subtype='FLOAT')
db=lambda y:[int(round(20*np.log10(np.sqrt((y[i*SR:(i+1)*SR]**2).mean())+1e-9))) for i in range(45)]
print('music',db(mus));print('nature',db(nat));print('peak',abs(x).max().round(2),'at',round(abs(x).max(1).argmax()/SR,2))
