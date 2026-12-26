// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// While one version of something takes over from another, each is drawn on a
// part of the dots. `dots` is the share that the new one has, or, below 0, the
// share that the old one has lost. At 0 everything is drawn.

const DOTS=`
  if(dots!=0.){
    float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    if(dots>0.?grain>=dots:grain< -dots)discard;
  }
`, END="#include <dithering_fragment>";

/**
 * Let the code of a material leave out the dots that it does not have. It is
 * the last thing that it does: bumps and pictures are worked out from the dots
 * beside each one, and those have to be there until then.
 */
export function dotted(code: string) {
  if (!code.includes(END)) throw Error("Missing "+END);
  return code.replace(END,END+DOTS);
}
