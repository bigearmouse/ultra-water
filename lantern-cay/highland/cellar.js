import {keep} from './ground.js';
import {world} from '../world-seed.js';

export const depth=keep.y-5;
export function below(p){
  return p.y<depth+1.8&&Math.abs(p.x-keep.x)<9&&Math.abs(p.z-keep.z)<6;
}
export const secrets=[
  {x:-6,label:'Pull the golden book',open:false,slide:0},
  {x:6,label:'Turn the moon seal',open:false,slide:0}
];
export const relics=[
  {x:-7,z:4,name:'Amber compass',color:0xffb53a},
  {x:1.8,z:4.9,name:'Ruby key',color:0xff3756},
  {x:7,z:4,name:'Moon pearl',color:0x81ebff}
];
const save='cay-castle-v1/'+world.code;
for(const r of relics)r.found=globalThis.localStorage?.getItem(save+'/'+r.name)==='1';
export const walls=[
  [0,-6,18,.3],[0,6,18,.3],[-9,0,.3,12],[9,0,.3,12],
  [-2,0,1.9,.35],[2,0,1.9,.35],
  ...[-1,1].flatMap(s=>[[3*s,2,.34,8],[3*s,-5,.34,2],
    [4*s,0,2,.35],[8*s,0,2,.35]])
];
export const bars=[[-1.7,2,2.6,.12],[2.6,2,.8,.12]];
const inside=(x,z,[a,b,w,d])=>Math.abs(x-a)<w/2+.22&&Math.abs(z-b)<d/2+.22;
export function cellarBlocked(x,z){
  x-=keep.x;z-=keep.z;
  return Math.abs(x)>8.6||Math.abs(z)>5.6||walls.some(w=>inside(x,z,w))||bars.some(w=>inside(x,z,w))||
    secrets.some(s=>s.slide<.97&&inside(x,z,[s.x,0,2,.74]))||
    relics.some(r=>inside(x,z,[r.x,r.z,1,.65]))||
    (Math.abs(x)>3.3&&z< -5.05)||inside(x,z,[0,-5.4,1.9,1]);
}
let notice='',until=0;
export function cellarAction(p){
  const x=p.x-keep.x,z=p.z-keep.z;
  const near=(a,b,r)=>Math.hypot(x-a,z-b)<r;
  if(!below(p))return Math.abs(p.y-keep.y)<.45&&near(0,-7.1,2.1)?{label:'Descend beneath the throne',enter:true}:null;
  if(near(0,-5.4,2.32))return {label:'Return to great hall',exit:true};
  for(const s of secrets)if(!s.open&&near(s.x,0,1.85))return {label:s.label,panel:s};
  for(const r of relics)if(!r.found&&near(r.x,r.z,1.75))return {label:'Open treasure chest',relic:r};
}
export function useCellar(action,p){
  if(action.enter)p.set(keep.x,depth,keep.z-3);
  if(action.exit)p.set(keep.x,keep.y+.12,keep.z-5.65);
  if(action.panel)action.panel.open=true;
  if(action.relic){
    const r=action.relic;
    r.found=true;
    globalThis.localStorage?.setItem(save+'/'+r.name,'1');
    notice='Found '+r.name;until=performance.now()+3600;
  }
}
export function cellarStatus(p){
  const x=p.x-keep.x,z=p.z-keep.z;
  const room=z<0?(x< -3?'Royal library':x>3?'Moon chapel':'Lower keep'):(x< -3?'Hidden archive':x>3?'Pearl vault':'Dungeon');
  return (performance.now()<until?notice:room)+' · '+relics.filter(r=>r.found).length+'/3 treasures';
}
