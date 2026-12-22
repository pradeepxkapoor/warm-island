import * as T from 'three';
import * as S from './shaders.js';
import {Sea,waterV,waterF} from './water.js';
import {Field} from './field.js';
import {Post} from './post.js';
import {setFine,HOUSES,land,skirt,make,MODEL} from './models.js';
import {place,skerry,SEED} from './layout.js';
import {grow,split,isSpace,isStop,isAsk,isBang,SMOKE,PAL} from './letters.js';
import {Life} from './life.js';
import {Words,FACE} from './words.js';
import {Events} from './events.js';
import {Film} from './film.js';
import {whaleGeo} from './whale.js';
import {paintMood} from './mood.js';
import {postcard} from './postcard.js';
import {Pool,Quads,Fx,ZERO} from './fx.js';
import {rng,hash,hex,mix3,clamp,mix,smooth,ramp} from './util.js';
import * as snd from './audio.js';
T.ColorManagement.enabled=false;
const $=s=>document.getElementById(s),input=$('t'),q=new URLSearchParams(location.search),demo=q.has('demo');
const calm=matchMedia('(prefers-reduced-motion: reduce)'),LIMIT=280,GAP_LIGHT=5;
if(demo)document.body.classList.add('demo');
let gl;try{gl=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})}catch(err){document.body.classList.add('flat');throw new Error('Warm Island needs WebGL: '+err.message)}
gl.outputColorSpace=T.LinearSRGBColorSpace;gl.autoClear=false;gl.info.autoReset=false;
document.body.prepend(gl.domElement);gl.domElement.setAttribute('aria-hidden','true');

/* ---------- how much this machine can paint, decided before the first frame ---------- */
const TIER=(()=>{const want=q.get('tier');if(want)return want;const g=gl.getContext(),x=g.getExtension('WEBGL_debug_renderer_info'),n=x?String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)):'';
  if(/Intel(?!.*Arc)|Radeon\(TM\) Graphics|Radeon Graphics|Radeon\(TM\) Vega|Vega \d|SwiftShader|Basic Render|llvmpipe|Mali|PowerVR|Adreno \(TM\) [1-6]/i.test(n))return 'low';
  return matchMedia('(pointer:coarse)').matches||/Apple/.test(n)?'mid':'high'})();
const Q={high:{px:8.4e6,under:.75,refl:.6,every:1,sh:4096,map:1024,far:999,marks:300,bits:2600,fx:1,rain:1500,flies:150,turf:86,grid:[200,170]},mid:{px:2.4e6,under:.5,refl:.42,every:2,sh:2048,map:768,far:90,marks:240,bits:1600,fx:.7,rain:800,flies:100,turf:42,grid:[150,120]},low:{px:.55e6,under:.36,refl:.30,every:2,sh:1024,map:512,far:44,marks:200,bits:1000,fx:.5,rain:480,flies:60,turf:24,grid:[110,84]}}[TIER];

setFine(TIER==='high'?2:TIER==='mid'?1:0);

/* ---------- stage ---------- */
// layer 0: near detail. layer 1: lighter copies for reflections, shadows and crowded far views. layer 2: always. layer 3: land, for its height map.
const scene=new T.Scene(),over=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.12,900),rcam=new T.PerspectiveCamera(),lcam=new T.OrthographicCamera(-1,1,1,-1,1,80),tcam=new T.OrthographicCamera();
rcam.layers.set(1);rcam.layers.enable(4);lcam.layers.set(1);tcam.layers.set(3);
const half={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
const landRT=new T.WebGLRenderTarget(Q.map,Q.map,half),glowRT=new T.WebGLRenderTarget(256,256,{...half,depthBuffer:false}),markRT=new T.WebGLRenderTarget(Q.map,Q.map,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),reflRT=new T.WebGLRenderTarget(4,4,{samples:0,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:TIER==='low'?2:12});
const shD=new T.DepthTexture(Q.sh,Q.sh,T.UnsignedIntType);shD.compareFunction=T.LessEqualCompare;shD.minFilter=shD.magFilter=T.LinearFilter;const shRT=new T.WebGLRenderTarget(Q.sh,Q.sh,{depthTexture:shD});
const val=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{value:v}])),v3=()=>new T.Vector3(),v4=(...a)=>new T.Vector4(...a),many=(n,f)=>Array.from({length:n},f);
const U=val({uTime:0,uSkyT:0,uCalm:0,uDusk:0,uDuskAge:0,uClip:-9,uSail:0,tPush:null,uHand:v4(9,9,0,1),uHandV:new T.Vector2(),uSun:v3(),uSunD:v3(),uSh:1/Q.sh,uLightM:new T.Matrix4(),tStroke:S.strokeTexture(TIER==='low'?2:8),tNoise:S.noiseTexture(),tCloud:TIER==='low'?S.cloudTexture(1024,256):S.cloudTexture(),tShadow:shD,tGlow:glowRT.texture,uMap:v4(0,0,6,0),uCam:v3(),uWind:.1,uWaterY:0,uStorm:0,uRain:0,uFlash:0,uFogD:.004,uFogH:.3,uWet:0,uGlowK:v4(.05,0,0,0),
  uShM:v3(),uShA:v3(),uHaM:v3(),uHaA:v3(),uLiM:v3(),uTopM:v3(),uSkyZ:v3(),uSkyM:v3(),uSkyH:v3(),uSunC:v3(),uCloudL:v3(),uCloudD:v3(),uFogC:v3(),uFogS:v3(),uWc:many(5,v3),uStars:0,uClouds:1,uMoonD:v4(.36,.30,-.88,0),uBow:v4(.3,-.12,-.95,0),uShA0:many(2,()=>v4()),uShB0:many(2,()=>v4()),uBoltD:v4(0,1,0,0),uBolt:v4(0,0,-9,0),
  uCr:v3(),uCu:v3(),uCf:v3(),uPj:v4(1,1,0,0),uGrid:v4(-1,1,1.2,500),uWave:v4(.03,0,0,0),uBulge:v4(0,0,1,0),uSurge:many(S.NSURGE,()=>v4(0,0,-99,0)),uSpine:many(12,()=>v4()),uWhale:v4(),
  tLand:landRT.texture,tMark:markRT.texture,tRefl:reflRT.texture,tText:null,tGlyph:null,uRes:new T.Vector2(),uTextBox:v4(),uTextW:new T.Vector2(1,1),uCaret:v4(),uCaretOn:1,uInk:1,uScale:1,uReflM:new T.Matrix4(),uBeam:v4(0,0,0,0),uBeamD:v4(1,0,0,5),uFly:v4(0,.02,0,0),uBox:v4(0,8,0,1),uRay:v4(),uAsp:1,uStar:v4(0,0,0,.2),uStarV:v4(0,-1,0,1),uStarA:0});
const surf=new Sea(gl,U,TIER),field=new Field(gl,U,TIER==='low'?160:256);U.tPush.value=field.a.texture;
const post=new Post(gl,U,TIER),wordS=new T.Scene();
const mat=(v,f,o={})=>new T.ShaderMaterial({uniforms:U,vertexShader:v,fragmentShader:f,...o}),D=T.DoubleSide,pm=(d,o={})=>mat(S.paintV,S.paintF,{side:D,defines:d,...o});
const paint=pm({}),actorM=pm({ACTOR:1}),birdM=pm({BIRD:1}),whaleM=pm({WHALE:1}),depthM=pm({DEPTH:1}),heightM=pm({HEIGHT:1}),pourM=mat(S.pourV,S.pourF,{side:D,transparent:true,depthWrite:false});
const under=pm({UNDER:1}),underA=pm({UNDER:1,ACTOR:1}),underW=pm({UNDER:1,WHALE:1}),sunk=[];const below=(o,m)=>{o.layers.enable(5);sunk.push([o,o.material,m])}; // what the sea looks down at
// the sky and the sea
const sky=new T.Mesh(new T.PlaneGeometry(2,2),mat(S.skyV,S.skyF,{depthWrite:false,defines:TIER==='low'?{LOWQ:1}:{}}));sky.frustumCulled=false;sky.renderOrder=5;sky.layers.set(2);sky.layers.enable(4);scene.add(sky);
const water=new T.Mesh((()=>{const [n,m]=Q.grid,g=new T.BufferGeometry(),p=[],ix=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)p.push(i/n*2-1,j/m,0);for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;ix.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);return g})(),mat(waterV,waterF,{transparent:true,side:D,defines:TIER==='low'?{LOWQ:1}:{}}));water.frustumCulled=false;water.renderOrder=9;water.layers.set(2);scene.add(water);
const whale=new T.InstancedMesh(whaleGeo(),whaleM,1);whale.setMatrixAt(0,new T.Matrix4());whale.geometry.setAttribute('iLife',new T.InstancedBufferAttribute(new Float32Array([0,1e8,0,.4]),4));whale.geometry.setAttribute('iTint',new T.InstancedBufferAttribute(new Float32Array([1,1,1,0]),4));whale.frustumCulled=false;whale.visible=false;whale.layers.enable(1);scene.add(whale);below(whale,underW);
const fx=new Fx(mat,U,over,Q),glow=fx.glow,mist=fx.mist,smoke=fx.smoke;wordS.add(fx.word);
const P=(g,cap,o)=>new Pool(scene,g,cap,{m:paint,...o});
const lands=[1,2,3,4,5].map(s=>P(land(s*17),LIMIT,{lite:land(s*17,true),layers:[0,1,3]})),pours=[1,2,3,4,5].map(s=>P(skirt(s*17),40,{m:pourM,layers:[2]})),pools={},SMALL=new Set(['tuft','pebble','cushion','step']);for(const p of pours)for(const o of p.meshes)o.renderOrder=12;
function pool(name,v=1){const k=name+v;if(!pools[k])pools[k]=P(make(name,v),name==='turf'?2600:name==='tuft'?1400:name==='cushion'?1500:SMALL.has(name)?800:LIMIT+4,name==='turf'?{layers:[0]}:{lite:make(name,v,true)});if(/^(j\d|jetty|stake)/.test(name))below(pools[k].meshes[0],under);return pools[k]}
const act=(n,cap,m=actorM,layers=[0,1])=>P(make(n),cap,{m,layers}),actors={boat:act('boat',6),trawler:act('trawler',3),...Object.fromEntries([0,1,2,3,4,5,6].map(i=>['p'+i,P(make('p'+i),i===3?6:12,{m:actorM,lite:make('p'+i,1,true),layers:[0,1]})])),dog:act('dog',6),sheep:act('sheep',40),umbrella:act('umbrella',24),bird:act('bird',48,birdM),lantern:act('lantern',90)};

for(const p of lands)below(p.meshes[0],under);for(const k of ['boat','trawler'])for(const o of actors[k].meshes)below(o,underA);
const ucam=new T.PerspectiveCamera();
/* ---------- the place ---------- */
const TREES=new Set(['tree','a1','a2','poplar','i1','i2','y1','bush','heart']);
const H=(...a)=>a.map(hex),{ROSE,GRASS,MOSS}=PAL;
const GROUND=H(0xd3b75c,0xbfb052,0xdcb060,0xa9a850),MOSSY=H(0x9aa24c,0x85974a,0xb4aa56),WILD=H(0xd98f50,0xd9a04c);
let now=0,marks=[],pieces=[],dying=[],nextBorn=0,duskOn=false,duskT=-99,tide=0,tideV=0,wind=.1,sail=0,actT=0,shadowDirty=1,W=1,Hh=1,dpr=1,tall=innerWidth<innerHeight,settleAt=1e9,smokes=0,night=0,halosAt=[];
const M4=new T.Matrix4(),Q4=new T.Quaternion(),UP=new T.Vector3(0,1,0),P3=new T.Vector3(),S3=new T.Vector3();
const at=(x,y,z,r,sx,sy=sx)=>M4.compose(P3.set(x,y,z),Q4.setFromAxisAngle(UP,r),S3.set(sx,sy,sx));
const ripple=(x,z,t,w)=>fx.ring(x,z,t,w),pick=(a,r)=>a[r*a.length|0],seedP={...SEED};
const life=new Life({field,pool,glow,actors,dying,ripple,fx,film:demo,view:()=>frame.b}),events=new Events({U,fx,actors,Q,whaleMesh:whale,snd:(k,c,b)=>snd.play(k,c,b)});

function ctxOf(k){ // what a character can know about its neighbours
  const m=marks[k],c={nth:0,first:!k||marks[k-1].space};for(let i=0;i<k;i++)if(marks[i].g?.fam&&marks[i].g.fam===m.fam)c.nth++;c.prev=k?marks[k-1].g?.m:null;return c}
function dress(p,g,born,delay=.12){ // everything standing on one piece
  const R=rng(p.seed^0x51),own=[],pace=(p.pace??3)/9,add=o=>{if(o)own.push(o)},wild=clamp((pace-.45)*1.8),y=p.h*1.02;p.grows=g?.kind;
  if(g){const s=(g.size<.75?(g.s||1):(1.1+R()*.16)*(g.s||1))*(.94+.12*(1-pace))*(g.big?1.2:1)*(p.ws?.35+.65*p.ws:1)*(p.opens&&g.size===1?1.05:1),sy=s*(.92+.45*wild*(g.kind==='living'?1:.2)+.12*R()),seed=R(),t=g.tint||(g.tints?pick(g.tints,R()):[1,1,1]);
    let rot=(R()-.5)*1.1;if(g.rot!=null)rot=g.rot;else if(g.m==='j0'||g.m==='j1')rot=Math.atan2(p.x,Math.max(.4,Math.abs(p.z)))*.6+(R()-.5)*.4;else if(g.spin)rot=R()*6.28;
    let px=p.x,pz=p.z;if(g.mate){px-=p.r*.22;pz-=p.r*.1}
    const S1=g.mate?s*.86:s,Sy=g.mate?sy*.86:sy,on=g.always?9+seed:seed;add(pool(g.m,g.v).add(at(px,y,pz,rot,S1,Sy),born,delay,on,t,wild*(R()-.25)));p.rot=rot;p.scale=S1;
    if(g.glow){const j=g.m[0]==='j',gx=j?px+Math.sin(rot)*.9:px+Math.sin(rot)*.25,gz=j?pz+Math.cos(rot)*.9:pz+Math.cos(rot)*.25;add(glow.add([gx,gz,0,g.glow],[born,1e8,0,on]));p.lamp={x:gx,z:gz,y:y+.42*Sy,s:on,k:g.kind==='lamp'?1:.6}}
    if(g.mate)add(pool(g.mate).add(at(p.x+p.r*.46,y,p.z+p.r*.3,R()*6,s*.5),born,delay+.1,R(),g.mateTint?pick(PAL[g.mateTint],R()):[1,1,1],0));
    if(g.accent){for(let i=0;i<3;i++)add(pool('tuft').add(at(p.x+(R()-.2)*p.r*.7,y,p.z+p.r*(.3+R()*.3),R()*6,1.2),born,delay+.2,R(),pick(ROSE,R()),0))}
    const sm=SMOKE[g.m];if(sm&&smokes<11){const c=Math.cos(rot),n=Math.sin(rot),x=px+(sm[0]*c+sm[2]*n)*S1,z=pz+(-sm[0]*n+sm[2]*c)*S1,f=g.fam==='c'?1.15:.9;smokes++;p.smokes=(p.smokes||0)+1;for(let i=0;i<6;i++)add(smoke.add([x,z,y+sm[1]*Sy,f],[born,1e8,i/6+seed,R()]))}
    if(!g.glow&&p.opens){const a=.9+R()*1.3,r=p.r*.74,X=p.x+Math.cos(a)*r,Z=p.z+Math.sin(a)*r,sd=R();add(pool('stake').add(at(X,p.h,Z,R()*6,1.15),born,delay+.17,sd,[1,1,1],0));add(glow.add([X,Z,0,1.5],[born,1e8,0,sd]));p.lamp={x:X,z:Z,y:p.h+.42,s:sd,k:.9}}} // one small lamp for every word
  return own;
}
const MEADOW=hex(0x7fa23e),greener=c=>mix3(c,MEADOW,.46);
function raise(p,g,born,first){ // one piece of land comes up through the water
  const R=rng(p.seed^0x77),own=[],pace=p.pace==null?.3:p.pace/9,add=o=>{if(o)own.push(o);return o},small=p.r<.46;
  const WR=rng(p.word*7919+13),wg=pick(GROUND,WR()),wm=WR();let c=mix3(wg,pick(GROUND,R()),.3);if(p.kind)c=hex(0xd6b45c);const mossy=clamp((.46-pace)*2.4+(wm-.35)*.9+(R()-.5)*.3);c=mix3(mix3(c,pick(MOSSY,WR()),clamp(mossy*1.25)*.9),pick(WILD,R()),clamp((pace-.6)*1.6)*.6);c=greener(c);
  M4.compose(P3.set(p.x,0,p.z),Q4.setFromAxisAngle(UP,R()*6.28),S3.set(p.r*(.97+R()*.14),p.h,p.r*(.93+R()*.1)));add(lands[p.seed%5].add(M4,born,0,R(),c,0));p.sunk=0;
  if(!first){const o=pours[p.seed%5].add(M4,born,0,R(),[g?.big||p.hero?3.4:1.9,0,0],0);if(o)dying.push({own:[o],t:born+(p.hero?3.5:2.1)})}
  const n=p.kind==='seed'?3:small?2:3,tt=greener(mix3(pick(GRASS,R()),pick(MOSS,R()),mossy)),wild=clamp((pace-.45)*1.8),dens=Math.min(1,60/Math.max(30,pieces.length))*(demo?1.25:1);
  for(let i=0;i<n;i++){const a=R()*6.28,r=p.r*(.62+R()*.24);add(pool('tuft').add(at(p.x+Math.cos(a)*r,p.h,p.z+Math.sin(a)*r,R()*6,.8+R()*.6,(.8+R()*.6)*(1+wild*.8)),born,.18+R()*.25,R(),tt,wild))}
  // a thick coat of grass, thinner where feet go
  {const G=rng(p.seed^0x99),k=Math.round(Q.turf*(p.r/.65)**2*dens),k0=Math.round({high:40,mid:26,low:15}[TIER]*(p.r/.65)**2*dens);for(let i=0;i<k0*7;i++)R();for(let i=0;i<k;i++){const a=i*2.39996+G()*.6,r=p.r*Math.sqrt((i+.5)/k)*.93;add(pool('turf',i%7===3?2:i%5===1?3:1).add(at(p.x+Math.cos(a)*r,p.h*(1.02-.09*Math.max(0,r/p.r-.7)/.3),p.z+Math.sin(a)*r,G()*6,.75+G()*.5,(.7+G()*.75)),born,.12+G()*.4,G(),mix3(c,tt,.22+G()*.25).map(v=>Math.min(1,v*(1.0+G()*.16))),0))}}
  for(let i=0;i<mossy*3.5;i++){const a=R()*6.28,r=p.r*(.5+R()*.42);add(pool('cushion').add(at(p.x+Math.cos(a)*r,p.h*.94,p.z+Math.sin(a)*r,R()*6,.7+R()*.8),born,.25+R()*.4,R(),pick(MOSS,R()),0))}
  for(let i=0;i<4;i++){const a=R()*6.28,r=p.r*(1.03+R()*.14);if(R()<.74)add(pool('pebble').add(at(p.x+Math.cos(a)*r,.03,p.z+Math.sin(a)*r,R()*6,.6+R()*1.0),born,.1+R()*.2,R(),[1,1,1],0))}
  if(!first){const w=small?.6:g?.big||p.hero?1.45:1;ripple(p.x,p.z,born,w);if(g?.big||p.hero)ripple(p.x,p.z,born+.16,.8);fx.splash(born+.06,p.x,p.z,p.r*.95,p.hero?1.7:g?.big?1.1:small?.35:.6,p.hero?2.2:1);fx.mark(born+.1,p.x,p.z,p.r*1.1,2.6,5,.7);if(p.hero){fx.column(born,p.x,p.z);events.surge(p.x,p.z,born,.10);snd.play('crash')}}
  if(!first&&now>born-1){field.ring(p.x,p.z,born+.10,small?100:g?.big||p.hero?300:190);if(g&&HOUSES.has(g.m))field.ring(p.x,p.z,born+.42,80,2.1,1.1)}
  p.own=own;p.born=born;p.top=dress(p,g,born);p.leaf=g&&TREES.has(g.m)?(g.m==='i1'?hex(0xf4bc4a):g.tint||pick(PAL.FOL,R())):null;
  if(g&&HOUSES.has(g.m)&&!first&&now>born-1){ // a ring of dust and torn grass as its feet come down
    const D=rng(p.seed+91),y=p.h+.03,k=Math.round(15*Q.fx);for(let i=0;i<k;i++){const a=i/k*6.283+D()*.4,c=Math.cos(a),s=Math.sin(a),r=p.r*.42;fx.bit(born+.22+D()*.10,p.x+c*r,y,p.z+s*r,.09+D()*.09,c*(.45+D()*.4),.22+D()*.35,s*(.45+D()*.4),.55+D()*.4,1,2.6,[1,.93,.80],.85);if(i%3===0)fx.bit(born+.24+D()*.1,p.x+c*r,y,p.z+s*r,.022+D()*.014,c*.6,1.0+D()*.8,s*.6,1.3,2,1.2,[.62,.66,.30],1)}}
}
function sink(p,t){const d=Math.max(t,p.born||0),own=[...(p.own||[]),...(p.top||[])];p.sunk=d;smokes-=p.smokes||0;p.smokes=0;for(const o of own)o.pool.kill(o.i,d);if(own.length)dying.push({own,t:d+1});if(p.r){field.ring(p.x,p.z,d+.08,-85,1.9,1.1);ripple(p.x,p.z,d+.12,.55);fx.mark(d+.2,p.x,p.z,p.r,1.8,5,.5)}}
function push(ch,pace,quick){
  const last=marks[marks.length-1],k=marks.length,m={ch,pace};nextBorn=Math.max(now,nextBorn+(quick?.045:0));const born=nextBorn;actT=Math.max(actT,born);settleAt=born+(quick?1:.85);marks.push(m);shadowDirty=1;
  if(isSpace(ch)){m.space=true;const p=pieces[pieces.length-1]||seedP;if(!quick||k%4===0)ripple(p.x,p.z,born,1.2);if(!quick)snd.play('space');return}
  if(isAsk(ch)){const p=pieces.at(-1)||seedP,R=rng(hash(k,63));m.own=[];m.born=born;for(let i=0;i<9;i++){const a=i*2.4+R(),r=.4+R()*1.5,o=mist.add([p.x+Math.cos(a)*r*1.35,p.z+Math.sin(a)*r*.9+.25,.9+R()*1.15,.10+R()*.55],[born,1e8,R(),i*.16]);if(o)m.own.push(o)}if(!quick)snd.play('mist');return}
  m.fam=grow(ch).fam;const g=m.g={...grow(ch,ctxOf(k)),...film?.cast(k)},nw=!!last?.space&&pieces.length>0;m.ps=[];
  const list=demo?[...pieces]:[seedP,...pieces];if(!list.length)list.push(seedP);
  if(nw&&!pieces.some(p=>p.kind==='light')&&list[list.length-1].word+1>=GAP_LIGHT){const s=film?.light||skerry(list,tall);s.opens=false;pieces.push(s);m.ps.push(s);raise(s,{m:'light',v:1,kind:'wood',size:1,s:.92,glow:3,rot:demo?-.5:null},born+.25);life.onPush(s,now);list.push(s)}
  let since=0,stop=false;if(nw){for(let i=k-1;i>=0;i--){if(marks[i].space)since++;if(marks[i].g0)break;if(!marks[i].space&&i>=k-2&&(isStop(marks[i].ch)||isBang(marks[i].ch)||isAsk(marks[i].ch)))stop=true}}const newGroup=nw&&(stop&&since>1||since>=8);if(newGroup||!pieces.length)m.g0=true;
  const p=place(list,{code:ch.codePointAt(0),pace,newWord:nw,newGroup,size:g.size,big:g.big,tall:tall&&!demo,anchor:film?.anchor(k)});if(demo&&!pieces.length)p.hero=true;p.opens=nw||pieces.length===0;pieces.push(p);m.ps.push(p);raise(p,g,born);life.onPush(p,now);
  if(isBang(ch))life.flock(p,born+.12);if(!quick){snd.play(g.kind,(ch.codePointAt(0)*7)%10,g.big);if(isBang(ch))snd.play('birds')}
}
function pop(quick){const m=marks.pop();if(!m)return;const t=quick?now+quick*.016:now;if(m.ps){for(const p of m.ps){pieces.splice(pieces.indexOf(p),1);life.onPop(p,t);sink(p,t)}}else if(m.own)sink(m,t);if(!pieces.length)life.clear(t);tideV+=quick?.25:.9;nextBorn=Math.min(nextBorn,now);actT=Math.max(t,now);settleAt=t+.9;shadowDirty=1;if(!quick)snd.play('back')}
function evolve(ch){ // an accent or vowel sign joined the last character: its land stays, what stands on it changes
  const m=marks.at(-1),p=m.ps?.at(-1);if(!p)return false;m.ch=ch;m.g=grow(ch,ctxOf(marks.length-1));smokes-=p.smokes||0;p.smokes=0;for(const o of p.top)o.pool.kill(o.i,now);dying.push({own:p.top,t:now+1});p.top=dress(p,m.g,now-.6,.62);actT=now;shadowDirty=1;settleAt=now+.9;snd.play('living',ch.length);return true}
function rebuild(){ // the page turned: the same words flow to its new shape, already grown
  const keep=marks.map(m=>[m.ch,m.pace]),t=text;for(const m of marks){for(const p of m.ps||[])sink(p,now-2);if(m.own)sink(m,now-2)}marks=[];pieces=[];life.clear(now-2);const n0=now;nextBorn=-20;const real=now;now=real-6;for(const [c,p] of keep){push(c,p,true)}now=real;
  fx.clear();nextBorn=now;actT=now;shadowDirty=1;settleAt=now+.3;text=t}

/* ---------- writing ---------- */
let lastKey=0,ema=4,text='',shown=[];
const words=new Words(U,demo);
function setDusk(on){if(on===duskOn)return;duskOn=on;if(on){duskT=now;settleAt=Math.min(settleAt,now);snd.play('dusk')}else hold=0;snd.setNight(on);document.body.classList.toggle('dusk',on);words.dirty=true}
function sync(v,rhythm){ // whatever produced the new value (key, paste, composition, swipe), only the difference happens
  const a=shown,b=split(v);let k=0;while(k<a.length&&k<b.length&&a[k]===b[k])k++;
  let nd=a.length-k;const na=b.length-k;if(!nd&&!na){text=v;return}
  if(nd===1&&na>=1&&a[k].codePointAt(0)===b[k].codePointAt(0)&&evolve(b[k])){nd=0;k++}
  for(let i=0;i<nd;i++)pop(nd>1?i+1:0);
  const add=b.length-k;if(add>0){if(now>hold)setDusk(false);closed=false;const t=performance.now(),dt=t-lastKey;lastKey=t;
    // rhythm: quick keys run towards 9, a slow considered hand towards 0
    if(add===1&&!rhythm){const p=clamp((430-dt)/330)*9;ema=mix(ema,dt>2500?3:p,.45)}
    for(let i=0;i<add;i++)push(b[k+i],rhythm?+(rhythm[k+i]??4):add>1?3+hash(b[k+i].codePointAt(0),k+i)%4:Math.round(ema),add>1);
    if(add===1)wind=Math.max(wind,.05+.95*Math.pow(ema/9,2.2))}
  text=v;shown=b;words.set(text,now);if(add>0&&!demo)call(v,add);
}
// four words are also wishes
let hold=0,closed=false,storm=null,shower=null,guest=null;
const inWay=(x,z,p)=>Math.abs(p.x-x)<1.75+p.r&&p.z+p.r>z-.75; // land here would stand on the leap, or hide it
function openWater(){ // in front of the coast, where nothing stands between it and whoever is looking; the shallowest such bay
  const ps=[seedP,...pieces],x0=Math.min(...ps.map(p=>p.x)),x1=Math.max(...ps.map(p=>p.x)),cx=(x0+x1)/2;let b=null,s=1e9;
  for(let i=0;i<=24;i++){const x=x0+(x1-x0)*i/24;let z=-9;for(const p of ps)if(Math.abs(p.x-x)<1.75+p.r)z=Math.max(z,p.z+p.r);z+=.85;const c=.16*z+.8*Math.abs(x-cx);if(c<s){s=c;b=[x,z]}}return b}
function wish(w){const t=now;if(w==='whale'){const [x,z]=openWater(),busy=events.whales.filter(o=>o.t0+4>t).at(-1);if(events.whales.filter(o=>o.t0>t).length>1)return;life.flock({x,z,h:.2,seed:hash(t*10,7)},t+1.4);snd.play('whale');events.whale({x,z,yaw:hash(t*10,1)%2?.12:Math.PI-.12,t0:Math.max(t+3.2,busy?busy.t0+5.5:0),amp:.26})}
  else if(w==='rain'){if(shower&&t<shower.t+shower.len)shower.len=t-shower.t+13;else shower={t,len:13}}
  else if(w==='storm'){if(storm&&t<storm.t+storm.len)storm.len=t-storm.t+14;else storm={t,len:14};events.strikes=events.strikes.filter(s=>s.on||s.t<t+3);for(const [d,x] of [[3.4,-.3],[6.1,.35],[8.0,-.05],[10.2,.5]])events.strike(t+d,[x,.42,-.9],d===6.1?1.2:.9);snd.play('horn')}
  else if(w==='night'){hold=t+16;setDusk(true);const ps=pieces.filter(p=>p.kind!=='light');for(let i=0,n=Math.min(46,12+ps.length*2,70-events.lights.filter(l=>t<l.t+20).length);i<n;i++){const p=ps[i%ps.length],a=hash(i,5)%628/100;events.lantern(t+4.5+i*.17+hash(i)%50/100,p.x+Math.cos(a)*p.r*.6,p.h+.25,p.z+Math.sin(a)*p.r*.6,1.1)}events.starsAt=t+3;setTimeout(()=>duskOn&&snd.play('lanterns'),4600)}}
function call(v,n){const tail=v.slice(Math.max(0,v.length-Math.max(n,1)-6)).toLowerCase(),m=[...tail.matchAll(/(?<![\p{L}])(rain|whale|storm|night)/gu)].filter(m=>m.index+m[0].length>tail.length-n);for(const w of new Set(m.map(m=>m[1])))wish(w)}
const clean=s=>s.replace(/[\r\n\t]+/g,' ').replace(/^\s+/,'');
input.addEventListener('input',e=>{if(demo)return;snd.wake();let v=clean(input.value);
  if(duskOn&&closed&&v.length>text.length&&v.startsWith(text)&&!/\s$/.test(text)&&/^[\p{L}\p{N}]/u.test(v.slice(text.length)))v=text+' '+v.slice(text.length); // a new morning starts a new word
  const g=split(v);if(g.length>LIMIT)v=g.slice(0,LIMIT).join('');if(v!==input.value&&!e.isComposing){input.value=v;input.setSelectionRange(v.length,v.length)}sync(v)});
input.addEventListener('compositionend',()=>{const v=clean(input.value);if(v!==input.value)input.value=v});
const enter=()=>{if(!demo&&pieces.length){closed=true;hold=0;setDusk(true)}};
input.addEventListener('keydown',e=>{snd.wake();if(e.key==='Enter'&&!e.isComposing){e.preventDefault();enter()}});
input.addEventListener('beforeinput',e=>{if(e.inputType==='insertLineBreak'||e.inputType==='insertParagraph'){e.preventDefault();enter()}});
addEventListener('keydown',e=>{if(document.activeElement===document.body&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key.length===1||e.key==='Backspace'))input.focus()});
addEventListener('pointerup',e=>{if(demo)return;snd.wake();if(!e.target.closest('button'))input.focus({preventScroll:true})});
// a tap also sends an old-style mousedown, which would take the focus (and the phone keyboard) away again
addEventListener('mousedown',e=>{if(e.target!==input&&!e.target.closest('button'))e.preventDefault()});
addEventListener('click',e=>{if(!e.target.closest('button')&&!demo)input.focus({preventScroll:true})});
for(const b of document.querySelectorAll('button'))b.addEventListener('pointerdown',e=>e.preventDefault());
$('mute').onclick=e=>{const b=e.currentTarget,m=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',m);snd.setMuted(m)};
const say=t=>{$('live').textContent=t;setTimeout(()=>$('live').textContent='',2500)},tick1=b=>{b.classList.add('ok');setTimeout(()=>b.classList.remove('ok'),1600)};
// v=2: rhythm counted per visible character. Links without v come from the first version; they still open with the same words and rhythm.
const link=()=>location.origin+location.pathname+'#v=2&t='+encodeURIComponent(text)+(marks.length?'&r='+marks.map(m=>m.pace).join(''):'')+(duskOn?'&d=1':'');
$('copy').onclick=async()=>{const u=link();let ok=true;try{await navigator.clipboard.writeText(u)}catch{const s=document.createElement('textarea');s.value=u;s.style.cssText='position:fixed;opacity:0';document.body.append(s);s.select();ok=document.execCommand('copy');s.remove();input.focus()}
  if(ok)tick1($('copy'));say(ok?'Link copied':'Could not copy the link')};
$('card').onclick=async()=>{const b=$('card');if(b.disabled||!pieces.length)return;b.disabled=true;try{if(await postcard({snap,text}))tick1(b),say('Postcard saved')}catch{say('Could not make the postcard')}b.disabled=false;input.focus({preventScroll:true})};
function fromURL(){const h=new URLSearchParams(location.hash.slice(1)),t=h.get('t')??q.get('text');if(t==null)return;const v=split(clean(t)).slice(0,LIMIT).join(''),r=h.get('r')||'';input.value=v;const old=h.get('v')!=='2';let rr=/^\d+$/.test(r)?r:'';if(rr&&old){let i=0;rr=split(v).map(g=>{const d=rr[i]??'4';i+=[...g].length;return d}).join('')}sync(v,rr);if(h.get('d')||q.has('dusk'))setTimeout(()=>{closed=true;setDusk(true)},900+v.length*50)}
addEventListener('hashchange',()=>{setDusk(false);fromURL()});

/* ---------- the page ---------- */
const vv=()=>window.visualViewport||{width:innerWidth,height:innerHeight,offsetTop:0,scale:1};let wide0=0;
function resize(){const w0=W,h0=Hh;W=Math.max(200,innerWidth);Hh=Math.max(180,Math.round(vv().scale>1.05?innerHeight:Math.min(innerHeight,vv().height)));
  dpr=Math.min(2,devicePixelRatio||1,Math.sqrt(Q.px/(W*Hh)));gl.setPixelRatio(dpr);gl.setSize(W,Hh);gl.domElement.style.top=vv().offsetTop+'px';cam.aspect=W/Hh;
  const bw=gl.domElement.width,bh=gl.domElement.height;U.uRes.value.set(bw,bh);reflRT.setSize(Math.max(2,bw*Q.refl|0),Math.max(2,bh*Q.refl|0));surf.size(bw,bh,Q.under);post.size(bw,bh);
  // only a real turn of the page changes its shape; a phone keyboard opening does not
  if(W!==wide0){wide0=W;const t=W<innerHeight;if(t!==tall){tall=t;if(marks.length&&!demo)rebuild()}}
  words.resize(W,Hh,bw/W,vv().offsetTop,input,now);if(w0!==W||Math.abs(h0-Hh)>innerHeight*.5)jump=true}
addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);window.visualViewport?.addEventListener('scroll',()=>{gl.domElement.style.top=vv().offsetTop+'px'});

/* ---------- camera ---------- */
let jump=true;const C={x:0,z:0,r:7,e:.42,l:.17,v:{}};
function extent(){let x0=-.5,x1=.5,z0=-.5,z1=.5;for(const p of demo&&pieces.length?pieces:[seedP,...pieces]){x0=Math.min(x0,p.x-p.r);x1=Math.max(x1,p.x+p.r);z0=Math.min(z0,p.z-p.r);z1=Math.max(z1,p.z+p.r)}return[x0,x1,z0,z1]}
function frame(dt,aspect=cam.aspect,area=null){
  let [x0,x1,z0,z1]=extent(),cast=[seedP,...pieces];
  frame.b={cx:(x0+x1)/2,cz:(z0+z1)/2,w:(x1-x0)/2+1,d:(z1-z0)/2+1,top:2.4+clamp((pieces.length-8)/110)*1.2};
  // a whale is worth going to see: a wide place is left for a moment for the shore it leaps by, unless somebody is still writing
  if(guest&&!area){cast.push(guest);if(pieces.length>30&&now>nextBorn+1.1){cast=cast.filter(p=>Math.hypot(p.x-guest.x,p.z-guest.z+1.2)<3.6);x0=guest.x-3;x1=guest.x+3}}
  let vt=-9,vb=9;const n=pieces.length,big=clamp((n-8)/110),EL=(tall&&aspect<1?.34+.44*clamp((n-6)/60):.125+.48*clamp((n-7)/62));const sE=Math.sin(C.e),cE=Math.cos(C.e);
  for(const p of [seedP,...pieces]){const hi=p.kind==='light'?2.35:p.kind==='seed'?.75:p.h+1.4;vt=Math.max(vt,hi*cE-(p.z-p.r*.4)*sE);vb=Math.min(vb,-(p.z+p.r)*sE-.2)}
  // the place owns the page between the top edge and the words
  cam.fov=30;const th=Math.tan(cam.fov*Math.PI/360),A=area||{top:.03+(tall?.05:0),bottom:words.top/Hh+.015},use=Math.max(.3,1-A.top-A.bottom),mid=A.bottom+use/2,small=6.0*(aspect<.8?1.22:1);
  const tcx=(x0+x1)/2,pad=tall?.35:.7,kx=th*aspect*.95,ky=th*use*.97;
  // near things look bigger: find the centre and distance that truly hold every islet between top edge and words
  let vc=(vt+vb)/2,need=small,tcz=0;for(let i=0;i<5;i++){tcz=(.35*cE-vc)/sE;let nt=0,nb=0,nx=0;for(const p of cast){const hi=p.kind==='light'?2.35:p.kind==='seed'?.75:p.h+1.4,f=(p.z-tcz)*cE,f1=f+hi*sE,f0=f+p.r*cE;
      nt=Math.max(nt,(hi*cE-(p.z-p.r*.4)*sE-vc+.1)/ky+f1);nb=Math.max(nb,(vc+(p.z+p.r)*sE+.3)/ky+f0);nx=Math.max(nx,(Math.abs(p.x-tcx)+p.r+pad)/kx+f0)}
    need=Math.max(nt,nb,nx,small);if(i<4)vc+=(nt-nb)*ky*.45}
  const s=(k,t,w)=>{if(jump){C[k]=t;C.v[k]=0;return}C.v[k]=(C.v[k]||0)+((t-C[k])*w*w-2*w*(C.v[k]||0))*dt;C[k]+=C.v[k]*dt};
  s('e',EL,1.6);s('x',tcx,3.8);s('z',tcz,3.8);s('r',need,need>C.r?4.6:1.5);s('l',mid*2-1,3);jump=false;
  const az=calm.matches||area?0:Math.sin(now*.11)*.055,d=C.r+1.2,ce=Math.cos(C.e);
  aim(C.x+Math.sin(az)*ce*d,Math.sin(C.e)*d+.35,C.z+Math.cos(az)*ce*d,C.x,.35,C.z,cam.fov,-C.l,aspect);
  mapTo(...extent());const m=U.uMap.value;light(m.x,m.y,m.z);
}
function aim(px,py,pz,tx,ty,tz,fov,shift=0,aspect=cam.aspect,roll=0){cam.fov=fov;cam.up.set(Math.sin(roll),Math.cos(roll),0);cam.position.set(px,py,pz);cam.lookAt(tx,ty,tz);cam.aspect=aspect;cam.updateProjectionMatrix();cam.projectionMatrix.elements[9]=shift;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld();cam.far0=Math.hypot(px-tx,py-ty,pz-tz);U.uScale.value=Math.pow(clamp(cam.far0/9,.22,4),.6)}
let mapE=0;function mapTo(x0,x1,z0,z1){const e=Math.max(x1-x0,z1-z0)/2+4.0;mapE=Math.max(e,now<actT+2?mapE:0);const m=U.uMap.value;if(m.z!==mapE||m.x!==(x0+x1)/2||m.y!==(z0+z1)/2){m.set((x0+x1)/2,(z0+z1)/2,mapE,0);shadowDirty=1;landOld=true}}
const LK={x:0,z:0,e:0,s:new T.Vector3()};
function light(x,z,e){const s=U.uSun.value;if(!shadowDirty&&LK.x===x&&LK.z===z&&LK.e===e&&LK.s.distanceToSquared(s)<1e-5)return;if(LK.x===x&&LK.z===z&&LK.e===e){if(frameNo%(TIER==='high'?2:4)&&now>.1)return}else landOld=true;LK.x=x;LK.z=z;LK.e=e;LK.s.copy(s);shadowDirty=1;
  lcam.left=-e*1.1;lcam.right=e*1.1;lcam.bottom=-e*Math.min(1.1,s.y+.45);lcam.top=e*Math.min(1.1,s.y+.45);lcam.near=1;lcam.far=80;lcam.position.set(x,0,z).addScaledVector(s,40);lcam.lookAt(x,0,z);lcam.updateProjectionMatrix();lcam.updateMatrixWorld();U.uLightM.value.multiplyMatrices(lcam.projectionMatrix,lcam.matrixWorldInverse)}
const F3=new T.Vector3();
function view(c){ // what sky and sea need to know about whoever is looking
  const e=c.matrixWorld.elements,p=c.projectionMatrix.elements;U.uCam.value.set(e[12],e[13],e[14]);U.uCr.value.set(e[0],e[1],e[2]);U.uCu.value.set(e[4],e[5],e[6]);U.uCf.value.set(-e[8],-e[9],-e[10]);U.uPj.value.set(p[0],p[5],p[9],2/(p[5]*U.uRes.value.y||1));
  const f=U.uCf.value,u=U.uCu.value,top=u.y>1e-3?-f.y/u.y*p[5]-p[9]:9;U.uGrid.value.set(-1.5,Math.min(top-.0015,1.25),1.22,520);return top}
const CP=new T.Plane(),CQ=new T.Vector3(),UPV=new T.Vector3(0,1,0);
function reflect(){ // look up through the surface from below, seeing only what stands above it
  const y=water.position.y+U.uWaterY.value,p=cam.position,f=F3.set(0,0,-1).applyQuaternion(cam.quaternion);rcam.position.set(p.x,2*y-p.y,p.z);rcam.up.set(0,1,0);rcam.lookAt(p.x+f.x,2*y-p.y-f.y,p.z+f.z);
  rcam.projectionMatrix.copy(cam.projectionMatrix);rcam.projectionMatrix.elements[9]*=-1;rcam.projectionMatrixInverse.copy(rcam.projectionMatrix).invert();rcam.updateMatrixWorld();
  // the near plane of the mirror is the waterline itself, so nothing has to be thrown away pixel by pixel
  {const pl=CP.setFromNormalAndCoplanarPoint(UPV,CQ.set(0,y-.015,0)).applyMatrix4(rcam.matrixWorldInverse),e=rcam.projectionMatrix.elements,n=pl.normal,qx=(Math.sign(n.x)+e[8])/e[0],qy=(Math.sign(n.y)+e[9])/e[5],qw=(1+e[10])/e[14],k=2/(n.x*qx+n.y*qy-n.z+pl.constant*qw);e[2]=n.x*k;e[6]=n.y*k;e[10]=n.z*k+1;e[14]=pl.constant*k}
  U.uReflM.value.multiplyMatrices(rcam.projectionMatrix,rcam.matrixWorldInverse);
}
let frameNo=0;
function render(all){
  const busy=all||now<actT+2.6;frameNo++;const wantFar=pieces.length>Q.far;cam.layers.set(wantFar?1:0);cam.layers.enable(2);if(wantFar)cam.layers.enable(0),lodNear(false);else lodNear(true);
  if(busy||landOld){gl.setRenderTarget(landRT);gl.setClearColor(0,0);gl.clear();scene.overrideMaterial=heightM;gl.setClearColor(new T.Color(-2,0,0),1);gl.clear();gl.render(scene,tcam);scene.overrideMaterial=null;landOld=busy;gl.setClearColor(0,0)}
  field.frame();U.uHand.value.z=0;
  gl.setRenderTarget(markRT);gl.clear();gl.render(fx.markS,tcam0);
  if(all||frameNo%2&&U.uGlowK.value.x>.06){gl.setRenderTarget(glowRT);gl.clear();gl.render(fx.glowS,tcam0)}
  const shEvery=Q.every===1?1:TIER==='low'?4:2;if(shadowDirty||all||(busy&&frameNo%(Q.every)===0||film&&frameNo%shEvery===0)&&U.uStorm.value<.75){scene.overrideMaterial=depthM;U.tShadow.value=null;water.visible=sky.visible=false;for(const k in actors)for(const o of actors[k].meshes)o.layers.disable(1);const wv=whale.visible;whale.visible=false;gl.setRenderTarget(shRT);gl.clear();gl.render(scene,lcam);whale.visible=wv;scene.overrideMaterial=null;water.visible=sky.visible=true;U.tShadow.value=shD;for(const k in actors)for(const o of actors[k].meshes)o.layers.enable(1);shadowDirty=0}
  const top=view(cam);water.visible=top>-1.4;
  if(water.visible&&(all||frameNo%Q.every===0||film?.cutNow)){reflect();view(rcam);U.uClip.value=U.uWaterY.value-.015;const r=U.tRefl.value;U.tRefl.value=null;gl.setRenderTarget(reflRT);gl.setClearColor(0,0);gl.clear();const w=water.visible;water.visible=false;gl.render(scene,rcam);water.visible=w;U.tRefl.value=r;view(cam)}
  if(water.visible){surf.frame(all||TIER!=='low'||frameNo%2===0);
    if(all||Q.every===1||frameNo%Q.every===1||film?.cutNow){ // the same view again, of drowned things only
      for(const o of sunk)o[0].material=o[2];const ms=cam.layers.mask;cam.layers.set(5);gl.setRenderTarget(surf.un);gl.setClearColor(0,-9);gl.getContext().clearColor(0,0,0,-9);gl.clear();gl.render(scene,cam);cam.layers.mask=ms;for(const o of sunk)o[0].material=o[1];gl.setClearColor(0,0);U.uUnM.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)}}
  U.uClip.value=-9;U.uHand.value.set(HD.x,HD.y,HD.on,cam.aspect);U.uHandV.value.set(HD.sx,HD.sy);gl.setRenderTarget(post.scene);gl.clear();gl.render(scene,cam);cam.layers.enable(0);gl.render(over,cam);
  {const d=dial,f=cam.far0||8,n=U.uDusk.value;post.draw(cam,{focus:film?.focus||f,lens:film?.0095:0,gold:d.gold*(1-n),dawn:d.dawn,night:n,storm:d.storm,ray:(U.uRay.value.w*(.34-.29*d.dawn)+(n>.6?.10*U.uMoonD.value.w:0))*(U.uRay.value.w>0||n>.6?1:0)})}
  gl.setRenderTarget(null);if(fx.word.visible)gl.render(wordS,cam);
}
let landOld=true,lod=true;function lodNear(near){if(near===lod)return;lod=near;/* far views use the light copies */for(const p of [...lands,...Object.values(pools)])if(p.meshes.length>1){near?p.meshes[0].layers.enable(0):p.meshes[0].layers.disable(0);near?p.meshes[1].layers.disable(0):p.meshes[1].layers.enable(0)}}
const tcam0=new T.OrthographicCamera();
/* a still for the postcard, taken with its own framing and without the words in the water */
function snap(w,h){
  const keep={...C,v:{...C.v}},ink=U.uInk.value,ar=cam.aspect;gl.setPixelRatio(1);gl.setSize(w,h,false);U.uRes.value.set(w,h);reflRT.setSize(w/2|0,h/2|0);surf.size(w,h,.6);post.size(w,h);U.uInk.value=0;
  const far=Q.far;Q.far=999;const wv=fx.word.visible;fx.word.visible=false;if(!film)for(let i=0;i<3;i++){jump=true;frame(0,w/h,{top:.07,bottom:.09})}else film.camera(0,w/h);U.uAsp.value=w/h;render(true);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(gl.domElement,0,0);
  Q.far=far;Object.assign(C,keep);U.uInk.value=ink;fx.word.visible=wv;cam.aspect=ar;U.uAsp.value=ar;gl.setPixelRatio(dpr);gl.setSize(W,Hh);U.uRes.value.set(gl.domElement.width,gl.domElement.height);(reflRT.setSize(gl.domElement.width*Q.refl|0,gl.domElement.height*Q.refl|0),surf.size(gl.domElement.width,gl.domElement.height,Q.under),post.size(gl.domElement.width,gl.domElement.height));if(!film)frame(0);render(true);return c}

/* ---------- the hour and the weather ---------- */
const SUN={day:[-.62,.70,.36],dawn:[-.30,.36,-.88],gold:[-.62,.34,-.70],storm:[-.35,.90,.25],night:[.42,.62,-.30]},DISC={day:[-.62,.70,.36],dawn:[-.17,.062,-.98],gold:[-.25,.075,-.96]},tmpA=new T.Vector3(),tmpB=new T.Vector3();
const dial={dawn:0,gold:0,storm:0,rain:0,night:0,bow:0,ray:0,wave:.03,wet:0,fly:0,lit:0,fog:1};
function weather(){const d=dial,m=smooth(d.night);paintMood(U,{...d,night:m});
  const L=tmpA.fromArray(SUN.day);for(const k of ['dawn','gold','storm'])L.lerp(tmpB.fromArray(SUN[k]),d[k]);L.lerp(tmpB.fromArray(SUN.night),smooth(m));U.uSun.value.copy(L.normalize());
  // the sun goes under before the moon takes over
  const K=tmpA.fromArray(DISC.day);K.lerp(tmpB.fromArray(DISC.dawn),d.dawn);K.lerp(tmpB.fromArray(DISC.gold),d.gold);K.y-=m*.5;if(m>.5)K.set(.36,.30,-.88);U.uSunD.value.copy(K.normalize());U.uSunC.value.multiplyScalar(m>.5?ramp(m,.55,1):1-ramp(m,.1,.45));
  U.uDusk.value=m;U.uMoonD.value.w=ramp(m,.6,1)*(1-d.storm);U.uMoonD.value.x=.36;const q=U.uMoonD.value,l=Math.hypot(.36,.30,.88);q.set(.36/l,.30/l,-.88/l,q.w);U.uStars.value=ramp(m,.55,1)*(1-d.storm);U.uClouds.value=(1-.45*m)*(1-.8*d.storm);U.uStorm.value=d.storm;U.uRain.value=d.rain;U.uWet.value=d.wet;U.uBow.value.w=d.bow;
  U.uWave.value.set(d.wave,0,now,now);U.uGlowK.value.set(mix(.05,.66,Math.max(m,d.lit*.8)),Math.min(1,m*4),d.lit,0);U.uFly.value.set(d.fly*(1-d.rain),.030*Math.max(.55,U.uScale.value),0,0);
  const far=Math.max(1,(cam.far0||8)/7);U.uFogD.value=(.0045+.080*d.dawn+.010*d.gold+.030*d.storm+.006*m)/far*d.fog;U.uFogH.value=.25+1.1*d.dawn;
  // rays fall from wherever the sun stands on the page
  const s=tmpA.copy(cam.position).addScaledVector(U.uSunD.value,100),front=s.clone().sub(cam.position).dot(tmpB.set(0,0,-1).applyQuaternion(cam.quaternion))>0;s.project(cam);U.uRay.value.set(s.x,s.y,0,front?d.ray:0);
  const f=cam.far0||8;U.uBox.value.set(cam.position.x+(U.uCf.value.x)*f*.62,clamp(f*1.25,3.2,34),cam.position.z+(U.uCf.value.z)*f*.62,clamp(f/8,.5,2.2))}

/* ---------- a hand drawn across the place ---------- */
const HD={x:9,y:9,vx:0,vy:0,on:0,sx:0,sy:0,ax:0,ay:0,t:-9},HP=new T.Vector3();
addEventListener('pointermove',e=>{const x=e.clientX/W*2-1,y=1-(e.clientY-vv().offsetTop)/Hh*2,t=performance.now()/1000,d=Math.max(.008,t-HD.t);if(d<.25){HD.vx=mix(HD.vx,clamp((x-HD.x)*cam.aspect/d*.42,-1.3,1.3),.5);HD.vy=mix(HD.vy,clamp((y-HD.y)/d*.42,-1.3,1.3),.5)}HD.x=x;HD.y=y;HD.t=t;HD.moved=1},{passive:true});
let shed=0;function hand(dt){const h=HD;if(h.moved){h.moved=0;h.on=1}else{const k=Math.exp(-dt*9);h.vx*=k;h.vy*=k;h.on*=Math.exp(-dt*1.5)}
  for(const [s,a,v] of [['sx','ax','vx'],['sy','ay','vy']]){h[a]+=((h[v]-h[s])*95-h[a]*7)*dt;h[s]+=h[a]*dt}
  if(h.on<.01)return;const sp=Math.hypot(h.vx,h.vy);HP.set(h.x,h.y+cam.projectionMatrix.elements[9]*0,.5).unproject(cam).sub(cam.position).normalize();if(HP.y<-.01){const k=(cam.position.y-.5)/-HP.y;if(k>0&&k<40){const e=cam.matrixWorld.elements;field.push(cam.position.x+HP.x*k,cam.position.z+HP.z*k,.22+k*.022,38*h.on,(e[0]*h.vx-e[8]*h.vy)*150,(e[2]*h.vx-e[10]*h.vy)*150)}}
  shed+=dt*sp*22*Q.fx;while(shed>1){shed--;let b=null,bd=.02;for(const p of pieces)if(p.leaf&&!p.sunk&&now>p.born+.8){HP.set(p.x,p.h+.85,p.z).project(cam);const d=((HP.x-h.x)*cam.aspect)**2+(HP.y-h.y)**2;if(d<bd*(p.r>.5?1.6:1)){bd=d;b=p}}if(b)drop(b,h.vx*.8)}}
const drop=(p,v=.1)=>{const r=Math.random,c=p.leaf;fx.bit(now,p.x+(r()-.5)*.7,p.h+.6+r()*.5,p.z+(r()-.5)*.5,.020+r()*.014,v+(r()-.5)*.3,.05+.25*r(),(r()-.5)*.3,3.2+r()*1.6,2,.5,c.map(x=>Math.min(1,x*(.85+r()*.3))),1)};

/* ---------- run ---------- */
const LINE='all i wanted was a small, warm island.',RHY='22334443324543345665444334567655443221';
let hist=0;
function clearAll(){for(const p of [...lands,...pours,...Object.values(pools)])p.empty();for(const k in actors){actors[k].k=0;actors[k].show()}for(const o of [glow,mist,smoke])o.empty();fx.clear();dying.length=0;marks=[];pieces=[];smokes=0;life.links.clear();life.walkers=[];life.boats=[];life.flocks=[];life.herd=[];for(const f of life.fish)f.on=false;events.reset();field.clear();shown=[];text='';words.set('',0);now=0;nextBorn=0;actT=0;settleAt=1e9;sail=0;wind=.1;U.uWind.value=.1;tide=tideV=0;duskOn=false;shadowDirty=1;landOld=true;hist++}
const film=demo?new Film({U,fx,life,actors,events,dial,words,LINE,aim,mapTo,light,pool,lie:null,snd,get now(){return now},get pieces(){return pieces},get W(){return W},get Hh(){return Hh},type:n=>{if(n!==shown.length)sync(LINE.slice(0,n),RHY)},dusk:t=>{duskOn=true;duskT=t},wind:v=>{wind=v},clear:clearAll,settle:()=>{settleAt=now}}):null;
if(!film)raise(seedP,{m:'sprout',v:1,kind:'living',size:.6,s:1},-9,true);frame.b={cx:0,cz:0,w:2,d:2,top:2.4};
if(demo){input.readOnly=true;input.tabIndex=-1}
let prev=0,late=0,leafT=0,running=false,fliesFor=-1;
function step(dt){
  now+=dt;const cm=calm.matches?1:0;U.uTime.value=now;U.uSkyT.value=film?7.162*Math.sin(((film.t+dt)%45)*.139626):now;U.uCalm.value=cm;
  if(film)film.step(dt);
  else{ // the page's own weather: calm day unless somebody asked
    let st=0,ra=0,bow=0,wv=.030;if(shower){const t=now-shower.t;ra=ramp(t,.2,2.5)*(1-ramp(t,shower.len-2.5,shower.len));bow=ramp(t,shower.len-3,shower.len)*(1-ramp(t,shower.len+7,shower.len+11));if(t>shower.len+12)shower=null}
    if(storm){const t=now-storm.t,k=ramp(t,0,3.2)*(1-ramp(t,storm.len-3,storm.len+1));st=k;ra=Math.max(ra,ramp(t,1.8,4)*(1-ramp(t,storm.len-3.5,storm.len)));wind=Math.max(wind,k*1.05);wv+=.115*k;if(t>storm.len+1){storm=null;if(!shower||now>shower.t+shower.len)shower={t:now-13,len:13}}}
    // it takes sun to make a rainbow: none by night or under a storm, and it goes quickly when evening falls
    const go=(v,to,r)=>v+(to-v)*(1-Math.exp(-dt*r));bow*=duskOn?0:(1-ramp(dial.night,.02,.2))*(1-ramp(st,0,.35));dial.bow=go(dial.bow,bow,duskOn?10:st>.2?4:2.5);if(dial.bow<.002)dial.bow=0;
    ra=dial.rain=go(dial.rain,ra,3);st=storm?go(dial.stormy||0,st,3):st;dial.stormy=st;dial.storm=Math.max(st,ra*.42);
    // a whale still on its way moves on if new land has come up where it meant to leap
    guest=null;for(const o of events.whales){if(now<o.t0-.25){const f=[seedP,...pieces].some(p=>inWay(o.x,o.z,p));if(f){const [x,z]=openWater();o.x=x;o.z=z;o.t0=Math.max(o.t0,now+2.6)}}if(now>o.t0-3&&now<o.t0+4)guest={x:o.x,z:o.z,r:1.25,h:.9,kind:'guest'}}
dial.wave=wv+.012+.012*U.uWind.value;dial.night+=((duskOn?1:0)-dial.night)*(1-Math.exp(-dt*(cm?6:1.4)));dial.lit=st*.8;dial.fly=ramp(dial.night,.5,1);dial.wet+=((ra>.05?1:0)-dial.wet)*(1-Math.exp(-dt*(ra>.05?1.2:.18)));
    dial.gold=.0+.9*ramp(dial.night,.02,.35)*(1-ramp(dial.night,.5,.95));dial.ray=dial.gold*.6;
    if(events.starsAt&&now>events.starsAt){if(!duskOn)events.starsAt=0;else if(dial.storm>.3)events.starsAt=now+1;else{const r=hash(now*10);events.shoot(now,[-.5+r%100/100,.55,-.8],[-.5+r%100/100+.35,.30,-.9]);events.starsAt=now+3+r%30/10}}}
  const age=duskOn?now-duskT-.5:9;U.uDuskAge.value=duskOn?age:-1;
  tideV+=(-tide*9-tideV*4.4)*dt;tide+=tideV*dt;tide=clamp(tide,-.1,.55);U.uWaterY.value=tide*.24;
  wind=Math.max(.07,wind-dt*wind*.32);U.uWind.value+=(wind-U.uWind.value)*(1-Math.exp(-dt*2));sail+=dt*(.6+4.2*U.uWind.value);U.uSail.value=sail;snd.setWind(U.uWind.value);snd.setRain(dial.rain);snd.setStorm(dial.storm);
  for(let i=dying.length;i--;)if(now>dying[i].t+.1){for(const o of dying[i].own)o.pool.release(o.i);dying.splice(i,1)}
  if(now>settleAt){settleAt=1e9;const n0=life.links.size;life.settle(demo?[...pieces]:[seedP,...pieces],now);if(life.links.size>n0&&now>1)snd.play('bridge');actT=Math.max(actT,now+(life.links.size?1:0))}
  if(film)film.camera(dt);else frame(dt);weather();
  // the light tower: a slow sweep by night and in storms
  const L=pieces.find(p=>p.kind==='light'),bk=L?Math.max(U.uDusk.value*clamp((age-.6)/1.5),dial.lit)*clamp((now-L.born-.8)/1.2):0;if(L){const ang=film?.beam?.(L)??now*.42*(1-cm)+.6;U.uBeam.value.set(L.x,L.h+1.62*1.1,L.z,bk);const wide=cam.far0>14?8:6.5;U.uBeamD.value.set(Math.cos(ang),Math.sin(ang),-.20,wide);if(bk>.01)fx.halos.put([L.x,L.h+1.80,L.z,1.05],[1.,.80,.48,bk*.9])}else U.uBeam.value.w=0;
  const hk=U.uGlowK.value;if(hk.y>.02||hk.z>.02)for(const p of pieces)if(p.lamp&&!p.sunk&&now>p.born+.6){const l=p.lamp,on=l.s>=9?1:Math.max(ramp(U.uDuskAge.value-(l.s*5.3%1)*2.4,0,.4)*hk.y,hk.z);if(on>.02)fx.halos.put([l.x,l.y,l.z,.52*l.k+.1],[1.,.62,.26,on*(l.s>=9?.30:.44)*l.k])}
  words.update(now,dt,{dusk:duskOn&&!demo,calm:cm,demo,done:demo&&shown.length===LINE.length,empty:!shown.length,focus:document.activeElement===input});
  if(!film)U.uInk.value=1;U.uAsp.value=cam.aspect;
  // and one lets go now and then on a quiet day
  if(!cm&&dt>0&&Math.random()<dt*(.35+pieces.length*.02)){const p=pieces[Math.random()*pieces.length|0];if(p?.leaf&&!p.sunk&&now>p.born+2)drop(p)}
  // hard wind takes leaves
  if(U.uWind.value>.42&&pieces.length){leafT+=dt*70*(U.uWind.value-.35)*Q.fx;while(leafT>1){leafT--;const p=pieces[Math.random()*pieces.length|0];if(p.kind||p.grows!=='living')continue;const r=Math.random,c=pick(PAL.FOL,r());fx.bit(now,p.x+(r()-.5)*p.r,p.h+.5+r()*.8,p.z+(r()-.5)*p.r,.030+r()*.026,.5,.25*r(),(r()-.5)*.4,2.2+r()*1.4,2,0,c)}}
  // fireflies live over the grass
  if(dial.fly>.01&&fliesFor!==pieces.length+hist*1e3){fliesFor=pieces.length+hist*1e3;const ps=pieces.filter(p=>p.kind!=='light'),R=rng(6);fx.flies.k=0;if(ps.length)for(let i=0;i<Math.min(Q.flies,ps.length*7);i++){const p=ps[R()*ps.length|0],a=R()*6.28,r=p.r*(.3+R()*.9);fx.flies.put([p.x+Math.cos(a)*r,p.h+.05,p.z+Math.sin(a)*r,R()])}fx.flies.show()}
  field.begin(dt);hand(dt);life.update(dt,now,!!cm,U);film?.actors(dt);events.update(now,dt,!!cm);for(const k in actors)actors[k].show();fx.halos.show();fx.frame(now);field.end(now);
}
function tick(ms){
  if(!running)return;requestAnimationFrame(tick);const raw=ms-prev,dt=Math.min(.05,Math.max(0,raw)/1000);prev=ms;if(paused)return;gl.info.reset();step(dt);render(false);
  if(late<warm.length&&!demo){const e=performance.now()+3;while(late<warm.length&&performance.now()<e)warm[late++]()}
}
let paused=q.has('hold');
// build every plant and hut before it is needed, a few milliseconds at a time
const warm=[...'eatoinshrdlumwcfgypbvkjxqz'].flatMap(c=>MODEL[c].map(m=>()=>pool(m))).concat(['stake','stoplamp','perch','bridge','step','light','cushion','tuft','pebble','turtle','shell','log','heart','balloon'].map(m=>()=>pool(m)));
if(demo)for(const m of film.needs())pool(m);else for(const m of ['stake','cushion','tuft','turf','pebble'])pool(m);pool('turf',2);pool('turf',3);
gl.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();running=false});
gl.domElement.addEventListener('webglcontextrestored',()=>{shadowDirty=1;landOld=true;surf.made=false;field.fresh=true;actT=now;words.dirty=true;for(const k in U)if(U[k].value?.isTexture&&!U[k].value.isRenderTargetTexture&&!U[k].value.isDepthTexture)U[k].value.needsUpdate=true;start()});
document.addEventListener('visibilitychange',()=>{snd.setHidden(document.hidden);prev=performance.now()});
function start(){if(running)return;running=true;prev=performance.now();requestAnimationFrame(tick)}
fx.glyph('a',FACE);resize();
// every shader once, unseen, before anything is shown; then a few timed frames decide how many pixels this machine gets
{const show=[];for(const k in actors)actors[k].put(ZERO,0,[1,1,1],0);step(0);for(const k in actors){actors[k].put(ZERO,0,[1,1,1],0);actors[k].show()}pours[0].add(ZERO,0,0,0,[1,1,1],0);pool('tuft').add(ZERO,0,0,0,[1,1,1],0);const f=[mist,smoke].map(p=>p.add([0,0,0,0],[1e8,0,0,0]));fx.bit(now,0,-50,0,.01,0,0,0,.1,0);fx.frame(now);
  for(const m of [fx.beam,fx.bolt,fx.star,fx.rain.mesh,fx.flies.mesh,fx.bits.mesh,fx.word,fx.halos.mesh,whale]){show.push([m,m.visible]);m.visible=true}fx.flies.g.instanceCount=Math.max(1,fx.flies.g.instanceCount);fx.halos.g.instanceCount=Math.max(1,fx.halos.g.instanceCount);U.uBeam.value.w=.001;render(true);
  const g=gl.getContext(),px=new Uint8Array(4),done=()=>g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);done();
  if(!q.has('tier')&&!q.has('hold')){let best=1e9;for(let i=0;i<5;i++){const t=performance.now();render(false);done();best=Math.min(best,performance.now()-t)}window.__bench=best;if(best>(TIER==='low'?11.5:12)){Q.px=Math.min(Q.px,W*Hh*Math.min(4,(devicePixelRatio||1)**2))*clamp(11.5/best,.42,1);resize()}}
  for(const [m,v] of show)m.visible=v;for(const o of f)o.pool.release(o.i)}
if(film)film.begin(+(q.get('at')||0),step);else{clearSeed();fromURL();input.focus({preventScroll:true})}
function clearSeed(){pours[0].empty();for(const k in actors)actors[k].show()}
document.fonts?.ready.then(()=>{words.dirty=true;fx.glyph('a',FACE)});
start();requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.add('on')));
window.__kw={get state(){return{text,tier:TIER,pieces:pieces.filter(p=>p.kind!=='light').length,marks:marks.length,dying:dying.length,dusk:duskOn,now,wind:U.uWind.value,dpr,calls:gl.info.render.calls,tris:gl.info.render.triangles,links:life.links.size,boats:life.boats.length,walkers:life.walkers.length,fish:life.fish.filter(f=>f.on).length,grown:marks.map(m=>m.g?.m||(m.space?' ':'~')),pos:pieces.map(p=>[+p.x.toFixed(3),+p.z.toFixed(3),+p.r.toFixed(3)]),dial:{...dial},whales:events.whales.length,lanterns:events.lights.length}},link,snap,gl,
  seek(t){film.begin(t,step);jump=true;render(true)},hold(v){paused=v},film,wish,hand:HD,lab:{field,render,step,water,sky,fx,Q,pools,lands,scene,over,T,U,make,MODEL,cam,events,life,get pieces(){return pieces}}};
