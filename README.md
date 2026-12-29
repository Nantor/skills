# Skills

A collection of agent skills. Each skill lives in `.agents/skills/<name>/`
and contains a `SKILL.md` entry point, reference guides, and examples.

## Skills

| Skill | Topic | Purpose |
| --- | --- | --- |
| [css](.agents/skills/css/SKILL.md) | Web | Design, implement, review, and debug modern responsive CSS: layout (Grid, Flexbox, containers, queries), typography, color, themes, tokens, and browser compatibility. |
| [eleventy](.agents/skills/eleventy/SKILL.md) | Web | Build, debug, extend, or migrate Eleventy (11ty) static sites: config, templates, the Data Cascade, collections, pagination, permalinks, assets, plugins, and i18n. |
| [nunjucks](.agents/skills/nunjucks/SKILL.md) | Web | Write, review, migrate, debug, and test Nunjucks templates: syntax, layouts, blocks, macros, inheritance, escaping, filters, and async rendering. |

## Layout

```
.agents/skills/
├── css/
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
