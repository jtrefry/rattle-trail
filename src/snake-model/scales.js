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

const ROWS = 96, TURN = .174;

const NAMES = `
uniform vec2 uRows[${ROWS + 1}];
uniform vec4 uRowsAt; // where the neck is, where the rows start, one step, the head's length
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

const SCALES = `
    if (uRowsAt.w > 0.0) {
      float s = uRowsAt.x - vRest.z, L = uRowsAt.w, l = -s / L, h = vRest.y / L, ax = abs(vRest.x) / L;
      float q = clamp((s - uRowsAt.y) / uRowsAt.z, 0.0, ${ROWS - 1}.99); int qi = int(q);
      vec2 row = mix(uRows[qi], uRows[qi + 1], fract(q));
      float ang = atan(vRest.x, vRest.y - 0.64 * row.x), gl = surf.x > 0.0 ? surf.x : 0.3;
      bool chin = l > 0.0 && h < 0.122;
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
          float col = floor(g.x + 0.5) + float(i), odd = 0.5 * mod(col, 2.0), start = floor(g.y - odd) + odd;
          for (int j = -1; j <= 0; j++) {
            float from = start + float(j), t = (g.y - from) / 1.5, x = g.x - col;
            float half_ = 0.66 * pow(max(0.0, 1.0 - t * t), 0.62) * smoothstep(-0.25, 0.3, t), e = half_ - abs(x);
            if (e > 0.0) { if (from < top) { top = from; at = vec2(x, t); to = vec2(col, from + 0.62); edge = e; } }
          }
        }
        // The shadow of the scale above, which ends just ahead of here.
        for (int i = -1; i <= 1; i++) {
          float col = floor(g.x + 0.5) + float(i), odd = 0.5 * mod(col, 2.0), start = floor(g.y - odd) + odd;
          for (int j = -2; j <= 0; j++) {
            float from = start + float(j); if (from >= top) continue;
            float t = (g.y - from) / 1.5, x = g.x - col, half_ = 0.66 * pow(max(0.0, 1.0 - t * t), 0.62);
            over = min(over, max(abs(x) - half_, 0.0) + max(t - 1.0, 0.0) * 1.5);
          }
        }
        id = hash12(to * 2.0 + 40.0); float shade = smoothstep(0.17, 0.0, over), rim = smoothstep(0.1, 0.02, edge) * smoothstep(0.3, 0.6, at.y);
        // One color for the whole scale: the marking as it is at the scale's middle.
        vec2 gx = dFdx(g), gy = dFdy(g), go = to - g; float det = gx.x * gy.y - gx.y * gy.x;
        if (abs(det) > 1e-9 && fd > 0.0) {
          vec2 px = clamp(vec2(go.x * gy.y - go.y * gy.x, go.y * gx.x - go.x * gx.y) / det, -60.0, 60.0);
          float whole = smoothstep(wide * 0.3, -wide * 0.3, vCoat.x + dot(px, vec2(dFdx(vCoat.x), dFdy(vCoat.x)))) * max(vPat.a, 0.0);
          // The small emblems on the head keep their own outline.
          alb = mix(alb, mix(vTint.rgb, vPat.rgb, whole), 0.85 * fd * smoothstep(0.05, -0.05, l));
        }
        float ridge = smoothstep(0.17, 0.0, abs(at.x)) * smoothstep(0.05, 0.3, at.y) * smoothstep(2.0, 1.4, abs(ang)), grain = streak(vRest, Tr, 9.0 / wide, 7.0);
        alb *= mix(1.0, (0.8 + 0.34 * id) * (1.0 - 0.72 * shade) * (0.8 + 0.3 * smoothstep(0.1, 0.8, at.y)) * (0.9 + 0.2 * grain) * (1.0 + 0.22 * ridge), fd);
        alb = mix(alb, alb * 1.3 + 0.045, rim * 0.75 * fd);
        // Rises to its tip, rounded across, with the ridge on top.
        float side = -at.x, slope = smoothstep(0.0, 0.05, abs(at.x)) * smoothstep(0.2, 0.08, abs(at.x));
        pert = vec3(-0.34 + 0.5 * smoothstep(0.82, 1.0, at.y), side * 1.0 + sign(side) * slope * 0.55 * ridge + (grain - 0.5) * 0.12, 0.0) * fd;
        gRough = mix(0.66, 0.3, gl) + 0.12 * (grain - 0.5); gCoat = 0.18 * gl; gWrap = 0.1; aoAmb = 1.0 - 0.6 * shade * fd;
      } else {
        // The lips.
        float band = chin ? h - 0.072 : h - 0.108, tall = chin ? 0.05 : 0.052;
        if (l > 0.16 && band > 0.0 && band < tall && Nr.y < 0.6) {
          float n = (l + band * 0.25) / 0.066 + (chin ? 0.5 : 0.0), x = fract(n) - 0.5;
          id = hash12(vec2(floor(n), chin ? 3.0 : 7.0)); e = min((0.5 - abs(x)) * 0.066, min(band, tall - band) + (chin ? 0.0 : 0.004)); from = vec3(0.0, band / tall - 0.5, x);
        } else if (l > 0.16) e = min(e, band < 0.0 ? -band : max(band - tall, 0.0));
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
    } else {
`;

/** Gives a snake these scales. `half` is its half width at even steps from
 * `first` to `last`, measured from the back of the head towards the tail. */
export function setScales(material, { neck, long, half, first, last }) {
  const step = (last - first) / ROWS, rows = new Float32Array((ROWS + 1) * 2);
  const widthAt = s => half[Math.min(half.length - 1, Math.max(0, Math.round((s - first) / (last - first) * (half.length - 1))))];
  for (let i = 0, along = 0; i <= ROWS; i++) {
    rows[i * 2] = widthAt(first + i * step);
    if (i) for (let k = 0; k < 8; k++) {
      const s = first + (i - 1 + (k + .5) / 8) * step, wide = widthAt(s);
      // The crown is flatter than the cheeks are wide, so its rows are narrower.
      along += step / 8 / ((s < .1 * long ? Math.min(wide, .25 * long) : wide) * TURN * 1.6);
    }
    rows[i * 2 + 1] = along;
  }
  material.uniforms.uRows = { value: rows };
  material.uniforms.uRowsAt = { value: [neck, first, step, long] };
  if (material.fragmentShader.includes("uRowsAt")) return;
  const put = (at, text) => {
    if (material.fragmentShader.split(at).length !== 2) throw new Error("the skin shader has changed: " + at);
    material.fragmentShader = material.fragmentShader.replace(at, () => text);
  };
  put("    // surf.w < 0: lower relief", SCALES + "    // surf.w < 0: lower relief");
  put("  } else if (mat < 7.5) {", "    }\n  } else if (mat < 7.5) {");
  put("void main() {", NAMES + "void main() {");
  material.needsUpdate = true;
}
