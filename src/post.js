// The finishing of the picture. The scene is painted into a deep-coloured buffer with its depth, and from the two come:
// shade where things meet, real shafts of light, glow round whatever is truly bright, a lens that is sharp where the story is, and one last grade.
import * as T from 'three';
const V=`varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,HEAD=`precision highp float;varying vec2 vU;
uniform sampler2D tC,tZ,tA,tB,tR,tD,tS;uniform vec2 uPx,uDir;uniform vec4 uP,uF,uLens,uSunP;uniform vec3 uAir,uTintA,uSunC,uHi,uLo;uniform float uKeep,uK,uAmt,uAR,uDusk,uStorm,uGold,uFlash;
float ld(float z){return uF.x*uF.y/(uF.y-z*(uF.y-uF.x));}
float dz(vec2 u){return ld(texture2D(tZ,u).r);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 ok(vec3 c){if(any(isnan(c))||any(isinf(c)))return vec3(0.);return min(max(c,vec3(0.)),vec3(9.));}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}`;
const AO=HEAD+`
vec3 at(vec2 u,float d){vec2 n=u*2.-1.;return vec3((n.x+uP.z)*d/uP.x,(n.y+uP.w)*d/uP.y,-d);}
void main(){float d=dz(vU);if(d>uF.y*.5){gl_FragColor=vec4(1.,d,0.,1.);return;}
 vec3 P=at(vU,d);vec2 ex=vec2(uPx.x,0.),ey=vec2(0.,uPx.y);
 vec3 r=at(vU+ex,dz(vU+ex))-P,l=P-at(vU-ex,dz(vU-ex)),t=at(vU+ey,dz(vU+ey))-P,b=P-at(vU-ey,dz(vU-ey));
 vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
 // a small ring finds the creases, a wide one the room under trees and eaves
 float R=uK*clamp(d*.075+.09,.12,.95),sp=min(R*uP.y*.5/d,.16),a0=ign(gl_FragCoord.xy)*6.2832,o=0.,w=0.;
 for(int i=0;i<TAPS;i++){float f=(float(i)+.5)/float(TAPS),q=a0+float(i)*2.39996,s=f*f*.92+.05;vec2 u=vU+vec2(cos(q)/uAR,sin(q))*s*sp;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;
  vec3 v=at(u,dz(u))-P;float vv=dot(v,v),rr=R*R*(.10+s*s*1.3);o+=max(0.,dot(v,n)/sqrt(vv+1e-6)-.12)*max(0.,1.-vv/(rr*2.2));w+=1.;}
 o=1.-min(1.,2.7*o/max(w,1.));gl_FragColor=vec4(o,d,0.,1.);}`;
const AOB=HEAD+`void main(){vec4 c=texture2D(tA,vU);float s=c.r,w=1.;for(int i=1;i<5;i++)for(int k=-1;k<2;k+=2){vec4 q=texture2D(tA,vU+uDir*float(i*k));float g=exp(-float(i*i)*.10)*max(0.,1.-abs(q.g-c.g)/(c.g*.018+.01));s+=q.r*g;w+=g;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`;
// glow: only what is brighter than paper white, spread through ever smaller copies
const PRE=HEAD+`vec3 g(vec2 o){vec3 c=min(ok(texture2D(tC,vU+o*uPx).rgb),vec3(4.));float m=max(c.r,max(c.g,c.b)),k=max(m-uK,0.);k=max(k,.25*pow(clamp(m-uK+.16,0.,.32),2.)/.16);return c*k/max(m,1e-3)/(1.+.35*m);}
void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}`;
const DN=HEAD+`void main(){vec2 p=uPx;vec3 c=texture2D(tB,vU).rgb*.25;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);c+=texture2D(tB,vU+o*p).rgb*.125;c+=texture2D(tB,vU+(i<2?vec2(o.y,0.):vec2(0.,o.y))*p*2.).rgb*.0625;}gl_FragColor=vec4(c,1.);}`;
const UP=HEAD+`void main(){vec2 p=uPx;vec3 c=texture2D(tB,vU).rgb*4.;c+=(texture2D(tB,vU+vec2(p.x,0.)).rgb+texture2D(tB,vU-vec2(p.x,0.)).rgb+texture2D(tB,vU+vec2(0.,p.y)).rgb+texture2D(tB,vU-vec2(0.,p.y)).rgb)*2.;c+=texture2D(tB,vU+p).rgb+texture2D(tB,vU-p).rgb+texture2D(tB,vU+vec2(p.x,-p.y)).rgb+texture2D(tB,vU+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/16.*uK,1.);}`;
// shafts: open sky near the sun, smeared away from it, so every tree and sail cuts its own shadow in the air
const SKY=HEAD+`void main(){float o=smoothstep(.9990,.9999,texture2D(tZ,vU).r);vec2 q=(vU-uSunP.xy)*vec2(uAR,1.);gl_FragColor=vec4(ok(texture2D(tC,vU).rgb)*o*exp(-dot(q,q)*5.),1.);}`;
const RAY=HEAD+`void main(){vec2 d=(uSunP.xy-vU)*uK/12.,u=vU+d*ign(gl_FragCoord.xy);vec3 c=vec3(0.);float w=1.,s=0.;for(int i=0;i<12;i++){c+=texture2D(tB,clamp(u,0.,1.)).rgb*w;s+=w;w*=.965;u+=d;}gl_FragColor=vec4(c/s,1.);}`;
// the lens. uLens: distance in focus, strength, widest blur as a part of the page's height, depth that stays sharp
const COC=`float coc(float d){float k=(d-uLens.x)/max(d,.05);k=sign(k)*max(abs(k)-uLens.w,0.);return clamp(k*uLens.y/uLens.x,-uLens.z,uLens.z);}`;
const LA=HEAD+COC+`void main(){vec3 c=vec3(0.);float k=0.,w=0.;for(int i=0;i<4;i++){vec2 u=vU+vec2(i<2?-.5:.5,i==0||i==2?-.5:.5)*uPx;vec3 q=ok(texture2D(tC,u).rgb);float g=1./(1.+max(q.r,max(q.g,q.b))),z=coc(dz(u));c+=q*g;w+=g;k=abs(z)>abs(k)||i==0?z:k;}gl_FragColor=vec4(c/w,k);}`;
const LB=HEAD+`void main(){vec4 c=texture2D(tB,vU);float R=uLens.z,a0=ign(gl_FragCoord.xy)*6.2832,near=0.;vec3 o=c.rgb;float w=1.;
 for(int i=0;i<40;i++){float f=sqrt((float(i)+.5)/40.),a=a0*.35+float(i)*2.39996;vec4 q=texture2D(tB,vU+vec2(cos(a)/uAR,sin(a))*f*R);float r=f*R,k=q.a<0.?-q.a:min(q.a,max(c.a,0.)+.0004);float g=smoothstep(r-.0012,r+.0012,k)*(1.+.9*smoothstep(.85,1.4,lum(q.rgb)));o+=q.rgb*g;w+=g;near+=q.a<0.?smoothstep(r-.0012,r+.0012,-q.a):0.;}
 gl_FragColor=vec4(o/w,clamp(max(smoothstep(.0004,.0022,abs(c.a)),near/40.*2.2),0.,1.));}`;
const OUT=HEAD+`
vec3 bend(vec3 x){return min(x,vec3(.90))+.105*(1.-exp(-max(x-.90,0.)*8.));}
// very bright colour keeps its hue instead of burning to white
vec3 curve(vec3 x){float m=max(x.r,max(x.g,x.b))+1e-4;return mix(bend(x),x*(bend(vec3(m)).r/m),.62*uKeep);}
void main(){vec2 u=vU;vec3 c=texture2D(tC,u).rgb;if(any(isnan(c)))c=texture2D(tC,u+uPx*vec2(.5,0.)).rgb;c=ok(c);float z=texture2D(tZ,u).r,d=ld(z);
 // shade is a colour, not black: it leans to the violet and blue the rest is painted with
 vec2 h=uPx;float a=0.,w=1e-4;for(int i=0;i<4;i++){vec4 q=texture2D(tA,u+vec2(i<2?-.5:.5,i==0||i==2?-.5:.5)*h);float g=1./(.004+abs(q.g-d)/d);a+=q.r*g;w+=g;}a/=w;
 float open=smoothstep(.95,1.5,max(c.r,max(c.g,c.b)));a=mix(a,1.,max(open,smoothstep(18.,60.,d)));
 c*=mix(uTintA,vec3(1.),mix(1.,a,uAmt));
 #ifdef LENS
 vec4 b=texture2D(tD,u);b.rgb*=mix(uTintA,vec3(1.),mix(1.,a,uAmt*.8));c=mix(c,b.rgb,b.a);
 #endif
 // planes of distance: the far shore steps back into the air
 {float k=(1.-exp(-max(d-uLens.x*1.05,0.)*.085))*step(z,.9999)*.30*(1.-uDusk*.65)*(1.-uStorm*.5)*(1.-.6*uGold);c=mix(c,mix(uAir,vec3(.62,.80,.98),.55*(1.-uDusk))*(.35+.65*smoothstep(0.,.7,lum(c)))*mix(1.,.55,uDusk),k);}
 c+=texture2D(tR,u).rgb*uSunC*uSunP.z;
 vec3 g=texture2D(tB,u).rgb;c+=g*uSunP.w;
 // the grade: shadows cool, lights warm, middle tones a little deeper
 float l=lum(c);c*=mix(vec3(1.),uLo,1.-smoothstep(.0,.48,l));c*=mix(vec3(1.),uHi,smoothstep(.42,1.0,l));
 float m=clamp(l,0.,1.),s=m*m*(3.-2.*m);c*=mix(1.,s/max(m,.02),.34)*1.035*(1.+.04*uGold);
 l=lum(c);float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(l),c,1.+.24*(1.-smoothstep(.15,.75,sat)));
 c=curve(max(c,0.));gl_FragColor=vec4(c+(ign(gl_FragCoord.xy)-.5)/255.,1.);}`;
export class Post{
  constructor(gl,U,TIER){this.gl=gl;this.U=U;this.tier=TIER;this.lens=TIER!=='low';const v=x=>({value:x}),n=()=>v(null);
    this.u={tC:n(),tZ:n(),tA:n(),tB:n(),tR:n(),tD:n(),tS:n(),uPx:v(new T.Vector2()),uDir:v(new T.Vector2()),uP:v(new T.Vector4()),uF:v(new T.Vector4()),uLens:v(new T.Vector4(6,0,.01,.05)),uSunP:v(new T.Vector4()),uTintA:v(new T.Vector3(.42,.34,.56)),uSunC:U.uSunC,uAir:U.uFogC,uHi:v(new T.Vector3(1,1,1)),uLo:v(new T.Vector3(1,1,1)),uK:v(1),uKeep:v(1),uAmt:v(.85),uAR:v(1.7),uDusk:U.uDusk,uStorm:U.uStorm,uGold:v(0),uFlash:U.uFlash};
    const m=(f,d={},o={})=>new T.ShaderMaterial({uniforms:this.u,vertexShader:V,fragmentShader:f,depthTest:false,depthWrite:false,defines:d,...o});
    this.m={ao:m(AO,{TAPS:TIER==='high'?20:TIER==='mid'?12:6}),aob:m(AOB),pre:m(PRE),dn:m(DN),up:m(UP,{},{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true}),sky:m(SKY),ray:m(RAY),la:m(LA),lb:m(LB),out:m(OUT,this.lens?{LENS:1}:{})};
    this.s=new T.Scene();this.q=new T.Mesh(new T.PlaneGeometry(2,2),this.m.out);this.q.frustumCulled=false;this.s.add(this.q);this.c=new T.OrthographicCamera();
    const h={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter},R=(o={})=>new T.WebGLRenderTarget(4,4,{...h,...o});
    const dt=new T.DepthTexture(4,4,T.UnsignedIntType);dt.minFilter=dt.magFilter=T.NearestFilter;
    this.scene=new T.WebGLRenderTarget(4,4,{...(TIER==='low'?{type:T.UnsignedInt101111Type,format:T.RGBFormat,samples:2}:{type:T.HalfFloatType,samples:4}),depthTexture:dt,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
    const rg={format:T.RGFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter};this.a0=R(rg);this.a1=R(rg);this.b=Array.from({length:TIER==='low'?5:6},()=>R());this.r0=R();this.r1=R();if(this.lens){this.l0=R();this.l1=R()}
    this.black=new T.DataTexture(new Uint8Array(4),1,1);this.black.needsUpdate=true}
  size(w,h){this.w=w;this.h=h;const s=(t,k)=>t.setSize(Math.max(2,Math.ceil(w/k)),Math.max(2,Math.ceil(h/k)));s(this.scene,1);const q=this.tier==="low"?3:2;s(this.a0,q);s(this.a1,q);this.b.forEach((t,i)=>s(t,2<<i));s(this.r0,4);s(this.r1,4);if(this.lens){s(this.l0,2);s(this.l1,2)}}
  go(m,to){this.q.material=this.m[m];this.gl.setRenderTarget(to);this.gl.render(this.s,this.c)}
  draw(cam,o){ // o: focus, lens, gold, dawn, night, storm, ray
    const {u,b,U}=this,p=cam.projectionMatrix.elements,px=(t)=>u.uPx.value.set(1/t.width,1/t.height);
    u.tC.value=this.scene.texture;u.tZ.value=this.scene.depthTexture;u.uP.value.set(p[0],p[5],p[8],p[9]);u.uF.value.set(cam.near,cam.far,0,0);u.uAR.value=this.w/this.h;
    // shade
    px(this.a0);u.uK.value=1;this.go('ao',this.a0);u.tA.value=this.a0.texture;u.uDir.value.set(1/this.a0.width,0);this.go('aob',this.a1);u.tA.value=this.a1.texture;u.uDir.value.set(0,1/this.a0.height);this.go('aob',this.a0);u.tA.value=this.a0.texture;
    // glow
    px(this.scene);u.uK.value=1.0-.12*Math.max(o.night,o.storm*.5);this.go('pre',b[0]);for(let i=1;i<b.length;i++){px(b[i-1]);u.tB.value=b[i-1].texture;this.go('dn',b[i])}
    for(let i=b.length-1;i>0;i--){px(b[i]);u.tB.value=b[i].texture;u.uK.value=.86;this.go('up',b[i-1])}
    // shafts
    const S=u.uSunP.value,r=U.uRay.value;S.set(r.x*.5+.5,r.y*.5+.5,0,0);const on=o.ray>.01&&Math.abs(r.x)<2.2&&Math.abs(r.y)<2.4;
    if(on){this.go('sky',this.r0);u.tB.value=this.r0.texture;u.uK.value=.75;this.go('ray',this.r1);u.tB.value=this.r1.texture;u.uK.value=.16;this.go('ray',this.r0);u.tR.value=this.r0.texture;S.z=o.ray}else u.tR.value=this.black;
    // lens
    u.uLens.value.x=Math.max(.4,o.focus);if(this.lens){u.uLens.value.set(Math.max(.4,o.focus),o.lens,.0052,.16);if(o.lens>1e-4){px(this.scene);this.go('la',this.l0);u.tB.value=this.l0.texture;this.go('lb',this.l1);u.tD.value=this.l1.texture}else u.tD.value=this.black}
    // grade
    const N=o.night,G=o.gold,D=o.dawn,W=o.storm,dy=1-Math.max(N,W);u.uGold.value=G;
    u.uLo.value.set(1-.05*dy-.05*N-.03*W,1-.05*dy-.02*N,1+.06*dy+.10*N+.05*W);u.uHi.value.set(1+.034*dy+.02*G+.05*N,1+.010*dy+.02*G+.02*N,1-.022*dy-.04*G-.02*N);
    u.uTintA.value.set(.40-.12*N-.04*W,.31-.08*N+.03*W,.50+.02*N);u.uAmt.value=1;
    S.w=(.52-.18*N+.05*W)*(1-.15*G-.6*D*(1-N));u.uKeep.value=1-.75*G-.45*D*(1-N);px(this.a0);u.tB.value=b[0].texture;this.go('out',null)}
}
