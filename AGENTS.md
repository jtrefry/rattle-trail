# Agent notes

- Develop in the container: `docker compose up`, then `docker compose exec game game check` before you push. See `dev/README.md`. Build releases and run full proofs on the Linux VM or in CI. The game server and its rules are Rattle, in `server/`.
- Work on a branch. Commit and push only when asked.
- One change at a time. Leave a working game.
- Keep the API private. Players talk to `rattletrail.com`. It is production, and the only server: there is no test trail, so try changes in the container first, and never lose players' records.
- Never put a server's IP address in this repo: it is public, and Cloudflare hides the address to protect against floods. This covers code, docs, commit messages, pull requests, issues, and workflow logs, for testnet and production. Pass it to the deploy scripts with `DEPLOY_HOST`. Localhost (`127.0.0.1`) and documentation addresses such as `203.0.113.7` are fine. Never commit keys, tokens, or the admin address either.
- Lasting records live in this repo's `api/` service. Never put game code or records in the `rattle-framework-*` libraries: they are for every app. Read [their goals](https://github.com/jtrefry/rattle-framework/blob/main/docs/goals.md) before you change one.
- The browser code is strict TypeScript, and the server's Rattle types are the only description of the API. After changing a route, a message, or an id in the page (`server/src/page/`), follow [the steps in `server/README.md`](server/README.md#change-what-the-browser-and-server-say). Never write `fetch` or a message type by hand, and never use `any`.
- Start every new file with `SPDX-License-Identifier: MIT`, and no copyright notice of our own. Notices of outside projects stay.
- Keep Microsoft Rocketbox MIT notices with those avatar assets.
- `src/` is browser code. The map in `src/layout.ts` and `src/mines.ts` must match `server/src/game/`: change both, and run `server/tests/map.mjs`.
- Every place is a world with files of its own. Read `docs/architecture/worlds.md` before you add or change one. Never write a rule that asks where on the map somebody is.
- Read `docs/plans/rattle-trail.md` before changing game rules.
- Mermaid diagrams: leave the theme unset. Use `fill:none`, stroke only, and no label `color`.
- The music is written in `tools/music/score.py`, and its README says how to make the loops in `public/music/`. Keep every piece at 80 beats a minute, in F major or D minor, and a multiple of 8 bars long. A new length goes in `src/client/music.ts` too.
