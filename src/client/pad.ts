// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The round control on a phone. A press moves the player in the direction of
// the finger from its center. Two quick taps switch between walking and
// running. The menu puts it on either side of the screen.
import { $ } from "./dom.ts";

const STORE = "trail-hand";
/** A finger this close to the center goes nowhere, in pixels. */
const STILL = 12;
/** How long a tap lasts, and how soon the second must follow, in milliseconds. */
const TAP_MS = 250;
const AGAIN_MS = 300;
/** How far apart two taps of a pair can be, in pixels. */
const PAIR = 44;

interface Tap {
  x: number;
  y: number;
  at: number;
}

/** Which way a finger points from the center: right and down, one long. */
export function heading(x: number,y: number) {
  const reach = Math.hypot(x,y);
  return reach<STILL ? null : { x: x/reach, y: y/reach };
}

/** Whether a press is the second tap of a pair. `lifted` is the first one, when it ended. */
export function pairs(lifted: Tap | null,press: Tap) {
  return lifted!==null && press.at-lifted.at<AGAIN_MS && Math.hypot(press.x-lifted.x,press.y-lifted.y)<PAIR;
}

export function setupPad() {
  const pad = $("pad"), knob = $("pad-knob"), hand = $("hand");
  let finger: number | null = null;
  let way: { x: number; y: number } | null = null;
  let pressed: Tap | null = null;
  let lifted: Tap | null = null;
  let running = false;
  let snake = false;
  let flying = false;

  function label() {
    knob.textContent = flying ? "Glide" : snake ? "Burst" : running ? "Run" : "Walk";
    pad.classList.toggle("running",running);
  }
  function run(on: boolean) {
    running = on;
    label();
  }
  function point(event: PointerEvent) {
    const box = pad.getBoundingClientRect();
    const x = event.clientX-(box.left+box.right)/2, y = event.clientY-(box.top+box.bottom)/2;
    way = heading(x,y);
    // The knob stays inside the ring.
    const reach = Math.min(1,box.width/4/Math.max(1,Math.hypot(x,y)));
    knob.style.transform = `translate(${(x*reach).toFixed(1)}px,${(y*reach).toFixed(1)}px)`;
  }
  function letGo() {
    finger = way = pressed = null;
    knob.style.transform = "";
  }

  pad.onpointerdown = event => {
    if (finger!==null) return;
    const press = { x: event.clientX, y: event.clientY, at: event.timeStamp };
    if (pairs(lifted,press)) {
      run(!running);
      lifted = pressed = null;
    } else pressed = press;
    finger = event.pointerId;
    pad.setPointerCapture(finger);
    point(event);
  };
  pad.onpointermove = event => {
    if (event.pointerId===finger) point(event);
  };
  pad.onpointerup = event => {
    if (event.pointerId!==finger) return;
    const tap = pressed && event.timeStamp-pressed.at<TAP_MS && Math.hypot(event.clientX-pressed.x,event.clientY-pressed.y)<PAIR;
    lifted = tap ? { x: event.clientX, y: event.clientY, at: event.timeStamp } : null;
  };
  pad.onlostpointercapture = event => {
    if (event.pointerId===finger) letGo();
  };

  function side(right: boolean) {
    $("play").classList.toggle("right-pad",right);
    hand.textContent = "Move round control to the "+(right ? "left" : "right");
  }
  let right = false;
  try { right = localStorage.getItem(STORE)==="right"; } catch { /* The usual side. */ }
  side(right);
  hand.onclick = () => {
    right = !right;
    side(right);
    try { localStorage.setItem(STORE,right ? "right" : "left"); } catch { /* The usual side next time. */ }
  };

  return {
    /** Which way the player is pressing, or null. */
    way: () => way,
    running: () => running,
    /** In the air it steers, and nobody walks or runs. */
    fly(on: boolean) {
      if (on===flying) return;
      flying = on;
      label();
    },
    walk: () => run(false),
    letGo,
    /** Start walking, as a hiker or a snake. */
    begin(asSnake: boolean) {
      snake = asSnake;
      run(false);
    },
  };
}
