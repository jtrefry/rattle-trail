// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { signDataItem } from "./ans104.js";
import { trailEnv } from "./env.js";

const PALETTE = {
  sand: "#c2b280",
  rust: "#b7410e",
  olive: "#6b8e23",
  slate: "#708090",
  cream: "#fffdd0",
  charcoal: "#36454f",
  copper: "#b87333",
  moss: "#8a9a5b",
  clay: "#b66a50",
  ash: "#b2beb5",
  gold: "#d4af37",
  pine: "#01796f",
  dusk: "#4b3f72",
  bone: "#e3dac9",
  brick: "#cb4154",
  kelp: "#4b5320",
  smoke: "#848884",
  honey: "#eb9605",
  iron: "#434b4d",
  sage: "#9caf88",
};

export function snakeImageSvg(traits) {
  const look = traits || {};
  const fill = PALETTE[look.palette] || "#c2b280";
  const rare = look.rare ? `<text x="16" y="188" font-size="12" fill="#3b2f2f">${escapeXml(look.rare)}</text>` : "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <rect width="256" height="256" fill="#e7d7bf"/>
  <ellipse cx="128" cy="150" rx="78" ry="28" fill="${fill}"/>
  <circle cx="188" cy="132" r="18" fill="${fill}"/>
  <circle cx="196" cy="126" r="3" fill="#1a1a1a"/>
  <text x="16" y="28" font-size="16" fill="#3b2f2f">Rattle ${escapeXml(look.id || "")}</text>
  <text x="16" y="48" font-size="12" fill="#3b2f2f">${escapeXml(look.pattern || "")} ${escapeXml(look.build || "")}</text>
  ${rare}
</svg>`;
}

export function snakeMetadata(snake, imageId, gateway) {
  const look = snake.traits || snake;
  const attributes = [
    "palette",
    "hue",
    "pattern",
    "contrast",
    "belly",
    "headMark",
    "eye",
    "build",
    "tailBand",
    "markSeed",
    "homage",
    "rare",
    "temperament",
    "bornAt",
  ]
    .filter((key) => look[key] !== undefined && look[key] !== "")
    .map((key) => ({ trait_type: key, value: look[key] }));
  const base = gateway || "https://arweave.net";
  return {
    name: `Rattle Trail Snake ${snake.id}`,
    description: "An unclaimed or claimed Rattle Trail snake. Traits stay fixed after birth.",
    image: imageId.startsWith("local-") ? "" : `${base}/${imageId}`,
    attributes,
  };
}

export async function publishNewborn(env, snake) {
  const profile = trailEnv(env);
  const svg = snakeImageSvg({ ...(snake.traits || {}), id: snake.id });
  if (!env.ARWEAVE_JWK) {
    snakeMetadata(snake, `local-image-${snake.id}`, profile.arweaveGateway);
    return {
      imageId: `local-image-${snake.id}`,
      metadataId: `local-meta-${snake.id}`,
      svg,
    };
  }
  const jwk = JSON.parse(env.ARWEAVE_JWK);
  const image = await uploadBytes(profile, jwk, svg, "image/svg+xml");
  const metadata = snakeMetadata(snake, image, profile.arweaveGateway);
  const metadataId = await uploadBytes(profile, jwk, JSON.stringify(metadata), "application/json");
  return { imageId: image, metadataId, svg };
}

async function uploadBytes(profile, jwk, body, contentType) {
  const item = await signDataItem(jwk, body, [{ name: "Content-Type", value: contentType }]);
  const response = await fetch(`${profile.arweaveUpload}/v1/tx`, {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body: item.bytes,
  });
  if (!response.ok) throw new Error("arweave upload failed");
  const receipt = await response.json();
  return receipt.id || item.id;
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
