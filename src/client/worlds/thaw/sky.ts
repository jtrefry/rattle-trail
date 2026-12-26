// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What stands round Thaw: the peaks, the glacier that made it, and the sun.
// In winter the air is full of small flat crystals, and each of them bends
// the light by 22 degrees. That is all a halo is, and it is quite enough.
import * as THREE from "three";
import type { Now, Stage } from "../painter.ts";
import { pool, ranges, SHEER } from "../vista.ts";
import { season, SUN, TARN } from "./seasons.ts";

/** Between these peaks the ice comes down, under the sun, in radians from north. */
const GAP=Math.atan2(SUN.x,-SUN.z);

/** Everything that ice in the air does with sunlight. Used for the sky, and again for the sky in the water. */
const HALO=`uniform vec3 sunAt;uniform float dust;
  vec3 halo(vec3 way){
    float away=degrees(acos(clamp(dot(way,sunAt),-1.,1.))),high=degrees(asin(clamp(way.y,-1.,1.))),sunHigh=degrees(asin(sunAt.y));
    float aside=degrees(acos(clamp(dot(normalize(way.xz),normalize(sunAt.xz)),-1.,1.))),level=high-sunHigh;
    // Red bends least, so it is on the inside.
    vec3 small=vec3(21.6,22.,22.5),large=vec3(45.6,46.1,46.8),dog=small+2.3;
    vec3 color=.34*smoothstep(small-.9,small,vec3(away))*exp(-max(vec3(0.),away-small)*.85);
    color+=.07*smoothstep(large-1.,large,vec3(away))*exp(-max(vec3(0.),away-large)*.7);
    // Crystals that float flat throw a second sun to each side.
    color+=1.15*exp(-level*level*.42)*smoothstep(dog-.9,dog,vec3(aside))*exp(-max(vec3(0.),aside-dog)*.55);
    color+=.05*exp(-level*level*9.)*smoothstep(3.,20.,aside);
    float tangent=level-22.2-.017*aside*aside;
    color+=.34*exp(-tangent*tangent*1.6)*exp(-aside*aside*.011);
    color+=.14*exp(-aside*aside*1.4)*exp(-abs(level)*.1);
    return .62*dust*color*smoothstep(-1.,3.,high)+(.16+.12*dust)*exp(-away*.17);
  }`;

export function skies(stage: Stage) {
  const {sky,group,height,air}=stage, uniforms={sunAt:{value:SUN},dust:{value:1}}, white={value:1};
  const glass=new THREE.Mesh(new THREE.SphereGeometry(144,32,20),new THREE.ShaderMaterial({
    ...SHEER,blending:THREE.AdditiveBlending,side:THREE.BackSide,uniforms,
    vertexShader:"varying vec3 at;void main(){at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec3 at;${HALO}
      void main(){
        gl_FragColor=vec4(halo(normalize(at))*vec3(1.,.95,.86)*.55,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  glass.renderOrder=-19;
  // It looks two thirds wider in summer than in winter, because it is that much nearer.
  const disc=new THREE.Mesh(new THREE.CircleGeometry(3.4,40),new THREE.MeshBasicMaterial({color:0xfffbea,fog:false,depthWrite:false,depthTest:false,toneMapped:false}));
  disc.renderOrder=-18;
  disc.position.copy(SUN).multiplyScalar(140);
  disc.lookAt(0,0,0);
  sky.add(glass,disc);
  const land=ranges(sky,air,[{seed:57,high:36,kind:"peaks",shade:.72,snow:white},{seed:23,high:23,kind:"peaks",shade:.5,snow:white,gap:GAP},{seed:8,high:5,kind:"hills",shade:.62,snow:white}]);
  sky.add(glacier(stage));
  const tarn=pool(height,{west:TARN.x-27,east:TARN.x+27,north:TARN.z-17,south:TARN.z+17,level:TARN.level,deep:0x0d3a4a,rough:.05,air,land,uniforms,
    heavens:`${HALO} vec3 heavens(vec3 from,vec3 way,vec3 color){return color*vec3(.6,.7,.8)+halo(way)*vec3(1.,.95,.86)*.5+vec3(1.,.96,.85)*smoothstep(.9985,.9993,dot(way,sunAt));}`});
  group.add(tarn.mesh);
  return ({time}: Now)=>{
    const {snow:{value: snow},light}=season;
    uniforms.dust.value=snow;
    white.value=.5+.5*snow;
    disc.scale.setScalar(Math.sqrt(light/.905));
    // Black ice does not stir.
    tarn.flow(snow>.5 ? 0 : time);
    tarn.rough.value=.012+.05*(1-snow);
  };
}

/** A river of ice, from the gap between the peaks down to the plain. */
function glacier({air}: Stage) {
  const rows=34, across=18, spots: number[]=[], marks: number[]=[], faces: number[]=[];
  for (let j=0;j<=rows;j++) for (let i=0;i<=across;i++) {
    const s=j/rows, u=2*i/across-1, wide=.045+.3*s**1.7, turn=GAP+.06*Math.sin(s*3.6)+u*wide, far=139-34*s;
    // Two steps, where the rock below it drops.
    const drop=(1-s)**1.15-.07*Math.sin(s*12.6), y=13.5*drop+2.2*(1-u*u)*(.3+s)-2.4*s;
    spots.push(far*Math.sin(turn),y,-far*Math.cos(turn));
    marks.push(u,s);
    if (j<rows && i<across) { const a=j*(across+1)+i, b=a+across+1; faces.push(a,b,a+1, b,b+1,a+1); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(marks,2));
  shape.setIndex(faces);
  const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    ...SHEER,side:THREE.DoubleSide,uniforms:{top:air.top,low:air.low,snow:season.snow},
    vertexShader:"varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform vec3 top,low;uniform float snow;varying vec2 at;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        float u=at.x,s=at.y,rough=soft(vec2(u*9.,s*30.));
        // The middle moves fastest, so every crack bows down the slope.
        float bow=s-.05*(1.-u*u)+.012*rough,split=abs(fract(bow*24.)-.5)*2.,steep=.35+.65*smoothstep(.2,.9,sin(s*12.6+1.2)*.5+.5);
        float deep=(1.-smoothstep(.08,.42,split+.45*soft(vec2(u*14.+floor(bow*24.)*3.,s*5.))))*steep;
        vec3 ice=mix(low,vec3(1.),.72)*(.88+.2*rough);
        ice=mix(ice,vec3(.05,.34,.62),deep*(.95-.25*snow));
        // Stones that it carries, in long lines.
        float line=(1.-smoothstep(.02,.07,abs(u-.22-.05*sin(s*7.))))+(1.-smoothstep(.015,.05,abs(u+.38+.04*sin(s*6.))));
        ice=mix(ice,mix(vec3(.2,.21,.25),low,.35),clamp(line,0.,1.)*(.7-.4*snow)*(.5+.5*rough));
        float bank=smoothstep(.86,1.,abs(u)+.12*rough);
        ice=mix(ice,mix(vec3(.22,.24,.3),low,.45),bank*.8);
        gl_FragColor=vec4(mix(ice,low,.2*(1.-s)+.5*smoothstep(.86,1.,s)),(1.-smoothstep(.9,1.,abs(u)))*smoothstep(0.,.14,s));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder=-16.85;
  mesh.frustumCulled=false;
  return mesh;
}
