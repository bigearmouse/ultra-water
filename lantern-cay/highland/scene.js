import * as T from 'three';
import {animateWolf} from './wolf-gait.js';
import {coatMaterial} from './coat-material.js';
import {DRACOLoader,DRACO_GLTF_CONFIG} from 'three/addons/loaders/DRACOLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import terrain from './assets/terrain.glb?url';
import landmarks from './assets/landmarks.glb?url';
import vehicles from './assets/vehicles.glb?url';
import flora from './assets/flora.glb?url';
import fauna from './assets/fauna.glb?url';
import {airfield,beach,gate,highlandBed,island,keep,registerTree,nearestTree,highlandBlocked,registerTrailObstacle} from './ground.js';

const loader=new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG).setWorkerLimit(2));
export function makeHighland(scene){
  const plane=new T.Group(),board=new T.Group(),suit=new T.Group();
  suit.visible=false;
  plane.rotation.order='YXZ';plane.position.set(airfield.x,airfield.y+.09,airfield.z+14);
  board.position.set(beach.x,Math.max(.06,highlandBed(beach.x,beach.z)),beach.z);
  scene.add(plane,board,suit);
  let seed=8217,door,started=false,ready=false;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const critters=[],trees=[],eagles=[],nests=[],flowers=[],nodes={};
  function levels(source,name,distance){
    const lod=new T.LOD();
    lod.addLevel(source.getObjectByName(name).clone(),0);
    lod.addLevel(source.getObjectByName(name+'Low').clone(),distance,.1);
    return lod;
  }
  function put(source,name,x,y,z){
    const model=levels(source,name,74);scene.add(model);model.position.set(x,y,z);return model;
  }
  function grow(source){
    const temp=new T.Object3D();
    const foliageMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const patches=new Map();
    for(let i=0;i<5200;i++){
      const x=i===0?106:island.x-75+random()*150,z=i===0?-23:island.z-60+random()*120,y=highlandBed(x,z);
      if(y<2.7||y>18||Math.abs(x-airfield.x-2)<13&&Math.abs(z-airfield.z)<28||Math.abs(x-keep.x)<16&&Math.abs(z-keep.z)<15)continue;
      const forest=z<island.z+2&&x<island.x+10||x>island.x+28&&z>island.z+8;
      const tree=forest&&i%3===0&&(i===0||Math.hypot(x-110,z+23)>3.1)&&!(x>120&&x<132&&z< -25&&z> -39)&&!nearestTree(x,z,4.2),kind=tree?'Baobab':(i%3?'Grass':'Flowers');
      const cx=Math.floor(x/24)*24+12,cz=Math.floor(z/24)*24+12,key=[cx,cz,kind].join('/');
      if(!patches.has(key))patches.set(key,{cx,cz,kind,matrices:[]});
      temp.position.set(x-cx,y-.02,z-cz);temp.rotation.y=random()*6.28;temp.scale.setScalar(.68+random()*.76);temp.updateMatrix();
      patches.get(key).matrices.push(temp.matrix.clone());
      if(tree){
        trees.push([x,z]);
        const size=temp.scale.x,top=5.98*size;
        registerTree(x,z,1.02*size,top,true);
        if(nests.length<5&&nests.every(n=>Math.hypot(n.x-x,n.z-z)>24)){
          const nest=source.getObjectByName('EagleNest').clone();
          nest.position.set(x,y+top-.14,z);nest.rotation.y=temp.rotation.y;
          nest.scale.setScalar(Math.max(.89,size*.83));scene.add(nest);
          nests.push({x,y:y+top+.09,z,heading:temp.rotation.y,treeSize:size});
        }
      }
    }
    for(const {cx,cz,kind,matrices} of patches.values()){
      const lod=new T.LOD();lod.position.set(cx,0,cz);
      for(let l=0;l<2;l++){
        const src=source.getObjectByName(kind+l);
        const step=l&&kind!=='Baobab'?5:1;
        const mesh=new T.InstancedMesh(src.geometry,foliageMaterial,Math.ceil(matrices.length/step));
        for(let i=0;i<matrices.length;i+=step)mesh.setMatrixAt(i/step,matrices[i]);
        mesh.computeBoundingSphere();lod.addLevel(mesh,l*(kind==='Baobab'?39:24));
      }
      lod.addLevel(new T.Group(),kind==='Baobab'?192:83);scene.add(lod);
    }
  }
  const animalTypes=new Map();
  function populate(source){
    const coat=coatMaterial(source.getObjectByName('WolfBody').material);
    for(const kind of ['Deer','Wolf','Bear']){
      source.getObjectByName(kind).traverse(part=>{if(part.isMesh)part.material=coat;});
    }
    for(const kind of ['Deer','Wolf','Bear','Eagle'])animalTypes.set(kind,levels(source,kind,37));
    for(const nest of nests){
      const model=animalTypes.get('Eagle').clone();
      model.position.set(nest.x+.54,nest.y,nest.z);model.rotation.y=nest.heading;scene.add(model);
      const limbs=model.levels[0].object.children.filter(c=>c.name.includes('Limb'));
      eagles.push({model,limbs,kind:'Eagle',bird:true,nest,phase:0,returning:0,grounded:true});
    }
    for(let i=0;i<36;i++){
      const kind=['Deer','Wolf','Bear','Gull'][i%4],bird=kind==='Gull';
      const home=trees[Math.floor(random()*trees.length)];
      if(!home)continue;
      const model=levels(source,kind,37);
      const x=i===0?109:i===1?119:home[0]+1.7,z=i===0?-20.4:i===1?-23:home[1]+.62;model.position.set(x,highlandBed(x,z)+(bird?6:0),z);scene.add(model);
      const limbs=model.levels[0].object.children.filter(c=>c.name.includes('Limb'));
      critters.push({model,limbs,bird,kind,x,z,angle:random()*6.28,timer:random()*5,state:'idle',phase:random()*6});
    }
  }
  function growForage(source){
    const locations=[[111.42,-23.63]];
    for(let i=0;i<120&&locations.length<29;i++){
      const x=93+random()*86,z=-39+random()*71,y=highlandBed(x,z);
      if(y>3&&y<12&&!highlandBlocked(x,z,y))locations.push([x,z]);
    }
    for(const [x,z] of locations){
      const plant=source.getObjectByName('Flowers0').clone();
      plant.position.set(x,highlandBed(x,z),z);
      plant.scale.setScalar(1.27+random()*.29);scene.add(plant);
      flowers.push({plant,regrow:0});
    }
    const mushroom=source.getObjectByName('Mushrooms'),transform=new T.Object3D();
    const patches=new Map();
    const sites=nests.flatMap(({x,z,heading,treeSize})=>Array.from({length:5},(_,i)=>{
      const angle=heading+i*Math.PI*2/5;
      const radius=1.54*treeSize+.23+(i%2)*.27;
      return [x+Math.cos(angle)*radius,z+Math.sin(angle)*radius];
    }));
    for(const [x,z] of sites){
      const y=highlandBed(x,z);
      if(y<2.7||highlandBlocked(x,z,y))continue;
      const key=Math.floor(x/24)+','+Math.floor(z/24);
      const size=.64+random()*.58;
      transform.position.set(x,y,z);transform.rotation.y=random()*Math.PI*2;
      transform.scale.setScalar(size);transform.updateMatrix();
      if(!patches.has(key))patches.set(key,[]);
      patches.get(key).push(transform.matrix.clone());
    }
    for(const matrices of patches.values()){
      const mesh=new T.InstancedMesh(mushroom.geometry,mushroom.material,matrices.length);
      matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
      mesh.computeBoundingSphere();scene.add(mesh);
    }
  }
  function placeTrailObstacles(source){
    const props=[
      ['FallenLog',124,-29,.05],['TrailRock',124,-35,.45],
      ['TrailRock',114,-14,1.4],['FallenLog',131,-16,.52],
      ['TrailRock',115,-38,1],['FallenLog',102,-45,2.2],
      ['FallenLog',174,24,.9],['TrailRock',184,17,.38],
    ];
    for(const [kind,x,z,heading] of props){
      const log=kind==='FallenLog',y=highlandBed(x,z);
      if(y<1.6||highlandBlocked(x,z,y))continue;
      const object=source.getObjectByName(kind).clone();
      object.position.set(x,y,z);object.rotation.y=heading;scene.add(object);
      registerTrailObstacle(x,y,z,log?2.65:1.2,log?.75:.9,log?.68:.74,heading);
    }
  }
  async function load(){
    const tiles=(await loader.loadAsync(terrain)).scene;
    const groundMaterial=new T.MeshLambertMaterial({vertexColors:true});
    groundMaterial.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 groundPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\ngroundPoint=position;');
      shader.fragmentShader='varying vec3 groundPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=groundPoint;
        float meter=max(length(dFdx(p)),length(dFdy(p)));
        float closeDetail=1.-smoothstep(.08,.36,meter);
        float broad=sin(2.8*p.x+1.9*p.z)*sin(3.6*p.z-.74*p.x);
        float fine=sin(18.*p.x+11.*p.z)*sin(13.*p.z+4.4*p.x);
        float vein=abs(sin(5.2*p.y+.62*p.x-.84*p.z+.42*broad));
        float rock=smoothstep(12.,20.,p.y)*(1.-smoothstep(29.,39.,p.y));
        diffuseColor.rgb*=1.+closeDetail*(.037*broad+.017*fine-.09*rock*(1.-smoothstep(.10,.26,vein)));
      `);
    };
    for(let j=0;j<5;j++)for(let i=0;i<6;i++){
      const lod=new T.LOD(),x=i*32-80,z=j*32-64;
      lod.position.set(island.x+x,0,island.z+z);
      for(const step of [1,2,4]){
        const tile=tiles.getObjectByName('Tile_'+i+'_'+j+'_'+step);
        tile.material=groundMaterial;tile.position.set(-x,0,-z);lod.addLevel(tile,step===1?0:step===2?45:115);
      }
      scene.add(lod);
    }
    const [buildings,rides,plants,animals]=await Promise.all([landmarks,vehicles,flora,fauna].map(url=>loader.loadAsync(url)));
    put(buildings.scene,'Castle',keep.x,keep.y,keep.z);
    door=scene.getObjectByName('CourtGate');
    put(buildings.scene,'Airfield',airfield.x,airfield.y,airfield.z);
    const ice=put(buildings.scene,'Serac',154,highlandBed(154,-28)-.4,-28);
    ice.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.roughness=.16;m.material.metalness=.17;}});
    for(let i=1;i<8;i++){const m=ice.clone(),x=154+i*1.6,z=-28+i*.74;m.position.set(x,highlandBed(x,z)-.55,z);scene.add(m);}
    plane.add(levels(rides.scene,'BushPlane',48));board.add(levels(rides.scene,'Surfboard',23));
    suit.add(rides.scene.getObjectByName('Wingsuit'));
    for(const n of ['Propeller','LeftAileron','RightAileron','Rudder','Elevator'])nodes[n]=plane.getObjectByName(n);
    grow(plants.scene);populate(animals.scene);growForage(plants.scene);placeTrailObstacles(plants.scene);ready=true;
  }
  function nearbyMount(p,canCatchWolf=false){
    let nearest=null,best=1.68;
    for(const a of critters){
      if(a.bird||a.mounted||a.kind==='Deer'&&!a.fed||a.kind==='Wolf'&&!canCatchWolf)continue;
      const d=p.distanceTo(a.model.position);
      if(d<best){nearest=a;best=d;}
    }
    return nearest;
  }
  function nearbyFlower(p){
    return flowers.find(f=>f.regrow===0&&f.plant.position.distanceTo(p)<1.36);
  }
  function pickFlower(p){
    const flower=nearbyFlower(p);
    if(!flower)return false;
    flower.regrow=35;flower.plant.visible=false;return true;
  }
  function deerForOffer(p){
    let closest=null,best=12;
    for(const a of critters){
      if(a.kind!=='Deer'||a.mounted||a.called||a.fed)continue;
      const d=p.distanceTo(a.model.position);
      if(d<best){closest=a;best=d;}
    }
    return closest;
  }
  function offerFlower(p){
    const deer=deerForOffer(p);
    if(!deer)return false;
    deer.called=18;return true;
  }
  function updateLuredDeer(a,p,dt){
    const pos=a.model.position,distance=Math.hypot(p.x-pos.x,p.z-pos.z);
    a.called=Math.max(0,(a.called??0)-dt);
    a.fed=Math.max(0,(a.fed??0)-dt);
    const facing=Math.atan2(p.x-pos.x,p.z-pos.z);
    if(distance<1.5&&Math.abs(pos.y-p.y)<.9&&a.called){a.called=0;a.fed=32;}
    let pace=0;
    if(distance>1.18){
      for(const turn of [0,.7,-.7,1.35,-1.35]){
        const angle=facing+turn,step=Math.min(2.45*dt,distance-1.12);
        const x=pos.x+Math.sin(angle)*step,z=pos.z+Math.cos(angle)*step,y=highlandBed(x,z);
        if(y<1.8||Math.abs(y-pos.y)>.26||highlandBlocked(x,z,y))continue;
        pos.set(x,y,z);a.angle=angle;pace=2.45;break;
      }
    }
    if(!pace)a.angle=facing;
    a.model.rotation.y=a.angle+Math.PI;animateAnimal(a,pace,dt);
  }
  function nearbyEagle(p){
    return eagles.find(a=>!a.mounted&&!a.returning&&Math.abs(p.y-a.nest.y)<.65&&Math.hypot(p.x-a.nest.x,p.z-a.nest.z)<1.15);
  }
  function releaseEagle(a){a.mounted=false;a.returning=5;a.model.visible=false;}
  function animateAnimal(a,speed,dt,air=0){
    if(a.kind==='Wolf')return animateWolf(a.model,speed,dt,air);
    a.phase+=dt*(speed*2.4+.6);
    a.limbs.forEach((l,i)=>{
      if(a.kind==='Eagle'){
        l.rotation.y=T.MathUtils.damp(l.rotation.y,(i?1:-1)*(a.grounded?1.15:0),6,dt);
        l.rotation.z=T.MathUtils.damp(l.rotation.z,(i?1:-1)*(a.grounded?-.6:.44*Math.sin(a.phase)),7,dt);
      }else if(a.bird)l.rotation.z=(i?1:-1)*.65*Math.sin(a.phase);
      else l.rotation.x=speed?Math.min(.62,speed*.23)*Math.sin(a.phase+(i===1||i===2?Math.PI:0)):0;
    });
  }
  return {plane,board,suit,nodes,nearbyMount,nearbyFlower,pickFlower,deerForOffer,offerFlower,deerApproaching:()=>critters.some(a=>a.called>0),nearbyEagle,releaseEagle,animateAnimal,animalModel:kind=>animalTypes.get(kind)?.clone(),get ready(){return ready;},update(p,dt){
    if(!started&&Math.hypot(p.x-island.x,p.z-island.z)<230){started=true;load().catch(console.error);}
    for(const flower of flowers){
      if(flower.regrow<=0)continue;
      flower.regrow=Math.max(0,flower.regrow-dt);
      if(flower.regrow===0)flower.plant.visible=true;
    }
    if(door)door.rotation.y=T.MathUtils.damp(door.rotation.y,gate.open?-1.55:0,5,dt);
    for(const a of eagles){
      if(a.mounted)continue;
      if(a.returning>0){
        a.returning=Math.max(0,a.returning-dt);
        if(a.returning>0)continue;
        a.model.position.set(a.nest.x+.54,a.nest.y,a.nest.z);a.model.rotation.y=a.nest.heading;a.model.rotation.z=0;
        a.grounded=true;a.model.visible=true;
      }
      animateAnimal(a,0,dt);
    }
    for(const a of critters){
      if(a.mounted)continue;
      const pos=a.model.position,range=Math.hypot(p.x-pos.x,p.z-pos.z);
      a.model.visible=range<88;if(!a.model.visible)continue;
      if(a.called||a.fed){updateLuredDeer(a,p,dt);continue;}
      a.timer-=dt;
      if(range<6&&(range>=1.68||a.state!=='idle')){a.state='flee';a.angle=Math.atan2(pos.x-p.x,pos.z-p.z);a.timer=1.8;}
      else if(a.timer<=0&&range>=1.68){
        a.state=a.bird||random()>.32?'wander':'idle';a.timer=2+random()*4;
        a.angle=Math.hypot(pos.x-a.x,pos.z-a.z)>9?Math.atan2(a.x-pos.x,a.z-pos.z):random()*6.28;
      }
      const speed=a.state==='idle'?0:a.state==='flee'?(a.kind==='Wolf'?5.2:3.8):.85;
      const x=pos.x+Math.sin(a.angle)*speed*dt,z=pos.z+Math.cos(a.angle)*speed*dt;
      const y=highlandBed(x,z);
      if(y>1.8&&(a.bird||!highlandBlocked(x,z,y))){pos.set(x,y+(a.bird?5+.4*Math.sin(a.phase):0),z);}
      a.model.rotation.y=a.angle+Math.PI;animateAnimal(a,speed,dt);
    }
  }};
}
