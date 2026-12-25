// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where game.js begins, on the page and in the journal's worker. It is one
// file for both, so the browser fetches it once, and three.js is in it once.
if ("document" in globalThis) void import("./main.ts");
else void import("./book/easel-worker.ts");
