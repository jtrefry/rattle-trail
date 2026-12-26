// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Voices that carry: an echo, a whisper, and a lamp. The trail says what is on
// its way, from where to where, and for how long. The world's own folder shows
// it going, and says where it comes out. This puts the words there, when they
// arrive. `server/src/game/voices.rt` has the rule.
import * as THREE from "three";
import type { ToPlayer } from "./api.ts";
import { $ } from "./dom.ts";
import { ago } from "./lasting.ts";

type Told=Extract<ToPlayer, { type: "carried" }>;
/** Seconds that the words can be read, and that a light or a ring takes to fade. */
const SHOWN=5, FADES=2, MINUTE=60_000;

export interface Voice extends Told {
  /** Seconds since it set out. */
  age: number;
  /** Where in the picture the words come out. A world's painter says, or nobody does. */
  at?: THREE.Vector3;
  /** How many times a lamp flashes, or how many beats it has: one for each word. */
  beats: number;
}

/** Everything on its way or just arrived, for any painter that wants to show it. */
export const voices: Voice[]=[];

const beatsIn=(words: string)=>Math.min(4,words.split(" ").length);
export function hearVoice(news: Told) {
  voices.push({...news,age:0,beats:beatsIn(news.words)});
}

/** Who it is from: nobody is told more than this. */
const FROM: Record<Told["how"], (world: string) => string>={
  echo:()=>"The far wall",
  whisper:()=>"The other seat",
  lamp:world=>"A lamp on "+(world==="yon" ? "Hither" : "Yon"),
};

/** Puts the words over wherever they come out, and in the `log`. */
export function setupVoices(log: (name: string,text: string) => void) {
  const bubbles=new Map<Voice, HTMLElement>();
  let last=performance.now();
  function arrive(voice: Voice) {
    if (!voice.words && voice.how!=="lamp") return;
    log(FROM[voice.how](voice.world)+(voice.waited>MINUTE ? ", "+ago(voice.waited) : ""),voice.words || "One flash. Somebody is there.");
    if (!voice.words) return;
    const bubble=document.createElement("span");
    bubble.textContent=voice.words;
    bubble.className="carried";
    bubble.hidden=true;
    $("speech").append(bubble);
    bubbles.set(voice,bubble);
  }
  function forget(voice: Voice) {
    bubbles.get(voice)?.remove();
    bubbles.delete(voice);
    voices.splice(voices.indexOf(voice),1);
  }
  return {
    /** `place` says where a point is in the picture, in pixels, or null if it is out of it. */
    draw(world: string,place: (at: THREE.Vector3) => { x: number; y: number } | null) {
      const now=performance.now(), dt=(now-last)/1000;
      last=now;
      for (const voice of [...voices]) {
        const before=voice.age;
        voice.age+=dt;
        // It is told where it arrives, and not where it left.
        if (before<voice.after && voice.age>=voice.after && voice.world===world) arrive(voice);
        if (voice.age>voice.after+SHOWN) { forget(voice); continue; }
        const bubble=bubbles.get(voice), at=voice.at && place(voice.at);
        if (!bubble) continue;
        bubble.hidden=!at;
        if (at) bubble.style.transform=`translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px) translate(-50%,-100%)`;
      }
    },
    clear() { for (const voice of [...voices]) forget(voice); },
  };
}

/** How bright a voice still is `age` seconds after it arrived, from 1 to 0. */
export const fading=(age: number)=>age<0 ? 0 : Math.max(0,1-age/FADES);
