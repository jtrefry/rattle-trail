// SPDX-License-Identifier: MIT

// The ground of a far world, a square at a time. Up to four pictures lie on it,
// each where the world says, and a trail runs over them. The rules that make it
// look like ground, and not like a carpet:
//
// - The higher parts of one picture stick out of the next, so sand lies between
//   stones, and no edge is a line.
// - No picture is laid twice in the same place, so nobody sees it repeat.
// - It is dark under whatever stands on it.
import * as THREE from "three";
import { rework } from "../rework.ts";
import { noise, toLine } from "./painter.ts";
import type { Painter } from "./painter.ts";
import { grain } from "./props.ts";
import { bothWays } from "./squares.ts";
import { stack, surface } from "./surfaces.ts";
import { starlit } from "./thin.ts";

/** One picture that lies on the ground. */
export interface Layer {
  /** Its name, such as `vesper-sand`. Its bumps are in `vesper-sand-bump`. */
  picture: string;
  /** How many meters wide it is on the ground. */
  size: number;
  /** How deep its bumps are. 1 is as they were scanned. */
  deep?: number;
}

export interface Ground {
  /** At most four. */
  layers: Layer[];
  /**
   * How much of each lies at a point, into `share`. They need not add up to 1.
   * `steep` is how far the ground rises in one meter.
   */
  shares(x: number,z: number,steep: number,share: number[]): void;
  /** What a trail is made of. */
  trail: Layer;
  /** Where else the picture of the trail lies, from 0 to 1, for a world with a place like that. */
  worn?(x: number,z: number): number;
  /** Where the shape of the ground is finer than its squares, such as hollows and ruts. Everything there is still in `height`. */
  fine?: readonly Fine[];
  /** How far its darkest parts come up at night, as in `starlit`. */
  black?: number;
}
/** A part of the ground, with a point every `apart` meters. */
export interface Fine { west: number; east: number; north: number; south: number; apart: number }

/** A dark spot under something: how far it reaches, and how dark it is in the middle. */
export interface Shade { x: number; z: number; wide: number; dark: number }

/** A square of ground, in meters. */
export const TILE=48;
/** Into how many parts the shares of its pictures divide, and its trails and shadows. */
const SHARES=96, WEAR=192;
/** How much of the light can be gone under many things together. Some of the sky is seen from everywhere. */
const DARKEST=.58;
/** How far those pictures reach over the edge of the square, in meters, so that no seam shows. */
const OVER=1, ACROSS=TILE+2*OVER;

/** Everything that the squares of one world share. `cells` is into how many parts the shape of one divides. Nothing is drawn over the hole, which is x, z and how wide. */
export function makeSoil(painter: Painter & { ground: Ground },cells: number,hole=new THREE.Vector3(0,0,-1)) {
  const {ground,soil,under}=painter, all=[...ground.layers,ground.trail], count=ground.layers.length;
  const height=(x: number,z: number)=>painter.height(x,z)-(under?.(x,z) ?? 0);
  const uniforms={
    ...Object.fromEntries(all.map(({picture},i)=>["skin"+i,{value:surface(picture)}])),
    reliefs:{value:stack(all.map(({picture})=>picture+"-bump"))},
    grain:{value:grain()},
    hole:{value:hole},
    /** For each picture, how many times it goes into a meter, and how deep its bumps are. */
    lay:{value:all.map(({size,deep=1})=>new THREE.Vector2(1/size,deep))},
  };
  const change=(own: Record<string, THREE.IUniform>)=>(shader: Parameters<THREE.Material["onBeforeCompile"]>[0])=>{
    Object.assign(shader.uniforms,uniforms,own);
    shader.vertexShader="varying vec2 flatAt;varying vec2 tileAt;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      flatAt=(modelMatrix*vec4(position,1.)).xz;tileAt=(uv*${TILE}.+${OVER}.)/${ACROSS}.;`);
    shader.fragmentShader=`varying vec2 flatAt,tileAt;uniform sampler2D grain,shares,wear;uniform vec3 hole;uniform highp sampler2DArray reliefs;uniform vec2 lay[${all.length}];
      ${all.map((_,i)=>`uniform sampler2D skin${i};`).join("")}
      vec3 leaning;float shaded;
      /** Two pieces of the same picture, from two places in it, and where one gives way to the other. */
      struct Piece{vec2 a,b;float t;};
      Piece piece(vec2 at,float roll){float n=roll*9.,i=floor(n);return Piece(at+sin(vec2(3.1,7.3)*i)*3.7,at+sin(vec2(3.1,7.3)*(i+1.))*3.7,smoothstep(.25,.75,n-i));}
      vec4 relief(Piece p,int which,vec2 dx,vec2 dy){return mix(textureGrad(reliefs,vec3(p.a,which),dx,dy),textureGrad(reliefs,vec3(p.b,which),dx,dy),p.t);}
      `+shader.fragmentShader
      .replace("#include <color_fragment>",`
        if(distance(flatAt,hole.xy)<hole.z)discard;
        vec4 share=texture2D(shares,tileAt+.02*(texture2D(grain,flatAt*.13).rg-.5));
        vec2 worn=texture2D(wear,tileAt).rg;
        float roll=texture2D(grain,flatAt*.0137).r*.7+texture2D(grain,flatAt*.0531).r*.3,most=0.;
        vec2 ax=dFdx(flatAt),ay=dFdy(flatAt);
        float part[${count+1}];vec4 lean[${count+1}];Piece at[${count+1}];
        ${all.map((_,i)=>`{
          float w=${i===count ? "worn.x" : `share[${i}]*(1.-smoothstep(.55,1.,worn.x))`};
          part[${i}]=0.;lean[${i}]=vec4(.5);
          if (w>.015) {
            at[${i}]=piece(flatAt*lay[${i}].x,roll);
            lean[${i}]=relief(at[${i}],${i},ax*lay[${i}].x,ay*lay[${i}].x);
            part[${i}]=w+.55*lean[${i}].a*smoothstep(0.,.25,w);
            most=max(most,part[${i}]);
          }
        }`).join("")}
        vec3 skin=vec3(0.);float sum=0.;vec2 lie=vec2(0.);
        ${all.map((_,i)=>`{
          float w=max(0.,part[${i}]-most+.2);
          if (w>0.) {
            vec2 dx=ax*lay[${i}].x,dy=ay*lay[${i}].x;
            skin+=w*mix(textureGrad(skin${i},at[${i}].a,dx,dy).rgb,textureGrad(skin${i},at[${i}].b,dx,dy).rgb,at[${i}].t);
            lie+=w*lay[${i}].y*(lean[${i}].xy*2.-1.);
            sum+=w;
          }
        }`).join("")}
        diffuseColor.rgb*=skin/max(sum,.001);
        // Broad patches of lighter and darker ground, for whoever looks far.
        diffuseColor.rgb*=.62+.5*texture2D(grain,flatAt*.0061+.4).r+.26*texture2D(grain,flatAt*.031).r;
        shaded=worn.y;
        diffuseColor.rgb*=1.-shaded;
        leaning=vec3(lie.x,0.,lie.y)/max(sum,.001);
        #include <color_fragment>`)
      .replace("#include <normal_fragment_maps>","normal=normalize(normal+mat3(viewMatrix)*leaning);")
      // Little of the sky is seen from under a plant either.
      .replace("#include <lights_fragment_end>","#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=1.-.35*shaded;");
  };

  /**
   * The corners of one square: a grid of cells, and a finer grid in every cell
   * that has more to show. Where a fine cell meets a plain one, its points lie
   * on the straight edge between them, so there is no gap.
   */
  function grid(x0: number,z0: number) {
    const side=TILE/cells, points: [x: number, y: number, z: number, step: number][]=[], faces: number[]=[];
    const fineness=(i: number,j: number)=>i<0 || j<0 || i>=cells || j>=cells ? 0 : Math.max(0,...(ground.fine ?? []).filter(one=>one.west<x0+(i+1)*side && one.east>x0+i*side && one.north<z0+(j+1)*side && one.south>z0+j*side).map(one=>Math.ceil(side/one.apart)));
    for (let j=0;j<=cells;j++) for (let i=0;i<=cells;i++) points.push([i*side,height(x0+i*side,z0+j*side),j*side,side]);
    for (let j=0;j<cells;j++) for (let i=0;i<cells;i++) {
      const parts=fineness(i,j), corner=j*(cells+1)+i, first=parts ? points.length : corner, wide=parts ? parts+1 : cells+1;
      if (parts) for (let b=0;b<=parts;b++) for (let a=0;a<=parts;a++) {
        const x=(i+a/parts)*side, z=(j+b/parts)*side, across=(b===0 && fineness(i,j-1)!==parts) || (b===parts && fineness(i,j+1)!==parts), down=(a===0 && fineness(i-1,j)!==parts) || (a===parts && fineness(i+1,j)!==parts);
        const from=corner+(a===parts ? 1 : 0)+(b===parts ? cells+1 : 0), mix=(p: number,q: number,t: number)=>points[p]![1]*(1-t)+points[q]![1]*t;
        points.push([x,across ? mix(from-(a===parts ? 1 : 0),from+(a===parts ? 0 : 1),a/parts) : down ? mix(from-(b===parts ? cells+1 : 0),from+(b===parts ? 0 : cells+1),b/parts) : height(x0+x,z0+z),z,side/parts]);
      }
      for (let b=0;b<(parts || 1);b++) for (let a=0;a<(parts || 1);a++) { const n=first+b*wide+a; faces.push(n,n+wide,n+1, n+wide,n+wide+1,n+1); }
    }
    const shape=new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(points.flatMap(([x,y,z])=>[x-TILE/2,y,z-TILE/2]),3));
    shape.setAttribute("normal",new THREE.BufferAttribute(new Float32Array(3*points.length),3));
    shape.setAttribute("uv",new THREE.Float32BufferAttribute(points.flatMap(([x,,z])=>[x/TILE,1-z/TILE]),2));
    shape.setIndex(faces);
    return {shape,steps:points.map(one=>one[3])};
  }

  /** Build one square. `trails` and `shades` may be more than touch it. */
  function tile(i: number,j: number,trails: readonly (readonly [number, number, number, number])[],shades: readonly Shade[]) {
    const x0=i*TILE, z0=j*TILE, {shape,steps}=grid(x0,z0);
    bothWays(shape,cells);
    const at=shape.attributes.position!, normal=shape.attributes.normal!, side=TILE/cells, way=new THREE.Vector3(), slope=new Float32Array(at.count), tint=new Float32Array(3*at.count), color=new THREE.Color();
    for (let n=0;n<at.count;n++) {
      const x=at.getX(n)+x0+TILE/2, z=at.getZ(n)+z0+TILE/2, step=steps[n]!;
      // From the world and not from this square, so that no seam shows.
      way.set(height(x-step,z)-height(x+step,z),2*step,height(x,z-step)-height(x,z+step)).normalize();
      normal.setXYZ(n,way.x,way.y,way.z);
      slope[n]=Math.hypot(way.x,way.z)/way.y;
      color.setRGB(1,1,1);
      soil?.(x,z,color);
      tint.set([color.r,color.g,color.b],3*n);
    }
    shape.setAttribute("color",new THREE.BufferAttribute(tint,3));
    shape.computeBoundingSphere();

    const share=[0,0,0,0], lies=new Uint8Array(4*SHARES*SHARES);
    for (let v=0;v<SHARES;v++) for (let u=0;u<SHARES;u++) {
      const east=ACROSS*(u+.5)/SHARES-OVER, south=ACROSS*(1-(v+.5)/SHARES)-OVER, n=4*(v*SHARES+u), cell=(meters: number)=>THREE.MathUtils.clamp(Math.round(meters/side),0,cells);
      share.fill(0);
      ground.shares(x0+east,z0+south,slope[cell(south)*(cells+1)+cell(east)]!,share);
      const sum=Math.max(.001,share[0]!+share[1]!+share[2]!+share[3]!);
      for (let k=0;k<4;k++) lies[n+k]=255*Math.max(0,share[k]!)/sum;
    }
    const wear=new Uint8Array(2*WEAR*WEAR), step=ACROSS/WEAR, touches=(west: number,east: number,north: number,south: number)=>west<x0+TILE+OVER && east>x0-OVER && north<z0+TILE+OVER && south>z0-OVER;
    /** Every dot in a square round something. */
    const visit=(west: number,east: number,north: number,south: number,each: (n: number,x: number,z: number) => void)=>{
      const first=(from: number)=>Math.max(0,Math.ceil((from+OVER)/step-.5)), last=(to: number)=>Math.min(WEAR-1,Math.floor((to+OVER)/step-.5));
      for (let v=first(north-z0);v<=last(south-z0);v++) for (let u=first(west-x0);u<=last(east-x0);u++) each(2*((WEAR-1-v)*WEAR+u),x0-OVER+(u+.5)*step,z0-OVER+(v+.5)*step);
    };
    if (ground.worn) visit(x0-OVER,x0+TILE+OVER,z0-OVER,z0+TILE+OVER,(n,x,z)=>{ wear[n]=255*ground.worn!(x,z); });
    const edge=2.6;
    for (const trail of trails) {
      const [a,b,c,d]=trail, west=Math.min(a,c)-edge, east=Math.max(a,c)+edge, north=Math.min(b,d)-edge, south=Math.max(b,d)+edge;
      if (!touches(west,east,north,south)) continue;
      visit(west,east,north,south,(n,x,z)=>{
        const away=toLine(x,z,trail);
        if (away>edge) return;
        // People cut corners, step round puddles, and wander.
        const wide=away+.42*noise(x*.55,z*.55)+.2*noise(x*1.9+7,z*1.9);
        wear[n]=Math.max(wear[n]!,255*(1-THREE.MathUtils.smoothstep(wide,.55,1.75)));
      });
    }
    for (const {x,z,wide,dark} of shades) {
      if (!touches(x-wide,x+wide,z-wide,z+wide)) continue;
      visit(x-wide,x+wide,z-wide,z+wide,(n,px,pz)=>{
        const here=dark*(1-THREE.MathUtils.smoothstep(Math.hypot(px-x,pz-z)/wide,.12,1)), was=wear[n+1]!/255;
        // Two shadows together are darker than one, and never black.
        wear[n+1]=255*Math.min(DARKEST,1-(1-was)*(1-here));
      });
    }
    const own={shares:{value:dotted(lies,SHARES,THREE.RGBAFormat)},wear:{value:dotted(wear,WEAR,THREE.RGFormat)}};
    const look=rework(new THREE.MeshLambertMaterial({vertexColors:true}),"ground"+count,change(own));
    if (ground.black) starlit(look,ground.black);
    const mesh=new THREE.Mesh(shape,look);
    mesh.position.set(x0+TILE/2,0,z0+TILE/2);
    mesh.receiveShadow=true;
    return {mesh,free() { shape.dispose(); look.dispose(); own.shares.value.dispose(); own.wear.value.dispose(); }};
  }
  return {tile,free() { uniforms.reliefs.value.dispose(); }};
}
export type Soil=ReturnType<typeof makeSoil>;

function dotted(data: Uint8Array,side: number,format: THREE.PixelFormat) {
  const map=new THREE.DataTexture(data,side,side,format);
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=4;
  // A row of the narrower kind may not end on a multiple of four bytes.
  map.unpackAlignment=1;
  map.needsUpdate=true;
  return map;
}
