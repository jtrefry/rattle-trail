# Agent notes

- Develop on the Linux VM. Build and run there. The game server and its rules are Rattle, in `server/`.
- Work on a branch. Commit and push only when asked.
- One change at a time. Leave a working game.
- Keep the API private. Players talk to `testnet.rattletrail.com`. Production stays offline until the game is ready.
- Lasting records live in this repo's `api/` service. Never put game code or records in `rattle-tiny-api`: it is a generic API framework.
- Use MIT headers: copyright 2026 James Trefry.
- Keep Microsoft Rocketbox MIT notices with those avatar assets.
- `src/` is browser code. The map in `src/layout.js` and `src/mines.js` must match `server/src/game/`: change both, and run `server/tests/map.mjs`.
- Read `docs/plans/rattle-trail.md` before changing game rules.
- Mermaid diagrams: leave the theme unset. Use `fill:none`, stroke only, and no label `color`.
