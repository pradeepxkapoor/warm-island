// The great things that happen: weather, whale, lanterns, falling stars. The page calls them by word, the film by the clock.
import * as T from 'three';
import {rng,clamp,mix,smooth,ramp,sea,hash} from './util.js';
import {pose,spot,LEAP_T,SCALE} from './whale.js';
const M=new T.Matrix4(),Qn=new T.Quaternion(),E3=new T.Euler(),V=new T.Vector3(),S3=new T.Vector3(),Q4=new T.Vector4();
export class Events{
  constructor(o){Object.assign(this,o);this.reset()}
  reset(){this.d={dawn:0,gold:0,storm:0,rain:0,bow:0,fly:0,lamps:0};this.whales=[];this.lights=[];this.strikes=[];this.shoots=[];this.surgeI=0;this.flashT=-9;this.flashA=0;this.plan=null;for(const s of this.U.uSurge.value)s.set(0,0,-99,0);this.U.uBulge.value.set(0,0,1,0);this.U.uShA0.value.forEach(v=>v.w=0);this.U.uFlash.value=0;this.U.uBolt.value.w=0;this.R=rng(91);if(this.whaleMesh)this.whaleMesh.visible=false}
  surge(x,z,t,amp){this.U.uSurge.value[this.surgeI++%4].set(x,z,t,amp)}
  whale(o){this.whales.push({kind:'leap',yaw:0,...o,f:{}})}
  strike(t,dir,amp=1){this.strikes.push({t,dir,amp})}
  shoot(t,a,b,len=.10,dur=.9){this.shoots.push({t,a:new T.Vector3(...a).normalize(),b:new T.Vector3(...b).normalize(),len,dur})}
  lantern(t,x,y,z,s=1,vy=.4){this.lights.push({t,x,y,z,s,vy,seed:this.R()})}
  update(now,dt,calm){
    const {U,fx,actors,snd}=this,R=this.R;
    /* the whale */
    let seen=false;U.uBulge.value.w=0;U.uWhale.value.y=0;
    for(const w of this.whales){const t=now-w.t0,f=w.f,leap=w.kind==='leap',end=leap?LEAP_T+.22:5.2;if(t>end+3)continue;
      const c=Math.cos(w.yaw),s=Math.sin(w.yaw),A=spot(w,'s0'),B=spot(w,'s1');
      if(t>-3.2&&t<.6){ // a shape under the water, coming
        let alone=1;for(const o of this.whales)if(o!==w&&o.t0<w.t0)alone*=now<o.t0?1-ramp(now,o.t0-.7,o.t0):ramp(now,o.t0+LEAP_T-.1,o.t0+LEAP_T+.6);const k=clamp((t+3.2)/3.2),q=-(1-k)*(1-k)*2.6-.9,x=A[0]+c*q,z=A[1]+s*q;fx.live(x,z,1.9,w.yaw+Math.sin(now*2.4)*.05,4,.9*ramp(t,-3.2,-1.6)*(1-ramp(t,.0,.6))*alone);
        if(t>-.8)U.uBulge.value.set(A[0],A[1],.62,(leap?.30:.12)*ramp(t,-.8,-.05)*(1-ramp(t,.0,.45)))}
      if(t<-.4||t>end||seen)continue;seen=true;pose(U,w,t,calm);U.uWhale.value.y=1;
      const S=U.uSpine.value;
      if(t>0&&!f.a){f.a=1;if(leap){fx.splash(now,A[0],A[1],.34,1.5,1.8);fx.ring(A[0],A[1],now,1.2);snd('breach')}else{fx.splash(now,A[0],A[1],.3,.5,.7);fx.ring(A[0],A[1],now,.8);snd('blow')}}
      // sea runs off its back while it is in the air
      f.d=(f.d||0)+dt*(leap?110:34)*this.Q.fx;while(f.d>1){f.d--;const i=R()*11|0,p=S[i];if(p.y<.12)continue;const a=R()*6.28,r=.24*(1-i/14);fx.bit(now,p.x-s*Math.cos(a)*r,p.y-.12+Math.sin(a)*r*.6,p.z+c*Math.cos(a)*r,.012+R()*.02,c*.5+(R()-.5)*.6,-.1+(R()-.3)*.5,s*.5+(R()-.5)*.6,1.1,0);if(R()<.16)fx.bit(now,p.x,p.y-.2,p.z,.10+R()*.08,c*.3,-.3,s*.3,.7,1,2,[1,1,1],.45)}
      if(leap){const ti=LEAP_T*.60;if(t>ti&&!f.b){f.b=1;fx.splash(now,B[0],B[1],.36,1.6,1.6);fx.ring(B[0],B[1],now,1.2)}
        if(t>LEAP_T*.80&&!f.c){f.c=1;const x=B[0]-c*.15,z=B[1]-s*.15;fx.splash(now,x,z,.55,2.7,3.6);for(let i=0;i<14*this.Q.fx;i++){const a=R()*6.28,v=.5+R()*1.2;fx.bit(now+R()*.12,x+Math.cos(a)*.4,.1,z+Math.sin(a)*.4,.26+R()*.22,Math.cos(a)*v,1.8+R()*2.2,Math.sin(a)*v,1.5+R()*.8,1,2.0,[1,1,1],.9)}
          this.surge(x,z,now,w.amp??.40);fx.ring(x,z,now,1.5);fx.ring(x,z,now+.22,1.2);fx.ring(x,z,now+.5,.9);for(let i=0;i<9;i++)fx.mark(now+i*.05,x+(R()-.5)*1.5,z+(R()-.5)*1.5,.45+R()*.6,6+R()*2,5,.9);snd('crash');this.onCrash?.(x,z,now)}}
      else{if(t>.75&&!f.b){f.b=1;f.sp=now;const p=S[1];for(let i=0;i<20*this.Q.fx;i++)fx.bit(now+i*.022,p.x,p.y+.28,p.z,.09+R()*.09,(R()-.5)*.35,2.0+R()*1.0,(R()-.5)*.35,1.5+R()*.6,1,2.4,[1,1,1],.8)}
        if(t>1.5&&t<3.4&&R()<dt*46*this.Q.fx){const p=S[11];if(p.y>.15)fx.bit(now,p.x+(R()-.5)*1.0*-s,p.y-.05,p.z+(R()-.5)*1.0*c,.013+R()*.016,(R()-.5)*.2,-.1,(R()-.5)*.2,1,0)}
        if(t>3.25&&!f.c){f.c=1;const p=S[10];fx.splash(now,p.x,p.z,.24,.7,.9);fx.ring(p.x,p.z,now,.9);fx.mark(now,p.x,p.z,.7,5,5,.7);this.surge(p.x,p.z,now,.08);snd('slap')}}}
    this.whales=this.whales.filter(w=>now-w.t0<9);if(this.whaleMesh)this.whaleMesh.visible=seen;
    /* thunder and light */
    for(const s of this.strikes)if(!s.on&&now>=s.t){s.on=1;this.flashT=now;this.flashA=s.amp;const d=V.set(...s.dir).normalize(),h=d.y;U.uBoltD.value.set(d.x,d.y,d.z,0);U.uBolt.value.set(U.uCam.value.x+d.x*200,U.uCam.value.y+h*200,U.uCam.value.z+d.z*200,0);fx.strike(R);snd('thunder',0,s.amp>1)}
    {const t=now-this.flashT,k=t<0||t>1.2?0:(Math.exp(-t*7)+.75*Math.exp(-Math.max(0,t-.16)*8)*(t>.16?1:0))*this.flashA;U.uFlash.value=k*(calm?.15:1);U.uBolt.value.w=calm?0:clamp(k*1.5)*(t<.5?1:0)}
    /* falling stars */
    for(let i=0;i<2;i++){const s=this.shoots.filter(s=>now>=s.t&&now<s.t+s.dur)[i],a=U.uShA0.value[i],b=U.uShB0.value[i];if(!s){a.w=0;continue}a.set(s.a.x,s.a.y,s.a.z,clamp((now-s.t)/s.dur,.001,.999));b.set(s.b.x,s.b.y,s.b.z,s.len)}
    /* lanterns: let go, sway, climb */
    let n=0;const cam=U.uCam.value;for(const l of this.lights){const t=now-l.t;if(t<-1.2||t>34)continue;const up=Math.max(0,t),y=l.y+l.vy*(up<1.2?up*up/2.4:up-.6),x=l.x+Math.sin(t*.55+l.seed*40)*.10*Math.min(1,up)+up*.05,z=l.z+Math.cos(t*.45+l.seed*30)*.09*Math.min(1,up),g=smooth((t+1.2)/.8)*(1-smooth((t-28)/6))*l.s;if(g<.01)continue;
      M.compose(V.set(x,y,z),Qn.setFromEuler(E3.set(Math.sin(t*1.1+l.seed*9)*.10,l.seed*6+t*.15,Math.cos(t*.9+l.seed*7)*.10)),S3.setScalar(1.35*g));actors.lantern.put(M,9+l.seed,[1,.92+.08*l.seed,.85],0);fx.halos.put([x,y+.06,z,.46*g],[1.,.55,.22,.42]);n++}
    void sea;void mix;void hash;void Q4;void SCALE;void cam;return n}
}
