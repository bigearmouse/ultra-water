import heights from './assets/heights.json' with {type:'json'};
import castle from './assets/castle.json' with {type:'json'};

export const island={x:131,z:-8,rx:78,rz:64};
export const airfield={x:83,y:2.4,z:-8};
export const keep={x:135,y:7,z:15};
export const beach={x:53,z:-8};
export const fruitTree={x:106,z:-23};
export const gate={open:false};
const trunks=new Map();
const trailObstacles=[];
export function registerTrailObstacle(x,y,z,width,depth,height,heading){
  trailObstacles.push({x,z,width,depth,top:y+height,c:Math.cos(heading),s:Math.sin(heading)});
}
export function trailObstacleTop(x,z,padding=.13){
  let top=-Infinity;
  for(const o of trailObstacles){
    const dx=x-o.x,dz=z-o.z;
    if(Math.abs(dx*o.c-dz*o.s)<o.width/2+padding&&Math.abs(dx*o.s+dz*o.c)<o.depth/2+padding)top=Math.max(top,o.top);
  }
  return top;
}
export function registerTree(x,z,r,height,perch=false){
  const key=Math.floor(x/3)+','+Math.floor(z/3);
  if(!trunks.has(key))trunks.set(key,[]);
  const tree={x,z,r,height,perch};
  trunks.get(key).push(tree);
  return tree;
}
export function nearestTree(x,z,radius){
  let found=null,best=radius;
  for(let i=Math.floor((x-radius)/3);i<=Math.floor((x+radius)/3);i++){
    for(let j=Math.floor((z-radius)/3);j<=Math.floor((z+radius)/3);j++){
      for(const tree of trunks.get(i+','+j)??[]){
        const distance=Math.hypot(x-tree.x,z-tree.z);
        if(distance<best){found=tree;best=distance;}
      }
    }
  }
  return found;
}
function hitsTree(x,z,feet,radius){
  const reach=1.65+radius;
  for(let i=Math.floor((x-reach)/3);i<=Math.floor((x+reach)/3);i++){
    for(let j=Math.floor((z-reach)/3);j<=Math.floor((z+reach)/3);j++){
      if(trunks.get(i+','+j)?.some(({x:tx,z:tz,r,height})=>Math.hypot(x-tx,z-tz)<r+radius&&feet<highlandBed(tx,tz)+height))return true;
    }
  }
  return false;
}
export function highlandBed(x,z){
  const u=x-island.x+96,v=z-island.z+80;
  if(u<0||v<0||u>=192||v>=160)return -Infinity;
  const i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j;
  const a=heights[j][i],b=heights[j][i+1],c=heights[j+1][i],d=heights[j+1][i+1];
  return .01*(s+t<=1?a+(b-a)*s+(c-a)*t:d+(c-d)*(1-s)+(b-d)*(1-t));
}

export function castleFloor(x,z,feet){
  x-=keep.x;z-=keep.z;
  let y=-Infinity;
  if(Math.abs(x)>13||Math.abs(z)>13)return y;
  for(const [cx,top,cz,w,d] of castle.floors){
    if(Math.abs(x-cx)<=w/2&&Math.abs(z-cz)<=d/2&&feet>=keep.y+top-.45)y=Math.max(y,top);
  }
  for(const [cx,start,w,length,base,rise] of castle.stairs){
    const t=(start-z)/length;
    if(Math.abs(x-cx)<=w/2&&t>=0&&t<=1&&feet>=keep.y+base+t*rise-.48)y=Math.max(y,base+Math.ceil(t*20)*rise/20);
  }
  return keep.y+y;
}

export function highlandBlocked(x,z,feet,pad=0,height=1.45){
  if(feet<trailObstacleTop(x,z,.13+pad)-.025)return true;
  if(x>48&&hitsTree(x,z,feet,.14+pad))return true;
  if(Math.abs(x-airfield.x-6.8)<1.4+pad&&Math.abs(z-airfield.z+4)<1.4+pad)return true;
  const hx=x-airfield.x,hz=z-airfield.z;
  if(hz>8.8-pad&&hz<15.2+pad&&(Math.abs(hx-4.1)<.4+pad||Math.abs(hx-9.3)<.4+pad||hz>14.6-pad&&hx>4-pad&&hx<9.4+pad))return true;
  x-=keep.x;z-=keep.z;
  if(Math.abs(x)>13+pad||Math.abs(z)>13+pad)return false;
  if(Math.abs(x)<2+pad&&Math.abs(z-9)<.35+pad&&!gate.open&&feet<keep.y+3.4)return true;
  if(gate.open&&Math.abs(x+1.95)<.24+pad&&z>=9-pad&&z<=12.9+pad&&feet<keep.y+3.2)return true;
  for(const [cx,start,w,length,base,rise] of castle.stairs){
    const t=(start-z)/length;
    if(Math.abs(x-cx)<w/2+pad&&t>=0&&t<=1&&feet+height>keep.y+base&&feet<keep.y+base+t*rise-.48)return true;
  }
  return castle.walls.some(([cx,base,cz,w,h,d])=>feet+height>keep.y+base&&feet<keep.y+base+h-.22&&Math.abs(x-cx)<w/2+.18+pad&&Math.abs(z-cz)<d/2+.18+pad);
}
