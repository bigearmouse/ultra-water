import {sailingShip,windAngle} from './sailing.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as T from 'three';
import boatTypesAsset from './boat-types.glb?url';

const models=new Map([[1,'FishingBoat'],[3,'SteamBoat'],[4,'PirateBoat'],[5,'SailingShip']]);
let asset;
export function applyBoatStyle(boat,index){
  const name=models.get(index);
  if(!name)return ()=>{};
  const style=new T.Group();
  style.name='SelectedBoatStyle';boat.add(style);
  const ready=asset??=new GLTFLoader().loadAsync(boatTypesAsset).catch(error=>{
    console.warn('Boat styles could not load',error);
    asset=undefined;
    return null;
  });
  ready.then(data=>{
    const model=data?.scene.getObjectByName(name);
    if(!model||style.parent!==boat)return;
    const copy=model.clone();
    copy.traverse(mesh=>{if(mesh.isMesh)mesh.castShadow=mesh.receiveShadow=true;});
    style.add(copy);
    if(index===sailingShip){
      const sails=[];
      copy.updateMatrixWorld(true);
      copy.traverse(mesh=>{
        if(!mesh.isMesh||!(/^(fff2d2|e5cca4)(\.|$)/i.test(mesh.material.name)))return;
        const main=mesh.material.name.toLowerCase().startsWith('fff2d2');
        // Bake the exported mesh into boat coordinates so each sail can pivot around its tack.
        const geometry=mesh.geometry.clone().applyMatrix4(copy.matrixWorld.clone().invert().multiply(mesh.matrixWorld));
        geometry.applyMatrix4(copy.matrix);
        const pivot=new T.Vector3(0,main?1.96:1.67,main?-.76:-1.64);
        geometry.translate(-pivot.x,-pivot.y,-pivot.z);
        const canvas=new T.Mesh(geometry,mesh.material);
        canvas.position.copy(pivot);canvas.castShadow=true;canvas.receiveShadow=true;
        sails.push(canvas);mesh.visible=false;
      });
      style.add(...sails);
      style.userData.sails=sails;
      updateSailRig(boat);
    }
    updateDefaultHull(boat);
  });
  return ()=>{style.userData.sails?.forEach(sail=>sail.geometry.dispose());style.removeFromParent();updateDefaultHull(boat);};
}

export function updateDefaultHull(boat){
  const base=boat.getObjectByName('CabinLaunchBody');
  if(base)base.visible=!boat.getObjectByName('SelectedBoatStyle')?.children.length;
}

export function updateSailRig(boat){
  const sails=boat.getObjectByName('SelectedBoatStyle')?.userData.sails;
  if(!sails)return;
  const {raised=0,trim=.63}=boat.userData.sailing??{};
  const side=windAngle(boat.rotation.y)<0?1:-1;
  for(const sail of sails){
    sail.scale.y=.035+.965*raised;
    sail.scale.z=.25+.75*raised;
    sail.rotation.y=side*trim;
  }
}
