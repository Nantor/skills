# Linux host networking

## Find the source of truth

Choose the owner per interface. A running daemon does not prove it owns the NIC; a renderer is not necessarily the configuration source. Check for cloud-init, an infrastructure repository, managed provisioning, or another control plane before editing local files.

| Owner | Check first | Persistent change |
| --- | --- | --- |
| Netplan | Merged config and renderer; `netplan status` if supported | Update the authoritative Netplan YAML (often under `/etc/netplan`) or its generator, not rendered files under `/run`. Use `netplan generate` for renderer validation in a staged root or test VM where supported; it writes generated files. `netplan try` is a live change with timed rollback; verify runtime and disk after rollback. |
| NetworkManager | `nmcli device status`; `nmcli connection show --active` | Identify the active profile by UUID. Update the relevant properties (`ipv4.method`, `ipv4.addresses`, `ipv4.routes`, DNS, corresponding IPv6 settings) without overwriting unrelated settings. Plan activation separately. Check whether `nmcli device checkpoint` is supported and preserve the old profile for recovery. |
| Native systemd-networkd | `networkctl status "$IFACE"`; matching `.network` file and drop-ins | Modify the matching `.network` / `.netdev` source, commonly under `/etc/systemd/network`; the first matching `.network` file wins after file precedence is resolved. `networkctl reload` can reconfigure links: treat it as live, not as a syntax check. |
| ifupdown | `ifquery "$IFACE"`, if supported; `/etc/network/interfaces` and included snippets | Modify the matching stanza; review its `ifup`/`ifdown` hooks and plan the impact. Do not cycle the management link without recovery access. |

Inspect or share only relevant fields; manager profiles can contain secrets. `$IFACE` and other variables in examples denote verified target values, not values to guess.

## Address, route, bridge and DNS decisions

- For static addressing, confirm the allocated address and prefix, on-link gateway (or provider-specific routing), approved DNS, and which default route should remain. For a secondary interface, do not add another default unless required. Check for DHCP, router advertisements, and policy routing before changing defaults; do not change IPv6 as a side effect of an IPv4 request.
- For a Linux bridge, decide whether the bridge itself needs a host IP. For an ordinary bridged uplink, place host L3 settings on the bridge rather than also on its member NIC. Coordinate VLAN ID, trunk/access mode, tagging/PVID and loop protection with the switch or hypervisor. Keep the management VLAN and fallback reachable. Do not attach a physical NIC to a Docker-managed bridge as a shortcut.
- Check the route the kernel selects for an affected IP, including source and tables; `ip rule` can select a different table before a route metric matters. A host route lookup does not by itself describe a packet forwarded from a container.
- Compare the application-facing lookup (`getent ahosts "$NAME"` where available) with the active resolver's view. For split DNS, check the VPN link's DNS servers and routing domains, and use the approved resolver for private names. A `dig @resolver` result can isolate a DNS server but does not prove the application uses it. Do not overwrite generated `/etc/resolv.conf`.
- Small requests working while larger transfers stall can justify a path MTU check, especially with a VPN or overlay. Compare link MTUs, use `tracepath` if available, and verify the necessary ICMP/ICMPv6 path before proposing a scoped change.

## Read-only commands to select from

```bash
ip -br link
ip -br addr
ip -4 rule show
ip -6 rule show
ip -4 route show table all
ip -6 route show table all
ip -4 route get "$DEST_IPV4"
ip -6 route get "$DEST_IPV6"
ip neigh show dev "$IFACE"
bridge vlan show
ss -lntup
```

Use the subset that fits the question. `ss -p` output for other users' sockets may require privileges; don't escalate by default. `ip neigh` covers neighbors on the link, not the reachability of a routed destination. If diagnosing logs, filter the manager unit and time range and redact sensitive values.

## Apply and roll back

Use [the Netplan template](../assets/netplan-static.yaml) only after replacing sample values and checking the merged configuration. Before an approved change, save the exact source files/profile identifiers, runtime routes and address state, and the management route. Validate supported syntax and test in a representative VM if possible. For remote changes, ensure independent console access; verify a fresh management connection and critical dependencies before retaining the configuration. On failure, use the console to restore the previous source files/profile, remove only newly introduced changes from this plan, reapply through the established owner, then verify runtime and persistent state. Do not reboot merely to test a change on production; schedule a separate persistence check if reboot is needed.

## Upstream references

- [Ubuntu Server: configuring networks](https://documentation.ubuntu.com/server/explanation/networking/configuring-networks/)
- [Netplan YAML configuration](https://netplan.readthedocs.io/en/stable/netplan-yaml/)
- [Netplan try](https://netplan.readthedocs.io/en/stable/netplan-try/)
- [NetworkManager nmcli manual](https://networkmanager.dev/docs/api/latest/nmcli.html)
- [systemd.network manual](https://www.freedesktop.org/software/systemd/man/latest/systemd.network.html)
