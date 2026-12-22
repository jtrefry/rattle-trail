#!/bin/sh
# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Let only Cloudflare reach ports 80 and 443 on the Linode, and only the
# admin address reach SSH. Run it when Cloudflare's IP list changes, or
# when the admin address does. Needs a configured linode-cli.
#
#   ADMIN_IP=1.2.3.4 deploy/cloudflare-firewall.sh
set -eu

firewall=${FIREWALL_ID:-234370282}
admin=${ADMIN_IP:?set ADMIN_IP to the address allowed to SSH}

v4=$(curl -fsS https://www.cloudflare.com/ips-v4)
v6=$(curl -fsS https://www.cloudflare.com/ips-v6)
rules=$(python3 -I - "$admin" "$v4" "$v6" <<'PY'
import ipaddress, json, sys
admin, v4, v6 = sys.argv[1], sys.argv[2].split(), sys.argv[3].split()
nets4 = [str(ipaddress.ip_network(net)) for net in v4]
nets6 = [str(ipaddress.ip_network(net)) for net in v6]
if len(nets4) < 5 or len(nets6) < 3:
    sys.exit("Cloudflare IP list looks wrong; not changing the firewall")
print(json.dumps([
    {"label": "ssh-admin", "action": "ACCEPT", "protocol": "TCP", "ports": "22",
     "addresses": {"ipv4": [str(ipaddress.ip_network(admin + "/32"))]}},
    {"label": "web-cloudflare", "action": "ACCEPT", "protocol": "TCP", "ports": "80,443",
     "addresses": {"ipv4": nets4, "ipv6": nets6}},
]))
PY
)
linode-cli firewalls rules-update "$firewall" --inbound "$rules" --inbound_policy DROP --outbound_policy ACCEPT >/dev/null
echo "firewall $firewall: SSH from $admin, web from $(echo "$v4" | wc -l | tr -d ' ') IPv4 and $(echo "$v6" | wc -l | tr -d ' ') IPv6 Cloudflare ranges"
