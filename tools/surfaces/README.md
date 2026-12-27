# Surfaces

Makes the pictures that a far world is covered in, and writes into `public/surfaces/CREDITS.md` where each came from.

```sh
node tools/surfaces/make.mjs vesper              # every picture of Vesper
node tools/surfaces/make.mjs vesper bark sand    # only these
OUT=/tmp/try node tools/surfaces/make.mjs vesper # somewhere else, to look at first
node tools/surfaces/make.mjs --parts fern_02     # what a model is made of
```

A world has a file of recipes, such as `vesper.mjs`. A recipe is a few lines of GLSL that give the color of each dot. It may read `scans` from [Poly Haven](https://polyhaven.com) and [ambientCG](https://ambientcg.com), which are public domain (CC0), and `cells` with models that sit for their picture. `studio.js` has what every recipe may use: noise that fits beside itself, ramps of color, and scattered points. `sources.mjs` fetches the scans, and keeps them in `~/.cache/trail-surfaces`.

The end of a name says how the game reads a picture. It is explained in `src/client/worlds/surfaces.ts`. A world may have at most 3 MB.

Set `CHROME` to the browser, if it is not `google-chrome`.
