# Jobs: run-to-completion workloads

Use `jobs` for independently triggered finite tasks. To run work **before** a service starts, use a service `pre_start` step where supported, or a one-shot service with `depends_on.condition: service_completed_successfully`. The deploy modes `replicated-job` and `global-job` are different from top-level `jobs`.

Jobs share names with services: do not reuse a name across the two maps. They use [shared container fields](https://docs.docker.com/reference/compose-file/container-spec/) and [shared workload fields](https://docs.docker.com/reference/compose-file/workload-spec/), not the service-only fields. A job can extend another job and depend on services or other jobs. A service cannot depend on a job. Docker Engine does not evaluate `depends_on` when firing a scheduled job.

| Key under `jobs.<name>` | Shape and behavior in Docker's implementation |
| --- | --- |
| `triggers` | Required mapping with `manual` or `schedule`. |
| `triggers.manual` | Boolean. `true` for manual-only. For a scheduled job, omit it to allow manual runs or set `false` to forbid them. Explicit `true` with a schedule is rejected. |
| `triggers.schedule` | List containing a quoted cron string or a long-form entry. Docker supports one entry per job, checked at registration. |
| `triggers.schedule[].cron` | Required five fields: minute, hour, day of month, month, day of week. Docker accepts 0 or 7 for Sunday, numeric lists, ranges and steps. Names and shortcuts such as `@daily` are unsupported. If day-of-month and day-of-week are both restricted, either can match. |
| `triggers.schedule[].timezone` | IANA timezone. Default: UTC in Docker Engine. Set it explicitly for a local schedule. |
| `triggers.schedule[].concurrency` | `forbid` (default: skip overlapping fire), or `queue` (start one run after the current run finishes). |
| `triggers.schedule[].missed_fires` | `one` (default: one catch-up run), or `skip`. |

**Compatibility:** scheduled jobs are experimental. Docker documents Compose 5.8.0+, Engine 29.10.0+ and the enabled jobs extension. Without the extension, bringing up a project with schedules is rejected. A manual run may fall back to a one-off service with a warning and no retained Engine job record. The upstream specification differs on multiple schedules, explicit combinations of triggers and the default timezone. Confirm behavior for your CLI and backend. Do not enable Engine features or register jobs merely to validate a file.

```yaml
jobs:
  report:
    image: alpine:3.21
    command: ["echo", "report complete"]
    triggers:
      manual: false
      schedule:
        - cron: "0 6 * * 1-5"
          timezone: Europe/Berlin
          concurrency: forbid
          missed_fires: skip
```

Sources: [Jobs reference](https://docs.docker.com/reference/compose-file/jobs/), [Docker jobs walkthrough](https://docs.docker.com/compose/how-tos/jobs/), [pinned upstream jobs specification](https://github.com/compose-spec/compose-spec/blob/2109aa20513b6aa60c40c994b7b1496911734187/jobs.md).
