import * as T from 'three';
import {world,stream} from './world-seed.js';

const {sin,cos,PI}=Math;
const tau=PI*2;

// Build continuous rings with shared vertices. Adjacent faces share the same
// normal, even along the seam of a sponge or the lip of a coral shelf.
function colony(kind,random){
  const xyz=[],colors=[],faces=[];
  const shade=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t);
  function rings(n,rows,point){
    const base=xyz.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
      const [x,y,z,c]=point(tau*i/n,j/rows,j);
      xyz.push(x,y,z);colors.push(c.r,c.g,c.b);
      if(!j)continue;
      const a=base+(j-1)*n+i,b=base+(j-1)*n+(i+1)%n;
      faces.push(a,a+n,b,b,a+n,b+n);
    }
  }
  function stone(x,y,z,w,h,d,phase){
    rings(22,12,(a,t)=>{
      const f=1+.14*sin(3*a+phase+2*t)+.075*cos(6*a-6*t)+.061*sin(t*16+a*3);
      const r=Math.pow(Math.max(.00001,sin(PI*t)),.72)*f;
      const v=-cos(PI*t);
      return [x+w*(r*cos(a)+v*.12),y+h*(v+.08*sin(4*a+phase)*r),z+d*r*sin(a),
        shade(0x17384b,0x578983,t*t).multiplyScalar(.87+.14*sin(16*t+4*a))];
    });
  }
  stone(.48,-1.25,0,1.4,1.67,1.22,kind);
  stone(-.06,-.34,0,1.06,.76,.91,kind+1);
  stone(-.51,-.22,-.32,.58,.59,.49,kind+2);
  if(kind===0){
    function branch(x,y,z,d,len,r,depth){
      const bend=(random()-.5)*.56,drift=(random()-.5)*.29;
      const point=t=>[x+sin(d+bend*t)*len*t,y+cos(d+bend*t)*len*t,z+drift*t];
      rings(7,5,(a,t)=>{
        const [u,v,w]=point(t),rad=r*(1-.41*t)*(depth||t<1?1:.08);
        return [u+cos(a)*rad*cos(d),v-cos(a)*rad*sin(d),w+rad*sin(a),
          shade(0xea3856,0xffbf7d,(4-depth+t)**2/25)];
      });
      if(depth){
        branch(...point(1),d*.72+bend-.4,len*.79,r*.72,depth-1);
        branch(...point(.74),d*.77+bend+.5,len*.76,r*.67,depth-1);
      }
    }
    for(let i=-1;i<=1;i++)branch(.19*i,.12,i*.12,.61*i,.54,.094,4);
  }
  if(kind===1){
    const profile=[[0,.08],[.3,.12],[.62,.14],[.84,.15],[.96,.19],[1,.18],[1,.14],[.95,.126],[.84,.116],[.56,.09],[.48,.001]];
    for(let i=0;i<8;i++){
      const a=i*2.4,h=.98+random()*.76,r=.2+.47*random();
      rings(22,profile.length-1,(u,t,j)=>{
        const [v,w]=profile[j],flute=w*(1+.084*sin(7*u+v*2)+.052*sin(u*3));
        const reach=r*(.6+v*.68);
        return [cos(a)*reach+flute*cos(u),h*v+.032*v*sin(3*u+a),sin(a)*reach+flute*sin(u),
          j<6?shade(0x681cb8,0xff90cf,v**4):shade(0xf691f2,0x280744,Math.min(1,(j-6)*.45))];
      });
    }
  }
  if(kind===2){
    for(let i=0;i<9;i++){
      const a=i*2.4,base=.22+i*.106,radius=.74-.027*i;
      rings(38,7,(u,t)=>{
        const f=u+a,r=radius*(.006+t)*(.95+.08*cos(6*f)+.047*sin(11*f));
        const ripple=.08*sin(5*f)+.034*sin(12*u-a)+.055*sin(2*u);
        return [.36*cos(a)+r*cos(u),base+t*t*(.24+ripple)+.07*r*cos(f),.34*sin(a)+r*sin(u),
          shade(0xd34026,0xffcb62,t**4).multiplyScalar(.88+.12*sin(19*f))];
      });
    }
  }
  if(kind===3){
    for(let i=0;i<17;i++){
      const a=i*2.4,h=.84+random()*1.68;
      rings(6,12,(u,t)=>{
        const reach=.19+t*.57+.14*sin(t*6+i),r=.099*sin(.001+t*3.14)**.6;
        const width=r*cos(u),curl=r*(.18*sin(u)+.56*cos(u)*sin(t*12+i));
        return [cos(a)*(reach+curl)-sin(a)*width+.15*t*t,h*t+.13,
          sin(a)*(reach+curl)+cos(a)*width,shade(0x035553,0x69e099,t)];
      });
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(faces);g.computeVertexNormals();return g;
}

export function reefGarden(group,ground,clock){
  const random=stream(world.code,'coral-garden'),dummy=new T.Object3D();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide});
  material.onBeforeCompile=s=>{
    s.uniforms.tide=clock;
    s.vertexShader='uniform float tide;varying vec3 localReef;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float kelp=step(color.r,.19)*step(.055,color.g)*smoothstep(.26,2.4,position.y);
      transformed.x+=kelp*.23*sin(tide*1.64+position.y+instanceMatrix[3].x);
      localReef=(instanceMatrix*vec4(transformed,1.)).xyz;
    `);
    s.fragmentShader='uniform float tide; varying vec3 localReef;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 q=localReef;
      float pores=sin(q.x*75.+q.y*43.)*sin(q.z*89.-q.x*34.);
      float light=sin(q.x*3.+q.y*2.+sin(q.z*4.+tide))+cos(q.z*3.+q.y*2.+tide*.8);
      diffuseColor.rgb*=.91+.09*pores+.32*pow(1.-min(abs(light),1.),4.);
    `);
  };
  for(let k=0;k<4;k++){
    const count=[20,27,26,34][k],mesh=new T.InstancedMesh(colony(k,random),material,count);
    for(let i=0;i<count;i++){
      const a=random()*tau,r=3.7+random()*9.7,x=-6+r*cos(a),z=-40+r*sin(a);
      if(Math.abs(x+6)<2.9&&Math.abs(z+40)<6||world.finds.some(([,u,v])=>Math.hypot(x+6-u,z+40-v)<1.57)){i--;continue;}
      dummy.position.set(x,ground(x,z)-.09,z);
      dummy.rotation.y=-a+(random()-.5)*1.2;
      const size=.52+random()*.79;
      dummy.scale.set(size*(.85+random()*.49),size,size);
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,new T.Color().setHSL(random(),.54,.82+random()*.17));
    }
    group.add(mesh);
  }
}

// Small bottom dwellers use a separate stream so their positions never affect treasure rolls.
export function tidePools(group,ground,clock){
  const random=stream(world.code,'tide-pools');
  const dummy=new T.Object3D();

  for(let kind=0;kind<3;kind++){
    const points=[],colors=[],indices=[];
    function ribbon(rows,cols,point){
      const start=points.length/3;
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const [x,y,z,color]=point(i/cols,j/rows);
        points.push(x,y,z);colors.push(color.r,color.g,color.b);
        if(!i||!j)continue;
        const p=start+j*(cols+1)+i;
        indices.push(p-cols-2,p-1,p,p-cols-2,p,p-cols-1);
      }
    }
    if(kind===0){
      // Five curved arms and a raised ridge of pale tubercles.
      for(let k=0;k<5;k++)ribbon(12,6,(u,t)=>{
        const a=tau*k/5+.4*t*t;
        const r=.018+.35*t,w=(u-.5)*.22*(1-.97*t);
        return [r*cos(a)-w*sin(a),.018+.108*sin(PI*u)*(1-.92*t),r*sin(a)+w*cos(a),
          new T.Color(Math.abs(u-.5)<.05&&Math.cos(12*PI*t)>.4?0xffdc87:0xff642a)];
      });
    }else if(kind===1){
      for(let k=0;k<28;k++){
        const a=k*2.4,h=.15+random()*.26,r=.18*random();
        ribbon(6,6,(u,t)=>{
          const w=.025*(1-.42*t)*(t===1?.05:1),d=r+.13*t*t;
          return [d*cos(a)+w*cos(tau*u),h*t,d*sin(a)+w*sin(tau*u),
            new T.Color(0x962a86).lerp(new T.Color(0xffb3a9),t**3)];
        });
      }
    }else{
      for(let k=0;k<10;k++){
        const x=random()-.5,z=random()-.5,r=.025+.093*random();
        const c=new T.Color([0x547475,0x758f82,0xabc0a8,0xc4ac88][k%4]);
        ribbon(4,8,(u,t)=>[x+r*cos(u*tau)*sin(PI*t),.02-r*.64*cos(PI*t),z+r*sin(u*tau)*sin(PI*t),c]);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    if(kind===1)mat.onBeforeCompile=s=>{
      s.uniforms.tide=clock;
      s.vertexShader='uniform float tide;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x+=pow(max(position.y,0.),2.)*.55*sin(2.*tide+position.z*7.+instanceMatrix[3].x);');
    };
    const mesh=new T.InstancedMesh(geo,mat,[18,30,104][kind]);
    for(let j=0;j<mesh.count;j++){
      const a=random()*tau,r=2.6+random()*5.15,x=-6+cos(a)*r,z=-40+sin(a)*r;
      if(Math.abs(x+6)<2.3&&Math.abs(z+40)<5.5){j--;continue;}
      dummy.position.set(x,ground(x,z)+.008,z);dummy.rotation.y=a;
      dummy.scale.setScalar(.62+random()*.96);dummy.updateMatrix();
      mesh.setMatrixAt(j,dummy.matrix);
    }
    group.add(mesh);
  }
}

// Translucent bells contract at the rim before the trailing filaments catch up.
export function moonJellies(group,clock){
  const geo=new T.SphereGeometry(.46,32,16,0,tau,0,PI*.57);
  const mat=new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      uniform float clock; varying vec2 st;
      void main(){
        st=uv;
        vec3 p=position;
        float rim=1.-uv.y;
        p.xz*=1.+.13*rim*sin(clock*2.7+rim)+.048*cos(uv.x*75.398)*rim;
        p.y*=.68;
        p.y+=.044*rim*sin(uv.x*50.265+clock);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      void main(){
        float rib=pow(abs(cos(25.1327*st.x)),14.);
        float edge=1.-smoothstep(.0,.095,st.y);
        gl_FragColor=vec4(mix(vec3(.29,.75,.99),vec3(.98,.64,.94),st.y),.19+.33*rib+.44*edge);
      }`
  });
  const strands=[];
  for(let i=0;i<18;i++){
    const a=i*tau/18;
    for(let j=0;j<14;j++)for(const t of [j/14,(j+1)/14]){
      const r=.32-.15*t+.044*sin(t*10+a);
      strands.push(r*cos(a),-.037-t*(.74+.24*sin(a*4)),r*sin(a));
    }
  }
  const lines=new T.BufferGeometry();
  lines.setAttribute('position',new T.Float32BufferAttribute(strands,3));
  const thread=new T.LineBasicMaterial({color:0xb4fbff,transparent:true,opacity:.55,depthWrite:false});
  thread.onBeforeCompile=s=>{
    s.uniforms.clock=clock;
    s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x+=position.y*.14*sin(clock*2.+position.y*6.);');
  };
  const jellies=Array.from({length:7},(_,i)=>{
    const jelly=new T.Group();
    jelly.add(new T.Mesh(geo,mat),new T.LineSegments(lines,thread));
    jelly.scale.setScalar(.59+.19*(i%4));group.add(jelly);return jelly;
  });
  return t=>jellies.forEach((j,i)=>{
    const a=i*2.4+.085*t;
    j.position.set(-6+5.45*cos(a),-13.8+i*.84+.46*sin(a+t*.64),-40+5.45*sin(a));
    j.rotation.z=.17*sin(t*.88+i);
  });
}
