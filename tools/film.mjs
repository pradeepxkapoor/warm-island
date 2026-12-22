// npm run film [seconds] : draws the built page frame by frame on a virtual 60fps clock -> out/warm-island.mp4 (1080p)
// Run `npm run build` first and keep `npm start` running. Uses score/master.wav if it exists, otherwise the page's own sound.
// Needs Chrome, and ffmpeg on the PATH (or FFMPEG=/path/to/ffmpeg).
import {chromium} from 'playwright-core';import {spawn} from 'node:child_process';import {writeFileSync,existsSync,mkdirSync} from 'node:fs';
const len=+(process.argv[2]||45),N=Math.round(len*60),SCORE='score/master.wav',A=!existsSync(SCORE);mkdirSync('out',{recursive:true});
const FF=process.env.FFMPEG||'ffmpeg';
const b=await chromium.launch({channel:'chrome',args:['--ignore-gpu-blocklist','--force_high_performance_gpu']});
const p=await b.newPage({viewport:{width:1920,height:1080}});const e=[];p.on('pageerror',x=>e.push(x.message));p.on('console',m=>m.type()==='error'&&e.push(m.text().slice(0,300)));
await p.addInitScript(secs=>{let t=0,q=[],id=0;const real=window.requestAnimationFrame.bind(window);performance.now=()=>t;window.requestAnimationFrame=f=>{q.push([++id,f]);return id};window.cancelAnimationFrame=i=>{q=q.filter(x=>x[0]!==i)};window.__pump=()=>new Promise(k=>{t+=1000/60;const r=q;q=[];for(const x of r)x[1](t);real(()=>k(r.length))});
  // the page's own sound engine, on a context that follows the film clock and is rendered at the end
  const O=window.OfflineAudioContext;window.AudioContext=function(){const c=new O(2,Math.round(secs*48000),48000),t0=t;Object.defineProperty(c,'currentTime',{get:()=>Math.max(0,(t-t0)/1000)});Object.defineProperty(c,'state',{get:()=>'running'});c.resume=c.suspend=async()=>{};window.__ac=c;window.__cues=[];return c};
},+len);
await p.goto(`http://localhost:${process.env.PORT||4177}/dist/?demo=1`);await p.waitForFunction(()=>document.readyState==='complete');await p.waitForTimeout(3000);for(let i=0;i<4;i++)await p.evaluate(()=>__pump());await p.waitForTimeout(1500);
await p.evaluate(()=>document.querySelector('input,textarea').dispatchEvent(new KeyboardEvent('keydown',{key:'Shift',bubbles:true})));
console.log('sound on',await p.evaluate(()=>!!window.__ac),'canvas',await p.evaluate(()=>[...document.querySelectorAll('canvas')].map(c=>c.width+'x'+c.height).join(' ')));
const cdp=await p.context().newCDPSession(p);const f=spawn(FF,['-v','error','-y','-f','image2pipe','-framerate','60','-c:v','mjpeg','-i','-','-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int','-c:v','libx264','-preset','slow','-crf','14','-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','out/picture.mp4'],{stdio:['pipe','inherit','inherit']});
const t0=Date.now();
for(let i=0;i<N;i++){await p.evaluate(()=>__pump());{const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:100});if(!f.stdin.write(Buffer.from(data,'base64')))await new Promise(k=>f.stdin.once('drain',k))}}
f.stdin.end();const code=await new Promise(k=>f.on('close',k));
if(A){const w=await p.evaluate(async()=>{const r=await __ac.startRendering(),L=r.getChannelData(0),R=r.getChannelData(1),x=new Float32Array(L.length*2);for(let i=0;i<L.length;i++){x[2*i]=L[i];x[2*i+1]=R[i]}const u=new Uint8Array(x.buffer);let o='';for(let i=0;i<u.length;i+=32768)o+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(o)});writeFileSync('out/page.f32',Buffer.from(w,'base64'))}
const snd=A?['-f','f32le','-ar','48000','-ac','2','-i','out/page.f32','-af','volume=7dB,alimiter=limit=0.8:level=disabled']:['-i',SCORE];await new Promise(k=>spawn(FF,['-v','error','-y','-i','out/picture.mp4',...snd,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','320k','-t',String(len),'-movflags','+faststart','out/warm-island.mp4'],{stdio:'inherit'}).on('close',k));
console.log('out/warm-island.mp4',N,'frames',((Date.now()-t0)/N).toFixed(0)+'ms each','ffmpeg',code,'errors',JSON.stringify(e));await b.close()
