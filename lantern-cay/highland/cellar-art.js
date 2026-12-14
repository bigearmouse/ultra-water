import * as T from 'three';
import {sculpture} from '../world.js';
import {keep} from './ground.js';
import {walls,bars,depth,secrets,relics} from './cellar.js';

const oak=0x653d29,gold=0xefbb50,iron=0x222b36,blue=0x195570;
function shelves({box},x,z,width){
  box(oak,x,1.22,z,width,2.44,.34);
  const colors=[0x942e32,blue,0x304c39,0xab7141,0x583854];
  for(let row=0;row<5;row++){
    box(0x986543,x,.1+row*.46,z,width,.075,.53);
    const count=Math.floor(width/.15);
    for(let i=0;i<count;i++){
      const u=x+(i-(count-1)/2)*.15;
      const h=.28+.09*Math.sin(i*3+row);
      box(z===0&&i===6?gold:colors[(i+row*3)%5],u,.14+row*.46+h/2,z+(z?1:-1)*.18,.128,h,.13);
    }
  }
}
function build(root){
  root.add(sculpture(parts=>{
    const {box,rod,oval}=parts;
    for(let i=0;i<18;i++)for(let j=0;j<12;j++)
      box([0x656470,0x726f74,0x696b76][(i*i+j*7+i*j)%3],i-8.5,-.07,j-5.5,.99,.14,.99);
    box(iron,0,-.18,0,18,.2,12);
    for(const [x,z,w,d] of walls){
      box(0x383947,x,1.5,z,w,3,d);
      const n=Math.ceil(Math.max(w,d));
      for(let i=0;i<n;i++)for(let j=0;j<7;j++){
        const t=(i+.5)/n-.5;
        box([0x636172,0x535568,0x595d72,0x696979][(i+j*3)%4],
          x+(w>d?w*t:0),.21+j*.42,z+(w>d?0:d*t),w>d?w/n-.02:w+.05,.404,d>w?d/n-.02:d+.05);
      }
      box(0x968c82,x,2.94,z,w+.1,.13,d+.1);
    }
    for(const [x,z,w] of bars){
      for(let i=0;i<=10;i++)rod([x+w*(i/10-.5),0,z],[x+w*(i/10-.5),3,z],.04,.04,iron);
      for(const h of [.2,1.7,2.8])box(iron,x,h,z,w,.1,.15);
    }
    for(let i=0;i<5;i++)box(0x998b7c,0,.1+i*.2,-4.98-i*.18,1.9,.2,.2);
    box(oak,0,1.8,-5.76,1.9,2.36,.18);
    for(const y of [1.25,2.4])box(gold,0,y,-5.64,1.82,.08,.07);
    box(0x822f42,0,.012,-2.7,1.52,.024,4.25);
    for(const s of [-1,1])box(gold,s*.69,.029,-2.7,.04,.012,4.22);
    shelves(parts,-6,-5.57,5.1);
    for(const x of [5,6,7]){
      box(blue,x,1.67,-5.69,.92,2.38,.12);
      oval(gold,x,1.86,-5.58,.35,.35,.06);
      oval(blue,x+.11,1.96,-5.51,.28,.28,.05);
    }
    for(const x of [-7.9,-4.1,4.1,7.9,-2,2]){
      for(const z of [-5.42,5.42]){
        rod([x,0,z],[x,2.9,z],.23,.17,0x90888b,12);
        for(const y of [.15,2.64])rod([x,y,z],[x,y+.17,z],.31,.31,gold,12);
      }
    }
    for(const x of [-6,6]){
      box(x<0?0x8a343d:blue,x,.021,3,2,.04,4);
      for(let i=0;i<8;i++)box(gold,x,.048,1.24+i*.5,.18,.02,.18,0,.785);
    }
  },true));
  const panels=secrets.map(s=>{
    const panel=sculpture(parts=>{
      if(s.x<0)shelves(parts,0,0,2);
      else{
        parts.box(0x595d72,0,1.45,0,2,2.9,.36);
        parts.box(blue,0,1.5,-.2,1.45,2.5,.07);
        parts.oval(gold,0,1.5,-.28,.49,.49,.08);
        parts.oval(blue,.15,1.62,-.36,.38,.38,.04);
      }
    },true);
    root.add(panel);
    return panel;
  });
  const chests=relics.map(r=>{
    const base=sculpture(({box,oval})=>{
      box(oak,0,.26,0,1,.5,.64);
      for(const x of [-.38,.38])box(gold,x,.26,0,.08,.53,.67);
      for(let i=0;i<12;i++)oval(gold,(i%4-1.5)*.21,.52,Math.floor(i/4)*.15-.15,.11,.04,.1);
      box(gold,0,.38,-.34,.17,.19,.04);
    },true);
    base.position.set(r.x,0,r.z);
    const lid=sculpture(({box,oval})=>{
      box(oak,0,.09,-.32,1,.18,.65);
      for(const x of [-.38,.38])box(gold,x,.09,-.32,.08,.21,.68);
      oval(r.color,0,.2,-.32,.13,.09,.13);
    },true);
    base.add(lid);lid.position.set(0,.52,.32);root.add(base);
    return lid;
  });
  const ceiling=new T.Mesh(new T.BoxGeometry(18,.1,12),new T.MeshStandardMaterial({color:0x383747}));
  ceiling.position.y=3;root.add(ceiling);
  const lamp=new T.PointLight(0xffbe74,8,7);
  root.add(lamp);
  return (first,dt,time,p)=>{
    ceiling.visible=first;
    lamp.position.set(p.x-keep.x,2.35,p.z-keep.z);
    lamp.intensity=8+.35*Math.sin(time*6);
    secrets.forEach((s,i)=>{
      s.slide=T.MathUtils.damp(s.slide,Number(s.open),6,dt);
      panels[i].position.x=s.x+Math.sign(s.x)*2*s.slide;
    });
    chests.forEach((lid,i)=>lid.rotation.x=T.MathUtils.damp(lid.rotation.x,relics[i].found?1.8:0,7,dt));
  };
}
export function makeCellar(scene){
  const root=new T.Group();
  root.position.set(keep.x,depth,keep.z);scene.add(root);
  let update;
  return (active,first,dt,time,p)=>{
    root.visible=active;
    if(!active)return;
    update??=build(root);
    update(first,dt,time,p);
  };
}
