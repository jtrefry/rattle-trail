// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// Three.js writes the whole lighting out once for each lamp. Umbra has 16, so the
// graphics card had long programs to read, and worked out every lamp for every dot,
// also those too far away to light it. Here it goes through them in a loop, and
// passes over the dark ones, so a lamp that nobody has lit costs nothing. The last
// ones are only there for their number (programs.ts), and it stops at the first of
// those. Whatever is lit looks as it did.
import * as THREE from "three";
import { oneLampAfterAnother } from "../snake-model/only-snakes.ts";

const {ShaderChunk}=THREE, FOUND="getPointLightInfo( pointLight, geometryPosition, directLight );";
if (!ShaderChunk.lights_fragment_begin.includes(FOUND)) throw new Error("the lamps of three.js have changed");
ShaderChunk.lights_fragment_begin=oneLampAfterAnother(ShaderChunk.lights_fragment_begin).replace(FOUND,FOUND+"\n\t\tif ( ! directLight.visible ) continue;");
