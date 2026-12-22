# Network

This page shows how the public test trail, `testnet.rattletrail.com`, is connected. Production at `rattletrail.com` is offline until the game is ready.

This repo is public. Never add keys, tokens, the server's IP address, or the admin address to this page.

## Diagram

```mermaid
flowchart TB
    player["Player's browser<br/>page, 3D trail, Base wallet"]
    cf["Cloudflare proxy<br/>DDoS protection, caching, public TLS"]

    subgraph linode["Linode"]
        fw["Firewall<br/>web traffic from Cloudflare only"]
        caddy["Caddy, port 443<br/>TLS and compression"]
        trail["Trail server, 127.0.0.1:8080<br/>Rattle, on rattle-web"]
        api["Game API, 127.0.0.1:8082<br/>Rattle, private"]
        out["Caddy outbound proxies<br/>127.0.0.1:9101 and 9102"]
        trailrec[("Trail records")]
        apirec[("Game records")]
        backup["Nightly backup<br/>kept two weeks"]
    end

    base["Base Sepolia<br/>sepolia.base.org"]
    upload["Arweave uploads<br/>upload.services.ar-io.dev"]
    gateway["Arweave gateway<br/>ar-io.dev"]

    player -->|"HTTPS and WebSocket"| cf
    cf -->|"HTTPS, Origin CA certificate"| fw
    fw --> caddy
    caddy -->|"HTTP and WebSocket"| trail
    trail -->|"HTTP with an API key"| api
    trail --> trailrec
    api --> apirec
    trailrec --> backup
    apirec --> backup
    trail -->|"HTTP"| out
    out -->|"HTTPS"| base
    out -->|"HTTPS"| upload
    player -->|"HTTPS"| base
    player -->|"HTTPS, images"| gateway

    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class player,cf,fw,caddy,trail,api,out,trailrec,apirec,backup,base,upload,gateway box
    style linode fill:none,stroke:#64748b,stroke-dasharray:4 4
```

## The path of a request

1. The browser opens `https://testnet.rattletrail.com`. DNS points at Cloudflare, not at the server.
2. Cloudflare ends the player's TLS connection, absorbs floods, and serves cached files such as the game script. The page, sign-in, and live game always go to the server.
3. Cloudflare opens its own HTTPS connection to the server. The firewall drops web traffic from anywhere else.
4. Caddy ends that connection and passes the request to the trail server on localhost.
5. The trail server answers. For lasting records, such as snakes and scores, it calls the game API on localhost.

The live game uses the same path. After sign-in, the browser opens one WebSocket at `/ws`, and it stays open while the player is on the trail. The server refuses it with `401` when there is no session.

## Hostnames

| Hostname | Use |
|---|---|
| `testnet.rattletrail.com` | The public test trail |
| `linode.rattletrail.com` | The same trail under the server's own name, for checks |
| `rattletrail.com` | Production, offline |

Both live hostnames go through Cloudflare.

## Ports

| Port | Program | Who can reach it |
|---|---|---|
| 443 | Caddy | Cloudflare only |
| 80 | Caddy, redirects to HTTPS | Cloudflare only |
| 22 | SSH, keys only | The admin address only |
| `127.0.0.1:8080` | Trail server | This server only |
| `127.0.0.1:8082` | Game API | This server only |
| `127.0.0.1:9101` | Caddy to Base Sepolia | This server only |
| `127.0.0.1:9102` | Caddy to Arweave uploads | This server only |
| `127.0.0.1:9103` | Caddy to the Arweave gateway, not used yet | This server only |

[`cloudflare-firewall.sh`](../../deploy/cloudflare-firewall.sh) sets the firewall rules from Cloudflare's published address list.

## TLS

- **Player to Cloudflare:** Cloudflare's public certificate.
- **Cloudflare to the server:** a Cloudflare Origin CA certificate for each hostname, with SSL mode Full (strict). Only Cloudflare trusts these certificates. Each private key was made on the server and stays there.
- **On the server:** plain HTTP over localhost.
- **Server to the outside:** Rattle has no TLS yet, so the trail server calls a local Caddy port, and Caddy makes the HTTPS call. Each port goes to one fixed upstream. When Rattle supports TLS, these ports go away.

## Outside services

| Service | Called by | Use |
|---|---|---|
| Base Sepolia | Trail server and browser | Reading the test chain |
| Arweave uploads (Turbo) | Trail server | Storing snake images and details |
| Arweave gateway | Browser | Showing stored images |

The game's contracts are not deployed yet, so minting is off. Players will send mints from their own wallets. The server only signs the claim that allows one.

## What protects the server

- Neither Rattle program listens on a public address, and systemd lets both talk only to localhost.
- Both run as throwaway users with no privileges and a read-only system.
- The game API also requires a key from the trail server.
- Secrets are in files on the server that only root can read. They are never in this repo.
- The page's content security policy limits which outside addresses the browser may contact.

## What limits the bill

- The server has a fixed price, and Cloudflare does not bill for attack traffic.
- Cloudflare serves cached files, so most downloads never reach the server.
- Caddy refuses page files with a query, which would skip that cache.
- A check runs every minute and takes the site offline before it uses up its monthly traffic allowance. It saves a report of what used the traffic. See [Spending cutoff](../../deploy/README.md#spending-cutoff).
- Caddy keeps a visitor log for up to 7 days, for that report. It holds IP addresses, the files asked for, and the data sent, but no cookies.

## Records and backups

Each program keeps its records as files on the server's disk. A timer saves both sets every night and keeps two weeks. Testnet backups stay on the same machine, which is enough for test data: they protect against a bad change, not against losing the server. Production will also keep backups off the server, set up before it opens.

## Monitoring

GitHub Actions checks both live hostnames every 15 minutes. It checks `/health`, the page, and that `/ws` refuses a visitor with no session. A failed run emails the repository owner.

## Where it is configured

| Part | File |
|---|---|
| Hostnames, TLS, and outbound proxies | [`Caddyfile`](../../deploy/Caddyfile) |
| Trail server | [`trail-server.service`](../../deploy/trail-server.service) |
| Game API | [`trail-api.service`](../../deploy/trail-api.service) |
| Backups | [`backup.sh`](../../deploy/backup.sh), [`trail-backup.timer`](../../deploy/trail-backup.timer) |
| Monitoring | [`uptime.yml`](../../.github/workflows/uptime.yml) |

To deploy or roll back, see [deploy/README.md](../../deploy/README.md).
