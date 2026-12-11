export function makeThumbstick(base){
  const knob=base.firstElementChild;
  let owner=null,cx=0,cy=0,radius=1;
  const axis={forward:0,left:0,reset};

  function reset(){
    const id=owner;
    owner=null;
    axis.forward=axis.left=0;
    knob.style.transform='';
    base.classList.remove('held');
    if(id!==null&&base.hasPointerCapture(id))base.releasePointerCapture(id);
  }
  function track(e){
    if(e.pointerId!==owner)return;
    const x=(e.clientX-cx)/radius,y=(e.clientY-cy)/radius;
    const distance=Math.hypot(x,y),length=Math.min(distance,1);
    const nx=x/(distance||1),ny=y/(distance||1);
    const strength=Math.max(0,(length-.09)/.91);
    axis.left=-nx*strength;
    axis.forward=-ny*strength;
    knob.style.transform='translate('+nx*length*radius+'px,'+ny*length*radius+'px)';
  }
  base.addEventListener('pointerdown',e=>{
    if(owner!==null||e.button!==0)return;
    e.preventDefault();
    const bounds=base.getBoundingClientRect();
    cx=bounds.left+bounds.width/2;cy=bounds.top+bounds.height/2;
    radius=(bounds.width-knob.offsetWidth)/2;
    owner=e.pointerId;base.setPointerCapture(owner);base.classList.add('held');track(e);
  });
  base.addEventListener('pointermove',track);
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    base.addEventListener(event,e=>{if(e.pointerId===owner)reset();});
  }
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  window.addEventListener('resize',reset);
  return axis;
}
