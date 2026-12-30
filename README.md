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
| [css](skills/web/css/SKILL.md) | [Web](skills/web/README.md) | Design, implement, review, and debug modern responsive CSS: layout (Grid, Flexbox, containers, queries), typography, color, themes, tokens, and browser compatibility. |
| [eleventy](skills/web/eleventy/SKILL.md) | [Web](skills/web/README.md) | Build, debug, extend, or migrate Eleventy (11ty) static sites: config, templates, the Data Cascade, collections, pagination, permalinks, assets, plugins, and i18n. |
| [nunjucks](skills/web/nunjucks/SKILL.md) | [Web](skills/web/README.md) | Write, review, migrate, debug, and test Nunjucks templates: syntax, layouts, blocks, macros, inheritance, escaping, filters, and async rendering. |

## Layout

```
skills/
└── web/                     # one folder per topic
    ├── README.md
    ├── css/
    │   ├── references/
    │   └── SKILL.md
    ├── eleventy/
    │   ├── references/
    │   ├── assets/          # example projects (smoke site, ...)
    │   └── SKILL.md
    └── nunjucks/
        ├── references/
        ├── examples/
        ├── scripts/
        └── SKILL.md
```

## License

[MIT](LICENSE)
