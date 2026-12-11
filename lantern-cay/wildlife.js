import {makeSchoolResponse} from './school-response.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import marineAsset from './marine-life.glb?url';
import * as T from 'three';
import {sculpture,bed,rand} from './world.js';
export function makeWildlife(scene){
  const fish=sculpture(({oval,triangle})=>{
    oval(0xfff1cc,0,0,0,.16,.23,.5);oval(0xcacbb6,0,.1,0,.15,.14,.42);
    triangle([0,0,.38],[0,.24,.75],[0,-.18,.75],0xffce85);
    triangle([0,.15,-.12],[0,.33,.12],[0,.12,.25],0xffd592);
    for(const side of [-1,1]){
      oval(0x263b37,side*.13,.055,-.29,.028,.04,.045);
      triangle([side*.11,0,-.04],[side*.29,-.11,.19],[side*.11,-.03,.14],0xffddaa);
    }
  });
  const mobile=matchMedia('(pointer:coarse)').matches;
  const n=mobile?48:75;const school=new T.InstancedMesh(fish.geometry,fish.material,n);
  scene.add(school);school.frustumCulled=false;school.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const spots=[[2,2],[6,-6],[-1,-10]];
  const fishes=Array.from({length:n},(_,i)=>{
    school.setColorAt(i,new T.Color([0xffb842,0x52c9ba,0xfa8970][i%3]));
    return {x:(rand()-.5)*5.3,z:(rand()-.5)*4.8,h:rand()*.54,s:.6+rand()*.53,p:rand()*6.28};
  });
  const groups=spots.map(()=>({response:makeSchoolResponse(),center:new T.Vector3(),members:[]}));
  const centerFor=(index)=>groups[index%groups.length];
  fishes.forEach((fish,i)=>{
    fish.home=new T.Vector3();fish.position=new T.Vector3();fish.yaw=0;fish.placed=false;
    centerFor(i).members.push(fish.home);
  });
  const turtle=sculpture(({oval})=>{
    oval(0x617e54,0,0,0,.54,.23,.77);oval(0x8f9e60,0,.13,0,.42,.14,.61);oval(0xa5b774,0,.03,-.8,.19,.14,.29);
    for(const k of [-1,1])for(const z of [-.34,.37])oval(0x91aa70,k*.55,-.09,z,.38,.065,.15,0,k*.42);
  });
  const jelly=sculpture(({oval,rod})=>{oval(0xedb7d1,0,0,0,.36,.23,.36);for(let i=0;i<7;i++)rod([.24*Math.cos(i),-.08,.24*Math.sin(i)],[.19*Math.cos(i),-.57-i%3*.07,.2*Math.sin(i)],.025,.012,0xd7afd2);});
  const dolphin=sculpture(({oval,triangle})=>{oval(0x769aa4,0,0,0,.37,.39,1.36);oval(0x9ebac0,0,-.07,-1.2,.19,.13,.46);triangle([0,.24,-.1],[0,.77,.32],[0,.23,.52],0x708e98);for(const k of [-1,1]){oval(0x6e929d,.3*k,0,1.17,.43,.065,.21,0,k*.4);oval(0x7897a1,.34*k,-.14,-.23,.34,.055,.17,0,k*.3);}});
  const gull=sculpture(({oval,triangle})=>{oval(0xf8eed9,0,0,0,.13,.13,.35);for(const k of [-1,1]){triangle([0,0,-.1],[k*.56,.18,-.1],[k*.85,0,.22],0xf4eee0);triangle([k*.56,.18,-.1],[k*.99,.02,.17],[k*.85,0,.22],0x445254);}});
  const crab=sculpture(({oval,rod})=>{oval(0xcc633c,0,0,0,.25,.12,.18);for(const k of [-1,1]){for(let i=0;i<4;i++)rod([k*.14,0,i*.055-.1],[k*.34,-.11,i*.08-.14],.028,.012,0xb35b42);oval(0xf48851,k*.25,.09,-.18,k>0?.15:.08,.09,.085);}});
  const animals=[];
  for(const [kind,model,count] of [['turtle',turtle,3],['jelly',jelly,7],['dolphin',dolphin,3],['gull',gull,7],['crab',crab,6]]){
    for(let i=0;i<count;i++){const m=model.clone();scene.add(m);animals.push({kind,m,i});}
  }
  for(const animal of animals){
    if(animal.kind!=='turtle')continue;
    animal.patrol=new T.Vector3();
    animal.sensedPosition=[new T.Vector3()];
    animal.response=makeSchoolResponse({radius:2.9,retreat:3.5,linger:2.1,reactRate:2.3,releaseRate:.64,escapeRate:.68,returnRate:.52});
    animal.beat=0;
    animal.started=false;
  }
  const swimClock={value:0};
  new GLTFLoader().loadAsync(marineAsset).then(({scene:models})=>{
    models.updateMatrixWorld(true);
    const parts=[];
    models.getObjectByName('ReefFish').traverse(mesh=>{
      if(!mesh.isMesh)return;
      const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      g.applyMatrix4(mesh.matrixWorld);g.deleteAttribute('uv');
      const count=g.attributes.position.count,colors=new Float32Array(count*3);
      for(let i=0;i<count;i++)mesh.material.color.toArray(colors,i*3);
      g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g);
    });
    school.geometry=mergeGeometries(parts);parts.forEach(g=>g.dispose());
    const fishMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.51});
    fishMaterial.onBeforeCompile=shader=>{
      shader.uniforms.fishTime=swimClock;
      shader.vertexShader='uniform float fishTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float beat=fishTime*9.1+dot(instanceMatrix[3].xz,vec2(.75,1.24));
        float tail=smoothstep(.12,.65,position.z);
        transformed.x+=.16*tail*sin(beat-position.z*3.);
        float fin=smoothstep(.14,.28,abs(position.x));
        transformed.y+=.073*fin*sin(beat*.8+position.x*9.);
        transformed.z+=.032*fin*cos(beat*.8+position.x*9.);
      `);
    };
    school.material=fishMaterial;
    fish.geometry.dispose();fish.material.dispose();
    for(const animal of animals.filter(a=>a.kind==='turtle')){
      const root=new T.Group();
      root.position.copy(animal.m.position);root.quaternion.copy(animal.m.quaternion);
      root.add(models.getObjectByName('SeaTurtle').clone());
      animal.flippers=['FrontL','FrontR','RearL','RearR'].map(name=>models.getObjectByName(name).clone());
      root.add(...animal.flippers);scene.remove(animal.m);scene.add(root);animal.m=root;
    }
    turtle.geometry.dispose();turtle.material.dispose();
  }).catch(error=>console.warn('Marine models could not load',error));
  const o=new T.Object3D();
  const target=new T.Vector3();
  return (time,dt,swimmers)=>{
    swimClock.value=time;
    groups.forEach(({center},group)=>{
      const [x,z]=spots[group],t=time*(.28+group*.045)+group*2;
      center.set(x+3.6*Math.sin(t),-1.12,z+2.2*Math.cos(t));
    });
    fishes.forEach((f,i)=>{
      const {center}=centerFor(i);
      f.home.set(center.x+f.x,-.89-f.h+.16*Math.sin(time+f.p),center.z+f.z);
    });
    for(const {response,center,members} of groups)response.update(dt,center,members,swimmers);
    fishes.forEach((f,i)=>{
      const {response}=centerFor(i);
      const spread=1+response.alarm*.40;
      target.set(f.home.x+response.x+f.x*(spread-1),f.home.y-.26*response.alarm,
        f.home.z+response.z+f.z*(spread-1));
      const bottom=bed(target.x,target.z);
      if(bottom>-.45){
        // Keep escape paths in the water if the school approaches a beach.
        target.x=f.home.x;target.z=f.home.z;
      }
      target.y=Math.min(-.42,Math.max(target.y,bed(target.x,target.z)+.25));
      if(!f.placed){f.position.copy(target);f.placed=true;}
      const dx=target.x-f.position.x,dz=target.z-f.position.z;
      if(Math.hypot(dx,dz)>.014){
        const angle=Math.atan2(-dx,-dz)-f.yaw;
        f.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*(4+4*response.alarm)));
      }
      f.position.lerp(target,1-Math.exp(-dt*(2.3+2.0*response.alarm)));
      o.position.copy(f.position);
      o.rotation.set(0,f.yaw,.13*response.alarm*Math.sin(time*8+f.p),'YXZ');
      o.scale.setScalar(f.s);o.updateMatrix();school.setMatrixAt(i,o.matrix);
    });school.instanceMatrix.needsUpdate=true;
    for(const animal of animals){
      const {kind,m,i,flippers}=animal;
      const t=time*.24+i*2.1;
      if(kind==='turtle'){
        const {patrol,response,sensedPosition}=animal;
        patrol.set(4+4*Math.cos(t),-.90+.13*Math.sin(t*2),-3+4*Math.sin(t));
        if(!animal.started){m.position.copy(patrol);m.rotation.y=-t;animal.started=true;}
        // The shared avoidance logic adds its offset when measuring proximity.
        const sense=sensedPosition[0].copy(m.position);
        sense.x-=response.x;sense.z-=response.z;
        sensedPosition[0]=sense;
        response.update(dt,patrol,sensedPosition,swimmers);
        animal.beat+=dt*(3.18+.85*response.alarm);
        const beat=animal.beat+i*1.13;
        target.set(patrol.x+response.x,patrol.y-.24*response.alarm+.027*Math.sin(beat),patrol.z+response.z);
        const dx=target.x-m.position.x,dz=target.z-m.position.z,distance=Math.hypot(dx,dz);
        const step=Math.min(1.55*dt,distance*(1-Math.exp(-dt*1.45)));
        if(distance>.001){
          const x=m.position.x+dx*step/distance,z=m.position.z+dz*step/distance;
          if(bed(x,z)<-.59){
            m.position.x=x;m.position.z=z;
            const turn=Math.atan2(-dx,-dz)-m.rotation.y;
            m.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*2.25));
          }
        }
        const floor=bed(m.position.x,m.position.z);
        m.position.y=T.MathUtils.damp(m.position.y,Math.max(floor+.25,target.y),3,dt);
        m.rotation.set(.045*Math.sin(beat),m.rotation.y,.045*Math.cos(beat),'YXZ');
        flippers?.forEach((flipper,index)=>{
          const side=index%2?1:-1,front=index<2,phase=beat+(front?0:1.2);
          flipper.rotation.set(0,side*(.13+.27*Math.cos(phase))*(front?1:.55),
            side*(.07+.55*Math.sin(phase))*(front?1:.48),'YXZ');
        });
      }
      if(kind==='jelly'){m.position.set(7+i%3+.4*Math.sin(t),-1.15+.32*Math.sin(t*2),-10+i*.68);m.scale.y=.94+.19*Math.sin(t*5);}
      if(kind==='dolphin'){m.position.set(21+7*Math.cos(t),-.7+1.53*Math.sin(t*2.7),-13+7*Math.sin(t));m.rotation.set(.61*Math.cos(t*2.7),Math.PI-t,0,'YXZ');}
      if(kind==='gull'){m.position.set(-8+18*Math.cos(t*.6),7+i+.5*Math.sin(t),-15+16*Math.sin(t*.6));m.rotation.set(0,Math.PI-t*.6,.15*Math.sin(t));}
      if(kind==='crab'){const x=-13-i*.8+Math.sin(t)*.55,z=-2-i*.23;m.position.set(x,bed(x,z)+.14,z);}
    }
  };
}



