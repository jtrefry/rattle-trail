// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where a river falls into the Blue Stair. In winter it stands there as a
// curtain of ice. In summer it is water, and falls as water does: it goes over
// the edge in one piece, breaks into strands as it gets faster, and arrives as
// noise, foam, and fog.
import * as THREE from "three";
import { noise, rise, speck } from "../painter.ts";
import type { Stage } from "../painter.ts";
import { limb, painted, put } from "../props.ts";
import { lamplit, phone, season } from "./seasons.ts";
import { steam } from "./steam.ts";

/** How fast it leaves the edge, and how fast it gets faster, in meters and seconds. A little slower than at home, because more can be seen then. */
const LEAVES=1.05, PULL=7.4;
const NOISE=`float hush(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float soft(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hush(i),hush(i+vec2(1,0)),f.x),mix(hush(i+vec2(0,1)),hush(i+vec2(1,1)),f.x),f.y); }\n`;

/** The ice that it turns into: rods, and the thick ones have a foot on the floor. */
function curtain(tall: number) {
  const winter=new THREE.Group();
  for (let i=0;i<(phone ? 20 : 34);i++) {
    const side=1.55*(2*speck(i,1)-1), thick=i<9, long=tall*(thick ? 1 : .3+.6*speck(i,2)), wide=thick ? .16+.13*speck(i,3) : .07+.09*speck(i,3), out=.62+.55*speck(i,4)*(1-.25*side*side);
    const points: [number, number, number][]=[[-1,.05,side*.8],[-.1,.02,side*.92],[out*.8,-.35,side]];
    for (let k=1;k<=4;k++) points.push([out+.05*noise(i*3,k*2),-long*k/4+(thick ? 0 : .1),side+.07*noise(i*5,k*3)]);
    const rod=limb(points,wide,thick ? wide*.8 : .012,phone ? 7 : 10,phone ? 16 : 34), at=rod.attributes.position!, shades=new Float32Array(3*at.count), shade=new THREE.Color();
    for (let n=0;n<at.count;n++) {
      const y=at.getY(n), z=at.getZ(n), round=Math.atan2(z-side,at.getX(n)-out), fat=1+.2*noise(y*1.3+i*4,i)+.09*noise(y*5,i*2)+.16*noise(1.5*Math.cos(round)+i*5,1.5*Math.sin(round)+y*.5)+(thick ? 1.3*(1-rise(0,1.1,y+long)) : 0);
      at.setXYZ(n,out+(at.getX(n)-out)*(y<-.5 ? fat : 1),y,side+(z-side)*(y<-.5 ? fat : 1));
      shade.set(0x2f8fcb).lerp(new THREE.Color(0xeafaff),.62+.34*noise(2*Math.cos(round)+i*3,2*Math.sin(round)+y*.35+i)-.3*rise(1,8,-y)); shades.set([shade.r,shade.g,shade.b],3*n);
    }
    rod.setAttribute("color",new THREE.BufferAttribute(shades,3));
    rod.computeVertexNormals();
    put(winter,rod,painted({roughness:.1}));
  }
  const ice=lamplit(winter,.38);
  for (const one of ice.children as THREE.Mesh[]) { (one.material as THREE.MeshStandardMaterial).roughness=.12; one.castShadow=false; }
  return ice;
}

/** One sheet of falling water. Across it goes from -1 to 1, and down it is told in seconds since the edge, so that whatever is in it falls as fast as water does. */
function sheet(tall: number,layer: number,uniforms: Record<string, THREE.IUniform>) {
  const across=phone ? 16 : 30, down=phone ? 18 : 30, falls=Math.sqrt(2*tall/PULL), before=.55, spots: number[]=[], over: number[]=[], faces: number[]=[];
  for (let j=0;j<=down;j++) for (let i=0;i<=across;i++) {
    const u=i/across*2-1, t=-before+(before+falls)*j/down, late=Math.max(0,t), wide=1.28+.12*layer+.3*late, fold=.1*Math.sin(u*7+layer*2)+.06*Math.sin(u*17+layer);
    spots.push(t<0 ? 2.6*t : LEAVES*(1+.16*layer)*late+fold*rise(0,.5,late),t<0 ? .05*layer+.04 : .05*layer+.04-.5*PULL*late*late,u*wide);
    over.push(u,t);
    if (i && j) { const b=j*(across+1)+i, a=b-1, d=b-across-1, c=d-1; faces.push(c,a,d, a,b,d); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(over,2));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  const look=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.18,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  look.defines={USE_UV:""};
  look.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader="uniform float time;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      { float late=max(0.,uv.y), went=uv.y-time; transformed.x+=late*(.16*sin(uv.x*6.+went*7.+${layer}.)+.09*sin(uv.x*13.-went*11.)); transformed.z+=late*.09*sin(went*5.+uv.x*4.); }`);
    shader.fragmentShader="uniform float runs,time;\n"+NOISE+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float late=vUv.y, went=late-time, a=vUv.x+${layer}.37;
      // Where it runs thick, and what tears it. All of it goes down with the water.
      float bend=.35*(soft(vec2(a*2.,went*1.3))-.5), strand=soft(vec2((a+bend)*6.,went*1.1)), rope=soft(vec2((a+.5*bend)*21.,went*3.4)), hair=soft(vec2(a*70.,went*7.));
      float body=.46*strand+.34*rope+.2*hair, torn=smoothstep(.02,1.15,late);
      float edge=1.-smoothstep(.70,1.,abs(vUv.x)+(.1+.42*torn)*(soft(vec2(step(0.,vUv.x)*9.,went*4.))-.35));
      float thick=smoothstep(${(.06+.05*layer).toFixed(2)}+${(.36+.05*layer).toFixed(2)}*torn,${(.2+.05*layer).toFixed(2)}+${(.44+.05*layer).toFixed(2)}*torn,body);
      float white=clamp(.95*torn+1.7*(body-.47)+.35*smoothstep(-.12,.08,late)-.12,0.,1.);
      diffuseColor.rgb=mix(vec3(.10,.42,.55),vec3(.94,.985,1.),white);
      diffuseColor.a=runs*edge*thick*mix(.78,${(.92-.17*layer).toFixed(2)},torn)*smoothstep(-.55,-.3,late);`)
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.42;");
  };
  look.customProgramCacheKey=()=>"falls"+layer;
  const one=new THREE.Mesh(shape,look);
  one.renderOrder=4+layer;
  one.frustumCulled=false;
  return one;
}

/** Drops that got away from it. Each is as long as it is fast. */
function drops(count: number) {
  const shape=new THREE.BufferGeometry(), spots=new THREE.BufferAttribute(new Float32Array(3*count),3), look=new THREE.BufferAttribute(new Float32Array(2*count),2), tall={value:900}, size=new THREE.Vector2();
  shape.setAttribute("position",spots);
  shape.setAttribute("look",look);
  const cloud=new THREE.Points(shape,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tall},
    vertexShader:`attribute vec2 look; uniform float tall; varying vec2 is; void main(){ vec4 at=modelViewMatrix*vec4(position,1.); is=look; gl_Position=projectionMatrix*at; gl_PointSize=min(160.,look.x*projectionMatrix[1][1]*tall*.5/max(.2,-at.z)); }`,
    fragmentShader:`varying vec2 is; void main(){ vec2 p=2.*gl_PointCoord-1.; float thin=.045/is.x; float much=is.y*(1.-smoothstep(thin*.4,thin,abs(p.x)))*(1.-p.y*p.y); if (much<.02) discard; gl_FragColor=vec4(.93,.98,1.,much);
      #include <colorspace_fragment>
    }`}));
  cloud.frustumCulled=false;
  cloud.renderOrder=7;
  cloud.onBeforeRender=renderer=>{ tall.value=renderer.getDrawingBufferSize(size).y; };
  return {cloud,each(place: (i: number,set: (x: number,y: number,z: number,long: number,much: number) => void) => void) {
    for (let i=0;i<count;i++) { look.setXY(i,.01,0); place(i,(x,y,z,long,much)=>{ spots.setXYZ(i,x,y,z); look.setXY(i,Math.max(.05,long),much); }); }
    spots.needsUpdate=look.needsUpdate=true;
  }};
}

/** The pool: deep in the middle, white where the water comes down, and with rings that go out to its edge. */
function pool(wide: number,hit: number,uniforms: Record<string, THREE.IUniform>) {
  const look=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.08,transparent:true});
  look.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader="varying vec2 lies;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nlies=position.xz;");
    shader.fragmentShader="uniform float runs,time; varying vec2 lies; float froth;\n"+NOISE+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 from=(lies-vec2(${hit.toFixed(2)},0.))*vec2(1.,.72); float away=length(from), rim=length(lies)/${wide.toFixed(2)};
      vec2 way=from/max(.05,away);
      // What is white at the foot of it is carried out, and comes apart on the way.
      vec2 drift=vec2(away*2.6-time*1.5,atan(way.y,way.x)*2.4);
      float bubbles=soft(drift*vec2(1.6,1.9))*.5+soft(vec2(away*7.-time*3.2,drift.y*4.)+9.)*.3+soft(lies*13.+time*.6)*.2;
      froth=runs*max(1.-smoothstep(.35,1.05,away+.5*(bubbles-.5)),smoothstep(.50+.13*away,.60+.13*away,bubbles)*(1.-smoothstep(1.2,3.4,away)));
      froth=max(froth,runs*.7*smoothstep(.86,.97,rim+.1*(soft(lies*4.+time*.4)-.5))*step(.45,soft(lies*6.-time*.3)));
      vec3 water=mix(vec3(.02,.16,.26),vec3(.12,.50,.60),smoothstep(.35,1.05,rim)), ice=mix(vec3(.42,.70,.84),vec3(.80,.92,.97),soft(lies*2.3));
      diffuseColor.rgb=mix(mix(ice,water,runs),vec3(.94,.985,1.),froth); diffuseColor.a=mix(.8,.9,froth)*(1.-smoothstep(.95,1.,rim+.03*soft(lies*5.)));`)
      .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      { float ring=cos(away*9.-time*8.)*runs*exp(-away*.55)*.34; normal=normalize(normal+mat3(viewMatrix)*vec3(way.x*ring+.12*runs*(soft(lies*8.+time)-.5),0.,way.y*ring+.12*runs*(soft(lies*8.-time)-.5))); }`)
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*mix(.16,.42,froth);");
  };
  look.customProgramCacheKey=()=>"thaw-pool";
  return new THREE.Mesh(new THREE.CircleGeometry(wide,48).rotateX(-Math.PI/2),look);
}

/** All of it. `lip` is where the river leaves the edge, going east, and `lake` is the middle of the pool. */
export function falls({group}: Pick<Stage,"group">,lip: { x: number; y: number; z: number },lake: { x: number; y: number; z: number; wide: number }) {
  const uniforms={runs:{value:0},time:season.time}, tall=lip.y-lake.y, took=Math.sqrt(2*tall/PULL), hit=lip.x+LEAVES*took, all=new THREE.Group(), ice=curtain(tall+.2);
  all.position.set(lip.x,lip.y,lip.z);
  const sheets=(phone ? [0,1] : [0,1,2]).map(layer=>sheet(tall+.1,layer,uniforms)), loose=drops(phone ? 70 : 190), splash=drops(phone ? 50 : 130);
  all.add(...sheets,ice,loose.cloud);
  splash.cloud.position.set(hit,lake.y,lip.z);
  const water=pool(lake.wide,hit-lake.x,uniforms);
  water.position.set(lake.x,lake.y,lake.z);
  group.add(all,splash.cloud,water);
  const fog=steam(group,phone ? 16 : 34,0xeef8ff);
  return (time: number,wet: number)=>{
    const flows=uniforms.runs.value=rise(.2,1,wet);
    for (const one of sheets) one.visible=flows>.01;
    loose.cloud.visible=splash.cloud.visible=fog.cloud.visible=flows>.05;
    // The rods let go one after the other, but from down here it looks as if they all shrink.
    ice.visible=wet<1;
    ice.scale.set(1,1-.75*wet,1);
    if (flows<=.05) return;
    loose.each((i,set)=>{
      const t=((speck(i,1)+time/(took+.1)*(.94+.12*speck(i,2)))%1)*took, side=(2*speck(i,3)-1), out=LEAVES*(.75+.8*speck(i,4));
      set(out*t+.1,-.5*PULL*t*t,side*(1.2+.75*t*speck(i,5)),.05+.075*PULL*t,.75*flows*rise(0,.25,t));
    });
    // It comes up again, not very high.
    splash.each((i,set)=>{
      const lasts=.45+.5*speck(i,6), t=(speck(i,1)+time/lasts)%1*lasts, turn=i*2.4, fast=.5+1.5*speck(i,7), up=PULL*lasts/2;
      set(.25*Math.sin(i)+fast*t*Math.sin(turn),up*t-.5*PULL*t*t,1.25*(2*speck(i,8)-1)+fast*t*Math.cos(turn),.05+.05*Math.abs(up-PULL*t),.8*flows);
    });
    fog.each((i,set)=>{
      const t=(speck(i,1)+time*(.16+.1*speck(i,2)))%1, turn=i*2.4;
      set(hit+(.2+1.9*t)*Math.sin(turn)*.8+.5*t,lake.y+.15+(1.1+1.9*speck(i,3))*t,lip.z+(.6+1.5*t)*Math.cos(turn),.9+2*t,.2*flows*rise(0,.14,t)*(1-rise(.3,1,t)));
    });
  };
}
