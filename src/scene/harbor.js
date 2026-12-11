import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { islandHeight } from './islandHeight.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Batch the colored scenery into one mesh per moving animal and one for the port.
function sculpture(build) {
  const pieces = [];
  function part(geometry, color, x, y, z, sx, sy, sz, roll = 0) {
    geometry.scale(sx, sy, sz).rotateZ(roll).translate(x, y, z);
    if (geometry.index) geometry = geometry.toNonIndexed();
    const rgb = new T.Color(color);
    const data = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < data.length; i += 3) rgb.toArray(data, i);
    geometry.setAttribute('color', new T.BufferAttribute(data, 3));
    pieces.push(geometry);
  }
  build({
    box: (...args) => part(new T.BoxGeometry(), ...args),
    oval: (...args) => part(new T.SphereGeometry(1, 12, 8), ...args),
    tower: (top, bottom, ...args) => part(new T.CylinderGeometry(top, bottom, 1, 12), ...args),
  });
  return new T.Mesh(mergeGeometries(pieces), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
}

export function buildHarbor(world) {
  const port = sculpture(({box, oval, tower}) => {
    oval(0xd8bb88,-25,-4,-16,15,6,13);
    for (let i = 0; i < 18; i++) {
      box(0xa97647,-17,1.2,-13+i*0.85,4.4,0.24,0.79);
      if (i % 4 === 0) for (const x of [-19,-15]) tower(0.19,0.23,0x65412d,x,-1.8,-13+i*.85,1,7,1);
    }
    tower(1.5,2.2,0xf3e7cc,-25,5,-17,1,7,1);
    tower(1.64,1.82,0xc84d36,-25,5.6,-17,1,1.4,1);
    tower(2,2,0x354750,-25,8.6,-17,1,.35,1);
    tower(1.12,1.12,0xffca65,-25,9.5,-17,1,1.55,1);
    tower(.14,1.7,0xa24031,-25,10.8,-17,1,1.15,1);
    for (let i=0;i<32;i++) {
      const a=i*2.4, r=.7+.27*Math.sin(i*4.1)**2;
      const x=-25+15*r*Math.cos(a), z=-16+13*r*Math.sin(a);
      const bed=-4+6*Math.sqrt(1-r*r);
      oval([0x998c72,0xb4aa87,0x827a68][i%3],x,bed,z,1+.7*r,.55+.42*Math.sin(i)**2,.74);
    }
  });
  port.layers.enable(1);
  world.add(port);
  new GLTFLoader().load(import.meta.env.BASE_URL+'harbor-village.glb', ({scene}) => {
    scene.traverse(object=>object.layers.enable(1));
    world.add(scene);
  });
  world.updateWorldMatrix(true,false);
  const woodland = new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
    new T.MeshStandardMaterial({roughness:1,flatShading:true}), 550);
  const tree=new T.Object3D(), location=new T.Vector3();
  let trees=0;
  for(let i=0;i<1000 && trees<woodland.instanceMatrix.count;i++){
    const x=240*Math.sin(i*8.35)+38*Math.cos(i*.34);
    const z=-110-175*Math.sin(i*5.13)**2;
    location.set(x,0,z).applyMatrix4(world.matrixWorld);
    const y=islandHeight(location.x,location.z);
    if(y<1.4)continue;
    const size=2.4+3*Math.sin(i*1.76)**2;
    tree.position.set(x,y+size*.55,z);
    tree.rotation.y=i*2.4; tree.scale.set(size,1.3*size,size*.82);
    tree.updateMatrix();
    woodland.setMatrixAt(trees,tree.matrix);
    woodland.setColorAt(trees++,new T.Color([0x50784c,0x668954,0x406f54,0x759654][i%4]));
  }
  woodland.count=trees; woodland.layers.enable(1); world.add(woodland);
  const turtle = sculpture(({oval}) => {
    oval(0x63754b,0,0,0,.63,.26,.94);
    oval(0x9eb976,0,.02,-.98,.22,.19,.32);
    for (const side of [-1,1]) for (const z of [-.43,.5])
      oval(0x7d9a61,side*.63,-.11,z,.48,.075,.18,side*.22);
  });
  const jelly = sculpture(({oval,tower}) => {
    oval(0xe9a4bb,0,0,0,.38,.26,.38);
    for (let i=0;i<6;i++) tower(.024,.01,0xd8afda,.22*Math.cos(i),-.36,.22*Math.sin(i),1,.62,1);
  });
  const dolphin = sculpture(({oval,tower}) => {
    oval(0x839eac,0,0,0,.43,.48,1.65);
    oval(0x9fb8be,0,-.09,-1.48,.23,.16,.63);
    tower(.015,.4,0x637d8d,0,.48,.05,.55,.67,1);
    for (const side of [-1,1]) {
      oval(0x617c8d,.36*side,0,1.43,.43,.065,.22,side*.18);
      oval(0x8098a5,.42*side,-.16,-.38,.34,.08,.24,side*.5);
    }
  });
  const gull = sculpture(({oval}) => {
    oval(0xf7efdd,0,0,0,.13,.13,.4);
    for (const side of [-1,1]) oval(0xe0e0dc,side*.48,.12,0,.57,.055,.17,side*.23);
  });
  const crab = sculpture(({oval,box}) => {
    oval(0xe16e3d,0,0,0,.32,.15,.22);
    for(const side of [-1,1]){
      for(let i=0;i<4;i++) box(0xb55336,side*.29,-.06,(i-1.5)*.09,.34,.05,.05,side*.25);
      oval(0xee9454,side*.33,.07,-.2,side===1?.18:.09,.12,.12);
    }
  });
  const animals = [];
  for (const [kind, model, count] of [['turtle',turtle,3],['jelly',jelly,7],['dolphin',dolphin,2],['gull',gull,5],['crab',crab,4]]) {
    for (let i=0;i<count;i++) {
      const animal=model.clone(); world.add(animal); animals.push({kind,animal,i});
    }
  }
  return time => {
    for (const {kind,animal,i} of animals) {
      const t=time*.23+i*2.1;
      if (kind==='turtle') {
        animal.position.set(4+Math.cos(t)*5,-1.5+.35*Math.sin(t),-14+Math.sin(t)*5);
        animal.rotation.y=-t+Math.PI;
      } else if (kind==='jelly') {
        animal.position.set(-4+i*.7+.5*Math.sin(t),-2.6+.6*Math.sin(t*2),-13+i%3);
        animal.scale.y=1+.18*Math.sin(t*6);
      } else if (kind==='dolphin') {
        const leap=t*1.7;
        animal.position.set(24+10*Math.cos(t),-1+2*Math.sin(leap),-7+10*Math.sin(t));
        animal.rotation.set(.6*Math.cos(leap),Math.PI-t,0,'YXZ');
      } else if(kind==='gull'){
        animal.position.set(-19+14*Math.cos(t),9+i+.7*Math.sin(t*2),-14+14*Math.sin(t));
        animal.rotation.set(0,Math.PI-t,.18*Math.sin(t));
      } else {
        const x=-24+i+Math.sin(t),z=-7+i*.35;
        animal.position.set(x,-4+6*Math.sqrt(Math.max(0,1-((x+25)/15)**2-((z+16)/13)**2))+.1,z);
      }
    }
  };
}
