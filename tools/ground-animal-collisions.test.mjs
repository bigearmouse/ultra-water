import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {groundAnimalCollisions} from '../lantern-cay/highland/ground-animal-collisions.js';
import {registerTree,registerTrailObstacle,highlandBed,keep} from '../lantern-cay/highland/ground.js';

const animal=(kind,x,y,z)=>({kind,model:{position:new Vector3(x,y,z)}});

for(const x of [148,152])registerTree(x,27,.85,20);
for(const kind of ['Giraffe','Zebra','Bear','Wolf','Deer']){
  test(kind+' can ride between trunks and beside another mount without crossing either',()=>{
    const mount={...animal(kind,150,8,30),mounted:true};
    const neighbor=animal('Giraffe',151.65,8,28);
    const collision=groundAnimalCollisions([mount,neighbor]);
    assert.ok(collision.canMove(mount,150,8,25));
    assert.equal(collision.canMove(mount,152,8,28),false);
    neighbor.model.position.set(180,8,28);
    assert.ok(collision.canMove(mount,150,8,25));
    assert.equal(collision.canMove(mount,148,8,27),false);
  });
}

for(const kind of ['Zebra','Giraffe']){
  test(kind+' must clear low trail obstacles and still avoid trunks in the air',()=>{
    const x=kind==='Zebra'?108:114,z=5,y=highlandBed(x,z);
    const mount={...animal(kind,x,y,z+3),safari:true};
    const collision=groundAnimalCollisions([mount]);
    registerTrailObstacle(x,y,z,2.65,.75,.68,.05);
    assert.equal(collision.canMove(mount,x,y,z+1.6),true);
    assert.equal(collision.canMove(mount,x,y,z),false);
    mount.model.position.set(x,y+1.2,z+1.6);
    assert.equal(collision.canMove(mount,x,y+1.2,z-1.6),true);
    registerTree(x,z-4,.6,7);
    assert.equal(collision.canMove(mount,x,y+1.2,z-4),false);
  });
}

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
