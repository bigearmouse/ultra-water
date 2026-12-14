import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {harborMiddleware} from '../harbor-server.js';
import {courses} from '../lantern-cay/regatta.js';
import {raceStatus} from '../lantern-cay/race-status.js';

test('a close finish shows the time difference to both players',()=>{
  const entries=[{name:'Chrome',finish:78339},{name:'Edge',finish:78314}];
  const race={type:'Air',entries,done:1};
  for(const player of entries){
    assert.equal(raceStatus(race,player,0,''),'Results · 1. Edge 78.314s · 2. Chrome 78.339s');
  }
});

for(const [type,rides] of [
  ['Water',['Boat','Dolphin']],['Land',['Wolf','On foot']],
  ['Land',['Zebra','Giraffe']],['Air',['Airplane','Eagle']]
]){
  test(type+' two-player standings and finish flag · '+rides.join(' vs '),async t=>{
    let now=1_000_000;
    t.mock.method(Date,'now',()=>now);
    const server=createServer(harborMiddleware());
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    t.after(()=>new Promise(resolve=>server.close(resolve)));
    const url='http://127.0.0.1:'+server.address().port+'/api/harbor';
    async function post(message){
      const res=await fetch(url,{method:'POST',body:JSON.stringify(message)});
      assert.equal(res.status,200);return res.json();
    }
    async function join(name,ride){
      const {id,token}=await post({op:'join',profile:{name}});
      const send=(op,data)=>post({id,token,op,...data});
      await send('ready',{type,ride});
      return {id,send,ride};
    }
    const a=await join('Amber',rides[0]), b=await join('Coral',rides[1]);
    const {race}=await a.send('start');
    const points=courses[type];
    const modes={Boat:'helm',Airplane:'flight','On foot':'walk'};
    function move(player,[x,z],y=55){
      const pose=[x,y,z,0];
      return player.send('sync',{raceId:race.id,state:{mode:modes[player.ride]??'animal',species:player.ride,boat:pose,avatar:pose,vehicle:[...pose,0,0]}});
    }
    async function hud(player){
      const data=await player.send('sync');
      return raceStatus(data.race,data.race.entries.find(e=>e.id===player.id),data.now,'');
    }
    assert.match(await hud(a),/starts in 5/);
    now=race.start+100;
    await move(a,points.at(-1)); // Start and finish share a location.
    assert.match(await hud(a),/Gate 2 /);
    await move(b,points[0]);
    const [gx,gz]=points[1];
    await move(b,[gx+8,gz]);
    assert.match(await hud(b),/Rank 1\/2/);
    assert.match(await hud(a),/Rank 2\/2/);
    for(const point of points.slice(1,-1)){
      now+=500;await move(a,point);await move(b,point);
    }
    const [fx,fz]=points.at(-1);
    await move(a,[fx+3.1,fz]);await move(b,[fx+3.2,fz]);
    if(type==='Air')await move(b,[fx,fz],50);
    assert.match(await hud(b),/Touch flag|Touch finish/);
    now=race.start+12000;
    await move(b,[fx,fz]);
    assert.equal(await hud(b),'Results · 1. Coral 12.0s');
    assert.match(await hud(a),/Rank 2\/2.*1\. Coral 12\.0s/);
    now+=2500;await move(a,[fx,fz]);
    for(const player of [a,b])assert.equal(await hud(player),'Results · 1. Coral 12.0s · 2. Amber 14.5s');
  });
}
