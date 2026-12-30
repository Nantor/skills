# Troubleshooting and acceptance checks

## Work from the affected client

Record the source namespace or peer, destination, expected result, time and sanitized evidence. Substitute verified identifiers for the variables in the examples. Use only the commands that answer the current question; don't run them as a batch against unknown systems. Check tool availability in the affected image rather than installing tools into a production container. `docker compose exec -T` starts a process inside an existing container: use only a narrowly scoped diagnostic command, not a config change.

| Symptom | Next discriminating check | What it tells you |
| --- | --- | --- |
| Host works; container cannot resolve an upstream name | Compare `getent ahosts "$NAME"` on the host and, if present, `docker compose exec -T "$SERVICE" getent hosts "$NAME"`; inspect resolver setup only if they differ. | Isolates namespace-specific DNS or split-DNS issues from app configuration. Confirm the image actually contains `getent`. |
| A Compose peer name does not resolve | Compare `docker compose ps` and `docker network inspect "$NETWORK"`; test the service name from the caller. | Verifies both are on a common user-defined network and the intended service name or alias exists. |
| Name resolves; TCP connection is refused | Check the destination application's listener, bind address and protocol in its own namespace. Check host mapping only if the caller is outside the Docker network. | A refusal may indicate a missing/wrong listener or an explicit reject. Separate app readiness from NAT. |
| Peer cannot reach a published service | Check `docker compose port "$SERVICE" "$CONTAINER_PORT"`, test the correct daemon-side bind, then try from the intended peer. For UDP, specify `--protocol udp` and use a protocol-level probe. | Finds wrong binding, wrong protocol/port or context, and points to forwarding or upstream controls if local works but the intended peer does not. A UDP send alone is not proof of success. |
| Published service is reachable when it should not be | Inspect effective publications, driver/gateway mode and firewall backend. Verify only the named port from an approved peer. | Confirms exposure, not its cause. Check the forwarded traffic path and both IP families before proposing a fix. |
| VPN changes what is reachable | Compare destination-specific routes, policy rules, Docker IPAM and approved DNS before and after VPN connection. | Separates overlap/misrouting from DNS or egress policy. Do not disable the VPN as a fix. |
| Short requests work, long transfers stall | Check link/path MTU and whether the relevant ICMP errors are reaching the affected endpoints. | Supports or rejects an MTU hypothesis; avoid lowering the MTU blindly. |

For an intended HTTP flow, a bounded `curl --connect-timeout 3 --max-time 5` to the known route can distinguish name-resolution, TCP, TLS and HTTP failures. Keep TLS verification enabled. An HTTP `401`, `403` or `404` can prove that *an* HTTP component replied; it does not prove the intended backend or application operation worked. A timeout does not by itself prove a firewall drop. If packet capture is needed, obtain appropriate authorization, scope it to the interface and flow, bound time/count, and avoid retaining or sharing payloads unnecessarily.

## Acceptance checklist

- **Management:** a fresh approved SSH connection works if the change could affect it; the old session remaining open is not sufficient.
- **Positive path:** the intended client can resolve the intended name and complete the expected TCP/UDP or application request. Verify egress from the affected namespace when required.
- **Negative path:** the same known endpoint is not reachable from an approved test client in a disallowed zone. Confirm the peer is otherwise connected, test each relevant address family, and corroborate the result with effective config or rule evidence. Do not count a failed authentication or an HTTP error as blocked TCP access.
- **Persistence:** desired config is in the authoritative source, and expected behavior survives the relevant restart/recreate in a safe test or approved window. Do not claim reboot persistence without evidence; state if it has only been reviewed from the configuration.
- **Rollback:** state the trigger, restore actions, and rechecks. For Compose, restore the previous files, network/attachments and service definitions as needed, preserving volumes. Validate the restored config before applying it. Do not confuse an application/container restart with reapplying changed Compose metadata.
