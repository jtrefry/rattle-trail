// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Hither looks. Not built yet.
// `server/src/game/worlds/hither.rt` says what is in it.
import { gray } from "../gray/index.ts";
import type { Painter } from "../painter.ts";

export const hither: Painter={...gray,models:{},creatures:{}};
