// The hour and the weather, as one table of colours. The page and the film only turn five dials; everything that is painted reads the mix.
import {mix,clamp,smooth} from './util.js';
const M={
 day:{shM:[.52,.42,.64],shA:[.04,.02,.08],haM:[.83,.72,.79],haA:[.02,.006,.035],liM:[1.07,1.03,.95],topM:[1.11,1.1,1.0],skyZ:[.09,.36,.70],skyM:[.33,.70,.88],skyH:[1.,.87,.70],sunC:[.95,.78,.50],clL:[1.,.965,.90],clD:[.55,.65,.85],
  w0:[.010,.215,.36],w1:[.025,.40,.50],w2:[.13,.66,.64],w3:[.46,.79,.71],w4:[.99,.955,.89],fog:[.80,.84,.80],fogS:[1.,.90,.72],k:[.0,.55,1.4,.75]}, // k: fog, clouds ...
 dawn:{shM:[.52,.42,.62],shA:[.09,.05,.10],haM:[.84,.70,.76],haA:[.05,.02,.05],liM:[1.10,.98,.86],topM:[1.16,1.04,.90],skyZ:[.30,.42,.74],skyM:[.95,.60,.64],skyH:[1.,.82,.54],sunC:[1.,.66,.36],clL:[1.,.86,.70],clD:[.70,.48,.70],
  w0:[.19,.36,.46],w1:[.28,.46,.53],w2:[.42,.62,.62],w3:[.64,.78,.70],w4:[1.,.93,.84],fog:[.95,.78,.70],fogS:[1.,.84,.60],k:[0,0,0,0]},
 gold:{shM:[.50,.36,.56],shA:[.07,.025,.09],haM:[.86,.66,.66],haA:[.05,.015,.03],liM:[1.16,.98,.74],topM:[1.24,1.05,.76],skyZ:[.23,.27,.62],skyM:[.95,.45,.47],skyH:[1.,.74,.32],sunC:[1.,.60,.24],clL:[1.,.78,.48],clD:[.56,.32,.58],
  w0:[.15,.23,.41],w1:[.30,.33,.50],w2:[.55,.52,.57],w3:[.82,.71,.58],w4:[1.,.92,.78],fog:[.96,.66,.48],fogS:[1.,.78,.42],k:[0,0,0,0]},
 storm:{shM:[.34,.36,.48],shA:[.03,.04,.07],haM:[.48,.50,.60],haA:[.03,.045,.07],liM:[.66,.68,.74],topM:[.74,.76,.80],skyZ:[.11,.15,.25],skyM:[.22,.30,.40],skyH:[.50,.56,.54],sunC:[.10,.10,.10],clL:[.46,.50,.54],clD:[.22,.26,.33],
  w0:[.045,.125,.18],w1:[.08,.20,.25],w2:[.17,.35,.38],w3:[.32,.48,.48],w4:[.80,.86,.86],fog:[.34,.40,.45],fogS:[.44,.49,.52],k:[0,0,0,0]},
 night:{shM:[.20,.20,.38],shA:[.02,.025,.075],haM:[.31,.28,.47],haA:[.02,.03,.075],liM:[.50,.42,.58],topM:[.60,.52,.68],skyZ:[.022,.045,.17],skyM:[.06,.13,.33],skyH:[.24,.27,.50],sunC:[.30,.30,.36],clL:[.30,.29,.44],clD:[.12,.13,.26],
  w0:[.018,.05,.125],w1:[.035,.09,.19],w2:[.07,.17,.28],w3:[.14,.28,.37],w4:[.56,.60,.70],fog:[.15,.16,.30],fogS:[.26,.24,.38],k:[0,0,0,0]}};
const cur=JSON.parse(JSON.stringify(M.day)),KEYS=Object.keys(cur).filter(k=>k!=='k');
export const MOOD=M;
export function paintMood(U,d){ // d: dawn gold storm night, each 0..1
  for(const k of KEYS){const o=cur[k],a=M.day[k];for(let i=0;i<3;i++){let v=a[i];v=mix(v,M.dawn[k][i],d.dawn);v=mix(v,M.gold[k][i],d.gold);v=mix(v,M.storm[k][i],d.storm*(1-.45*d.night));v=mix(v,M.night[k][i],d.night*(1-.25*d.storm));o[i]=v}}
  const s=(n,k)=>U[n].value.fromArray(cur[k]);s('uShM','shM');s('uShA','shA');s('uHaM','haM');s('uHaA','haA');s('uLiM','liM');s('uTopM','topM');s('uSkyZ','skyZ');s('uSkyM','skyM');s('uSkyH','skyH');s('uSunC','sunC');s('uCloudL','clL');s('uCloudD','clD');s('uFogC','fog');s('uFogS','fogS');
  for(let i=0;i<5;i++)U.uWc.value[i].fromArray(cur['w'+i]);
}
export {clamp,smooth};
