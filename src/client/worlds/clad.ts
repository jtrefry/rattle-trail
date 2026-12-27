// SPDX-License-Identifier: MIT

// Models that wear a picture: trunks in their bark, and stones. The color that
// a shape brings goes over the picture, so white leaves it as it is.
import * as THREE from "three";
import { partLeaves } from "../part.ts";
import { rework } from "../rework.ts";
import { clad, surface } from "./surfaces.ts";
import { starlit } from "./thin.ts";

interface Wear {
  /** A tint over the picture. */
  color?: number;
  roughness?: number;
  /** How deep its bumps are. 1 is as they were scanned. */
  deep?: number;
}

/** For trunks, roots and limbs, whose shape says where it is in the picture. See `limb` in `props.ts`. With `parts`, whatever crosses the player dissolves, and the camera goes through it. That is for bare limbs, which would have it jump back and forth. */
export const bark=(name: string,{color=0xffffff,roughness=.8,deep=1,parts=false}: Wear & { parts?: boolean }={})=>clad(name,"bark"+[color,roughness,deep,parts],map=>{
  const look=new THREE.MeshStandardMaterial({map,normalMap:surface(name+"-bump"),normalScale:new THREE.Vector2(deep,deep),color,roughness,vertexColors:true});
  if (parts) { partLeaves(look,"limb"); look.userData.airy=true; }
  return look;
});

interface Stony extends Wear {
  size?: number;
  /** How far a dark one comes up at night, as in `starlit`. */
  black?: number;
  /** Somebody can carry it off, so its picture has to come along. */
  loose?: boolean;
}
/**
 * For stones, and anything else that stays where it is. The picture is laid on
 * from above and from the sides, `size` meters wide, wherever the stone stands,
 * so no two of them look the same.
 */
export const stony=(name: string,wear: Stony={})=>clad(name,"stony"+[wear.color,wear.roughness,wear.deep,wear.size,wear.black,wear.loose],map=>stoneLook(name,map,wear));
/** The same as a new one each time, for whoever changes it. */
export function stoneLook(name: string,map: THREE.Texture,{color=0xffffff,roughness=.88,deep=1,size=1.6,black=0,loose=false}: Stony={}) {
  const look=rework(new THREE.MeshStandardMaterial({color,roughness,vertexColors:true}),"stony"+(loose ? "-loose" : ""),shader=>{
    Object.assign(shader.uniforms,{stoneSkin:{value:map},stoneBump:{value:surface(name+"-bump")},stoneLay:{value:new THREE.Vector2(1/size,deep)}});
    shader.vertexShader="varying vec3 stoneAt,stoneWay;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vec4 stands=vec4(position,1.);vec3 faces=normal;
      #ifdef USE_INSTANCING
        stands=instanceMatrix*stands;faces=mat3(instanceMatrix)*faces;
      #endif
      ${loose ? "stoneAt=position;stoneWay=normal;" : "stoneAt=(modelMatrix*stands).xyz;stoneWay=mat3(modelMatrix)*faces;"}`);
    shader.fragmentShader=(loose ? "uniform mat3 normalMatrix;" : "")+"varying vec3 stoneAt,stoneWay;uniform sampler2D stoneSkin,stoneBump;uniform vec2 stoneLay;vec3 stoneShare;\n"+shader.fragmentShader
      .replace("#include <color_fragment>",`#include <color_fragment>
        vec3 lies=stoneAt*stoneLay.x;
        stoneShare=pow(abs(normalize(stoneWay)),vec3(5.));stoneShare/=stoneShare.x+stoneShare.y+stoneShare.z;
        diffuseColor.rgb*=texture2D(stoneSkin,lies.zy).rgb*stoneShare.x+texture2D(stoneSkin,lies.xz).rgb*stoneShare.y+texture2D(stoneSkin,lies.xy).rgb*stoneShare.z;`)
      .replace("#include <normal_fragment_maps>",`{
        vec2 a=texture2D(stoneBump,lies.zy).xy*2.-1.,b=texture2D(stoneBump,lies.xz).xy*2.-1.,c=texture2D(stoneBump,lies.xy).xy*2.-1.;
        normal=normalize(normal+${loose ? "normalMatrix" : "mat3(viewMatrix)"}*(stoneLay.y*(vec3(0.,a.y,a.x)*stoneShare.x+vec3(b.x,0.,b.y)*stoneShare.y+vec3(c,0.)*stoneShare.z)));
      }`);
  });
  return black ? starlit(look,black) : look;
}
