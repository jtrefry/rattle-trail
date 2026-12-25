// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Plume looks. Not built yet.
// `server/src/game/worlds/plume.rt` says what is in it.
import { gray } from "../gray/index.ts";
import type { Painter } from "../painter.ts";

export const plume: Painter={...gray,models:{},creatures:{}};
