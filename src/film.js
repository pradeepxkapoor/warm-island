// The film: forty-five seconds of one day, from a falling letter to the star that becomes it.
import * as T from 'three';
import {clamp,mix,smooth,ramp,rng,turn,hex} from './util.js';
import {COATS} from './life.js';
export const CYC=45;
// where each word lies round the bay, chosen by hand; its letters settle themselves
const WORD={0:[-3.1,1.3],1:[-4.15,1.05],2:[-3.75,2.15],4:[-5.7,-.9],6:[-2.5,-2.4],7:[-3.55,-2.1],8:[-1.45,-2.1],9:[-3.0,-3.35],10:[-1.95,-3.2],11:[-.75,-2.85],13:[1.0,-3.4],14:[1.65,-2.6],15:[2.0,-3.6],17:[3.5,-2.5],19:[3.5,-.1],20:[4.55,.25],21:[5.4,-.5],22:[4.45,-.85],23:[5.4,1.0],24:[6.05,.35],26:[4.3,3.75],27:[4.65,2.7],28:[2.7,2.95],29:[3.65,3.0],31:[-2.0,3.7],32:[-2.9,3.5],33:[-2.55,4.45],34:[-4.5,3.75],35:[-3.65,4.0],36:[-3.35,4.9],37:[-4.5,4.75]};
const LIGHT={x:5.4,z:-3.9,r:.72,h:.55,word:-1,seed:5150,kind:'light',pace:4,opens:false};
const CAST={0:['tree',{tint:hex(0xe2553a)}],1:['hook'],2:['l2'],4:['poplar'],6:['w0',{rot:.42,s:1.12}],7:['a2'],8:['row',{rot:.15}],9:['t2'],10:['reeds'],11:['d1'],13:['w1',{rot:.2}],14:['a1'],15:['s2',{rot:0}],17:['tree'],19:['s1',{rot:.3}],20:['stack',{rot:-.35,s:1.1}],21:['a2'],22:['lamp'],23:['l2',{rot:-.4}],26:['w1',{rot:-.3}],27:['tree'],28:['barn',{rot:-.55}],29:['house',{rot:-.35}],31:['i1'],32:['steps',{rot:.2}],33:['l1'],34:['a1'],35:['row',{rot:.12}],36:['stack',{rot:.25}]};
const TYPE=[1.12, 2.35,2.85,3.4, 4.1,4.7, 5.5,6.0,6.45,6.95,7.45,7.95,8.5, 9.15,9.45,9.75,10.0, 10.25,10.5, 10.75,10.95,11.2,11.4,11.6,11.8,11.95, 12.1,12.3,12.5,12.7,12.9, 13.0,13.15,13.3,13.45,13.6,13.75,14.0];
const V=(...a)=>new T.Vector3(...a);
// height above the horizon at which the falling letter stands, seen from where the film begins; s counts from the join
const STAR=s=>{const k=clamp((s+1.0)/2.1),q=k*k*.45+k*.55;return[mix(-1.35,-3.1,q),mix(14,0,q),mix(.2,1.3,q)]},FALL=s=>{const p=STAR(s);return Math.atan2(p[1]+.18-.5,Math.hypot(p[0]+2.75,p[2]-8.7))},SKY=FALL(-1)-.06;
const curve=(pts)=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal');c.arcLengthDivisions=80;return c};
const ease=(k,a=.5)=>k*(1-a)+smooth(k)*a;
export class Film{
  constructor(o){this.o=o;this.t=0;this.light={...LIGHT};this.shot=null;this.n=0;
    this.runs={ // boats, as paths with a clock
      trawler:{c:curve([[11.5,0,8.6],[8.2,0,7.6],[5.2,0,6.6],[2.6,0,5.8],[.95,0,4.7],[.15,0,3.4],[.12,0,2.35],[.75,0,1.72],[1.35,0,1.72]]),kind:'trawler'},
      lost:{c:curve([[-4.5,0,14],[-2.6,0,10.6],[-.6,0,7.9],[.7,0,5.6],[.35,0,3.6],[-.15,0,2.2],[-.75,0,1.1]]),kind:'boat'},
      far:{c:curve([[-10,0,-7],[-3,0,-6.2],[3,0,-6.8],[10,0,-9]]),kind:'boat'},
      n1:{c:curve([[1.35,0,1.72],[.75,0,1.1],[-.3,0,.1],[-1.0,0,-.7],[-.2,0,-1.6],[1.4,0,-1.2]]),kind:'trawler'},
      n2:{c:curve([[-.75,0,1.1],[-.1,0,2.4],[.9,0,3.8],[.9,0,5.4],[-.6,0,6.6],[-3.4,0,6.4]]),kind:'boat'}};
    this.wk={};
  }
  get x(){return this.o}
  cast(k){const c=CAST[k];return c?{m:c[0],v:1,...c[1]}:null}
  anchor(k){return WORD[k]||null}
  needs(){return [...new Set([...Object.values(CAST).map(c=>c[0]),'stake','stoplamp','bridge','step','light','turtle','cushion','tuft','turf','pebble','dock','flags'])]}
  begin(at,step){this.o.clear();this.t=0;this.ph={};this.shot=null;this.wk={};this.o.dial.night=0;
    if(at>0){const n=Math.floor(at*30);for(let i=0;i<n;i++)step(1/30)}}
  once(k,t){if(this.t>=t&&!this.ph[k]){this.ph[k]=1;return true}return false}
  step(dt){
    let t=this.t+=dt;const {o}=this,d=o.dial,ev=o.events,fx=o.fx,U=o.U;
    if(t>=CYC){const over=t-CYC;this.begin(0);this.t=t=over;this.loops=(this.loops||0)+1}
    // typing
    let n=0;while(n<TYPE.length&&t>=TYPE[n])n++;if(n!==this.typed||!n){this.typed=n;o.type(n)}
    // the dials
    const j=t>39.9?t-CYC:t<2?t:-9;d.dawn=t>40?ramp(j,-1.5,.5):t<2?ramp(j,-1.5,.5):1-ramp(t,3.6,8.2);d.gold=ramp(t,32.4,34.2)*(1-ramp(t,38.2,40));d.storm=ramp(t,26.0,28.4)*(1-ramp(t,32.0,34.0));d.rain=ramp(t,27.4,28.8)*(1-ramp(t,32.3,35.0));
    d.night=j>-9?1-ramp(j,-1.35,.75):ramp(t,36.9,39.8);d.bow=ramp(t,33.5,34.9)*(1-ramp(t,36.6,37.8));d.wave=.030+.012*bump(t,16,20)+.135*ramp(t,26,28.6)*(1-ramp(t,31.4,34.5));d.wet=ramp(t,27.4,28.6)*(1-ramp(t,35,38.5));
    d.lit=ramp(t,27.6,28.6)*(1-ramp(t,32.4,34));d.ray=.95*ramp(t,0,1.1)*(1-ramp(t,4,8))+1.05*ramp(t,32.6,34)*(1-ramp(t,37,38.5));d.fly=ramp(t,38.6,40.2)*(1-ramp(t,42.8,43.6));
    d.fog=1-.55*ramp(t,28.5,30)*0;
    o.wind(Math.max(.12+.10*bump(t,6,10),1.06*ramp(t,26.0,27.8)*(1-ramp(t,31.8,34.2))));
    // the falling letter: gulls wheel round it on the way down, and it goes through wisps of cloud
    if(this.once('escort',.02))o.life.flocks.push({t,p:{seed:23,x:0,z:0,h:0},far:o.life.bounds(),n:9,dir:1,K:[[-7.6,8.2,2],[-3.6,4.4,2.6],[-1.0,1.9,2.4],[-4.2,1.5,2.8],[-5.3,2.0,1.4],[-3.0,2.6,-.6],[-.2,2.0,1.4],[4.5,3.0,3]],dur:3.5,gap:.035,size:.30,wide:1.15});
    for(const [k,s] of [[0,.22],[1,.45],[2,.68]])if(this.once('wisp'+k,s)){const p=STAR(s),r=Math.random;for(let i=0;i<7;i++){const q=(r()+r()-1)*(1.5-k*.2);fx.bit(o.now,p[0]+q+(k-1)*.5,p[1]-.5+(r()-.5)*.22,p[2]+.5+r()*.4,.30+.30*r()*(1-Math.abs(q)/1.8),q*.5,1.1,.2,.9+r()*.6,1,1.5,[1,1,1],.30)}}
    this.star(t);
    if(this.once('settle',13.95))o.settle();if(this.once('cross',14.6))this.cross();
    if(this.once('dock',14.05))this.dockAt();
    if(this.once('gulls',16.1)){const c=this.runs.trawler.c;const p=u=>c.getPoint(u);const K=[[6.4,1.5,7.6],[4.6,1.15,6.7],[2.9,1.05,6.0],[1.5,1.1,5.0],[.7,1.25,3.8],[.6,1.5,2.6],[1.8,1.7,1.4],[2.0,1.7,-.2],[-.2,1.7,-.8],[-1.6,2.4,1.4],[-3,4,-3]];void p;o.life.flocks.push({t:t,p:{seed:41,x:0,z:0,h:0},far:o.life.bounds(),n:9,dir:1,K,dur:8.0,gap:.12,size:.23,wide:1.25})}
    if(this.once('scatter',20.7))o.life.flocks.push({t:t,p:{seed:77,x:0,z:0,h:0},far:o.life.bounds(),n:14,dir:1,K:[[-.2,.05,.2],[-.3,.25,.3],[-.9,1.3,.9],[-1.6,2.3,2.4],[.2,3.0,4.0],[3.0,3.4,2.0],[3.4,3.8,-2],[-1,4.6,-6]],dur:6.4,gap:.035,size:.23,wide:1.9});
    if(this.once('whale',18.8)){ev.whale({kind:'leap',x:-.35,z:.05,yaw:.20,t0:21.5,amp:.42});o.snd.play('whale')}
    if(this.once('fluke',22.4))ev.whale({kind:'dive',x:.15,z:.0,yaw:-1.42,t0:23.95});
    if(this.once('bolts',25)){ev.strike(27.85,[-.42,.30,-.9],1.1);ev.strike(29.2,[-.14,.27,-.9],1.3);ev.strike(30.7,[.52,.27,-.9],1);ev.strike(31.9,[-.30,.26,-.9],.6)}
    if(this.once('gullS',16.3))o.snd.play('birds');if(this.once('dockS',19.4))o.snd.play('dock');
    if(this.once('horn',28.4))o.snd.play('horn');if(this.once('bowS',33.7))o.snd.play('bow');if(this.once('dusk',36.8)){o.dusk(t);o.snd.play('dusk');o.snd.setNight(true)}
    if(this.once('lant',39.0)){o.snd.play('lanterns');const R=rng(12),ps=o.pieces.filter(p=>p.kind!=='light');for(let i=0;i<64;i++){const p=ps[(i*7)%ps.length],a=R()*6.28,r=p.r*(.3+R()*.5);ev.lantern(39.25+i*.040+R()*.35,p.x+Math.cos(a)*r,p.h+.22,p.z+Math.sin(a)*r,.85+R()*.4,.50+R()*.38)}}
    if(this.once('shoots',41)){ev.shoot(41.7,[-.55,.62,-.7],[-.12,.40,-.9],.12,.8);ev.shoot(42.75,[.62,.80,-.6],[.25,.58,-.8],.12,.8);ev.shoot(43.55,[-.30,.95,-.55],[.05,.74,-.7],.14,.8)}
    if(this.once('morning',43.4))o.snd.setNight(false);
    if(this.once('starS',44.3))o.snd.play('star');
    U.uInk.value=ramp(t,1.3,1.7)*(1-ramp(t,14.5,15.1))+ramp(t,39.8,40.6)*(1-ramp(t,42.7,43.3));
    {const y=mix(.62,.26,ramp(t,33.3,36.6));U.uBow.value.set(Math.sin(y),-.05,-Math.cos(y),d.bow)}
    void fx;
  }
  cross(){ // the long bridge gets a small procession
    const {o}=this,l=[...o.life.links.values()].find(l=>l.a.word===3&&l.b.word===5||l.a.word===5&&l.b.word===3);let i=0;for(const w of o.life.walkers){w.wait=.2+i++*.25;w.speed=.34}if(!l)return;const R=rng(5),side=l.a.x<l.b.x?0:1;o.life.walkers=o.life.walkers.filter(w=>w.l!==l);
    [[1,.0,.40,COATS[4],true],[2,.75,.46,COATS[2],false],[0,1.5,.38,COATS[3],false]].forEach(([who,wait,speed,tint,dog])=>o.life.walkers.push({l,t:0,side,wait:wait*.7,speed:speed*1.5,born:l.born+.2,R,tint,who,dog,a:null}))}
  star(t){ // from the sky at the end of the film to the water at its beginning
    const {U,fx}=this.o,s=t>40?t-CYC:t,hit=1.10,on=s>-1.0&&s<hit+.02;fx.star.visible=on;if(!on){U.uStarA.value=0;return}
const k=clamp((s+1.0)/(hit+1.0)),p=V(...STAR(s));U.uStar.value.set(p.x,p.y+.18,p.z,.46+.10*(1-k));U.uStarV.value.set(-1.75,-14,1.1,2.6+1.6*(1-k));U.uStarA.value=ramp(s,-1.0,-.55);
    if(s>0&&Math.random()<.6)fx.bit(this.o.now,p.x,p.y+.2,p.z,.05+Math.random()*.05,(Math.random()-.5)*.5,.4,(Math.random()-.5)*.5,.7,3,1,[1,.75,.4])}
  dockAt(){const {o}=this,M=new T.Matrix4(),q=new T.Quaternion(),D=this.dock={x:2.35,z:2.8,h:.30,a:-1.9};q.setFromAxisAngle(V(0,1,0),D.a);M.compose(V(D.x,D.h-.08,D.z),q,V(.95,1,.95));o.pool('dock').add(M,this.t,0,.31,[1,1,1],0);o.fx.glow.add([D.x+Math.sin(D.a)*1.45,D.z+Math.cos(D.a)*1.45,0,1.7],[this.t,1e8,0,.31])}
  // a boat on its path at u, with a wake that follows how fast it goes
  sail(name,u,u0,dt,scale=1,crew){const {o}=this,r=this.runs[name],c=r.c;u=clamp(u,0,1);const p=c.getPointAt(u),g=c.getTangentAt(u),want=Math.atan2(-g.z,g.x),w=this.wk[name]??={a:want,t:0,x:p.x,z:p.z};w.a+=turn(want-w.a)*(1-Math.exp(-dt*3));const sp=Math.hypot(p.x-w.x,p.z-w.z)/Math.max(dt,1e-3);w.x=p.x;w.z=p.z;
    const b=o.life.boat(o.U,o.now,p.x,p.z,w.a,scale,.3,1,r.kind);w.t+=sp*dt;const L=r.kind==='trawler'?.55:.38,night=o.U.uDusk.value;while(w.t>.13&&sp<9){w.t-=.13;o.fx.mark(o.now,p.x-Math.cos(w.a)*L,p.z+Math.sin(w.a)*L,.13+.03*Math.min(2,sp),2.6+1.4*night,1,clamp(.25+sp*.3)*(1+.5*night),w.a);for(const s of [-1,1])o.fx.mark(o.now,p.x+Math.cos(w.a)*L*.5+Math.sin(w.a)*.16*s,p.z-Math.sin(w.a)*L*.5+Math.cos(w.a)*.16*s,.12,1.7,1,clamp(sp*.4)*.6,w.a)}
    crew?.(b,w.a);return{p,a:w.a,y:b.y,m:b.m,sp}}
  on(b,x,y,z){return V(x,y,z).applyMatrix4(b.m)}
  actors(dt){
    const {o}=this,t=this.t,L=o.life,d=o.dial,rain=d.rain,wv=(a,b)=>bump(t,a,b);
    // the trawler comes home, ties up, rides out whale and storm, and goes for an evening turn
    if(t>13.5){const u=t<37.5?easeOut(ramp0(t,13.6,19.9)):0,night=t>=37.5,run=night?'n1':'trawler',k=night?ramp0(t,38.2,45.5):u;const crew=(b0,a)=>{const b={m:b0.m.clone()},p=this.on(b,.12,.12,-.02);L.person(3,p.x,p.y,p.z,a+1.57+(t>17.5&&t<20.5?-.6:0),1,{wave:wv(17.6,20.6)+wv(32.2,34),seed:.3});if(!night){const q=this.on(b,-.46,.12,0);L.person(0,q.x,q.y,q.z,a+1.57,1,{tint:COATS[3],seed:.7,wave:wv(19,20.2)})}};this.tr=this.sail(run,k,0,dt,1.0,crew)}
    // lost, tossed, found
    if(t>27.4&&t<45){const n=t>=38,u=n?ramp0(t,38.4,46):ease(ramp0(t,27.6,33.4),.35);const crew=(b0,a)=>{const b={m:b0.m.clone()},p=this.on(b,-.20,.07,0);L.person(2,p.x,p.y,p.z,a+1.57,1,{tint:COATS[2],seed:.55,wave:t<33?wv(28.6,31.2):0,umb:false});const q=this.on(b,.12,.07,0);L.person(0,q.x,q.y,q.z,a+1.57,1,{tint:COATS[0],seed:.15,umb:false})};this.lost=this.sail(n?'n2':'lost',u,0,dt,1.15,crew);if(!n){const p=this.lost.p;o.fx.halos.put([p.x,this.lost.y+.5,p.z,.62],[1.,.68,.32,.32*d.storm]);if(d.storm>.4&&this.lost.sp>.2&&o.events.R()<dt*9*o.fx.Q.fx){const a=this.lost.a;for(let i=0;i<5;i++){const r=Math.random;o.fx.bit(o.now,p.x+Math.cos(a)*.45,this.lost.y+.08,p.z-Math.sin(a)*.45,i<4?.010+r()*.014:.05+r()*.06,Math.cos(a)*.7+(r()-.5)*1.3,.9+r()*1.2,-Math.sin(a)*.7+(r()-.5)*1.3,i<4?1.1:.5,i<4?0:1,i<4?0:2)}}}}
    if(t>8&&t<26)this.sail('far',ramp0(t,6,30),0,dt,.9);
    // people on the quay: some wait for the boat, then for the lost one, then let the lanterns go
    const D=this.dock;if(D&&t>15.2){const f=(k,s)=>[D.x+Math.sin(D.a)*k+Math.cos(D.a)*s,D.h+.015,D.z+Math.cos(D.a)*k-Math.sin(D.a)*s];const g=ramp(t,15.2,15.8),seaward=D.a;
      const walk=ramp0(t,15.8,17.6),a=f(.25+.85*walk,-.06),b=f(1.2,.08),c=f(.72,.09);L.person(1,...a,seaward,g,{tint:COATS[4],walk:walk>0&&walk<1?1:0,phase:t*11,wave:wv(17.7,20.4)+wv(29.8,34),seed:.42,rain});
      L.person(2,...b,seaward+.25,g,{tint:COATS[2],wave:wv(18.2,20.9)+wv(21.5,23.6)+wv(30.2,34.2),seed:.8,rain});L.dog(...c,seaward-.2,g,wv(18,20.5)*.6,t*15)}
    if(o.pieces.length>30&&t>15)this.folk(t,rain)}
  folk(t,rain){ // everyone else: beside their doors, looking at whatever there is to see
    const {o}=this,ps=o.pieces;if(!this.stand||this.stand.n!==ps){const R=rng(31);this.stand=ps.filter((p,i)=>p.kind!=='light'&&p.r>.5&&R()<.42).slice(0,9).map(p=>{const a=.5+R()*2.0;return{x:p.x+Math.cos(a)*p.r*.72,z:p.z+Math.sin(a)*p.r*.72,y:p.h*1.005+.012,who:R()*3|0,tint:COATS[R()*6|0],s:R()}});this.stand.n=ps}
    for(const s of this.stand){const to=Math.atan2(0-s.x,.3-s.z),near=bump(t,20.6,26.7);o.life.person(s.who,s.x,s.y,s.z,mix(s.s*1.6-.8,to,near)+Math.sin(t*.5+s.s*9)*.25,ramp(t,15+s.s,15.6+s.s),{tint:s.tint,seed:s.s,rain,wave:bump(t,21.7+s.s*.6,23.9+s.s)*(s.s>.4?1:0)+bump(t,39+s.s,41.5)*(s.s>.3?1:0)})}}
  beam(L){ // it turns slowly, finds the little boat, and stays with it until it is in
    const t=this.t,sweep=t*.75+2.2;if(!this.lost||t>36||t<27.5)return sweep;const p=this.lost.p,aim=Math.atan2(p.z-L.z,p.x-L.x),k=ramp(t,29.6,30.5)*(1-ramp(t,33,35.5));return sweep+turn(aim-sweep)*k}
  camera(dt,aspect){
    const {o}=this,t=this.t,A=aspect||o.W/o.Hh;let i=0;while(i<SHOTS.length-1&&t>=SHOTS[i+1].t)i++;const s=SHOTS[i],end=SHOTS[i+1]?.t??CYC,k=clamp((t-s.t)/(end-s.t));this.cutNow=this.shot!==i;this.shot=i;
    const c=s.f(k,t,this),[px,py,pz]=c.p,[lx,ly,lz]=c.l,m=A<1.5?clamp(1.05/A,1,1.95):1,fov=2*Math.atan(Math.tan(c.fov*Math.PI/360)*m)*180/Math.PI;
    // a hand holds the camera; on the sea it breathes with the swell
    const h=(c.hand??.012)*ramp(t,0,1.2)*(1-ramp(t,43.8,45)),w=t*1.3;o.aim(px+Math.sin(w)*h,py+Math.sin(w*1.31+1)*h,pz,lx+Math.sin(w*.83+2)*h*1.3,ly+Math.cos(w*.71)*h,lz,fov,c.shift||0,A,(c.roll||0)+Math.sin(w*.6)*h*.25);
    o.mapTo(-6.2,6.4,-5,5.2);{const b=s.t>28&&s.t<33&&this.lost?.p;this.focus=b?Math.hypot(b.x-px,b.z-pz):0}const S=c.sh||s.sh||[0,0,8];o.light(...S)}
}
const ramp0=(t,a,b)=>clamp((t-a)/(b-a)),easeOut=k=>1-Math.pow(1-k,1.9);
function bump(t,a,b){return ramp(t,a,a+.5)*(1-ramp(t,b-.5,b))}
const P=(k,...p)=>{const n=p.length-1,x=clamp(k)*n,i=Math.min(n-1,x|0),f=x-i,g=j=>p[clamp(j,0,n)];return[0,1,2].map(a=>{const p0=g(i-1)[a],p1=g(i)[a],p2=g(i+1)[a],p3=g(i+2)[a];return .5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f*f*f)})};
// each shot: where the eye is, what it looks at, how wide. sh: the square that gets the sharp shadows
const SHOTS=[
 {t:0,sh:[-3,1.5,3.2],f:(k,t)=>{const b=ease(clamp((t-1.1)/2.9)),e=Math.max(.02,FALL(t)-.06),y=mix(.07,-.045,ramp(t,0,1.1)),p=P(b,[-2.75,.50,8.7],[-2.45,.80,7.4]);return{p,l:[p[0]+Math.sin(y)*Math.cos(e)*7,p[1]+Math.sin(e)*7+.10-.18*b,p[2]-Math.cos(y)*Math.cos(e)*7],fov:mix(37,34,ramp(t,0,2))}}},
 {t:3.7,sh:[-3.6,1.2,3],f:k=>({p:P(ease(k),[-.9,.75,5.6],[-1.9,.95,6.0],[-3.0,1.2,6.2]),l:P(ease(k),[-3.2,.85,1.3],[-3.6,.8,1.0],[-4.0,.75,.5]),fov:34})},
 {t:5.62,sh:[-2.6,-2.3,3.2],f:k=>({p:P(ease(k),[-.6,.34,2.4],[-1.1,.7,2.3],[-1.6,1.25,2.5]),l:P(ease(k),[-2.35,.85,-2.3],[-2.2,.8,-2.4]),fov:36})},
 {t:9.1,sh:[0,0,8],f:k=>({p:P(ease(k,.7),[-1.6,1.4,7.0],[.6,3.0,10.5],[1.4,4.3,14.0]),l:P(ease(k,.7),[.2,.6,-1.5],[.4,.5,-.6],[.35,.2,.1]),fov:32})},
 {t:14.2,sh:[2.6,-1.5,2.6],f:k=>({p:P(ease(k),[3.82,1.10,-1.34],[3.76,1.02,-1.28],[3.62,.95,-1.18]),l:P(ease(k),[2.42,.72,-1.62],[2.40,.70,-1.56],[2.36,.70,-1.46]),fov:42})},
 {t:17.2,sh:[2,3.5,4],f:(k,t,F)=>{const p=F.tr?.p||{x:2,z:4},b=smooth(k);return{p:[mix(p.x-1.9,-.95,b),mix(.42,.72,b),mix(p.z+2.7,4.9,b)],l:[mix(p.x+.2,1.15,b),mix(.55,.45,b),mix(p.z,1.9,b)],fov:33}}},
 {t:19.95,sh:[0,0,6],f:k=>({p:P(ease(k),[-.6,3.5,6.2],[-.4,3.1,6.0]),l:[-.2,.05,.4],fov:34})},
 {t:21.3,sh:[0,.3,3.4],f:(k,t)=>({p:P(ease(k),[-1.00,.62,6.5],[-.72,.72,6.2]),l:P(ease(k),[-.45,.34,.1],[-.10,.34,.1],[.15,.28,.1]),fov:37,hand:.012+.05*bump(t,22.9,23.8)})},
 {t:23.45,sh:[0,.3,5],f:(k,t)=>({p:P(ease(k),[-.9,1.55,6.9],[-.55,1.0,6.3],[-.4,.85,5.9]),l:P(ease(k),[.6,.25,.6],[.35,.45,-.1],[.2,.6,-.3]),fov:34,hand:.012+.04*(1-ramp(t,23.5,24.3))})},
 {t:26.75,sh:[-2.4,-2.3,3.6],f:k=>({p:P(ease(k),[-1.2,.5,2.0],[-1.5,.75,2.2]),l:P(ease(k),[-2.4,1.05,-2.3],[-2.3,1.1,-2.3]),fov:37})},
 {t:28.4,sh:[0,3,8],f:(k,t,F)=>{const p=F.lost?.p||{x:-3,z:11},y=F.lost?.y||0;return{p:[p.x-1.25+.5*k,.50+y*.5,p.z+3.0-.4*k],l:[p.x+.85,.62+y*.3,p.z-1.2],fov:33,hand:.035,roll:.03*Math.sin(t*1.5)}}},
 {t:31.0,sh:[1,2,5],f:k=>({p:P(ease(k),[2.6,1.05,7.6],[2.1,1.25,7.4]),l:P(ease(k),[.6,.55,2.6],[1.0,.75,1.2]),fov:36,hand:.02})},
 {t:33.3,sh:[0,0,8],f:k=>({p:P(ease(k,.4),[-6.4,.75,7.6],[-3.6,1.5,10.2],[.2,2.9,12.6]),l:P(ease(k,.4),[-.6,1.35,0],[.0,1.3,0],[.3,1.1,0]),fov:36})},
 {t:37.2,sh:[4,.6,3],f:k=>({p:P(ease(k),[2.75,.62,2.15],[3.00,.74,1.62]),l:P(ease(k),[4.38,.86,.1],[4.40,.80,.1]),fov:32})},
 {t:39.4,sh:[0,0,8],f:(k,t)=>{const a=ramp(t,39.4,42.9),b=ramp(t,42.5,43.95),p=P(a,[-.3,.55,7.2],[-.2,1.5,9.0],[.2,3.0,11]),q=[mix(0,.2,a)-p[0],mix(1.0,1.5,a)-p[1],-p[2]],e=mix(Math.atan2(q[1],Math.hypot(q[0],q[2])),SKY,b),y=mix(Math.atan2(q[0],-q[2]),.07,b);return{p,l:[p[0]+Math.sin(y)*Math.cos(e)*9,p[1]+Math.sin(e)*9,p[2]-Math.cos(y)*Math.cos(e)*9],fov:37}}},
 {t:44.0,sh:[0,0,8],f:(k,t)=>{const p=[-2.75,.5,8.7],e=Math.min(SKY,FALL(t-CYC)-.06),y=.07;return{p,l:[p[0]+Math.sin(y)*Math.cos(e)*7,p[1]+Math.sin(e)*7+.10,p[2]-Math.cos(y)*Math.cos(e)*7],fov:37}}}];
export {SHOTS};
