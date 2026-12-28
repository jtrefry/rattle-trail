# Hosting and TLS

This page is the hosting setup for the live game at `rattletrail.com`. It names the hosts, the files, and the commands this project already uses, so the same path can be followed again.

This repo is public. Never add keys, tokens, the server's IP address, or the admin address to this page. Pass the server address to deploy scripts with `DEPLOY_HOST`.

[Network](network.md) is the connection map. [Deploy](../../deploy/README.md) is how a new build reaches the server.

## What runs where

| Place | What runs there |
|---|---|
| Cloudflare, zone `rattletrail.com` | Public DNS, the visitor TLS certificate, flood protection, and caching. Plan: Free Website. |
| Linode `rattle-trail-test` | One Ubuntu 24.04 server in Dallas (`us-central`), plan `g6-standard-2`. Caddy, the trail server, and the game API all run on this machine. |
| Caddy | Listens on ports 80 and 443. Ends the HTTPS connection from Cloudflare and talks HTTP to the trail server. |
| Trail server | `/opt/rattle/trail-server`, `127.0.0.1:8080`. Serves the page, sign-in, `/api/*`, and the live WebSocket at `/ws`. |
| Game API | `/opt/rattle/trail-api`, `127.0.0.1:8082`. Lasting records. Only the trail server calls it. |

Wrangler lists no tunnels on the account. The zone `rattletrail.com` has no Worker routes. The Worker `rattle-docs` serves `rattle-tiny-api.com`, the framework documentation site.

Public DNS for `rattletrail.com`, `www.rattletrail.com`, `testnet.rattletrail.com`, and `linode.rattletrail.com` answers with Cloudflare addresses.

## How a request travels

```mermaid
flowchart LR
    player[Browser]
    cf[Cloudflare]
    fw[Linode firewall]
    caddy[Caddy :443]
    trail[Trail server 127.0.0.1:8080]
    api[Game API 127.0.0.1:8082]
    player -->|HTTPS| cf
    cf -->|HTTPS| fw
    fw --> caddy
    caddy -->|HTTP| trail
    trail -->|HTTP and API key| api
    classDef box fill:none,stroke:#64748b,stroke-width:1.5px
    class player,cf,fw,caddy,trail,api box
```

1. The browser opens `https://rattletrail.com`. The registrar is Namecheap. Public nameservers are `agustin.ns.cloudflare.com` and `sarah.ns.cloudflare.com`.
2. Cloudflare ends the visitor's TLS connection. A live response carries `server: cloudflare`. The page itself carries `cf-cache-status: DYNAMIC` and `via: 1.1 Caddy`. On 27 December 2026, hashed files such as `/assets/game.4099cc0ece.js` carried `cf-cache-status: HIT` and `cache-control: public, max-age=31536000, immutable`.
3. Cloudflare opens HTTPS to the Linode on port 443. The Cloud Firewall `rattle-trail-test-fw` accepts ports 80 and 443 only from Cloudflare's published ranges, and SSH only from the admin address.
4. Caddy ends that HTTPS connection with the certificate files named in [`deploy/Caddyfile`](../../deploy/Caddyfile), then reverse-proxies to `127.0.0.1:8080`.
5. The trail server answers. For snakes, scores, and passkeys it calls `http://127.0.0.1:8082` with the key in `/etc/rattle/trail-server.env`.

`http://rattletrail.com/` returns Cloudflare `308` to `https://rattletrail.com/`. `https://www.rattletrail.com/` returns `301` to `https://rattletrail.com/`. `https://testnet.rattletrail.com/` returns `302` to the same place. `https://linode.rattletrail.com/` serves the same trail, for checks.

A page file with a query, such as `/game.js?x=1`, is refused with `400`. That keeps a made-up query from skipping Cloudflare's cache.

## TLS

Two TLS hops are in use.

**Visitor to Cloudflare.** The certificate a browser sees for `rattletrail.com` is issued by Let's Encrypt (`CN=YE1`), with names `rattletrail.com` and `*.rattletrail.com`. TLS 1.2 and TLS 1.3 both complete. `rattletrail.com` sends `Strict-Transport-Security: max-age=31536000`. That header is set in the Caddyfile for this hostname.

**Cloudflare to Caddy.** The Caddyfile loads a certificate and key for each hostname:

| Hostname | Certificate | Key |
|---|---|---|
| `rattletrail.com`, `www.rattletrail.com` | `/etc/caddy/tls/production.pem` | `/etc/caddy/tls/production.key` |
| `testnet.rattletrail.com` | `/etc/caddy/tls/testnet.pem` | `/etc/caddy/tls/testnet.key` |
| `linode.rattletrail.com` | `/etc/caddy/tls/origin.pem` | `/etc/caddy/tls/origin.key` |

The Caddyfile, [network.md](network.md), and [deploy/README.md](../../deploy/README.md) say these are Cloudflare Origin CA certificates, that each private key was made on the server, and that the zone SSL mode is Full (strict). [`trail-ping.sh`](../../deploy/trail-ping.sh) checks Caddy on localhost with `curl -k`, because that certificate is trusted by Cloudflare.

Cloudflare's published Origin CA process is: create the certificate, install it on the origin, then set SSL/TLS encryption mode to Full (strict). See [Cloudflare Origin CA](https://developers.cloudflare.com/ssl/origin-configuration/origin-ca/) and [Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/).

**On the server.** Caddy talks plain HTTP to `127.0.0.1:8080`. Both Rattle units set `IPAddressAllow=localhost`.

Wrangler's login can read the zone name, status, and Free Website plan. DNS records, zone SSL settings, and certificate packs returned unauthorized. `GET /certificates?zone_id=…` for `rattletrail.com` returned an empty list. The origin certificate files on the server were left unread. The SSL mode in this page is the value recorded in this repo.

## DNS and Cloudflare settings this project relies on

These values are confirmed from public DNS, public HTTPS, the live Linode firewall, or this repo:

| Setting | Value |
|---|---|
| Zone | `rattletrail.com`, Active, Full setup, Free Website |
| Nameservers | `agustin.ns.cloudflare.com`, `sarah.ns.cloudflare.com` |
| Public addresses | Cloudflare anycast |
| Hostnames | `rattletrail.com`, `www`, `testnet`, `linode` |
| HTTP to HTTPS | Cloudflare `308` to HTTPS |
| Proxy | Responses include `server: cloudflare` and `cf-ray` |
| Cache | HTML is `DYNAMIC`. Hashed `/assets/…` files are cached. |
| Workers on this zone | None |
| Tunnels | None |

The repo says proxied DNS points at the Linode, and that SSL mode is Full (strict). The Wrangler login used for this write-up left those zone records and settings unread, so the DNS record list and the dashboard SSL mode come from this repo and from public DNS.

`rattle-tiny-api.com` is a separate Free Website zone on the same account, with nameservers `agustin.ns.cloudflare.com` and `sarah.ns.cloudflare.com`. Game traffic uses `rattletrail.com`.

## Linode firewall

[`deploy/cloudflare-firewall.sh`](../../deploy/cloudflare-firewall.sh) writes the inbound rules for firewall `234370282` (`rattle-trail-test-fw`). It needs a configured `linode-cli`. Default inbound policy is DROP. Outbound is ACCEPT.

```
ADMIN_IP=203.0.113.7 deploy/cloudflare-firewall.sh
```

The live firewall has two inbound rules:

- `ssh-admin`: TCP 22 from the admin address only
- `web-cloudflare`: TCP 80 and 443 from Cloudflare's published IPv4 and IPv6 ranges

The script loads those ranges from `https://www.cloudflare.com/ips-v4` and `https://www.cloudflare.com/ips-v6`. Run it again when that list or the admin address changes. `FIREWALL_ID` overrides the default firewall id.

## Caddy and the Rattle services

Copy [`deploy/Caddyfile`](../../deploy/Caddyfile) to `/etc/caddy/Caddyfile`. Caddy serves `/pictures/` from `/var/lib/rattle-pictures` and `/release.json` from `/var/lib/rattle-release/public`. Idle upstream connections close after 20 seconds.

The systemd units in this repo:

| Unit | File on the server | Listen |
|---|---|---|
| `trail-server.service` | [`deploy/trail-server.service`](../../deploy/trail-server.service) | `PORT=8080`, `SITE_ORIGIN=https://rattletrail.com` |
| `trail-api.service` | [`deploy/trail-api.service`](../../deploy/trail-api.service) | `PORT=8082` |

Secrets stay in `/etc/rattle/trail-server.env` and `/etc/rattle/trail-api.env`, readable by root only.

The Caddy package install, the first copy of the Origin CA files, and the Cloudflare dashboard clicks used to create the zone are absent from this repo. Take those steps from Cloudflare's and Caddy's own docs, then match them to the files above.

## Monthly cost

Figures below were checked on 27 December 2026. Cloudflare and Linode prices can change. Taxes are not included.

| Part | Monthly | How it was confirmed |
|---|---|---|
| Cloudflare Free Website for `rattletrail.com` | $0 | Zone plan `Free Website`, price `0` USD. Account subscription `Cloudflare Free Plan`, price `0`. [Cloudflare plans](https://www.cloudflare.com/plans/) list Free at $0/month. |
| Linode `g6-standard-2` (`rattle-trail-test`, Dallas) | $24 | Live instance type `g6-standard-2`. [Linode types API](https://api.linode.com/v4/linode/types) lists that plan at $24.00/month, 2 vCPUs, 4 GB RAM, 80 GB disk, 4000 GB transfer. Dallas has no extra region price. |
| Linode Backups on that instance | $5 | Live backups are enabled, with successful automatic backups. The types API lists backups for `g6-standard-2` at $5.00/month. |
| **Cloudflare and Linode together** | **$29** | $0 + $24 + $5 |

The `g6-standard-2` plan includes 4000 GB of monthly transfer. Traffic past the account pool is billed by Linode; [Akamai's backups pricing page](https://www.akamai.com/cloud/pricing/backups) lists egress overage at US$0.005 per GB. On 27 December 2026 the account transfer pool showed 1 GB used, 1311 GB quota, and 0 GB billable. The quota is the account pool for the current month, not the plan's full 4000 GB. [`trail-traffic.timer`](../../deploy/trail-traffic.timer) stops Caddy before the allowance in `/etc/rattle/traffic.env` runs out. See [Spending cutoff](../../deploy/README.md#spending-cutoff).

Left out of the $29:

- Namecheap registration and renewal for `rattletrail.com`. The zone's original registrar is Namecheap. The amount paid for this name is unconfirmed.
- healthchecks.io, used by [`trail-ping.sh`](../../deploy/trail-ping.sh). The plan and price are unconfirmed.
- Tax on the Linode invoice. The account has no issued Linode invoice yet.

## Details still missing from this repo

- The Cloudflare DNS record list, cache rules, and dashboard SSL mode. The Wrangler login used here can read the zone and plan, and those record and setting reads returned unauthorized.
- The commands used to create the Origin CA certificates and place them under `/etc/caddy/tls/`
- The Caddy install steps on Ubuntu 24.04
- The Linode create steps, beyond the live label, plan, region, image, firewall, and backups
- The Namecheap and healthchecks.io amounts

## Where it is configured

| Part | File |
|---|---|
| Hostnames, origin certificates, cache refusal, pictures | [`deploy/Caddyfile`](../../deploy/Caddyfile) |
| Firewall | [`deploy/cloudflare-firewall.sh`](../../deploy/cloudflare-firewall.sh) |
| Trail server | [`deploy/trail-server.service`](../../deploy/trail-server.service) |
| Game API | [`deploy/trail-api.service`](../../deploy/trail-api.service) |
| Connection map | [network.md](network.md) |
| Deploys, backups, cutoff | [deploy/README.md](../../deploy/README.md) |
