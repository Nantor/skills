# Eleventy smoke site

This is an optional fixture, not a project installer. Copy this **entire `smoke-site/` directory** to a new scratch location. Open a terminal there, use Node 22.15+ (or a newer supported LTS), and review the config and scripts. Your first npm install needs access to your approved package registry. The build itself uses local fixture data. Core is pinned; the sample doesn't bundle an npm lockfile or dependencies.

```bash
npm install
npm test
npm run build -- --output=_site-prefix --pathprefix=/preview/
node verify.mjs _site-prefix /preview/
```

The checks expect a homepage with dated posts in descending order, inherited directory data and computed metadata on the first post, two paginated detail pages, a CSS asset, a layout/include, a virtual page, a static JSON endpoint, a generated HTML marker which is absent from the JSON endpoint, and no draft output or draft listing entry. The prefix test checks link URLs without expecting files to move under a `preview` directory.

To check preview mode separately, run `npm run dev`. `src/posts/draft.md` is intentionally built into the normal `_site` output for local preview only; don't publish it. Verify changes to a post trigger a rebuild. `npm test` builds into `_site-smoke`; the prefix example writes `_site-prefix`. Use a new scratch copy or previously unused output directory if a previous artifact could affect an assertion. `node verify.mjs path/to/new-output /` points the checker at an alternate full-build output. No command here automatically deletes existing files.

Use the [evaluation prompts](../../references/evaluation.md) to evaluate the agent separately from this runtime check.
