import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {harborMiddleware} from '../harbor-server.js';
import {generate,normalize,worldIslands,mountainY} from '../lantern-cay/world-seed.js';
import {coursesFor} from '../lantern-cay/regatta.js';

test('Classic saves and repeatable worlds',()=>{
  const old=generate('CLASSIC');
  assert.deepEqual([old.x,old.z,old.key],[-6,-40,'wonder-cay:starfall']);
  assert.equal(normalize(' p-cay '),'P-CAY');
  assert.equal(normalize('a/b'),'');
  assert.equal(generate('F-TEST').weather,'Snow');
  assert.notDeepEqual(generate('F-TEST').finds,generate('P-TEST').finds);
  for(let i=0;i<500;i++){
    const code='SEED-'+i;
    const layout=generate(code);
    assert.deepEqual(layout,generate(code));
    assert.equal(new Set(layout.finds.map(([n])=>n)).size,5);
    for(const [,x,z] of layout.finds)assert.ok(Math.hypot(x,z)<8);
    const islands=worldIslands(layout,[]);
    assert.ok(islands.length>=3);
    for(const a of islands)assert.ok(Math.hypot(a.x-layout.x,a.z-layout.z)>Math.max(a.rx,a.rz)+18);
    assert.equal(mountainY(4,7,7,layout),7);
    for(const path of Object.values(coursesFor(code)))assert.deepEqual(path[0],path.at(-1));
  }
});

test('same world shares a harbor and race, different worlds are isolated',async t=>{
  const server=createServer(harborMiddleware());
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const url='http://127.0.0.1:'+server.address().port+'/api/harbor';
  async function send(world,op='join',p={}){
    const res=await fetch(url,{method:'POST',body:JSON.stringify({world,op,id:p.id,token:p.token,ride:'Wolf',type:'Land'})});
    assert.equal(res.status,200);return res.json();
  }
  const a=await send('T-CAY'),b=await send('t-cay'),c=await send('P-CAY');
  assert.equal(b.players.length,2);assert.equal(c.players.length,1);
  await send(a.world,'ready',a);await send(b.world,'ready',b);
  const start=await send(a.world,'start',a);
  assert.equal(start.race.entries.length,2);
  assert.equal((await send(b.world,'sync',b)).race.id,start.race.id);
  assert.equal((await send(c.world,'sync',c)).race,null);
});
