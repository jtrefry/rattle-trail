// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// Rattlesnake scales, drawn by the skin shader.
//
// On the body they lie in slanting rows like roof tiles: leaf shaped, with a
// ridge down the middle, each one lying over the next towards the tail. A
// scale takes one color, so the edges of a marking follow whole scales. The
// face has plates instead: a row along each lip, one over each eye, and
// uneven ones between them.

import type { ShaderMaterial, Texture } from "three";
import { TONGUE } from "./mouth.ts";
import { oneLampAfterAnother, onlySnakes, plain } from "./only-snakes.ts";
import { blackness, DUSK, SHADE } from "./shade.ts";

const ROWS = 96, TURN = .174;
// The lowest row of scales on each side. Its scales lie over the ends of the
// wide belly plates, one plate to a row.
const LOWEST = 13;

const NAMES = `
uniform vec2 uRings[9]; // where each ring of the rattle starts, and its size
uniform vec4 uRattle; // its front, its middle height, its half height, how many rings
uniform vec3 uRattleLook; // two rattles: how far apart, and how they lean; gold
uniform vec3 uRows[${ROWS + 1}];
uniform vec2 uFang; // which kind of fang, and where they start
uniform vec4 uRowsAt; // where the neck is, where the rows start, one step, the head's length
uniform sampler2D uMapUnder; // the map of the skin (map.ts), and in its last number how far away the edge of a marking is
uniform sampler2D uMapOver; // the colors of the markings on it, and in its last number how much of the dot they cover
uniform vec4 uMapAt; // the head's share of the map, the length of the head and of the body, and how far the map can tell
uniform vec2 uPupilAt; // how wide the pupil is, and 1 if it is a slit
uniform vec4 uGlow; // the light in the rattle, and how much it covers
// Where two versions of a snake take turns, each is drawn on a part of the dots: the new one above 0, the old one below.
uniform float uFade;
vec3 gUnder, gOver; float gAway, gRing = 0.0, gCover = 0.0, gFar = 0.0;
vec3 rowAt(float s, out float q) { q = clamp((s - uRowsAt.y) / uRowsAt.z, 0.0, ${ROWS - 1}.99); int i = int(q); return mix(uRows[i], uRows[i + 1], fract(q)); }
vec2 onMap(float s, float turn) { return vec2(s < 0.0 ? uMapAt.x * (1.0 + s / uMapAt.y) : uMapAt.x + (1.0 - uMapAt.x) * s / uMapAt.z, turn / 6.2831853 + 0.5); }
float edgeAt(float a) { return (a * 2.0 - 1.0) * uMapAt.w; }
// The nearest of a set of uneven cells: how deep inside it, its number, and the way from its middle.
float plates(vec3 p, out float id, out vec3 from) {
  vec3 cell = floor(p), f = p - cell; float a = 9.0, b = 9.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
    vec3 o = vec3(float(i), float(j), float(k)), h = hash33(cell + o + 17.0), d = f - o - 0.2 - 0.6 * h;
    float r = length(d);
    if (r < a) { b = a; a = r; id = h.x; from = d; } else if (r < b) b = r;
  }
  return (b - a) * 0.5;
}
`;

// The mouth: pale, wet and folded, darker down the throat.
const MOUTH = `
    {
      float L = uRowsAt.w, l = (vRest.z - uRowsAt.x) / L, x = vRest.x / L; vec3 p = vRest / L;
      float folds = streak(vec3(p.x, p.y, p.z * 0.16) * 1.0, vec3(0.0, 0.0, 1.0), 34.0, 1.0), soft = vnoise(p * 9.0), fine = vnoise(p * 60.0);
      float deep = smoothstep(0.62, 0.14, l), vein = smoothstep(0.60, 0.80, vnoise(vec3(p.x * 30.0, p.y * 30.0, p.z * 7.0)));
      alb = mix(vec3(0.70, 0.34, 0.32), vec3(0.80, 0.52, 0.47), soft) * (0.72 + 0.42 * folds) * (0.94 + 0.12 * fine);
      alb = mix(alb, vec3(0.46, 0.10, 0.10), 0.35 * vein); alb = mix(alb, vec3(0.13, 0.018, 0.022), deep * 0.92);
      float bump = vnoise(vec3(p.x * 40.0, p.y * 40.0, p.z * 9.0)) - 0.5; pert = vec3(bump * 0.3, (folds - 0.5) * 0.5, 0.0);
      gRough = 0.42 + 0.12 * soft; gCoat = 0.12 * (1.0 - deep); gWrap = 0.35; gSSS = vec3(0.55, 0.18, 0.15) * (1.0 - deep); aoAmb = 1.0 - 0.75 * deep;
      // The sheath the tongue comes out of: paler, with a dark opening.
      float tube = smoothstep(0.050, 0.030, abs(x)) * smoothstep(0.050, 0.066, p.y) * step(p.y, 0.12) * smoothstep(${TONGUE.out + .03}, ${TONGUE.out - .06}, l) * smoothstep(0.02, 0.12, l);
      float hole = smoothstep(1.9, 0.9, length(vec2(x / 0.021, (p.y - ${TONGUE.high}) / 0.012))) * smoothstep(${TONGUE.out - .07}, ${TONGUE.out - .03}, l) * smoothstep(${TONGUE.out + .05}, ${TONGUE.out + .02}, l);
      alb = mix(alb, vec3(0.80, 0.47, 0.43) * (0.85 + 0.25 * folds), 0.65 * tube); alb = mix(alb, vec3(0.10, 0.012, 0.016), 0.9 * hole);
      gSSS *= 1.0 - hole; gCoat *= 1.0 - hole; gRough = mix(gRough, 0.9, hole); aoAmb = mix(aoAmb, 1.0, 0.5 * tube) * (1.0 - 0.7 * hole);
    }
`;

// Every dot first asks which version it is for, and then the map for its colors.
const START = `
  gDot = length(fwidth(vRest));
  if (uFade != 0.0) {
    float grain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
    if (uFade > 0.0 ? grain >= uFade : grain < -uFade) discard;
  }
  gUnder = vTint.rgb; gOver = vPat.rgb; gAway = vCoat.x;
  bool mapped = abs(vCoat.y - 2.0) < 0.5;
  vec2 mapX = vec2(0.0), mapY = vec2(0.0);
  if (mapped) {
    float s = uRowsAt.x - vRest.z, q; vec3 row = rowAt(s, q);
    vec2 at = onMap(s, atan(vCoat.z, vRest.y - row.z));
    // Under the belly the map begins again. That is no step.
    mapX = dFdx(at); mapY = dFdy(at); mapX.y -= floor(mapX.y + 0.5); mapY.y -= floor(mapY.y + 0.5);
    vec4 under = textureGrad(uMapUnder, at, mapX, mapY);
    vec4 over = textureGrad(uMapOver, at, mapX, mapY);
    gUnder = under.rgb; gOver = over.rgb; gAway = edgeAt(under.a); gCover = over.a;
    // Once a dot of the screen is wider than a few of the map, no edge can be told any more.
    vec2 dots = vec2(textureSize(uMapUnder, 0)); gFar = smoothstep(1.5, 4.0, max(length(mapX * dots), length(mapY * dots)));
  }
`;

// An eye that is only a few dots wide: its iris, darker at the rim, and its pupil.
const EYE = `
  if (vCoat.y > 2.5) {
    vec2 q = vPat.xy / 0.8; float r = length(q), pupil = uPupilAt.x, soft = max(fwidth(r), 0.02);
    float slit = length(vec2(abs(q.x) + (0.86 - pupil * pupil) / (2.0 * pupil), q.y)) - (0.86 + pupil * pupil) / (2.0 * pupil), edge = uPupilAt.y > 0.5 ? slit : r - pupil;
    painted = 1.0; mat = 2.0;
    eyeAlb = mix(mix(vTint.rgb * mix(0.62, 1.0, smoothstep(0.36, 0.62, r)), vTint.rgb * 0.3, smoothstep(0.78, 0.96, r)), vec3(0.0025), smoothstep(soft, -soft, edge));
  }
`;

const SCALES = `
    if (vPat.a < 0.0) {${MOUTH}      // Paler and drier where it meets the lip.
      float lip = smoothstep(-0.5, 0.0, vPat.a); alb = mix(alb, vec3(0.62, 0.46, 0.40), 0.6 * lip); gCoat *= 1.0 - lip;
    } else {
      float s = uRowsAt.x - vRest.z, L = uRowsAt.w, l = -s / L, h = vRest.y / L, ax = abs(vRest.x) / L;
      float q; vec3 row = rowAt(s, q);
      float ang = atan(vRest.x, vRest.y - row.z), gl = surf.x > 0.0 ? surf.x : 0.3;
      bool jaw = surf.w < -1.0, chin = l > 0.0 && (jaw || (l < 0.30 && h < 0.03));
      float e, id, size = Nr.y > 0.62 ? 0.040 : 0.058; vec3 from; vec3 mir = vec3(vRest.x < 0.0 ? -1.0 : 1.0, 1.0, 1.0), mid = vec3(ax, h, l);
      bool face = chin;
      // The plates give way to rows behind the eye, a whole plate at a time.
      if (l > 0.36) { e = plates(mid / size + 3.0, id, from) * size; face = chin || mid.z - from.z * size > 0.50 + 0.08 * (id - 0.5); }
      else if (chin) e = plates(mid / size + 3.0, id, from) * size;
      if (!face) {
        float wide = ${TURN} * row.x; fd = detailFade(1.4 / wide);
        vec2 g = vec2(ang / ${TURN}, row.y), at = vec2(0.0), to = vec2(0.0); float top = 1e9, edge = 0.0, over = 9.0;
        // Of the scales that reach this point, the one nearest the head lies on top.
        for (int i = -1; i <= 1; i++) {
          float col = floor(g.x + 0.5) + float(i), odd = 0.5 * mod(col, 2.0), start = floor(g.y - odd) + odd; if (abs(col) > ${LOWEST}.5) continue;
          for (int j = -1; j <= 0; j++) {
            float from = start + float(j), t = (g.y - from) / 1.5, x = g.x - col;
            float half_ = 0.66 * pow(max(0.0, 1.0 - t * t), 0.62) * smoothstep(-0.25, 0.3, t), e = half_ - abs(x);
            if (e > 0.0) { if (from < top) { top = from; at = vec2(x, t); to = vec2(col, from + 0.62); edge = e; } }
          }
        }
        // The shadow of the scale above, which ends just ahead of here.
        for (int i = -1; i <= 1; i++) {
          float col = floor(g.x + 0.5) + float(i), odd = 0.5 * mod(col, 2.0), start = floor(g.y - odd) + odd; if (abs(col) > ${LOWEST}.5) continue;
          for (int j = -2; j <= 0; j++) {
            float from = start + float(j); if (from >= top) continue;
            float t = (g.y - from) / 1.5, x = g.x - col, half_ = 0.66 * pow(max(0.0, 1.0 - t * t), 0.62);
            over = min(over, max(abs(x) - half_, 0.0) + max(t - 1.0, 0.0) * 1.5);
          }
        }
        if (top > 1e8) {
          // The belly: wide smooth plates, each lying over the next.
          float mid = (3.14159 - abs(ang)) / 0.79, along = g.y + 0.30 * mid * mid, f = fract(along), n = hash12(vec2(floor(along), 5.0));
          float gap = smoothstep(0.06, 0.0, f) + smoothstep(0.965, 1.0, f), under = smoothstep(0.34, 0.04, f), lip = smoothstep(0.70, 0.92, f) * smoothstep(1.0, 0.95, f), side = smoothstep(0.42, 0.0, over);
          float speck = smoothstep(0.52, 0.80, vnoise(vRest / wide * 0.75) * 0.7 + 0.3 * smoothstep(0.55, 1.0, mid)), silk = streak(vRest, Tr, 14.0 / wide, 9.0);
          alb = mix(alb, alb * vec3(0.62, 0.54, 0.46), 0.55 * speck);
          alb *= mix(1.0, (0.90 + 0.16 * n) * (1.0 - 0.62 * gap) * (1.0 - 0.34 * under) * (1.0 + 0.14 * lip) * (1.0 - 0.60 * side) * (0.95 + 0.1 * silk), fd);
          pert = vec3(-0.26 + 0.55 * smoothstep(0.86, 1.0, f), sign(ang) * 0.25 * mid * mid, 0.0) * fd;
          gRough = mix(0.62, 0.34, gl) + 0.08 * (silk - 0.5); gCoat = 0.14 * gl; gWrap = 0.14; aoAmb = 1.0 - (0.45 * max(gap, under * 0.7) + 0.4 * side) * fd;
        } else {
        id = hash12(to * 2.0 + 40.0); float shade = smoothstep(0.17, 0.0, over), rim = smoothstep(0.1, 0.02, edge) * smoothstep(0.3, 0.6, at.y);
        // One color for the whole scale: the marking as it is at the scale's middle.
        if (mapped && fd > 0.0) {
          vec2 middle = onMap(s + (to.y - g.y) * 1.6 * wide, to.x * ${TURN}); vec4 under = textureGrad(uMapUnder, middle, mapX, mapY);
          float whole = smoothstep(wide * 0.3, -wide * 0.3, edgeAt(under.a)) * max(vPat.a, 0.0);
          // The small emblems on the head keep their own outline.
          alb = mix(alb, mix(under.rgb, textureGrad(uMapOver, middle, mapX, mapY).rgb, whole), 0.85 * fd * smoothstep(0.05, -0.05, l));
        }
        float ridge = smoothstep(0.17, 0.0, abs(at.x)) * smoothstep(0.05, 0.3, at.y) * smoothstep(2.0, 1.4, abs(ang)), grain = streak(vRest, Tr, 9.0 / wide, 7.0);
        alb *= mix(1.0, (0.8 + 0.34 * id) * (1.0 - 0.72 * shade) * (0.8 + 0.3 * smoothstep(0.1, 0.8, at.y)) * (0.9 + 0.2 * grain) * (1.0 + 0.22 * ridge), fd);
        alb = mix(alb, alb * 1.35 + 0.045 * smoothstep(0.02, 0.25, lum(alb)), rim * 0.75 * fd);
        // Rises to its tip, rounded across, with the ridge on top.
        float side = -at.x, slope = smoothstep(0.0, 0.05, abs(at.x)) * smoothstep(0.2, 0.08, abs(at.x));
        pert = vec3(-0.34 + 0.5 * smoothstep(0.82, 1.0, at.y), (side * 1.0 + sign(side) * slope * 0.55 * ridge) * (1.0 - 0.75 * smoothstep(0.86, 0.94, q / float(${ROWS}))) + (grain - 0.5) * 0.12, 0.0) * fd;
        gRough = mix(0.66, 0.3, gl) + 0.12 * (grain - 0.5) + 0.30 * ridge; gCoat = 0.18 * gl * (1.0 - 0.9 * ridge); gWrap = 0.1; aoAmb = 1.0 - 0.6 * shade * fd;
        }
      } else {
        // The lips.
        // They follow the curve of the mouth, and the lower one wraps over the edge of the jaw.
        float rim = 0.112 + 0.13 * (l - 0.55) * (l - 0.55), band = jaw ? h - rim + 0.048 : h - 0.036 - 0.09 * l, tall = jaw ? 0.075 : 0.060;
        if (l > 0.12 && band > 0.0 && band < tall && (jaw || Nr.y < 0.6)) {
          float n = (l + band * 0.25) / 0.066 + (jaw ? 0.5 : 0.0), x = fract(n) - 0.5;
          id = hash12(vec2(floor(n), chin ? 3.0 : 7.0)); e = min((0.5 - abs(x)) * 0.066, min(band, tall - band) + (jaw ? 0.0 : 0.004)); from = vec3(0.0, band / tall - 0.5, x);
        } else if (l > 0.12) e = min(e, band < 0.0 ? -band : max(band - tall, 0.0));
        // The plate over the eye.
        float brow = (1.0 - length(vec2((ax - 0.166) / 0.080, (l - 0.650) / 0.138))) * 0.07, worn = 0.0;
        if (h > 0.335 && Nr.y > 0.2) { if (brow > 0.0) { e = brow; id = 0.1; from = vec3(0.0); worn = 1.0; } else e = min(e, -brow); }
        fd = detailFade(2.0 / (size * L));
        float groove = smoothstep(0.0065, 0.0, e), grain = mix(vnoise(vRest * 2600.0), 0.6 * streak(vRest, Tr, 1500.0, 5.0) + 0.4 * vnoise(vRest * 900.0), worn);
        alb *= mix(1.0, (0.84 + 0.26 * id) * (1.0 - 0.68 * groove) * (0.93 + 0.14 * grain - worn * (0.42 - 0.5 * grain)), fd);
        vec3 out_ = from * mir * smoothstep(0.014, 0.002, e) * 0.95 + from * mir * 0.3;
        pert = vec3(dot(out_, Tr), dot(out_, Br), 0.0) * fd;
        gRough = mix(0.64, 0.3, gl) + 0.16 * (grain - 0.5); gCoat = 0.16 * gl; gWrap = 0.12; aoAmb = 1.0 - 0.5 * groove * fd;
      }
    }
`;

// The fangs, and the fleshy sheath around each root.
const FANGS = `
      float out_ = (uFang.y - vRest.z) / uRowsAt.w, t = clamp((out_ - 0.08) / 0.2, 0.0, 1.0), edge = out_ - 0.083 - 0.014 * (vnoise(vRest / uRowsAt.w * 70.0) - 0.5);
      if (edge < 0.0) {${MOUTH}        alb *= 1.0 - 0.45 * smoothstep(-0.02, 0.0, edge);
      } else {
        vec3 to = reflect(-V, Nw); float line = streak(vRest, vec3(0.0, 0.0, 1.0), 420.0 / uRowsAt.w * 0.05, 9.0), rim = pow(max(0.0, 1.0 - max(dot(Nw, V), 0.0)), 2.0), root = smoothstep(0.035, 0.0, edge);
        float sky = smoothstep(0.05, 0.95, to.y), low = smoothstep(-0.05, -0.8, to.y), glint = smoothstep(0.88, 1.0, to.y);
        alb = mix(vec3(0.74, 0.55, 0.30), vec3(0.90, 0.86, 0.76), smoothstep(0.0, 0.45, t)) * (0.90 + 0.20 * line);
        gRough = 0.24; gCoat = 0.35; gWrap = 0.2; gSSS = alb * vec3(0.9, 0.75, 0.55); gTrans = 0.4;
        if (uFang.x > 3.5 && uFang.x < 4.5 && out_ > 0.262) {
          // A drop of venom.
          alb = mix(vec3(0.42, 0.62, 0.02), vec3(0.95, 0.98, 0.35), 0.35 * rim + 0.65 * glint); gRough = 0.05; gCoat = 1.0; gSSS = vec3(0.6, 0.9, 0.1); gTrans = 0.8;
        } else if (uFang.x > 4.5 && uFang.x < 5.5) {
          alb = vec3(0.012, 0.010, 0.016) + vec3(0.16, 0.13, 0.24) * rim + vec3(0.45, 0.42, 0.6) * glint; gRough = 0.10; gCoat = 1.0; gSSS = vec3(0.0); gTrans = 0.0;
        } else if (uFang.x > 5.5 && uFang.x < 6.5) {
          alb = vec3(0.62, 0.25, 0.01) + vec3(0.45, 0.24, 0.02) * sky - vec3(0.34, 0.16, 0.0) * low * (1.0 - rim) + vec3(0.5, 0.4, 0.12) * glint; gF0 = vec3(1.0, 0.62, 0.14); gRough = 0.22; gCoat = 0.4; gSSS = vec3(0.35, 0.14, 0.0); gTrans = 0.2;
        } else if (uFang.x > 6.5) {
          // Cut like a gem: flat faces that catch different light.
          float face = floor(atan(Nr.y, Nr.x) * 1.1 + t * 3.0), cut = hash12(vec2(face, floor(t * 4.0 + face * 0.37)));
          alb = mix(vec3(0.015, 0.12, 0.36), vec3(0.10, 0.52, 0.72), cut) + vec3(0.32, 0.10, 0.55) * rim * 0.8 + step(0.8, cut) * 0.22 + glint * 0.4; gRough = 0.06; gCoat = 0.8; gSSS = vec3(0.02, 0.10, 0.18); gTrans = 0.4;
        }
        alb *= 1.0 - 0.5 * root; aoAmb = 1.0 - 0.5 * root;
      }
`;

// Horn: dark and new next to the tail, then tan, worn pale at the crest of each
// ring, stained in the groove and black in the gaps.
const HORN = `
    if (vRest.z > uRowsAt.x) {${FANGS}    } else {
      isRattle = true;
      float s = max(0.0, (uRattle.x - vRest.z) / uRattle.z); int k = 0;
      for (int i = 1; i < 8; i++) if (float(i) < uRattle.w && s >= uRings[i].x) k = i;
      float n = float(k), size = uRings[k].y, t = clamp((s - uRings[k].x) / (uRings[k + 1].x - uRings[k].x), 0.0, 1.0);
      float side = vRest.x < 0.0 ? -1.0 : 1.0, x = vRest.x / uRattle.z - (uRattleLook.x > 0.0 ? side * (uRattleLook.x + uRattleLook.y * s) : 0.0), y = (vRest.y - uRattle.y) / uRattle.z / size;
      bool button = n > uRattle.w - 1.5; float gold = uRattleLook.z, id = hash12(vec2(n * 3.7 + 2.0, side * uRattleLook.x + 9.0));
      vec3 p = vec3(x / size, y, s); float fd2 = detailFade(30.0 / uRattle.z);
      float round_ = atan(y, abs(p.x) + 0.05), stain = vnoise(vec3(p.xy * 2.6 + n * 9.0, t * 1.6)), cloud = vnoise(p * 3.1 + n * 5.0);
      float fine = 0.7 * vnoise(vec3(p.xy * 17.0 + n * 3.0, s * 23.0)) + 0.3 * vnoise(vec3(round_ * 30.0, t * 2.6 + n * 11.0, side * 3.0)), lines = 0.5 + 0.5 * sin((t + 0.035 * cloud + 0.02 * stain) * 58.0);
      fd = detailFade(12.0 / uRattle.z);
      // The two rings by the tail are still dark.
      float fresh = uRattle.w < 1.5 ? 0.0 : uRattle.w < 2.5 ? 0.25 : max(0.0, 1.0 - n / 2.2);
      vec3 horn = alb * (0.80 + 0.34 * id) * mix(vec3(1.0), vec3(0.10, 0.075, 0.07), fresh * (1.0 - 0.8 * gold));
      horn *= mix(vec3(1.0), vec3(0.50, 0.40, 0.33), smoothstep(0.36, 0.72, stain * 0.6 + cloud * 0.4) * (1.0 - 0.8 * gold));
      horn *= (0.72 + 0.56 * mix(0.5, fine, fd2)) * (0.90 + 0.20 * mix(0.5, lines, fd2));
      float crest = smoothstep(0.24, 0.0, abs(t - 0.36));
      horn = mix(horn, horn * 1.32 + vec3(0.030, 0.024, 0.014), crest * (0.45 + 0.4 * cloud));
      float gap = max(n > 0.5 || uRattle.w < 1.5 ? smoothstep(0.17, 0.02, t) : 0.0, button ? 0.0 : smoothstep(0.70, 0.96, t)), groove = smoothstep(0.20, 0.02, abs(y)) * smoothstep(0.25, 0.42, abs(p.x));
      alb = horn * (1.0 - 0.90 * gap) * (1.0 - 0.50 * groove);
      // Dark in each groove and bright on each ring, so that they can be counted.
      gRing = 0.12 + 0.88 * sin(3.14159 * t);
      vec3 out_ = vec3(0.0, 0.0, cos((t + 0.035 * cloud) * 58.0) * 0.09 * fd2) + vec3(0.0, fine - 0.5, fine - 0.5) * 0.34 * fd2;
      pert = vec3(dot(out_, Tr), dot(out_, Br), 0.0);
      gRough = mix(0.44 + 0.20 * cloud, 0.24 + 0.12 * cloud, gold) + 0.2 * gap; gCoat = mix(0.07, 0.3, gold) * (1.0 - gap); gWrap = 0.18;
      gSSS = alb * vec3(1.0, 0.72, 0.42); gTrans = 0.45 * (1.0 - fresh) * (1.0 - gold); aoAmb = (1.0 - 0.80 * gap) * (1.0 - 0.40 * groove);
      if (gold > 0.5) {
        // Polished metal shows its surroundings: bright sky, a dark horizon, warm ground.
        vec3 to = reflect(-V, Nw); float sky = smoothstep(0.05, 0.95, to.y + 0.10 * (cloud - 0.5)), low = smoothstep(-0.05, -0.8, to.y), glint = smoothstep(0.90, 1.0, to.y);
        alb = (vec3(0.09, 0.024, 0.0) + vec3(0.62, 0.235, 0.0) * sky + vec3(0.34, 0.10, 0.0) * low + vec3(0.55, 0.36, 0.05) * glint) * (1.0 - 0.92 * gap) * (1.0 - 0.45 * groove) * (0.9 + 0.2 * fine);
        gF0 = vec3(1.0, 0.58, 0.10) * (1.0 - 0.9 * gap); gRough = 0.20 + 0.12 * cloud; gCoat = 0.3; gSSS = vec3(0.0);
      }
    }
`;

/** How a snake is measured, for its scales. */
export interface Measures {
  neck: number;
  long: number;
  half: ArrayLike<number>;
  line: ArrayLike<number>;
  first: number;
  last: number;
  rattle: { sizes: number[]; starts: number[]; near: number; unit: number; middle: number; apart: [number, number]; gold: boolean };
  fangs: [number, number];
  /** How light the whole snake is, from 0 to 1. */
  light: number;
}

/** The rows of scales as the shader has them, three numbers at each of its steps: half the width there, which row it is, and the height they turn around. */
function rowsOf({ long, half, line, first, last }: Pick<Measures, "long" | "half" | "line" | "first" | "last">) {
  const step = (last - first) / ROWS, rows = new Float32Array((ROWS + 1) * 3);
  const slot = (s: number) => Math.min(half.length - 1, Math.max(0, Math.round((s - first) / (last - first) * (half.length - 1)))), widthAt = (s: number) => half[slot(s)];
  for (let i = 0, along = 0; i <= ROWS; i++) {
    rows[i * 3] = widthAt(first + i * step);
    rows[i * 3 + 2] = line[slot(first + i * step)];
    if (i) for (let k = 0; k < 8; k++) {
      const s = first + (i - 1 + (k + .5) / 8) * step, wide = widthAt(s);
      // The crown is flatter than the cheeks are wide, so its rows are narrower.
      along += step / 8 / ((s < .1 * long ? Math.min(wide, .25 * long) : wide) * TURN * 1.6);
    }
    rows[i * 3 + 1] = along;
  }
  return { step, rows };
}

/** The height that the skin turns around, `s` behind the head, exactly as the shader works it out. */
export function lineOf(measures: Pick<Measures, "long" | "half" | "line" | "first" | "last">) {
  const { step, rows } = rowsOf(measures);
  return (s: number) => {
    const q = Math.min(ROWS - .01, Math.max(0, (s - measures.first) / step)), i = Math.floor(q);
    return rows[i * 3 + 2] + (rows[i * 3 + 5] - rows[i * 3 + 2]) * (q - i);
  };
}

/** The skin shader of the package, and what it becomes. It is the same for every snake, so they all share one program. */
let scaled = { from: "", to: "" };
function withScales(shader: string) {
  let text = oneLampAfterAnother(onlySnakes(shader));
  const put = (at: string, what: string) => {
    if (text.split(at).length !== 2) throw new Error("the skin shader has changed: " + at);
    text = text.replace(at, () => what);
  };
  put("    // horn\n", HORN);
  put("    // scales\n    }\n", SCALES + "    }\n    if (vPat.a >= 0.0) alb = shaded(alb);\n");
  put("  // eyes\n", EYE);
  put("  vec3 col;\n", DUSK + "  vec3 col;\n");
  // How large a dot is on the skin is asked once, and by every dot. In a branch that a dot does not take, a card
  // gives its neighbors any number at all, and where the belly meets the flank that drew a row of black specks.
  put("float detailFade(float k) {", "float gDot;\nfloat detailFade(float k) {");
  put("length(fwidth(vRest))", "gDot");
  put("void main() {", NAMES + SHADE + "bool isRattle = false;\nvoid main() {" + START);
  put("  vec3 base = vTint.rgb;", "  vec3 base = gUnder;");
  put("max(fwidth(vCoat.x), 0.0011)", "max(fwidth(gAway), 0.0011)");
  put("smoothstep(pw, -pw, vCoat.x + jitS)", "mix(smoothstep(pw, -pw, gAway + jitS), gCover, gFar)");
  put("mix(base, vPat.rgb, spot)", "mix(base, gOver, spot)");
  put("  #include <fog_fragment>\n}", "  #include <fog_fragment>\n  if (gRing * uGlow.a > 0.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(uGlow.rgb * gRing, 1.0)).rgb, uGlow.a);\n}");
  return plain(text);
}

/** Gives a snake these scales. `half` is its half width at even steps from
 * `first` to `last`, measured from the back of the head towards the tail. `line`
 * is the height the rows turn around at the same steps. */
export function setScales(material: ShaderMaterial, { neck, long, half, line, first, last, rattle, fangs, light }: Measures) {
  const { step, rows } = rowsOf({ long, half, line, first, last });
  material.uniforms.uRows = { value: rows };
  material.uniforms.uShade = { value: 0 };
  material.uniforms.uBlack = { value: blackness(light) };
  material.uniforms.uFang = { value: fangs };
  material.uniforms.uRowsAt = { value: [neck, first, step, long] };
  const { sizes, starts, near, unit, middle, apart, gold } = rattle;
  material.uniforms.uRings = { value: Float32Array.from({ length: 18 }, (_, i) => (i % 2 ? sizes : starts)[Math.min(i >> 1, sizes.length - (i % 2))]) };
  material.uniforms.uRattle = { value: [near, middle, unit, sizes.length] };
  material.uniforms.uRattleLook = { value: [...apart, gold ? 1 : 0] };
  layScales(material);
}

/** Changes the package's skin shader into a snake's. It is the same one for all of them. */
export function layScales(material: ShaderMaterial) {
  if (material.fragmentShader === scaled.to) return;
  if (material.fragmentShader !== scaled.from) scaled = { from: material.fragmentShader, to: withScales(material.fragmentShader) };
  material.fragmentShader = scaled.to;
  material.needsUpdate = true;
}

/** Gives a snake its map. `head` is the share of the map that its head takes, and `reach` how far from an edge the map can tell, for a body `unit` meters long. */
export function setMap(material: ShaderMaterial, { long, last }: Measures, under: Texture, over: Texture, { head, reach, unit }: { head: number; reach: number; unit: number }) {
  Object.assign(material.uniforms, { uMapUnder: { value: under }, uMapOver: { value: over }, uMapAt: { value: [head, long, last, reach * last / unit] }, uPupilAt: { value: [.3, 1] }, uGlow: { value: [0, 0, 0, 0] }, uFade: { value: 0 } });
}
