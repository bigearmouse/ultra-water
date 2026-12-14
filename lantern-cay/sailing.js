const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export const sailingShip=5;
import {world} from './world-seed.js';
export const windFrom=world.wind;
export function windAngle(heading){
  return Math.atan2(Math.sin(windFrom-heading),Math.cos(windFrom-heading));
}
export function sailDrive(heading,raised,trim){
  const angle=Math.abs(windAngle(heading));
  const optimal=clamp((angle-.30)*.52,.14,1.38);
  const efficiency=Math.max(.06,Math.cos((trim-optimal)*1.65)**2);
  const pointing=clamp((angle-.68)/.47,0,1);
  const reach=.77+.23*Math.sin(angle);
  return {speed:8.1*raised*pointing*reach*efficiency,efficiency,pointing,optimal};
}
