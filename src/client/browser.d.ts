// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Browser features that TypeScript's own list does not have yet.

/** Lets our page, and its workers, name the only script that a worker may start. */
declare var trustedTypes: {
  createPolicy(name: string, rules: { createScriptURL(url: string): string }): { createScriptURL(url: string): string };
} | undefined;
