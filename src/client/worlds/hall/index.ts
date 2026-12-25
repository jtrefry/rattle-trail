// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How the hallway looks. Not built yet.
// `server/src/game/worlds/hall.rt` says what is in it.
import { gray } from "../gray/index.ts";
import type { Painter } from "../painter.ts";

export const hall: Painter={...gray,models:{},creatures:{}};
