# Trail server

The Rattle Trail game server, in Rattle. It serves the page, signs wallets in, runs the live trail over WebSockets, signs claim passes, and publishes newborns to Arweave. It is built on [`rattle-web`](https://github.com/jtrefry/rattle-web).

| Part | What it holds |
|---|---|
| `src/game/` | The rules. No clock, socket, or network of their own, so tests can replay them. |
| `src/world.rt` | The one live trail, its sockets, and the threads that keep time, save, and talk to the API. |
| `src/routes.rt`, `src/pages.rt` | What the browser may ask for. |
| `src/chain.rt`, `src/arweave.rt` | Wallet signatures, contract reads, and signed uploads. |

The rules run under one lock and never wait for anything. Calls to the API, the chain, Arweave, the disk, and slow browsers happen outside it. A panic stops the process, so the code avoids indexing and `unwrap`.

## Build and test

Use the [development container](../dev/README.md), or x86-64 Linux with the Rattle libraries cloned beside this repo.

```
cd server
bazel test //:trail_server_test //:trail_server //:trail_replay
node tests/golden.mjs bazel-bin/trail_replay
node tests/map.mjs bazel-bin/trail_replay
```

- `tests/golden.mjs` replays recorded sessions and compares everything each player is sent. After changing a rule on purpose, run it with `update` and commit the new recordings.
- `tests/connected.mjs API SERVER` runs the server with the real API and stand-ins for the chain and Arweave.
- `tests/map.mjs` checks that the browser's map (`src/layout.js`, `src/mines.js`) and the server's agree at 230,000 points.
- `tests/load.mjs` crowds a practice trail and reports how long players wait to see their own steps.

## Run

```
RATTLE_ENV=local TRAIL_FAST=1 ./bazel-bin/trail_server
```

Then open <http://127.0.0.1:8787>. This is local practice: no signatures, no API, and no chain. Records go in `data/`.

| Variable | Default | Meaning |
|---|---|---|
| `RATTLE_ENV` | `local` | `local`, `test`, or `production` |
| `TRAIL_FAST` | | `1` turns on practice, for `local` with no API |
| `BIND_ADDRESS`, `PORT` | `127.0.0.1`, `8787` | Where to listen |
| `PUBLIC_DIR`, `DATA_DIR` | `../public`, `data` | The page's files, and the trail's own records |
| `API_URL`, `API_KEY` | | The private API |
| `SESSION_SECRET` | | At least 32 random bytes. A new one ends every session. |
| `RPC_URL`, `ARWEAVE_UPLOAD_URL` | `http://127.0.0.1:9101`, `:9102` | Local proxies to the chain and Arweave, since Rattle has no TLS yet |
| `ARWEAVE_SIGNER_KEY` | | Signs uploads. Without it, newborns get placeholder files. |
| `SNAKE_CONTRACT`, `CLAIM_SIGNER_KEY` | | Minting snakes |
| `GEM_CONTRACT`, `GEM_CLAIM_SIGNER_KEY`, `GEM_FEE_USD_CENTS` | | Minting gems, with its own key |
| `PLAY_CONTRACT` | | Shown to the browser |
