// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

export const LOOK_BODIES = [
  "Female_Adult_01",
  "Male_Adult_01",
];

export const LOOK_SKINS = ["fair", "tan", "olive", "brown", "deep", "ruddy"];
export const LOOK_HAIRS = ["black", "brown", "auburn", "blond", "gray", "white"];
export const LOOK_CLOTH = ["pine", "slate", "clay", "moss", "rust", "sand", "navy", "wine"];

export const LOOK_COLORS = {
  fair: 0xf1d2b6,
  tan: 0xd2a679,
  olive: 0xb08968,
  brown: 0x8d5a3c,
  deep: 0x5c3a28,
  ruddy: 0xc4846a,
  black: 0x1c1612,
  auburn: 0x7a3b22,
  blond: 0xd8c07a,
  gray: 0x8b8680,
  white: 0xe8e2d6,
  pine: 0x2f5a3c,
  slate: 0x4d5b6a,
  clay: 0x8a5a3c,
  moss: 0x5d6b3a,
  rust: 0x8a3e28,
  sand: 0xc2b089,
  navy: 0x24344c,
  wine: 0x6a2c3a,
};

export function defaultLook(wallet) {
  let seed = 2026;
  for (const char of String(wallet || "").toLowerCase()) {
    seed = (Math.imul(seed, 16777619) + char.charCodeAt(0)) >>> 0;
  }
  const pick = (items) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return items[seed % items.length];
  };
  return {
    body: LOOK_BODIES[0],
    height: 100,
    skin: pick(LOOK_SKINS),
    hair: pick(LOOK_HAIRS),
    shirt: pick(LOOK_CLOTH),
    pants: pick(LOOK_CLOTH),
    boots: pick(LOOK_CLOTH),
    pack: pick(LOOK_CLOTH),
  };
}

export function lookKey(look) {
  if (!look) return "";
  return [look.body, look.height, look.skin, look.hair, look.shirt, look.pants, look.boots, look.pack].join("|");
}

// True when every field is one of the allowed choices.
export function validLook(look) {
  if (!look || typeof look !== "object") return false;
  const height = Number(look.height);
  return LOOK_BODIES.includes(look.body)
    && Number.isInteger(height) && height >= 92 && height <= 108
    && LOOK_SKINS.includes(look.skin)
    && LOOK_HAIRS.includes(look.hair)
    && ["shirt", "pants", "boots", "pack"].every((key) => LOOK_CLOTH.includes(look[key]));
}

export function publicLook(look) {
  if (!look) return null;
  return {
    body: look.body,
    height: look.height,
    skin: look.skin,
    hair: look.hair,
    shirt: look.shirt,
    pants: look.pants,
    boots: look.boots,
    pack: look.pack,
  };
}

// Legacy outfits map to the same underlying rig as the new wardrobe.
export function normalizeLook(value = {}) {
  const look = { ...value };
  look.body = /female/i.test(look.body) ? LOOK_BODIES[0] : LOOK_BODIES[1];
  look.height = Math.max(92, Math.min(108, Number(look.height) || 100));
  for (const field of ["shirt", "pants", "boots", "pack"]) {
    if (!LOOK_CLOTH.includes(look[field])) look[field] = "pine";
  }
  if (!LOOK_SKINS.includes(look.skin)) look.skin = "tan";
  if (!LOOK_HAIRS.includes(look.hair)) look.hair = "brown";
  return publicLook(look);
}

export function localSnake() {
  return {
    id: "local",
    stage: "adult",
    palette: "copper",
    hue: 8,
    pattern: "diamond",
    contrast: "high",
    build: "medium",
    headMark: "mask",
    belly: "cream",
    eye: "gold",
    tailBand: "single",
    markSeed: 17,
    homage: "claySpark",
    rattleCount: 6,
  };
}
