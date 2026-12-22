// What passes by, felt by everything that grows: a small springy sheet laid over the land. rg how far it is pushed, ba how fast.
// People press it down, boats and birds stir it, waves and new land send rings through it; then it swings back by itself.
import * as T from 'three';
const N=44,V=`varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}`;
const F=`precision highp float;uniform sampler2D tP;uniform vec4 uOld,uNew,uA[${N}],uB[${N}];uniform int uN;uniform float uDt;varying vec2 vP;
void main(){vec2 w=uNew.xy+vP*uNew.z,u=(w-uOld.xy)/uOld.z*.5+.5;vec4 s=u.x<0.||u.y<0.||u.x>1.||u.y>1.?vec4(0.):texture2D(tP,u);vec2 f=vec2(0.);
 for(int i=0;i<${N};i++){if(i>=uN)break;vec4 a=uA[i],b=uB[i];vec2 d=w-a.xy;float r=length(d)+1e-4;
  if(a.w<.5){float q=1.-r*r/(a.z*a.z);if(q>0.)f+=(d/r*b.z+b.xy)*q*(a.z>.3?q:1.);}else{float q=(r-a.z)/a.w;f+=d/r*b.z*exp(-q*q);}}
 s.zw+=(f-s.xy*62.)*uDt;s.zw*=exp(-3.6*uDt);s.xy+=s.zw*uDt;float l=length(s.xy);if(l>1.15){s.xy*=1.15/l;s.zw*=.6;}gl_FragColor=s;}`;
export class Field{
  constructor(gl,U,S){this.gl=gl;this.U=U;const o={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter};this.a=new T.WebGLRenderTarget(S,S,o);this.b=new T.WebGLRenderTarget(S,S,o);this.n=0;this.dt=0;this.rings=[];
    const many=()=>Array.from({length:N},()=>new T.Vector4());this.u={tP:{value:null},uOld:{value:new T.Vector4(0,0,6,0)},uNew:{value:new T.Vector4(0,0,6,0)},uA:{value:many()},uB:{value:many()},uN:{value:0},uDt:{value:0}};
    this.s=new T.Scene();const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:this.u,vertexShader:V,fragmentShader:F,depthTest:false,depthWrite:false}));m.frustumCulled=false;this.s.add(m);this.c=new T.Camera();this.fresh=true}
  // r reach; out pushes away from the middle; fx,fz carry along
  push(x,z,r,out,fx=0,fz=0){if(this.n>=N)return;this.u.uA.value[this.n].set(x,z,r,0);this.u.uB.value[this.n++].set(fx,fz,out,0)}
  ring(x,z,t,amp,speed=2.6,life=1.6){this.rings.push({x,z,t,amp,speed,life});if(this.rings.length>24)this.rings.shift()}
  begin(dt){this.n=0;this.dt=Math.min(.05,this.dt+dt)}
  end(now){let k=0;for(const r of this.rings){const a=now-r.t;if(a<0||a>r.life||k>13||this.n>=N)continue;k++;const f=1-a/r.life;this.u.uA.value[this.n].set(r.x,r.z,.15+r.speed*a,.30+.25*a);this.u.uB.value[this.n++].set(0,0,r.amp*f*f,0)}this.rings=this.rings.filter(r=>now-r.t<r.life&&now-r.t>-4);
    for(const s of this.U.uSurge.value){const t=this.U.uWave.value.w-s.z;if(!s.w||t<0||t>5||this.n>=N)continue;this.u.uA.value[this.n].set(s.x,s.y,.3+1.75*t,.55);this.u.uB.value[this.n++].set(0,0,95*s.w*Math.exp(-t*.45),0)}}
  clear(){this.rings=[];this.fresh=true}
  frame(){const g=this.gl,u=this.u,m=this.U.uMap.value;if(this.fresh){for(const r of [this.a,this.b]){g.setRenderTarget(r);g.clear()}this.fresh=false}
    if(this.dt<=0)return;u.uNew.value.copy(m);u.tP.value=this.a.texture;u.uN.value=this.n;u.uDt.value=this.dt;this.dt=0;this.U.tPush.value=null;g.setRenderTarget(this.b);g.render(this.s,this.c);u.uOld.value.copy(m);[this.a,this.b]=[this.b,this.a];this.U.tPush.value=this.a.texture}
}
