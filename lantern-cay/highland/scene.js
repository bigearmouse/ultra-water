import {makeSafari,safari} from './safari.js';
import {world,hash,mountainY} from '../world-seed.js';
import {groundAnimalCollisions} from './ground-animal-collisions.js';
import {courses} from '../regatta.js';
import * as T from 'three';
import {animateWolf} from './wolf-gait.js';
import {coatMaterial} from './coat-material.js';
import {fishingSpot} from './fishing.js';
import {DRACOLoader,DRACO_GLTF_CONFIG} from 'three/addons/loaders/DRACOLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import terrain from './assets/terrain.glb?url';
import landmarks from './assets/landmarks.glb?url';
import vehicles from './assets/vehicles.glb?url';
import flora from './assets/flora.glb?url';
import fauna from './assets/fauna.glb?url';
import {decorateCastle} from './castle.js';
import {sculpture} from '../world.js';
import {airfield,beach,fruitTree,gate,hall,highlandBed,island,keep,registerTree,nearestTree,highlandBlocked,registerTrailObstacle} from './ground.js';

const loader=new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG).setWorkerLimit(2));
export function makeHighland(scene){
  const plane=new T.Group(),board=new T.Group(),suit=new T.Group();
  suit.visible=false;
  plane.rotation.order='YXZ';plane.position.set(airfield.x,airfield.y+.09,airfield.z+14);
  board.position.set(beach.x,Math.max(.06,highlandBed(beach.x,beach.z)),beach.z);
  scene.add(plane,board,suit);
  let seed=world.classic?8217:hash(world.code+'/forest'),door,started=false,ready=false,wolfCompanion,fruitInHand;
  let wolfWaiting=false;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const critters=[],trees=[],eagles=[],nests=[],flowers=[],fruit=new Map(),nodes={};
  const collisions=groundAnimalCollisions(critters);
  let updateSafari;
  function levels(source,name,distance){
    const lod=new T.LOD();
    lod.addLevel(source.getObjectByName(name).clone(),0);
    lod.addLevel(source.getObjectByName(name+'Low').clone(),distance,.1);
    return lod;
  }
  function put(source,name,x,y,z){
    const model=levels(source,name,74);scene.add(model);model.position.set(x,y,z);return model;
  }
  // Leave a running lane between the land race arrows through the forest.
  function onRaceTrail(x,z){
    return courses.Land.slice(1).some(([bx,bz],i)=>{
      const [ax,az]=courses.Land[i],dx=bx-ax,dz=bz-az;
      const t=T.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
      return Math.hypot(x-ax-t*dx,z-az-t*dz)<4.5;
    });
  }
  function grow(source){
    const temp=new T.Object3D();
    const foliageMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const patches=new Map();
    const fruitBranch=source.getObjectByName('BaobabFruit'),fruitPod=source.getObjectByName('BaobabPod');
    fruitInHand=fruitPod.clone();fruitInHand.visible=false;scene.add(fruitInHand);
    for(let i=0;i<(world.theme==='W'?6500:5200);i++){
      const x=i===0?fruitTree.x:island.x-75+random()*150,z=i===0?fruitTree.z:island.z-60+random()*120,y=highlandBed(x,z);
      if(y<2.7||y>18||Math.abs(x-airfield.x-2)<13&&Math.abs(z-airfield.z)<28||Math.abs(x-keep.x)<16&&Math.abs(z-keep.z)<15)continue;
      const shift=world.classic?0:8*Math.sin(x*.12+world.phase);
      const forest=i===0||z<island.z+2+shift&&x<island.x+10||x>island.x+28&&z>island.z+8-shift;
      const tree=forest&&Math.hypot(x-safari.x,z-safari.z)>11&&i%3===0&&(i===0||Math.hypot(x-110,z+23)>3.1)&&!(x>120&&x<132&&z< -25&&z> -39)&&!onRaceTrail(x,z)&&!nearestTree(x,z,4.2),kind=tree?'Baobab':(i%3?'Grass':'Flowers');
      const cx=Math.floor(x/24)*24+12,cz=Math.floor(z/24)*24+12,key=[cx,cz,kind].join('/');
      if(!patches.has(key))patches.set(key,{cx,cz,kind,matrices:[]});
      temp.position.set(x-cx,y-.02,z-cz);temp.rotation.y=random()*6.28;temp.scale.setScalar(.68+random()*.76);temp.updateMatrix();
      patches.get(key).matrices.push(temp.matrix.clone());
      if(tree){
        trees.push([x,z]);
        const size=temp.scale.x,top=5.98*size;
        const perch=registerTree(x,z,1.02*size,top,true);
        if(trees.length%3===1){
          const branch=fruitBranch.clone(),pod=fruitPod.clone(),a=i===0?Math.PI:temp.rotation.y;
          branch.position.set(x+.68*size*Math.cos(a),y+top-.25*size,z-.68*size*Math.sin(a));
          branch.rotation.y=a;branch.scale.setScalar(size);
          pod.position.set(.11,.46,.06);
          branch.add(pod);scene.add(branch);
          fruit.set(perch,{plant:pod,size,yaw:a,regrow:0});
        }
        if(nests.length<5&&nests.every(n=>Math.hypot(n.x-x,n.z-z)>24)){
          const nest=source.getObjectByName('EagleNest').clone();
          nest.position.set(x,y+top-.14,z);nest.rotation.y=temp.rotation.y;
          nest.scale.setScalar(Math.max(.89,size*.83));scene.add(nest);
          nests.push({x,y:y+top+.09,z,heading:temp.rotation.y,treeSize:size,perch});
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
      const fur=world.classic?coat:coatMaterial(source.getObjectByName('WolfBody').material);
      if(!world.classic){
        const colors=world.theme==='F'?[0xdcecff,0xcbd9ed,0xf0eaff]:[0xe7c7a7,0xffddbe,0xe0dbe5,0xffb988];
        fur.color.setHex(colors[hash(world.code+kind)%colors.length]);
        if(world.theme==='F')fur.color.multiplyScalar(1.6);
      }
      source.getObjectByName(kind).traverse(part=>{if(part.isMesh)part.material=fur;});
    }
    for(const kind of ['Deer','Wolf','Bear','Eagle'])animalTypes.set(kind,levels(source,kind,kind==='Eagle'?58:37));
    for(const nest of nests){
      const model=animalTypes.get('Eagle').clone();
      model.position.set(nest.x+.82,nest.y,nest.z+.12);model.rotation.y=nest.heading;scene.add(model);
      const limbs=model.levels[0].object.children.filter(c=>c.name.includes('Limb'));
      const feet=model.getObjectByName('EagleFeet');
      eagles.push({model,limbs,feet,kind:'Eagle',bird:true,nest,phase:0,returning:0,grounded:true});
    }
    for(let i=0;i<world.animals;i++){
      const kind=['Deer','Wolf','Bear','Gull'][world.classic||i<6?i%4:Math.floor(random()*4)],bird=kind==='Gull';
      const home=trees[Math.floor(random()*trees.length)];
      if(!home)continue;
      const model=levels(source,kind,37);
      const bearHome=i===2&&!highlandBlocked(114,-22,highlandBed(114,-22));
      const x=i===0?109:i===1?119:bearHome?114:i===5?fishingSpot.x+9:home[0]+1.7;
      const z=i===0?-20.4:i===1?-23:bearHome?-22:i===5?fishingSpot.z+.7:home[1]+.62;
      model.position.set(x,highlandBed(x,z)+(bird?6:0),z);scene.add(model);
      const limbs=model.levels[0].object.children.filter(c=>c.name.includes('Limb'));
      const animal={model,limbs,bird,kind,x,z,angle:random()*6.28,timer:random()*5,state:'idle',phase:random()*6};
      if(!bird&&!collisions.place(animal,x,z)){model.removeFromParent();continue;}
      animal.x=model.position.x;animal.z=model.position.z;critters.push(animal);
    }
  }
  const mushrooms=[];
  const hiddenMushroom=new T.Matrix4().makeScale(0,0,0);
  function nearbyMushroom(p){
    return mushrooms.find(m=>!m.regrow&&m.position.distanceToSquared(p)<1.1**2);
  }
  function eatMushroom(p){
    const m=nearbyMushroom(p);
    if(!m)return false;
    m.regrow=80;m.mesh.setMatrixAt(m.index,hiddenMushroom);m.mesh.instanceMatrix.needsUpdate=true;
    return true;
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
    const nestFlowers=sculpture(({rod,oval})=>{
      const colors=[0x8c58e0,0x53e4e1,0xfca6d7];
      for(let i=0;i<5;i++){
        const a=i*2.4,x=.43*Math.cos(a),z=.43*Math.sin(a),y=.32+i*.045;
        rod([x*.65,0,z*.65],[x,y,z],.026,.014,0x407c45);
        oval(0x59a160,x+.09,y*.5,z,.13,.024,.047,0,0,.38);
        for(let j=0;j<6;j++){
          const angle=j*Math.PI/3;
          oval(colors[i%3],x+.115*Math.cos(angle),y,z+.115*Math.sin(angle),.102,.036,.054,0,-angle);
        }
        oval(0xffdb6e,x,y+.038,z,.062,.038,.062);
      }
    },true);
    for(const {x,z,heading} of nests){
      // Try opposite sides first, then rotate around obstacles and nearby trees.
      let planted=0;
      for(let i=0;i<16&&planted<2;i++){
        const angle=heading+(i%2)*Math.PI+Math.floor(i/2)*Math.PI/8;
        const radius=3.6;
        const px=x+Math.cos(angle)*radius,pz=z+Math.sin(angle)*radius,y=highlandBed(px,pz);
        if(y<2.7||highlandBlocked(px,pz,y)||nearestTree(px,pz,2.5))continue;
        if(flowers.some(f=>f.nestFlower&&Math.hypot(f.plant.position.x-px,f.plant.position.z-pz)<3))continue;
        const cluster=nestFlowers.clone();
        cluster.position.set(px,y,pz);
        cluster.rotation.y=angle;
        scene.add(cluster);
        flowers.push({plant:cluster,regrow:0,nestFlower:true});
        planted++;
      }
    }
    const mushroom=source.getObjectByName('Mushrooms'),transform=new T.Object3D();
    const patches=new Map();
    const sites=nests.flatMap(({x,z,heading,treeSize})=>Array.from({length:5},(_,i)=>{
      const angle=heading+i*Math.PI*2/5;
      const radius=Math.max(5.5,2*treeSize+3.4)+(i%2)*.85;
      return [x+Math.cos(angle)*radius,z+Math.sin(angle)*radius];
    }));
    for(const [x,z] of sites){
      const y=highlandBed(x,z);
      if(y<2.7||nearestTree(x,z,3.4)||highlandBlocked(x,z,y))continue;
      const key=Math.floor(x/24)+','+Math.floor(z/24);
      const size=.64+random()*.58;
      transform.position.set(x,y,z);transform.rotation.y=random()*Math.PI*2;
      transform.scale.setScalar(size);transform.updateMatrix();
      if(!patches.has(key))patches.set(key,[]);
      patches.get(key).push(transform.matrix.clone());
    }
    for(const matrices of patches.values()){
      const mesh=new T.InstancedMesh(mushroom.geometry,mushroom.material,matrices.length);
      matrices.forEach((matrix,index)=>{
        mesh.setMatrixAt(index,matrix);
        mushrooms.push({mesh,index,matrix,position:new T.Vector3().setFromMatrixPosition(matrix),regrow:0});
      });
      mesh.computeBoundingSphere();scene.add(mesh);
    }
  }
  function placeTrailObstacles(source){
    const props=[
      ['FallenLog',124,-29,.05],['TrailRock',124,-35,.45],
      ['TrailRock',114,-14,1.4],['FallenLog',131,-16,.52],
      ['TrailRock',115,-38,1],['FallenLog',102,-45,2.2],
      ['FallenLog',174,14,.9],['TrailRock',184,17,.38],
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
        ${world.theme==='F'?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.89,1.),smoothstep(16.,24.,p.y));':''}
        diffuseColor.rgb*=1.+closeDetail*(.037*broad+.017*fine-.09*rock*(1.-smoothstep(.10,.26,vein)));
      `);
    };
    for(let j=0;j<5;j++)for(let i=0;i<6;i++){
      const lod=new T.LOD(),x=i*32-80,z=j*32-64;
      const close=tiles.getObjectByName('Tile_'+i+'_'+j+'_1');
      close.geometry.computeBoundingBox();
      const bounds=close.geometry.boundingBox,y=(bounds.min.y+bounds.max.y)*.5;
      lod.position.set(island.x+x,y,island.z+z);
      for(const step of [1,2,4]){
        const tile=tiles.getObjectByName('Tile_'+i+'_'+j+'_'+step);
        if(!world.classic){
          const g=tile.geometry,p=g.attributes.position;
          for(let k=0;k<p.count;k++)p.setY(k,mountainY(p.getX(k),p.getZ(k),p.getY(k),world));
          g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
        }
        tile.material=groundMaterial;tile.position.set(-x,-y,-z);lod.addLevel(tile,step===1?0:step===2?45:115);
      }
      scene.add(lod);
    }
    const [buildings,rides,plants,animals]=await Promise.all([landmarks,vehicles,flora,fauna].map(url=>loader.loadAsync(url)));
    const castle=put(buildings.scene,'Castle',keep.x,keep.y,keep.z);
    if(!world.classic)castle.traverse(part=>{
      if(!part.isMesh||!part.geometry.attributes.color)return;
      const colors=part.geometry.attributes.color;
      const heraldry=new T.Color(world.palette[1]);
      for(let i=0;i<colors.count;i++){
        if(colors.getX(i)>2.6*colors.getY(i)&&colors.getX(i)>.22)
          colors.setXYZ(i,heraldry.r,heraldry.g,heraldry.b);
      }
      colors.needsUpdate=true;
    });
    door=decorateCastle(castle.levels[0].object);
    put(buildings.scene,'Airfield',airfield.x,airfield.y,airfield.z);
    const iceSites=[[159,-28,.9,.34],[163,-26,1,.44],[166,-24,.86,.61],[170,-22,.77,.59],[173,-20,.68,.79],[177,-18,.62,.90]];
    let ice;
    for(const [x,z,size,angle] of iceSites){
      const y=highlandBed(x,z)-.38;
      const formation=ice?ice.clone():put(buildings.scene,'Serac',x,y,z);
      if(!ice){
        ice=formation;
        ice.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.roughness=.37;m.material.metalness=.05;}});
      }else scene.add(formation);
      formation.position.set(x,y,z);
      formation.scale.setScalar(size);
      formation.rotation.y=angle;
    }
    plane.add(levels(rides.scene,'BushPlane',48));board.add(levels(rides.scene,'Surfboard',23));
    suit.add(rides.scene.getObjectByName('Wingsuit'));
    for(const n of ['Propeller','LeftAileron','RightAileron','Rudder','Elevator'])nodes[n]=plane.getObjectByName(n);
    grow(plants.scene);placeTrailObstacles(plants.scene);populate(animals.scene);growForage(plants.scene);
    updateSafari=makeSafari(scene,critters,collisions);ready=true;
  }
  function nearbyMount(p,canCatchWolf=false){
    if(wolfCompanion&&!wolfCompanion.mounted&&p.distanceTo(wolfCompanion.model.position)<1.85)return wolfCompanion;
    let nearest=null,best=2.38;
    for(const a of critters){
      if(a.bird||a.mounted||a.mounting||a.called||a.kind==='Deer'&&!a.fed||a.kind==='Wolf'&&!canCatchWolf)continue;
      const d=p.distanceTo(a.model.position);
      if(d<best&&(a.safari||a.kind==='Bear'&&a.fed||d<1.68)){nearest=a;best=d;}
    }
    return nearest;
  }
  function lureWolf(p){
    if(wolfCompanion||p.y<.4||Math.abs(p.y-highlandBed(p.x,p.z))>.9)return;
    let range=22,closest;
    for(const wolf of critters){
      if(wolf.kind!=='Wolf'||wolf.mounted)continue;
      const distance=p.distanceTo(wolf.model.position);
      if(distance<range){range=distance;closest=wolf;}
    }
    wolfCompanion=closest;
  }
  function tameWolf(wolf){
    if(wolf!==wolfCompanion||wolf.tamed)return false;
    wolf.tamed=true;
    return true;
  }
  function updateFollowingWolf(wolf,p,dt){
    const pos=wolf.model.position;
    const distance=Math.hypot(p.x-pos.x,p.z-pos.z);
    const bearing=Math.atan2(p.x-pos.x,p.z-pos.z);
    const goalSpeed=Math.min(distance>5?5.3:2.85,Math.max(0,distance-1.36)*4);
    let pace=0;
    if(goalSpeed>0&&p.y>.27&&p.y<highlandBed(p.x,p.z)+1.7){
      for(const turn of [0,.63,-.63,1.18,-1.18,1.58,-1.58]){
        const a=bearing+turn,step=goalSpeed*dt;
        const x=pos.x+Math.sin(a)*step,z=pos.z+Math.cos(a)*step,y=highlandBed(x,z);
        if(y<.48||Math.abs(y-pos.y)>.38||!collisions.canMove(wolf,x,y,z))continue;
        pos.set(x,y,z);wolf.angle=a;pace=goalSpeed;break;
      }
    }
    if(!pace)wolf.angle=bearing;
    wolf.model.rotation.y=wolf.angle+Math.PI;
    animateAnimal(wolf,pace,dt);
  }
  function nearbyFlower(p,nestFlower=false){
    return flowers.find(f=>Boolean(f.nestFlower)===nestFlower&&f.regrow===0&&f.plant.position.distanceTo(p)<1.36);
  }
  function pickFlower(p,nestFlower=false){
    const flower=nearbyFlower(p,nestFlower);
    if(!flower)return false;
    flower.regrow=35;flower.plant.visible=false;return true;
  }
  function fruitAt(tree){
    const bunch=fruit.get(tree);
    return bunch?.regrow===0?bunch:null;
  }
  function pickFruit(tree){
    const bunch=fruitAt(tree);
    if(!bunch)return false;
    bunch.regrow=48;bunch.plant.visible=false;return true;
  }
  function drawFruit(hand,harvest,offering){
    if(!fruitInHand)return;
    fruitInHand.visible=Boolean(hand&&(harvest?.plucked||offering));
    if(!fruitInHand.visible)return;
    if(offering){
      const bite=T.MathUtils.smoothstep(offering.progress,.54,.72);
      fruitInHand.position.copy(hand).lerp(offering.mouth,bite);
      fruitInHand.rotation.set(-.23,-.2,.25+bite*.53);
      fruitInHand.scale.setScalar(.82);
    }else{
      const pull=T.MathUtils.smoothstep(harvest.progress,.48,.63);
      fruitInHand.position.copy(harvest.target).lerp(hand,pull);
      fruitInHand.rotation.set(0,harvest.yaw,.45*pull);
      fruitInHand.scale.setScalar(harvest.size);
    }
  }
  function animalForOffer(p,kind,best){
    if(kind==='Bear'&&Math.abs(p.y-highlandBed(p.x,p.z))>.65)return null;
    let closest=null;
    for(const a of critters){
      if(a.kind!==kind||a.mounted||a.called||a.fed)continue;
      const d=p.distanceTo(a.model.position);
      if(d<best){closest=a;best=d;}
    }
    return closest;
  }
  const deerForOffer=p=>animalForOffer(p,'Deer',12);
  const bearForOffer=p=>animalForOffer(p,'Bear',15);
  function offerFlower(p){
    const deer=deerForOffer(p);
    if(!deer)return false;
    deer.called=18;return true;
  }
  function offerFruit(p){
    const bear=bearForOffer(p);
    if(!bear)return null;
    bear.called=22;return bear;
  }
  function canFeedBear(bear,p){
    return bear.called>0&&!bear.mounted&&!bear.mounting&&p.distanceTo(bear.model.position)<2.24&&
      Math.abs(p.y-bear.model.position.y)<.88;
  }
  function feedBear(bear){
    if(!bear.mounting||!bear.called)return false;
    bear.called=0;bear.fed=44;return true;
  }
  function updateLuredAnimal(a,p,dt){
    const pos=a.model.position,distance=Math.hypot(p.x-pos.x,p.z-pos.z);
    const bear=a.kind==='Bear',reach=bear?2.04:1.18;
    a.called=Math.max(0,(a.called??0)-dt);
    a.fed=Math.max(0,(a.fed??0)-dt);
    const facing=Math.atan2(p.x-pos.x,p.z-pos.z);
    if(!bear&&distance<reach+.32&&Math.abs(pos.y-p.y)<.9&&a.called){a.called=0;a.fed=32;}
    let pace=0;
    if(distance>reach&&(!bear||Math.abs(p.y-highlandBed(p.x,p.z))<.88)){
      for(const turn of [0,.7,-.7,1.35,-1.35]){
        const speed=bear?(distance>5?3.15:2.3):2.45;
        const angle=facing+turn,step=Math.min(speed*dt,distance-reach+.06);
        const x=pos.x+Math.sin(angle)*step,z=pos.z+Math.cos(angle)*step,y=highlandBed(x,z);
        if(y<1.8||Math.abs(y-pos.y)>.26||!collisions.canMove(a,x,y,z))continue;
        pos.set(x,y,z);a.angle=angle;pace=speed;break;
      }
    }
    if(!pace)a.angle=facing;
    a.model.rotation.y=a.angle+Math.PI;animateAnimal(a,pace,dt);
  }
  function eagleAtPerch(perch){
    return eagles.find(a=>a.nest.perch===perch&&!a.mounted&&!a.returning);
  }
  function releaseEagle(a){a.mounted=false;a.lured=false;a.returning=5;a.model.visible=false;}
  function animateAnimal(a,speed,dt,air=0){
    if(a.safari)return a.pose(a.phase,speed,true,dt,air);
    if(a.kind==='Wolf')return animateWolf(a.model,speed,dt,air);
    a.phase+=dt*(speed*2.4+.6);
    if(a.feet)a.feet.rotation.x=T.MathUtils.damp(a.feet.rotation.x,a.grounded?0:-1.24,8,dt);
    a.limbs.forEach((l,i)=>{
      if(a.kind==='Eagle'){
        const side=i?1:-1;
        l.rotation.order='YXZ';
        l.rotation.y=T.MathUtils.damp(l.rotation.y,side*(a.grounded?-1.46:-.11),7,dt);
        l.rotation.z=T.MathUtils.damp(l.rotation.z,side*(a.grounded?-.13:.11+.41*Math.sin(a.phase)),8,dt);
        l.scale.x=T.MathUtils.damp(l.scale.x,a.grounded?.56:1,9,dt);
      }else if(a.bird)l.rotation.z=(i?1:-1)*.65*Math.sin(a.phase);
      else l.rotation.x=speed?Math.min(.62,speed*.23)*Math.sin(a.phase+(i===1||i===2?Math.PI:0)):0;
    });
  }
  return {collisions,raceMount:kind=>[...critters,...eagles].find(a=>a.kind===kind),plane,board,suit,nodes,nearbyMount,lureWolf,tameWolf,isFollowingWolf:wolf=>wolf===wolfCompanion,
    get wolfFollowing(){return Boolean(wolfCompanion&&!wolfCompanion.mounted&&!wolfWaiting);},
    get wolfWaiting(){return Boolean(wolfCompanion&&!wolfCompanion.mounted&&wolfWaiting);},
    nearbyMushroom,eatMushroom,nearbyFlower,pickFlower,deerForOffer,offerFlower,deerApproaching:()=>critters.some(a=>a.kind==='Deer'&&a.called>0),
    fruitAt,pickFruit,drawFruit,bearForOffer,offerFruit,canFeedBear,feedBear,
    bearApproaching:()=>critters.some(a=>a.kind==='Bear'&&a.called>0),
    bearFollowing:()=>critters.some(a=>a.kind==='Bear'&&a.fed>0&&!a.mounted),
    eagleAtPerch,releaseEagle,animateAnimal,animalModel:kind=>kind==='Zebra'||kind==='Giraffe'?updateSafari?.remote(kind):animalTypes.get(kind)?.clone(),get ready(){return ready;},update(p,dt,playerOnWater=false,carryingNestFlower=false){
    wolfWaiting=playerOnWater;
    if(!started&&Math.hypot(p.x-island.x,p.z-island.z)<230){started=true;load().catch(console.error);}
    for(const m of mushrooms){
      if(!m.regrow)continue;
      m.regrow=Math.max(0,m.regrow-dt);
      if(!m.regrow){m.mesh.setMatrixAt(m.index,m.matrix);m.mesh.instanceMatrix.needsUpdate=true;}
    }
    for(const plants of [flowers,fruit.values()]){
      for(const plant of plants){
        if(plant.regrow<=0)continue;
        plant.regrow=Math.max(0,plant.regrow-dt);
        if(plant.regrow===0)plant.plant.visible=true;
      }
    }
    if(door){
      for(const entry of [gate,hall])entry.angle=T.MathUtils.damp(entry.angle,entry.open?1.56:0,5,dt);
      door(gate.angle,hall.angle);
    }
    for(const a of eagles){
      if(a.mounted)continue;
      if(a.returning>0){
        a.returning=Math.max(0,a.returning-dt);
        if(a.returning>0)continue;
        a.model.position.set(a.nest.x+.82,a.nest.y,a.nest.z+.12);a.model.rotation.y=a.nest.heading;a.model.rotation.z=0;
        a.grounded=true;a.model.visible=true;
      }
      const kick=a.kickTime??0;
      a.kickTime=Math.max(0,kick-dt);
      const strike=Math.sin(Math.PI*kick/.45);
      const targetX=a.nest.x+(a.lured?.34:.82)-strike*.78;
      a.model.position.x=T.MathUtils.damp(a.model.position.x,targetX,4,dt);
      a.model.position.y=a.nest.y+strike*.26;
      a.grounded=kick===0;
      animateAnimal(a,kick>0?2:0,dt);
      if(kick>0&&a.feet)a.feet.rotation.x=strike*.95;
    }
    updateSafari?.(p,dt,carryingNestFlower);
    for(const a of critters){
      if(a.safari||a.mounted)continue;
      const pos=a.model.position,range=Math.hypot(p.x-pos.x,p.z-pos.z);
      a.model.visible=range<88;
      if(a.mounting){animateAnimal(a,0,dt);continue;}
      if(a===wolfCompanion){
        if(wolfWaiting)animateAnimal(a,0,dt);
        else updateFollowingWolf(a,p,dt);
        continue;
      }
      if(!a.model.visible)continue;
      if(a.called||a.fed){updateLuredAnimal(a,p,dt);continue;}
      a.timer-=dt;
      if(range<6&&(range>=1.68||a.state!=='idle')){a.state='flee';a.angle=Math.atan2(pos.x-p.x,pos.z-p.z);a.timer=1.8;}
      else if(a.timer<=0&&range>=1.68){
        a.state=a.bird||random()>.32?'wander':'idle';a.timer=2+random()*4;
        a.angle=Math.hypot(pos.x-a.x,pos.z-a.z)>9?Math.atan2(a.x-pos.x,a.z-pos.z):random()*6.28;
      }
      const speed=a.state==='idle'?0:a.state==='flee'?(a.kind==='Wolf'?5.2:3.8):.85;
      let moved=false;
      if(speed)for(const turn of [0,.65,-.65,1.3,-1.3]){
        const angle=a.angle+turn;
        const x=pos.x+Math.sin(angle)*speed*dt,z=pos.z+Math.cos(angle)*speed*dt;
        const y=highlandBed(x,z);
        if(y<=1.8||!a.bird&&!collisions.canMove(a,x,y,z))continue;
        pos.set(x,y+(a.bird?5+.4*Math.sin(a.phase):0),z);
        a.angle=angle;moved=true;break;
      }
      if(speed&&!moved)a.timer=0;
      a.model.rotation.y=a.angle+Math.PI;animateAnimal(a,moved?speed:0,dt);
    }
  }};
}
