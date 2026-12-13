import {courses} from './regatta.js';

export function raceStatus(race,racer,now,direction){
    const course=courses[race.type];
    const remaining=Math.ceil((race.start-now)/1000);
    const ranked=race.entries.filter(e=>e.finish!==null).sort((a,b)=>a.finish-b.finish);
    const rounded=ranked.map(e=>(e.finish/1000).toFixed(1));
    const results=ranked.map((e,i)=>{
      const close=rounded[i]===rounded[i-1]||rounded[i]===rounded[i+1];
      return (i+1)+'. '+e.name+' '+(close?(e.finish/1000).toFixed(3):rounded[i])+'s';
    }).join(' · ');
    if(race.done!==null||racer?.finish!=null)return ranked.length?'Results · '+results:'Race ended';
    else if(remaining>0)return 'Race starts in '+remaining;
    else if(racer){
      const order=[...race.entries].sort((a,b)=>Number(a.withdrawn)-Number(b.withdrawn)||(a.finish??Infinity)-(b.finish??Infinity)||b.next-a.next||a.distance-b.distance||a.lane-b.lane);
      return race.type+' · Rank '+(order.findIndex(e=>e.id===racer.id)+1)+'/'+order.length+' · '+((now-race.start)/1000).toFixed(1)+'s · '+(racer.next===course.length-1?(race.type==='Air'?'Touch flag at 55 m · ':'Touch finish flag · '):'')+'Gate '+(racer.next+1)+' / '+course.length+' · '+direction+(ranked.length?' · Finished: '+results:'');
    }else return 'Harbor regatta underway';
}
