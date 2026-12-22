// What each visible character grows. A letter always gives the same family; which member of the
// family depends on how many of them the text already has and on the neighbours, so kin never repeat side by side.
import {hash,hex} from './util.js';
import {MODEL} from './models.js';
const H=(...a)=>a.map(hex);
export const PAL={FOL:H(0xe2553a,0xf0a22e,0xe98a4c,0xd9486a),ROSE:H(0xf0a0a0,0xe5798a,0xf7c0a8),GRASS:H(0xd9a640,0xc9b04c,0xe0904a),TEAL:H(0x2f7468,0x3f8a74,0x27616a),PETAL:H(0xe5483a,0xf2a02c,0xe86f8c,0xfff0dc),MOSS:H(0xa39a4c,0x8a9150,0xb8a254),FLAG:H(0xe2553a,0xf0a22e,0x2f7468)};
const KIND={a:'living',e:'living',i:'living',o:'living',u:'living',y:'living',c:'fire',l:'lamp',b:'wood',d:'wood',f:'wood',g:'wood',h:'wood',j:'wood',m:'wood',p:'wood',v:'living',w:'wood',z:'wood',k:'stone',n:'stone',q:'stone',r:'stone',s:'stone',t:'stone',x:'stone'};
const TINT={tree:'FOL',a1:'TEAL',a2:'FOL',poplar:'TEAL',i2:'TEAL',reeds:'GRASS',e1:'GRASS',flowers:'PETAL',o1:'PETAL',moss:'MOSS',bush:'ROSE',y1:'ROSE',flags:'FLAG',fence:'ROSE'};
// how far each throws its light at dusk; `fire` burns all day
const GLOW={tower:1.3,b1:1.2,c0:2.1,c1:2.1,dome:1.2,d1:1.2,g0:1.7,g1:1.6,hut:1.3,h1:1.2,h2:1.3,j0:1.7,j1:1.7,lamp:2.2,l1:2.4,l2:2.3,hook:2.2,house:1.6,m1:1.6,s1:1.7,t2:1.1,u1:1.1,w0:1.3,z0:1.5,z1:1.5,candles:1.7};
export const SMOKE={hut:[.16,.8,-.1],h1:[0,.76,0],h2:[-.02,.7,-.14],m1:[.05,1.1,-.08],c0:[0,.36,.05],c1:[.05,.46,.05],d1:[-.12,.42,0]};
const SHRINK={x:.95,g:.98,k:.95,t3:.95};
const MIRROR=new Set(['a1','a2','cairn','rocks','r1','r2','crags','k1','n1','p2','x1','j1','f1','f2','h2','m1','t3']); // may face any way without turning a door to the back

const seg=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
export const split=s=>seg?Array.from(seg.segment(s),x=>x.segment):[...s];

// Other scripts are heard, not skipped: each sign is matched to the letter that sounds like it.
const T=(chars,latin)=>{const a=[...chars],b=latin.split(' ');return a.map((c,i)=>[c,b[i]])};
const SOUND=new Map([
 ...T('अआइईउऊऋएऐओऔऑ','a a i i u u r e e o o o'),...T('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळक़ख़','k k g g n c c j j n t t d d n t t d d n p f b b m y r l v s s s h l q k'),
 ...T('ািীুূেৈোৌ','a i i u u e e o o'),...T('абвгдеёжзийклмнопрстуфхцчшщъыьэюяіїєґ','a b v g d e e z z i i k l m n o p r s t u f h c c s s t i t e u y i i e g'),
 ...T('αβγδεζηθικλμνξοπρστυφχψως','a v g d e z i t i k l m n x o p r s t u f h p o s'),...T('אבגדהוזחטיכלמנסעפצקרשתךםןףץ','a b g d h v z h t y k l m n s a p z q r s t k m n f z'),
 ...T('ابتثجحخدذرزسشصضطظعغفقكلمنهوي','a b t t j h k d d r z s s s d t z a g f q k l m n h w y'),...T('あいうえおアイウエオ','a i u e o a i u e o'),
 ...T('山木林森花草水川海火日月石田人家門船竹雨星光米茶','k a a a o e q q q c l l r f h m n j i u l l f y')]);
const VOWEL=new Map([...T('ािीुूृेैोौॉॅ','a i i u u u e e o o o a')]);
const BLOCK=[[0x3040,0x30ff,'aiueokgszjtdnhbpmyrw'],[0x4e00,0x9fff,'aoeiuyrskthmnbldq'],[0x0980,0x0dff,'kgcjtdnpbmyrlvsh']];
const MARK={red:'#',heart:/[\u2763\u2764\u{1F493}-\u{1F49F}\u{1F90D}-\u{1F90F}\u{1F9E1}\u{1FA75}-\u{1FA77}]/u,tree:/[\u{1F332}-\u{1F335}\u{1F384}]/u,flower:/[\u{1F337}-\u{1F33C}\u{1F490}\u{1F4AE}\u{1FAB7}\u{1FABB}]/u,home:/[\u{1F3D8}-\u{1F3DC}\u{1F3E0}-\u{1F3F0}\u26EA\u26FA]/u,fire:/[\u{1F525}\u{1F9E8}]/u,light:/[\u2600\u2B50\u2728\u{1F311}-\u{1F31F}\u{1F4A1}\u{1F56F}\u{1F3EE}\u{1FA94}]/u,sea:/[\u26F5\u{1F30A}\u{1F41F}-\u{1F421}\u{1F42C}\u{1F433}\u{1F40B}\u{1F6A2}-\u{1F6A5}\u26F4\u{1F3DD}]/u,shroom:/\u{1F344}/u,mount:/[\u{1F5FB}\u{1F3D4}\u26F0]/u,turtle:/\u{1F422}/u};
const EMOJI={tree:'a',flower:'o',home:'h',fire:'c',light:'l',sea:'j',shroom:'u',mount:'k'};
const seen=new Map();
function colourOf(g){ // the balloon takes the emoji's own colour
  if(seen.has(g))return seen.get(g);let r=hex(0xf0a22e);try{const c=document.createElement('canvas');c.width=c.height=20;const x=c.getContext('2d',{willReadFrequently:true});x.font='16px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';x.fillText(g,0,16);const d=x.getImageData(0,0,20,20).data;let n=0,a=[0,0,0];for(let i=0;i<d.length;i+=4){const m=Math.max(d[i],d[i+1],d[i+2]),l=Math.min(d[i],d[i+1],d[i+2]),w=d[i+3]/255*(.05+(m-l)/255);n+=w;for(let k=0;k<3;k++)a[k]+=d[i+k]/255*w}if(n>.5)r=a.map(v=>Math.min(.96,v/n*.92+.06))}catch{}
  seen.set(g,r);return r}
const digit=g=>{const c=g.codePointAt(0);for(const z of [48,0x966,0x9e6,0x660,0x6f0,0xff10,0xe50])if(c>=z&&c<z+10)return c-z;return -1};
export const isSpace=g=>/^\s+$/.test(g);
export const isStop=g=>/^[.\u0964\u0965\u3002\u06d4\uff0e\u2026]$/.test(g);
export const isAsk=g=>/^[?\u061f\uff1f]$/.test(g);
export const isBang=g=>/^[!\uff01\u00a1]$/.test(g);
function sound(g){
  const b=g.normalize('NFD')[0],l=b.toLowerCase();if(l>='a'&&l<='z')return l;
  const s=SOUND.get(l)||SOUND.get(g);if(s)return s;
  const special={'ø':'o','ß':'s','ł':'l','đ':'d','ð':'d','þ':'t','æ':'a','œ':'o','ı':'i'}[l];if(special)return special;
  const c=l.codePointAt(0);
  if(c>=0xac00&&c<=0xd7a3)return 'kkndtrmbpssajjccktph'[((c-0xac00)/588|0)];
  if(c>=0x1100&&c<=0x1112)return 'kkndtrmbpssajjccktph'[c-0x1100];
  for(const [a,z,set] of BLOCK)if(c>=a&&c<=z)return set[hash(c)%set.length];
  if(/\p{L}/u.test(l))return 'aeioukstnrlhmdbgcpfv'[hash(c)%20];
  return null}
// ctx: {nth: how many of this family came before, prev, prev2: models just before, first: opens a word}
export function grow(g,ctx={}){
  const n=digit(g);if(n>=0)return{m:'candles',v:n+1,kind:'lamp',glow:GLOW.candles*(.7+.05*n),always:0,size:1};
  if(isStop(g))return{m:'stoplamp',v:1,kind:'lamp',glow:2.5,always:1,size:.6};
  if(isBang(g))return{m:'perch',v:1,kind:'stone',size:.7};
  let fam=null,tint=null,heart=false;
  if(/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g)){
    if(MARK.heart.test(g))return{m:'heart',v:1,kind:'living',tint:colourOf(g),size:.95};
    if(MARK.turtle.test(g))return{m:'turtle',v:1,kind:'living',size:.7,s:1.5};
    for(const k in EMOJI)if(MARK[k].test(g)){fam=EMOJI[k];break}
    if(!fam)return{m:'balloon',v:1,kind:'living',tint:colourOf(g),size:.95};
  }else fam=sound(g);
  if(!fam){const m=/[,\u060c\u3001;:]/.test(g)?'turtle':/[-\u2010-\u2015_~+=/\\|]/.test(g)?'log':'shell';return{m,v:1,kind:m==='log'?'wood':'stone',size:.55,s:1.15}}
  const set=MODEL[fam],h=hash(fam.charCodeAt(0),71)%set.length;let k=(h+(ctx.nth||0))%set.length;
  if(ctx.prev&&set[k]===ctx.prev&&set.length>1)k=(k+1)%set.length;
  const m=set[k],big=/^\p{Lu}/u.test(g)&&g.toLowerCase()!==g;
  // Devanagari and its cousins carry the vowel on the consonant: the building gets the vowel's plant beside it
  let mate=null;for(const c of [...g].slice(1)){if(VOWEL.has(c))mate=VOWEL.get(c)}
  const accent=!mate&&/\p{M}/u.test(g.normalize('NFD').slice(1));
  return{fam,m,v:1,variant:k,kind:KIND[fam],tints:TINT[m]?PAL[TINT[m]]:null,tint,glow:GLOW[m],always:fam==='c',size:1,s:SHRINK[m]||1,big,mate:mate?MODEL[mate][hash(g.codePointAt(0))%MODEL[mate].length]:null,mateTint:mate&&TINT[MODEL[mate][hash(g.codePointAt(0))%MODEL[mate].length]],accent,spin:MIRROR.has(m)||KIND[fam]==='living'&&!['flowers','o2','moss','u1','v0','v1','fence'].includes(m)};
}
