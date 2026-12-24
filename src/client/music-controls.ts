// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { $ } from "./dom.ts";
import type { createAudio } from "./audio.ts";
import type { Choice, Place } from "./music.ts";

const STORE = "rattle-trail-music";
const SONG = "rattle-trail-song";
const USUAL = 60;

function remembered() {
  try {
    const value = localStorage.getItem(STORE);
    return value === null ? USUAL : Math.min(100, Math.max(0, Number(value) || 0));
  } catch { return USUAL; }
}

let shown: Place | null = null;
/** Say which piece follows the player now, since the list has that piece by name too. */
export function showPlace(place: Place) {
  if (place === shown) return;
  shown = place;
  for (const list of document.querySelectorAll<HTMLSelectElement>("select.song")) {
    const [follows,piece] = ["trail",place].map(value => [...list.options].find(option => option.value === value)!);
    follows!.textContent = `Follows the trail (now ${piece!.textContent})`;
  }
}

/** The slider in the menu, the buttons before the trail, and the choice of songs. This browser remembers the choice. */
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

  // One list at camp and one in the menu, always the same.
  const lists = document.querySelectorAll<HTMLSelectElement>("select.song");
  function choose(song: string, save = true) {
    const known = [...lists[0]!.options].some(option => option.value === song);
    const next = known ? song : "trail";
    for (const list of lists) list.value = next;
    audio.choose(next as Choice);
    if (!save) return;
    try { localStorage.setItem(SONG, next); } catch { /* It is the usual next time. */ }
    // Choosing a song asks to hear it.
    if (!volume) set(last);
  }
  for (const list of lists) list.onchange = () => choose(list.value);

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
  showPlace("camp");
  set(volume, false);
  let song = "trail";
  try { song = localStorage.getItem(SONG) ?? song; } catch { /* The usual one. */ }
  choose(song, false);
}
