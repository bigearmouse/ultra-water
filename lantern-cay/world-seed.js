// One immutable layout per seed. Separate streams keep cosmetic changes from moving loot.
export const themes={T:'Tropical Paradise',P:'Pirate Kingdom',F:'Frozen Frontier',W:'Wild Archipelago'};
export function normalize(value){
  const code=String(value??'').trim().toUpperCase();
  return /^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(code)?code:'';
}
export function hash(code){
  let n=2166136261;
  for(const ch of code)n=Math.imul(n^ch.charCodeAt(0),16777619);
  return n>>>0;
}
export function stream(code,part){
  let n=hash(code+'/'+part);
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
export function generate(code){
  const classic=code==='CLASSIC',r=stream(code,'layout'),pick=a=>a[Math.floor(r()*a.length)];
  const theme=classic?'C':(code[1]==='-'&&Object.hasOwn(themes,code[0])?code[0]:pick(Object.keys(themes)));
  const sites=[[-6,-40],[-9,-51],[-19,18],[6,31],[-20,-60],[-52,-12],[5,-56]];
  const [cx,cz]=classic?sites[0]:pick(sites);
  const x=classic?cx:cx+Math.round(r()*4-2),z=classic?cz:cz+Math.round(r()*4-2);
  const atmosphere=stream(code,'weather');
  const weather=classic?'Clear':theme==='F'?'Snow':atmosphere()<.42?'Showers':'Clear';
  const relics=['Sun compass','Pearl crown','Jade idol','Ruby seal','Star sapphire','Amber spyglass','Siren harp','Moon pendant','Coral key','Silver astrolabe','Opal goblet','Gilded sextant','Emerald mask','Ivory dice'];
  const finds=[[0,2],[-7,-3],[6,-6],[7,4],[-5,7]].map(([a,b],i)=>{
    if(classic)return [relics[i],a,b];
    const name=relics.splice(Math.floor(r()*relics.length),1)[0];
    if(!i)return [name,r()-.5,1+2*r()];
    const angle=Math.atan2(b,a)+(r()-.5)*.48,radius=6.4+1.25*r();
    return [name,Math.cos(angle)*radius,Math.sin(angle)*radius];
  });
  const palette=classic?[0x41efff,0xffaa25,0xff668d]:Array.from({length:3},(_,i)=>pick([[0x42f4e4,0x68bcff,0xb3ff73],[0xffad23,0xff6944,0xffe748],[0xff68c9,0xc095ff,0xff9281]][i]));
  return {code,classic,theme,weather,title:classic?'Classic World':themes[theme],x,z,finds,palette,
    key:classic?'wonder-cay:starfall':'wonder-cay:'+code+':chest:',
    animals:classic?36:27+Math.floor(r()*13)+(theme==='W'?10:0),
    fish:classic?84:54+3*Math.floor(r()*13)+(theme==='T'?24:0),
    wind:classic?1.78:r()*Math.PI*2,day:classic?0:theme==='P'?1:r()<.25?1:0,
    mist:classic?.005:theme==='F'?.009:.0035+r()*.003,
    peak:classic?1:theme==='F'?1.42:.78+r()*.47,phase:r()*6.28};
}
export function worldIslands(layout,base){
  if(layout.classic)return base;
  const r=stream(layout.code,'islands');
  const result=base.map((a,i)=>{
    if(i<2||i===3)return a;
    return {...a,x:a.x+Math.round(r()*6-3),z:a.z+Math.round(r()*6-3),rx:a.rx*(.72+r()*.36),rz:a.rz*(.7+r()*.4),h:a.h*(.64+r()*.96)};
  });
  // Southern archipelago stays outside the race circuits and starting lanes.
  const count=layout.theme==='W'?8:3+Math.floor(r()*3);
  for(let i=0;i<100&&result.length<base.length+count;i++){
    const a={x:-103+r()*120,z:22+r()*69,rx:5+r()*9,rz:5+r()*8,h:1.6+r()*6};
    const radius=Math.max(a.rx,a.rz);
    if(Math.hypot(a.x-layout.x,a.z-layout.z)<radius+19||result.some(b=>Math.hypot(a.x-b.x,a.z-b.z)<radius+Math.max(b.rx,b.rz)+6))continue;
    result.push(a);
  }
  return result;
}
export function mountainY(x,z,y,layout){
  if(layout.classic||y<12)return y;
  return y+(y-12)*(layout.peak-1+.13*Math.sin(x*.21+layout.phase)*Math.cos(z*.23));
}
const query=typeof window==='undefined'?null:new URLSearchParams(location.search);
const last=query?.has('desktop')?localStorage.getItem('cay-last-world'):null;
export const world=generate(normalize(query?.get('world'))||normalize(last)||'CLASSIC');
if(query?.has('desktop'))localStorage.setItem('cay-last-world',world.code);
