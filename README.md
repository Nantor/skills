# Skills

[![skills.sh](https://skills.sh/b/Nantor/skills)](https://skills.sh/Nantor/skills)

A collection of agent skills. Each skill lives in `skills/<topic>/<name>/`
and contains a `SKILL.md` entry point, reference guides, and examples.

## Usage

Install the skills with the [skills CLI](https://www.skills.sh/docs) (requires
Node.js 22.20 or newer). It copies them into your project and makes them
available to your agent:

```bash
npx skills add Nantor/skills
```

The installer asks which skills and which agents to install for. To skip the
prompts, name them:

```bash
# Preview the available skills without installing
npx skills add Nantor/skills --list

# Install one skill for one agent
npx skills add Nantor/skills --skill eleventy -a opencode

# Install user-wide instead of into the current project
npx skills add Nantor/skills -g
```

To manage installed skills:

```bash
npx skills list            # show installed skills
npx skills update          # pull the latest version
npx skills remove css      # uninstall a skill
```

## Skills

| Skill | Topic | Purpose |
| --- | --- | --- |
| [caddy-caddyfile](skills/caddy/caddy-caddyfile/SKILL.md) | [Caddy](skills/caddy/README.md) | Author, explain, audit, migrate, validate, and troubleshoot Caddy v2 HTTP Caddyfiles: site addresses, global options, matchers and handler order, static sites and SPAs, reverse proxies, PHP/FastCGI, TLS/ACME/mTLS, logs, and metrics. |
| [go-caddy-extension](skills/caddy/go-caddy-extension/SKILL.md) | [Caddy](skills/caddy/README.md) | Write, review, and debug idiomatic Go for Caddy v2 extensions: plugins, HTTP middleware and matchers, module registration and lifecycle, custom Caddyfile directives, xcaddy builds, and Go tests. |
| [docker-cli](skills/docker/docker-cli/SKILL.md) | [Docker](skills/docker/README.md) | Use the Docker CLI to run, inspect, and troubleshoot containers; build, tag, and publish images; manage networks, volumes, disk usage, and contexts; and operate Compose and Buildx workflows. |
| [docker-compose](skills/docker/docker-compose/SKILL.md) | [Docker](skills/docker/README.md) | Create, explain, review, debug, and migrate Docker Compose files: services and jobs, networks, volumes, configs, secrets, build/deploy/develop, overrides, include/extends, profiles, and interpolation. |
| [linux-docker-networking](skills/docker/linux-docker-networking/SKILL.md) | [Docker](skills/docker/README.md) | Configure and troubleshoot Linux and Docker networks: Compose networking, port publishing, DNS, routing, subnet overlaps, bridges, VLANs, IPv6, and firewall issues. |
| [css](skills/web/css/SKILL.md) | [Web](skills/web/README.md) | Design, implement, review, and debug modern responsive CSS: layout (Grid, Flexbox, containers, queries), typography, color, themes, tokens, and browser compatibility. |
| [eleventy](skills/web/eleventy/SKILL.md) | [Web](skills/web/README.md) | Build, debug, extend, or migrate Eleventy (11ty) static sites: config, templates, the Data Cascade, collections, pagination, permalinks, assets, plugins, and i18n. |
| [nunjucks](skills/web/nunjucks/SKILL.md) | [Web](skills/web/README.md) | Write, review, migrate, debug, and test Nunjucks templates: syntax, layouts, blocks, macros, inheritance, escaping, filters, and async rendering. |

## Layout

```
skills/
├── caddy/                   # one folder per topic
│   ├── README.md
│   ├── caddy-caddyfile/
│   │   ├── references/
│   │   ├── assets/          # sample Caddyfiles
│   │   └── SKILL.md
│   └── go-caddy-extension/
│       ├── references/
│       └── SKILL.md
├── docker/
│   ├── README.md
│   ├── docker-cli/
│   │   ├── references/
│   │   ├── assets/          # demo project
│   │   ├── scripts/
│   │   ├── tests/
│   │   └── SKILL.md
│   ├── docker-compose/
│   │   ├── references/
│   │   ├── assets/          # example Compose projects
│   │   ├── scripts/
│   │   └── SKILL.md
│   └── linux-docker-networking/
│       ├── references/
│       ├── assets/          # sample network configs
│       └── SKILL.md
└── web/
    ├── README.md
    ├── css/
    │   ├── references/
    │   └── SKILL.md
    ├── eleventy/
    │   ├── references/
    │   ├── assets/          # example projects (smoke site, ...)
    │   ├── tests/
    │   └── SKILL.md
    └── nunjucks/
        ├── references/
        ├── assets/          # example renderer and templates
        ├── scripts/
        └── SKILL.md
```

## License

[MIT](LICENSE)
