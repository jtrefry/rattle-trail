// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Vesper looks. Not built yet.
// `server/src/game/worlds/vesper.rt` says what is in it.
import { gray } from "../gray/index.ts";
import type { Painter } from "../painter.ts";

export const vesper: Painter={...gray,models:{},creatures:{}};
