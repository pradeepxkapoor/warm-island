import * as T from 'three';
import {rng} from './util.js';
// Everything is painted in display colour: nothing here is converted, so a hex is the hex you see.
export function strokeTexture(aniso=8,S=512){ // tiling field of brush dabs. r,g: a value per dab; b: bristles along it
  const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),R=rng(5);x.fillStyle='rgb(128,128,128)';x.fillRect(0,0,S,S);
  for(let i=0;i<1500;i++){const X=R()*S,Y=R()*S,L=30+R()*46,W=8+R()*9,A=(R()-.5)*.55,r=R()*255|0,g=R()*255|0;
    for(const ox of [-S,0,S])for(const oy of [-S,0,S]){const px=X+ox,py=Y+oy;if(px<-80||py<-80||px>S+80||py>S+80)continue;
      x.save();x.translate(px,py);x.rotate(A);for(let k=0;k<7;k++){const f=(k-3)/3.5;x.fillStyle=`rgba(${r},${g},${(((i*37+k*91)%97)/97*255)|0},.93)`;const l=L*(1-.22*f*f)*(1-.12*((i*13+k*29)%7)/7);x.fillRect(-l/2,f*W/2*1.15-W/14,l,W/6.2)}x.restore()}}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;t.colorSpace=T.NoColorSpace;return t}
export function noiseTexture(S=256){ // tiling. r: soft billows, g: fine billows, b: the bright net light draws on a sea floor, a: grain
  const R=rng(11),d=new Uint8Array(S*S*4),lat=(n,seed)=>{const r=rng(seed),a=new Float32Array(n*n);for(let i=0;i<n*n;i++)a[i]=r();return (x,y)=>{x*=n;y*=n;const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),q=(a1,b1)=>a[((b1%n+n)%n)*n+((a1%n+n)%n)];return (q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v}};
  const A=[lat(4,1),lat(8,2),lat(16,3),lat(32,4)],B=[lat(12,5),lat(24,6),lat(48,7)],n=9,P=Array.from({length:n*n},(_,i)=>[(i%n+.15+R()*.7)/n,((i/n|0)+.15+R()*.7)/n]);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S,k=(y*S+x)*4,r=A[0](u,v)*.5+A[1](u,v)*.27+A[2](u,v)*.15+A[3](u,v)*.08,g=B[0](u,v)*.55+B[1](u,v)*.3+B[2](u,v)*.15;
    let a=9,b=9;const ci=u*n|0,cj=v*n|0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const p=P[((cj+j+n)%n)*n+(ci+i+n)%n];let dx=Math.abs(p[0]-u),dy=Math.abs(p[1]-v);if(dx>.5)dx=1-dx;if(dy>.5)dy=1-dy;const D=Math.hypot(dx,dy)*n;if(D<a){b=a;a=D}else if(D<b)b=D}
    d[k]=r*255;d[k+1]=g*255;d[k+2]=255*Math.max(0,1-(b-a)*1.9);d[k+3]=R()*255}
  const t=new T.DataTexture(d,S,S);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
export function cloudTexture(W=2048,H=512){ // a tiling bank. r: body, g: light on it, b: how thick it is there
  const R=rng(23),mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},A=mk(W,H),a=A.getContext('2d',{willReadFrequently:true}),q=H/256,P=[];a.fillStyle='#000';a.fillRect(0,0,W,H);
  const heap=(cx,base,w,h)=>{const n=3+R()*4|0,L=[];for(let i=0;i<n;i++){const u=n>1?i/(n-1)*2-1:0,k=1-.62*Math.abs(u)**1.4;L.push([cx+u*w*.72+(R()-.5)*w*.2,h*k*(.62+R()*.5),w*(.24+R()*.20)*(.6+.4*k)])}
    for(const [lx,l0,lr] of L){const lh=Math.min(l0,lr*2.1),N=16+lh*.17/q|0;for(let i=0;i<N;i++){const v=Math.pow(R(),.8),t=(R()*2-1),wd=lr*Math.sqrt(Math.max(.05,1-v*v*.80)),x=lx+t*wd,y=base-v*lh,r=lr*(.24+R()*R()*.52)*(1-.34*v)*(.66+.34*Math.sqrt(1-t*t));P.push([x,y,r,v,t+(lx-cx)/w*.5])}}
    for(let i=0;i<16;i++){const u=R()*2-1;P.push([cx+u*w*.95,base-R()*h*.12,w*(.07+R()*.08)*(1-.5*Math.abs(u)),.05,u])}};
  for(let k=0;k<8;k++){const s=[1.5,.7,1.05,.55,1.7,.8,1.2,.6][k];heap((k+.25+R()*.5)/8*W,H-(20+R()*14)*q,(62+R()*20)*s*q,(74+R()*26)*s*q)}
  P.sort((p,o)=>(p[1]+p[2]*.4)-(o[1]+o[2]*.4));
  for(const [x,y,r,v,t] of P){const l=.36+.26*v-.10*t+(R()-.5)*.10,g=z=>'rgb(255,'+(255*Math.min(1,Math.max(.02,z))|0)+',0)',n=3+R()*3|0,ph=R()*6;
    for(const o of [-W,0,W]){const X=x+o;if(X<-r*1.2||X>W+r*1.2)continue;const e=a.createLinearGradient(X-r*.45,y-r*.95,X+r*.35,y+r*.75);e.addColorStop(0,g(l+.27));e.addColorStop(.26,g(l+.13));e.addColorStop(.55,g(l+.02));e.addColorStop(1,g(l-.05));a.fillStyle=e;a.beginPath();for(let k=0;k<=26;k++){const b=k/26*6.2832,m=r*(1+.055*Math.sin(b*n+ph)+.035*Math.sin(b*(n+4)-ph));a.lineTo(X+Math.cos(b)*m,y+Math.sin(b)*m*.92)}a.fill()}}
  const w=W>>4,h=H>>4,B=mk(w,h),b=B.getContext('2d');b.drawImage(A,0,0,w,h);const D=mk(W,H),d=D.getContext('2d',{willReadFrequently:true});d.imageSmoothingQuality='high';d.drawImage(B,0,0,W,H);
  const p=a.getImageData(0,0,W,H),z=d.getImageData(0,0,W,H).data,px=p.data;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,q=z[i];px[i+2]=q;if(px[i]){const u=Math.max(0,y-h)*W,s=z[(u+(x+W-h)%W)*4];px[i+1]=Math.max(3,Math.min(255,px[i+1]*.86+(q-s)*.34+10))}} // the whole heap turns to the light as wella.putImageData(p,0,0);
  const t=new T.CanvasTexture(A);t.wrapS=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.anisotropy=4;return t}

const grow=`
float spr(float t,float w,float d){return t<=0.?0.:1.-exp(-d*t)*(cos(w*t)+.12*sin(w*t));}
float riseY(float born,float die,float now,float calm){
  float t=now-born;
  // a held breath under the surface, then up past its height, then settling
  float up=mix(spr(t-.05,8.4,4.6),smoothstep(0.,.7,t),calm);
  float k=clamp((now-die)/.75,0.,1.);
  return -1.6*(1.-up)-2.1*k*k*(1.+.6*k);
}`;
// The sea's shape. sea() in util.js is the same arithmetic, so what floats sits on what is drawn.
export const NSURGE=4;
export const waves=`
uniform vec4 uWave,uBulge,uSurge[${NSURGE}];
vec3 swell(vec2 p,float open){vec3 o=vec3(0.);float f,e,a=uWave.x*open;
  // sharp tops, long flat hollows
  #define WV(D,K,A,S) f=dot(D,p)*K-uWave.z*S;e=sin(f)*.5+.5;o+=a*A*vec3(e*e*e*2.2-.6875,D*(3.3*e*e*cos(f)*K));
  WV(vec2(.454,.891),.70,.55,1.18) WV(vec2(.829,.559),1.15,.85,1.52) WV(vec2(-.191,.982),1.90,.45,1.95) WV(vec2(.940,.342),2.75,.28,2.35)
  WV(vec2(.122,.993),3.9,.18,2.79) WV(vec2(.985,-.174),5.6,.10,3.35) WV(vec2(.53,.848),8.1,.055,4.02)
  return o;}
vec3 surge(vec2 p){vec3 o=vec3(0.);
  for(int i=0;i<${NSURGE};i++){vec4 s=uSurge[i];float t=uWave.w-s.z;if(s.w==0.||t<0.||t>9.)continue;vec2 d=p-s.xy;float r=length(d)+1e-3,q=r-.3-1.75*t,E=s.w*exp(-q*q*1.9-t*.3)*smoothstep(0.,.35,t),C=cos(q*2.7),S=sin(q*2.7);
    o+=vec3(E*C,d/r*E*(-3.8*q*C-2.7*S));}
  if(uBulge.w!=0.){vec2 d=(p-uBulge.xy)/uBulge.z;float g=uBulge.w*exp(-dot(d,d));o+=vec3(g,-2.*d*g/uBulge.z);}
  return o;}`;
export const commonU=`
uniform float uTime,uSkyT,uCalm,uDusk,uDuskAge,uClip,uSh,uWaterY,uStorm,uRain,uFlash,uFogD,uFogH,uWet;
uniform vec3 uSun,uSunD,uSunC,uCam,uFogC,uFogS;uniform mat4 uLightM;
uniform sampler2D tStroke,tNoise,tGlow;uniform highp sampler2DShadow tShadow;uniform vec4 uMap,uBeam,uBeamD;uniform vec4 uGlowK;
float overcast(vec2 p){float k=(1.-uDusk)*(1.-uStorm);if(k<.02)return 1.;vec2 q=p*.052+vec2(uSkyT*.011+.31,.17-uSkyT*.004);float n=textureLod(tNoise,q,0.).r*.66+textureLod(tNoise,q*2.7+.4,0.).r*.34;return 1.-.45*k*smoothstep(.575,.625,n);}
float shadowAt(vec3 w,float bias){float oc=overcast(w.xz-uSun.xz/max(uSun.y,.2)*w.y);vec4 q=uLightM*vec4(w,1.);vec3 s=q.xyz*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)return oc;s.z-=bias;float r=max(uSh*1.9,.00062);
  // every tap is already four, so the edge is soft without grain
  float o=texture(tShadow,s)*.28;o+=(texture(tShadow,s+vec3(r,r*.4,0.))+texture(tShadow,s+vec3(-r*.4,r,0.))+texture(tShadow,s+vec3(-r,-r*.4,0.))+texture(tShadow,s+vec3(r*.4,-r,0.)))*.18;return o*oc;}
float glowAt(vec2 p){return texture2D(tGlow,(p-uMap.xy)/uMap.z*.5+.5).r;}
// the lighthouse sweeps the sea: brightness inside its turning arm
float beamAt(vec2 p){if(uBeam.w<.01)return 0.;vec2 d=p-uBeam.xz;float r=length(d)+1e-3;return uBeam.w*smoothstep(.985,.9985,dot(d/r,uBeamD.xy))*smoothstep(.5,1.2,r)*exp(-r*.10);}
vec3 airy(vec3 c,vec3 w){vec3 d=w-uCam;float L=length(d);float f=1.-exp(-L*uFogD*(.35+.65*exp(-max(w.y,0.)*uFogH)));return mix(c,mix(uFogC,uFogS,pow(max(dot(d/L,uSunD),0.),5.)),f);}
`;
export const paintV=`
attribute vec4 aPart,aMisc,aSurf,iLife,iTint;attribute vec3 color;
uniform float uTime,uCalm,uWind,uDuskAge,uDusk,uSail;uniform vec4 uMap;
uniform sampler2D tPush;uniform vec4 uHand;uniform vec2 uHandV;
varying vec3 vN,vRest,vW,vC,vT;varying vec4 vM,vS;varying float vSeed,vWin;
// gusts run across the place in torn fronts. uSail is the wind's own clock, so a rising wind quickens them without a jump
float gustAt(vec2 p){float a=sin(p.x*1.15+p.y*.42-uSail*1.05+1.3*sin(p.y*.8+uSail*.21))*.5+.5,b=sin(p.x*2.9-p.y*1.7-uSail*2.1)*.5+.5;return a*a*(.62+.38*b);}
#ifdef WHALE
uniform vec4 uSpine[12];uniform vec4 uWhale;
#endif
${grow}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
// A house rises as one body. First a flat plan on the grass; then the walls spring up from the foot, and the bounce runs on to the ridge,
// each height turning into line as it arrives. No part ever leaves the one below it.
float leap(float t){return mix(spr(t,12.,5.6),smoothstep(0.,.6,t),uCalm);}
const float CLIMB=.46;
vec3 body(vec3 q,float t,float turn,float gone,out float ang){
  float y=max(q.y,0.),Y=0.,g=1.,T=t-.13-CLIMB*y;ang=0.;
  if(t<4.){for(int i=0;i<5;i++)Y+=leap(t-.13-CLIMB*y*(float(i)+.5)*.2);Y*=y*.2;g=leap(T);}else Y=y;
  float lively=1.-uCalm,wide=(1.+(.13*clamp(1.-g,0.,1.)-.42*max(g-1.,0.))*lively)*mix(smoothstep(0.,.15,t)*(1.+.10*sin(min(t/.3,1.)*3.1416)*lively),1.,smoothstep(.3,.4,t));
  ang=(1.-g)*.40*turn*lively;vec2 h=rot(ang)*q.xz*wide;
  if(T>0.&&t<4.)h.x+=turn*lively*.030*y*y*sin(T*10.5)*exp(-T*2.7);
  float k=1.-gone*gone;return vec3(h.x*k,min(q.y,0.)+Y*k*(1.-.2*gone),h.y*k);}
#ifdef ACTOR
// People: hips and knees, shoulders and elbows, a head that looks about, cloth and hair that lag behind.
// iLife.x step, .y walking, .z waving (below nought: holding an umbrella up)
void limbs(inout vec3 p,inout vec3 nn,float L,float seed){
  float k=iLife.y,w=max(iLife.z,0.),h=max(-iLife.z,0.),ph=iLife.x,T=uTime*(1.-.75*uCalm),idle=1.-k,br=sin(T*1.7+seed*40.),gu=(.25+.75*gustAt(instanceMatrix[3].xz))*(1.-.7*uCalm);
  if(L>.5&&L<2.5){float d=L<1.5?1.:-1.;vec3 q=p-aPart.xyz,r=q+vec3(0.,.036,0.);float m=smoothstep(.026,.046,-q.y);mat2 B=rot(m*(.05+k*1.15*max(0.,-d*cos(ph))));r.yz=B*r.yz;nn.yz=B*nn.yz;q=r-vec3(0.,.036,0.);mat2 A=rot(d*sin(ph)*.60*k);q.yz=A*q.yz;nn.yz=A*nn.yz;p=aPart.xyz+q;}
  else if(L>2.5&&L<4.5){float d=L<3.5?-1.:1.,R=step(0.,d);vec3 q=p-aPart.xyz,e=vec3(d*.0071,-.0345,0.),r=q-e;float m=smoothstep(.025,.043,-q.y);w*=R;h*=R;
    mat2 B=rot(-m*(mix(.30+.45*k+.05*br,2.15,h)*(1.-w)));r.yz=B*r.yz;nn.yz=B*nn.yz;B=rot(w*m*(.42+.50*sin(uTime*8.5+seed*9.)));r.xy=B*r.xy;nn.xy=B*nn.xy;q=r+e;
    mat2 A=rot(-d*-sin(ph)*.50*k*(1.-w)*(1.-h)-.03*br*idle-.12*h);q.yz=A*q.yz;nn.yz=A*nn.yz;A=rot(d*.03*br*idle+w*(2.25+.06*sin(uTime*8.5+seed*9.)));q.xy=A*q.xy;nn.xy=A*nn.xy;p=aPart.xyz+q;}
  else if(L>6.5&&L<8.5){float d=max(aPart.y-p.y,0.),s=sin(T*2.7+seed*30.-d*45.),s2=sin(T*1.9+seed*17.-d*30.);p+=vec3(s*.34,0.,s2*.22-k*.55-gu*.12)*d*(.35+gu)*vec3(1.,0.,1.);p.y+=d*d*(gu+k)*2.;}
  else if(L>8.5){float d=max(.112-p.y,0.);p.x+=d*(.11*sin(T*1.6+seed*8.+p.y*22.)*(.4+gu)+.16*k*sin(ph));p.z+=d*(.07*sin(T*1.25+seed*5.+p.x*30.)*(.4+gu)-.20*k);}
  if(L>4.5&&L<5.5||L>7.5&&L<8.5){vec3 H=vec3(0.,.178,0.),q=p-H;mat2 A=rot((.30*sin(T*.63+seed*20.)+.12*sin(T*1.7+seed*3.))*idle*(1.-.7*w));q.xz=A*q.xz;nn.xz=A*nn.xz;A=rot(-.02+.05*sin(T*1.1+seed*31.)*idle-.13*w+.05*h);q.yz=A*q.yz;nn.yz=A*nn.yz;A=rot(.06*sin(T*.7+seed*11.)*idle-.11*w);q.xy=A*q.xy;nn.xy=A*nn.xy;p=H+q;}
  else if(L<.5)p.xz*=1.+.014*br*smoothstep(.095,.14,p.y);
  // weight goes from one foot to the other; a walker leans into it
  float hi=smoothstep(.0,.20,p.y);p.x+=hi*(.0036*sin(T*.8+seed*30.)*idle+.0040*k*sin(ph));p.z+=hi*.010*k;p.y+=.0012*br*smoothstep(.12,.17,p.y);}
#endif
void main(){
  vec3 p=position,nn=normal;float born=iLife.x,die=iLife.y,seed=iLife.w,wild=iTint.w,still=step(50.,iTint.w);wild*=1.-still;
  vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  float t=uTime-born-iLife.z;
  #if defined(WHALE)
    // the body follows its own path, like beads on a wire
    float u=clamp((1.3-p.x)/2.6,0.,1.)*11.;int i=int(min(floor(u),10.));float f=u-float(i);
    vec4 A=uSpine[i],B=uSpine[i+1];vec3 Tn=normalize(B.xyz-A.xyz);vec3 T0=normalize(A.xyz-uSpine[max(i-1,0)].xyz+B.xyz-A.xyz),T1=normalize(uSpine[min(i+2,11)].xyz-B.xyz+B.xyz-A.xyz);Tn=-normalize(mix(T0,T1,f));
    vec3 c=mix(A.xyz,B.xyz,f);float rl=mix(A.w,B.w,f);vec3 side=normalize(cross(Tn,vec3(0.,1.,.0001)));vec3 up=cross(side,Tn);
    p.y+=aMisc.x*uWhale.x*abs(p.z);p.yz=rot(rl)*p.yz;nn.yz=rot(rl)*nn.yz;
    float over=p.x>1.3?p.x-1.3:p.x<-1.3?p.x+1.3:0.;
    vec4 w=vec4(c+Tn*over+up*p.y+side*p.z,1.);vRest=position;vN=normalize(Tn*nn.x+up*nn.y+side*nn.z);vW=w.xyz;vT=vec3(1.);vC=color;vM=vec4(0.,aMisc.yz,1.);vS=aPart;vSeed=.4;
    gl_Position=projectionMatrix*viewMatrix*w;
  #else
  #if defined(BIRD)
    float ax=abs(p.x),beat=sin(uTime*11.5+seed*50.),lag=sin(uTime*11.5+seed*50.-.95);
    p.y+=(ax*beat*.62+max(ax-.42,0.)*(lag-beat)*.75)*wild+ax*(1.-wild)*.16;p.x*=1.-.12*abs(beat)*wild;p.y-=beat*.05*wild;
    vec4 w=instanceMatrix*vec4(p,1.);vRest=position*.4;
  #elif defined(ACTOR)
    // iLife: x step phase, y how much it walks, z how much it waves. aMisc.x: which limb, turning about aPart
    float L=aMisc.x;if(aSurf.z>20.5)limbs(p,nn,L,seed);else if(L>.5){vec3 q=p-aPart.xyz;float s=sin(iLife.x),k=iLife.y;
      if(L<1.5){q.yz=rot(s*.75*k)*q.yz;}else if(L<2.5){q.yz=rot(-s*.75*k)*q.yz;}
      else if(L<3.5){q.yz=rot(-s*.6*k)*q.yz;}
      else if(L<4.5){float r=iLife.z;q.yz=rot(s*.6*k*(1.-r))*q.yz;q.xy=rot(r*(2.5+.45*sin(uTime*9.+seed*9.)))*q.xy;nn.xy=rot(r*2.5)*nn.xy;}
      else if(L<5.5){q.xz=rot(.35*sin(uTime*.9+seed*20.)*(1.-k))*q.xz;}
      else q.xy=rot(sin(uTime*11.+seed*7.)*.5)*q.xy;
      p=aPart.xyz+q;}
    vec4 w=instanceMatrix*vec4(p,1.);vRest=position*1.6;
  #else
    vec3 pv=aPart.xyz;bool isLand=aMisc.w<0.;
    if(!isLand){
      float hz=aMisc.w,fall=step(4.,hz)*step(hz,7.99);hz-=4.*fall;
      bool isHouse=hz>=8.;float spin=vec2(1.,-1.)[int(seed*2.)&1];if(isHouse){hz-=8.;if(hz>=4.){hz-=4.;spin=0.;}fall=0.;}
      float s0=mix(spr(t,9.,5.2),smoothstep(0.,.6,t),uCalm),T1=t-aPart.w*1.15,s1=mix(spr(T1,10.5*hz,5.*sqrt(hz)),smoothstep(0.,.6,t),uCalm);
      float g=clamp((uTime-die)/.6,0.,1.);s0*=1.-.5*g;s1*=1.-g*g;
      vec2 hub=vec2(pv.x,pv.y*s0);
      if(isHouse){float ang,fz=fract(aSurf.z);
        if(fz>.45)p=body(p,t-aPart.w,spin,g,ang);
        else{ // windows, doors, pots and sails: thrown open once their wall has come
          float at=fz*2.5;vec3 b=body(pv,t-at,spin,g,ang);float T2=t-aPart.w-.13-CLIMB*max(pv.y,0.),z=mix(spr(T2,13.*hz,6.2),smoothstep(0.,.35,T2),uCalm)*(1.-g*g);
          vec3 d=p-pv;d.xz=rot(ang)*d.xz;d.y*=1.+(z-1.)*.5*(1.-uCalm);p=b+d*max(z,0.);hub=b.xy;}
      }else if(fall>.5){ // storeys drop onto the one below, squash, and stand
        float k=max(T1,0.),z=smoothstep(0.,.12,k)*(1.-g*g),h=max(0.,1.-k*k*14.)*1.1,b=exp(-max(k-.27,0.)*9.)*sin(max(k-.27,0.)*24.)*.16;
        z=mix(z,s1,uCalm);p=pv+(p-pv)*vec3(z*(1.+b),z*(1.-b),z*(1.+b));p.y+=(h*z)*(1.-uCalm);p.y=mix(p.y,p.y*s0,g);
      }else{
        p=pv*vec3(1.,s0,1.)+(p-pv)*s1;
        // still springing: thin and tall on the way up, squat as it settles
        float v=(s1-1.)*.35*(1.-uCalm);p.y=pv.y*s0+(p.y-pv.y*s0)*(1.+v);}
      if(aMisc.x<0.){float a=uSail*aMisc.x*(1.-uCalm)+seed*3.,ca=cos(a),sa=sin(a);vec2 c=hub;p.xy=c+mat2(ca,sa,-sa,ca)*(p.xy-c);}
    }
    vec4 rest=instanceMatrix*vec4(position,1.);if(isLand)rest.y+=pv.y;vRest=rest.xyz;
    vec4 w=instanceMatrix*vec4(p,1.);if(isLand)w.y+=pv.y;
    vec2 o=instanceMatrix[3].xz;
    float mk=floor(aSurf.z+.001),sw=max(aMisc.x,0.)*(1.-uCalm)*(1.-still),shine=0.,hd=0.;
    if(!isLand&&(aMisc.x>0.||mk>9.5&&mk<12.5)){
      bool leafy=mk==10.||mk==12.,bladey=mk==11.;vec3 rw=(instanceMatrix*vec4(pv.x,0.,pv.z,1.)).xyz;float h=max(w.y-rw.y,0.),live=1.-uCalm;
      // trunk, bough and blade each keep their own time
      float own=bladey?aSurf.w:fract(seed*7.31),ph=seed*40.+pv.x*11.+pv.z*7.+(bladey?aSurf.w*6.:0.),G=gustAt(rw.xz);
      float f1=sin((uTime*1.15+uSail*.85)*(.75+.6*own)+ph),f2=sin((uTime*1.9+uSail*1.5)*(.8+.45*own)+ph*1.9),fl=f1*.62+f2*.30;
      vec4 F=textureLod(tPush,(rw.xz-uMap.xy)/uMap.z*.5+.5,0.);F*=live;
      vec2 d=sw*vec2((.03+.42*uWind)*G+(.030+.10*uWind)*fl+uWind*uWind*.55,(.022+.075*uWind)*(f2*.8-f1*.3)+.10*uWind*(G-.4));
      d.x+=aMisc.x*wild*.16;
      float bt=max(uTime-born,0.);d+=sw*live*exp(-bt*1.8)*sin(bt*8.5+vec2(0.,1.4))*vec2(.42,.22); // still swinging from the way up
      d+=F.xy*(bladey?h*.92*smoothstep(0.,.03,h):sw*.42);
      // it bends, it does not stretch
      float L=length(d),m=.90*h;if(L>m)d*=m/max(L,1e-4);w.xz+=d;w.y-=h-sqrt(max(h*h-dot(d,d),0.));
      if(leafy){float q=aSurf.w*6.2832,ck=uTime*(2.+1.7*aSurf.w)+uSail*(2.3+2.2*aSurf.w),am=(.0045+.026*uWind*(.30+G)+.0055*min(length(F.zw),4.))*live*min(1.,sc.x);
        w.xyz+=nn*am*(aSurf.y*sin(ck+q)+.55*aSurf.x*cos(ck*1.31+q*2.));w.y-=am*aSurf.y*(.5+.5*sin(ck*.7+q*3.));}
      shine=bladey?smoothstep(.40,.95,G)*aSurf.y*(.10+.26*uWind):leafy?smoothstep(.45,1.,G)*(.03+.12*uWind)*aSurf.y:0.;
      hd=bladey?h*1.15:.24*smoothstep(0.,.32,sw)+(leafy?.020*aSurf.y:0.);
    }
    float ry=riseY(born,die,uTime,uCalm)*(1.-still);
    w.y+=ry;
    // land swells wide as it breaks the surface, then draws itself in
    if(isLand){float q=uTime-born;vec2 c=w.xz-o;w.xz=o+c*(1.+.13*exp(-q*4.)*sin(q*9.)*(1.-uCalm));}
  #endif
  #if !defined(BIRD) && !defined(ACTOR)
    if(uHand.z>.002&&hd>0.){ // a hand drawn across the page
      vec4 c=projectionMatrix*viewMatrix*w;vec2 r=(c.xy/c.w-uHand.xy)*vec2(uHand.w,1.);float f=exp(-dot(r,r)*17.)*(1.-uCalm);vec2 v=uHandV*f+r/(length(r)+.05)*.40*uHand.z*f;
      w.xyz+=(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*v.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*v.y)*hd;}
  #endif
  vec3 n=mat3(instanceMatrix)*(nn/(sc*sc+1e-6));vN=n/max(length(n),1e-9);vW=w.xyz;vT=iTint.rgb;vC=aMisc.w<0.?color:mix(color,color*iTint.rgb,aMisc.z);vM=aMisc;vS=aSurf;vSeed=seed;vWin=fract(seed*5.3+dot(floor(aPart.xyz*40.+.5),vec3(.371,.173,.219)));
  #ifdef ACTOR
  if(aSurf.z>20.5)vWin=max(iLife.z,0.);
  #endif
  #if !defined(BIRD) && !defined(ACTOR)
  vC*=1.+shine;
  #endif
  #ifdef ACTOR
  vM=vec4(0.,aMisc.y,aMisc.z,1.);if(aSurf.z<20.5)vS=vec4(0.);
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
  #ifdef HEIGHT
  gl_Position=vec4((w.xz-uMap.xy)/uMap.z,-w.y*.2,1.);
  #endif
  #endif
}`;
export const paintF=`
precision highp float;${commonU}
uniform sampler2D tCs;uniform vec3 uShM,uShA,uHaM,uHaA,uLiM,uTopM;uniform vec4 uSurge[${NSURGE}];uniform vec4 uWave;
varying vec3 vN,vRest,vW,vC,vT;varying vec4 vM,vS;varying float vSeed,vWin;
float hs(vec2 p){p=fract(p*vec2(.1031,.1030)+7.13);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
// courses of anything laid by hand. x: this one's own tone, y: the joint about it, z: light on its upper edge, less the dark under its lower
vec3 laid(vec2 p,vec2 s,float joint,float aa){float r=floor(p.y/s.y),x=p.x/s.x+.5*mod(r,2.)+(hs(vec2(r,3.))-.5)*.22;vec2 id=vec2(floor(x),r),f=vec2(fract(x),fract(p.y/s.y)),e=min(f,1.-f)*s;
  float h=hs(id+.5),j=1.-smoothstep(joint-aa,joint+aa,min(e.x,e.y)+(h-.5)*joint*.7);
  float up=1.-smoothstep(joint,joint+.006+aa,(1.-f.y)*s.y),dn=1.-smoothstep(joint,joint+.006+aa,f.y*s.y);return vec3(h,j,(up-dn)*(1.-j));}
// the same walls, painted closely: every brick, slate and board has its own stroke
void fabric(inout vec3 c,inout float l,vec3 st,vec3 fine,vec2 fw){
  float m=floor(vS.z+.001);if(m<.5||m>8.5)return;vec2 p=vS.xy+(st.rg-.5)*.009+(fine.rg-.5)*.0035;float aa=max(fw.x,fw.y)*.6,h=vS.w;
  vec4 big=texture2D(tNoise,p*.9+vSeed*3.1),mid=texture2D(tNoise,p*3.3+vSeed*1.7);vec3 base=c;
  if(m<1.5||m<2.5&&m>1.5){
    float k=1.-smoothstep(.006,.017,aa);vec3 q=laid(p,vec2(.056,.0235),.0022,aa);
    vec3 br=m<1.5?mix(vec3(.72,.40,.33),vec3(.86,.56,.42),q.x):c*(.90+.30*q.x);br=mix(br,br*vec3(.76,.68,.78),step(.86,q.x));vec3 mo=m<1.5?vec3(.80,.66,.56):mix(c,vec3(.95,.86,.76),.26);
    br=mix(mix(br,mo,m<1.5?.35:.16),mix(br,mo,q.y),k);
    if(m>1.5){c=br;l+=q.z*.10*k;c=mix(c,base*1.06,smoothstep(.58,.68,big.r)*.35);}
    else{ // limewash: warm and cool passes of the brush, rain marks, and bare brick where it has come away
      c*=mix(vec3(.90,.86,.90),vec3(1.05,1.02,.95),smoothstep(.36,.62,big.r+(st.b-.5)*.22));c*=.95+.10*smoothstep(.42,.58,mid.g);
      float bare=mid.r*.55+big.g*.45+(st.g-.5)*.10+.13*(1.-smoothstep(.0,.42,h))-.05*smoothstep(.5,.9,h),e=smoothstep(.605,.605+.012+aa,bare),rim=smoothstep(.585,.605,bare)*(1.-e);
      c=mix(c,br*.94,e);l+=q.z*.08*k*e;c=mix(c,vec3(1.,.95,.86),rim*.55);l-=.10*e*(1.-smoothstep(.61,.64,bare));}
    float rain=texture2D(tNoise,vec2(p.x*4.6,p.y*.35+vSeed)).g;c*=1.-.20*smoothstep(.52,.66,rain)*smoothstep(.25,1.,h);}
  else if(m<3.5){float k=1.-smoothstep(.009,.028,aa);vec2 s=vec2(.050,.044);float r0=p.y/s.y,x0=p.x/s.x+.5*mod(floor(r0),2.),bow=pow(abs(fract(x0)*2.-1.),2.4)*.30; // a round-tailed slate
    vec2 z=vec2(p.x,p.y-bow*s.y);float r=floor(z.y/s.y),x=z.x/s.x+.5*mod(r,2.);vec2 id=vec2(floor(x),r),f=vec2(fract(x),fract(z.y/s.y));float t=hs(id),t2=hs(id+19.);
    vec3 sl=c*(.86+.56*t);sl=mix(sl,sl*vec3(1.25,.92,1.10),step(.80,t2));sl=mix(sl,sl*vec3(.80,1.14,1.06),step(t2,.16));sl*=.93+.16*st.b;
    float tail=1.-smoothstep(.05,.17+aa*8.,f.y),under=smoothstep(.70,.98,f.y),gap=1.-smoothstep(.0012,.0034+aa,min(f.x,1.-f.x)*s.x);
    sl+=tail*vec3(.075,.085,.10);sl*=1.-.42*under;sl*=1.-.34*gap;c=mix(c,sl,k);l+=(tail*.09-under*.10)*k;
    float moss=smoothstep(.645,.70,mid.r*.5+big.g*.44+.13*(1.-h)+(fine.g-.5)*.10);c=mix(c,mix(vec3(.46,.52,.26),vec3(.68,.66,.32),fine.r),moss*.55);}
  else if(m<4.5){vec3 g=texture2D(tStroke,vec2(p.x*.9,p.y*5.2)).rgb;float k=1.-smoothstep(.008,.03,aa);c*=1.+((g.b-.5)*.30+(g.r-.5)*.26)*k;c=mix(c,c*vec3(1.16,1.08,.98),smoothstep(.62,.8,g.g)*.5);}
  else if(m<5.5){float k=1.-smoothstep(.012,.034,aa);vec3 q=laid(p,vec2(.108,.056),.0036,aa);vec3 sn=c*(.80+.36*q.x);sn=mix(sn,sn*vec3(1.10,.98,.84),step(.7,fract(q.x*7.3)));sn*=.93+.14*mid.g*st.g*2.;sn=mix(sn,c*vec3(.62,.54,.62),q.y*.80);c=mix(c,sn,k);l+=q.z*.13*k;
    float moss=smoothstep(.60,.66,mid.r*.6+big.g*.3+.20*(1.-h));c=mix(c,vec3(.60,.62,.34),moss*.62);}
  else if(m<6.5){float k=1.-smoothstep(.009,.026,aa),x=p.x/.043,id=floor(x),f=fract(x),t=hs(vec2(id,4.));vec3 g=texture2D(tStroke,vec2(p.y*.8+t*7.,p.x*5.)).rgb;
    vec3 bd=c*(.90+.32*t)*(1.+(g.b-.5)*.22+(g.r-.5)*.22);bd=mix(bd,vec3(.70,.60,.60),smoothstep(.74,.9,g.g+.12*mid.r)*.26);float gap=1.-smoothstep(.0014,.0036+aa,min(f,1.-f)*.043);bd*=1.-.55*gap;
    vec2 nl=vec2((f-.5)*.043,(fract(p.y/.115)-.5)*.115);bd*=1.-.45*(1.-smoothstep(.0022,.0040+aa,length(nl)));c=mix(c,bd,k);l+=.08*(1.-smoothstep(.0036,.010,f*.043))*k;}
  else{vec3 g=texture2D(tStroke,vec2(p.y*1.1,p.x*6.)).rgb;float r=fract(p.y/.085+(g.r-.5)*.5);c*=.78+.40*g.b*.6+.22*g.r;c=mix(c,vec3(.96,.80,.48),smoothstep(.66,.86,g.g)*.5);c*=1.-.32*smoothstep(.72,.97,r);l+=.08*(1.-smoothstep(.03,.22,r));}
  // tucked under the eaves it is dark and cool; by the grass, damp and a little green
  if(m<2.5||m>4.5&&m<6.5){float ea=smoothstep(.80,1.02,h+(st.r-.5)*.07);c*=1.-ea*vec3(.32,.28,.18);l-=ea*.06;float dp=1.-smoothstep(.02,.20,h+(st.b-.5)*.10+(mid.r-.5)*.14);c=mix(c,c*vec3(.72,.76,.64),dp*.75);}
}
// everything that grows, painted close: ribs, veins, the light and dark side of a fold, bark in ridges
#ifdef ACTOR
vec3 skinOf(float s){float h=fract(s*13.7+.31)*5.;return h<1.?vec3(.95,.74,.58):h<2.?vec3(.86,.60,.43):h<3.?vec3(.70,.45,.31):h<4.?vec3(.97,.79,.65):vec3(.50,.31,.23);}
vec3 hairOf(float s){float h=fract(s*27.1+.17)*5.,d=fract(s*13.7+.31)*5.;vec3 c=h<1.?vec3(.27,.15,.12):h<2.?vec3(.46,.22,.12):h<3.?vec3(.15,.11,.14):h<4.?vec3(.72,.46,.20):vec3(.60,.25,.12);return d>2.&&d<3.||d>4.?vec3(.13,.09,.11):c;}
float seg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
void folk(inout vec3 c,inout float l,vec3 st,vec3 fine,vec4 dx,vec4 dy,vec3 n){
  vec4 fa=abs(dx)+abs(dy);vec2 fw=fa.xy;
  float m=floor(vS.z+.001),o=floor(fract(vS.z+.001)*10.+.01),aa=max(fw.x,fw.y)*.75,s=vSeed;vec2 p=vS.xy;
  l=dot(n,uSun)*.56+.42+(st.r-.5)*.12+(fine.g-.5)*.07;
  if(m<22.5){vec3 sk=o==3.&&m<21.5||vSeed==.3?vec3(.86,.58,.42):skinOf(s);c=sk*(.97+.08*fine.g);
    if(m>21.5){if(o>.5)c*=vec3(1.05,.88,.84);return;}
    float K=o,sm=vWin;vec3 hr=K==3.?vec3(.93,.90,.86):hairOf(s);bool lady=K==1.||K==5.||K==6.,kid=K==2.||K==6.;
    c=mix(c,c*vec3(.90,.74,.78),smoothstep(-.55,-.95,p.y)*.7);c*=mix(1.,.80,smoothstep(.34,.70,p.y)); // under the jaw, under the hair
    if(vS.w<.05)return;
    float far=smoothstep(.05,.13,aa),big=1.+clamp((aa-.03)*2.6,0.,.40);vec2 q=vec2(abs(p.x),p.y);
    // warmth in the cheeks, on the nose
    c=mix(c,c*vec3(1.12,.66,.62)+vec3(.03,.0,.0),exp(-dot((q-vec2(.56,-.17))/vec2(.21,.16),(q-vec2(.56,-.17))/vec2(.21,.16)))*(kid?.80:.62));c=mix(c,c*vec3(1.06,.80,.76),exp(-dot((p-vec2(0.,-.10))/vec2(.17,.13),(p-vec2(0.,-.10))/vec2(.17,.13)))*.55);
    if(kid){vec2 g=floor(p*17.),d=fract(p*17.)-.5;float r=hs(g+s*50.);c=mix(c,c*vec3(.80,.60,.50),(1.-smoothstep(.16,.30,length(d+(r-.5)*.5)))*step(.52,r)*step(p.y,.02)*step(-.26,p.y)*step(q.x,.62)*step(.12,q.x)*(1.-smoothstep(.02,.06,aa)));}
    if(K==0.||K==4.)c=mix(c,mix(c,hr,.40),smoothstep(-.26,-.50,p.y+.18*(1.-q.x))*.55);
    // eyes: white, iris, pupil, two lights, a lash line, a lid that blinks
    float bl=1.-smoothstep(.0,.028,abs(fract(uTime*(.21+.06*s)+s*9.)-.5)),op=mix(1.-.30*sm,.05,bl)*(K==3.?.78:1.);vec2 e=q-vec2(.350,.055),R=vec2(kid?.142:.128,(kid?.178:.156)*op)*big;
    float d=length(e/R),ed=aa/min(R.x,R.y)+.04,gz=.022*sin(uTime*.5+s*40.);vec2 ir=vec2(p.x-sign(p.x)*.350-gz,e.y+.012);float ri=.098*big;
    vec3 ic=lady?vec3(.20,.40,.42):K==3.?vec3(.25,.45,.62):vec3(.42,.25,.12);if(s>.62)ic=vec3(.34,.42,.18);
    vec3 ey=mix(vec3(.97,.95,.92)*(1.-.25*smoothstep(.2,1.,e.y/R.y)),vec3(.13,.08,.12),far);float id=length(ir);
    ey=mix(ey,mix(ic*1.35,ic*.55,smoothstep(-.6,.8,ir.y/ri)),1.-smoothstep(ri-aa,ri+aa,id));ey=mix(ey,vec3(.07,.04,.07),max(1.-smoothstep(ri*.50-aa,ri*.50+aa,id),(1.-smoothstep(.012,.02+aa,abs(id-ri)))*.6));
    ey=mix(ey,vec3(1.),1.-smoothstep(.024,.036+aa*.5,length(ir-vec2(-.036,.044)*big)));ey=mix(ey,vec3(.85),(1.-smoothstep(.010,.020+aa*.5,length(ir-vec2(.036,-.040)*big)))*.7);
    c=mix(c,c*vec3(.84,.66,.66),(1.-smoothstep(.95,1.55,length(e/(R+.025))))*.45);c=mix(c,ey,1.-smoothstep(1.-ed,1.+ed,d));
    float lw=lady?.034:.024;float up=abs(d-1.03)*min(R.x,R.y);c=mix(c,vec3(.12,.06,.09),(1.-smoothstep(lw*.5,lw*.5+aa+.010,op<.3?abs(e.y+.02+.9*e.x*e.x)*step(abs(e.x),R.x*1.1)+9.*step(R.x*1.1,abs(e.x)):up))*(op<.3?1.:smoothstep(-.02,.05,e.y)));
    if(lady)c=mix(c,vec3(.12,.06,.09),1.-smoothstep(.010,.022+aa,min(seg(e,vec2(.112,.050*op),vec2(.180,.100*op)),seg(e,vec2(.080,.100*op),vec2(.128,.165*op)))));
    // brows
    {float bx=q.x-.345,by=p.y-(.300+.045*sm+(K==3.?.03:0.)-1.05*bx*bx-(lady?.02:0.)+.03*bx),bw=(lady?.020:K==3.?.055:kid?.024:.036)*(1.-.55*smoothstep(-.02,.17,bx));c=mix(c,hr*(K==3.?1.:.72),(1.-smoothstep(bw,bw+aa+.012,abs(by)))*(1.-smoothstep(.15,.19,abs(bx)))*.92);}
    // under the nose, then the mouth: a closed smile that opens when they call out
    c=mix(c,c*vec3(.80,.60,.60),exp(-dot((p-vec2(0.,-.255))/vec2(.12,.035),(p-vec2(0.,-.255))/vec2(.12,.035)))*.55);
    {float hw=(kid?.185:.200)*(1.+.12*sm),x=p.x/hw,top=-.455+.085*x*x,bot=top-.21*sm*(1.-x*x),in_=1.-smoothstep(.96,1.04,abs(x)),tk=.017+aa*.35;
      vec3 lip=lady?mix(c,vec3(.78,.24,.26),.75):c*vec3(.86,.56,.54);if(!kid){float ld=p.y-top;c=mix(c,lip,in_*smoothstep(-.075*(1.-x*x)-.21*sm*(1.-x*x)-aa,-.05*(1.-x*x)-.21*sm*(1.-x*x),ld)*(1.-smoothstep(.035*(1.-x*x),.035*(1.-x*x)+aa+.008,ld))*(lady?.9:.6));}
      if(sm>.05){float a=smoothstep(bot-aa,bot+aa,p.y)*(1.-smoothstep(top-aa,top+aa,p.y))*in_;vec3 mo=mix(vec3(.36,.07,.10),vec3(.86,.38,.38),smoothstep(.55,.75,(top-p.y)/max(top-bot,.01)));mo=mix(mo,vec3(.98,.95,.90),smoothstep(top-.062,top-.045,p.y));c=mix(c,mo,a);}
      c=mix(c,vec3(.36,.12,.14),in_*(1.-smoothstep(tk*.5,tk+.008+aa,abs(p.y-top)))*.88);c=mix(c,c*vec3(.86,.68,.66),(1.-smoothstep(.02,.05,length(vec2(q.x-hw*1.04,p.y+.372))))*.6);}
    if(K==3.){float w=min(seg(q,vec2(.53,.05),vec2(.64,.10)),min(seg(q,vec2(.53,.02),vec2(.65,.01)),seg(q,vec2(.52,-.01),vec2(.62,-.07))));w=min(w,abs(p.y-.46+.05*cos(p.x*5.))+step(.36,q.x));c=mix(c,c*vec3(.72,.55,.54),(1.-smoothstep(.006,.020+aa,w))*.8);}
    l=max(l,.18);return;}
  if(m<23.5){if(o<4.5)c=hairOf(s);vec3 g=textureGrad(tStroke,vec2(p.x*7.+vS.w*3.,p.y*.35+vS.w*5.),dx.xy*vec2(7.,.35),dy.xy*vec2(7.,.35)).rgb;float h=sin(p.x*120.+g.g*6.+vS.w*30.)*.5+.5,k=1.-smoothstep(.10,.5,fw.x*20.);
    c*=.80+.30*g.b+(h-.5)*.30*k;c=mix(c,c*1.45+vec3(.07,.045,.025),smoothstep(.60,.78,g.r+.10*h)*.60);c+=c*(1.-smoothstep(.05,.20,abs(p.y-(o>4.5?.35:.62)+(g.g-.5)*.2)))*.38;l+=(g.r-.5)*.22;return;}
  float x=p.x*6.28319,y=p.y;vec3 b0=c;vec4 z=textureGrad(tNoise,vec2(p.x*1.7+vSeed,y*3.6+vSeed*3.),dx.xy*vec2(1.7,3.6),dy.xy*vec2(1.7,3.6));vec2 fx=fw*vec2(.2513,1.);float a2=max(fx.x,fx.y);
  if(m<24.5){ // cloth: a weave, its pattern, worn seams, folds
    if(o==1.)c=mix(c,vec3(.24,.36,.56),smoothstep(-.12-a2*90.,.12+a2*90.,sin(y*560.))*.92);
    else if(o==2.){vec2 g=vec2(p.x*26.,y*115.);g.x+=.5*mod(floor(g.y),2.);vec2 d=fract(g)-.5;c=mix(c,vec3(1.,.95,.86),(1.-smoothstep(.20,.30+a2*90.,length(d)))*(1.-smoothstep(.004,.012,a2)*.7));}
    else if(o==3.){float v=vS.w,w=fa.w+.004;vec3 cr=vec3(1.,.93,.80);float zz=abs(fract(p.x*30.)-.5)*.10;c=mix(c,cr,(1.-smoothstep(.007,.007+w,abs(v-.105-zz)))*.9);c=mix(c,cr,(1.-smoothstep(.007,.007+w,abs(v-.235)))*.8);vec2 d=vec2(fract(p.x*30.+.5)-.5,(v-.195)*9.);c=mix(c,vec3(.98,.76,.30),(1.-smoothstep(.16,.24,length(d)))*.9);c*=1.-.25*(1.-smoothstep(.02,.03+w,v));}
    else if(o==4.){float u=p.x*13.,v=y*92.;float A=smoothstep(.30,.42,abs(fract(u)-.5)),B=smoothstep(.30,.42,abs(fract(v)-.5));c*=1.-.24*A;c*=1.-.24*B;c=mix(c,vec3(.95,.82,.60),max(1.-smoothstep(.03,.07+a2*60.,abs(fract(u+.25)-.5)),1.-smoothstep(.03,.07+a2*60.,abs(fract(v+.25)-.5)))*.38);}
    else if(o==5.)c=mix(c,vec3(.72,.36,.30),(1.-smoothstep(.10,.20,abs(fract(p.x*24.)-.5)))*.62);
    else if(o==6.){c*=.84+.30*smoothstep(.35,.62,z.r+.25*(fine.g-.5));c*=1.-.30*(1.-smoothstep(.02,.045,abs(abs(p.x)-.25)));c=mix(c,vec3(.95,.76,.48),(1.-smoothstep(.0,.014,abs(abs(p.x)-.225)-.004))*step(.5,fract(y*190.))*.6);c=mix(c,c*vec3(1.25,1.2,1.12),smoothstep(.50,.62,vS.w)*(1.-smoothstep(.62,.74,vS.w))*step(abs(p.x),.12)*.6);}
    else if(o==7.){c*=.93+.14*smoothstep(.38,.60,z.g);c=mix(c,vec3(1.,.90,.72),(1.-smoothstep(.0008,.0016+a2,abs(y-.081)))*step(.45,fract(p.x*70.))*.7);}
    else if(o==8.){float v=vS.w;c*=1.-.35*(1.-smoothstep(.10,.18,length(vec2(fract(p.x*34.)-.5,(v-.12)*5.))));c=mix(c,vec3(.55,.62,.80),(1.-smoothstep(.012,.024,abs(v-.27)))*.55);}
    else if(o==9.){vec2 d=vec2((p.x-.052)*16.,(vS.w-.5)*2.);float e=max(abs(fract(p.x*16.-.33)-.5)*2.,abs(d.y));c=mix(c,c*.62,smoothstep(.80,.90,abs(d.y))*step(.4,fract(p.x*70.)));c=mix(c,vec3(.85,.30,.25),1.-smoothstep(.22,.34,length(vec2(d.x*.9,d.y))));}
    float wv=sin(x*150.)*sin(y*3400.);c*=1.+.07*wv*(1.-smoothstep(.0002,.0009,a2));c*=.93+.13*smoothstep(.36,.62,z.b*.6+z.r*.4);l+=(z.r-.5)*.34;return;}
  if(m<25.5){ // wool, stitch by stitch
    if(o==1.)c=mix(c,b0*.62+vec3(.36,.33,.28),step(.62,fract(y*62.))*.85);else if(o==2.){float v=y;c=mix(c,vec3(1.,.95,.86),smoothstep(.1280,.1286,v)*(1.-smoothstep(.1360,.1366,v))*step(abs(p.x),.6));float zg=abs(fract(p.x*18.)-.5)*.010;c=mix(c,vec3(.24,.30,.46),1.-smoothstep(.0009,.0018+a2,abs(v-.1295-zg)));}else if(o==3.)c=mix(c,vec3(1.,.94,.84),step(.72,fract(y*3.2)));
    float rw=p.y*(o==3.?26.:330.),cl=p.x*(o==3.?5.:44.),vv=abs(fract(cl)-.5)*2.,sn=fract(rw+vv*.8),k=1.-smoothstep(.14,.5,max(fw.y*(o==3.?26.:330.),fw.x*(o==3.?5.:44.)));c*=1.+k*(.24*(smoothstep(.0,.35,sn)-smoothstep(.65,1.,sn))-.14-.18*smoothstep(.75,1.,vv));c*=.95+.10*z.g;l+=(z.r-.5)*.20;return;}
  if(m<26.5){c*=.86+.26*fine.g;c=mix(c,c*1.5+vec3(.05,.04,.03),smoothstep(.62,.80,fine.r)*.35);l+=.18*smoothstep(.80,.95,dot(n,normalize(uSun+vec3(0.,.5,.5))));return;}
  if(m<27.5){float r=vS.w*30.+(st.r-.5)*.6,t=p.x*64.,k=1.-smoothstep(.25,.8,max(fa.w*30.,fw.x*64.));float wv=smoothstep(.1,.5,abs(fract(r)-.5)*2.)*(.5+.5*sin((t+floor(r)*.5)*6.28319));c*=.90+k*(.26*wv-.06)+.14*(fine.g-.5);c=mix(c,vec3(1.,.90,.62),smoothstep(.64,.84,fine.r)*.35);l+=(z.g-.5)*.2;return;}
  c*=.92+.12*smoothstep(.35,.6,z.r);l+=(z.g-.5)*.22+.30*smoothstep(.86,.97,dot(n,normalize(uSun+vec3(0.,.35,.45))));c=mix(c,c*vec3(.80,.66,.60),smoothstep(.60,.70,z.g)*.35);}
#endif
void verdure(inout vec3 c,inout float l,vec3 st,vec3 fine,vec2 fw,vec3 n){
  float m=floor(vS.z+.001);if(m<9.5||m>20.5)return;float u=vS.x,v=vS.y,a=abs(u),ph=vS.w;
  if(m<10.5){float k=1.-smoothstep(.10,.40,fw.y);c*=u>0.?1.075:.91;l+=(u>0.?.05:-.05);
    float rib=1.-smoothstep(.05,.05+.10+fw.x,a),ve=abs(fract((v*1.15-a*.42)*5.5+ph)-.5)*2.;c+=c*(rib*.24*(1.-v*.6)+(1.-smoothstep(.10,.34+fw.y*6.,ve))*.10*step(.12,a))*k;
    c=mix(c,c*vec3(.80,.70,.78),smoothstep(.72,1.,a)*.38*k);c*=.84+.24*smoothstep(0.,.45,v);
    {vec3 g=texture2D(tStroke,vec2(v*.42+ph*3.,u*.30+ph*7.)).rgb;float k2=1.-smoothstep(.05,.22,fw.y);c*=1.+(g.b-.5)*.30*k;c=mix(c,c*vec3(.70,.60,.62),smoothstep(.66,.72,g.r)*.40*k2);
    float net=abs(fract((v*.7+a*.9)*17.+ph)-.5)*2.;c+=c*(1.-smoothstep(.10,.45,net))*.07*k2;c+=c*smoothstep(.80,.98,a)*step(.5,fract(ph*5.3))*.16*k2;}
    c=mix(c,c*vec3(1.12,.86,.62),smoothstep(.62,.70,fine.r*.55+v*.35)*step(.62,ph)*.7);l+=.16*max(dot(-n,uSun),0.);}
  else if(m<11.5){c*=mix(vec3(.62,.62,.66),vec3(1.14,1.11,.95),smoothstep(-.05,.85,v));c*=u>0.?1.05:.93;c+=c*(1.-smoothstep(.10,.30+fw.x,a))*.13;c=mix(c,c*vec3(1.16,.98,.66),smoothstep(.70,1.,v)*step(.55,ph)*.75);c*=.93+.16*fract(ph*7.7);l+=.10*max(dot(-n,uSun),0.);}
  else if(m<12.5){float s=texture2D(tStroke,vec2(v*.30+ph,u*.55+ph*3.)).b;c*=.80+.26*smoothstep(0.,.5,v);c*=1.+(s-.5)*.24;c=mix(c,c*vec3(.86,.62,.66),(1.-smoothstep(.04,.34,v))*.65);c+=c*(1.-smoothstep(.04,.16+fw.x,a))*.10*(1.-v);c=mix(c,min(c*1.14+.03,1.),smoothstep(.66,1.,a)*.5);}
  else if(m<13.5){vec3 g=texture2D(tStroke,vec2(v*1.7+ph,u*.62+sin(v*9.+u*2.)*.05)).rgb;float r=smoothstep(.30,.62,g.b*.6+g.r*.5);c*=mix(vec3(.60,.56,.68),vec3(1.26,1.18,1.06),r);l+=(r-.5)*.14;
    vec4 z=texture2D(tNoise,vec2(u*.16+ph,v*1.4));float ms=smoothstep(.56,.62,z.r*.6+z.g*.25+.16*(1.-smoothstep(0.,.35,v))+.05*n.y);c=mix(c,mix(vec3(.42,.46,.24),vec3(.66,.64,.32),fine.g),ms*.62);}
  else{vec4 z=texture2D(tNoise,vRest.xy*1.7+vRest.z*1.1);c*=.78+.40*smoothstep(.40,.60,z.g+(fine.g-.5)*.3);l=mix(l,.42+.25*n.y,.6);}
}
#ifdef WHALE
uniform vec3 uSkyM;
// its skin: slate over blue, clouded and scratched, throat pleats, a ragged tide line where the back meets the belly. returns how wet it lies
float hide(inout vec3 c,inout float l,vec3 st,vec3 fine,vec3 n){
  float m=floor(vS.z+.5);vec4 z=texture2D(tNoise,vRest.xy*1.15+vRest.z*.7),y=texture2D(tNoise,vRest.xz*3.1+vRest.y*1.7);if(m<.5)return .4;
  vec3 back=mix(vec3(.085,.17,.32),vec3(.17,.35,.54),smoothstep(.40,.62,z.r+(st.r-.5)*.22));back=mix(back,vec3(.30,.50,.64),smoothstep(.62,.72,z.g+(fine.g-.5)*.25)*.55);
  float px=fwidth(vRest.x)+fwidth(vRest.y)+fwidth(vRest.z),near=1.-smoothstep(.004,.018,px);
  // old scratches, long and pale, and round scars
  float sc=texture2D(tStroke,vec2(vRest.x*.55+vRest.y*1.3,vRest.y*2.3-vRest.x*.9+vRest.z)).b,sr=smoothstep(.90,.96,sc)*smoothstep(.46,.56,y.r);back=mix(back,vec3(.60,.70,.78),sr*.45*near);
  back=mix(back,vec3(.66,.74,.80),smoothstep(.71,.76,y.g)*.55*near);
  if(m<1.5){float u=vS.y,b=smoothstep(-.035,.035,vS.w+(st.g-.5)*.16+(z.g-.5)*.22+(fine.r-.5)*.06);
    vec3 bel=mix(vec3(.97,.90,.84),vec3(.80,.78,.84),smoothstep(.45,.60,z.r+(st.r-.5)*.2));bel=mix(bel,vec3(.96,.74,.70),smoothstep(.56,.66,y.r)*.35);
    float pl=smoothstep(.03,.08,u)*(1.-smoothstep(.47,.60,u+(fine.g-.5)*.05)),fa=fwidth(vS.x)*28./3.14159,g=.5+.5*cos(vS.x*56.);bel=mix(bel,vec3(.42,.36,.50),smoothstep(.62,.90,g)*pl*.80*(1.-smoothstep(.35,.9,fa)));l-=smoothstep(.5,1.,g)*pl*b*.10;
    vec3 mouth=vec3(.07,.10,.19);float dn=-sin(vS.x),smile=1.-smoothstep(.6,1.,abs(dn-(.04-.22*u+.9*max(0.,u-.17)))/(.050*(1.-smoothstep(.13,.245,u))+.0001));smile*=step(u,.245);c=mix(mix(back,bel,b),mouth,smile);}
  else if(m<2.5){float w=max(vS.w,smoothstep(.52,.62,z.g*.7+vS.y*.45));c=mix(back,vec3(.94,.90,.87)*(.88+.2*y.r),w*.9);c=mix(c,vec3(.98,.93,.88),smoothstep(.55,.95,vS.x)*.40);}
  else if(m<3.5){float e=smoothstep(.45,.58,y.r*.5+z.g*.5+abs(vS.x)*-.10+(st.r-.5)*.12);c=mix(back,vec3(.93,.92,.92),vS.w*e*.90);c=mix(c,back*.55,smoothstep(.78,1.,abs(vS.x))*.55);}
  else c*=.85+.35*fine.g;
  // sea still running off it in sheets
  float run=texture2D(tNoise,vec2(vRest.x*1.5+vRest.z*2.,vRest.y*.5+uTime*.55)).g+(st.b-.5)*.10;c=mix(c,c*1.18+vec3(.03,.09,.11),smoothstep(.56,.64,run)*.55);
  return m>3.5?.10:.55+.75*smoothstep(.54,.62,run);}
#endif
void main(){
  vec2 fw_=fwidth(vS.xy);
  #ifdef ACTOR
  vec4 dX_=dFdx(vS),dY_=dFdy(vS);
  #endif
  #ifdef CLIP
  if(vW.y<uClip)discard;
  #endif
  #ifdef DEPTH
    gl_FragColor=vec4(1.);
  #elif defined(HEIGHT)
    gl_FragColor=vec4(vW.y,0.,0.,1.);
  #elif defined(UNDER)
    float y=vW.y-uWaterY;if(y>.0){gl_FragColor=vec4(vC*vec3(.55,.56,.60),y);return;}
    vec3 n=normalize(vN);if(!gl_FrontFacing&&vM.w>=0.)n=-n;vec3 c=vC;float l=.55+.45*max(dot(n,uSun),0.);
    if(vM.w<0.){vec2 p=vW.xz;vec4 z=texture2D(tNoise,p*.23),f=texture2D(tNoise,p*1.31+.2);
      // sand combed by the swell, stones, and weed that leans with it
      float rp=sin(dot(p,vec2(.55,.83))*46.+z.r*22.+f.r*3.);c=mix(vec3(.90,.76,.55),vec3(.98,.88,.68),f.g)*(1.+.085*rp*smoothstep(-.6,-.02,y));
      float st=smoothstep(.54,.62,z.g+.18*f.r-.05),rk=smoothstep(.72,.35,f.b);vec3 rock=mix(vec3(.30,.26,.30),vec3(.62,.52,.47),f.g)*(.55+.6*rk);c=mix(c,rock,st*rk*.9);
      float wd=smoothstep(.55,.66,texture2D(tNoise,p*.31+.6).r+.16*(f.r-.5))*smoothstep(-.05,-.20,y);vec2 wq=p*vec2(3.1,1.2)+vec2(sin(uTime*1.1+p.x*3.+p.y*2.)*.035,0.);c=mix(c,mix(vec3(.10,.17,.12),vec3(.30,.40,.18),texture2D(tNoise,wq).g*1.4-.2),wd*.88);
      float cl=smoothstep(.86,.66,n.y)*smoothstep(-.03,-.14,y);float bd=fract(sin(floor((y+f.r*.04)*9.)*12.9)*43.7);c=mix(c,mix(vec3(.38,.27,.30),vec3(.66,.46,.38),bd)*(.7+.6*f.g)*mix(vec3(1.),vec3(.72,.95,.70),.6),cl*.85);}
    gl_FragColor=vec4(c*l*1.12,y);
  #else
  vec3 n=vN/max(length(vN),1e-5),V=normalize(uCam-vW);if(!gl_FrontFacing&&vM.w>0.&&dot(n,V)<-.3)n=-n;
  // brush dabs that belong to the surface: chosen by its facing, fixed to where it rests
  vec3 b=pow(abs(n),vec3(5.));b/=b.x+b.y+b.z;vec3 q=vRest*.34+vSeed*.37;
  vec3 st=texture2D(tStroke,q.zy*vec2(1.,1.25)).rgb*b.x+texture2D(tStroke,q.xz).rgb*b.y+texture2D(tStroke,q.xy*vec2(1.,1.25)).rgb*b.z;
  vec3 fine=texture2D(tStroke,(vRest.xy+vRest.zz*vec2(.7,.4))*1.9).rgb;
  bool land=vM.w<0.,sand=land&&vM.z<-.5;
  float sh=shadowAt(vW+n*.03,.0016);
  float l=dot(n,uSun);l=l*.62+.38+(st.r-.5)*(sand?.12:.3)+(fine.g-.5)*.07;
  vec3 c=vC;
  #ifdef WHALE
  float gloss=hide(c,l,st,fine,n);
  #else
  #ifdef ACTOR
  if(vS.z>20.5)folk(c,l,st,fine,dX_,dY_,n);
  #else
  fabric(c,l,st,fine,fw_);verdure(c,l,st,fine,fw_,n);
  #endif
  #endif
  l=min(l,mix(.12+(st.r-.5)*.12,1.,sh));
  // three values with a slightly dry edge between them
  float w=.03+fwidth(l)*.6,k1=smoothstep(.27-w,.27+w,l),k2=smoothstep(.6-w,.6+w,l),k3=smoothstep(.93-w,.93+w,l);
  float wet=0.;
  if(land){
    if(sand){c=mix(vec3(.93,.77,.56),vec3(.98,.86,.67),st.g);c=mix(c,vec3(.72,.55,.46),smoothstep(.84,.88,fine.r)*.5);}
    else{ // turf hangs over the edge in a ragged brushed line; under it the cliff lies in layers
      float e=vM.z+(st.g-.5)*.5+(fine.r-.5)*.2;
      float yy=vRest.y+(st.b-.5)*.03+sin(vRest.x*2.+vRest.z*3.)*.012,bd=fract(yy*7.+vSeed*3.),bn=fract(sin(floor(yy*7.+vSeed*3.)*12.9)*43.7);
      c=mix(c*vec3(.80,.72,.80),c*vec3(1.30,1.16,1.0)+.035,bn);c=mix(c,c*.72,smoothstep(.86,.95,bd));c*=.90+.24*smoothstep(.35,.65,fine.g);
      c=mix(c,vT*.70,smoothstep(.31,.35,e));c=mix(c,vT,smoothstep(.56,.62,e));
      c=mix(c,vT*vec3(1.10,1.08,.84)+vec3(.02,.02,0.),smoothstep(.60,.64,fine.g*.4+st.b*.6)*vM.z);
      {vec3 g1=texture2D(tStroke,vRest.zx*vec2(1.9,4.6)+st.rg*.03).rgb,g2=texture2D(tStroke,vRest.zx*vec2(3.7,8.3)+.4).rgb;vec4 z=texture2D(tNoise,vRest.xz*.55);float t=smoothstep(.50,.62,e);c*=1.+t*((g1.b-.5)*.34+(g2.r-.5)*.22);c=mix(c,c*mix(vec3(.74,.84,.66),vec3(1.10,1.02,.80),smoothstep(.38,.62,z.r)),t*.55);}}
    // the tide mark: sea, and any great wave that has just been here, leave it dark and shining
    float mark=uWaterY+.045+(st.r-.5)*.03+.02*sin(uTime*.9+vW.x*1.7+vW.z);
    for(int i=0;i<${NSURGE};i++){vec4 s=uSurge[i];if(s.w==0.)continue;float r=distance(vW.xz,s.xy),a=uWave.w-s.z-(r-.3)/1.75;if(a>-.15)mark+=smoothstep(-.15,.2,a)*exp(-a*.22-r*.12)*s.w*1.15;}
    wet=1.-smoothstep(mark-.012,mark+.012,vW.y);c=mix(c,c*vec3(.66,.62,.70),wet*(sand?.75:.55));}
  c*=1.+(st.g-.5)*.16;c+=(st.r-.5)*vec3(.075,.01,-.07);
  c*=1.-.2*uWet;
  vec3 shade=c*uShM+uShA,half_=c*uHaM+uHaA,lit=c*uLiM,top=c*uTopM+vec3(.05,.04,.01)*(1.-uDusk);
  // light thrown back up by the water on undersides near it
  float thr=smoothstep(.62,.0,vW.y-uWaterY)*(.55-.45*n.y)*(1.-uDusk*.8);shade+=vec3(.02,.13,.13)*thr;
  // and the ripples' own net of light, thrown up on hulls and undersides
  vec3 net=vec3(0.);if(thr>.02&&vW.y>uWaterY-.02){float cq=textureLod(tCs,(vW.xz+vec2(vW.y*.9,vW.y*.5))*.345,1.2).r;net=uLiM*vec3(.30,.36,.30)*max(cq-.95,0.)*thr*(1.-uStorm)*(1.-.75*uDusk);}
  {float up=n.y*.5+.5,dq=1.-uDusk*.55;vec3 sk=mix(uFogC,vec3(.36,.60,1.),.62)*uShM*1.5;shade+=c*sk*up*up*.30*dq;half_+=c*sk*up*.08*dq;
    float low=exp(-max(vRest.y-.25,0.)*1.5);shade+=c*uLiM*mix(vec3(.62,.46,.26),vec3(.44,.52,.16),land?0.:.6)*(1.-up)*low*.34*(1.-uStorm*.6)*dq;}
  vec3 o=mix(mix(mix(shade,half_,k1),lit,k2),top,k3);
  if(!land){float rl=smoothstep(.52,.80,1.-abs(dot(n,V))+(st.r-.5)*.22)*smoothstep(.15,.55,dot(n,uSun)+.12)*sh*(1.-uDusk*.7)*(1.-uStorm*.8);o+=(c*.75+.10)*uLiM*rl*.55;}
  #ifdef ACTOR
  if(vS.z>20.5)o=mix(o,half_,(vS.z<22.5?.50:.30)*(1.-k2)); // a painter keeps the people readable in the shade
  if(vS.z>20.5)o=mix(o,c*vec3(.88,.62,.46)*(.62+.38*smoothstep(-.3,.7,dot(n,V))),.52*uDusk*(1.-.6*k2)); // and lantern light finds them after sunset
  #endif
  o+=net*(c+.15);
  // the low sun comes through leaves and round edges
  float back=pow(max(dot(-V,uSunD),0.),3.),edge=smoothstep(.45,.75,1.-abs(dot(n,V))+(st.r-.5)*.3);
  o+=uSunC*(back*.55*(land?.15:.35+.65*vM.z)*(c+.1)*(.35+.65*sh)+back*edge*.35*sh);
  #ifdef WHALE
  {vec3 H=normalize(V+uSun);float hs=dot(n,H)+(st.r-.5)*.10+(fine.b-.5)*.05,fr=pow(1.-max(dot(n,V),0.),2.6);o=mix(o,mix(uSkyM,vec3(1.),.18),min(fr*gloss*.62,.6)*(.55+.45*smoothstep(.35,.6,st.g)));o+=(uSunC*.7+vec3(.25))*(smoothstep(.930,.950,hs)*.34+smoothstep(.978,.990,hs)*.55)*gloss*(.25+.75*sh)*(1.-.6*uDusk)*(1.-.7*uStorm);}
  #endif
  float rim=smoothstep(.5,.62,dot(n,normalize(vec3(.45,.5,-.74)))+(st.r-.5)*.3);o+=c*vec3(.20,.26,.40)*rim*uDusk;
  // wet things shine with the sky
  float sheen=pow(1.-max(dot(n,V),0.),2.)*max(uWet*.7*max(n.y,0.),wet*.5);o=mix(o,uFogC*1.05,sheen*smoothstep(.3,.6,st.g));
  // lantern light, stepped like the rest
  float g=glowAt(vRest.xz+n.xz*.12)*(1.1-.35*smoothstep(.5,1.6,vRest.y));g*=.72+.4*max(n.z,n.y*.8)+(st.r-.5)*.5;
  float gs=.26*smoothstep(.08,.14,g)+.27*smoothstep(.27,.34,g)+.27*smoothstep(.6,.7,g)+.1*g;
  o+=gs*(c*vec3(1.02,.66,.34)+vec3(.09,.035,.0))*uGlowK.x;
  o+=(c+.08)*vec3(1.,.8,.5)*beamAt(vW.xz)*.9*smoothstep(2.2,.6,vW.y);
  o+=(c+.12)*vec3(.62,.74,.95)*uFlash*(.14+.40*k2);
  if(vM.y>0.){float on=vSeed>=9.?1.:max(smoothstep(0.,.25,uDuskAge-vWin*1.7)*uGlowK.y,uGlowK.z*step(vWin,.62));float fl=.94+.06*sin(uTime*3.1+vSeed*30.);if(vM.y>.92&&vM.y<.97)on=1.;
    vec3 off=vM.y>.98||vM.y<.78?o:mix(vec3(.24,.27,.4),o,.35);
    if(floor(vS.z+.001)==9.){ // a pane: sky lying in it by day, curtains and a warm room behind it by night
      vec2 u=vS.xy+(st.rg-.5)*.10;float cu=smoothstep(.50,.60,abs(u.x)+.16*cos(u.y*2.+1.)+(vWin-.5)*.24)*step(.18,vWin),va=smoothstep(.62,.70,u.y+.07*cos(u.x*12.))*step(.45,vWin);
      vec3 sky=mix(vec3(.17,.24,.38),mix(uFogC,vec3(.42,.62,.78),.45)*(1.-.75*uDusk),smoothstep(-.9,1.1,u.y+u.x*.35)*.80);sky+=vec3(.20,.22,.22)*(smoothstep(.10,.16,fract(u.x*.42+u.y*.30+vWin))-smoothstep(.26,.32,fract(u.x*.42+u.y*.30+vWin)))*(1.-uDusk);
      off=mix(sky,vec3(.93,.86,.76)*(uShM*.7+.25*k2),max(cu,va)*.72);
      vec3 room=mix(vec3(1.,.90,.62),vec3(.96,.58,.27),smoothstep(-.1,1.15,length(u*vec2(.8,.9)+vec2(0.,.15))));room=mix(room,vec3(.93,.55,.30),max(cu,va)*.75)*(1.+.12*max(uDusk,uGlowK.z*.6));o=mix(off,room*fl,on);}
    else o=mix(off,(vM.y>.92&&vM.y<.97?vC*vec3(1.08,1.,.85):vM.y<.78?vec3(.98,.80,.50):vec3(1.,.83,.5))*fl*(vM.y<.78?mix(.80,1.,k2):1.)+vec3(.0,.06,.1)*fine.r,on);if(vM.y>.78)o+=vec3(1.,.62,.24)*.22*on*max(uDusk,uGlowK.z*.6);}
  o*=1.+(fine.b-.5)*.075;
  #ifdef WHALE
  if(any(isnan(o)))o=c*uHaM;if(any(isnan(o)))o=uFogC*.5;gl_FragColor=vec4(min(max(airy(o,vW),vec3(0.)),vec3(6.)),uClip>-5.?.5:1.);
  #else
  if(any(isnan(o)))o=c*uHaM;if(any(isnan(o)))o=uFogC*.5;gl_FragColor=vec4(min(max(airy(o,vW),vec3(0.)),vec3(6.)),1.);
  #endif
  #endif
}`;

/* ---------- maps seen from above ---------- */
export const shoreV=`
attribute vec4 iP;attribute vec4 iQ;uniform float uTime,uCalm,uDuskAge;uniform vec4 uMap,uGlowK;varying vec2 vP;varying float vR;
void main(){float t=uTime-iQ.x,k=clamp((uTime-iQ.y)/.62,0.,1.);
  float s=iP.w;float on=(iQ.w>=9.?smoothstep(.35,.6,t):max(uGlowK.z,smoothstep(0.,.35,uDuskAge-fract(iQ.w*5.3)*2.4)*uGlowK.y)*smoothstep(0.,.5,t))*(1.-k);vR=on*(.95+.05*sin(uTime*3.1+iQ.w*30.));vP=position.xy;
  vec2 w=iP.xy+position.xy*s;gl_Position=vec4((w-uMap.xy)/uMap.z,0.,1.);}`;
export const shoreF=`precision highp float;varying vec2 vP;varying float vR;void main(){float d=length(vP);gl_FragColor=vec4(vR*pow(max(0.,1.-d),2.2)*1.25);}`;
// what lies on the skin of the water. r foam, g living light, b something dark below. iA: x z size turn. iB: born life kind strength
export const markV=`
attribute vec4 iA,iB;uniform float uTime;uniform vec4 uMap;varying vec2 vP,vO;varying vec4 vB;varying float vA,vS;
void main(){float a=uTime-iB.x,k=iB.z;vB=iB;vA=a;vP=position.xy;float s=iA.z;
  if(a<0.||a>iB.y||iB.w==0.)s=0.;else if(k<.5)s*=.35+(1.-exp(-a*1.15))*3.4;else if(k<1.5)s*=1.+a*.55;vS=s;
  float c=cos(iA.w),n=sin(iA.w);vec2 q=position.xy*s*1.05;if(k>1.5&&k<4.5)q.y*=k>3.5?.62:.5;q=vec2(q.x*c-q.y*n,q.x*n+q.y*c);
  vO=iA.xy+q;gl_Position=vec4((vO-uMap.xy)/uMap.z,0.,1.);}`;
export const markF=`precision highp float;uniform sampler2D tNoise;uniform float uTime;varying vec2 vP,vO;varying vec4 vB;varying float vA,vS;
void main(){float k=vB.z,f=1.-vA/vB.y;vec3 o=vec3(0.);float d=length(vP)*1.05;vec4 z=texture2D(tNoise,vO*.62),y=texture2D(tNoise,vO*1.7+.3);
  if(k<.5){float th=(.035+vA*.034)/max(vS,.1),j=(z.g-.5)*.13;float h=exp(-pow((d-.96+j)/th,2.))+.55*exp(-pow((d-.64+j)/(th*.8),2.));h*=vB.w*exp(-vA*1.25)*smoothstep(1.04,.98,d);o=vec3(h,h*.8,0.);}
  else if(k<1.5){float h=(1.-smoothstep(.35,1.,d))*f*vB.w;float br=smoothstep(.62-.34*f*f,.80-.34*f*f,z.g*.55+y.g*.55);o=vec3(h*br,h*(.35+.75*y.g)*(.4+.6*br),0.);}
  else if(k<2.5){vec2 l=vP*vec2(1.,.5)*1.05;l.y+=sin(l.x*6.-uTime*7.+vB.w*9.)*.06*(.6-l.x);float bw=.17*sqrt(max(0.,1.-pow(abs(l.x*1.05-.18)*1.35,2.)));float tail=l.x<-.52&&l.x>-.95?(-.48-l.x)*.62:0.;o.b=(1.-smoothstep(-.02,.03,abs(l.y)-max(bw,tail)))*min(vB.w,.8)*.8;}
  else if(k<3.5){o.b=(1.-smoothstep(.55,.95,d+(z.g-.5)*.2))*vB.w*.7;}
  else if(k<4.5){vec2 l=vP*vec2(1.,.62);float b=.20*pow(max(0.,1.-pow(abs(l.x-.22)*1.28,2.2)),.6);float tl=smoothstep(-.45,-.85,l.x)*step(-1.,l.x)*.36*(1.-.6*smoothstep(-.86,-1.,l.x));float pk=.30*exp(-pow((l.x-.22+abs(l.y)*.8)*9.,2.));
    o.b=(1.-smoothstep(-.06,.05,abs(l.y)-max(max(b,pk*step(abs(l.y),.42)),max(tl,.05*step(-.8,l.x)*step(l.x,.6)))))*vB.w;}
  else{float e=smoothstep(1.,.3,d+(z.r-.5)*.7);o=vec3(e*f*vB.w*smoothstep(.62-.4*f,.75-.3*f,z.g+z.b*.25),e*f*vB.w*.8,0.);}
  gl_FragColor=vec4(o,1.);}`;

/* ---------- sky ---------- */
export const skyV=`uniform vec3 uCr,uCu,uCf;uniform vec4 uPj;varying vec3 vD;void main(){vD=uCf+uCr*(position.x/uPj.x)+uCu*((position.y+uPj.z)/uPj.y);gl_Position=vec4(position.xy,1.,1.);}`;
export const skyF=`precision highp float;
uniform float uTime,uSkyT,uStorm,uFlash,uStars,uClouds,uDusk;uniform vec3 uSkyZ,uSkyM,uSkyH,uSunD,uSunC,uCloudL,uCloudD,uFogC;uniform vec4 uMoonD,uBow,uShA0[2],uShB0[2];uniform vec4 uBoltD;uniform sampler2D tStroke,tNoise,tCloud;varying vec3 vD;
// one bank of cloud: four values and a lit edge, laid on in dabs
vec3 bank(vec3 c,vec2 u,vec3 st,float sd,float far,float amt,float ero){
  if(u.y<.004||u.y>.985)return c;vec2 w=u+(st.rg-.5)*vec2(.0075,.020);vec4 k=texture2D(tCloud,w);if(k.r<.05)return c;
  float a=smoothstep(.34,.60,k.r)*smoothstep(ero-.08,ero+.08,k.b+(st.b-.5)*.10+.09),g=k.g/max(k.r,.2)+(st.g-.5)*.17+(st.b-.5)*.09;
  vec3 deep=uCloudD*vec3(.84,.83,.95),L=uCloudL,cc=mix(deep,uCloudD,smoothstep(.20,.26,g));
  cc=mix(cc,mix(uCloudD,L,.52),smoothstep(.39,.45,g));cc=mix(cc,mix(L,uSkyH,.12),smoothstep(.56,.62,g));cc=mix(cc,min(L*1.07+.02,1.),smoothstep(.76,.82,g));
  cc=mix(cc,mix(uCloudD,uSkyH,.55),(1.-smoothstep(.05,.34,u.y+(st.r-.5)*.08))*.55); // warm air lies along the foot
  float thin=1.-smoothstep(.42,.88,k.b),lf=pow(sd,5.);cc=min(cc+uSunC*(thin*lf*.40+lf*.03),mix(vec3(1.,.93,.78),vec3(1.),uDusk));
  if(uMoonD.w>.01){float ml=pow(max(dot(normalize(vD),uMoonD.xyz),0.),7.);cc+=vec3(.34,.38,.52)*ml*(thin*.9+.25)*uMoonD.w;}
  return mix(c,mix(cc,mix(uSkyH,uSkyM,.25),far),a*amt);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){vec3 d=normalize(vD);float az=atan(d.x,-d.z)*.15915,el=d.y;
  vec3 st=textureGrad(tStroke,vec2(az*5.,el*2.4),vec2(.002),vec2(.002)).rgb;
  float e=max(el,0.)+(st.r-.5)*.045;vec3 c=mix(uSkyH,uSkyM,smoothstep(.0,.20,e));c=mix(c,uSkyZ,smoothstep(.13,.60,e));
  #ifndef LOWQ
  {float big=texture2D(tNoise,vec2(az*3.+uSkyT*.0006,el*1.1)).r;c*=1.+(big-.5)*.16*smoothstep(.02,.25,el);c=mix(c,c*vec3(.86,1.02,1.08),smoothstep(.50,.62,big+(st.g-.5)*.2)*.45*(1.-uStorm));}
  #endif
  float tw=4.*uDusk*(1.-uDusk)*(1.-uStorm);if(tw>.01){vec3 g=mix(vec3(1.,.50,.20),vec3(.86,.25,.42),smoothstep(.0,.13,e));g=mix(g,vec3(.42,.20,.56),smoothstep(.09,.27,e));g=mix(g,vec3(.10,.12,.42),smoothstep(.22,.58,e));c=mix(c,g,tw*.72);}
  float sd=max(dot(d,uSunD),0.);c+=uSunC*(pow(sd,7.)*.13+pow(sd,60.)*.24+(st.g-.5)*.10*pow(sd,6.));
  {float r=acos(min(sd,1.))+(st.r-.5)*.045;c+=uSunC*(.07*smoothstep(.36,.33,r)+.08*smoothstep(.215,.195,r)+.12*smoothstep(.115,.10,r))*(1.-uStorm)*(1.-uDusk);}
  c=mix(c,vec3(1.,.97,.86),smoothstep(.99885,.9990,sd+(st.b-.5)*.0002)*min(1.,uSunC.r*1.6)*(1.-uStorm));
  if(uStars>.01&&el>0.){float mw=texture2D(tNoise,vec2(az*2.4+el*.9,el*1.3-az)).r;float band=exp(-pow((el-.55-az*1.6)*3.4,2.));float dust=texture2D(tNoise,vec2(az*5.1-el*1.7,el*2.6+az*1.3)).g+(st.g-.5)*.16,core=exp(-pow((el-.55-az*1.6)*7.5,2.));
    c+=(mix(vec3(.10,.17,.42),vec3(.42,.20,.50),smoothstep(.40,.62,mw))*band*smoothstep(.26,.70,mw+(st.r-.5)*.16)*.66+vec3(.40,.34,.36)*core*smoothstep(.42,.60,mw))*mix(.34,1.,smoothstep(.68,.42,dust))*uStars;
    c+=vec3(.03,.20,.22)*exp(-pow((el-.16)*6.,2.))*(.55+.9*(mw-.5)+(st.r-.5)*.4)*uStars;
    for(int i=0;i<2;i++){float S=i==0?150.:64.;vec2 g=vec2(az*S*2.4,el*S*.55),id=floor(g),f=fract(g)-.5;float r=h2(id+float(i)*7.);if(r>.80-.18*band){vec2 o=(vec2(h2(id+3.),h2(id+9.))-.5)*.6;float tw=.65+.35*sin(uTime*(1.5+r*3.)+r*90.);float L=length((f-o)*vec2(1.,1.2));float hu=h2(id+5.);if(i==1&&r>.955){vec2 q=abs((f-o)*vec2(1.,1.2));c+=vec3(.75,.82,1.)*(smoothstep(.022,.0,q.x)*smoothstep(.30,.02,q.y)+smoothstep(.022,.0,q.y)*smoothstep(.30,.02,q.x))*tw*uStars*.75;}c+=mix(vec3(1.,.86,.68),vec3(.74,.86,1.),smoothstep(.35,.75,hu))*smoothstep(i==0?.10:.085,.02,L)*tw*uStars*(i==0?.75:1.)*smoothstep(0.,.12,el);}}}
  if(uMoonD.w>.01){float m=dot(d,uMoonD.xyz);c+=vec3(.46,.54,.72)*(pow(max(m,0.),40.)*.20+pow(max(m,0.),200.)*.22+pow(max(m,0.),900.)*.30)*uMoonD.w;{float r=acos(min(m,1.))+(st.r-.5)*.012;c+=vec3(.42,.40,.50)*.16*smoothstep(.024,.0,abs(r-.155))*uMoonD.w;}float mk=smoothstep(.99845,.99865,m+(st.b-.5)*.00012);vec4 mz=texture2D(tNoise,vec2(d.x,d.y)*4.3);float sea_=smoothstep(.46,.54,mz.r*.6+mz.g*.4);vec3 mc=mix(vec3(1.,.97,.86),vec3(.80,.78,.80),sea_*.75)*(.94+.10*mz.g);mc*=mix(.86,1.,smoothstep(.99852,.99905,m));c=mix(c,mc,mk*uMoonD.w);}
  for(int i=0;i<2;i++){float k=uShA0[i].w;if(k<=0.||k>=1.)continue;vec3 a=uShA0[i].xyz,b=uShB0[i].xyz,ab=b-a;vec3 hd=a+ab*k;vec3 q=d-hd;vec3 dir=normalize(ab);float along=dot(q,-dir),off=length(q+dir*along);float len=uShB0[i].w*sin(k*3.14);c+=vec3(1.,.93,.78)*(along>0.?exp(-along/len*2.6)*smoothstep(.0042*(1.-along/len*.7),.0008,off):smoothstep(.007,.001,length(q)))*sin(k*3.14);}
  float dr=uSkyT*.0011;
  if(el>.10&&uStorm<.95){ // high ice: long combed strands, and a field of small ripples below them
    vec2 pl=d.xz/(el+.30);vec4 w=texture2D(tNoise,pl*.13+vec2(uSkyT*.0012,.3));vec2 wq=pl+(w.rg-.5)*.9;
    float s1=texture2D(tNoise,wq*vec2(.22,1.15)+vec2(uSkyT*.002,.1)).g*.62+texture2D(tNoise,wq*vec2(.55,3.1)+.4).r*.38+(st.r-.5)*.14,hi=smoothstep(.10,.32,el),calm_=1.-.5*uDusk;
    vec3 ice=mix(mix(uSkyM,uCloudL,.70),uCloudL+uSunC*pow(sd,4.)*.25,smoothstep(.55,.66,s1));c=mix(c,ice,smoothstep(.54,.70,s1+(w.r-.5)*.75)*hi*mix(.50,.62,smoothstep(.5,.8,uSkyM.r))*calm_*uClouds);
    #ifndef LOWQ
    vec2 aq=pl*vec2(1.15,1.9)+(w.gr-.5)*.55+vec2(uSkyT*.003,0.);vec4 cell=texture2D(tNoise,aq*1.35);float fld=smoothstep(.57,.76,texture2D(tNoise,pl*.10+vec2(.6,.15-uSkyT*.0009)).r+(st.g-.5)*.08),pf=smoothstep(.42,.08,cell.b+(st.b-.5)*.30)*fld*hi;
    c=mix(c,mix(mix(uCloudD,uSkyM,.35),uCloudL+uSunC*pow(sd,4.)*.3,smoothstep(.34,.52,cell.g+(st.r-.5)*.2)),pf*.27*calm_*uClouds);
    #endif
  }
  if(el>-.02&&uClouds>.01){ // three banks of cumulus: small ones adrift overhead, a far pale range, and the great near one
    #ifndef LOWQ
    if(el>.30&&el<.50){float on=texture2D(tNoise,vec2(az*2.+.37,.7)).r;c=bank(c,vec2(az*8.-dr*2.+.13,(el-.31)*5.4),st,sd,.12,.88*uClouds*smoothstep(.47,.60,on),0.);}
    #endif
    c=bank(c,vec2(az*7.+dr+.31,el*5.0+.02),st,sd,.42,.90*uClouds,0.);
    c=bank(c,vec2(az*4.-dr*1.7,el*2.75-.012),st,sd,.0,.98*uClouds,0.);}
  if(uStorm>.01){vec2 pl=d.xz/(max(el,0.)+.16);float n=texture2D(tNoise,pl*.11+vec2(uTime*.012,uTime*.004)).r*.65+texture2D(tNoise,pl*.31+vec2(uTime*.026,0.)).r*.35+(st.r-.5)*.10;
    float a=smoothstep(.62-.50*uStorm,.74-.42*uStorm,n);vec3 k=mix(vec3(.10,.125,.18),vec3(.27,.31,.37),smoothstep(.40,.44,n));k=mix(k,vec3(.42,.46,.49),smoothstep(.56,.60,n));k=mix(k,uFogC,smoothstep(.24,.0,el+(st.g-.5)*.08)*.75);
    {float roll=texture2D(tNoise,vec2(az*6.+uTime*.004,el*3.4+n*.35)).r+(st.g-.5)*.14;k*=mix(.72,1.22,smoothstep(.42,.58,roll));k=mix(k,k*vec3(.84,.98,1.14),smoothstep(.5,.62,n));}
    c=mix(c,k,a*min(1.,uStorm*1.3));
    {float gap=exp(-pow((el-.045+(st.r-.5)*.02)*17.,2.));c=mix(c,vec3(.66,.70,.58),gap*.50*uStorm);float vl=texture2D(tNoise,vec2(az*13.+el*1.6+uTime*.004,el*.35)).g;c=mix(c,vec3(.20,.25,.33),smoothstep(.50,.66,vl)*smoothstep(.30,.10,el)*.26*uStorm);}
    float bf=pow(max(dot(d,uBoltD.xyz),0.),14.);c+=vec3(.75,.84,1.)*uFlash*(.08+.62*bf*(.4+n));}
  if(uBow.w>.01){float a=acos(clamp(dot(d,uBow.xyz),-1.,1.))+(st.r-.5)*.012,k=(a-.385)/.052;if(k>-.6&&k<1.6){vec3 r=clamp(abs(mod(vec3(.0,.66,.33)+(1.-k)*.78,1.)*6.-3.)-1.,0.,1.);r=mix(vec3(dot(r,vec3(.33))),r,.88);c=mix(c,c*.66+r*.62,smoothstep(0.,.12,k)*smoothstep(1.,.88,k)*uBow.w*.68*smoothstep(-.02,.10,el));}
    {float k2=(a-.50)/.070;if(k2>0.&&k2<1.){vec3 r=clamp(abs(mod(vec3(.0,.66,.33)+k2*.78,1.)*6.-3.)-1.,0.,1.);c=mix(c,c*.86+r*.30,smoothstep(0.,.2,k2)*smoothstep(1.,.8,k2)*uBow.w*.34*smoothstep(-.02,.10,el));}}
    c+=.05*uBow.w*smoothstep(.385,.2,a);}
  c=mix(c,uFogC,smoothstep(.05,-.03,el+(st.r-.5)*.02)*.55);
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08);gl_FragColor=vec4(c,1.);}`;

/* ---------- air ---------- */
export const mistV=`attribute vec4 iP;attribute vec4 iQ;uniform float uTime,uCalm;varying vec2 vU;varying float vA,vS,vY;
void main(){float t=uTime-iQ.x,k=clamp((uTime-iQ.y)/.8,0.,1.);vU=position.xy;vS=iQ.z;vA=smoothstep(iQ.w,iQ.w+1.8,t)*(1.-k);
 vec3 w=vec3(iP.x,iP.w,iP.y);w.x+=sin(uTime*.13+iQ.z*40.)*.5*(1.-uCalm)+(1.-smoothstep(0.,3.,t))*-.8;
 vec4 v=viewMatrix*vec4(w,1.);v.xy+=position.xy*vec2(iP.z,iP.z*.24);vY=w.y+position.y*iP.z*.24*viewMatrix[1].y;if(vA<.004)v.xyz=vec3(0.,0.,9.);gl_Position=projectionMatrix*v;}`;
export const mistF=`precision highp float;uniform sampler2D tStroke;uniform float uDusk,uTime;uniform vec3 uFogC,uCloudL;varying vec2 vU;varying float vA,vS,vY;
void main(){vec3 s=texture2D(tStroke,vec2(vU.x*.35+vS*3.+uTime*.004,vU.y*.22+vS)).rgb;float d=length(vU*vec2(1.,1.05))+(s.r-.5)*.42;
 float a=.30*smoothstep(.95,.72,d)+.24*smoothstep(.66,.48,d)+.14*smoothstep(.4,.26,d);gl_FragColor=vec4(mix(uFogC,mix(uCloudL,uFogC,uDusk*.7),s.g*.6+.3),a*vA*smoothstep(.0,.26,vY+(s.b-.5)*.12));}`;
export const smokeV=`attribute vec4 iP;attribute vec4 iQ;uniform float uTime,uCalm,uWind;varying vec2 vU;varying float vA,vS;
void main(){float t=uTime-iQ.x-1.4,k=clamp((uTime-iQ.y)/.5,0.,1.),cyc=fract(uTime*.085*(1.-.8*uCalm)+iQ.z),h=cyc;vU=position.xy;vS=iQ.w+iQ.z*3.;
 vA=smoothstep(0.,1.5,t)*(1.-k)*smoothstep(0.,.12,cyc)*(1.-smoothstep(.45,1.,cyc));
 vec3 w=vec3(iP.x,iP.z,iP.y);w.y+=h*1.15*(1.-.5*uWind);w.x+=(h*h*.55+uWind*h*1.6)+sin(h*7.+iQ.w*20.)*.06*h;w.z+=cos(h*6.+iQ.w*20.)*.05*h;
 vec4 v=viewMatrix*vec4(w,1.);float a=iQ.w*6.+h*1.5;vec2 q=position.xy;v.xy+=q*(.05+.24*h)*iP.w*vec2(1.12,.9);if(vA<.004)v.xyz=vec3(0.,0.,9.);gl_Position=projectionMatrix*v;}`;
export const smokeF=`precision highp float;uniform sampler2D tStroke,tNoise;uniform float uTime;uniform vec3 uFogC,uCloudL,uCloudD;varying vec2 vU;varying float vA,vS;
void main(){vec3 s=texture2D(tStroke,vU*.16+vS).rgb;float n=texture2D(tNoise,vU*.18+vS+vec2(0.,-uTime*.02)).g;float d=length(vU)+(s.r-.5)*.3+(n-.5)*.7;float a=(1.-smoothstep(.60,.76,d));gl_FragColor=vec4(mix(uCloudD,uCloudL,smoothstep(.45,.52,n*.5-vU.x*.25+vU.y*.45+.2)),a*vA*.72);}`;
// every loose thing the air carries. iA pos,size  iB velocity,born  iC life kind seed drag  iD colour
export const bitV=`attribute vec4 iA,iB,iC,iD;uniform float uTime,uCalm,uWind,uWaterY;varying vec2 vU;varying vec4 vC;varying float vA,vK,vS;
void main(){float t=uTime-iB.w,k=iC.y,L=t/iC.x;vU=position.xy;vK=k;vS=iC.z;vC=iD;vA=1.;vec3 v0=iB.xyz,w=iA.xyz;float s=iA.w;
 if(t<0.||L>=1.){gl_Position=vec4(9.);return;}
 float dr=iC.w,e=dr>0.?(1.-exp(-dr*t))/dr:t;w+=v0*e;vec2 q=position.xy;
 if(k<.5){w.y-=2.9*t*t;vec4 c=viewMatrix*vec4(w,1.);vec3 vv=mat3(viewMatrix)*(v0-vec3(0.,5.8*t,0.));vec2 d=normalize(vv.xy+1e-4);float st=1.3+length(vv.xy)*.62;s*=(1.-.6*L)*.72;s=min(s,.011*-c.z);if(w.y<uWaterY-.03&&t>.12)s=0.;c.xy+=(d*q.x*st+vec2(-d.y,d.x)*q.y)*s;vA=1.;gl_Position=projectionMatrix*c;return;}
 if(k<1.5){w.y+=-.55*t*t*(1.-.5*dr/3.);s*=.35+1.5*(1.-exp(-t*3.2));vA=smoothstep(0.,.05,L)*(1.-L)*(1.-L);w.x+=uWind*t*.6;}
 else if(k<2.5){w.x+=uWind*t*(1.6+iC.z)+sin(t*3.+iC.z*30.)*.12;w.y+=-.18*t+sin(t*2.3+iC.z*50.)*.12*uWind;w.z+=cos(t*2.6+iC.z*20.)*.12;float a=t*(3.+iC.z*4.)+iC.z*6.;q=mat2(cos(a),sin(a),-sin(a),cos(a))*(q*vec2(1.,.55*abs(cos(t*4.+iC.z*9.))+.12));vA=smoothstep(0.,.06,L)*(1.-smoothstep(.8,1.,L));if(w.y<uWaterY)w.y=uWaterY+.01;}
 else {vA=smoothstep(0.,.2,L)*(1.-L);}
 vec4 c=viewMatrix*vec4(w,1.);c.xy+=q*s;gl_Position=projectionMatrix*c;}`;
export const bitF=`precision highp float;uniform sampler2D tNoise,tStroke;uniform float uDusk;uniform vec3 uWc[5];varying vec2 vU;varying vec4 vC;varying float vA,vK,vS;
void main(){float d=length(vU);
 if(vK<.5){if(d>1.)discard;vec3 c=mix(mix(uWc[3],uWc[4],.35),uWc[4],smoothstep(.1,-.5,vU.y+vU.x*.4));float a=smoothstep(1.,.55,d)*.85;gl_FragColor=vec4(c*a,a);}
 else if(vK<1.5){vec4 n=texture2D(tNoise,vU*.22+vS*7.);float e=d+(n.g-.5)*.9;float a=smoothstep(.92,.68,e);if(a<.01)discard;vec3 c=mix(mix(uWc[2],uWc[4],.55),uWc[4],smoothstep(.40,.50,n.r*.5+vU.y*.3+.18));a*=vA*vC.a;gl_FragColor=vec4(c*a,a);}
 else if(vK<2.5){vec2 q=vU;float e=abs(q.y)-.55*(1.-q.x*q.x);if(e>0.)discard;gl_FragColor=vec4(vC.rgb*(.85+.3*step(0.,q.y))*vA,vA);}
 else {float g=pow(max(0.,1.-d),2.5);gl_FragColor=vec4(vC.rgb*g*vA*2.,0.);}
}`;
// soft light around a flame. iA: pos size. iB: colour strength
export const haloV=`attribute vec4 iA,iB;varying vec2 vU;varying vec4 vC;void main(){vU=position.xy;vC=iB;vec4 c=viewMatrix*vec4(iA.xyz,1.);c.xy+=position.xy*iA.w;c.z+=.12;if(iB.w<.004||iA.w==0.)c.xyz=vec3(0.,0.,9.);gl_Position=projectionMatrix*c;}`;
export const haloF=`precision highp float;uniform sampler2D tStroke;varying vec2 vU;varying vec4 vC;void main(){float d=length(vU);if(d>1.)discard;float s=texture2D(tStroke,vU*.2+vC.w).r-.5;float g=pow(1.-d,3.)*.55+.20*smoothstep(.62,.50,d+s*.18)*(1.-d)+.30*smoothstep(.26,.18,d+s*.08);gl_FragColor=vec4(vC.rgb*g*vC.w,0.);}`;
export const flyV=`attribute vec4 iA;uniform float uTime,uDusk,uCalm;uniform vec4 uFly;varying vec2 vU;varying float vA;
void main(){float s=iA.w,t=uTime*(1.-.8*uCalm);vU=position.xy;vec3 w=iA.xyz+vec3(sin(t*(.5+s*.4)+s*60.),.35+.3*sin(t*(.7+s*.3)+s*90.),cos(t*(.45+s*.5)+s*30.))*vec3(.42,.5,.42);vA=smoothstep(.35,.8,sin(t*(1.2+s)+s*77.)*.5+.5)*uFly.x;
 vec4 c=viewMatrix*vec4(w,1.);c.xy+=position.xy*uFly.y;if(vA<.01)c.xyz=vec3(0.,0.,9.);gl_Position=projectionMatrix*c;}`;
export const flyF=`precision highp float;varying vec2 vU;varying float vA;void main(){float d=length(vU);float g=pow(max(0.,1.-d),3.)*.9+smoothstep(.24,.12,d);gl_FragColor=vec4(vec3(.98,.92,.42)*g*vA,0.);}`;
export const rainV=`attribute vec4 iA;uniform float uTime,uRain,uWind,uWaterY;uniform vec4 uBox;varying float vA;varying vec2 vU;
void main(){vec3 vel=vec3(1.1+2.2*uWind,-7.5,.6)*uBox.w,B=vec3(1.5,.75,1.2)*uBox.y,F=vec3(uBox.x,uWaterY,uBox.z);vec3 q=fract(iA.xyz+(vel*uTime-F)/B);vec3 w=F+(q-vec3(.5,0.,.5))*B;
 vec3 d=normalize(vel);float len=.05*uBox.y*(.6+iA.w*.8);vec4 c=viewMatrix*vec4(w,1.),e=viewMatrix*vec4(w-d*len,1.);vec2 dir=normalize(e.xy-c.xy+1e-5);vec4 o=mix(c,e,position.y*.5+.5);o.xy+=vec2(-dir.y,dir.x)*position.x*.0017*-o.z*(.5+iA.w*.6);vU=position.xy;vA=step(iA.w,uRain)*smoothstep(.6,1.6,-o.z);if(vA<.01)o.xyz=vec3(0.,0.,9.);gl_Position=projectionMatrix*o;}`;
export const rainF=`precision highp float;uniform vec3 uFogC;uniform float uFlash;varying float vA;varying vec2 vU;void main(){gl_FragColor=vec4(mix(uFogC,vec3(.93,.96,1.),.45+uFlash*.5),vA*.62*(1.-abs(vU.x))*(.65-.35*vU.y));}`;
// water running off new land in sheets
export const pourV=`attribute vec4 iLife;attribute vec4 iTint;uniform float uTime,uCalm;varying vec2 vU;varying float vT,vA,vS;
${grow}
void main(){float t=uTime-iLife.x;vec3 p=position;vU=uv;vS=iLife.w;vT=t;vA=smoothstep(.02,.16,t)*(1.-smoothstep(1.1,iTint.x,t))*(1.-uCalm);
 vec4 w=instanceMatrix*vec4(p,1.);w.y+=riseY(iLife.x,1e8,uTime,uCalm);float ry=w.y;vec2 o=instanceMatrix[3].xz,d=w.xz-o;float fall=1.-uv.y;w.xz=o+d*(1.02+.30*fall*fall*exp(-t*1.4)+.03*fall);w.y=mix(w.y,-.02,smoothstep(.75,1.,fall));if(vA<.01)w.y=-50.;
 gl_Position=projectionMatrix*viewMatrix*w;}`;
export const pourF=`precision highp float;uniform sampler2D tNoise,tStroke;uniform float uTime;uniform vec3 uWc[5];varying vec2 vU;varying float vT,vA,vS;
void main(){float g=.30*vT*vT;float a=texture2D(tStroke,vec2((vU.y+vT*1.9)*.16+vS,vU.x*1.6+vS)).b,b=texture2D(tNoise,vec2(vU.x*2.+vS,vU.y*.18+vT*.8)).g,z=texture2D(tNoise,vec2(vU.x*1.0+vS*3.,.3)).r;
 float k=a*.42+b*.55+z*.35-.30-g*.55*(1.-.3*z);float q=smoothstep(.16,.24,k);if(q<.02)discard;vec3 c=mix(uWc[3],uWc[4],smoothstep(.27,.34,k));gl_FragColor=vec4(c,q*vA*.92);}`;
// the lighthouse beam: long strokes of light with rain or dust drifting through
export const beamV=`uniform vec4 uBeam,uBeamD;varying vec2 vU;varying vec3 vP;void main(){vU=position.xy;vec3 dir=vec3(uBeamD.x,position.x>0.?uBeamD.z:.02,uBeamD.y)*sign(position.x);vec3 W=uBeam.xyz+dir*abs(position.x)*uBeamD.w*(position.x>0.?1.:.55);vP=W;vec4 v=viewMatrix*vec4(W,1.);vec2 e=normalize((viewMatrix*vec4(dir,0.)).xy+1e-4);v.xy+=vec2(-e.y,e.x)*position.y*(.05+abs(position.x)*uBeamD.w*.085);gl_Position=projectionMatrix*v;}`;
export const beamF=`precision highp float;uniform vec4 uBeam;uniform sampler2D tNoise;uniform float uTime,uRain;varying vec2 vU;varying vec3 vP;void main(){float x=abs(vU.x),y=abs(vU.y);float n=texture2D(tNoise,vP.xy*.22+vec2(uTime*.05,uTime*(.02+uRain*.5))).g;gl_FragColor=vec4(vec3(1.,.86,.62)*uBeam.w*(.42+.25*uRain)*pow(max(1.-x,0.),1.25)*(smoothstep(1.,.25,y)*.6+.4*smoothstep(.45,.2,y))*(.55+.9*n),0.);}`;
export const boltV=`attribute float k;varying float vK,vS;uniform vec4 uBolt;void main(){vK=k;vS=position.z;vec4 a=projectionMatrix*viewMatrix*vec4(uBolt.xyz,1.);vec2 p=a.xy/a.w;gl_Position=vec4(p+position.xy,0.9999,1.);if(a.w<0.)gl_Position=vec4(9.);}`;
export const boltF=`precision highp float;varying float vK,vS;uniform vec4 uBolt;void main(){float a=abs(vK);gl_FragColor=vec4(vec3(1.,.97,.90)*smoothstep(.34,.2,a)*uBolt.w+vec3(.42,.50,.85)*pow(max(1.-a,0.),2.)*.55*uBolt.w,0.);}`;
// one last sheet of air over everything: sun rays, flash, the darkening at the edges
export const airV=`varying vec2 vU;void main(){vU=position.xy;gl_Position=vec4(position.xy,0.,1.);}`;
export const airF=`precision highp float;uniform sampler2D tNoise;uniform float uTime,uFlash,uStorm,uAsp;uniform vec4 uRay;uniform vec3 uSunC;varying vec2 vU;
void main(){vec2 a=vec2(uAsp,1.);float v=dot(vU*vec2(.55,.62),vU*vec2(.55,.62));float al=smoothstep(.28,1.0,v)*(.26+.16*uStorm);vec3 o=vec3(.02,.01,.05)*al;
 if(uRay.w>.01){vec2 q=(vU-uRay.xy)*a;float r=length(q);vec2 d=q/(r+1e-3);float n=texture2D(tNoise,d*.62+vec2(uTime*.006,0.)).r*.6+texture2D(tNoise,d*1.7-vec2(0.,uTime*.009)).r*.4;o+=uSunC*uRay.w*(smoothstep(.46,.68,n)*.24+.05)*exp(-r*.75)*smoothstep(0.,.35,r);}
 o+=vec3(.55,.65,.82)*uFlash*.06;gl_FragColor=vec4(o,al);}`;
// the words, written in the water: they rock with it
export const wordV=`uniform vec4 uTextBox;uniform vec2 uRes;varying vec2 vT;void main(){vec2 q=position.xy*.5+.5;vec2 b=uTextBox.xy-uTextBox.zw*vec2(.04,.12),s=uTextBox.zw*vec2(1.08,1.24);vec2 p=b+q*s;vT=(p-uTextBox.xy)/uTextBox.zw;gl_Position=vec4(p/uRes*2.-1.,0.,1.);}`;
export const wordF=`precision highp float;uniform sampler2D tText,tStroke;uniform vec4 uTextBox,uCaret;uniform vec2 uTextW;uniform float uCaretOn,uInk,uDusk,uTime,uCalm,uStorm;varying vec2 vT;
void main(){vec2 f=vT*uTextBox.zw+uTextBox.xy;vec3 s=texture2D(tStroke,f/uCaret.w*vec2(.0011,.0032)).rgb;float rk=1.+uStorm*1.6;
 vec2 tp=f+vec2(sin(uTime*.9+f.y*.03/uTextBox.w*160.)*.9,sin(uTime*1.1+f.x/uCaret.w*.012)*1.5*rk)*(1.-uCalm)*uCaret.w;vec2 tu=(tp-uTextBox.xy)/uTextBox.zw;float tx=0.,td=0.,te=0.;
 if(tu.x>0.&&tu.x<1.&&tu.y>0.&&tu.y<1.){tx=texture2D(tText,tu).a;vec2 k=uCaret.w/uTextBox.zw;td=max(texture2D(tText,tu+vec2(-1.,2.)*k).a,texture2D(tText,tu+vec2(1.5,-1.)*k).a*.7);}
 vec2 cq=abs(tp-uCaret.xy-vec2(0.,uCaret.z*.5))-vec2(uCaret.w,uCaret.z*.5);float cr=(1.-smoothstep(-.7,.7,max(cq.x,cq.y)))*uCaretOn;
 vec2 wq=vec2((vT.x-.5)*2.*uTextW.x,(vT.y/uTextW.y-.45)*1.05);float wash=smoothstep(1.35,.15,length(pow(abs(wq),vec2(1.6)))+(s.r-.5)*.25);
 float dark=max(wash*.30,td*.62)*uInk,li=max(tx*(.93+.07*s.g),cr)*uInk;vec3 c=mix(vec3(1.,.965,.90),vec3(1.,.90,.76),uDusk);
 gl_FragColor=vec4(mix(vec3(.03,.09,.13)*dark,c,li),li+dark*(1.-li));}`;
// the letter that falls out of the sky
export const starV=`uniform vec4 uStar,uStarV;varying vec2 vU;varying float vQ;void main(){vQ=position.z;vec4 c=viewMatrix*vec4(uStar.xyz,1.);vec2 d=normalize((viewMatrix*vec4(-uStarV.xyz,0.)).xy+1e-4);vU=position.xy;if(position.z<.5)c.xy+=position.xy*uStar.w;else if(position.z<1.5)c.xy+=position.xy*uStar.w*3.4;else{float a=position.y*.5+.5;c.xy+=d*a*uStarV.w+vec2(-d.y,d.x)*position.x*uStar.w*.62*(1.-a*.9);}gl_Position=projectionMatrix*c;}`;
export const starF=`precision highp float;uniform sampler2D tGlyph,tNoise;uniform float uTime,uStarA;varying vec2 vU;varying float vQ;void main(){vec4 o;
 if(vQ<.5){float a=texture2D(tGlyph,vU*.5+.5).a;o=vec4(mix(vec3(.93,.42,.30),vec3(1.,.98,.90),smoothstep(.35,.8,a))*smoothstep(.12,.4,a),smoothstep(.12,.4,a));}else if(vQ<1.5){float d=length(vU);o=vec4(vec3(1.,.80,.46)*(pow(max(0.,1.-d),3.)*.42),0.);}
 else{float a=vU.y*.5+.5;float n=texture2D(tNoise,vec2(vU.x*.18,a*.7+uTime*2.2)).g;o=vec4(mix(vec3(1.,.9,.62),vec3(1.,.55,.42),a)*pow(1.-abs(vU.x),1.5)*pow(1.-a,1.4)*(.45+n)*.95,0.);}
 gl_FragColor=o*uStarA;}`;
