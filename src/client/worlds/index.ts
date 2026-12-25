// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Every far world the page can draw, by the server's name for it.
import type { Finish, Painter } from "./painter.ts";
import { gray } from "./gray/index.ts";

export const PAINTERS: Record<string, Painter>={gray};

/** How a native snake looks, by the server's name for it. */
export const FINISHES: Record<string, Finish>=Object.assign({},...Object.values(PAINTERS).map(world=>world.finishes));
