// The sea. Four small pictures are made first and the surface is painted from them:
//  waves    a tiling patch of real ripples, each running at the speed its own length gives it (slopes of two sizes in rg and ba)
//  light    where those ripples bend the sun to on the bottom
//  foam     lace and bubbles, made once
//  under    what stands below the waterline, seen from the camera, with its height in alpha
import * as T from 'three';
import {rng} from './util.js';
import {commonU,waves,NSURGE} from './shaders.js';
export const LA=2.9,LB=.83;
const G=2.0,f1=v=>{const s=v.toFixed(4);return s.includes('.')?s:s+'.'};
function ripples(L,lo,hi,n,seed,wind){const R=rng(seed),o=[],seen=new Set();let guard=0;while(o.length<n&&guard++<4000){const m=lo*Math.pow(hi/lo,(o.length+R()*.9)/n),a=wind+(R()+R()+R()-1.5)*1.35,i=Math.round(Math.cos(a)*m),j=Math.round(Math.sin(a)*m),k=i+','+j;if(!i&&!j||seen.has(k))continue;seen.add(k);const M=Math.hypot(i,j);o.push([i,j,Math.sqrt(G*M*6.28318/L),R()*6.28,i/M,j/M])}return o}
const sum=(v,L,a)=>L.map(([i,j,w,p,x,y])=>`f=dot(q,vec2(${i}.,${j}.))-t*${f1(w)}+${f1(p)};c=cos(f);${v}+=vec2(${f1(x*a)},${f1(y*a)})*c*(1.+.55*sin(f));`).join('\n');
const full=`varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const waveF=`precision highp float;varying vec2 vU;uniform vec4 uWave;uniform float uCalm;void main(){vec2 q=vU*6.283185,a=vec2(0.),b=vec2(0.);float t=uWave.w*(1.-.6*uCalm),f,c;
${sum('a',ripples(LA,1,13,22,31,1.05),.042)}
${sum('b',ripples(LB,2,15,20,77,.75),.040)}
gl_FragColor=vec4(a,b);}`;
const causV=`uniform sampler2D tWv;varying vec2 vA;void main(){vec2 u=position.xy;vec2 s=textureLod(tWv,u,1.2).rg+textureLod(tWv,u*3.,1.5).ba*.16;vA=u;gl_Position=vec4((u-s*.105)*2.-1.,0.,1.);}`;
const causF=`precision highp float;varying vec2 vA;uniform float uN;void main(){vec2 a=dFdx(vA)*uN,b=dFdy(vA)*uN;gl_FragColor=vec4(vec3(min(abs(a.x*b.y-a.y*b.x),7.)),1.);}`;
const foamF=`precision highp float;varying vec2 vU;
vec2 h(vec2 p,float n){p=mod(p,n);return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)))+n)*43758.5453);}
vec2 vor(vec2 u,float n){u*=n;vec2 i=floor(u),f=u-i;float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=g+h(i+g,n)*.86+.07-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
float vn(vec2 u,float n){u*=n;vec2 i=floor(u),f=u-i;f=f*f*(3.-2.*f);return mix(mix(h(i,n).x,h(i+vec2(1,0),n).x,f.x),mix(h(i+vec2(0,1),n).x,h(i+1.,n).x,f.x),f.y);}
void main(){vec2 w=(vec2(vn(vU,6.),vn(vU+.37,6.))-.5)*.11+(vec2(vn(vU+.2,17.),vn(vU+.71,17.))-.5)*.035,u=vU+w;
 vec2 a=vor(u,7.),b=vor(u+.13,17.),c=vor(vU+w*.5+.4,41.),d=vor(vU,88.);
 float ea=1.-smoothstep(0.,.34,a.y-a.x),eb=1.-smoothstep(0.,.38,b.y-b.x),ec=1.-smoothstep(0.,.45,c.y-c.x);float bl=vn(vU,9.)*.6+vn(vU+.5,23.)*.4;
 float lace=max(max(ea*.92,eb*.74),ec*.50)*(.62+.55*bl)+.10*ec+.08*bl;
 float bub=smoothstep(.46,.20,d.x)*.6+smoothstep(.40,.15,c.x)*.4;
 gl_FragColor=vec4(lace,bub,bl,1.);}`;
export class Sea{
  constructor(gl,U,tier){this.gl=gl;this.U=U;const N=tier==='low'?192:256,C=tier==='low'?256:512,g=tier==='low'?96:208,an=Math.min(gl.capabilities.getMaxAnisotropy(),tier==='low'?2:12);
    const o={type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,depthBuffer:false,anisotropy:an};
    this.wv=new T.WebGLRenderTarget(N,N,o);this.cs=new T.WebGLRenderTarget(C,C,o);this.fm=new T.WebGLRenderTarget(512,512,{...o,type:T.UnsignedByteType});
    this.un=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter});this.C=C;
    Object.assign(U,{tWv:{value:this.wv.texture},tCs:{value:this.cs.texture},tFm:{value:this.fm.texture},tUn:{value:this.un.texture},uUnM:{value:new T.Matrix4()},uN:{value:C}});
    const m=(v,f,x={})=>new T.ShaderMaterial({uniforms:U,vertexShader:v,fragmentShader:f,depthTest:false,depthWrite:false,side:T.DoubleSide,...x}),q=new T.PlaneGeometry(2,2),S=(geo,mt)=>{const s=new T.Scene(),h=new T.Mesh(geo,mt);h.frustumCulled=false;s.add(h);return s};
    this.sW=S(q,m(full,waveF));this.sF=S(q,m(full,foamF));
    // the sheet of light reaches past the tile on every side, so the edges join
    const P=[],I=[],E=.12;for(let j=0;j<=g;j++)for(let i=0;i<=g;i++)P.push(-E+i/g*(1+2*E),-E+j/g*(1+2*E),0);for(let j=0;j<g;j++)for(let i=0;i<g;i++){const a=j*(g+1)+i;I.push(a,a+1,a+g+1,a+1,a+g+2,a+g+1)}
    const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(P,3));cg.setIndex(I);this.sC=S(cg,m(causV,causF,{blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true}));
    this.cam=new T.OrthographicCamera();this.made=false}
  size(w,h,k){this.un.setSize(Math.max(4,w*k|0),Math.max(4,h*k|0))}
  frame(light=true){const g=this.gl;if(!this.made){g.setRenderTarget(this.fm);g.render(this.sF,this.cam);this.made=true}
    g.setRenderTarget(this.wv);g.render(this.sW,this.cam);if(light){g.setRenderTarget(this.cs);g.clear();g.render(this.sC,this.cam)}}
}
/* ---------- the surface ---------- */
// the sea breathes on the beaches: up the sand, and slowly back
const lap=`float lapAt(vec2 p,float t){float a=t*1.15+sin(p.x*.83+p.y*.41)*1.9+sin(p.y*1.27-p.x*.6)*1.3;return sin(a)*.5+sin(a*2.+.9)*.17;}`;
export const waterV=`
uniform vec3 uCam,uCr,uCu,uCf;uniform vec4 uPj,uGrid,uMap;uniform float uWaterY,uCalm,uStorm;uniform mat4 uReflM;uniform sampler2D tLand;varying vec3 vW;varying vec4 vR;varying vec3 vG;varying vec2 vF;
${waves}
${lap}
void main(){ // the grid is laid on the screen and cast onto the sea, so near water always has enough points to roll
  float y=mix(uGrid.x,uGrid.y,position.y);vec3 D=uCf+uCr*(position.x*uGrid.z/uPj.x)+uCu*((y+uPj.z)/uPj.y);float H=uCam.y-uWaterY,L=length(D.xz);
  float t=D.y<-1e-5?H/-D.y:1e6;t=min(t,uGrid.w/L);vec2 p=uCam.xz+D.xz*t;
  vec2 m=(p-uMap.xy)/uMap.z;float g=max(abs(m.x),abs(m.y))>.98?-2.:textureLod(tLand,m*.5+.5,0.).r;float dep=uWaterY-g,dist=t*L;
  float open=mix(.14,1.,smoothstep(.05,.95,dep))*(1.-smoothstep(25.,90.,dist));
  vec3 s=swell(p,open)+surge(p)*mix(.45,1.,smoothstep(0.,.5,dep));
  float l=lapAt(p,uWave.w)*(1.-.7*uCalm)*(1.+uStorm*1.4);s.x+=l*.019*(1.-smoothstep(.03,.22,dep));vF=vec2(dist,l);
  vec4 w=vec4(p.x,uWaterY+s.x,p.y,1.);vG=s;vW=w.xyz;vR=uReflM*vec4(p.x,uWaterY+s.x*.35,p.y,1.);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const waterF=`
precision highp float;
#ifdef LOWQ
#define FINE 0.
#else
#define FINE (texture2D(tStroke,vec2(p.x*.9+sl_,p.y*3.1)/uScale).r-.5)*.35
#endif
${commonU}
uniform sampler2D tLand,tRefl,tMark,tWv,tCs,tFm,tUn;uniform mat4 uUnM;uniform float uWind,uScale;uniform vec3 uWc[5],uLiM,uShM,uSkyM,uSkyH,uCr,uCf;uniform vec4 uWave,uPj,uWhale;
varying vec3 vW;varying vec4 vR;varying vec3 vG;varying vec2 vF;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
// a crowd of tiny facets, each leaning its own way for a moment; some of them happen to face the light
float glints(vec2 p,vec2 want,float var,float px){float l=log2(max(px,1e-4)*2.6),i=floor(l),o=0.;
  #ifdef LOWQ
  const int K=1;
  #else
  const int K=2;
  #endif
  for(int k=0;k<K;k++){float s=exp2(i+float(k));vec2 q=p/s,id=floor(q);vec3 h=h3(id+float(k)*17.+i*31.);float tw=uTime*(1.3+h.z*1.9)+h.x*40.,ph=floor(tw);vec3 g=h3(id+ph*7.3+i*13.);
    vec2 n=vec2(sqrt(-2.*log(max(g.x,1e-3)))*sqrt(var));n*=vec2(cos(g.y*6.283),sin(g.y*6.283));vec2 d=n-want;float r=length(fract(q)-.5-(h.xy-.5)*.4);
    float life=sin(fract(tw)*3.1416);o+=exp(-dot(d,d)/(.0016+var*.05))*smoothstep(.52,.12,r)*life*(k==0?1.-fract(l):fract(l));}
  return o;}
void main(){
  vec2 p=vW.xz;vec3 V=uCam-vW;float D=length(V);V/=D;float day=(1.-uDusk)*(1.-uStorm);
  float px=D*uPj.w,gr=px/max(V.y,.03); // how much sea one dot of the screen covers, across and along
  vec2 m=(p-uMap.xy)/uMap.z,mu=m*.5+.5;float in_=1.-smoothstep(.94,.985,max(abs(m.x),abs(m.y)));
  float gh=mix(-2.4,texture2D(tLand,mu).r,in_);float dep=vW.y-gh;
  vec3 mk=texture2D(tMark,mu).rgb*in_;float air=textureLod(tMark,mu,3.2).r*in_;
  /* shape */
  float gust=texture2D(tNoise,p*.031+uTime*.0035).r*.65+texture2D(tNoise,p*.083-uTime*.005).r*.35;
  float ruf=mix(.42,1.45,smoothstep(.34,.64,gust)),chop=(.55+1.1*uWind+1.5*uStorm)*mix(1.,.42,uDusk*(1.-uStorm))*mix(ruf,1.2,uStorm)*mix(.45,1.,smoothstep(.0,.35,dep));
  const mat2 ra=mat2(.766,.643,-.643,.766);
  // the hand: long and short brush strokes, riding slowly on the swell. they bend the ripples into dabs
  float sl_=uTime*.014*(1.-.8*uCalm);vec2 bp=p+vG.yz*.20;vec3 b1_=texture2D(tStroke,vec2(bp.x*.13+sl_,bp.y*.46)/uScale).rgb,b2_=texture2D(tStroke,vec2(bp.x*.33-sl_*1.5,bp.y*1.25+.3)/uScale).rgb;
  float dab=b1_.r*.55+b2_.r*.45;vec2 pd=p+(vec2(b1_.g,b2_.g)-.5)*vec2(.20,.13);
  vec2 a=texture2D(tWv,pd/${f1(LA)},1.7).rg,a2=texture2D(tWv,ra*pd/${f1(LA*3.7)},.8).rg*ra,b=texture2D(tWv,pd/${f1(LB)},2.0).ba;
  vec2 S=vG.yz+(a*.95+a2*.85+b*.30)*chop+(vec2(b2_.g,b1_.b)-.5)*.045*chop;
  if(uRain>.01){vec2 q=p*(9./uScale);float fd=1.-smoothstep(.10,.40,px*9./uScale);for(int i=0;i<2;i++){vec2 id=floor(q),f=fract(q)-.5;float h=h1(id+7.),t=fract(uTime*1.35+h*7.);vec2 o=f-(vec2(fract(h*13.),fract(h*37.))-.5)*.4;float r=length(o)+1e-3,w=r-t*.46;S+=o/r*sin(clamp(w*34.,-6.28,6.28))*exp(-w*w*160.)*(1.-t)*(1.-t)*.75*fd*step(fract(h*91.),uRain*.75);q=ra*q*1.31+3.7;}}
  // rings and wakes are raised water, not only white
  {vec2 e=vec2(.0045*uScale+px,0.)/uMap.z*.5;float r0=mk.r+mk.g*.5;vec2 gd=vec2(r0)-vec2(dot(texture2D(tMark,mu+e.xy).rg,vec2(1.,.5)),dot(texture2D(tMark,mu+e.yx).rg,vec2(1.,.5)));S-=gd*in_*.42;}
  // what is too small to see at this distance turns into roughness
  float lost=smoothstep(-6.2,-1.2,log2(gr)),var=(.0009+.022*lost)*chop*chop+.0004;
  vec3 n=normalize(vec3(-S.x,1.,-S.y));float nv=clamp(dot(n,V),.02,.9999);
  /* body: look down through the bent surface at whatever is there */
  vec3 Tt=refract(-V,normalize(vec3(-S.x*.8,1.,-S.y*.8)),.752);float d0=clamp(dep,0.,1.3);vec3 P=vW+Tt*(d0/-Tt.y);
  vec4 q=uUnM*vec4(P,1.);vec4 un=texture2D(tUn,q.xy/q.w*.5+.5);
  #ifndef LOWQ
  if(un.a<=0.){P=vW+Tt*(clamp(vW.y-uWaterY-un.a,0.,1.6)/-Tt.y);q=uUnM*vec4(P,1.);vec4 u2=texture2D(tUn,q.xy/q.w*.5+.5);if(u2.a<=0.)un=u2;}
  #endif
  if(un.a>-.004){q=uUnM*vec4(vW,1.);un=texture2D(tUn,q.xy/q.w*.5+.5);un.a=min(un.a,-.01);}
  float h=clamp(vW.y-uWaterY-un.a,.0,1.9);
  vec3 B=vW+Tt*(h/-Tt.y);
  // far from land the bottom is open sand and dark meadows of weed
  float mead=texture2D(tNoise,B.xz*.055+.2).r*.6+texture2D(tNoise,B.xz*.19).r*.4;vec3 floor_=mix(vec3(.80,.74,.58),vec3(.13,.22,.20),smoothstep(.44,.60,mead));
  vec3 bed=mix(un.rgb,floor_,smoothstep(-1.05,-1.65,un.a));
  #ifdef LOWQ
  vec3 sq=(uLightM*vec4(p.x,vW.y,p.y,1.)).xyz*.5+.5;float sh=abs(sq.x-.5)>.5||abs(sq.y-.5)>.5?1.:mix(1.,texture(tShadow,sq-vec3(0.,0.,.001)),1.-uStorm*.8);
  #else
  float sh=mix(1.,shadowAt(vec3(p.x,vW.y,p.y),.001),1.-uStorm*.8);
  #endif
  h=mix(h,1.9,smoothstep(.38,.95,h)); // the shelf slips into the deep, with no edge to it
  h=mix(h,max(h,smoothstep(.0,.30,h)*1.25),uDusk*.92); // by night the bottom is only a rumour
  float len=h/-Tt.y+h*.75,clear=1.+1.6*uStorm+1.2*uDusk;vec3 sg=vec3(2.05,.46,.30)*clear;vec3 tr=exp(-sg*len);
  // light the ripples have gathered
  vec2 cp=(B.xz+uSun.xz/max(uSun.y,.3)*h)/${f1(LA)};vec2 cd=vec2(.004,.002)*h;float foc=2.2*abs(h-.30);
  #ifdef LOWQ
  vec3 cs=h>1.4?vec3(1.):texture2D(tCs,cp,foc).ggg;
  #else
  vec3 cs=vec3(texture2D(tCs,cp-cd,foc).r,texture2D(tCs,cp,foc).g,texture2D(tCs,cp+cd,foc).b);
  #endif
  float cl=smoothstep(.0,.07,h)*exp(-h*.55)*(1.-.9*uStorm)*mix(1.,.30,uDusk);
  vec3 sunL=min(uLiM,vec3(1.2));vec3 lb=mix(uShM*.8,sunL*(.62+.62*mix(vec3(1.),cs,cl)),mix(.45,1.,sh));bed*=lb;
  vec3 sc=mix(uWc[2],uWc[1],1.-exp(-h*2.0));sc=mix(sc,uWc[0],1.-exp(-max(h-.12,0.)*1.35));sc*=.86+.28*mead;sc*=mix(vec3(.60,.68,.80),vec3(1.),mix(1.,sh,.8*(1.-uDusk*.6)));
  vec3 c=bed*tr+sc*(1.-exp(-vec3(1.15,1.5,1.7)*clear*len));
  // fish and whales are down there, not painted on top; the sky lies thinner over them, so they are never lost
  float deepOne;{vec2 o=(Tt.xz/-Tt.y*.30+S*.10)/uMap.z*.5;float b1=textureLod(tMark,mu+o,.8).b*in_,b2=textureLod(tMark,mu+o*2.2,3.).b*in_;deepOne=min(b1*1.15+b2*.3,1.);c*=1.-.30*b2;c=mix(c,uWc[0]*vec3(.30,.40,.50)+uWc[1]*.05,min(b1*1.15,1.)*.86);}
  // milled air under wakes glows green
  c=mix(c,mix(vec3(dot(c,vec3(.3,.59,.11))),c,.62)*.80,uStorm);
  c=mix(c,mix(uWc[2],uWc[3],.55)*mix(vec3(.75,.80,.9),vec3(1.),sh),clamp(air*1.35,0.,.75)*(1.-.55*uDusk));
  /* light through the thin tops of waves */
  float hi=vG.x/max(uWave.x*1.4+.02,.03)+dot(S,uCf.xz)*1.3;float to=.35+.65*pow(max(dot(-V.xz,normalize(uSunD.xz+1e-4))*.5+.5,0.),2.);
  c+=mix(uWc[2],uWc[3],.35)*(smoothstep(.15,1.5,hi)*to*min(1.,uWave.x*9.+abs(vG.x)*3.)*(.45-.15*uStorm)*(1.-.7*uDusk)*mix(.4,1.,sh));
  /* sky and shore seen in it */
  float sg2=sqrt(var),F=.02+.98*pow(1.-nv,5.*exp(-2.69*sg2))/(1.+22.7*pow(sg2,1.5));F=clamp(F,.02,.94);
  vec2 rf_=normalize(uCf.xz+1e-4),rr=uCr.xz;float ks=uPj.y*.40/(1.+.05*D);vec2 dS=(S-vG.yz*.55)*.46;
  vec2 ru=vR.xy/vR.w*.5+.5+vec2(-dot(dS,rr)*.45,dot(dS,rf_)*.62+.012*lost)*ks;ru=clamp(ru,vec2(.002),vec2(.998));
  float st=(.004+sg2*.42)*min(uPj.y,5.)*.25;vec2 gx=clamp(dFdx(ru),-.03,.03),gy=clamp(dFdy(ru),-.03,.03);vec4 rf=textureGrad(tRefl,ru,gx+vec2(st*.10,0.),gy+vec2(0.,st));
  #ifndef LOWQ
  {vec4 r2=textureGrad(tRefl,min(ru+vec2(0.,st*1.1),.998),gx+vec2(st*.16,0.),gy+vec2(0.,st*1.6));rf=mix(rf,r2,.38);}
  #endif
  // lamps and windows run down the water in long warm threads
  vec3 warm=max(rf.rgb-vec3(.50,.36,.30),0.)*rf.a*max(uDusk,uGlowK.z);
  float land=1.,wm=0.;if(uWhale.y>.5){ // the leaper's own image: steadier than the rest, drawn out and broken into dabs by the same ripples
    vec2 rw=clamp(vR.xy/vR.w*.5+.5+vec2(-dot(dS,rr)*.30,dot(dS,rf_)*.36)*ks,vec2(.002),vec2(.998));vec4 a0=textureGrad(tRefl,rw,gx,gy+vec2(0.,st*.30));
    #ifdef LOWQ
    vec4 aw=a0;
    #else
    vec4 aw=mix(a0,textureGrad(tRefl,min(rw+vec2(0.,st*.7+.004),.998),gx,gy+vec2(0.,st*.5)),.35);
    #endif
    wm=smoothstep(.12,.62,(1.-aw.a)*2.);rf.rgb=mix(rf.rgb,mix(vec3(dot(aw.rgb,vec3(.3,.59,.11))),aw.rgb,1.12)*1.04,wm);}
  rf.rgb=mix(rf.rgb,mix(vec3(dot(rf.rgb,vec3(.3,.59,.11))),uWc[1],.35),uStorm*.72); // under a storm the mirror goes to slate
  // sky and shore are laid into the water in broken strokes, strongest when you look along it
  float lk=land*mix(.20,.86,smoothstep(.70,.16,nv))*smoothstep(.10,.75,h+.25*uDusk)*mix(.62,1.,smoothstep(.36,.60,dab))*(1.-.80*uStorm);
  float gold=smoothstep(.18,.50,uSunC.r-uSunC.b)*(1.-uDusk)*(1.-uStorm);lk*=1.-.85*deepOne;lk=max(lk,wm*mix(.66,.94,smoothstep(.34,.58,dab))*smoothstep(.0,.25,h)*(1.-.45*uStorm));deepOne*=1.-wm;float sk=F*mix(.78,1.12,smoothstep(.30,.66,dab))+gold*(.16+.34*smoothstep(.34,.62,dab))*smoothstep(.05,.8,h)*(1.-.5*nv);c=mix(c,rf.rgb*mix(vec3(.93,.98,1.),vec3(1.),uDusk),clamp(max(sk,lk),0.,.95)*smoothstep(-.01,.05,dep));
  if(uDusk>.01){vec4 l1=textureGrad(tRefl,min(ru+vec2(0.,.03),.998),vec2(.012,0.),vec2(0.,.085)),l2=textureGrad(tRefl,min(ru+vec2(0.,.11),.998),vec2(.016,0.),vec2(0.,.13));
    float lm=max(l1.r-l1.b*1.05-.015,0.)+.8*max(l2.r-l2.b*1.05-.015,0.);warm=warm*vec3(1.6,1.0,.5)*(.25+.75*F)+vec3(1.,.58,.20)*min(lm*2.6,.85)*uDusk*(.12+.88*smoothstep(.42,.58,dab))*smoothstep(.0,.2,h);}
  c=mix(c,uWc[0]*vec3(.34,.44,.55)+uWc[1]*.06,deepOne*deepOne*.55);
  c+=warm;
  /* the path of the sun, or the moon */
  {vec3 H=normalize(V+uSunD);vec2 want=-H.xz/max(H.y,.05);float wv=.010*chop*chop+var;vec2 d=want-S;float tight=.0011+var*.55,wide=exp(-dot(d,d)/(tight*7.+.012+.05*lost));
    float lobe=exp(-dot(d,d)/tight)*min(1.,.012/(tight*4.)+.25);float gt=wide>.02?glints(p,want-S*.75,wv,max(px*1.2,.0016)):0.;
    float up=smoothstep(-.02,.04,uSunD.y);vec3 sl=mix(uSunC*1.15+vec3(.12,.10,.05),vec3(.93,.92,.82),uDusk)*up*mix(1.,.0,uStorm);
    float k=smoothstep(.0,.05,dep)*mix(.25,1.,sh);float ds=smoothstep(.0,.30,wide*1.02+dab*.95+(b2_.b-.5)*.45+FINE-1.10)*mix(.30,1.,smoothstep(.10,.95,wide));
    sl=min(sl,vec3(1.25,1.15,1.));c=mix(c,max(c,sl),ds*k*.9);c+=sl*(lobe*.35+gt*.35*smoothstep(.45,.62,b2_.r))*k*mix(1.,.8,uDusk);
    // by day, a few facets always find the sun
    #ifndef LOWQ
    if(day*k*sh>.02){    vec2 w2=-normalize(V+uSun).xz/max(normalize(V+uSun).y,.05);c+=vec3(1.,.97,.88)*glints(p*1.03+9.,(w2-S)*.42,.012*chop*chop+.002,max(px*1.8,.004))*day*k*sh*.95*smoothstep(.50,.64,b2_.r);}
    #endif
  }
  /* lamplight, lighthouse, lightning */
  float gw=glowAt(p+S*.35)*in_*uGlowK.x;c+=vec3(.95,.46,.14)*(gw*.30+.75*gw*smoothstep(.05,.22,S.y*rf_.y+S.x*rf_.x+.08));
  float bm=beamAt(p);c+=vec3(1.,.82,.52)*bm*(.16+1.5*smoothstep(.02,.24,length(S-vG.yz*.5))*F+.30*smoothstep(.0,.25,dot(S,rf_)));
  c+=vec3(.45,.55,.68)*uFlash*(.10+.9*F);
  /* foam */
  vec2 fo=p+S*.10;vec4 k1=texture2D(tFm,fo*.62+vec2(uTime*.006,0.)),k2=texture2D(tFm,fo*1.63-vec2(0.,uTime*.009));float lace=k1.r*.58+k2.r*.50,lod=smoothstep(.004,.05,gr);
  float rise=smoothstep(-.4,.5,vF.y);
  float edge=(1.-smoothstep(.006,.030+.014*k1.b,dep))*(.50+.42*rise);
  float wash=exp(-max(dep-.012,0.)*22.)*(.46+.20*rise);
  float ph=dep>.5?0.:fract(uTime*.13+texture2D(tNoise,p*.11).r*2.2),at=.30*(1.-ph)*(1.-ph)+.018,bw=.020+.10*at;float brk=dep>.5?0.:exp(-pow((dep-at)/bw,2.))*smoothstep(0.,.3,ph)*(1.-.4*ph)*.62*smoothstep(.36,.60,texture2D(tNoise,p*.37).g+.12*ph);
  float steep=length(vG.yz),cap=smoothstep(.62,1.30,vG.x/(uWave.x*1.35+.012)+steep*.55+(gust-.5)*.8)*smoothstep(.045,.13,uWave.x)*.72+smoothstep(.16,.46,vG.x-uWave.x*2.2)*mix(.26,.66,smoothstep(.40,.62,texture2D(tNoise,p*.21+uTime*.006).g));cap=min(cap,.80);if(uStorm>.01&&cap>.01)cap*=mix(1.,smoothstep(.34,.66,texture2D(tNoise,vec2(p.x*.62+p.y*.2,p.y*.17-uTime*.012)).r*.7+dab*.3)*.80,uStorm);
  float stk=uStorm<.01?0.:uStorm*.34*smoothstep(.40,.72,texture2D(tNoise,vec2(dot(p,vec2(.89,-.45))*.95,dot(p,vec2(.45,.89))*.10+uTime*.01)).g);
  float cov=max(max(edge,wash),brk)*step(-.02,dep)*(1.+.35*uStorm);cov=1.-(1.-min(cov,.97))*(1.-min(cap,.95))*(1.-stk)*(1.-clamp(mk.r*(1.02-.45*uDusk-.38*uStorm),0.,.96));
  float fa=smoothstep(1.02-cov,1.20-cov*1.02,lace+(dab-.5)*.42);fa=mix(fa,smoothstep(.12,1.,cov)*.72,lod*.75);fa*=smoothstep(.03,.16,cov);
  vec3 fc=uWc[4]*mix(uShM*1.15+.1,vec3(1.),mix(1.,sh,.8*(1.-uDusk)))*(.90+.10*smoothstep(.2,.9,lace))*(.90+.35*clamp(dot(n,uSun)-.6,-.4,.5));fc*=mix(1.,.86+.2*k2.g,1.-lod);
  c=mix(c,mix(c,fc,.42),smoothstep(.10,.75,cov)*.55*(1.-uDusk*.5));c=mix(c,fc,fa*.94);
  /* on a dark night the sea lights up where it is touched */
  float bio=uDusk*uDusk*(1.-.7*uStorm)*(mk.g+.55*max(edge,brk*.7)),soft_=uDusk*uDusk*textureLod(tMark,mu,2.6).g*in_;
  c+=vec3(.01,.30,.62)*soft_*.75+vec3(.05,.62,.95)*smoothstep(1.0-bio*.95,1.45-bio*.9,lace+.35*bio)*min(1.,bio*2.2)*.85;
  c+=vec3(.55,.95,1.)*step(.955,h1(floor(p*90.)+floor(uTime*3.+h1(floor(p*90.))*9.)))*smoothstep(.06,.4,bio)*(1.-smoothstep(.006,.016,px))*.6;
  c=airy(c,vW);
  c=min(max(c,vec3(0.)),vec3(6.));gl_FragColor=vec4(c,max(smoothstep(.002,.030,dep),fa*step(.0,dep)));
}`;
