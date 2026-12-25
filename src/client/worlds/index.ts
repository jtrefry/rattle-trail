// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Every far world the page can draw, by the server's name for it.
import type { Companion, Finish, Painter } from "./painter.ts";
import type { Object3D } from "three";
import { gray } from "./gray/index.ts";
import { vesper } from "./vesper/index.ts";
import { plume } from "./plume/index.ts";
import { thaw } from "./thaw/index.ts";
import { umbra } from "./umbra/index.ts";
import { hither } from "./hither/index.ts";
import { yon } from "./yon/index.ts";
import { hall } from "./hall/index.ts";
import { companions, finds } from "../events/finds.ts";

export const PAINTERS: Record<string, Painter>={gray,vesper,plume,thaw,umbra,hither,yon,hall};

/** How a native snake looks, by the server's name for it. */
export const FINISHES: Record<string, Finish>=Object.assign({},...Object.values(PAINTERS).map(world=>world.finishes));

/** The finds of every far world and of their great events, and the companions they bring. */
export const FAR_FINDS: Partial<Record<string, () => Object3D>>=Object.assign({},finds,...Object.values(PAINTERS).map(world=>world.finds));
export const FAR_COMPANIONS: Partial<Record<string, () => Companion>>=Object.assign({},companions,...Object.values(PAINTERS).map(world=>world.companions));
