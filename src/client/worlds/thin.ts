// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What is thin enough for light to come through, and is cut out of a picture:
// small plants, leaves, sails, and wings.
import * as THREE from "three";
import { rework } from "../rework.ts";
import { phone } from "./painter.ts";
import { surface } from "./surfaces.ts";

export interface Through {
  /** The color of the light that comes through, and how much of it there is: 0 is a stone, and 1 is a petal. */
  color: number;
  much: number;
  /** A picture of where it comes through: the root of how much. Without one, wherever the leaf is lightest. */
  share?: string;
  /** How much of that is also seen from the sunny side, from 0 to 1. */
  both?: number;
  /** How much of it is still there in the shadow of something else, from 0 to 1. The whole sky behind an edge is bright, and not only the sun. */
  round?: number;
  /** How closely somebody has to look toward the sun to see it. */
  narrow?: number;
}

/** Let the sun through a leaf. It is brightest for somebody who looks toward the sun, and there is none in a shadow. */
export function letThrough<T extends THREE.Material>(material: T,{color,much,share,both=.12,round=0,narrow=2}: Through): T {
  return rework(material,"through"+(share ? "-share" : ""),shader=>{
    shader.uniforms.throughColor={value:new THREE.Color(color).multiplyScalar(much)};
    shader.uniforms.throughHow={value:new THREE.Vector3(both,round,narrow)};
    if (share) shader.uniforms.throughShare={value:surface(share)};
    shader.fragmentShader=`uniform vec3 throughColor;uniform vec3 throughHow;${share ? "uniform sampler2D throughShare;" : ""}\n`+shader.fragmentShader.replace("#include <lights_fragment_begin>",`#include <lights_fragment_begin>
      #if NUM_DIR_LIGHTS > 0
      {
        float open_=${share ? "pow(texture2D(throughShare,vMapUv).r,2.)" : "smoothstep(.0,.4,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)))*.97+.03"};
        float toward=max(0.,dot(-geometryViewDir,directLight.direction));
        reflectedLight.directDiffuse+=mix(directLight.color,directionalLights[0].color*dayShare.rgb,throughHow.y)*throughColor*open_*mix(throughHow.x,1.,pow(toward,throughHow.z));
      }
      #endif`);
  });
}

/** How much of the dark eyes are used to by now, from 0 to 1. It is the `gloom` of the world that is drawn. */
export const DARK={airDark:{value:0}};
/**
 * A leaf that is black by day would be a hole in the night. Eyes that are used
 * to the dark see little color, and more of what is dark. So the darkest shades
 * come up, most of them toward the blue of the stars, and the veins stay the
 * lightest thing on it. What the sky gives also lies along its edge, and slides
 * over it where one looks along it. By day nothing changes. `much` is how far
 * it comes up: less for what lies in the light of the ground. `share` is the
 * picture that `letThrough` has.
 */
export function starlit<T extends THREE.Material>(material: T,much=1,share?: string): T {
  return rework(material,"starlit"+(share ? "-share" : ""),shader=>{
    Object.assign(shader.uniforms,DARK,{nightly:{value:much}});
    if (share) shader.uniforms.throughShare={value:surface(share)};
    shader.fragmentShader="uniform float airDark,nightly;\n"+shader.fragmentShader
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        float most_=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
        vec3 night_=airDark*nightly*mix(diffuseColor.rgb/max(most_,1e-4),vec3(.74,.85,1.),.62)*mix(sqrt(most_),most_,smoothstep(.04,.4,most_));
        // A lamp is close and strong, and shows less of it than the whole sky does.
        diffuseColor.rgb=max(diffuseColor.rgb,.5*night_);`)
      .replace("#include <lights_fragment_begin>",`#include <lights_fragment_begin>
        float edge_=${share ? "pow(texture2D(throughShare,vMapUv).r,2.)" : "0."},along_=pow(1.-abs(dot(normal,geometryViewDir)),3.);
        reflectedLight.indirectDiffuse+=irradiance*(.45*night_+airDark*nightly*vec3(.7,.83,1.)*(.12*edge_+.2*along_));`);
  });
}

/**
 * For anything that is cut out of a picture. Its edges are smooth without being
 * see-through, so it needs no sorting. What it says about alpha is only for
 * the edges: without the blending, the page would shine through them.
 */
export const EDGES={
  side:THREE.DoubleSide,alphaTest:.42,alphaToCoverage:true,
  blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
} as const;

/**
 * Undo what a picture that is cut out does at its edges, where it fades to
 * black. See `surfaces.ts`. Far away, one dot on the screen holds many of the
 * picture, some with grass in them and some without. Then the dot is covered
 * by as much as there is grass in it. A sharp edge there would make thick
 * stumps of thin straw.
 */
export const cutOut=<T extends THREE.Material>(material: T): T=>rework(material,"cut",shader=>{
  shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\ndiffuseColor.rgb/=max(sampledDiffuseColor.a,.05);")
    // What is see-through all over, as a skin is, has no edge to cut.
    .replace("#include <alphatest_fragment>",`#ifdef USE_ALPHATEST
    {
      float holds=length(fwidth(vMapUv*vec2(textureSize(map,0)))),a=diffuseColor.a;
      float dots=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      diffuseColor.a=mix(smoothstep(alphaTest,alphaTest+fwidth(a),a),min(1.,a*(1.15+.9*(1.-a)*(dots-.5))),smoothstep(1.3,3.2,holds));
      if (diffuseColor.a<.06) discard;
    }
    #endif`);
});

export interface Cut {
  /** Where it is in its picture: x, y, wide, and high, as shares of the whole, from the lower left corner. */
  at: readonly [number, number, number, number];
  /** How large it is, in meters. */
  wide: number; tall: number;
  /** How many sheets cross in the middle, and how far each bends toward its edges, as a share of its width. */
  sheets?: number; bend?: number;
  /** How far it is sunk into the ground, in meters. */
  sunk?: number;
  /** How finely a sheet divides, across and up. A phone does with less. */
  parts?: readonly [number, number];
}
/** A plant from a picture: a few curved sheets that cross in the middle. It catches light as a bush does, and not as paper does. */
export function sheets({at: [x,y,w,h],wide,tall,sheets: count=2,bend=.12,sunk=.02,parts=phone ? [2,1] : [3,2]}: Cut): THREE.BufferGeometry {
  const spots: number[]=[], ways: number[]=[], places: number[]=[], faces: number[]=[], [across,up]=parts;
  for (let k=0;k<count;k++) {
    const turn=Math.PI*k/count+.3, cos=Math.cos(turn), sin=Math.sin(turn), first=spots.length/3, side=k%2 ? -1 : 1;
    for (let j=0;j<=up;j++) for (let i=0;i<=across;i++) {
      const s=2*i/across-1, t=j/up, a=.5*wide*s, b=side*bend*wide*(s*s-.3)*(.35+.65*t), px=a*cos+b*sin, pz=-a*sin+b*cos;
      spots.push(px,t*tall-sunk-.05*tall*s*s*t,pz);
      const long=Math.hypot(1.5*px/wide,.45+.5*t,1.5*pz/wide);
      ways.push(1.5*px/wide/long,(.45+.5*t)/long,1.5*pz/wide/long);
      places.push(x+w*(.5+.5*s*.985),y+h*(.004+.992*t));
      if (i<across && j<up) { const n=first+j*(across+1)+i, over=n+across+1; faces.push(n,n+1,over, n+1,over+1,over); }
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(places,2));
  shape.setIndex(faces);
  return shape;
}
