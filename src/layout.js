// Where each letter's land goes. Decided only by the text, its rhythm and whether the page is wide or tall
// (islets flow to the shape of the page the way words wrap). It only ever appends, so taking a letter back
// restores exactly the place that was there before.
import {rng,hash,clamp} from './util.js';
export const SEED={x:0,z:0,r:.56,h:.34,word:0,group:0,seed:7,kind:'seed'};
const ZK=.74; // distance towards the viewer looks shorter, so it has to be longer
const core=(x,z,tall)=>tall?Math.hypot(x*1.3,z*.62):Math.hypot(x*.74,z*1.24);
const mainWord=(prev,word,group)=>{for(const p of prev)if(p.kind!=='light'&&p.kind!=='seed'&&(p.group||0)===group&&p.word<word)return false;return true};
export function place(prev,o){
  const {code,pace,newWord,newGroup,size=1,big,tall,anchor:fixed}=o,i=prev.length,R=rng(hash(i,code,pace,41));
  let last=prev[i-1];if(last.kind==='light')last=prev[i-2];
  const slow=1-pace/9,fast=pace/9,word=last.word+(newWord?1:0),group=(last.group||0)+(newGroup?1:0),WR=rng(hash(word,907)),peak=WR(),curl=WR(),stretch=WR(),
  // the word that opens a sentence is its great isle; the rest range from skerries to hills
  ws=mainWord(prev,word,group)?1.3:.8+.32*WR();
  const r=(size<.75?.40+.04*R():(.54+.16*slow+.15*R())*(big?1.2:1))*ws;
  const mine=newWord?[]:prev.filter(p=>p.word===word&&p.kind!=='light'),anchor=mine[0];
  let best=null,bc=1e9;
  // words of one sentence keep company; sentences stand apart with open water between
  const clear=(x,z,gap,wide)=>{let m=9;for(const p of prev){if(p.word===word&&p.kind!=='light'){if(Math.hypot(x-p.x,z-p.z)<(r+p.r)*.68)return -1}else{const d=Math.hypot(x-p.x,(z-p.z)*ZK)-r-p.r;if(d<((p.group||0)===group&&p.kind!=='light'?gap:wide))return -1;if(d<m)m=d}}return m};
  if(fixed)best={x:fixed[0],z:fixed[1]};
  // the more there is, the more water lies between: a long letter opens out instead of crowding
  const room=clamp((i-14)/70);
  if(!newWord&&!best){
    for(const gap of [.62+.35*room,.5,.34]){if(best)break;
      mine.slice(-4).reverse().forEach((q,k)=>{const off=R()*6.283;
        for(let a=0;a<18;a++){const t=off+a*.349,d=(q.r+r)*(.77+.10*room),x=q.x+Math.cos(t)*d,z=q.z+Math.sin(t)*d,m=clear(x,z,gap,gap*2.3);if(m<0)continue;
          const lx=x-last.x,lz=z-last.z,pp=mine[mine.length-2],cr=pp?((last.x-pp.x)*lz-(last.z-pp.z)*lx):0;
          // each word has its own habit: a round hill, a hook, a long spit
          const c=(.30+.5*curl)*Math.hypot((x-anchor.x)*(1-.35*stretch),(z-anchor.z)*(1+.5*stretch))+.38*Math.hypot(lx,lz)+.2*core(x,z,tall)-((cr>0)===(peak>.35)?.16:0)+k*.12+R()*.2+.5/(.35+m);
          if(c<bc){bc=c;best={x,z}}}});
    }
  }
  if(!best){
    const base=Math.atan2(last.z,last.x),G=.80+.75*room,mates=prev.filter(p=>(p.group||0)===group&&p.kind!=='light');let gx=last.x,gz=last.z;if(mates.length){gx=gz=0;for(const p of mates){gx+=p.x/mates.length;gz+=p.z/mates.length}}
    for(let k=1;k<80&&!(best&&k*.35*.7>bc);k++)for(let a=0;a<30;a++){const t=base+a*.2094+k*.07,d=k*.38,x=Math.cos(t)*d,z=Math.sin(t)*d;if(clear(x,z,G,1.7+.9*room)<0)continue;
      const turn=((t-base)%6.283+6.283)%6.283,lag=Math.max(0,1-Math.hypot((x-1.1)/2.1,(z-3.1)/1.5));
      // an open pool of water near the front is kept clear, and the coast is never quite even
      const c=core(x,z,tall)+.10*Math.hypot(x-last.x,z-last.z)+(newGroup?0:.85*Math.hypot(x-gx,(z-gz)*1.2))+.06*Math.min(turn,3)+R()*.2+3.2*lag+.34*Math.sin(x*.9+1.3)*Math.cos(z*1.1+.4);
      if(c<bc){bc=c;best={x,z}}}
  }
  // the back of the place rises, the front lies low, so every islet can be seen over the one before it
  const back=clamp((-best.z+.6)/4.5),front=clamp((best.z-.4)/2.5);
  let h=size<.75?.17+.05*R():.22+.2*R()*R()+.42*fast*fast+back*(.10+.62*peak*peak)+(R()<.14?.18:0);h*=1-.38*front;if(big)h+=.12;h*=.75+.35*ws;if(ws===1.3)h+=.13;
  return {x:best.x,z:best.z,r,h,word,group,ws,seed:hash(i,code,99),pace,tall};
}
export function skerry(prev,tall){ // the lighthouse stands off the back shore, a little to one side
  let x0=9,x1=-9,z0=9;for(const p of prev){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z)}
  const tx=(x0+x1)/2+(x1-x0)*(tall?.2:.26),tz=z0-(tall?1.5:.9),r=.66;let best={x:tx,z:tz-1.5},bc=1e9;
  for(let k=0;k<14;k++)for(let a=0;a<20;a++){const x=tx+Math.cos(a*.314)*k*.3,z=tz+Math.sin(a*.314)*k*.3;if(prev.some(p=>Math.hypot(x-p.x,(z-p.z)*ZK)<r+p.r+1.0))continue;const c=Math.hypot(x-tx,(z-tz)*1.3);if(c<bc){bc=c;best={x,z}}}
  return{...best,r,h:.42,word:-1,seed:hash(prev.length,5150),kind:'light',pace:4};
}
