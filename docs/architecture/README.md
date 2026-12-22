# Architecture

Rattle Trail is a browser game. The page draws a 3D trail. A Cloudflare Worker serves the game, keeps the API key, and talks to a Durable Object for the live trail. Lasting snake records stay on the private Rattle API in `api/`, running on the Linux VM. The Worker reaches that API through a Cloudflare Tunnel. `RATTLE_ENV` selects `local`, `test`, or `production`. The public trail is `testnet.rattletrail.com`, which uses Base Sepolia, the Arweave testnet, its own Durable Object, and a separate API process. Production at `rattletrail.com` stays offline until the game is ready.

```mermaid
flowchart LR
    player[Player]
    worker[Cloudflare Worker]
    trail[Live trail]
    api[Rattle API]
    records[Scores, snakes, and gems]
    base[Base mint]
    player --> worker
    worker --> trail
    worker --> api
    api --> records
    player --> base
    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class player,worker,trail,api,records,base box
```

The game and its API both live in `rattle-trail`. The API builds on the `rattle-tiny-api` framework, which holds no game code.

Read [../plans/rattle-trail.md](../plans/rattle-trail.md) for the full rules.
