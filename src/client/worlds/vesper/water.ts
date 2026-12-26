// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Water and ice, and all that is between them. When the light has gone, thin
// dark plates grow from both banks and meet in the middle. The ice gets paler
// as it gets thicker. When the light comes back it cracks, and the pieces float
// until the light has eaten them. `river.ts` says where and when.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { phone } from "../painter.ts";
import type { Now, Painter } from "../painter.ts";
import { grain } from "../props.ts";
import { hour } from "./bells.ts";
import { AURORA, AURORA_BELOW } from "./flash.ts";
import { ALWAYS, END, half, level, middle, POOL, REACH, SPRING, SWING, TAKES, TARN, X } from "./river.ts";

/** Where warm backs have thawed the edge of the ice, and how far, in meters. The beetles write it. */
export const thawed={value:new THREE.Vector3(0,0,0)};

/** How far from the middle of the last pool the river runs into it. */
const MOUTH=4.4;

/** One piece of water: where each point is, how deep it is there, how far along the stream and across it, and how fast it runs. */
class Sheet {
  spots: number[]=[]; depths: number[]=[]; runs: number[]=[]; faces: number[]=[];
  add(x: number,y: number,z: number,depth: number,along: number,across: number,edge: number,speed: number) {
    this.spots.push(x-X,y,z);
    this.depths.push(depth);
    this.runs.push(along,across,edge,speed);
  }
  /** Join two rows of points that lie side by side. */
  join(a: number,b: number,count: number) {
    for (let i=0;i<count;i++) if (Math.max(this.depths[a+i]!,this.depths[a+i+1]!,this.depths[b+i]!,this.depths[b+i+1]!)>0) this.faces.push(a+i,b+i,a+i+1, b+i,b+i+1,a+i+1);
  }
  shape() {
    const shape=new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(this.spots,3));
    shape.setAttribute("normal",new THREE.Float32BufferAttribute(this.spots.map((_,i)=>i%3===1 ? 1 : 0),3));
    shape.setAttribute("depth",new THREE.Float32BufferAttribute(this.depths,1));
    shape.setAttribute("run",new THREE.Float32BufferAttribute(this.runs,4));
    shape.setIndex(this.faces);
    shape.computeBoundingSphere();
    return shape;
  }
}

/** The river, in pieces short enough to leave out those that nobody looks at. */
function streams(height: Painter["height"]) {
  const pieces: THREE.BufferGeometry[]=[], every=phone ? 1.7 : 1, across=phone ? 8 : 12, long=80;
  for (let from=END+MOUTH;from<SPRING+9;from+=long) {
    const sheet=new Sheet(), rows=Math.ceil(Math.min(long,SPRING+9-from)/every);
    for (let j=0;j<=rows;j++) {
      const east=Math.min(from+j*every,SPRING+9), slope=middle(east+.5)-middle(east-.5), size=Math.hypot(1,slope), wide=half(east)+.7, top=level(east), z0=middle(east);
      for (let i=0;i<=across;i++) {
        const out=(2*i/across-1)*wide, x=X+east-out*slope/size, z=z0+out/size;
        // The floes belong to a place, so this is measured in meters both ways.
        sheet.add(x,top,z,top-height(x,z),east*1.12,out,Math.abs(out)/half(east),.35+.9/half(east));
      }
      if (j) sheet.join(j*(across+1),(j-1)*(across+1),across);
    }
    pieces.push(sheet.shape());
  }
  return pieces;
}
/** How far out the first rings of the tarn lie, in meters, because a stone looks out of its middle. */
const ROUND_STONE=[0,.45,.7,.95,1.2,1.5,1.9,2.6,3.8];
/** Still water, in rings round its middle, so that its shore is as round as it is. */
function still(height: Painter["height"],{x: mx,z: mz,long,wide,level: top}: { x: number; z: number; long: number; wide: number; level: number }) {
  const sheet=new Sheet(), rings=phone ? 12 : 20, around=phone ? 48 : 84;
  // Closer together toward the shore, where there is more to see.
  const shares=Array.from({length:rings+1},(_,j)=>1.22*Math.sqrt(j/rings)), near=mx===TARN.x ? ROUND_STONE : [], far=shares.filter(out=>!near.length || out*wide>4.6);
  [...near.map(meters=>[meters,meters,meters/wide] as const),...far.map(out=>[long*out,wide*out,out] as const)].forEach(([east,south,out],j)=>{
    for (let i=0;i<=around;i++) {
      const turn=2*Math.PI*i/around, x=mx+east*Math.sin(turn), z=mz+south*Math.cos(turn);
      sheet.add(x,top,z,top-height(x,z),x-mx,z-mz,out/.95,0);
    }
    if (j) sheet.join((j-1)*(around+1),j*(around+1),around);
  });
  return sheet.shape();
}

/** `sun` is the color of its face, `strength` how much of it can be seen, and `sunAt` the way to it. */
export interface Shining { face: { value: THREE.Color }; sunAt: { value: THREE.Vector3 }; strength: { value: number } }

function look(shining: Shining,time: { value: number }) {
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.32,transparent:true,depthWrite:false,premultipliedAlpha:true});
  return rework(material,"vesper-water",shader=>{
    Object.assign(shader.uniforms,shining,AURORA,{hour,time,thawed,grain:{value:grain()}});
    shader.vertexShader="attribute float depth;attribute vec4 run;varying float under;varying vec4 down;varying vec3 spot;\n"+shader.vertexShader
      .replace("#include <begin_vertex>","#include <begin_vertex>\nunder=depth;down=run;spot=(modelMatrix*vec4(position,1.)).xyz;");
    shader.fragmentShader=`uniform vec3 face,sunAt;uniform vec3 thawed;uniform float strength,hour,time;varying float under;varying vec4 down;varying vec3 spot;
      ${AURORA_BELOW}
      vec3 lying;float solid,gleam;
      vec2 rnd(vec2 k){return fract(sin(vec2(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3))))*43758.5453);}
      float ripples(vec2 p){return texture2D(grain,p*.11).r*.6+texture2D(grain,p*.27+.3).r*.4;}
      `+shader.fragmentShader
      .replace("#include <color_fragment>",`#include <color_fragment>
        if (under<=0.) discard;
        float east=spot.x-${X}.;
        // The light comes by when the line goes east, and leaves when it comes back.
        float comes=asin(clamp(east/${REACH}.,-1.,1.))/6.283185,since=fract(hour-comes),lit=.5-2.*comes;
        float light=since*${SWING}.,dark=(since-lit)*${SWING}.;
        bool never=east<${END+3}.,always=east>${ALWAYS.toFixed(1)};
        bool day=!always&&(dark<0.||never);
        if (always) dark=900.;
        // Plates and floes: the nearest middle of one, and how far it is to the edge between two.
        vec2 p=down.xy/vec2(2.7,2.1)+.35*(texture2D(grain,down.xy*.05).rg-.5),cell=floor(p),off=p-cell,mine=cell;
        float near=9.,next=9.;
        for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++) {
          vec2 g=vec2(i,j),r=.5+.8*(rnd(cell+g)-.5);
          float d=length(g+r-off);
          if (d<near) { next=near;near=d;mine=cell+g; } else next=min(next,d);
        }
        float edge=next-near,own=rnd(mine).x,fine=ripples(down.xy*3.1),shore=smoothstep(.35,1.02,down.z);
        float thick,cracks,gap=-1.;
        if (day) {
          // It cracks at once, comes apart while it can still carry, and then each piece melts in its own time.
          float gone=light/${TAKES}.;
          thick=1.-.55*smoothstep(0.,1.,gone);
          cracks=smoothstep(0.,.25,gone);
          gap=mix(-.02,1.25,smoothstep(.55,1.7+1.6*own+.5*shore,gone));
        } else {
          float grown=dark/${TAKES}.;
          thick=smoothstep(.55,3.2,grown);
          cracks=.42*smoothstep(1.2,6.,grown);
          // From the banks inward, plate by plate.
          float comesBy=.86*(1.-shore)+.2*own-.1+.3*(.5-edge);
          gap=grown<1.02 ? mix(1.,-.02,smoothstep(comesBy-.16,comesBy+.1,grown)) : -1.;
        }
        solid=never ? 0. : smoothstep(gap-.03,gap+.03,edge+.05*(fine-.5));
        solid*=smoothstep(-.04,.04,distance(spot.xz,thawed.xy)-thawed.z*(.85+.5*(fine-.5)));
        float line=(1.-smoothstep(.0,.02+.05*cracks,edge+.03*(fine-.5)))*cracks;
        // Long ones, that go through many.
        float vein=abs(texture2D(grain,down.xy*.021+.2).r-.5)+.35*abs(texture2D(grain,down.yx*.013).g-.5);
        line=max(line,(1.-smoothstep(.0,.012,vein))*thick*.8);
        float bubbles=smoothstep(.70,.86,texture2D(grain,down.xy*.61).r)*thick;
        // Thin ice is as dark as the water. Thick ice is blue below, white where it is hurt, and dusty with frost.
        vec3 ice=mix(vec3(.030,.055,.085),vec3(.16,.30,.40),thick*(.55+.6*fine));
        ice=mix(ice,vec3(.62,.76,.86),clamp(.9*line+.35*bubbles,0.,1.));
        float frosty=smoothstep(.42,.7,texture2D(grain,spot.xz*.043+.1).r*.7+.3*fine+(down.w>0. ? .34 : .13)*shore-.1)*thick;
        ice=mix(ice,vec3(.60,.70,.82),.75*frosty);
        // Where it comes out of the Listening Ice it is still as dark and as clear as that.
        ice=mix(ice,vec3(.016,.030,.052)+.12*line,step(.001,down.w)*smoothstep(${SPRING-15}.,${SPRING}.,east+5.*(fine-.5)));
        // Water runs in streaks, and stands still in the tarn.
        float run=down.w,flows=time*run;
        vec2 at=run>0. ? vec2(down.x*.55+flows*.55,down.y*1.5) : down.xy*.6+vec2(time*.05,time*.035);
        float away=length(vViewPosition),calm=1./(1.+away*.06);
        vec2 leans=vec2(ripples(at+vec2(.18,0.))-ripples(at-vec2(.18,0.)),ripples(at+vec2(0.,.18))-ripples(at-vec2(0.,.18)));
        vec2 again=vec2(down.x*1.7+flows*2.1,down.y*2.3);
        leans+=.7*vec2(ripples(again+vec2(.18,0.))-ripples(again-vec2(.18,0.)),ripples(again+vec2(0.,.18))-ripples(again-vec2(0.,.18)));
        leans*=(run>0. ? .62 : .2)*calm;
        // Foam where it is narrow, and along the banks.
        float foam=run>0. ? smoothstep(.60,.78,ripples(vec2(down.x*.9+flows*1.3,down.y*5.))+.10*shore+.05*(run-.6))*(1.-.5*calm*0.) : 0.;
        vec3 water=mix(vec3(.075,.045,.045),vec3(.022,.020,.030),smoothstep(0.,.55,under));
        water=mix(water,vec3(.55,.50,.52),.55*foam);
        // Ice lies level, but for the edge of each plate.
        vec2 plate=.05*(rnd(mine)-.5)*(1.-thick)+.10*(vec2(fine,ripples(down.yx*2.3))-.5)*thick;
        lying=normalize(vec3(mix(leans,plate,solid),1.).xzy);
        diffuseColor.rgb=mix(water,ice,solid);
        float clear=smoothstep(0.,.22,under);
        diffuseColor.a=mix(mix(.25,.9,smoothstep(.05,.6,under))*clear,mix(.72,.97,max(thick,line)),solid);
        diffuseColor.a*=smoothstep(0.,.05,under)*(run>0. ? smoothstep(0.,3.,east-(${END+MOUTH})) : 1.);
        gleam=mix(1.,mix(.95,.42,max(thick*.7,max(line,frosty))),solid);`)
      .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(.12,.34,solid);")
      .replace("#include <normal_fragment_maps>","normal=normalize(mat3(viewMatrix)*lying);")
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec3 glint=vec3(0.);
        #ifdef USE_FOG
        {
          vec3 toward=normalize(spot-cameraPosition),way=reflect(toward,lying);
          way.y=abs(way.y);
          vec3 color=heaven(way)+aurora(way);
          color=mix(color,face*1.25,strength*smoothstep(.9945,.9975,max(0.,dot(way,sunAt))));
          // The more steeply somebody looks down, the more they see of the water itself.
          float glance=.05+.95*pow(1.-clamp(dot(-toward,lying),0.,1.),4.);
          glint=color*glance*gleam;
          float mouth=down.w>0. ? smoothstep(0.,3.,spot.x-${X+END+MOUTH}) : 1.;
          glint*=mouth;
          diffuseColor.a=max(diffuseColor.a,glance*gleam*mouth*smoothstep(0.,.12,under));
        }
        #endif`)
      // What it mirrors is there also where the water itself is clear.
      .replace("#include <opaque_fragment>","outgoingLight+=glint;\n#include <opaque_fragment>");
  });
}

/** All the water of Vesper but the Listening Ice. What it returns runs for each frame. */
export function waters(group: THREE.Group,height: Painter["height"],shining: Shining) {
  const time={value:0}, material=look(shining,time);
  const shapes=[...streams(height),still(height,{x:TARN.x,z:TARN.z,long:TARN.long,wide:TARN.wide,level:TARN.level}),still(height,{x:POOL.x,z:POOL.z,long:POOL.wide,wide:POOL.wide,level:POOL.level})];
  for (const shape of shapes) {
    const mesh=new THREE.Mesh(shape,material);
    mesh.position.x=X;
    mesh.renderOrder=1;
    mesh.receiveShadow=true;
    mesh.name="water";
    mesh.raycast=()=>{};
    group.add(mesh);
  }
  return (now: Now)=>{ time.value=now.time; };
}
