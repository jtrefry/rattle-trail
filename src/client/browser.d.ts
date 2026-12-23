// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Browser features that TypeScript's own list does not have yet.

interface Window {
  /** Lets our page name the only worker it may start. */
  trustedTypes?: {
    createPolicy(name: string, rules: { createScriptURL(url: string): string }): { createScriptURL(url: string): string };
  };
}
