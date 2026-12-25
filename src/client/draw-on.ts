// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

/**
 * The pen for a canvas that something wears, or that stays on the page. A
 * browser likes to keep a canvas on the graphics card, and when the card starts
 * again, all that was ever drawn on it is gone: every sign in the valley was
 * black. Such a canvas is kept in ordinary memory instead, where it lasts.
 */
export function drawOn(canvas: HTMLCanvasElement): CanvasRenderingContext2D;
export function drawOn(canvas: HTMLCanvasElement | OffscreenCanvas): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export function drawOn(canvas: HTMLCanvasElement | OffscreenCanvas) {
  // Both can do it, but TypeScript only knows how to ask one of them at a time.
  return (canvas as HTMLCanvasElement).getContext("2d",{willReadFrequently:true})!;
}
