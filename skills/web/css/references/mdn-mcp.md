# MDN lookup tools

MDN runs an experimental MCP server with three read-only tools: `search`, `get-doc`, and `get-compat`. Use them when they are connected in the current session. They return the same MDN content as the website, so the browser support policy is unchanged. Tool names may carry a server prefix chosen by the harness. A harness can also have its own `search` tool; confirm that `get-doc` and `get-compat` sit beside it before treating it as MDN's.

## Lookup order

1. **`search`** with feature keywords, for example `subgrid` or `container style queries`. Leave out words such as "browser compatibility". Each result gives a `path` and often a `compat-key`. Searching for a specific value can return its own key, for example `css.properties.grid-template-columns.subgrid`.
2. **`get-doc`** with the `path` or a full MDN URL. The page starts with its `compat-key` and one of these lines:

   | First line | Meaning for required styles |
   | --- | --- |
   | `**Baseline Widely available**` | Usable |
   | `**Baseline Widely available \***` | Usable in general; check the exact value or syntax in step 3 |
   | `**Baseline <year> Newly available**` | Enhancement only |
   | `**Limited availability**` | Enhancement only |

   The Markdown page has no compatibility table. A page can exceed 30,000 characters. When the harness can script tool calls, return only the status lines and the section needed.
3. **`get-compat`** only for an asterisk or a specific value, syntax, or context. Take the key from `search` or `get-doc`. A guessed key returns an error.

MDN stores the queries it receives. Send web platform terms only. Keep project names, code, and user data out of queries.

## Read compatibility data

A feature key returns its own `__compat` entry plus every sub-feature. This can be very large; `css.properties.position-area` returned about 190,000 characters. The other top-level keys are sub-feature names. Append one to the key to request it alone:

```text
css.properties.container-type              → all values
css.properties.container-type.inline-size  → one value
css.at-rules.container.style_queries_for_custom_properties
```

When tool calls can be scripted, reduce the response before reading it:

```js
const baselineBrowsers = ['chrome', 'chrome_android', 'edge', 'firefox', 'firefox_android', 'safari', 'safari_ios'];

function summarize(compatJson) {
  const data = JSON.parse(compatJson);
  return {
    subfeatures: Object.keys(data).filter((key) => key !== '__compat'),
    support: Object.fromEntries(baselineBrowsers.map((browser) => [browser, data.__compat.support[browser]])),
  };
}
```

Each browser has a list of entries. Read these fields:

| Field | Meaning |
| --- | --- |
| `version_added` | First supporting version; `false` means unsupported |
| `release_date` | Release date of that version |
| `version_removed`, `version_last` | Support ended |
| `alternative_name`, `prefix` | Supported under another name only |
| `flags` | Disabled unless the user enables a preference |
| `partial_implementation` | Incomplete behavior |
| `notes` | Caveats; may describe different behavior |

The data has no Baseline field, so a sub-feature has no badge of its own. A plain entry has a version in `version_added` and none of `prefix`, `alternative_name`, `flags`, `partial_implementation`, `version_removed`, or `version_last`. `notes` and `impl_url` alone do not disqualify an entry; read the notes for behavior differences. Treat a sub-feature as Widely available only when every browser in `baselineBrowsers` has a plain entry and the latest `release_date` among those entries is at least 30 months old. Otherwise treat it as an enhancement. This estimates the badge from release dates. When the result is close, choose the stricter reading and say so. For embedded browser targets, also read `webview_android` and `webview_ios`.

## Without the tools

If the tools are missing, a call fails, or the server has been withdrawn, fetch the page on `developer.mozilla.org` and read the Baseline badge and the browser compatibility table there. Do not add or configure the server as a side effect of a CSS task. If the user asks for it, give them the setup below.

## Setup

The server is a remote Streamable HTTP endpoint and needs no sign-in. The header opts out of MDN's first-party analytics.

```text
URL:    https://mcp.mdn.mozilla.net/
Header: X-Moz-1st-Party-Data-Opt-Out: 1
```

OpenCode, for all projects:

```bash
opencode mcp add mdn --global --url https://mcp.mdn.mozilla.net/ --header 'X-Moz-1st-Party-Data-Opt-Out=1'
```

The same entry in `opencode.json` or `opencode.jsonc`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "mdn": {
        "type": "remote",
        "url": "https://mcp.mdn.mozilla.net/",
        "headers": { "X-Moz-1st-Party-Data-Opt-Out": "1" }
      }
    }
  }
}
```

In another harness, add a remote HTTP server with the same URL and header using its own MCP configuration. MDN's [server page](https://developer.mozilla.org/en-US/mcp) lists the privacy notice and terms of use, and notes that the server may be withdrawn at any time.
