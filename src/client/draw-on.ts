// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

/**
 * The pen for a canvas that something wears, or that stays on the page. A
 * browser likes to keep a canvas on the graphics card, and when the card starts
 * again, all that was ever drawn on it is gone: every sign in the valley was
 * black. Such a canvas is kept in ordinary memory instead, where it lasts.
 *
 * `swift` is for one that somebody draws again all the time, such as the star
 * map. Nothing on it has to last, and the card draws it in half the time.
 */
export function drawOn(canvas: HTMLCanvasElement,swift?: boolean): CanvasRenderingContext2D;
export function drawOn(canvas: HTMLCanvasElement | OffscreenCanvas,swift?: boolean): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export function drawOn(canvas: HTMLCanvasElement | OffscreenCanvas,swift=false) {
  // Both can do it, but TypeScript only knows how to ask one of them at a time.
  return (canvas as HTMLCanvasElement).getContext("2d",{willReadFrequently:!swift})!;
}
