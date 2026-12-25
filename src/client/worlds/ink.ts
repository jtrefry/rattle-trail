// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Pictures and words that are drawn on something: paper, a screen, a sign.
import * as THREE from "three";
import { drawOn } from "../draw-on.ts";

/** A picture drawn with a pen. */
export function picture(wide: number,high: number,draw: (pen: CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement("canvas");
  canvas.width=wide; canvas.height=high;
  draw(drawOn(canvas));
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

/** The look of a sheet with something on one side of it. From behind it is blank: words are never the wrong way round. */
export function oneSided<Look extends THREE.MeshStandardMaterial>(look: Look,back: THREE.ColorRepresentation=0xefe6cf): Look {
  const {r,g,b}=new THREE.Color(back), blank=`vec3(${[r,g,b].map(part=>part.toFixed(4)).join()})`, before=look.onBeforeCompile;
  look.side=THREE.DoubleSide;
  look.onBeforeCompile=(shader,renderer)=>{
    before.call(look,shader,renderer);
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <map_fragment>",`#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb=${blank};`)
      .replace("#include <emissivemap_fragment>",`vec3 bare=totalEmissiveRadiance*${blank};\n#include <emissivemap_fragment>\nif (!gl_FrontFacing) totalEmissiveRadiance=bare;`);
  };
  look.customProgramCacheKey=()=>"one-sided "+blank+before.toString();
  return look;
}

/** Words on a sheet of paper or a screen, wrapped to fit. Returns where the next line goes. */
export function write(pen: CanvasRenderingContext2D,text: string,x: number,y: number,wide: number,line: number) {
  for (const part of text.split("\n")) {
    let row="";
    for (const word of part.split(" ")) {
      if (row && pen.measureText(row+" "+word).width>wide) { pen.fillText(row,x,y); y+=line; row=word; }
      else row=row ? row+" "+word : word;
    }
    pen.fillText(row,x,y);
    y+=line;
  }
  return y;
}
