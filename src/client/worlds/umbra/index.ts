// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Umbra looks. Not built yet.
// `server/src/game/worlds/umbra.rt` says what is in it.
import { gray } from "../gray/index.ts";
import type { Painter } from "../painter.ts";

export const umbra: Painter={...gray,models:{},creatures:{}};
