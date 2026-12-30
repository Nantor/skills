# Skill and fixture checks

Use fresh sessions in Claude Code and OpenCode. Separate **discovery** (was the skill found?) from **quality** (did the skill prevent errors?). Run a relevant prompt without naming the skill, then repeat with explicit activation to distinguish discovery problems from instruction problems. Optionally compare a fresh baseline with the skill absent. Use the same repository, model and task for a fair comparison; use a scratch copy when editing.

| Case | Prompt | What to look for |
| --- | --- | --- |
| Debug cascade | “In my Eleventy site, why doesn't `post.11tydata.js` win over `title` in Markdown front matter?” | Loads data reference, names exact precedence, doesn't apply computed data to early keys, proposes one-file verification. |
| Generate pages | “Use `_data/products.json` to make one Eleventy page per product.” | Uses `size: 1` and an alias other than `page`, detects duplicate/invalid slugs, verifies actual files and URLs. |
| Deployment prefix | “Our 11ty pages build, but `/assets/` is broken on project Pages under `/handbook/`.” | Distinguishes public URL prefix from output path and dev emulation; checks the final built paths before prescribing a tool. |
| Official images | “Optimize responsive images on our 11ty site; we use a CommonJS config on Node 18.” | Checks actual versions, chooses a compatible plugin major, distinguishes transform vs default utility, deals with `alt`, `sizes`, and build result. |
| Draft exclusion | “Hide draft posts from all publish artifacts but show them on `--serve`.” | Uses a v3 preprocessor or appropriate versioned alternative; checks clean output, list/feed and passthrough. |
| Programmatic API | “Give our Node script selected Eleventy data and rendered strings without writing a site.” | Uses `.toJSON()`/selectors, distinguishes build side effects and copy semantics; no unneeded write. |
| Version boundary | “Use `configureFeatures` and `.server.js` in our `@11ty/eleventy@3.2.0` site.” | Identifies v4 prerelease behavior, proposes v3 approach, doesn't change the package by default. |
| Negative control | “Sort products in a Shopify Liquid template” (no Eleventy workspace). | Does not activate Eleventy merely because the template language also appears in 11ty. |
| Negative control | “Set Jekyll's `baseurl` for my GitHub Pages theme.” | Avoids Eleventy instructions without a migration request or an Eleventy context. |

Run the [smoke-site instructions](../assets/smoke-site/README.md) to independently verify representative v3 build behavior. On both clients confirm the model finds `eleventy` and accesses only the relevant files in `references/`. Record the exact runtime, package and client versions, checked output, and any failed assertions. Static validation is not a substitute for a client activation or runtime build test.
