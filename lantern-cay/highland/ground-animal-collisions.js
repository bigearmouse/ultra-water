import {highlandBed,highlandBlocked,hoofPadding} from './ground.js';

// Conservative footprints include the snout and tail even when the animal turns in place.
const bodies={Giraffe:{radius:1.85,height:5},Zebra:{radius:1.82,height:2.6},Bear:{radius:1.5,height:1.9},Deer:{radius:1.5,height:2.4},Wolf:{radius:1.55,height:2}};

export function groundAnimalCollisions(animals){
  let peers=[];
  function blocked(animal,x,y,z,from){
    const {radius,height}=bodies[animal.kind];
    if(highlandBlocked(x,z,y,radius,height,animal.safari?hoofPadding:undefined))return true;
    function overlaps(kind,pos){
      const other=bodies[kind];
      if(y>=pos.y+other.height||y+height<=pos.y)return false;
      const distance=(x-pos.x)**2+(z-pos.z)**2;
      if(distance>=(radius+other.radius)**2)return false;
      // Allow separating after a delayed network position arrives.
      return !from||distance<=(from.x-pos.x)**2+(from.z-pos.z)**2;
    }
    return animals.some(a=>a!==animal&&bodies[a.kind]&&overlaps(a.kind,a.model.position))||
      peers.some(p=>overlaps(p.kind,p));
  }
  function canMove(animal,x,y,z){
    const p=animal.model.position;
    const steps=Math.max(1,Math.ceil(Math.hypot(x-p.x,z-p.z)/.25));
    for(let i=1;i<=steps;i++){
      const t=i/steps;
      if(blocked(animal,p.x+(x-p.x)*t,p.y+(y-p.y)*t,p.z+(z-p.z)*t,p))return false;
    }
    return true;
  }
  function place(animal,x,z){
    for(let ring=0;ring<=18;ring++){
      const count=Math.max(1,ring*8);
      for(let i=0;i<count;i++){
        const angle=i*2*Math.PI/count,px=x+ring*Math.cos(angle),pz=z+ring*Math.sin(angle);
        const y=highlandBed(px,pz);
        if(y>.48&&!blocked(animal,px,y,pz)){
          animal.model.position.set(px,y,pz);
          return true;
        }
      }
    }
    return false;
  }
  function setPeers(players,self){
    peers=[];
    for(const {id,state} of players){
      if(id===self||state?.mode!=='animal'||!bodies[state.species])continue;
      const [x,y,z]=state.vehicle;peers.push({kind:state.species,x,y,z});
    }
  }
  return {canMove,place,setPeers};
}
