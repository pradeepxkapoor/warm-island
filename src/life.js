// What moves in once a place has settled: footbridges and stepping stones between neighbours, someone
// crossing them, a sailing boat finding its way between the islets, fish, and the flock behind "!".
import * as T from 'three';
import {rng,hash,hex,clamp,mix,sea,smooth,turn} from './util.js';
const UP=new T.Vector3(0,1,0),ZK=.9;
const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),s3=new T.Vector3();
const SIZE=1.12,COATS=[0xe2553a,0x2f7468,0xf0a22e,0x3d5a86,0xd9798a,0x8a9a4c].map(hex);
// how a hull of this length and width lies on the sea
export function lie(U,x,z,yaw,L,B,open=1){const c=Math.cos(yaw),s=-Math.sin(yaw),h=(a,b)=>sea(U,x+c*a-s*b,z+s*a+c*b,open)[0],f=h(L,0),k=h(-L,0),p=h(0,-B),q=h(0,B);return{y:(f+k+p+q)/4,pitch:Math.atan2(f-k,2*L),roll:Math.atan2(p-q,2*B)}}
export const segDist=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1));return Math.hypot(px-ax-dx*t,pz-az-dz*t)};
export class Life{
  constructor(o){Object.assign(this,o);this.links=new Map();this.walkers=[];this.boats=[];this.flocks=[];this.herd=[];this.fish=Array.from({length:5},(_,i)=>({x:0,z:0,a:i,s:0,on:false,seed:i/5,t:-i*3}));this.free=[]}
  /* ---- links ---- */
  touches(l,p){return p!==l.a&&p!==l.b&&segDist(p.x,p.z,...l.A2,...l.B2)<p.r+.12}
  sinkLink(k,now){const l=this.links.get(k);for(const o of l.own)o.pool.kill(o.i,now);this.dying.push({own:l.own,t:now+1.1});this.links.delete(k);for(const w of this.walkers)if(w.l===l)w.gone=now}
  onPush(p,now){for(const [k,l] of this.links)if(this.touches(l,p))this.sinkLink(k,now);for(const b of this.boats)if(!b.gone&&b.path.some(c=>Math.hypot(c[0]-p.x,c[1]-p.z)<p.r+.42))b.gone=now}
  onPop(p,now){for(const [k,l] of this.links)if(l.a===p||l.b===p)this.sinkLink(k,now)}
  settle(list,now){
    const C=[],n=list.length;
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=list[i],b=list[j];if(a.word===b.word||a.kind==='light'||b.kind==='light')continue;const d=Math.hypot(a.x-b.x,a.z-b.z),g=d-(a.r+b.r)*.96;
      if(g>.28&&g<2.05&&Math.abs(a.h-b.h)<.18+.2*g)C.push({a,b,g,d})}
    C.sort((p,q)=>p.g-q.g);const root=new Map(),find=w=>{while(root.has(w)&&root.get(w)!==w)w=root.get(w);return w},deg={},want=new Map();
    for(const c of C){const A=find(c.a.word),B=find(c.b.word),H=hash(c.a.seed,c.b.seed);if(A===B||(deg[c.a.word]||0)>2||(deg[c.b.word]||0)>2)continue;
      const ux=(c.b.x-c.a.x)/c.d,uz=(c.b.z-c.a.z)/c.d,l={a:c.a,b:c.b,g:c.g,H,A2:[c.a.x+ux*c.a.r,c.a.z+uz*c.a.r],B2:[c.b.x-ux*c.b.r,c.b.z-uz*c.b.r],ux,uz};
      if(list.some(p=>this.touches(l,p)))continue;root.set(A,B);root.set(B,B);
      // some neighbours stay apart; a place joined up everywhere stops being islands
      if(want.size>1&&H%100<26)continue;deg[c.a.word]=(deg[c.a.word]||0)+1;deg[c.b.word]=(deg[c.b.word]||0)+1;want.set(c.a.seed+'-'+c.b.seed,l);if(want.size>=14)break}
    for(const k of [...this.links.keys()])if(!want.has(k))this.sinkLink(k,now);
    let k=0;const W=[...want];if(this.film)W.sort((p,q)=>(q[1].a.word+q[1].b.word===8&&q[1].d>1)-(p[1].a.word+p[1].b.word===8&&p[1].d>1));for(const [key,l] of W)if(!this.links.has(key)){this.build(l,now+.15+k++*.16);this.links.set(key,l)}
    this.water(list);this.people(now);if(!this.film)this.sail(list,now);
    this.herd=[];for(const p of list){const H=hash(p.seed,515);if(p.kind||p.r<.5||!/^(living|wood)$/.test(p.grows||'')||H%7>1)continue;for(let i=0;i<1+H%2;i++){const a=1.0+((H>>3)%100)/100*1.2+i*1.1;this.herd.push({x:p.x+Math.cos(a)*p.r*.66,y:p.h*1.01,z:p.z+Math.sin(a)*p.r*.62,a:(H%628)/100+i*2,t:now+.5+i*.2,p,seed:(H%97)/97})}}
  }
  build(l,born){
    const R=rng(l.H),own=l.own=[],{a,b,ux,uz}=l;l.steps=Math.max(a.h,b.h)<.4&&l.g<1.25&&l.H%5<3;
    if(l.steps){const n=Math.max(2,Math.round(l.g/.3)),L=l.g+.1;for(let i=0;i<n;i++){const t=(i+.5)/n,o=(R()-.5)*.13,x=l.A2[0]-ux*.05+ux*L*t-uz*o,z=l.A2[1]-uz*.05+uz*L*t+ux*o;m.compose(v.set(x,.035,z),q.setFromAxisAngle(UP,R()*6),s3.setScalar(.72+R()*.3));const y=this.pool('step',1).add(m,born+i*.12,0,R(),[1,1,1],0);if(y)own.push(y);}
      l.pts=[[a.x+ux*a.r*.66,a.h,a.z+uz*a.r*.66],[a.x+ux*a.r*.9,a.h,a.z+uz*a.r*.9],[b.x-ux*b.r*.9,b.h,b.z-uz*b.r*.9],[b.x-ux*b.r*.66,b.h,b.z-uz*b.r*.66]];l.arch=0;l.low=.1;l.n=n}
    else{const A=v.set(a.x+ux*a.r*.86,a.h*1.0-.01,a.z+uz*a.r*.86).clone(),B=new T.Vector3(b.x-ux*b.r*.86,b.h*1.0-.01,b.z-uz*b.r*.86),X=B.clone().sub(A),Z=new T.Vector3(-uz,0,ux);m.makeBasis(X,UP,Z);m.setPosition(A);const y=this.pool('bridge',1).add(m,born,0,R(),[1,1,1],60);if(y)own.push(y);
      l.pts=[[a.x+ux*a.r*.6,a.h,a.z+uz*a.r*.6],[A.x,A.y,A.z],[B.x,B.y,B.z],[b.x-ux*b.r*.6,b.h,b.z-uz*b.r*.6]];l.arch=.185;l.low=0}
    l.born=born;
  }
  /* ---- open water ---- */
  water(list){
    let x0=0,x1=0,z0=0,z1=0;for(const p of list){x0=Math.min(x0,p.x-p.r);x1=Math.max(x1,p.x+p.r);z0=Math.min(z0,p.z-p.r);z1=Math.max(z1,p.z+p.r)}
    const G=this.G={s:.32,x0:x0-1.6,z0:z0-1.3};G.w=Math.ceil((x1-x0+3.2)/G.s);G.h=Math.ceil((z1-z0+3.1)/G.s);G.c=new Float32Array(G.w*G.h);this.free=[];
    for(let j=0;j<G.h;j++)for(let i=0;i<G.w;i++){const x=G.x0+i*G.s,z=G.z0+j*G.s;let d=9;for(const p of list)d=Math.min(d,Math.hypot(x-p.x,z-p.z)-p.r);for(const l of this.links.values())d=Math.min(d,segDist(x,z,...l.A2,...l.B2)-.12);G.c[j*G.w+i]=d;if(d>.62&&d<1.9)this.free.push([x,z])}
    for(const f of this.fish)if(f.on&&this.free.length&&this.at(f.x,f.z)<.2)f.on=false;
  }
  at(x,z){const G=this.G,i=Math.round((x-G.x0)/G.s),j=Math.round((z-G.z0)/G.s);return i<0||j<0||i>=G.w||j>=G.h?.9:G.c[j*G.w+i]}
  sail(list,now){
    const want=list.length<6?0:list.length<70?1:2;while(this.boats.filter(b=>!b.gone).length>want)this.boats.find(b=>!b.gone).gone=now;
    for(let n=this.boats.filter(b=>!b.gone).length;n<want;n++){
      const G=this.G,R=rng(hash(list.length,n,33)),need=.5,zm=Math.max(...list.map(p=>p.z+p.r))+.3,ok=k=>G.c[k]>need&&G.z0+(k/G.w|0)*G.s<zm;const cand=[];for(let k=0;k<G.c.length;k++)if(ok(k)&&G.c[k]<1.05){const j=k/G.w|0;if(n?j<G.h*.55:j>G.h*.45)cand.push(k)}
      if(!cand.length)return;const st=cand[R()*cand.length|0],par=new Int32Array(G.c.length).fill(-1),D=new Float32Array(G.c.length).fill(1e9),Q=[st];par[st]=st;D[st]=0;
      for(let h=0;h<Q.length;h++){const k=Q[h],i=k%G.w,j=k/G.w|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+b;if(x<0||y<0||x>=G.w||y>=G.h)continue;const o=y*G.w+x;if(par[o]<0&&ok(o)){par[o]=k;D[o]=D[k]+1;Q.push(o)}}}
      let end=-1,bs=-1;for(const k of Q){if(G.c[k]>1.1||D[k]*G.s>13)continue;const sc=D[k]+R()*6;if(sc>bs){bs=sc;end=k}}if(end<0||D[end]<5)return;
      let P=[];for(let k=end;;k=par[k]){P.push([G.x0+(k%G.w)*G.s,G.z0+(k/G.w|0)*G.s]);if(k===par[k])break}
      // pull the string tight, then round its corners
      const see=(a,b)=>{const d=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(d/.16);for(let i=1;i<n;i++)if(this.at(mix(a[0],b[0],i/n),mix(a[1],b[1],i/n))<need)return false;return true};
      const S=[P[0]];let i=0;while(i<P.length-1){let j=P.length-1;while(j>i+1&&!see(P[i],P[j]))j--;S.push(P[j]);i=j}let L=[];for(let i=0;i<S.length-1;i++){const n=Math.max(1,Math.round(Math.hypot(S[i+1][0]-S[i][0],S[i+1][1]-S[i][1])/.4));for(let k=0;k<n;k++)L.push([mix(S[i][0],S[i+1][0],k/n),mix(S[i][1],S[i+1][1],k/n)])}L.push(S.at(-1));
      for(let r=0;r<5;r++)L=L.map((p,i)=>i&&i<L.length-1?[(L[i-1][0]+p[0]*2+L[i+1][0])/4,(L[i-1][1]+p[1]*2+L[i+1][1])/4]:p);
      const acc=[0];for(let i=1;i<L.length;i++)acc.push(acc[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));if(acc.at(-1)<1.5)return;
      this.boats.push({path:L,acc,len:acc.at(-1),u:R()*.3,dir:1,wait:0,born:now+1.2+n*2,a:null,slot:-1,seed:R(),wake:0,kind:n?'trawler':'boat',glow:this.glow.add([L[0][0],L[0][1],0,1.25],[now+1.5,1e8,0,R()])})}
  }
  people(now){
    this.walkers=this.walkers.filter(w=>!w.gone||now<w.gone+.8);const busy=new Set(this.walkers.map(w=>w.l)),free=[...this.links.values()].filter(l=>!busy.has(l));
    const want=Math.min(5,Math.ceil(this.links.size*.45));for(const l of free){if(this.walkers.filter(w=>!w.gone).length>=want)break;const R=rng(l.H^77);if(l.g<.4&&!l.steps&&this.links.size>2)continue;
      this.walkers.push({l,t:0,side:R()<.5?0:1,wait:.6+R()*2.5,born:l.born+1.3,R,tint:COATS[R()*6|0],who:R()*3|0,dog:R()<.3&&!l.steps,a:null,first:true})}
  }
  flock(p,now){const n=9,far=this.bounds();this.flocks.push({t:now,p,far,seed:(p.seed%97)/97,n,dir:p.x>far.cx?-1:1});if(this.flocks.length>3)this.flocks.shift()}
  bounds(){const G=this.view();return G}
  clear(now){for(const k of [...this.links.keys()])this.sinkLink(k,now);for(const b of this.boats)b.gone??=now}
  /* ---- every frame ---- */
  update(dt,now,calm,U){
    const B=this.actors,fx=this.fx,night=U.uDusk.value,rain=U.uRain.value;
    // boats
    for(const b of this.boats){const g=clamp((now-b.born)/.9)*(1-clamp((now-(b.gone??1e9))/.6));
      if(now>b.born&&!b.gone){if(b.wait>0)b.wait-=dt;else{const edge=Math.min(b.u,b.len-b.u),sp=(.07+.34*smooth(edge/1.1+.05))*(calm?.4:1);b.u+=b.dir*sp*dt;if(b.u>=b.len||b.u<=0){b.u=clamp(b.u,0,b.len);b.dir*=-1;b.wait=5}}}
      let i=1;while(i<b.acc.length-1&&b.acc[i]<b.u)i++;const t=clamp((b.u-b.acc[i-1])/(b.acc[i]-b.acc[i-1]||1)),x=mix(b.path[i-1][0],b.path[i][0],t),z=mix(b.path[i-1][1],b.path[i][1],t),q0=b.path[Math.max(0,i-2)],q1=b.path[Math.min(b.path.length-1,i+1)];
      const want=Math.atan2(-(q1[1]-q0[1])*b.dir,(q1[0]-q0[0])*b.dir);if(b.a===null)b.a=want;const d=turn(want-b.a);b.a+=d*(1-Math.exp(-dt*.9));
      this.boat(U,now,x,z,b.a,.95*smooth(g),b.seed,g,b.kind||'boat');
      if(b.glow){b.glow.pool.P.setXYZW(b.glow.i,x-Math.cos(b.a)*.36,z+Math.sin(b.a)*.36,0,1.25);b.glow.pool.P.needsUpdate=true;if(b.gone)b.glow.pool.kill(b.glow.i,b.gone)}
      b.wake-=dt;if(b.wake<0&&!(b.wait>0)&&!b.gone&&now>b.born+1){b.wake=.22;fx.mark(now,x-Math.cos(b.a)*.4,z+Math.sin(b.a)*.4,.17,3.2,1,.34+.35*night,b.a)}}
    for(let i=this.boats.length;i--;)if(this.boats[i].gone&&now>this.boats[i].gone+.9){const g=this.boats[i].glow;if(g)g.pool.release(g.i);this.boats.splice(i,1)}
    // people
    for(const w of this.walkers){const l=w.l,P=l.pts,g=smooth((now-w.born)/.5)*(1-clamp((now-(w.gone??1e9))/.5));if(g<=0)continue;
      if(w.wait>0){w.wait-=dt}else if(!w.gone){w.t+=dt*(calm?.5:1);}
      const L=[0];for(let i=1;i<4;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][2]-P[i-1][2]));let u=w.t*(w.speed||.22);if(u>=L[3]){u=L[3];w.t=0;w.side^=1;w.wait=5+w.R()*11;u=0}
      const at=w.side?L[3]-u:u;let i=1;while(i<3&&L[i]<at)i++;const t=clamp((at-L[i-1])/(L[i]-L[i-1]||1));let x=mix(P[i-1][0],P[i][0],t),y=mix(P[i-1][1],P[i][1],t),z=mix(P[i-1][2],P[i][2],t);
      if(i===2){if(l.steps){const st=t*(l.n+1),f=st%1;y=(st<1?mix(P[1][1],l.low,smooth(f)):st>l.n?mix(l.low,P[2][1],smooth(f)):l.low)+Math.sin(f*Math.PI)*.075}else y+=l.arch*Math.sin(Math.PI*t)+.015}
      const walk=w.wait<=0;const want=Math.atan2(P[3][0]-P[0][0],P[3][2]-P[0][2])+(w.side?Math.PI:0)+(walk?0:Math.sin(now*.23+w.born)*.9);if(w.a===null)w.a=want;w.a+=turn(want-w.a)*(1-Math.exp(-dt*3));
      this.person(w.who,x,y+.004,z,w.a,g,{tint:w.tint,walk:walk&&!calm?1:0,phase:w.t*11,seed:l.H%7/7,rain});
      if(w.dog){const k=.24;this.dog(x-Math.sin(w.a)*k+Math.cos(w.a)*.06,y+.004,z-Math.cos(w.a)*k-Math.sin(w.a)*.06,w.a,g,walk&&!calm?1:0,w.t*15)}}
    for(const h of this.herd){const g=smooth((now-h.t)/.5);if(g<=0||pieceGone(h.p,now))continue;this.field?.push(h.x,h.z,.18,48*g);m.compose(v.set(h.x,h.y,h.z),q.setFromEuler(e.set(0,h.a+Math.sin(now*.13+h.seed*9)*.8,0)),s3.setScalar(1.25*g));B.sheep.put(m,h.seed,[1,1,1],0,0,0,0)}
    // birds: one turn shared by all, each a little late
    for(const f of this.flocks){const {p,far}=f,D=f.dir,T0=now-f.t,DU=f.dur||8.2;if(T0>DU+1.3||calm&&T0>3)continue;const h=far.top;
      const K=f.K||[[p.x,p.h+.35,p.z],[p.x+D*.8,p.h+2.0,p.z+.3],[far.cx+D*far.w*.62,h*.8,far.cz+far.d*.30],[far.cx+D*far.w*.34,h*1.0,far.cz-far.d*.55],[far.cx-D*far.w*.5,h*1.1,far.cz-far.d*.35],[far.cx-D*far.w*1.0,h*1.3,far.cz-far.d*1.1],[far.cx-D*far.w*2.2,h*1.7,far.cz-far.d*2.8]];
      const pos=t=>{t=clamp(t,0,.9999)*(K.length-1);const i=t|0,u=t-i,g=j=>K[Math.max(0,Math.min(K.length-1,j))];return [0,1,2].map(a=>{const p0=g(i-1)[a],p1=g(i)[a],p2=g(i+1)[a],p3=g(i+2)[a];return .5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u*u*u)})};
      for(let i=0;i<f.n;i++){const R=rng(hash(p.seed,i,8)),o=[R()-.5,R()-.5,R()-.5],t=(T0-i*(f.gap??.075)-R()*.05)/DU;if(t<=0||t>=1)continue;const spread=smooth(t*7)*(f.wide??(.75+far.w*.035)),a=pos(t),b=pos(t+.012),c=pos(t+.05);
        const sd=i%2?1:-1,rk=Math.ceil(i/2)*.21,dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,fx=dx/l,fz=dz/l;
        const X=a[0]+(-fz*sd*rk-fx*rk*.8+o[0]*.24)*spread,Y=a[1]+o[1]*.3*spread+Math.sin(now*1.1+i)*.03,Z=a[2]+(fx*sd*rk-fz*rk*.8+o[2]*.24)*spread;
        const yaw=Math.atan2(dx,dz),y2=Math.atan2(c[0]-b[0],c[2]-b[2]),bank=turn(y2-yaw),pitch=Math.atan2(b[1]-a[1],l);
        const eff=clamp(1.15-t*(f.K?1.2:2.2)+Math.sin(now*.9+i*.35)*.55+pitch*.8,.0,1);
        const s=(f.size||.27*Math.min(1.5,.85+far.w*.045))*(.9+R()*.2)*smooth(t*30)*(1-smooth((t-.9)/.1));m.compose(v.set(X,Y,Z),q.setFromEuler(e.set(-pitch*.7,yaw,clamp(-bank*1.5,-.75,.75),'YXZ')),s3.setScalar(s));B.bird.put(m,R(),[1,1,1],eff);if(Y<1.7&&i%2===0)this.field?.push(X,Z,.42,(1.8-Y)*16*(.4+eff),fx*(1.8-Y)*22,fz*(1.8-Y)*22)}}
    // fish keep to clear water, and come and go
    this.fish.forEach((f,i)=>{if(!f.on){f.t+=dt;if(f.t>1.5&&this.free.length>12&&i<2+this.free.length/60){const c=this.free[(hash(i,now*10)%this.free.length)];f.x=c[0];f.z=c[1];f.on=true;f.s=0;f.t=0;f.life=14+i*4;f.to=c}return}
      f.t+=dt;if(Math.hypot(f.to[0]-f.x,f.to[1]-f.z)<.4||f.turn>7){const N=this.free.filter(c=>{const d=Math.hypot(c[0]-f.x,c[1]-f.z);return d>.8&&d<3.4});f.to=N.length?N[hash(i,now*10)%N.length]:f.to;f.turn=0}f.turn=(f.turn||0)+dt;
      const w=Math.atan2(f.to[1]-f.z,f.to[0]-f.x),d=turn(w-f.a);f.a+=clamp(d,-1,1)*dt*.9;const sp=(.16+.16*Math.max(0,Math.sin(now*.7+i*2)))*(calm?.4:1);f.x+=Math.cos(f.a)*sp*dt;f.z+=Math.sin(f.a)*sp*dt;
      f.s=Math.min(1,f.s+dt*.6);if(f.t>f.life||this.at(f.x,f.z)<.12){f.dead=(f.dead||0)+dt;if(f.dead>1.2){f.on=false;f.dead=0;f.t=-3-i}}else f.dead=0;const k=smooth(f.s)*(1-clamp((f.dead||0)/1.2));if(k>.01)fx.live(f.x,f.z,.26+.05*(i%3),f.a,2,k)});
  }
  boat(U,now,x,z,a,s,seed=.3,g=1,kind='boat',open=1){const big=kind==='trawler',L=lie(U,x,z,a,big?.42:.34,big?.2:.15,open),bob=Math.sin(now*1.3+seed*9)*.008;
    m.compose(v.set(x,U.uWaterY.value+L.y+bob-(1-g)*.2+(big?.03:.02),z),q.setFromEuler(e.set(-L.roll+Math.sin(now*.9+seed*5)*.03,a,L.pitch,'YXZ')),s3.setScalar(s||1e-5));this.actors[kind].put(m,9+seed,[1,1,1],0);
    if(s>.05){{const w=(this.was??={})[kind+seed]??={x,z,t:now},d=now-w.t;if(d>.001){const vx=clamp((x-w.x)/d,-3,3),vz=clamp((z-w.z)/d,-3,3);if(d<.2)this.field?.push(x,z,1.05*s,9*Math.min(1,Math.hypot(vx,vz)),vx*13,vz*13);w.x=x;w.z=z;w.t=now}}this.fx.live(x+.06,z+.05,.62*s*(big?1.25:1),-a,3,.75);const lx=big?.55:-.40;v.set(lx,big?.38:.20,0).applyMatrix4(m);const k=Math.max(U.uDusk.value,U.uGlowK.value.z);if(k>.03)this.fx.halos.put([v.x,v.y,v.z,.42],[1.,.68,.32,.75*k])}
    return {m,y:L.y}}
  person(who,x,y,z,yaw,g=1,{tint=[1,1,1],walk=0,phase=0,wave=0,seed=.2,rain=0,umb=true,lean=0}={}){const s=SIZE*(who===2?.74:1)*g;if(g>.3)this.field?.push(x,z,.17*s,62,walk*Math.sin(yaw)*22,walk*Math.cos(yaw)*22);m.compose(v.set(x,y+(walk?Math.abs(Math.sin(phase))*.010:0),z),q.setFromEuler(e.set(lean,yaw,0,'YXZ')),s3.setScalar(s||1e-5));const hold=rain>.15&&umb&&who!==3&&wave<.2?smooth((rain-.15)*4):0;this.actors['p'+cast(who,seed)].put(m,seed,tint,0,phase,walk,hold?-hold:wave);
    if(hold){m.compose(v.set(x+(Math.cos(yaw)*.049+Math.sin(yaw)*.036)*s,y+.135*s,z+(-Math.sin(yaw)*.049+Math.cos(yaw)*.036)*s),q.setFromEuler(e.set(.05,yaw+.4,-.10,'YXZ')),s3.setScalar(s*1.25*smooth((rain-.15)*4)));this.actors.umbrella.put(m,seed,COATS[(seed*37|0)%COATS.length],0)}}
  dog(x,y,z,yaw,g,walk,phase){if(g>.3)this.field?.push(x,z,.13,55,walk*Math.sin(yaw)*30,walk*Math.cos(yaw)*30);m.compose(v.set(x,y,z),q.setFromEuler(e.set(0,yaw,0)),s3.setScalar(1.1*g||1e-5));this.actors.dog.put(m,.5,[1,1,1],0,phase,walk,0)}
}
const pieceGone=(p,now)=>p.sunk&&now>p.sunk;
// two of every sort, chosen by the person's own number so nobody changes between shots
const cast=(who,seed)=>who===3?3:(Math.abs(Math.sin(seed*91.7+who*17.1))*43.7)%1>.5?who+4:who;
export {COATS};
