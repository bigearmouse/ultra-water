import * as T from 'three';
import {sculpture} from './world.js';

export function boatFittings(){
  return sculpture(({box,rod,oval})=>{
    const brass=0xb69259, teak=0x9e744e, iron=0x364b4b, rope=0xcfb483;
    box(teak,0,1.24,-1.01,1.78,.09,.43);
    box(iron,0,1.18,-.91,1.72,.12,.14);
    for(const x of [-.82,.81])rod([x,1.3,-1.23],[x,2.08,-1.23],.031,.031,brass);
    // Pedestal seat and wheel inside the wheelhouse, facing the bow.
    rod([.24,.68,.02],[.24,.91,.02],.09,.075,iron);
    box(teak,.24,.91,.02,.52,.09,.48);
    box(iron,.24,.98,.02,.52,.10,.46);
    box(teak,.24,1.14,.23,.51,.28,.07);
    rod([.24,.66,-.57],[.24,1.48,-.47],.075,.06,brass);
    // Aft cockpit: caulked boards, bench, engine hatch, and rope on a winch.
    for(let i=-5;i<=5;i++){
      box(i%2?0xc49a69:0xb68a5d,i*.215,.656,2.02,.204,.046,1.12);
    }
    box(iron,0,.71,2.04,.88,.08,.76);
    for(let i=-2;i<=2;i++)box(teak,i*.155,.77,2.04,.146,.056,.66);
    for(const side of [-1,1]){
      box(iron,.91*side,.83,2.13,.15,.33,.18);
      box(teak,.91*side,1.02,2.08,.37,.10,.84);
      // Rails follow the taper of the bow.
      const path=[[side*1.22,.72,-.94],[side*1.13,.79,-1.67],[side*.73,.89,-2.34],[0,1.02,-2.90]];
      for(let j=0;j<path.length;j++){
        const [x,y,z]=path[j];rod([x,y,z],[x,y+.45,z],.034,.031,brass);
        if(j){const [px,py,pz]=path[j-1];rod([px,py+.45,pz],[x,y+.45,z],.034,.034,brass);}
      }
      // A striped life ring on each cabin side, with a grab line.
      for(let j=0;j<24;j++){
        const a=j*Math.PI/12,b=(j+1)*Math.PI/12,x=side*.992;
        const circle=(angle,r)=>[x,1.12+r*Math.sin(angle),.40+r*Math.cos(angle)];
        rod(circle(a,.27),circle(b,.27),.074,.074,j%6<2?0xffe6b5:0xdb5234);
        rod(circle(a,.368),circle(b,.368),.018,.018,rope,5);
      }
      box(iron,side*.91,2.08,-.68,.20,.09,.22);
      oval(side>0?0x369c76:0xdf563d,side*.91,2.16,-.68,.082,.102,.084);
      for(const z of [-1.64,1.40]){
        box(iron,side*1.12,.72,z,.22,.05,.38);
        rod([side*1.12,.73,z],[side*1.12,.86,z],.046,.043,brass);
        rod([side*1.12,.87,z-.16],[side*1.12,.87,z+.16],.046,.036,brass);
      }
    }

    rod([0,.80,-1.86],[0,1.01,-1.86],.21,.22,iron);
    for(let j=0;j<32;j++){
      const a=j*Math.PI/8,b=(j+1)*Math.PI/8;
      const point=(angle,i)=>[.215*Math.cos(angle),.83+i*.005,-1.86+.215*Math.sin(angle)];
      rod(point(a,j),point(b,j+1),.022,.022,rope,5);
    }
  });
}




export function steeringWheel(){
  const radius=.208;
  const wheel=sculpture(({rod,oval})=>{
    const rim=a=>[radius*Math.cos(a),radius*Math.sin(a),0];
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18;
      rod(rim(a),rim(a+Math.PI/18),.024,.024,i===8||i===9?0xeac786:0x986138);
      if(i%6===0)rod([0,0,-.012],rim(a),.015,.012,0xb69259);
    }
    oval(0xd7ad68,0,0,0,.045,.045,.031);
  });
  wheel.position.set(.24,1.48,-.47);
  const grips=[new T.Vector3(.866*radius,.5*radius,.014),new T.Vector3(-.866*radius,.5*radius,.014)];
  return {wheel,grips};
}

// The Blender mesh uses vertex colors for both painted timber and its window panes.
export function glazeWheelhouse(mesh){
  const geometry=mesh.geometry.clone(),colors=geometry.attributes.color,positions=geometry.attributes.position;
  const timber=[],panes=[];
  for(let j=0;j<geometry.index.count;j+=3){
    const i=geometry.index.getX(j);
    const batch=colors.getZ(i)>colors.getX(i)?panes:timber;
    batch.push(i,geometry.index.getX(j+1),geometry.index.getX(j+2));
  }
  // Lower the window sill to give the seated skipper a view over the bow.
  for(let i=0;i<positions.count;i++){
    const y=positions.getY(i);
    positions.setY(i,y-.32*Math.max(0,1-Math.abs(y-1.7)/.7));
  }
  positions.needsUpdate=true;geometry.computeVertexNormals();
  geometry.setIndex(timber.concat(panes));geometry.clearGroups();
  geometry.addGroup(0,timber.length,0);geometry.addGroup(timber.length,panes.length,1);
  mesh.geometry=geometry;mesh.material=[mesh.material,new T.MeshStandardMaterial({color:0xc2efef,transparent:true,opacity:.09,roughness:.18,depthWrite:false})];
  return mesh;
}


export function launchDetails(roof,model){
  roof.add(sculpture(({rod,oval,box})=>{
    const brass=0xdca357;
    for(const x of [-.87,.87]){
      for(const z of [-1.04,-.08,.73]){
        rod([x,2.51,z],[x,2.68,z],.044,.027,brass);
        oval(brass,x,2.68,z,.045,.045,.045);
      }
      rod([x,2.68,-1.04],[x,2.68,.73],.03,.03,0xffe8bc);
    }
    box(0x703c2c,0,2.556,.23,1.09,.055,.78);
    for(let i=-3;i<=3;i++)box(i%2?0xd48847:0xeaa156,i*.145,2.594,.23,.136,.036,.71);
    for(const x of [-.47,.47])box(brass,x,2.62,.23,.043,.028,.76);
    rod([0,2.53,-.86],[0,2.65,-.86],.15,.078,brass,16);
  },true));
  model.add(sculpture(({rod,oval})=>{
    oval(0xdca357,0,3.26,-.86,.075,.075,.075);
    const ring=(y,r,h,color)=>rod([0,y,1.56],[0,y+h,1.56],r,r,color,24);
    ring(2.28,.294,.066,0x243a40);
    ring(2.346,.247,.006,0xc79755);
    ring(2.352,.216,.004,0x142126);
    ring(1.26,.272,.047,0xc79755);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,x=.26*Math.sin(a),z=1.56+.26*Math.cos(a);
      rod([x,1.32,z],[x,2.02,z],.013,.013,0x114745);
    }
  }));
  model.children.find(child=>/^Signal[ _]flag$/i.test(child.name))?.removeFromParent();
  const geo=new T.PlaneGeometry(.56,.27,16,4);
  const {position,uv}=geo.attributes;
  const flag=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xff532b,side:T.DoubleSide}));
  flag.position.set(.04,3.09,-.86);
  geo.boundingSphere=new T.Sphere(new T.Vector3(),.8);
  model.add(flag);
  return (t,speed)=>{
    const wind=Math.min(1,Math.abs(speed)/8);
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i),v=uv.getY(i)-.5,ripple=Math.sin(u*8-t*6);
      position.setXYZ(i,u*(.53-.29*wind),v*(.27-.09*u)-.08*u*(1-wind)+.023*u*ripple,
        u*(.46*wind+.085*ripple+.022*Math.sin(16*u-11*t+v)));
    }
    position.needsUpdate=true;geo.computeVertexNormals();
  };
}
