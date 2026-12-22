// A humpback, lofted from ribs. Its body is posed by twelve beads (uSpine) that follow a path through air and water.
import * as T from 'three';
import {hex,mix3,clamp,mix,smooth,ramp} from './util.js';
const lerpT=(t,x)=>{let i=1;while(i<t.length-1&&t[i][0]<x)i++;const a=t[i-1],b=t[i],f=clamp((x-a[0])/(b[0]-a[0])),s=f*f*(3-2*f);return a.slice(1).map((v,k)=>v+(b[k+1]-v)*s)};
export function whaleGeo(){
  const P=[],N=[],C=[],A=[],M=[],I=[],top=hex(0x2f4568),mid=hex(0x44608a),pale=hex(0xf0e2d4),line=hex(0x8a8ba0),dark=hex(0x1d2a44);
  const add=(p,c,m=[0,0,0,1],a=[0,0,0,0])=>{P.push(...p);C.push(...c);A.push(...a);M.push(...m);return P.length/3-1};
  //        u    half height, half width, centre
  const rib=[[0,.02,.03,-.03],[.02,.075,.10,-.03],[.06,.13,.155,-.03],[.12,.185,.205,-.025],[.2,.25,.265,-.02],[.32,.31,.315,-.01],[.44,.305,.305,0],[.58,.24,.235,.02],[.72,.155,.14,.04],[.84,.095,.075,.05],[.94,.062,.040,.05],[1,.045,.022,.05]],S=96,H=72;
  for(let j=0;j<=H;j++){const u=j/H,[h,w,cy]=lerpT(rib,u);for(let i=0;i<=S;i++){const a=i/S*6.28318,c=Math.cos(a),s=Math.sin(a),low=s<0?1:0,sq=1+.05*Math.sin(a*2)**2;
      let y=cy+s*h*sq*(low&&u<.5?1.10:1),z=c*w*sq;const d=-s; // 1 straight down
      let col=mix3(mid,top,clamp(s*1.6+.2));const belly=u<.66?smooth((d-(.02+.55*Math.max(0,u-.34)*2))/.10):smooth((d-.75)/.2);const under=u<.66?d-(.02+.55*Math.max(0,u-.34)*2):(d-.75)*.5,pl=u>.03&&u<.60?smooth((u-.03)/.05)*(1-smooth((u-.46)/.14))*belly:0;
      if(pl>0){const g=.5+.5*Math.cos(a*56);y*=1-.030*g*pl;z*=1-.022*g*pl}if(u>.62&&s>.86)y+=.013*Math.max(0,Math.sin(u*120))*(1-u)*2.4; // knuckles down the tail
      col=mix3(col,pale,belly);
            add([1.3-u*2.6,y,z],col,[0,0,0,1],[a,u,1,under])}}
  const W=S+1;for(let j=0;j<H;j++)for(let i=0;i<S;i++){const a=j*W+i,b=a+1,c=a+W,d=c+1;I.push(a,c,b,b,c,d)}
  const fin=(root,span,side,chord,sweep,lift,thick,n,c1,c2,flap,knob=0)=>{ // a flat blade: span along z, chord along x
    const Q=8,b0=P.length/3;for(let j=0;j<=n;j++){const t=j/n,ch=chord(t),x0=root[0]-sweep(t),y0=root[1]+lift(t),z0=root[2]*side+side*span*t;for(let k=0;k<Q*2;k++){const a=k/(Q*2)*6.28318,cx=Math.cos(a),sy=Math.sin(a),kn=knob&&cx>.4?knob*(j%2?1:-.4)*(1-t*.6):0;add([x0+cx*ch+kn,y0+sy*thick*(1-t*.8)*(ch/chord(.3)*.6+.4),z0],sy>-.1?c1:c2,[flap*t,0,0,1],[cx,t,root[0]>0?2:3,sy>-.1?0:1])}}
    for(let j=0;j<n;j++)for(let k=0;k<Q*2;k++){const a=b0+j*Q*2+k,b=b0+j*Q*2+(k+1)%(Q*2),c=a+Q*2,d=b+Q*2;side>0?I.push(a,b,c,b,d,c):I.push(a,c,b,b,c,d)}};
  for(const s of [-1,1]){fin([.60,-.13,.23],.80,s,t=>.125*Math.pow(1-t*t*.92,.55)*(1-.25*t),t=>.42*t+.12*t*t,t=>-.22*t+.10*t*t,.040,22,top,pale,.5,.016);
    fin([-1.22,.05,.0],.60,s,t=>.155*Math.pow(1-t,.62)*(1+.35*t)+.004,t=>-.05+.34*t*t+.02*Math.sin(t*9),t=>.03*t,.030,20,top,pale,1)}
  fin([-.38,.22,-.0],.02,1,t=>.09*(1-t*.5),t=>0,t=>0,.02,2,top,top,0);
  {const b0=P.length/3,q=[[-.24,.25,0],[-.50,.20,0],[-.47,.335,0],[-.37,.235,.028],[-.37,.235,-.028]];q.forEach(p=>add(p,top));I.push(b0,b0+3,b0+2,b0+3,b0+1,b0+2,b0,b0+2,b0+4,b0+4,b0+2,b0+1)}
  const ball=(x,y,z,r,c)=>{const g=new T.IcosahedronGeometry(r,1),q=g.attributes.position;for(let i=0;i<q.count;i++)I.push(add([x+q.getX(i),y+q.getY(i),z+q.getZ(i)],c))};
  for(const s of [-1,1]){ball(.86,-.045,s*.232,.036,hex(0xe8d8cc));ball(.866,-.045,s*.249,.026,hex(0x140f1c));ball(.878,-.034,s*.271,.008,hex(0xffffff))}
  // the head's own knobs in rows, a crust of barnacles under the chin, two blowholes, a heavy lid over each eye
  const knob=(x,y,z,r,c,sc=1)=>{const g=new T.IcosahedronGeometry(r,1),q=g.attributes.position;for(let i=0;i<q.count;i++)I.push(add([x+q.getX(i),y+q.getY(i)*sc,z+q.getZ(i)],c,[0,0,0,1],[0,0,4,0]))};
  const skin=(u,a,o=1)=>{const [h,w,cy]=lerpT(rib,u),sq=1+.05*Math.sin(a*2)**2;return[1.3-u*2.6,cy+Math.sin(a)*h*sq*(Math.sin(a)<0?1.1:1)*o,Math.cos(a)*w*sq*o]};
  let kn=5;const rr=()=>(kn=(kn*16807)%2147483647)/2147483647;
  for(const s of [-1,1]){for(let i=0;i<8;i++){const p=skin(.035+i*.024,s>0?.62:2.52);knob(...p,.0125+rr()*.005,mix3(top,mid,.7))}for(let i=0;i<6;i++){const p=skin(.03+i*.026,s>0?.16:2.98);knob(...p,.010+rr()*.005,mix3(top,mid,.9))}
    knob(1.3-.232*2.6,.246,s*.030,.017,dark,.5);for(let i=0;i<9;i++){const p=skin(.022+rr()*.05,-1.57+s*(.25+rr()*.7));knob(...p,.007+rr()*.008,mix3(pale,hex(0xc9a98e),rr()*.7),.8)}
    knob(.862,-.018,s*.236,.036,top,.55)}
  for(let i=0;i<7;i++){const p=skin(.03+i*.022,1.5708);knob(...p,.0115+rr()*.004,mix3(top,mid,.7))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('aPart',new T.Float32BufferAttribute(A,4));g.setAttribute('aMisc',new T.Float32BufferAttribute(M,4));return g}
// Paths are [forward, height] pairs. Beads sit along them behind the head.
function rail(f,a,b,n=140){const p=[],l=[0];for(let i=0;i<=n;i++)p.push(f(mix(a,b,i/n)));for(let i=1;i<=n;i++)l.push(l[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return{len:l[n],at(s){if(s<=0){const d=[p[1][0]-p[0][0],p[1][1]-p[0][1]],q=Math.hypot(...d);return[p[0][0]+d[0]/q*s,p[0][1]+d[1]/q*s]}if(s>=l[n]){const d=[p[n][0]-p[n-1][0],p[n][1]-p[n-1][1]],q=Math.hypot(...d);return[p[n][0]+d[0]/q*(s-l[n]),p[n][1]+d[1]/q*(s-l[n])]}let i=1;while(l[i]<s)i++;const f=(s-l[i-1])/(l[i]-l[i-1]||1);return[mix(p[i-1][0],p[i][0],f),mix(p[i-1][1],p[i][1],f)]}}}
const LEAP=rail(x=>[x,1.62-1.02*x*x*(1+.06*x*x)],-2.0,2.0),HUMP=rail(x=>[x,x<0?.10-.16*x*x:.10-.42*x*x],-3.2,2.6);
const cross=r=>{let a=-1,b=0;for(let i=0;i<=400;i++){const s=r.len*i/400;if(r.at(s)[1]>0){if(a<0)a=s;b=s}}r.s0=a;r.s1=b};cross(LEAP);cross(HUMP);
export const SCALE=1.05,LEAP_T=2.7;
export const spot=(o,which)=>{const r=o.kind==='leap'?LEAP:HUMP,f=r.at(r[which])[0]*SCALE;return[o.x+Math.cos(o.yaw)*f,o.z+Math.sin(o.yaw)*f]};
// t runs from the moment the nose breaks the surface. Returns what the scene needs to splash in time.
export function pose(U,o,t,calm){const S=U.uSpine.value,W=U.uWhale.value,c=Math.cos(o.yaw),s=Math.sin(o.yaw);
  const place=(i,f,y,side,roll)=>S[i].set(o.x+c*f*SCALE+s*side,y*SCALE,o.z+s*f*SCALE-c*side,roll);
  if(o.kind==='leap'){ // slow at the top, the way heavy things are
    const k=t/LEAP_T,z=k<0?k*.8:k+.05*Math.sin(k*6.283),head=LEAP.s0+z*(LEAP.s1-LEAP.s0+2.6);
    for(let i=0;i<12;i++){const p=LEAP.at(head-i/11*2.6);const rl=1.25*smooth((t-.45-i*.03)/1.5);place(i,p[0],p[1],0,rl)}W.set(Math.sin(t*5.)*.10,0,0,0);return LEAP}
  // the slow roll: back, breath, then the flukes lifted clear and slid under
  const head=HUMP.s0+.55+t*1.32;for(let i=0;i<12;i++){const u=i/11,p=HUMP.at(head-u*2.6),k=ramp(t,1.15,2.0)*(1-ramp(t,2.5,3.5));const lift=k*Math.pow(clamp((u-.52)/.48),1.6)*1.02;place(i,p[0]+lift*.32,p[1]+lift-.02-.25*ramp(t,2.6,3.6),0,0)}W.set(.10+.35*Math.sin(t*3.2-1.)*ramp(t,1.1,1.8),0,0,0);return HUMP}
