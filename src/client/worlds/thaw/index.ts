// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Thaw looks. Not built yet.
// `server/src/game/worlds/thaw.rt` says what is in it.
import { gray } from "../gray/index.ts";
import type { Painter } from "../painter.ts";

export const thaw: Painter={...gray,models:{},creatures:{}};
