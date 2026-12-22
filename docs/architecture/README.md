# Architecture

Rattle Trail is a browser game. The page draws a 3D trail. The trail server in `server/`, written in Rattle on [`rattle-web`](https://github.com/jtrefry/rattle-web), serves the page, signs wallets in, and runs the live trail over WebSockets. Lasting snake records stay on the private Rattle API in `api/`, on the same machine. Cloudflare proxies the site for DDoS protection and caching. `RATTLE_ENV` selects `local`, `test`, or `production`. The public trail is `testnet.rattletrail.com`, which uses Base Sepolia and the Arweave testnet. Production at `rattletrail.com` stays offline until the game is ready.

```mermaid
flowchart LR
    player[Player]
    cf[Cloudflare proxy]
    trail[Trail server in Rattle]
    api[Rattle API]
    records[Scores, snakes, and gems]
    base[Base mint]
    player --> cf
    cf --> trail
    trail --> api
    api --> records
    player --> base
    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class player,cf,trail,api,records,base box
```

The game, its server, and its API all live in `rattle-trail`. The API builds on the `rattle-tiny-api` framework, which holds no game code.

Read [network.md](network.md) for every connection in the live test trail, and [../plans/rattle-trail.md](../plans/rattle-trail.md) for the full rules.
