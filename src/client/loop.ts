// SPDX-License-Identifier: MIT

// The loop of pictures. What goes wrong in one step of a picture is told once,
// and stops neither the steps after it nor the next picture.

/** Every step runs once for each picture, in this order. */
export function createLoop(steps: (() => void)[],tell: (error: unknown) => void=reportError) {
  let next=0;
  const told=new Set<string>();
  const stop=()=>cancelAnimationFrame(next);
  function picture() {
    next=requestAnimationFrame(picture);
    for (const step of steps) {
      try { step(); }
      catch (error) {
        const words=String(error);
        if (!told.has(words)) { told.add(words); tell(error); }
      }
    }
  }
  return { stop, start() { stop(); next=requestAnimationFrame(picture); } };
}
