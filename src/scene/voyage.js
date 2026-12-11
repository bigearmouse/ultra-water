import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildHarbor } from './harbor.js';
import { islandHeight } from './islandHeight.js';

export class Voyage {
  constructor(scene, reef, out, camera, controls, setSun) {
    this.world = new T.Group();
    this.world.position.set(reef.x,0,reef.y);
    this.world.rotation.y = Math.atan2(out.x,out.y);
    scene.add(this.world);
    this.animateWildlife = buildHarbor(this.world);
    this.boat = new T.Group();
    this.world.add(this.boat);
    new GLTFLoader().load(import.meta.env.BASE_URL+'survey-launch.glb', ({scene: model}) => {
      model.traverse(o => o.layers.enable(1));
      this.boat.add(model);
    });
    this.boat.position.set(-4,0,5);
    this.camera=camera; this.controls=controls;
    this.points=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
    this.keys=new Set();
    this.speed=0; this.heading=.45; this.view=0; this.leg=0;
    this.route=[['Reef nursery',0,-15],['Dolphin grounds',24,-7],['Harbor pier',-12,1]];
    this.panel=document.querySelector('#voyage');
    const cameraButton=document.querySelector('#voyage-camera');
    const cameras=['Chase','Overhead','Dive'];
    const switchCamera=()=>{this.view=(this.view+1)%3;cameraButton.textContent=cameras[this.view];};
    cameraButton.onclick=switchCamera;
    const light=document.querySelector('#voyage-light');
    const skies=[['Day',56,115],['Sunset',4,260],['Twilight',-1.5,280]];
    let sky=0;
    light.onclick=()=>{sky=(sky+1)%skies.length;const [label,e,a]=skies[sky];light.textContent=label;setSun(e,a);};
    this.status=document.querySelector('#voyage-status');
    const driveKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
    window.addEventListener('keydown',e=>{
      if(!this.active || e.target.matches('input, select, textarea')) return;
      if(driveKeys.includes(e.code)){e.preventDefault();this.keys.add(e.code);}
      if(e.code==='KeyC'&&!e.repeat) switchCamera();
    });
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
    window.addEventListener('blur',()=>this.keys.clear());
    for(const button of document.querySelectorAll('[data-drive]')){
      button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);this.keys.add(button.dataset.drive);};
      button.onlostpointercapture=()=>this.keys.delete(button.dataset.drive);
    }
    this.look=new T.Vector3(); this.eye=new T.Vector3();
    this.world.updateMatrixWorld(true);
    this.samplePoints();
  }

  enable(active) {
    this.active=active;this.world.visible=active;this.controls.enabled=!active;
    this.panel.hidden=!active;document.body.classList.toggle('sailing',active);
    this.keys.clear();this.speed=0;
  }

  samplePoints() {
    this.boat.updateWorldMatrix(true,false);
    for(const [index, offset] of [[0,0],[1,-2.7],[2,2.7]]){
      this.points[index].set(0,0,offset).applyMatrix4(this.boat.matrixWorld);
    }
  }

  update(dt,t,query,wake) {
    wake.value.w=0;
    if(!this.active) return;
    this.animateWildlife(t);
    const held=(a,b)=>Number(this.keys.has(a)||this.keys.has(b));
    const thrust=held('KeyW','ArrowUp')-held('KeyS','ArrowDown');
    const turn=held('KeyA','ArrowLeft')-held('KeyD','ArrowRight');
    this.speed=T.MathUtils.damp(this.speed,thrust*(thrust<0?4:10),1.15,dt);
    this.heading+=turn*dt*(this.speed<-.2?-1:1)*1.05;
    const p=this.boat.position,dx=-Math.sin(this.heading),dz=-Math.cos(this.heading);
    const x=p.x+dx*this.speed*dt,z=p.z+dz*this.speed*dt;
    this.eye.set(x,0,z).applyMatrix4(this.world.matrixWorld);
    const onIslet=((x+25)/17)**2+((z+16)/15)**2<1;
    const onPier=Math.abs(x+17)<3.6 && z>-15 && z<4;
    if(islandHeight(this.eye.x,this.eye.z)<-1 && !onIslet && !onPier){p.x=x;p.z=z;}
    else this.speed=0;
    if(query.resultCount>=4){
      p.y=T.MathUtils.damp(p.y,query.result[4],5,dt);
      this.boat.rotation.x=T.MathUtils.damp(this.boat.rotation.x,Math.atan2(query.result[8]-query.result[12],5.4),4,dt);
    }
    this.boat.rotation.order='YXZ';this.boat.rotation.y=this.heading;
    this.boat.rotation.z=.025*Math.sin(t*1.6)+turn*this.speed*.008;
    this.samplePoints();
    wake.value.set(this.points[0].x,this.points[0].z,this.heading+this.world.rotation.y,Math.max(0,this.speed)/10);
    const distance=this.view===0?16:this.view===1?6:4;
    this.eye.set(p.x-dx*distance,p.y+[14,22,-2.5][this.view],p.z-dz*distance).applyMatrix4(this.world.matrixWorld);
    this.look.set(p.x+dx*3,p.y+(this.view===2?-2.8:.45),p.z+dz*3).applyMatrix4(this.world.matrixWorld);
    this.camera.position.copy(this.eye);this.camera.lookAt(this.look);this.controls.target.copy(this.look);
    const target=this.route[this.leg];
    let message='Survey complete · Free sailing';
    if(target){
      const range=Math.hypot(p.x-target[1],p.z-target[2]);
      const bearing=Math.atan2(target[1]-p.x,-(target[2]-p.z))+this.heading;
      const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(bearing/(Math.PI/4))%8+8)%8];
      message=arrow+' '+target[0]+' · '+Math.round(range)+' m';
      if(range<6)this.leg++;
    }
    this.status.textContent=message+'  |  '+Math.round(Math.abs(this.speed)*1.944)+' kn';
  }
}
