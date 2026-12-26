# The great events of the far worlds

One at a time, in the whole game, and only where people are. The rules are in `server/src/game/wonders.rt`. Each file here draws one of them, and makes its sounds.

| File | World | What happens |
|---|---|---|
| `sails.ts` | Vesper | The wind blows a row of black sails toward the light |
| `seeds.ts` | Plume | The seeds fall, which is up |
| `spring.ts` | Thaw | A piece of another season runs in circles |
| `hum.ts` | Umbra | Something hums, and every note is a ring on the ground |
| `letters.ts` | Hither | A mailbag bursts between two worlds |
| `lamps.ts` | Yon | Somebody up there points a lamp at four stones |
| `restart.ts` | The hallway | Some servers stop blinking |

- `index.ts` builds an event when it begins, and frees all of it when it ends.
- `stage.ts` has what they share: things that keep moving between two views, sparks for a catch, and flecks in the wind.
- `finds.ts` has what they give.

Everything a player must know is drawn, and said in words by `src/client/omens.ts`. Nobody needs ears for any of it, and nobody needs to tell two colors apart.
