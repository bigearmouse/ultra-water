import {sculpture} from '../world.js';

const brass=0xe4b45c, oak=0x633720, velvet=0x92283c, enamel=0x166070, iron=0x30383c;

export function decorateCastle(castle){
  const gate=castle.getObjectByName('CourtGate');
  const leaves=[-1,1].map(side=>{
    const leaf=sculpture(({box,oval})=>{
      for(let i=0;i<16;i++){
        const u=(i+.5)*2.35/16;
        const h=1.48+Math.sqrt(2.35**2-(2.35-u)**2);
        box([oak,0x80442b,0x723c25][i%3],-side*u,h/2,0,.145,h,.15);
      }
      for(const face of [-1,1]){
        for(const y of [.45,1.88,2.24]){
          box(iron,-side*1.17,y,face*.09,2.28,.12,.045);
          for(let i=0;i<8;i++)oval(brass,-side*(.15+i*.29),y,face*.12,.032,.032,.022);
        }
        box(brass,-side*2.24,1.95,face*.09,.048,3.68,.035);
        box(iron,-side*2,1.23,face*.11,.32,.32,.06,0,0,Math.PI/4);
        oval(brass,-side*2,1.23,face*.18,.093,.093,.095);
      }
    },true);
    leaf.position.set(side*2.35,0,-3.3);
    castle.add(leaf);
    return leaf;
  });
  castle.add(sculpture(({box,rod,oval})=>{
    // Woven runner and gilded sunburst in the audience chamber.
    box(velvet,0,.135,-5.1,2.66,.024,4.34);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      box(brass,.47*Math.sin(a),.15,-5.1+.47*Math.cos(a),.054,.006,i%2?.29:.54,0,a);
    }
    oval(brass,0,.15,-5.1,.28,.012,.28);
    box(oak,0,.44,-7.1,1.38,.63,1.06);
    box(velvet,0,.81,-7.1,1.18,.16,.97);
    box(velvet,0,1.56,-7.55,1.25,1.76,.18);
    for(let i=-3;i<=3;i++){
      const y=2.44+.12*(3-Math.abs(i));
      box(brass,i*.18,(2.3+y)/2,-7.55,.18,y-2.3,.22);
      oval(brass,i*.18,y,-7.55,.075,.105,.075);
    }
    for(const s of [-1,1]){
      for(const x of [1.14,1.24])box(brass,s*x,.15,-5.1,.035,.007,4.32);
      for(const z of [-7.55,-6.67]){
        const h=z===-7.55?2.62:1.16;
        rod([s*.64,.12,z],[s*.64,h,z],.105,.068,brass,12);
        oval(brass,s*.64,h,z,.116,.136,.116);
      }
      box(oak,s*.64,1.08,-7.1,.19,.13,.99);
      // Leaded windows flank the arched oak doors.
      const x=s*4.15;
      box(iron,x,1.92,-3.3,2.25,3.8,.17);
      for(let i=-2;i<=2;i++)for(let j=0;j<8;j++){
        const u=i*.42;
        const y=.32+.43*j;
        if(y>2.4+Math.sqrt(1.12**2-u*u))continue;
        box(Math.abs(i)+Math.abs(j-4)===2?brass:(i+j)%2?enamel:0x35899a,x+u,y,-3.3,.39,.4,.19);
      }
      for(const dx of [1.8,4.8]){
        box(enamel,s*dx,2.34,-8.45,1.04,2.42,.08);
        box(brass,s*dx,2.45,-8.39,.51,.51,.044,0,0,Math.PI/4);
        rod([s*dx-.66,3.55,-8.39],[s*dx+.66,3.55,-8.39],.05,.05,brass);
      }
      for(let i=0;i<5;i++){
        const u=s*(3.06+i*.32);
        rod([u,1.06,-6.4],[u,1.34,-6.4],.045,.085,brass);
        oval(0xf4e3b8,u,1.08,-6.13,.144,.018,.115);
      }
    }
  },true));
  return (outer,inner)=>{
    gate.rotation.y=-outer;
    leaves[0].rotation.y=inner;
    leaves[1].rotation.y=-inner;
  };
}
