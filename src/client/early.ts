// SPDX-License-Identifier: MIT

import { $ } from "./dom.ts";

// Before the first trail everybody hears that this is a preview, and what will
// not last. Only this browser remembers that they have, so somebody on a new
// device hears it again. It goes when the first version is released.
const STORE = "trail-early";

function told(): boolean {
  try { return localStorage.getItem(STORE) === "yes"; } catch { return false; }
}

/** Say it, unless this browser has said it before. */
export function tellEarly() {
  const dialog = $("early");
  if (told() || dialog.open) return;
  dialog.onclose = () => {
    try { localStorage.setItem(STORE, "yes"); } catch { /* They hear it again next time. */ }
  };
  $("early-ok").onclick = () => dialog.close();
  dialog.showModal();
}
