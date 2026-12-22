# Deploy to Linode

The game server runs on one Linode behind Cloudflare.

```mermaid
flowchart LR
    player[Player] --> cf[Cloudflare proxy]
    cf -->|HTTPS, Origin CA cert| caddy[Caddy on 443]
    caddy -->|HTTP and WebSockets| app[Rattle server on 127.0.0.1:8080]
    style player fill:none
    style cf fill:none
    style caddy fill:none
    style app fill:none
```

- **Server:** `rattle-trail-test`, Linode `g6-standard-2` in Dallas, Ubuntu 24.04.
- **Firewall:** `rattle-trail-test-fw`. Ports 80 and 443 accept only Cloudflare's ranges. SSH accepts only the admin address, with keys only.
- **TLS:** Cloudflare SSL mode Full (strict). Caddy serves a Cloudflare Origin CA certificate. Its private key was made on the server and never left it.
- **Services:** each Rattle server is a hardened systemd unit from [`rattle-service.service`](rattle-service.service), running as a throwaway user under `/opt/rattle`.

## Deploy

Build on the build VM from merged `main`, copy the binary here, then:

```
deploy/deploy.sh path/to/binary service-name
```

The script checks the checksum on the server, keeps the old binary, restarts the service, and waits for `/health`. If the new binary is not healthy within 10 seconds, it puts the old one back.

```
deploy/rollback.sh service-name
```

## Firewall

When Cloudflare's IP list or the admin address changes:

```
ADMIN_IP=203.0.113.7 deploy/cloudflare-firewall.sh
```

`DEPLOY_HOST`, `DEPLOY_KEY`, `DEPLOY_PORT`, and `FIREWALL_ID` override the defaults.

## Caddy

[`Caddyfile`](Caddyfile) goes in `/etc/caddy/Caddyfile`. Caddy closes idle upstream connections after 20 seconds, before the Rattle server's 30 second timeout.

Rattle has no TLS yet, so Caddy also carries the server's outbound HTTPS. Each of these ports listens on localhost only and forwards to one fixed upstream:

| Port | Upstream | Use |
|---|---|---|
| `127.0.0.1:9101` | `https://sepolia.base.org` | Base Sepolia JSON-RPC |
| `127.0.0.1:9102` | `https://upload.services.ar-io.dev` | Arweave uploads (Turbo) |
| `127.0.0.1:9103` | `https://ar-io.dev` | Arweave gateway reads |

The server calls them with the rattle-http `Client`, such as `http://127.0.0.1:9101/`. When Rattle supports TLS, the server calls the upstreams directly and these blocks go away.

## Uptime

[`uptime.yml`](../.github/workflows/uptime.yml) checks `/health` and a WebSocket handshake every 15 minutes. A failed run emails the repository owner. Add hosts to its matrix as they go live.

## Moving testnet to the Linode

`testnet.rattletrail.com` is a Workers custom domain today. Moving it takes a few minutes and can be undone the same way.

1. **Ready the server.** Deploy the Rattle game server, then add a `testnet.rattletrail.com` block to the Caddyfile with its own Origin CA certificate (a CSR made on the server, signed in the Cloudflare dashboard). Check it with `curl --resolve testnet.rattletrail.com:443:127.0.0.1 -k https://testnet.rattletrail.com/health` on the server.
2. **Stop the Worker deploys.** Disable or delete `.github/workflows/deploy.yml`, so a push to `main` does not put the Worker back.
3. **Remove the Worker's custom domain.** Cloudflare dashboard, Workers & Pages, `rattle-trail`, Settings, Domains & Routes: remove `testnet.rattletrail.com`. Cloudflare deletes the DNS record it made.
4. **Point testnet at the Linode.** DNS, Add record: `A`, `testnet`, `104.200.16.239`, Proxied.
5. **Check.** `https://testnet.rattletrail.com/health` answers `ok`, the page loads, and a hike opens its WebSocket. Add the host to the uptime matrix.

**Rollback:** delete the `testnet` A record, then add `testnet.rattletrail.com` back as the Worker's custom domain. The Worker keeps running until it is deleted, so this restores the old trail as it was.
