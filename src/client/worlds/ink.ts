// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Pictures and words that are drawn on something: paper, a screen, a sign.
import * as THREE from "three";

/** A picture drawn with a pen. */
export function picture(wide: number,high: number,draw: (pen: CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement("canvas");
  canvas.width=wide; canvas.height=high;
  draw(canvas.getContext("2d")!);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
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
