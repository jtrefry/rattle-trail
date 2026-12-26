// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The pictures that a world is covered in: its ground, rock, bark, leaves and
// skins. They are in `public/surfaces/`, each named after its world, such as
// `vesper-sand.webp`. They are asked for on the way there and let go afterward,
// so that a phone never holds more than one far world. The end of a name says
// what is in it:
//
//   -bump   gray, for how high the surface is. It becomes slopes when it comes,
//           unless it is a normal map already, which is mostly blue
//   -share  gray, for how much of something there is, such as light through a leaf
//   -cut    a picture with nothing round it, such as a plant
import * as THREE from "three";
import { drawOn } from "../draw-on.ts";

interface Held { map: THREE.Texture; loaded: Promise<void>; clads: Map<string, THREE.Material> }
const held=new Map<string, Held>();
/** A worker has no images, but it has bitmaps, which have to come the right way up. Snakes of some worlds are drawn in one, for the journal. */
const load=(name: string): Promise<HTMLImageElement | ImageBitmap>=>("document" in globalThis ? new THREE.ImageLoader()
  : new THREE.ImageBitmapLoader().setOptions({imageOrientation:"flipY",premultiplyAlpha:name.endsWith("-cut") ? "premultiply" : "none"})).loadAsync("/surfaces/"+name+".webp");
/** How steep a bump is that goes from black to white in one dot, as a share of the steepest there can be. */
const STEEP=2.6;

/**
 * One picture, by its name. It repeats, and is gray until it has come. Bumps
 * come as slopes: red and green say which way they lean, as in any normal map,
 * and alpha says how high they are.
 */
export function surface(name: string): THREE.Texture {
  return ask(name).map;
}
function ask(name: string): Held {
  const known=held.get(name);
  if (known) return known;
  const bump=name.endsWith("-bump"), map: THREE.Texture=bump ? new THREE.DataTexture(new Uint8Array([128,128,255,128]),1,1) : new THREE.Texture();
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=8;
  if (!/-(bump|share)$/.test(name)) map.colorSpace=THREE.SRGBColorSpace;
  // What is round a plant is black. Without this, its edges would be too.
  if (name.endsWith("-cut")) map.premultiplyAlpha=true;
  const loaded=load(name).then(image=>{
    // Somebody may have gone home in the meantime.
    if (held.get(name)?.map!==map) return;
    if (bump) map.image=slopes(image); else map.image=image;
    map.needsUpdate=true;
  }).catch(()=>{
    // A picture that does not come is missed, and is no reason to keep somebody out of a world.
    console.error("No picture "+name);
    // Where there is no page there is nothing to draw the gray on, and nobody to see it.
    if (!bump && "document" in globalThis && held.get(name)?.map===map) { map.image=plainGray(); map.needsUpdate=true; }
  });
  const one={map,loaded,clads:new Map()};
  held.set(name,one);
  return one;
}

/** Something to look at in place of a picture that is lost. */
function plainGray() {
  const canvas=document.createElement("canvas"), pen=drawOn(canvas);
  canvas.width=canvas.height=4;
  pen.fillStyle="#8a8580";
  pen.fillRect(0,0,4,4);
  return canvas;
}

/** Which way each dot of a gray picture leans, and how high it is. Its edges meet. */
function slopes(image: HTMLImageElement | ImageBitmap): { data: Uint8Array; width: number; height: number } {
  const canvas=document.createElement("canvas"), {width,height}=image, pen=drawOn(canvas);
  canvas.width=width; canvas.height=height;
  pen.drawImage(image,0,0);
  const gray=pen.getImageData(0,0,width,height).data, data=new Uint8Array(4*width*height);
  let blue=0;
  for (let n=0;n<gray.length;n+=4) blue+=gray[n+2]!-gray[n]!;
  const already=blue>40*width*height;
  // The first row of a texture is its lowest.
  const high=(x: number,y: number)=>gray[4*((height-1-(y+height)%height)*width+(x+width)%width)]!;
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    if (already) { const from=4*((height-1-y)*width+x), to=4*(y*width+x); data.set(gray.subarray(from,from+3),to); data[to+3]=128; continue; }
    const east=(high(x-1,y)-high(x+1,y))/255*STEEP, north=(high(x,y-1)-high(x,y+1))/255*STEEP, long=Math.hypot(east,north,1), n=4*(y*width+x);
    data[n]=127.5+127.5*east/long; data[n+1]=127.5+127.5*north/long; data[n+2]=127.5+127.5/long; data[n+3]=high(x,y);
  }
  return {data,width,height};
}

/** Several pictures of bumps in one, a layer for each, so that a material may have many. They must be of one size. A missing one is flat. */
export function stack(names: readonly string[]): THREE.DataArrayTexture {
  const images=names.map(name=>surface(name).image as { data: Uint8Array; width: number; height: number }), {width,height}=images.reduce((a,b)=>a.width<b.width ? b : a);
  const data=new Uint8Array(4*width*height*names.length);
  images.forEach((image,i)=>{
    const layer=data.subarray(4*width*height*i,4*width*height*(i+1));
    if (image.width===width && image.height===height) layer.set(image.data);
    else for (let n=0;n<layer.length;n+=4) layer.set([128,128,255,128],n);
  });
  const all=new THREE.DataArrayTexture(data,width,height,names.length);
  all.wrapS=all.wrapT=THREE.RepeatWrapping;
  all.magFilter=THREE.LinearFilter;
  all.minFilter=THREE.LinearMipmapLinearFilter;
  all.generateMipmaps=true;
  all.anisotropy=8;
  all.needsUpdate=true;
  return all;
}

/** A material that belongs to a picture and goes with it. The same `key` gives the same one, so things draw together. */
export function clad<T extends THREE.Material>(name: string,key: string,make: (map: THREE.Texture) => T): T {
  const {map,clads}=ask(name);
  let material=clads.get(key) as T | undefined;
  if (!material) clads.set(key,material=make(map));
  return material;
}

/** Ask for a world's pictures, and wait until they are here, but no longer than this many milliseconds. */
export async function gather(names: readonly string[],most=Infinity): Promise<void> {
  const all=Promise.all(names.map(name=>ask(name).loaded));
  await (most===Infinity ? all : Promise.race([all,new Promise(done=>setTimeout(done,most))]));
}

/** When all that anybody has asked for so far is here. */
export async function settled(): Promise<void> {
  await Promise.all([...held.values()].map(one=>one.loaded));
}

/** Have the browser keep some at hand, without the graphics card holding them yet. */
export function nearer(names: readonly string[]) {
  for (const name of names) if (!held.has(name)) new Image().src="/surfaces/"+name+".webp";
}

/** Let go of every picture but these, and of what was made with them. */
export function keepOnly(names: readonly string[]) {
  for (const [name,{map,clads}] of held) if (!names.includes(name)) {
    map.dispose();
    for (const material of clads.values()) material.dispose();
    held.delete(name);
  }
}

/** Whether a picture belongs to the world that is here. */
export const has=(name: string)=>held.has(name);
/** How many are held now, for tests. */
export const holding=()=>[...held.keys()];
