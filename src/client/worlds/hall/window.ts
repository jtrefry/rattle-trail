// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A window in the hallway. Below it there is more: rows of racks, as many as
// a city has houses, in the dark. It is one flat pane. For each line of sight
// the shader works out what that line would meet, so it is as deep as it looks.
//
// Most of the lights down there blink as they please. Watch the others.
import * as THREE from "three";
import { matte, put, weld } from "../props.ts";
import { HIGH } from "./racks.ts";
import { WIDE } from "./wave.ts";

/** How many racks it takes the place of. */
export const ACROSS=11;
const LONG=ACROSS*WIDE, SILL=.22, HEAD=2.62;
/** Seconds, for the lights. */
export const beat={value:0};

const pane=(middle: number,haze: [number, number],white: number)=>new THREE.ShaderMaterial({
  uniforms:{time:beat,haze:{value:new THREE.Vector2(...haze)},white:{value:new THREE.Color(white)},middle:{value:middle}},
  vertexShader:"varying vec3 at;void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
  fragmentShader:`uniform float time,middle;uniform vec2 haze;uniform vec3 white;varying vec3 at;
    // Where the tops of the racks are, how tall a rack is, and how far from one row to the next.
    const float TOP=-15.,TALL=4.6,ROW=5.2,THICK=2.6;
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}

    // From above: 1 inside a snake 150 meters long that goes from left to right. y is how far along it, and z how far across.
    vec3 snake(vec2 p){
      float head=mod(time*3.+150.,310.)-96.,bend=p.x/17.,along=(head-p.x)/100.;
      float across=(p.y-90.-25.*sin(bend))/sqrt(1.+2.2*cos(bend)*cos(bend));
      if (along<-.01 || along>1.05) return vec3(0.);
      float wide=along<.075 ? 5.*sqrt(max(0.,1.-pow((along-.04)/.05,2.)))+1.4 : mix(3.,6.6,smoothstep(.07,.3,along))*mix(1.,.34,smoothstep(.55,.96,along));
      if (along>.96) wide=2.8;
      return vec3(smoothstep(wide+.6,wide-.3,abs(across)),along,across/wide);
    }

    // Small lights on a grid. Far away each is still as wide as a dot of the screen, and dimmer instead.
    vec3 lamps(vec2 grid,vec2 plan,vec2 blur){
      vec2 cell=floor(grid),inner=fract(grid)-.5;
      float roll=hash(cell),busy=hash(cell+7.);
      vec2 wide=clamp(blur*.8,.1,.5);
      float shine=smoothstep(1.,.4,length(inner/wide))*.012/(wide.x*wide.y);
      float lit=busy<.4 ? 1. : step(.4,fract(time*(.2+1.1*busy)+roll*9.));
      vec3 color=roll<.5 ? vec3(.12,1.,.62) : roll<.9 ? vec3(.2,.62,1.) : vec3(1.,.55,.16);
      vec3 all=color*shine*lit*step(.4,hash(cell+3.))*2.6;
      vec3 it=snake(plan);
      if (it.x>0.) {
        // A diamond every few meters, gold on green, and at the end a rattle that will not keep still.
        float diamond=step(abs(fract(it.y*17.)-.5)*2.+abs(it.z)*1.15,.92);
        vec3 coat=mix(vec3(.16,1.,.6),vec3(1.,.62,.16),diamond*step(.08,it.y));
        float loud=1.;
        if (it.y>.96) { coat=vec3(1.,.74,.3); loud=.35+1.5*step(.5,fract(time*9.+floor(it.y*160.)*.5)); }
        all=mix(all,coat*(shine*7.+.13)*loud,it.x);
      }
      return all;
    }

    vec3 below(vec3 eye,vec3 way){
      vec3 far=vec3(.0015,.008,.016)+vec3(.018,.105,.16)*exp(-abs(way.y)*26.);
      if (way.y>-.004) {
        // A roof, with a row of lamps for each few rows of racks.
        float gone=26./max(.004,way.y);
        vec3 p=eye+way*gone;
        vec2 grid=vec2(p.x/21.,p.z/9.);
        vec2 inner=abs(fract(grid)-.5);
        float lamp=step(inner.x,.02+gone*.00004)*step(inner.y,.3),beam=step(.47,inner.y);
        return mix(far,vec3(.002,.006,.010)+vec3(.55,.8,.9)*lamp*.5+vec3(.004,.010,.014)*beam,exp(-gone*.0085));
      }
      float gone=(TOP-eye.y)/way.y;
      vec3 p=eye+way*gone,color;
      float inner=mod(p.x,ROW),dotted=gone*.0013;
      // Seen at a slant, one dot of the screen covers more from near to far than from side to side.
      vec2 blur=vec2(dotted,dotted/max(.03,-way.y));
      if (inner<THICK) color=vec3(.0025,.006,.010)+lamps(vec2(p.x/.65,p.z/.8),vec2(p.x-middle,-p.z),blur/vec2(.65,.8));
      else {
        // Into an aisle: down one side of it, or all the way to the floor.
        float side=way.x>0. ? ROW-inner : THICK-inner,more=abs(way.x)<1e-4 ? 1e4 : side/way.x,down=-way.y*more;
        if (down<TALL) {
          p+=way*more; gone+=more;
          color=vec3(.003,.009,.014)*(1.5-down/TALL)+lamps(vec2(down/.5,p.z/.8),vec2(p.x-middle,-p.z),vec2(dotted,dotted/max(.05,abs(way.x)))/vec2(.5,.8));
        } else {
          p+=way*(TALL/-way.y); gone+=TALL/-way.y;
          // White tiles, by the light of the racks on both sides.
          color=vec3(.010,.060,.085)*(.75+.25*step(.05,fract(p.z/1.2)));
        }
      }
      // Wide ways go across between the blocks.
      color*=mix(.35,1.,smoothstep(2.,3.,abs(mod(p.z,46.)-23.)));
      return mix(far,color,exp(-gone*.0062));
    }

    void main(){
      // The floor shows this window too. There it is seen from under the floor.
      float under=sign(at.y);
      vec3 pane=vec3(at.x,at.y*under,at.z),eye=vec3(cameraPosition.x,cameraPosition.y*under,cameraPosition.z),way=normalize(pane-eye);
      vec3 color=below(eye,way);
      // The hallway's own lights lie faintly on the glass.
      float up=(3.3-pane.y)/max(.02,way.y);
      vec2 hit=vec2(pane.x+way.x*up,pane.z-way.z*up);
      float lamp=step(0.,way.y)*step(abs(hit.y),1.2)*step(abs(mod(hit.x-middle,2.4)-1.2),.36);
      color+=(.02+.5*pow(1.-abs(way.z),5.))*(vec3(.06,.07,.075)+.8*lamp);
      color=mix(color,white,smoothstep(haze.x,haze.y,length(at-cameraPosition)));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`,
});

/** It stands in the wall as a rack does: its front at z = 0. `middle` is how far east it is. */
export function windowRack(middle: number,haze: [number, number],white: number): THREE.Object3D {
  const all=new THREE.Group(), frame=matte(0xe4eaec,{roughness:.5}), seal=matte(0x1c2327,{roughness:.5});
  const glass=put(all,new THREE.PlaneGeometry(LONG,HEAD-SILL),pane(middle,haze,white),0,(HEAD+SILL)/2,-.05);
  glass.castShadow=glass.receiveShadow=false;
  put(all,new THREE.PlaneGeometry(LONG,SILL),frame,0,SILL/2,0).castShadow=false;
  put(all,new THREE.PlaneGeometry(LONG,HIGH-HEAD),frame,0,(HIGH+HEAD)/2,0).castShadow=false;
  // Wide enough to put a cup of coffee on, if there were any.
  put(all,new THREE.BoxGeometry(LONG,.05,.24),frame,0,SILL,.03).castShadow=false;
  for (const x of [-LONG/2+.05,-LONG/6,LONG/6,LONG/2-.05]) {
    put(all,new THREE.BoxGeometry(.09,HEAD-SILL,.09),frame,x,(HEAD+SILL)/2,-.02).castShadow=false;
    for (const side of [-.055,.055]) put(all,new THREE.BoxGeometry(.018,HEAD-SILL,.03),seal,x+side,(HEAD+SILL)/2,-.035).castShadow=false;
  }
  for (const y of [SILL+.03,HEAD-.01]) put(all,new THREE.BoxGeometry(LONG,.02,.03),seal,0,y,-.035).castShadow=false;
  return weld(all);
}
