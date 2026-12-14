import {world} from './world-seed.js';
import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {bed,islands} from './world.js';
import {island} from './highland/ground.js';
const coasts=[...islands,island];
const bands=[[.17,18,.44,.8],[.095,10,.79,2.9],[.057,6.8,-.26,4.5],
  [.036,4.2,.63,1.4],[.021,2.65,1.1,3.2],[.012,1.65,.19,5.4]];
const waves=bands.map(([height,length,angle,phase])=>{
  const k=2*Math.PI/length;
  if(!world.classic){
    angle+=world.wind-1.78;
    height*=world.weather==='Showers'?1.13:world.theme==='T'?.82:1;
  }
  return {height,x:k*Math.cos(angle),z:k*Math.sin(angle),omega:Math.sqrt(9.81*k),phase};
});
export function wave(x,z,t){
  let h=0;
  for(const w of waves)h+=w.height*Math.sin(w.x*x+w.z*z-w.omega*t+w.phase);
  return h;
}
const waveShader=waves.map(w=>{
  const dir=`vec2(${w.x.toFixed(6)},${w.z.toFixed(6)})`;
  return `{vec2 k=${dir};float a=dot(p,k)-t*${w.omega.toFixed(6)}+${w.phase.toFixed(3)};
    surface+=${w.height.toFixed(4)}*vec3(sin(a),cos(a)*k);}`;
}).join('\n');
export function makeOcean(scene){
  const geo=new T.PlaneGeometry(620,620,320,320),p=geo.attributes.position;
  // Concentrate vertices around the navigable harbor so meter-scale waves have a silhouette.
  const grid=v=>v*(.30+.70*Math.abs(v)/310);
  for(let i=0;i<p.count;i++)p.setXY(i,grid(p.getX(i)),grid(p.getY(i)));
  const depth=new Float32Array(p.count);
  const offshore=new Float32Array(p.count);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=-p.getY(i);
    depth[i]=-bed(x,z);
    let shore=Infinity;
    for(const island of coasts){
      const dx=x-island.x,dz=z-island.z;
      const radius=Math.hypot(dx/island.rx,dz/island.rz);
      const distance=radius>1?Math.hypot(dx,dz)*(1-1/radius):0;
      shore=Math.min(shore,distance);
    }
    offshore[i]=T.MathUtils.smoothstep(shore,8,36);
  }
  geo.setAttribute('waterDepth',new T.BufferAttribute(depth,1));
  geo.setAttribute('offshoreFactor',new T.BufferAttribute(offshore,1));
  const u={time:{value:0},sun:{value:new T.Vector3()},surfaceTint:{value:new T.Color(({T:'#00a7a0',F:'#287da3',W:'#008b75',P:'#13828a'})[world.theme]||'#008c85')},
    deepTint:{value:new T.Color('#073a75')},trail:{value:Array.from({length:14},()=>new T.Vector3(1e4,1e4,0))},
    bow:{value:new T.Vector4()},day:{value:1},submerged:{value:0}};
  const resolution=matchMedia('(pointer:coarse)').matches?384:768;
  const mesh=new Reflector(geo,{textureWidth:resolution,textureHeight:resolution,multisample:0,clipBias:.002});
  Object.assign(u,mesh.material.uniforms);
  mesh.material.dispose();
  mesh.material=new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`attribute float waterDepth,offshoreFactor; varying vec3 P; varying float depth,offshore;uniform float time;
    uniform mat4 textureMatrix; varying vec4 mirror;
    void main(){P=vec3(position.x,0.,-position.y);
    vec2 p=P.xz;float t=time;vec3 surface=vec3(0.);
    ${waveShader}
    P.y=surface.x;    mirror=textureMatrix*vec4(position.xy,0.,1.);
    depth=waterDepth;offshore=offshoreFactor;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader:`varying vec3 P;varying float depth,offshore;uniform float time,day,submerged;uniform vec3 sun,surfaceTint,deepTint,trail[14];uniform vec4 bow;
    varying vec4 mirror;uniform sampler2D tDiffuse;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){vec2 p=P.xz;float t=time;
    vec3 surface=vec3(0.);
    ${waveShader}
    vec2 q=vec2(dot(p,vec2(.87,.49)),dot(p,vec2(-.49,.87)));
    q=q*vec2(3.7,1.85)-vec2(t*1.12,t*.15);
    q+=.73*vec2(noise(q*.36),noise(q*.28+9.));
    float g=noise(q);
    vec2 grain=vec2(noise(q+vec2(.08,0.))-g,noise(q+vec2(0.,.08))-g)/.08;
    float detail=1.-smoothstep(.12,.65,max(fwidth(p.x),fwidth(p.y)));
    vec2 slope=surface.yz+detail*(grain.x*vec2(.046,.026)+grain.y*vec2(-.012,.021));
    vec3 n=normalize(vec3(-slope.x,1.,-slope.y));    vec3 v=normalize(cameraPosition-P);float f=.02+.98*pow(1.-clamp(abs(dot(n,v)),0.,1.),5.);
    float deep=1.-(1.-smoothstep(2.8,8.,depth))*(1.-offshore);
    vec3 halfVector=normalize(sun+v);
    float facet=max(dot(n,halfVector),0.);
    float glint=pow(facet,520.)+.065*pow(facet,60.);
    float foam=0.;
    float froth=noise(p*2.1+vec2(t*.35,-t*.25))*.65+noise(p*6.7+t*.16)*.35;
    for(int i=0;i<13;i++){
      vec3 a=trail[i],b=trail[i+1];if(max(a.z,b.z)<.015)continue;
      vec2 segment=b.xy-a.xy;
      float along=clamp(dot(p-a.xy,segment)/max(dot(segment,segment),.001),0.,1.);
      float age=(float(i)+along)/13.;
      float dist=length(p-mix(a.xy,b.xy,along))+(froth-.5)*.9;
      float width=.55+age*3.1;
      float wash=(1.-smoothstep(width*.25,width,dist))*(1.-age*.5);
      float arms=1.-smoothstep(.08,.44+age*.45,abs(dist-width));
      foam=max(foam,max(wash,arms)*mix(a.z,b.z,along)*(1.-smoothstep(.55,1.,age)));
    }
    vec2 dir=vec2(sin(bow.z),cos(bow.z));vec2 delta=p-bow.xy;float aft=dot(dir,delta);float side=abs(dot(vec2(dir.y,-dir.x),delta));
    foam=max(foam,(1.-smoothstep(.1,.45,abs(side-.38*(aft+3.2))))*smoothstep(-3.3,-2.65,aft)*(1.-smoothstep(-.4,2.5,aft))*bow.w);
    float beach=(1.-smoothstep(.05,.35,abs(depth-.09-.11*sin(t+p.x*.43))))*.45;
    foam=max(beach,foam*smoothstep(.12,.71,froth));
    vec3 col=mix(surfaceTint,deepTint,deep)*(.71+.12*dot(n,sun))*day;
    float transmissionAlpha=.19+.67*deep;
    float reflectionWeight=.045+.85*f;
    float alpha=transmissionAlpha+(1.-transmissionAlpha)*reflectionWeight;
    if(submerged<.5){
      vec2 uv=mirror.xy/mirror.w;
      vec2 distortion=(mat3(viewMatrix)*vec3(n.x,0.,n.z)).xy;
      vec3 reflection=texture2D(tDiffuse,clamp(uv+distortion*.037,vec2(.002),vec2(.998))).rgb;
      col=mix(col,reflection,reflectionWeight/alpha);
    }
    col+=vec3(1.1,1.02,.83)*glint*day/max(.3,alpha);
    col=mix(col,vec3(.89,.98,.92)*day,foam);
    alpha=mix(alpha,1.,foam);    if(submerged>.5){col=mix(col,vec3(.42,.85,.82)*day,.5);alpha=.66;}
    gl_FragColor=vec4(col,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
  // Inland the water occupies little of the view. Reuse the last reflection between updates.
  const fullIndex=geo.index, reduced=[];
  for(let z=0;z<320;z+=4)for(let x=0;x<320;x+=4){
    const a=z*321+x,b=a+321*4;
    reduced.push(a,b,a+4,b,b+4,a+4);
  }
  const coarseIndex=new T.Uint32BufferAttribute(reduced,1);
  let inland=false,lastMirror=-1;
  const reflect=mesh.onBeforeRender;
  mesh.onBeforeRender=function(...args){
    if(!inland||u.time.value-lastMirror>.1){lastMirror=u.time.value;reflect.apply(this,args);}
  };
  mesh.rotation.x=-Math.PI/2;mesh.renderOrder=2;scene.add(mesh);
  let last=-10;
  const update=(time,boat,speed,heading,sun,day,under)=>{
    u.time.value=time;u.sun.value.copy(sun);u.day.value=day;u.submerged.value=Number(under);
    const power=Math.min(1,Math.abs(speed)/6);u.bow.value.set(boat.x,boat.z,heading,power);
    if(time-last>.24){last=time;const trail=u.trail.value;for(let i=trail.length-1;i>0;i--)trail[i].copy(trail[i-1]);
      trail[0].set(boat.x+Math.sin(heading)*2.5,boat.z+Math.cos(heading)*2.5,power);}
  };
  update.setInland=value=>{
    if(value===inland)return;
    inland=value;geo.setIndex(inland?coarseIndex:fullIndex);
  };
  update.setBatterySaver=enabled=>{
    const size=enabled?192:resolution;
    mesh.getRenderTarget().setSize(size,size);
  };
  return update;
}
