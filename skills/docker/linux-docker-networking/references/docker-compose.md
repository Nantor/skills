# Docker Engine and Compose networking

## Choose the network driver and exposure

| Need | Starting point |
| --- | --- |
| Same-host Compose services | Default project bridge or an explicitly named user-defined bridge. Use `service-name:container-port`, not a fixed container IP or the host port. |
| Separate app tiers | Put the backend on its own bridge; use `internal: true` if that tier doesn't need external connectivity. A service attached to both networks can still use the non-internal network. Do not treat this setting as a boundary against privileged host access. |
| Two Compose projects sharing a dependency | Use a specifically approved, pre-created network referenced as `external: true` in each project. Manage its lifecycle outside Compose and use unambiguous network aliases. Attach only required services. |
| A container needs a LAN address | Consider macvlan/ipvlan only with approved IPAM, switch/hypervisor support and explicit firewall policy. Macvlan containers cannot communicate directly with the host via the parent interface by default. Docker's bridge firewall rules do not protect these drivers. |
| No networking / host stack / multiple hosts | Use `none` if no external interfaces are needed. Host networking reduces isolation and is not a port-mapping fix. Overlay belongs to a separately scoped Swarm/multi-host deployment. |

- **Host-local access:** example Compose mapping: `"127.0.0.1:8080:80"`. Add `"[::1]:8080:80"` only if IPv6 loopback access is required and supported by the deployment. An unspecified host address normally binds broadly. Docker Engine releases before 28.0.0 have a documented same-L2 limitation for loopback publishing; do not rely on that binding alone there. Also check direct-routing/gateway mode and validate from a separate approved peer. Binding to a particular host IP is not equivalent to filtering by source or ingress interface.
- **Inside the container:** a process bound only to the container's `127.0.0.1` is not reachable through the bridge or a normal port mapping. Bind it to the appropriate container-facing address, then separately restrict host-side publishing. `expose` is not a firewall rule or a host-port mapping.
- **Container to host:** on supported native Linux Engine setups, `extra_hosts: ["host.docker.internal:host-gateway"]` can provide an address for the daemon host. It does not change what the host application listens on or what the host firewall allows. Do not broaden a host service's bind solely to make a probe succeed; verify the intended access and use the narrowest approved binding. Do not assume rootless/remote/Desktop paths behave the same way.
- **DNS:** user-defined networks provide embedded service discovery. Check membership and aliases before changing resolvers. Test service names and private FQDNs separately. A DNS server at `127.0.0.1` or `127.0.0.53` on the host is not a reachable host resolver when set as the DNS server inside a normal bridge container. Do not substitute a public resolver for corporate or VPN split DNS.

## Subnets and firewall integration

1. Compare `docker network inspect` IPAM fields with the host's connected routes, policy routing tables, VPN prefixes and cloud routes. For a single affected project, set an approved non-overlapping subnet via Compose `networks.<name>.ipam.config[].subnet` and plan the network migration. Do not expect a subnet edit to readdress an existing network in place. Record consumers, possible downtime and an explicit plan to restore the original network and attachments. Never prune to resolve an overlap.
2. `bip` configures the built-in bridge IPv4 address/subnet. `default-address-pools` supplies subnets for newly auto-allocated networks; it does not renumber existing networks. For a daemon-level change, verify the actual config path (system daemon, rootless user daemon, or platform-managed), merge the candidate, check startup flag conflicts, and use `dockerd --validate --config-file="$CANDIDATE"` where supported. Assess all affected projects and the daemon restart before rollout. Prefer a project-scoped fix where possible.
3. With rootful bridge networking, inspect how published traffic reaches the container. Do not treat an `ufw status` deny or host INPUT rules as sufficient evidence. For Docker's iptables backend, evaluate the documented `DOCKER-USER` chain and account for destination translation when matching traffic. A distro's `iptables-nft` wrapper is not the same as Docker's native nftables backend. With the native nftables backend, do not assume `DOCKER-USER` exists or is active: use an operator-managed table with appropriate hooks and ordering, and verify behavior against the installed Engine and host policy. Check forwarding, firewalld or other policy, cloud security groups, both address families, and the return path. Do not edit Docker-managed rules or flush global policies.

## Compose lab: local gateway, unpublished backend

Use only a disposable Linux environment with a confirmed local context, the Compose CLI plugin, and a supported, patched native rootful Docker Engine at least 28.0.0. Use default NAT behavior with no custom direct routing and check that port 8080 is free. The lab may pull the public `nginx:alpine` image (a moving demo tag; use an approved image/digest for maintained environments). No host network settings are changed by the lab other than Docker's normal project network and port publishing. The lab uses HTTP and is not a production ingress design.

From the skill directory, review [compose.yaml](../assets/compose.yaml) and [gateway.conf](../assets/gateway.conf). Use a fresh project name; the examples assume `net-skill-demo` is unused. Validate before starting:

```bash
docker compose -p net-skill-demo -f assets/compose.yaml config --quiet
```

Only for the intended lab, apply and check:

```bash
docker compose -p net-skill-demo -f assets/compose.yaml up -d
docker compose -p net-skill-demo -f assets/compose.yaml ps
docker compose -p net-skill-demo -f assets/compose.yaml port gateway 80
docker network inspect --format '{{.Internal}} {{range .Containers}}{{.Name}} {{end}}' net-skill-demo_back
curl --noproxy '*' --fail --show-error --silent --max-time 5 http://127.0.0.1:8080/
```

Expect `127.0.0.1:8080`, both services on the internal `back` network, no host mapping for `backend`, and an HTTP response proxied from `backend:80` once both services are ready. From a separate approved peer, test the Docker host's LAN IP on TCP 8080: it should not connect. Confirm the peer can reach an expected service on the host or otherwise has a valid route so a network outage isn't mistaken for isolation. This simple lab assumes a local context: `127.0.0.1` in these checks is the daemon host, not an arbitrary CLI machine.

To remove only the demo's containers and project networks, run `docker compose -p net-skill-demo -f assets/compose.yaml down` after confirming the project name. The lab does not need volume deletion or global pruning.

## Upstream references

- [Networking in Compose](https://docs.docker.com/compose/how-tos/networking/)
- [Docker networking overview](https://docs.docker.com/engine/network/)
- [Port publishing and mapping](https://docs.docker.com/engine/network/port-publishing/)
- [Packet filtering and firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/)
- [Docker with iptables](https://docs.docker.com/engine/network/firewall-iptables/)
- [Docker with nftables](https://docs.docker.com/engine/network/firewall-nftables/)
- [Docker daemon command reference](https://docs.docker.com/reference/cli/dockerd/)
- [Rootless mode](https://docs.docker.com/engine/security/rootless/)
- [Macvlan driver](https://docs.docker.com/engine/network/drivers/macvlan/)
