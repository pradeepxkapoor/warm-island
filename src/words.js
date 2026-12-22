// The writing. Drawn once per change to a canvas; the water shader lays it on the surface.
import * as T from 'three';
import {clamp} from './util.js';
export const FACE='"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua","Nirmala UI","Kohinoor Devanagari","Noto Serif Devanagari",Georgia,serif';
const HINT=['hello','a name','home','once'];
export class Words{
  constructor(U,demo){this.demo=demo;this.inset=0;this.U=U;this.c=document.createElement('canvas');this.x=this.c.getContext('2d');this.text='';this.at=-9;this.shift=0;this.top=120;this.dirty=true;this.hintT=0;this.hint='';this.tex=null}
  resize(W,H,dpr,off,input){Object.assign(this,{W,H,dpr,off,input});this.grew=false;this.inset=parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)||0;this.draw(0)}
  size(){const n=[...this.text].length,nar=this.W<600,low=this.H<360;return Math.max(nar?19:25,(nar?32:46)-Math.max(0,n-(nar?10:14))*(nar?.32:.42))*(low?.8:1)*(nar?1:this.H>this.W?1.5:this.demo?1.22:this.W>1700?1.25:1)}
  set(t,now){const w=this.width,l=this.lines;this.grew=t.length>this.text.length;this.text=t;this.at=now;this.hint='';this.hintT=-1.5;this.draw(now);if(this.lines===l&&l===1)this.shift+=(this.width-w)/2;else this.shift=0;this.place()}
  draw(now){
    const {W,H,dpr,x}=this;if(!W)return;const s=this.size(),lh=s*1.3,maxW=Math.min(W*.88,W>1700||H>W||this.demo?1100:820),bw=Math.min(W,1240),bh=Math.round(lh*(H<360?2:3)+s*.7),cw=bw*dpr|0,ch=bh*dpr|0;
    if(this.c.width<cw||this.c.height<ch||this.c.width>cw*1.4||!this.tex){this.c.width=cw;this.c.height=Math.max(ch,190*dpr|0);this.tex?.dispose();this.tex=new T.CanvasTexture(this.c);this.tex.generateMipmaps=false;this.tex.minFilter=T.LinearFilter;this.tex.colorSpace=T.NoColorSpace;this.U.tText.value=this.tex}
    const fw=this.c.width/dpr,fh=this.c.height/dpr;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,fw,fh);x.font=`italic ${s}px ${FACE}`;x.fillStyle='#fff';x.textBaseline='alphabetic';x.textAlign='left';
    const ghost=!this.text&&this.hint,t=this.text||this.hint,L=[''],m=v=>x.measureText(v).width;
    for(const w of t.split(/(?<=\s)/)){if(m((L.at(-1)+w).trimEnd())>maxW&&L.at(-1))L.push('');let v=w;while(m(v.trimEnd())>maxW){let k=v.length-1;while(k>1&&m(v.slice(0,k))>maxW)k--;L[L.length-1]+=v.slice(0,k);L.push('');v=v.slice(k)}L[L.length-1]+=v}
    const keep=H<360?2:3,show=L.slice(-keep),more=L.length>keep,base=fh-s*.55;let cx=fw/2,wide=0;
    // older lines sink a little into the water
    show.forEach((v,i)=>{const w=m(v),X=(fw-w)/2,Y=base-(show.length-1-i)*lh;wide=Math.max(wide,w);const old=more&&i===0?.42:1;
      if(i===show.length-1&&this.grew&&!ghost&&now-this.at<.3){const k=clamp((now-this.at)/.26),e=1-(1-k)**3,g=[...v],tail=g.pop()||'',head=g.join('');x.globalAlpha=old;x.fillText(head,X,Y);x.globalAlpha=e;x.fillText(tail,X+m(head+tail)-m(tail),Y+(1-e)*s*.22)}
      else{x.globalAlpha=ghost?this.ga:old;x.fillText(v,X,Y)}cx=X+w});x.globalAlpha=1;this.tex.needsUpdate=true;
    this.s=s;this.fw=fw;this.fh=fh;this.cx=cx;this.base=base;this.width=m(show.at(-1));this.lines=L.length;this.wide=wide;this.block=(show.length-1)*lh+s*1.25;this.place();
  }
  place(){const {W,H,dpr,U,s,fw,fh}=this,by=Math.max(8,H*(W<600?.03:.035))+(H>innerHeight-2?this.inset*.8:0),bx=(W-fw)/2+this.shift;this.top=by+Math.max(this.block,s*1.9);
    U.uTextBox.value.set(bx*dpr,by*dpr,fw*dpr,fh*dpr);U.uTextW.value.set(this.text?fw/Math.max(130,this.wide+90):99,this.text?(this.block+6)/fh:1e-4);U.uCaret.value.set((bx+this.cx+(this.text||this.hint?3:0))*dpr,(by+fh-this.base-s*.2)*dpr,s*.98*dpr,dpr);
    const i=this.input.style,h=Math.max(60,this.top+6);i.top=this.off+H-h+'px';i.height=h+'px'}
  update(now,dt,o){
    if(this.dirty||now-this.at<.34&&this.grew){this.dirty=false;this.draw(now)}
    if(Math.abs(this.shift)>.05){this.shift*=Math.exp(-dt*16);if(Math.abs(this.shift)<.05)this.shift=0;this.place()}
    // nobody has written yet: the water tries out a word by itself, faintly, and lets it go
    if(o.empty&&!o.demo){this.hintT+=dt;const c=7.5,t=this.hintT-2.2;if(t>0){const k=(t/c|0)%HINT.length,u=t%c,w=HINT[k],n=Math.min(w.length,Math.ceil(u/.19)),h=w.slice(0,n),a=.42*clamp((4.6-u)/1.1);const g=a<=0?'':h;if(g!==this.hint||a<.42&&g){this.hint=g;this.ga=a;this.draw(now)}}}
    this.U.uCaretOn.value=o.dusk||o.done?0:o.calm?1:now-this.at<.5||(now*.95)%1<.55?(o.empty&&this.hint?.55:1):0;
  }
}
