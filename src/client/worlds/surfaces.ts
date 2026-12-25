// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The pictures that a world is covered in: its ground, rock, bark, leaves and
// skins. They are in `public/surfaces/`, each named after its world, such as
// `vesper-sand.webp`. They are asked for on the way there and let go afterward,
// so that a phone never holds more than one far world.
import * as THREE from "three";

const held=new Map<string, { map: THREE.Texture; loaded: Promise<void> }>();
const loader=new THREE.TextureLoader();

/** One picture, by its name. It repeats, and is empty until it has come. `data` is for bumps and shares, which are not colors. */
export function surface(name: string,{data=false}={}): THREE.Texture {
  const known=held.get(name);
  if (known) return known.map;
  let done=()=>{};
  const loaded=new Promise<void>(resolve=>{ done=resolve; });
  // A picture that does not come is missed, and is no reason to keep somebody out of a world.
  const map=loader.load("/surfaces/"+name+".webp",()=>done(),undefined,()=>{ console.error("No picture "+name); done(); });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=8;
  if (!data) map.colorSpace=THREE.SRGBColorSpace;
  held.set(name,{map,loaded});
  return map;
}

/** Ask for a world's pictures, and wait until they are here. Those that end in `-bump` or `-share` are data. */
export async function gather(names: readonly string[]): Promise<void> {
  await Promise.all(names.map(name=>{ surface(name,{data:/-(bump|share)$/.test(name)}); return held.get(name)!.loaded; }));
}

/** Have the browser keep some at hand, without the graphics card holding them yet. */
export function nearer(names: readonly string[]) {
  for (const name of names) if (!held.has(name)) new Image().src="/surfaces/"+name+".webp";
}

/** Let go of every picture but these. */
export function keepOnly(names: readonly string[]) {
  for (const [name,{map}] of held) if (!names.includes(name)) { map.dispose(); held.delete(name); }
}

/** How many are held now, for tests. */
export const holding=()=>[...held.keys()];
