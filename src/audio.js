// All synthesised, shaped for a small warm room. Each family has its own voice; pitch comes from the letter.
// The engine runs on any audio context, so a test can render exactly what people hear.
const SCALE=[0,2,4,7,9,12,14,16,19,21];
export function engine(ac,seed=7){
  let s0=seed;const rnd=()=>(s0=(s0*16807)%2147483647)/2147483647;
  const G=v=>{const g=ac.createGain();g.gain.value=v;return g},F=(type,f,q=.7)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b};
  const out=G(1),bus=G(.62),warm=F('lowpass',5200,.5),dip=F('peaking',3000,.8),low=F('highpass',45,.6),comp=ac.createDynamicsCompressor();dip.gain.value=-4;comp.threshold.value=-20;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.22;comp.knee.value=12;
  bus.connect(low).connect(warm).connect(dip).connect(comp).connect(out).connect(ac.destination);
  const rev=ac.createConvolver(),n=ac.sampleRate*1.7|0,ir=ac.createBuffer(2,n,ac.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);let y=0;for(let i=0;i<n;i++){const t=i/n;y+=((rnd()*2-1)-y)*(.42-.3*t);d[i]=y*Math.pow(1-t,3)*Math.min(1,i/300)}}rev.buffer=ir;rev.connect(G(.5)).connect(bus);
  const L=ac.sampleRate*4|0,nb=ac.createBuffer(1,L,ac.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<L;i++)nd[i]=rnd()*2-1;for(let i=0;i<4000;i++){const t=i/4000;nd[i]=nd[i]*Math.sqrt(t)+nd[L-4000+i]*Math.sqrt(1-t)}
  const loop=()=>{const s=ac.createBufferSource();s.buffer=nb;s.loop=true;s.loopEnd=(L-4000)/ac.sampleRate;return s};
  // the sea: two slow swells that never line up; the wind sits above it and follows the typing
  const sea=G(0),wind=G(0);{const a=loop(),f=F('lowpass',340,.4);a.connect(f).connect(sea).connect(bus);a.start(0);for(const [r,d] of [[.083,.011],[.131,.007]]){const o=ac.createOscillator(),g=G(d);o.frequency.value=r;o.connect(g).connect(sea.gain);o.start(0)}sea.gain.setValueAtTime(0,0);sea.gain.linearRampToValueAtTime(.034,2.5);const b=loop(),h=F('bandpass',430,.7);b.connect(h).connect(wind).connect(bus);b.start(0,1.3)}
  const env=(t,g,a,d)=>{const v=G(0);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+a);v.gain.setTargetAtTime(0,t+a,d/5);return v};
  const send=(v,w)=>{v.connect(bus);if(w){const s=G(w);v.connect(s).connect(rev)}};
  function tone(f,{type='sine',g=.2,a=.006,d=.5,at=0,to,wet=.35}={}){const t=ac.currentTime+at,o=ac.createOscillator(),v=env(t,g,a,d);o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d*.6);o.connect(v);send(v,wet);o.start(t);o.stop(t+a+d*1.7)}
  function hush(f,{g=.1,a=.015,d=.3,q=.7,to,at=0,type='bandpass',wet=.3}={}){const t=ac.currentTime+at,s=loop(),b=F(type,f,q),v=env(t,g,a,d);if(to){b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+a+d)}s.connect(b).connect(v);send(v,wet);s.start(t,rnd()*3);s.stop(t+a+d*1.7)}
  const hz=(c,o=0)=>196*Math.pow(2,(SCALE[c%10]+o)/12);
  const splash=(k=1)=>{hush(420,{g:.10*k,a:.02,d:.26,to:950});hush(1500,{g:.022*k,a:.012,d:.16,at:.05,to:900})};
  function play(kind,c=0,big){
    const k=big?1.35:1,o=big?-12:0;
    if(['living','stone','wood','lamp','fire'].includes(kind)){splash(k);tone(big?52:68,{g:.10*k,a:.012,d:.22,to:big?40:50,wet:.1})}
    if(kind==='living'){tone(hz(c,12+o),{g:.13,d:.75});tone(hz(c,24+o),{g:.026,d:.4,at:.04});tone(hz(c,19+o),{g:.02,d:.5,at:.09})}
    else if(kind==='stone'){tone(hz(c,-12+o),{g:.19,d:.28,to:hz(c,-15+o),wet:.2});hush(300,{g:.10,a:.004,d:.09,q:1.4})}
    else if(kind==='wood'){tone(hz(c,o),{type:'triangle',g:.13,a:.004,d:.17,wet:.3});tone(hz(c,12+o),{g:.05,a:.004,d:.08,wet:.2});hush(820,{g:.05,a:.003,d:.05,q:2})}
    else if(kind==='lamp'){tone(hz(c,24+o),{g:.062,d:1.5,wet:.6});tone(hz(c,24+o)*2.02,{g:.012,d:.8,wet:.6});tone(hz(c,12+o),{g:.045,d:1.2,wet:.5})}
    else if(kind==='fire'){tone(hz(c,o),{g:.09,d:.5});for(let i=0;i<6;i++)hush(900+rnd()*700,{g:.03,a:.003,d:.03,q:2.5,at:.1+i*.09+rnd()*.05,wet:.1})}
    else if(kind==='space')hush(330,{g:.17,a:.12,d:.5,to:900,q:.5});
    else if(kind==='back'){hush(950,{g:.12,a:.08,d:.42,to:220,q:.5});tone(hz(c,-12),{g:.04,a:.02,d:.25,to:hz(c,-19),wet:.3})}
    else if(kind==='mist')hush(460,{g:.12,a:.9,d:1.8,q:.4,wet:.6});
    else if(kind==='birds'){for(let i=0;i<12;i++)hush(900+rnd()*500,{g:.11,a:.012,d:.06,at:.06+i*.08+rnd()*.03,q:1});for(let i=0;i<4;i++)tone(1240+i*70+rnd()*60,{g:.024,a:.02,d:.14,to:1620,at:.5+i*.42+rnd()*.2,wet:.7})}
    else if(kind==='whale'){ // far down, two long calls that slide past each other
      for(const [f,to,at,d,g] of [[92,138,0,2.0,.17],[138,74,1.5,2.6,.15],[277,370,.5,1.5,.060],[330,247,2.0,2.1,.055]])tone(f,{type:'sine',g,a:.45,d,at,to,wet:.9})}
    else if(kind==='breach'){hush(260,{g:.22,a:.10,d:1.0,to:1500,q:.4,wet:.5});hush(2100,{g:.030,a:.2,d:1.1,at:.1,to:1100,wet:.5});tone(58,{g:.16,a:.05,d:.9,to:84,wet:.2})}
    else if(kind==='crash'){tone(62,{g:.30,a:.008,d:.9,to:36,wet:.25});hush(170,{g:.34,a:.02,d:1.3,to:90,q:.4,type:'lowpass',wet:.4});hush(700,{g:.20,a:.04,d:1.9,to:300,q:.35,wet:.6});hush(2000,{g:.035,a:.15,d:2.2,at:.1,to:900,wet:.6})}
    else if(kind==='blow'){hush(820,{g:.10,a:.05,d:.9,at:.7,to:420,q:.5,wet:.5});tone(98,{g:.07,a:.2,d:1.4,at:.2,to:78,wet:.8})}
    else if(kind==='slap'){tone(74,{g:.18,a:.005,d:.35,to:46,wet:.25});hush(520,{g:.14,a:.012,d:.6,to:260,q:.5,wet:.4})}
    else if(kind==='thunder'){const m=big?1.25:1;hush(900,{g:.060*m,a:.004,d:.16,at:.10,to:300,q:.5,wet:.5});for(let i=0;i<5;i++)hush(120-i*12,{g:(.30-.045*i)*m,a:.06+.05*i,d:.9+.35*i,at:.14+i*.30+rnd()*.12,type:'lowpass',to:62,q:.5,wet:.35});hush(430,{g:.10*m,a:.05,d:1.5,at:.16,to:190,q:.5,wet:.5});tone(44,{g:.16*m,a:.05,d:2.2,at:.16,to:31,wet:.2})}
    else if(kind==='horn'){for(const [at,g] of [[0,.10],[1.5,.07]]){tone(131,{type:'triangle',g,a:.12,d:1.1,at,wet:.9});tone(196,{type:'sine',g:g*.5,a:.14,d:1.0,at,wet:.9})}}
    else if(kind==='bow')[0,4,7,11,14,19].forEach((n,i)=>tone(294*Math.pow(2,n/12),{g:.034,a:.05,d:1.8,at:i*.13,wet:.9}));
    else if(kind==='lanterns')[7,12,14,19,24].forEach((n,i)=>{tone(196*Math.pow(2,n/12),{g:.040,a:.03,d:2.4,at:i*.34,wet:.9});tone(392*Math.pow(2,n/12),{g:.010,a:.02,d:1.6,at:i*.34+.02,wet:.9})});
    else if(kind==='star')[24,19,16,12].forEach((n,i)=>tone(196*Math.pow(2,n/12),{g:.030,a:.01,d:1.0,at:i*.07,wet:.95}));
    else if(kind==='bridge')for(let i=0;i<7;i++)tone(hz(i%5,0),{type:'triangle',g:.055,a:.003,d:.09,at:i*.075,wet:.3});
    else if(kind==='dock'){tone(147,{type:'triangle',g:.12,a:.004,d:.16,wet:.3});tone(587,{g:.045,d:1.3,at:.12,wet:.7});tone(784,{g:.03,d:1.3,at:.34,wet:.7})}
    else if(kind==='dusk')[-12,-5,0,4,7,14].forEach((n,i)=>tone(196*Math.pow(2,n/12),{g:.045,a:.7+i*.12,d:3.6,at:i*.1,wet:.8}));
  }
  // rain is a sea of its own: a soft body and a thin bright skin
  const rain=G(0);{const a=loop(),f=F('bandpass',1150,.35),g1=G(.55);a.connect(f).connect(g1).connect(rain);a.start(0,.7);const b=loop(),h=F('lowpass',420,.5),g2=G(.8);b.connect(h).connect(g2).connect(rain);b.start(0,2.1);rain.connect(bus)}
  return{ac,out,play,rain:w=>rain.gain.setTargetAtTime(w*.075,ac.currentTime,.6),storm:w=>sea.gain.setTargetAtTime(.034+w*.05,ac.currentTime,1.2),wind:w=>wind.gain.setTargetAtTime(.004+w*.05,ac.currentTime,.4),night:on=>sea.gain.setTargetAtTime(on?.022:.034,ac.currentTime,1.5)};
}
let E=null,muted=false,night=false,lastT=0,crowd=0;
export function wake(){if(!E){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;E=engine(new A());E.out.gain.value=muted?0:1;E.night(night)}if(E.ac.state==='suspended'&&!document.hidden&&!muted)E.ac.resume()}
export const setMuted=m=>{muted=m;if(!E)return;E.out.gain.setTargetAtTime(m?0:1,E.ac.currentTime,.03);if(!m)E.ac.resume();else setTimeout(()=>muted&&E.ac.suspend(),250)};
export const setHidden=h=>{if(E)h?E.ac.suspend():muted||E.ac.resume()};
export const setNight=n=>{night=n;E?.night(n)};
let r0=-1,s0=-1;export const setRain=w=>{if(E&&Math.abs(w-r0)>.02){r0=w;E.rain(w)}},setStorm=w=>{if(E&&Math.abs(w-s0)>.03){s0=w;E.storm(w)}};
const GREAT=new Set(['dusk','birds','whale','breach','crash','blow','slap','thunder','horn','bow','lanterns','star','bridge','dock']);
let w0=-1;export const setWind=w=>{if(E&&Math.abs(w-w0)>.01){w0=w;E.wind(w)}};
export function play(kind,c,big){if(!E||muted||E.ac.state!=='running')return;const t=E.ac.currentTime;crowd=crowd*Math.exp(-(t-lastT)*7)+1;lastT=t;if(crowd>5&&!GREAT.has(kind))return;E.play(kind,c,big)}
