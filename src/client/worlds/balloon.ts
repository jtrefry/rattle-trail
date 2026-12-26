// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What somebody says out loud in a scene, over their head, for everybody to read.
import * as THREE from "three";
import { drawOn } from "../draw-on.ts";

function page(wide: number,tall: number,draw: (pen: CanvasRenderingContext2D) => void) {
  const canvas=document.createElement("canvas");
  canvas.width=wide; canvas.height=tall;
  draw(drawOn(canvas));
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

/** `show` it over a point, from 0 to 1. Far away it grows, so that it can still be read, and close by it is small enough to see all of it. */
export function balloon(parent: THREE.Object3D,text: string) {
  const ruler=drawOn(document.createElement("canvas")), font="600 62px system-ui,sans-serif";
  ruler.font=font;
  const wide=Math.ceil(ruler.measureText(text).width)+92, middle=wide/2;
  const map=page(wide,160,pen=>{
    pen.fillStyle="#fffdf4"; pen.strokeStyle="#2c3a22"; pen.lineWidth=5;
    pen.beginPath();
    pen.roundRect(6,6,wide-12,112,40);
    pen.fill(); pen.stroke();
    pen.beginPath();
    pen.moveTo(middle-26,115); pen.lineTo(middle-4,154); pen.lineTo(middle+22,115);
    pen.fill(); pen.stroke();
    pen.fillRect(middle-28,104,52,13);
    pen.fillStyle="#23301b"; pen.font=font; pen.textAlign="center"; pen.textBaseline="middle";
    pen.fillText(text,middle,64);
  });
  const one=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthTest:false,fog:false,toneMapped:false}));
  one.center.set(.5,0);
  one.renderOrder=20;
  one.visible=false;
  parent.add(one);
  return {hide() { one.visible=false; },show(over: THREE.Vector3,much: number,camera: Pick<THREE.Camera,"position">) {
    one.visible=much>.01;
    if (!one.visible) return;
    const away=camera.position.distanceTo(over), far=Math.max(Math.min(1,away/3.4),away/7);
    one.position.copy(over).setY(over.y+.34*far);
    one.scale.set(wide/320,.5,1).multiplyScalar(much*far);
  }};
}
