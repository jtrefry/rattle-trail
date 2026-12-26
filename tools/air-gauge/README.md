# The air gauge test

A gray, flat world of 1,200 m, to answer one question before any art is made: **is racing your air home exciting?**

```sh
npm run air              # play it at http://localhost:8790
npm run air:measure      # what a computer can check, in a few seconds
```

It is not part of the game, and no server is needed. [`rules.ts`](rules.ts) holds the rules, [`page.ts`](page.ts) draws them, and [`measure.mjs`](measure.mjs) plays them.

## What was measured

| Question | Answer |
|---|---|
| Ring to either edge, on the trail | 2 minutes walking, 1 minute 20 running |
| Does the mark ever lie? | No. 1,000 of 1,000 walkers with exactly that much air got home |
| How much more does it ask for than the walk needs? | About an eighth, in the middle case |
| How far does a careful first trip get? | 520 m of the 600, if it does nothing but walk |
| How long can somebody stay out who knows the bells? | 5 to 13 minutes |

**The edge is nearer than planned.** The [plan](../../docs/plans/big-picture.md#the-numbers-that-decide-whether-it-works) guessed two and a half minutes, and a first trip that gets halfway. On a trail with no stops, two tanks go almost all the way. Stops, detours and snakes use the rest.

## What only a player can say

- Does the mark make you want to go one step further?
- Do you ever look at the light, and not at the gauge?
- Is running for it, at twice the air, a real choice?

If the answers are no, change `TANK`, `RUN`, or the size of the world in `rules.ts` first.
