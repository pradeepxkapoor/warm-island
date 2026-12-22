// A keepsake: the finished place on paper, with its sentence written under it.
import {rng} from './util.js';
export async function postcard({snap,text}){
  const W=1800,H=1320,P=66,ph=920,pw=W-P*2,shot=snap(pw,ph),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),R=rng(9);
  x.fillStyle='#f8ecda';x.fillRect(0,0,W,H);
  for(let i=0;i<5200;i++){x.fillStyle=`rgba(${R()<.5?'120,80,70':'255,255,255'},${.03+R()*.05})`;x.fillRect(R()*W,R()*H,1+R()*16,1)}
  // the picture stops in a brushed edge, not a ruled one
  x.save();x.beginPath();const e=(n,f)=>{for(let i=0;i<=n;i++)f(i/n,(R()-.5)*5)};e(90,(t,j)=>x.lineTo(P+pw*t,P+j));e(60,(t,j)=>x.lineTo(P+pw+j,P+ph*t));e(90,(t,j)=>x.lineTo(P+pw*(1-t),P+ph+j));e(60,(t,j)=>x.lineTo(P+j,P+ph*(1-t)));x.closePath();x.clip();x.drawImage(shot,P,P,pw,ph);x.restore();
  const say=text.trim(),face='"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua","Nirmala UI","Kohinoor Devanagari",Georgia,serif',room=H-P*2-ph-10;let s=66,L;
  for(;s>20;s-=2){x.font=`italic ${s}px ${face}`;L=[''];for(const w of say.split(/(?<=\s)/)){if(x.measureText((L.at(-1)+w).trimEnd()).width>pw*.9&&L.at(-1))L.push('');L[L.length-1]+=w}if(L.length*s*1.3<=room&&L.every(l=>x.measureText(l.trimEnd()).width<=pw*.96))break}
  x.fillStyle='#4b2f42';x.textAlign='center';x.textBaseline='middle';const y0=P+ph+(H-P-ph)/2-6-(L.length-1)*s*.65;L.forEach((l,i)=>x.fillText(l.trimEnd(),W/2,y0+i*s*1.3));
  const blob=await new Promise(r=>c.toBlob(r,'image/png')),name=(say.normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,40)||'island').toLowerCase()+'.png',file=new File([blob],name,{type:'image/png'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return true}catch(e){if(e.name==='AbortError')return false}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);return true}
