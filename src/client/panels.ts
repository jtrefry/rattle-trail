// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { $ } from "./dom.ts";

// The panels over the trail fold away, so the forest can be seen. A small
// screen starts with them folded. Only this browser remembers the choice.
const STORE = "trail-panels";
const small = matchMedia("(max-width:800px), (max-height:500px), (pointer:coarse)");

type Panel = "tools" | "stats";
const NAMES = { tools: "buttons", stats: "details" };

function read(): Partial<Record<Panel, boolean>> {
  try { return JSON.parse(localStorage.getItem(STORE)!) || {}; } catch { return {}; }
}

export function setupPanels() {
  const usual = () => ({ tools: !small.matches, stats: !small.matches, ...read(),
    // There the buttons are a menu: opened for one choice, never left open.
    ...(small.matches ? { tools: false } : {}) });
  const open = usual();
  const show = (panel: Panel) => {
    const toggle = $(`${panel}-toggle`), label = `${open[panel] ? "Hide" : "Show"} ${NAMES[panel]}`;
    $(panel).classList.toggle("folded", !open[panel]);
    toggle.setAttribute("aria-expanded", String(open[panel]));
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  };
  for (const panel of ["tools", "stats"] as const) {
    show(panel);
    $(`${panel}-toggle`).onclick = event => {
      open[panel] = !open[panel];
      show(panel);
      try { localStorage.setItem(STORE, JSON.stringify(open)); } catch { /* The usual next time. */ }
      // Space and Enter belong to the game again.
      (event.currentTarget as HTMLElement).blur();
    };
  }
  // A window that shrinks to a small screen, or grows from one, starts again.
  small.addEventListener("change", () => {
    Object.assign(open, usual());
    show("tools");
    show("stats");
  });
  // On a phone the news is under the readout, which grows and shrinks with its words.
  new ResizeObserver(() => $("play").style.setProperty("--panel", $("stats").offsetHeight + "px")).observe($("stats"));
  // Back from GitHub, Enter must not open it again.
  $("source").onclick = event => (event.currentTarget as HTMLElement).blur();
  // On a small screen a choice has been made, so the buttons fold again.
  $("tools").addEventListener("click", event => {
    const button = (event.target as Element).closest("button");
    if (!small.matches || !button || button.id === "tools-toggle") return;
    open.tools = false;
    show("tools");
  });
}
