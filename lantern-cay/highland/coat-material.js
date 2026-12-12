// Model-space grain follows each articulated part and fades before it can shimmer.
export function coatMaterial(base){
  const coat=base.clone();
  coat.roughness=.90;
  coat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 coatPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ncoatPoint=position;');
    shader.fragmentShader='varying vec3 coatPoint;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=coatPoint;
      float warp=sin(p.z*41.+p.y*23.)*.29+sin(p.x*49.-p.y*17.)*.24;
      float flow=(p.x-.37*p.y)*212.+p.z*51.+warp;
      float across=(p.y+.49*p.x)*169.-p.z*46.+warp*.8;
      float fade=1.-smoothstep(.45,2.9,max(fwidth(flow),fwidth(across)));
      float strand=flow*.159155;
      float lane=floor(strand);
      float scatter=fract(sin(lane*91.17)*43758.54);
      float center=.22+.56*scatter;
      float fiber=1.-smoothstep(.035,.22,abs(fract(strand)-center));
      float tip=smoothstep(-.56,.72,sin(across*.33+scatter*19.));
      float fibers=(fiber-.30)*tip;
      float locks=.022*sin(p.x*47.+p.y*32.+1.55*sin(p.z*18.));
      float pigment=smoothstep(.023,.12,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
      diffuseColor.rgb*=1.+pigment*(locks+.13*fade*fibers);
    `);
  };
  return coat;
}
