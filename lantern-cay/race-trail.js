import * as T from 'three';
import {courses} from './regatta.js';
import {bed} from './world.js';

export function raceTrail(scene) {
  const arrow = new T.Shape();
  arrow.moveTo(0,1.35);
  arrow.lineTo(-.9,-.7);
  arrow.lineTo(0,-.12);
  arrow.lineTo(.9,-.7);
  arrow.closePath();
  const geometry = new T.ShapeGeometry(arrow).rotateX(-Math.PI/2);
  const material = new T.MeshBasicMaterial({side:T.DoubleSide, toneMapped:false});
  const normal = new T.Color(0x68cfc7), active = new T.Color(0xffcf42);
  const pose = new T.Object3D();
  let mesh, courseType, highlighted;
  let legs = [];
  return function update(type,next) {
    if(!type){if(mesh)mesh.visible=false;return;}
    if(type!==courseType){
      if(mesh){scene.remove(mesh);mesh.dispose();}
      courseType=type;highlighted=-1;legs=[];
      const points=courses[type], [x,z]=points[0];
      let from=[x,z+12];
      const matrices=[];
      for(const [leg,to] of points.entries()){
        const dx=to[0]-from[0],dz=to[1]-from[1];
        const count=Math.ceil(Math.hypot(dx,dz)/(type==='Air'?9:4));
        for(let i=0;i<count;i++){
          const t=(i+.5)/count, px=from[0]+dx*t,pz=from[1]+dz*t;
          const y=type==='Air'?53:type==='Land'?bed(px,pz)+.5:.65;
          pose.position.set(px,y,pz);
          pose.rotation.set(0,Math.atan2(-dx,-dz),0);
          pose.rotateX(.24);
          pose.scale.setScalar(type==='Air'?2.1:1);
          pose.updateMatrix();matrices.push(pose.matrix.clone());legs.push(leg);
        }
        from=to;
      }
      mesh=new T.InstancedMesh(geometry,material,matrices.length);
      matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
      scene.add(mesh);
    }
    mesh.visible=true;
    if(next!==highlighted){
      highlighted=next;
      legs.forEach((leg,i)=>mesh.setColorAt(i,leg===next?active:normal));
      mesh.instanceColor.needsUpdate=true;
    }
  };
}
