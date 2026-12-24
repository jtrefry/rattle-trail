// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { $ } from "./dom.ts";
import type { createAudio } from "./audio.ts";

const STORE = "rattle-trail-music";
const USUAL = 60;

function remembered() {
  try {
    const value = localStorage.getItem(STORE);
    return value === null ? USUAL : Math.min(100, Math.max(0, Number(value) || 0));
  } catch { return USUAL; }
}

/** The slider in the menu, and the buttons before the trail. This browser remembers the choice. */
export function setupMusic(audio: ReturnType<typeof createAudio>, atCamp: () => boolean) {
  const slider = $("music-volume"), buttons = document.querySelectorAll<HTMLElement>("button.music");
  let volume = remembered(), last = volume || USUAL, heard = false;

  function set(value: number, save = true) {
    volume = value;
    if (value) last = value;
    slider.value = String(value);
    for (const button of buttons) button.textContent = value ? "Mute music" : "Play music";
    audio.setMusic(value / 100);
    if (value && heard && atCamp()) audio.place("camp");
    try { if (save) localStorage.setItem(STORE, String(value)); } catch { /* It is the usual next time. */ }
  }

  slider.oninput = () => set(Number(slider.value));
  for (const button of buttons) button.onclick = () => set(volume ? 0 : last);
  // A browser plays nothing until the player has touched the page.
  function first(event: Event) {
    removeEventListener("pointerup", first);
    removeEventListener("keydown", first);
    heard = true;
    if ((event.target as Element | null)?.closest?.("button.music")) return;
    audio.unlock();
    if (atCamp()) audio.place("camp");
  }
  addEventListener("pointerup", first);
  addEventListener("keydown", first);
  set(volume, false);
}
