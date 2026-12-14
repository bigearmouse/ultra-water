import {reefGarden,tidePools,moonJellies} from './reef-garden.js';
import * as T from 'three';
import {bed,sculpture} from './world.js';
import {wave} from './ocean.js';

import {world,hash} from './world-seed.js';
const center=new T.Vector3(world.x,0,world.z);
const {finds,key}=world;
const gold=0xffb82e,wood=0x804632;
const dist=p=>Math.hypot(p.x-center.x,p.z-center.z);
function wreck(){
  const hull=sculpture(({rod,box,triangle,oval})=>{
    // Split hull, tapering to the bow. The stern is open to divers.
    for(let i=-5;i<=5;i++)box(i%2?0x966146:wood,i*.31,.13,-.3,.296,.19,9.8-Math.abs(i)*.37);
    for(const side of [-1,1]){
      const rib=(j,h)=>[side*(1.45+h*.21)*Math.sin(Math.min(1,(j+6)/3)*Math.PI*.5),h,j];
      for(let j=-6;j<5;j++){
        const top=j>2?1:j===1?2:3;
        rod(rib(j,0),rib(j,top+.15),.14,.09,0x492f30);
        for(let k=0;k<top*3;k++){
          if(j===0&&side>0&&k>=2)continue;
          const h=.19+k*.33;
          for(let segment=0;segment<3;segment++){
            const u=j+segment/3;
            rod(rib(u,h),rib(u+1/3,h),.18,.18,k%2?0x62443a:0x866043,12);
          }
        }
        if(top===3){
          rod(rib(j,3),rib(j+1,3),.095,.095,0xc69258,14);
          for(let m=0;m<5;m++){
            const [x,y,z]=rib(j+.19*m,3.09);
            oval(m%2?0x39736b:0x74845f,x,y,z,.18,.07+.055*Math.sin(j+m),.23);
          }
        }
        if(j>=-3)for(let k=0;k<top;k++){
          const [x,y,z]=rib(j,k+.51);
          oval(0xc8a56b,x-side*.15,y,z,.052,.049,.049);
        }
      }
      rod([0,6,-2],[side*1.8,2.8,-4],.03,.03,0x473532);
      rod([0,6,-2],[side*1.8,2.8,-1],.03,.03,0x473532);
      for(const x of [.28,.95])rod([side*x,3.82,-2],[side*x,6.6,-2],.027,.027,0x473532);
      for(let k=0;k<7;k++)rod([side*.28,4+k*.32,-2],[side*.95,4+k*.32,-2],.035,.035,wood);
    }
    // Worn brass portholes, a crow's nest and rope windings.
    for(const side of [-1,1])for(const z of [-2.5,-1.35,1.5]){
      const point=a=>[side*1.535,1.76+.31*Math.cos(a),z+.31*Math.sin(a)];
      rod([side*1.55,1.76,z],[side*1.78,1.76,z],.31,.31,0x183940,24);
      for(let i=0;i<24;i++)rod(point(i*Math.PI/12),point((i+1)*Math.PI/12),.046,.046,0xc69a55);
    }
    for(const y of [.46,.55,.64,3.29,3.37,6.47,6.55,6.63])rod([0,y,-2],[0,y+.07,-2],.26-y*.016,.26-y*.016,0xc59d69,18);
    rod([0,7,-2],[0,7.1,-2],.57,.57,wood,24);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,x=.49*Math.sin(a),z=-2+.49*Math.cos(a);
      box(i%2?0x835238:wood,x,7.26,z,.18,.43,.08,0,a);
    }
    rod([0,0,-2],[0,8,-2],.24,.095,wood,14);
    rod([-3.7,6.6,-2],[3.7,6.6,-2],.11,.08,wood);
    for(let i=0;i<16;i++){
      if(i===5||i===12)continue;
      const point=(j,f)=>[-3.2+j*.4,6.58-f*(2.13+.58*Math.sin(j*2.8)), -2+.48*Math.sin(f*2.65)+.09*f*Math.sin(j)];
      for(let k=0;k<5;k++){
        const a=point(i,k/5),b=point(i+1,k/5),c=point(i+1,(k+1)/5),d=point(i,(k+1)/5);
        triangle(a,b,c,0xc3b390);triangle(a,c,d,0xc3b390);
      }
    }
    rod([0,2,-5.7],[0,4,-8],.16,.09,wood);
    for(let i=0;i<7;i++)oval(0x519886,Math.sin(i)*.24,.26,-2+.24*Math.cos(i),.25,.18,.23);
  },true);
  hull.material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 timber;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntimber=position;');
    s.fragmentShader='varying vec3 timber;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=timber;
      float ring=sin(p.y*112.+p.x*24.+3.*sin(p.z*2.+p.y*9.)+sin(p.z*11.));
      float weather=.5+.5*sin(p.z*2.1+sin(p.y*8.))*cos(p.x*9.+p.y*6.);
      diffuseColor.rgb*=.8+.16*ring+.28*weather;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.15,.11),.64*smoothstep(.58,.94,weather)*(1.-smoothstep(1.,4.,p.y)));
    `);
  };
  return hull;
}

export function deepReef(scene,wildlife){
  const reef=new T.Group();scene.add(reef);
  // Keep all artwork in the original model frame. Queries use world coordinates.
  const offset=reef.position.set(world.x+6,0,world.z+40);
  const ground=(x,z)=>bed(x+offset.x,z+offset.z);
  const ship=wreck();ship.position.set(-6,-22,-40);reef.add(ship);
  const buoy=sculpture(({rod,oval,triangle})=>{
    oval(0xff692e,0,.15,0,.55,.54,.55);
    rod([0,.1,0],[0,.26,0],.56,.56,0xfffad5,20);
    rod([0,.4,0],[0,2.05,0],.042,.042,0x263544);
    for(const x of [.006,-.006]){
      const a=[x,2,0],b=[x,2,.84],c=[x,1.42,.84],d=[x,1.42,0];
      triangle(a,b,c,0xff392e);triangle(a,c,d,0xff392e);
      triangle([x*2,2,0],[x*2,2,.2],[x*2,1.42,.84],0xffffff);
      triangle([x*2,2,0],[x*2,1.42,.84],[x*2,1.42,.64],0xffffff);
    }
  },true);
  buoy.position.set(world.x+2,0,world.z+3);buoy.rotation.y=.94;scene.add(buoy);
  let seed=world.classic?151:hash(world.code+'/reef');
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const dummy=new T.Object3D();
  const tide={value:0};
  reefGarden(reef,ground,tide);
  tidePools(reef,ground,tide);
  const drift=moonJellies(reef,tide);
  const fish=new T.InstancedMesh(wildlife.school.geometry,wildlife.school.material,world.fish);
  fish.frustumCulled=false;reef.add(fish);
  const shoal=Array.from({length:world.fish},(_,i)=>{
    fish.setColorAt(i,new T.Color(world.palette[i%3]));
    return {radius:4+rand()*3,phase:rand()*1.5,height:rand()*2,size:.36+rand()*.46};
  });
  const motes=new T.BufferGeometry(),xyz=new Float32Array(360*3);
  for(let i=0;i<xyz.length;i+=3){xyz[i]=-18+24*rand();xyz[i+1]=-22+20*rand();xyz[i+2]=-52+24*rand();}
  motes.setAttribute('position',new T.BufferAttribute(xyz,3));
  const dust=new T.Points(motes,new T.PointsMaterial({color:0xbaffff,size:.021,transparent:true,opacity:.4,depthWrite:false}));
  reef.add(dust);
  const beams=new T.Group();reef.add(beams);
  for(let i=0;i<9;i++){
    const ray=new T.Mesh(new T.CylinderGeometry(.18+rand(),1.4,22,16,1,true),
      new T.MeshBasicMaterial({color:0x58deff,transparent:true,opacity:.042,depthWrite:false,blending:T.AdditiveBlending}));
    ray.position.set(-15+rand()*17,-11,-49+rand()*18);ray.rotation.z=-.28;beams.add(ray);
  }
  const chest=sculpture(({box,rod,oval})=>{
    box(wood,0,.32,0,1.22,.64,.81);
    for(let i=0;i<5;i++)box(i%2?0x8c4327:0x9f5731,0,.12+.111*i,0,1.236,.101,.835);
    for(const y of [.07,.63])box(gold,0,y,0,1.26,.08,.86);
    for(const x of [-.47,.47])box(0x27384a,x,.36,0,.09,.68,.89);
    box(gold,0,.5,.46,.23,.24,.08);
    oval(0x342027,0,.53,.506,.042,.043,.012);
    box(0x342027,0,.47,.505,.036,.09,.014);
    for(const side of [-1,1]){
      for(const h of [.13,.31,.53])oval(gold,side*.47,h,.448,.025,.025,.017);
      for(const z of [-.41,.41])rod([side*.61,.06,z],[side*.61,.65,z],.032,.032,gold,12);
    }
    for(let i=0;i<28;i++){
      const x=rand()-.5,z=rand()*.58-.29;
      rod([x,.65,z],[x,.7+rand()*.11,z],.086,.086,gold);
    }
  },true);
  const lid=sculpture(({box,rod,oval})=>{
    const arc=(x,a,r)=>[x,.012+r*Math.sin(a),.41+r*Math.cos(a)];
    for(let i=0;i<20;i++){
      const a=i*Math.PI/20,b=a+Math.PI/20;
      const [,y,z]=arc(0,(a+b)*.5,.403);
      box(i%2?0xa95629:0x9a4624,0,y,z,1.23,.06,.067,Math.PI/2-(a+b)*.5);
      for(const x of [-.58,-.47,.47,.58,0]){
        rod(arc(x,a,.435),arc(x,b,.435),.027,.027,gold,10);
        if(i%4===2)oval(0xffe18b,...arc(x,a,.46),.022,.022,.022);
      }
      for(const x of [-.602,.602])rod([x,.012,.41],arc(x,a,.4),.035,.035,wood);
    }
    box(gold,0,.018,.83,1.25,.061,.076);
  },true);
  const chests=finds.map(([name,u,v],i)=>{
    const base=chest.clone(),top=lid.clone(),pos=base.position;
    pos.set(-6+u,ground(-6+u,-40+v)+(i?0:.22),-40+v);
    top.position.set(0,.67,-.41);base.add(top);reef.add(base);
    const jewel=new T.Mesh(new T.OctahedronGeometry(.23),new T.MeshBasicMaterial({color:0xffec73}));
    base.add(jewel);
    return {name,pos:pos.clone().add(offset),top,jewel,found:localStorage.getItem(key+i)==='yes',i};
  });
  let notice='',until=0;
  const nearest=p=>chests.filter(c=>!c.found).sort((a,b)=>p.distanceToSquared(a.pos)-p.distanceToSquared(b.pos))[0];
  function nearby(p){const c=nearest(p);return c&&p.distanceTo(c.pos)<2.9?c:null;}
  return {buoy,dist,nearest,nearby,get count(){return chests.filter(c=>c.found).length;},
    message:t=>t<until?notice:'',
    collect(p,t){
      const c=nearby(p);if(!c)return false;
      c.found=true;localStorage.setItem(key+c.i,'yes');notice=c.name+' recovered!';until=t+3;return true;
    },
    update(t,dt,p){
      buoy.position.y=wave(buoy.position.x,buoy.position.z,t);buoy.rotation.z=.045*Math.sin(t*2);
      reef.visible=dist(p)<36&&p.y<-.5;if(!reef.visible)return;
      tide.value=t;drift(t);
      beams.visible=p.y<-1;dust.position.y=1.6*Math.sin(t*.27);
      fish.geometry=wildlife.school.geometry;fish.material=wildlife.school.material;
      shoal.forEach(({phase,radius,height,size},i)=>{
        const a=t*.31+phase+i%3*2.09;
        dummy.position.set(-6+Math.cos(a)*radius,-19+i%3*5+height+.5*Math.sin(t+a),-40+Math.sin(a)*radius);
        dummy.rotation.y=Math.PI-a;const shape=world.classic?1:[.68,1.33,1][i%3];
        dummy.scale.set(size,size*shape,size/Math.sqrt(shape));dummy.updateMatrix();fish.setMatrixAt(i,dummy.matrix);
      });
      fish.instanceMatrix.needsUpdate=true;
      for(const c of chests){
        c.top.rotation.x=T.MathUtils.damp(c.top.rotation.x,c.found?-1.86:0,5,dt);
        c.jewel.visible=!c.found;c.jewel.position.y=1.6+.14*Math.sin(t*2);c.jewel.rotation.y=t;
      }
    }
  };
}
