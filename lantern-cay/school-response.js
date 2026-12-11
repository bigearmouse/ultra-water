import {MathUtils} from 'three';

export function makeSchoolResponse({
  radius=2.6,retreat=5.1,linger=1.15,reactRate=7,releaseRate=1.5,escapeRate=2.1,returnRate=.95
}={}){
  const school={x:0,z:0,alarm:0,hold:0,awayX:0,awayZ:0,update};
  function update(dt,center,members,swimmers){
    let nearest=Infinity,threat=null;
    for(const swimmer of swimmers){
      for(const fish of members){
        const dx=fish.x+school.x-swimmer.x,dz=fish.z+school.z-swimmer.z;
        const distance=Math.hypot(dx,(fish.y-swimmer.y)*1.3,dz);
        if(distance<nearest){nearest=distance;threat=swimmer;}
      }
    }
    if(nearest<radius){
      const dx=center.x+school.x-threat.x,dz=center.z+school.z-threat.z;
      const length=Math.hypot(dx,dz);
      if(length>.06){school.awayX=dx/length;school.awayZ=dz/length;}
      else if(!school.awayX&&!school.awayZ){school.awayX=1;}
      school.hold=linger;
    }else school.hold=Math.max(0,school.hold-dt);
    school.alarm=MathUtils.damp(school.alarm,school.hold>0?1:0,school.hold>0?reactRate:releaseRate,dt);
    const distance=retreat*school.alarm;
    const response=school.hold>0?escapeRate:returnRate;
    school.x=MathUtils.damp(school.x,school.awayX*distance,response,dt);
    school.z=MathUtils.damp(school.z,school.awayZ*distance,response,dt);
  }
  return school;
}

