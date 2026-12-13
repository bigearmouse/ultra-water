import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {groundAnimalCollisions} from '../lantern-cay/highland/ground-animal-collisions.js';
import {registerTree,highlandBed,keep} from '../lantern-cay/highland/ground.js';

const animal=(kind,x,y,z)=>({kind,model:{position:new Vector3(x,y,z)}});

test('bear body stops short of trunks and cannot cross a castle wall',()=>{
  const x=110,z=-23,y=highlandBed(x,z);
  registerTree(x,z,1,7);
  const bear=animal('Bear',x-5,y,z);
  const collision=groundAnimalCollisions([bear]);
  assert.equal(collision.canMove(bear,x-3,y,z),true);
  assert.equal(collision.canMove(bear,x-2,y,z),false);
  assert.equal(collision.canMove(bear,x+5,y,z),false);
  bear.model.position.set(keep.x-15,keep.y,keep.z);
  assert.equal(collision.canMove(bear,keep.x-11.5,keep.y,keep.z),false);
  assert.equal(collision.canMove(bear,keep.x-5,keep.y,keep.z),false);
});

test('deer cannot move into or through another ground animal',()=>{
  for(const kind of ['Bear','Wolf']){
    const deer=animal('Deer',160,8,45),other=animal(kind,165,8,45);
    const collision=groundAnimalCollisions([deer,other]);
    assert.equal(collision.canMove(deer,161,8,45),true);
    assert.equal(collision.canMove(deer,163,8,45),false);
    assert.equal(collision.canMove(deer,170,8,45),false);
    assert.ok(collision.place(deer,165,45));
    assert.ok(deer.model.position.distanceTo(other.model.position)>=3);
  }
});

test('a multiplayer mount blocks approach but allows separating after a network update',()=>{
  const deer=animal('Deer',160,8,45);
  const collision=groundAnimalCollisions([deer]);
  collision.setPeers([{id:'other',state:{mode:'animal',species:'Wolf',vehicle:[162,8,45]}}],'self');
  assert.equal(collision.canMove(deer,161,8,45),false);
  assert.equal(collision.canMove(deer,159,8,45),true);
});
