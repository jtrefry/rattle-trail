// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the legs of a hiker can do at this moment. The page offers that, on
// buttons and in the line of keys, and nothing else.
import type { You } from "./api.ts";

export interface Legs {
  /** The words of the button, or nothing where nobody can crouch. */
  crouch: "Crouch" | "Stand" | "";
  jump: boolean;
}

type Part = Pick<You,"role"> & Partial<You>;

export function legs(you: Part): Legs {
  const still=you.role!=="hiker" || you.finished || you.cellar || you.flight || you.climbed!=null || you.line || you.latched || you.hollow || you.carrying;
  // Whoever is down can always get up again.
  if (still) return {crouch:"",jump:false};
  const down=you.stance==="crouch", free=!you.aloft && you.water!=="swim";
  return {crouch:down ? "Stand" : free ? "Crouch" : "",jump:free};
}

/** The line of keys for a hiker on foot: how to walk, and then what else there is. */
export function footKeys(walk: string,look: string,you: Part,climb: boolean): string {
  const {crouch,jump}=legs(you);
  return [walk,"Shift sprint.",crouch && "C "+crouch.toLowerCase()+".",jump && "Space jump.",climb && "E climb.",look].filter(Boolean).join(" ");
}
