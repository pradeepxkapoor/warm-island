export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const hash=(...a)=>{let h=2166136261;for(const x of a){h^=x|0;h=Math.imul(h,16777619);h^=h>>>13}return h>>>0};
export const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
export const mix=(a,b,t)=>a+(b-a)*t;
export const mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const ramp=(t,a,b)=>smooth((t-a)/(b-a));
export const bell=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
export const turn=d=>((d+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
// The sea's shape at a point: the same sums as swell() and surge() in shaders.js. Returns height and slopes.
const WV=[[.454,.891,.70,.55,1.18],[.829,.559,1.15,.85,1.52],[-.191,.982,1.90,.45,1.95],[.940,.342,2.75,.28,2.35],[.122,.993,3.9,.18,2.79],[.985,-.174,5.6,.10,3.35],[.53,.848,8.1,.055,4.02]],out=[0,0,0];
export function sea(U,x,z,open=1){
  const w=U.uWave.value,a=w.x*open,b=U.uBulge.value;let h=0,gx=0,gz=0;
  for(const [dx,dz,k,A,s] of WV){const f=(dx*x+dz*z)*k-w.z*s,e=Math.sin(f)*.5+.5,g=3.3*e*e*Math.cos(f)*k*a*A;h+=a*A*(e*e*e*2.2-.6875);gx+=dx*g;gz+=dz*g}
  for(const s of U.uSurge.value){const t=w.w-s.z;if(!s.w||t<0||t>9)continue;const dx=x-s.x,dz=z-s.y,r=Math.hypot(dx,dz)+1e-3,q=r-.3-1.75*t,E=s.w*Math.exp(-q*q*1.9-t*.3)*smooth(t/.35),C=Math.cos(q*2.7),S=Math.sin(q*2.7),g=E*(-3.8*q*C-2.7*S)/r;h+=E*C;gx+=dx*g;gz+=dz*g}
  if(b.w){const dx=(x-b.x)/b.z,dz=(z-b.y)/b.z,g=b.w*Math.exp(-dx*dx-dz*dz);h+=g;gx-=2*dx*g/b.z;gz-=2*dz*g/b.z}
  out[0]=h;out[1]=gx;out[2]=gz;return out}
