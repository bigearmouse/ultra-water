import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import reefAsset from './reef-details.glb?url';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import {highlandBed,registerTree} from './highland/ground.js';
import {world,worldIslands,hash} from './world-seed.js';
export const islands=worldIslands(world,[
  {x:-18,z:-10,rx:12,rz:11,h:3.1},{x:17,z:-35,rx:13,rz:9,h:4.6},
  {x:-39,z:-39,rx:17,rz:13,h:6},{x:44,z:7,rx:9,rz:7,h:2.6},
  {x:-40,z:24,rx:9,rz:7,h:2.1},{x:2,z:-76,rx:21,rz:13,h:9},
]);
export const cottages=[[-16,-10,1,-.27],[-22,-12,.82,.49],[-20,-6,.74,.13]];
export const obstacles=[{x:17,z:-35,r:1.65}];
export const cargo=[[-8.55,-7.54],[-7.8,-7.54],[-7.05,-7.54]];
export function onDeck(x,z,margin=0){
  return (x>=-11.2-margin&&x<=-3.38+margin&&Math.abs(z+7)<=1.02+margin)||
    (Math.abs(x+4.36)<=1.02+margin&&z>=-15.68-margin&&z<=-7.96+margin);
}
export function bed(x,z){return Math.max(harborBed(x,z),highlandBed(x,z));}
function harborBed(x,z){
  const rim=Math.hypot(x*.9,z*.77);
  let y=-2.65-.42*Math.sin(x*.15)*Math.cos(z*.14)-Math.max(0,rim-31)*.085;
  for(const a of islands){
    const u=(x-a.x)/a.rx,v=(z-a.z)/a.rz;
    const angle=Math.atan2(v,u);
    const cut=world.classic||a===islands[0]||a===islands[1]||a===islands[3]?0:.13*Math.sin(4*angle+world.phase+a.z);
    const edge=1+.06*Math.sin(3*angle+a.x)+.045*Math.sin(5*angle)+cut;
    y=Math.max(y,a.h*(1-(u*u+v*v)/edge));
  }
  const basin=Math.hypot(x-world.x,z-world.z);
  if(basin<16){
    const t=T.MathUtils.smoothstep(basin,8,16);
    const ledges=Math.sin(1.66*basin+.8*Math.sin(x+z))+.56*Math.sin(2.2*x+z)*Math.cos(1.3*z)+.31*Math.sin(4*z-x);
    y=T.MathUtils.lerp(-22,y,t)+4*t*(1-t)*ledges;
  }
  // Grade the beach below the planks, feathering back into the village path.
  const distance=Math.hypot(Math.max(0,Math.abs(x+7.3)-3.9),Math.max(0,Math.abs(z+7)-1.05));
  return T.MathUtils.lerp(Math.min(y,.76),y,T.MathUtils.smoothstep(distance,0,1.4));
}
let seed=world.classic?43817:hash(world.code+'/harbor');
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const color=new T.Color(), up=new T.Vector3(0,1,0);
export function sculpture(build,smooth=false){
  const pieces=[];
  function add(g,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
    if(g.index)g=g.toNonIndexed();
    g.deleteAttribute('uv');g.scale(sx,sy,sz).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z);
    const colors=new Float32Array(g.attributes.position.count*3);color.set(c);
    for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);
    g.setAttribute('color',new T.BufferAttribute(colors,3));pieces.push(g);
  }
  const box=(...v)=>add(new T.BoxGeometry(),...v);
  const oval=(...v)=>add(smooth?new T.SphereGeometry(1,18,12):new T.IcosahedronGeometry(1,1),...v);
  const rod=(a,b,r1,r2,c,n=8)=>{
    const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);
    const g=new T.CylinderGeometry(r2,r1,d.length(),n).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()));
    A.lerp(B,.5);add(g,c,A.x,A.y,A.z);
  };
  const triangle=(a,b,c,tint)=>{
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));g.computeVertexNormals();add(g,tint,0,0,0);
  };
  build({box,oval,rod,triangle});
  const m=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide,flatShading:!smooth}));
  m.castShadow=true;m.receiveShadow=true;return m;
}

export function makeLand(scene,craft){
  const palms=[];
  const details={ShoreStone:[],ReefStone:[],FingerCoral:[],CushionCoral:[]};
  // Subdivide only rows and columns crossing the wreck so the reef wall follows the collision surface.
  function axis(center){
    const points=[];
    for(let i=0;i<235;i++){
      const a=-170+i*340/235,n=Math.abs(a-center)<18?5:1;
      for(let j=0;j<n;j++)points.push(a+j*340/(235*n));
    }
    return [...points,170];
  }
  const xs=axis(world.x),zs=axis(world.z);
  const g=new T.PlaneGeometry(340,340,xs.length-1,zs.length-1).rotateX(-Math.PI/2);
  const pos=g.attributes.position,colors=[];
  for(let i=0;i<pos.count;i++){
    const x=xs[i%xs.length],z=zs[Math.floor(i/xs.length)],y=harborBed(x,z);pos.setXYZ(i,x,y,z);
    color.set(y>1.7?0x8fac62:y>.72?0xd5c98b:0xffdfaa);
    // Filter light on its path to the sand. Fish above the bed retain their colors.
    if(y<0){
      const depth=Math.min(-y,4);
      color.r*=Math.exp(-2.15*depth);
      color.g*=Math.exp(-.42*depth);
      color.b*=Math.exp(-.20*depth);
      if(y < -5)color.lerp(new T.Color(0x558e96),T.MathUtils.smoothstep(-y,5,17));
    }
    color.multiplyScalar(.96+.07*Math.sin(x*1.72+z*.85));colors.push(color.r,color.g,color.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const terrainMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
  const clock={value:0};
  terrainMat.onBeforeCompile=sh=>{
    sh.uniforms.cayTime=clock;
    sh.vertexShader='varying vec3 cayPoint;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncayPoint=position;');
    sh.fragmentShader='varying vec3 cayPoint;uniform float cayTime;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=cayPoint.xz*1.7;float t=cayTime*.64;
      vec2 q=p+vec2(sin(p.y*.71+t),cos(p.x*.64-t))*.9;
      float net=abs(sin(q.x+t*.22)+.83*sin(q.y-t*.27)+.48*cos(q.x+q.y));
      float line=1.-smoothstep(.02,.18,net);
      diffuseColor.rgb*=1.+.23*line*smoothstep(.0,1.,-cayPoint.y);
      if(cayPoint.y < -6.){
        vec3 a=cayPoint;
        float ridges=sin(a.x*3.+a.z*2.1+sin(a.y*2.6))+cos(a.z*3.2+a.y*4.3+sin(a.x*3.));
        float pockets=smoothstep(-1.4,.7,ridges+.18*sin(23.*a.y+a.x));
        float ripples=sin(18.*a.x+2.*sin(a.z*3.+a.x)+1.3*sin(4.*a.x+a.z*5.));
        float wall=smoothstep(-21.95,-20.8,a.y);
        vec3 rock=mix(vec3(.017,.067,.091),vec3(.06,.23,.205),pockets);
        vec3 sand=vec3(.22,.39,.34)*(.94+.07*ripples+.04*ridges);
        float caustic=pow(1.-min(1.,abs(sin(q.x*2.2+a.y+t)+cos(q.y*2.4-a.y-t*.8))),6.);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(sand,rock,wall)*(.85+.28*caustic),smoothstep(6.,10.,-a.y));
      }`);
  };
  const land=new T.Mesh(g,terrainMat);land.receiveShadow=true;scene.add(land);
  const harbor=sculpture(({box,oval,rod,triangle})=>{
    const lx=17,lz=-35,base=bed(lx,lz);
    rod([lx,base,lz],[lx,base+5.7,lz],1.65,1.18,0xf7e6c9);
    rod([lx,base+2.6,lz],[lx,base+3.65,lz],1.46,1.37,0xc6513a);
    rod([lx,base+5.7,lz],[lx,base+6,lz],1.45,1.45,0x35575b);
    rod([lx,base+6,lz],[lx,base+7.25,lz],.88,.88,0xffcd74);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;rod([lx+.9*Math.cos(a),base+6,lz+.9*Math.sin(a)],[lx+.9*Math.cos(a),base+7.25,lz+.9*Math.sin(a)],.052,.052,0x37514e);}
    rod([lx,base+7.25,lz],[lx,base+8.43,lz],1.38,.09,0xc25e43);
    // Gallery rail, brass lantern trim and a finial above the beacon.
    for(let j=0;j<24;j++){
      const point=(i,h)=>[lx+1.38*Math.cos(i*Math.PI/12),base+h,lz+1.38*Math.sin(i*Math.PI/12)];
      if(j%2===0)rod(point(j,6),point(j,6.65),.035,.035,0x284552);
      for(const h of [6.3,6.65])rod(point(j,h),point(j+1,h),.026,.026,0xffecc2);
    }
    for(const h of [6.08,7.18])rod([lx,base+h,lz],[lx,base+h+.07,lz],.95,.95,0xc18b43,24);
    oval(0xe3ae52,lx,base+8.46,lz,.16,.2,.16);
    for(const h of [1.15,4.28]){
      oval(0x89543e,lx,base+h,lz+1.65-h*.082,.3,.43,.09);
      oval(0x173e51,lx,base+h,lz+1.70-h*.082,.22,.34,.08);
    }
    for(const a of islands){
      for(let i=0;i<12;i++){
        const angle=i*2.4, r=.52+.33*rand(),x=a.x+a.rx*Math.cos(angle)*r,z=a.z+a.rz*Math.sin(angle)*r;
        if(a===islands[0]&&x>-24&&z>-14&&z<-4)continue;
        obstacles.push({x,z,r:.23});
        palms.push({x,z,h:3.6+rand()*4,angle:rand()*Math.PI*2});
      }
      for(let i=0;i<37;i++){
        const b=rand()*Math.PI*2,r=.76+rand()*.34,x=a.x+Math.cos(b)*r*a.rx,z=a.z+Math.sin(b)*r*a.rz;
        const size=.25+rand()*.8;obstacles.push({x,z,r:size*.86});details.ShoreStone.push([x,bed(x,z),z,size*1.3,size*.85,size,b,i%4?0xaaa78a:0x879380]);
      }
      for(let i=0;i<18;i++){
        const b=i*2.4,r=.6*rand(),x=a.x+a.rx*r*Math.cos(b),z=a.z+a.rz*r*Math.sin(b);
        if(a===islands[0]||a===islands[1]&&r<.31)continue;
        oval(i%2?0x639553:0x83a75a,x,bed(x,z)+.4,z,1.5,1.2,1.3);
      }
    }
    for(const x of [-5.5,-4.58]){
      rod([x,-.66,-8.22],[x,1.33,-8.22],.055,.055,0x50685e);
      rod([x,1.33,-8.22],[x,1.16,-7.92],.055,.055,0x50685e);
    }
    for(let k=0;k<6;k++)rod([-5.5,-.55+k*.32,-8.22],[-4.58,-.55+k*.32,-8.22],.044,.044,0x8b8467);
    for(let k=0;k<3;k++)for(let i=0;i<16;i++){
      const a=i*Math.PI/8,b=(i+1)*Math.PI/8,r=.20+.042*k;
      rod([-6.3+r*Math.cos(a),.98,-6.5+r*Math.sin(a)],[-6.3+r*Math.cos(b),.98,-6.5+r*Math.sin(b)],.028,.028,0xd5b67c,5);
    }
    for(const [x,z] of cargo){
      box(0x70442f,x,1.26,z,.61,.61,.57);
      for(let i=-2;i<=2;i++){
        const wood=i%2?0xc78d53:0xb57943;
        box(wood,x+i*.123,1.58,z,.116,.035,.59);
        for(const s of [-1,1]){
          box(wood,x,1.26+i*.122,z+s*.291,.62,.113,.024);
          box(wood,x+s*.31,1.26+i*.122,z,.024,.113,.58);
        }
      }
      for(const s of [-1,1]){
        box(0x364848,x+s*.24,1.27,z,.052,.69,.623);
        for(const h of [1.02,1.52])oval(0xf4c58b,x+s*.24,h,z+.315,.014,.014,.009);
      }
      box(0xffdfac,x,1.29,z+.308,.23,.15,.012);
      for(const s of [-1,1])box(0x236664,x+s*.037,1.29,z+.317,.023,.09,.008,0,0,s*.62);
    }
    for(let i=0;i<170;i++){
      const a=rand()*6.28,r=Math.sqrt(rand())*3.3;
      const c=[[3,1],[-2,-2],[6,-7],[1,-13],[10,4]][i%5],x=c[0]+r*Math.cos(a),z=c[1]+r*Math.sin(a),y=bed(x,z)-.07;
      const h=.22+rand()*.6;
      if(i%3===0)details.ReefStone.push([x,y+h*.25,z,h,h,h,a,[0xedb176,0xc498bd,0xc2ad75][i%5%3]]);
      else if(i%3===1){
        const model=i%2?'FingerCoral':'CushionCoral';
        details[model].push([x,y,z,h,h,h,a,i%2?0xe79984:0xb68dda]);
      }
      else for(let j=0;j<5;j++){const a=j*2.4;triangle([x-.07,y,z],[x+.07,y,z],[x+Math.cos(a)*.26,y+h,z+Math.sin(a)*.26],0x659971);}
    }
  });
  scene.add(harbor);
  new GLTFLoader().loadAsync(reefAsset).then(({scene:models})=>{
    models.updateMatrixWorld(true);
    const transform=new T.Object3D(),tint=new T.Color();
    const material=new T.MeshStandardMaterial({roughness:.87});
    for(const [name,instances] of Object.entries(details)){
      const source=models.getObjectByName(name);
      const geometry=source.geometry.clone().applyMatrix4(source.matrixWorld);
      const mesh=new T.InstancedMesh(geometry,material,instances.length);
      instances.forEach(([x,y,z,sx,sy,sz,angle,color],i)=>{
        transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);transform.rotation.y=angle;
        transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);mesh.setColorAt(i,tint.set(color));
      });
      mesh.receiveShadow=true;scene.add(mesh);
    }
  }).catch(error=>console.warn('Reef models could not load',error));
  craft.then(assets=>{
    const quay=assets.getObjectByName('TimberQuay').clone();
    scene.add(quay);
    const extension=quay.clone();
    extension.rotation.y=-Math.PI/2;
    extension.position.set(-11.36,0,-4.45);
    scene.add(extension);
    const ladder=sculpture(({rod})=>{
      for(const x of [-4.69,-4.03])rod([x,-.92,-15.71],[x,1.16,-15.71],.042,.042,0x788a83);
      for(let j=0;j<6;j++)rod([-4.69,-.73+.30*j,-15.71],[-4.03,-.73+.30*j,-15.71],.037,.037,0x9b947d);
    });
    scene.add(ladder);
    const cottage=assets.getObjectByName('IslandCottage');
    for(const [x,z,scale,angle] of cottages){
      const house=cottage.clone();house.name="CottageShell"+cottages.findIndex(h=>h[0]===x);house.material=house.material.clone();house.material.transparent=true;house.position.set(x,bed(x,z),z);
      if(!world.classic)house.material.color.setHSL((world.phase*.16+x*.27)%1,.42,.87);
      house.rotation.y=angle;house.scale.setScalar(scale);scene.add(house);
    }
    const palm=assets.getObjectByName('CoconutPalm');
    const grove=new T.InstancedMesh(palm.geometry,palm.material,palms.length);
    const tree=new T.Object3D();
    palms.forEach(({x,z,h,angle},i)=>{
      registerTree(x,z,.23,h*.64);
      tree.position.set(x,bed(x,z)-.12,z);tree.rotation.y=angle;tree.scale.setScalar(h);
      tree.updateMatrix();grove.setMatrixAt(i,tree.matrix);
    });
    grove.castShadow=grove.receiveShadow=true;scene.add(grove);
  });
  return clock;
}






