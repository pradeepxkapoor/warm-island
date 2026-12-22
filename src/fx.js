// Everything that is drawn many times: islets and what stands on them, loose drops, marks on the water, lights.
import * as T from 'three';
import * as S from './shaders.js';
import {rng,clamp} from './util.js';
export const ZERO=new T.Matrix4().makeScale(0,0,0);
export class Pool{ // layers: 0 near detail, 1 the lighter copy for mirror, shadow and crowded far views, 3 the map of the land's height
  constructor(scene,geo,cap,{m,lite=null,layers=[0,1]}={}){this.cap=cap;this.n=0;this.k=0;this.free=[];this.meshes=[];const a=()=>new T.InstancedBufferAttribute(new Float32Array(cap*4),4);this.life=a();this.tint=a();
    const mk=(g,ls)=>{g.setAttribute('iLife',this.life);g.setAttribute('iTint',this.tint);const o=new T.InstancedMesh(g,m,1);o.instanceMatrix=this.M??=new T.InstancedBufferAttribute(new Float32Array(cap*16),16);o.count=0;o.visible=false;o.frustumCulled=false;o.layers.disableAll();for(const l of ls)o.layers.enable(l);scene.add(o);this.meshes.push(o)};
    if(lite){mk(geo,[0]);mk(lite,layers.filter(l=>l))}else mk(geo,layers)}
  add(M,born,delay,seed,tint,wild){let i=this.free.length?this.free.pop():this.n<this.cap?this.n++:-1;if(i<0)return null;
    M.toArray(this.M.array,i*16);this.life.setXYZW(i,born,1e8,delay,seed);this.tint.setXYZW(i,tint[0],tint[1],tint[2],wild);this.touch();return {pool:this,i}}
  touch(){for(const o of this.meshes){o.count=this.n;o.visible=this.n>0}this.M.needsUpdate=this.life.needsUpdate=this.tint.needsUpdate=true}
  kill(i,t){this.life.setY(i,t);this.life.needsUpdate=true}
  release(i){ZERO.toArray(this.M.array,i*16);this.free.push(i);if(this.free.length===this.n){this.n=0;this.free=[]}this.touch()}
  empty(){this.n=0;this.free=[];this.touch()}
  // actors are laid out afresh each frame
  put(M,seed,tint,wild,a=0,b=0,c=0){const i=this.k;if(i>=this.cap)return;this.k++;M.toArray(this.M.array,i*16);this.life.setXYZW(i,a,b,c,seed);this.tint.setXYZW(i,tint[0],tint[1],tint[2],wild)}
  show(){if(this.k||this.n){this.n=this.k;this.touch()}this.k=0}
}
export class Quads{ // flat instanced quads with n vec4s each
  constructor(cap,m,scn,names=['iP','iQ']){const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(2,2);g.index=b.index;g.setAttribute('position',b.attributes.position);this.cap=cap;this.n=0;this.free=[];this.k=0;
    this.a=names.map(n=>{const a=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return a});[this.P,this.Q]=this.a;g.instanceCount=0;this.g=g;this.mesh=new T.Mesh(g,m);this.mesh.frustumCulled=false;scn.add(this.mesh)}
  set(i,...v){v.forEach((q,j)=>this.a[j].setXYZW(i,...q))}
  dirty(){for(const a of this.a)a.needsUpdate=true}
  add(...v){const i=this.free.length?this.free.pop():this.n<this.cap?this.n++:-1;if(i<0)return null;this.set(i,...v);this.dirty();this.g.instanceCount=this.n;return {pool:this,i}}
  kill(i,t){this.Q.setY(i,t);this.Q.needsUpdate=true}
  release(i){this.P.setXYZW(i,0,0,0,0);this.Q.setXYZW(i,1e8,0,0,0);this.dirty();this.free.push(i)}
  empty(){this.n=0;this.free=[];this.k=0;this.g.instanceCount=0}
  put(...v){if(this.k<this.cap)this.set(this.k++,...v)}
  show(){const n=this.k;this.k=0;this.mesh.visible=n>0;if(n||this.g.instanceCount){this.g.instanceCount=n;this.dirty()}}
}
const one={blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,depthTest:false,depthWrite:false};
const pre={blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,transparent:true,depthWrite:false};
const soft={transparent:true,depthWrite:false,side:T.DoubleSide};
export class Fx{
  constructor(mat,U,over,Q){this.U=U;this.Q=Q;const R=this.R=rng(77);
    this.markS=new T.Scene();this.glowS=new T.Scene();
    this.glow=new Quads(1100,mat(S.shoreV,S.shoreF,one),this.glowS);
    this.marks=new Quads(Q.marks,mat(S.markV,S.markF,{...one,blendEquation:T.MaxEquation}),this.markS,['iA','iB']);this.DYN=26;this.mi=0;this.dy=0;for(let i=0;i<Q.marks;i++)this.marks.set(i,[0,0,0,0],[-99,1,0,0]);this.marks.g.instanceCount=Q.marks;this.marks.mesh.visible=true;
    this.mist=new Quads(160,mat(S.mistV,S.mistF,soft),over);this.smoke=new Quads(70,mat(S.smokeV,S.smokeF,soft),over);
    this.bits=new Quads(Q.bits,mat(S.bitV,S.bitF,pre),over,['iA','iB','iC','iD']);this.bi=0;this.bn=0;for(let i=0;i<Q.bits;i++)this.bits.set(i,[0,0,0,0],[0,0,0,-99],[.1,0,0,0],[1,1,1,1]);this.bits.g.instanceCount=0;this.last=-9;
    this.halos=new Quads(260,mat(S.haloV,S.haloF,pre),over,['iA','iB']);
    this.flies=new Quads(Q.flies,mat(S.flyV,S.flyF,pre),over,['iA']);
    this.rain=new Quads(Q.rain,mat(S.rainV,S.rainF,soft),over,['iA']);for(let i=0;i<Q.rain;i++)this.rain.set(i,[R(),R(),R(),(i+.5)/Q.rain]);this.rain.g.instanceCount=Q.rain;
    // the bolt: a jagged ribbon with branches, cut afresh for every strike
    this.boltG=new T.BufferGeometry();this.boltG.setAttribute('position',new T.BufferAttribute(new Float32Array(3*6*90),3));this.boltG.setAttribute('k',new T.BufferAttribute(new Float32Array(6*90),1));this.bolt=new T.Mesh(this.boltG,mat(S.boltV,S.boltF,{...pre,side:T.DoubleSide}));this.bolt.frustumCulled=false;this.bolt.visible=false;over.add(this.bolt);
    // the letter that falls out of the sky: trail, glow, glyph
    const g=new T.BufferGeometry(),p=[];for(const z of [2,1,0])for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])p.push(x,y,z);g.setAttribute('position',new T.Float32BufferAttribute(p,3));this.star=new T.Mesh(g,mat(S.starV,S.starF,pre));this.star.frustumCulled=false;this.star.visible=false;this.star.renderOrder=20;over.add(this.star);
    this.beam=new T.Mesh((()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,-1,0,1,1,0,0,0,0,-1,1,0,-1,-1,0],3));return g})(),mat(S.beamV,S.beamF,{...pre,side:T.DoubleSide}));this.beam.frustumCulled=false;over.add(this.beam);
    this.air=new T.Mesh(new T.PlaneGeometry(2,2),mat(S.airV,S.airF,{...pre,depthTest:false}));this.air.frustumCulled=false;this.air.renderOrder=30;over.add(this.air);
    this.word=new T.Mesh(new T.PlaneGeometry(2,2),mat(S.wordV,S.wordF,{...pre,depthTest:false}));this.word.frustumCulled=false;this.word.renderOrder=40;over.add(this.word);
    this.beam.renderOrder=12;this.halos.mesh.renderOrder=11;this.rain.mesh.renderOrder=14;this.bits.mesh.renderOrder=10;this.bolt.renderOrder=-5;
  }
  glyph(ch,face){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.font=`italic 230px ${face}`;x.fillStyle='#fff';x.textAlign='center';x.textBaseline='alphabetic';x.shadowColor='#fff';x.shadowBlur=10;x.fillText(ch,122,178);this.U.tGlyph.value?.dispose();const t=this.U.tGlyph.value=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace}
  // one loose thing. kind: 0 drop, 1 spray, 2 leaf, 3 spark
  bit(t,x,y,z,s,vx,vy,vz,life,kind,drag=0,col=[1,1,1],a=1){const i=this.bi++%this.Q.bits;this.bits.set(i,[x,y,z,s],[vx,vy,vz,t],[life,kind,this.R(),drag],[...col,a]);this.bn=Math.max(this.bn,Math.min(this.bi,this.Q.bits));this.last=Math.max(this.last,t+life);this.bitDirty=true}
  mark(t,x,z,size,life,kind,amp,rot=0){const i=this.DYN+this.mi++%(this.Q.marks-this.DYN);this.marks.set(i,[x,z,size,rot],[t,life,kind,amp]);this.markDirty=true;this.markEnd=Math.max(this.markEnd||0,t+life)}
  live(x,z,size,rot,kind,amp){if(this.dy<this.DYN)this.marks.set(this.dy++,[x,z,size,rot],[-1,1e9,kind,amp])}
  ring(x,z,t,w=1){this.mark(t,x,z,1.05*(.55+.45*w),3.3,0,Math.min(1.5,w))}
  // a crown of drops with a soft collar of spray. n scales with force
  splash(t,x,z,r,force=1,n=1){const R=this.R,k=Math.round((9+15*force)*n*this.Q.fx);
    for(let i=0;i<k;i++){const a=i/k*6.283+R()*.4,c=Math.cos(a),s=Math.sin(a),v=(.35+R()*.75)*(.7+.5*force),u=(1.1+R()*1.7)*(.62+.5*force);this.bit(t+R()*.07,x+c*r,.02,z+s*r,(.016+R()*.022)*(.8+.35*force),c*v,u,s*v,1.5,0)}
    const m=Math.round((4+5*force)*n*this.Q.fx);for(let i=0;i<m;i++){const a=i/m*6.283+R(),c=Math.cos(a),s=Math.sin(a);this.bit(t+R()*.08,x+c*r,.05,z+s*r,(.12+R()*.12)*(.6+.6*force),c*(.3+.5*force),(.5+R()*.7)*(.5+.6*force),s*(.3+.5*force),.8+R()*.6,1,2.2,[1,1,1],.75)}}
  column(t,x,z){const R=this.R,k=70*this.Q.fx;for(let i=0;i<k;i++){const a=R()*6.28,v=R()*.75,u=2.4+R()*3.4;this.bit(t+R()*.16,x+Math.cos(a)*.35,.05,z+Math.sin(a)*.35,.018+R()*.034,Math.cos(a)*v,u,Math.sin(a)*v,2.2,0);if(i%3==0)this.bit(t+R()*.14,x+Math.cos(a)*.3,.1,z+Math.sin(a)*.3,.20+R()*.24,Math.cos(a)*v*1.2,1.6+R()*3.6,Math.sin(a)*v*1.2,1.0+R()*.7,1,1.9,[1,1,1],.92)}}
  strike(R){ // a new lightning bolt in screen space hanging from uBolt
    const P=this.boltG.attributes.position.array,K=this.boltG.attributes.k.array;let n=0;const seg=(a,b,w,w2)=>{if(n>=90)return;const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*.56,ny=dx/l;const v=(q,s,w,j)=>{const o=(n*6+j);P[o*3]=q[0]+nx*s*w;P[o*3+1]=q[1]+ny*s*w;P[o*3+2]=0;K[o]=s};v(a,-1,w,0);v(b,-1,w2,1);v(b,1,w2,2);v(a,-1,w,3);v(b,1,w2,4);v(a,1,w,5);n++};
    const run=(x,y,dx,len,w,d)=>{const N=Math.ceil(len/.055);let p=[x,y];for(let i=0;i<N;i++){const q=[p[0]+dx/N+(R()-.5)*.075,p[1]-len/N*(.7+R()*.6)],a=w*(1-i/N*.75);seg(p,q,a,w*(1-(i+1)/N*.75));if(d&&R()<.30)run(q[0],q[1],(R()-.5)*.55,len*(1-i/N)*(.25+R()*.3),a*.5,d-1);p=q}};
    run(0,0,(R()-.5)*.25,1.0,.026,2);this.boltG.setDrawRange(0,n*6);this.boltG.attributes.position.needsUpdate=this.boltG.attributes.k.needsUpdate=true}
  clear(){this.bi=this.bn=0;this.bits.g.instanceCount=0;this.last=-9;for(let i=0;i<this.Q.marks;i++)this.marks.set(i,[0,0,0,0],[-99,1,0,0]);this.marks.dirty();this.mi=0;this.markEnd=0}
  frame(now){const U=this.U;for(let i=this.dy;i<this.DYN;i++)this.marks.set(i,[0,0,0,0],[-99,1,0,0]);this.live_=this.dy;this.dy=0;this.marks.dirty();
    if(this.bitDirty){this.bits.dirty();this.bits.g.instanceCount=this.bn;this.bitDirty=false}this.bits.mesh.visible=now<this.last;
    this.rain.mesh.visible=U.uRain.value>.01;this.flies.mesh.visible=U.uFly.value.x>.01&&this.flies.g.instanceCount>0;this.beam.visible=U.uBeam.value.w>.01;this.bolt.visible=U.uBolt.value.w>.01;this.word.visible=U.uInk.value>.004;void clamp}
}
