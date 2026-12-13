export const rides = {
  Water: ['Boat','Shark','Turtle','Dolphin','Swim'],
  Land: ['On foot','Deer','Bear','Wolf'],
  Air: ['Airplane','Eagle','Wingsuit','Mushroom helicopter']
};
function circuit(cx,cz,rx,rz) {
  const gates=Array.from({length:12},(_,i)=>{
    const angle=i*Math.PI/6;
    return [Math.round(cx-rx*Math.cos(angle)),Math.round(cz-rz*Math.sin(angle))];
  });
  return [...gates,gates[0]];
}
export const courses={
  Water:[[42,-23],[49,-50],[82,-81],[131,-93],[180,-81],[216,-51],[231,-8],[221,36],[183,68],[131,79],[79,68],[45,40],[29,18],[31,-5],[42,-23]],
  Land:circuit(131,-8,62,46),
  Air:circuit(47,0,178,117)
};
export const grid=lane=>[3+lane*3.6,2+lane*.8];
export function raceMode(state){
  if(!state)return '';
  return state.mode==='animal'?state.species:({helm:'Boat',walk:'On foot',swim:'Swim',dive:'Swim',flight:'Airplane',glide:'Wingsuit',helicopter:'Mushroom helicopter'})[state.mode];
}
