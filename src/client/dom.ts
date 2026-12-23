// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import type { Ids } from "./page.ts";

/** An element of the page by its id. A wrong id is a type error. */
export const $ = <K extends keyof Ids>(id: K) => document.getElementById(id) as Ids[K];
