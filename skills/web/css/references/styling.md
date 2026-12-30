# Styling and states

## Establish visual hierarchy

- Start with the content users need first. Use alignment, type size, weight, and spacing to show relationships. Keep related items closer together than separate groups. Reserve prominent color for the primary action or meaningful state.
- Reuse the site's typeface, rhythm, and recognizable details. Add a border, surface, or shadow when it communicates a boundary or elevation. A repeated list can often share one surface with simple dividers.
- Use relative font sizes and unitless line heights. For fluid headings, combine a relative minimum and maximum with a preferred size that includes `rem`, for example `font-size: clamp(1.75rem, 1.25rem + 2vw, 3rem)`. Verify text enlargement and wrapping with actual titles. Leave body copy comfortable at the user's default size.

## Keep overrides predictable

Follow the existing architecture. BEM names a block, its elements, and variants (`.menu__item`, `.menu--compact`). ITCSS orders styles from broad defaults to narrow overrides. CUBE separates composition, utilities, blocks, and exceptions. These address different decisions. For a new project, let layout classes place children, component classes own appearance, and explicit attributes or modifiers describe variants. Local scoping in CSS Modules still allows inheritance.

Inspect matching conditions, origin and importance, layers, specificity, scope proximity, and source order. Check inheritance and custom property values on the actual element. A declaration on a child wins over an inherited value even when the parent's selector is more specific.

For a new layered stylesheet, declare the order once at the entry point:

```css
@layer reset, base, layout, components, utilities;

@layer components {
  .notice { padding: var(--space-panel, 1rem); }
  .notice :where(h2, p) { margin-block: 0; }
  .notice > * + * { margin-block-start: 0.75rem; }
}
```

Normal unlayered author rules outrank normal layered author rules. Important declarations reverse layer priority. Check existing styles before introducing a layer. `:where()` contributes zero specificity; `:is()`, `:has()`, and `:not()` take the specificity of their most specific argument. Keep relational selectors local, for example `.field:has(input:focus-visible)`.

Compare specificity as three columns: IDs, classes/attributes/pseudo-classes, then types/pseudo-elements. Compare left to right without carrying. `.nav a:hover` has `(0,2,1)` and loses to `.nav .link:hover` at `(0,3,0)` within the same layer and origin. Check inline styles separately. If vendor styles are imported, establish their layer at the entry point before component rules. `revert-layer` can expose an earlier layer's value for one property.

The first appearance of a layer fixes its position. `@import url("vendor.css") layer(base.vendor);` can follow the layer order statement before any style blocks. Normal declarations directly in `base` outrank its nested layers. Layers govern priority; selectors still match across components. When migrating, compare a representative page after each move. Browsers without layer support discard entire layer blocks.

## Styles inside framework components

Find where the declaration is authored: a stylesheet, a scoped block in a component file, a class list in markup, or a style object. Change it there in the project's existing idiom. Leave generated class names and build output alone. Check the rendered markup for the generated selector before concluding that a rule is missing.

| Approach | Constraint |
| --- | --- |
| Scoped component styles | The build rewrites selectors to match this component's own template. Reaching a child component's internals or injected HTML needs the framework's documented escape hatch, such as `:deep()` in Vue or `:global()` in Svelte and Astro. Prefer a prop, class, or custom property on the child. |
| CSS Modules | Class names are hashed per file. Reference them through the imported object. Bare type selectors stay global. |
| Utility classes | Edit the class list and use the configured scale before arbitrary values. Class order in markup has no effect, so resolve two conflicting utilities by removing one. Write class names as complete strings so the build can find them. |
| Style props and runtime CSS-in-JS | Inline styles outrank normal stylesheet declarations and cannot express pseudo-classes or queries. Set a custom property inline for a dynamic value and consume it from a static rule. Runtime libraries inject generated rules, so source order follows injection order. |
| Shadow DOM | Outer selectors stop at the shadow boundary. Style through inherited properties, custom properties, and exposed `::part()` names. |

## Choose selectors deliberately

| Intent | Example and constraint |
| --- | --- |
| Limit reach | `.menu > li` targets direct children. `.menu li` reaches nested menus as well. |
| Space consecutive elements | `h2 + p` targets the immediately following paragraph. `h2 ~ p` targets all later sibling paragraphs. |
| Group alternatives | `.copy :where(h2, h3)` keeps only `.copy`'s weight. Both `:where()` and `:is()` ignore invalid branches; ordinary selector lists can lose the entire rule. |
| React to structure | `.entry:has(> img)` handles an optional image. Avoid unbounded searches and nested `:has()`. |
| Count siblings | `li:nth-child(odd)` counts all element siblings. `li:nth-of-type(odd)` counts only `li` siblings. Neither excludes hidden siblings automatically. |
| Nest a state | Within `.link`, `&:hover` matches the link itself; `& :hover` matches hovered descendants. Native nesting cannot concatenate `&__icon`. A mixed parent list takes its strongest specificity like `:is()`. |
| Match language or direction | Set `lang` and `dir` in HTML. Use `:lang(ja)` for language-specific type choices and `:dir(rtl)` for directional details that logical properties cannot express. |

## Token scope and computed values

Separate palette and scale values from roles, then expose only the component overrides callers need. Resolve defaults at the point of use so nested themes work:

```css
.callout {
  border-inline-start: 0.25rem solid var(--callout-edge, var(--accent));
  padding: var(--callout-space, 1rem);
}
.callout[data-tone="warning"] { --callout-edge: var(--warning); }
```

Define `--warning` in each theme. Unregistered custom properties inherit, including into nested instances. An alias computed on `:root` can retain the root value after a descendant changes the underlying token. Inspect the value where the alias is defined. `var(--space, 1rem)` handles a missing variable; a defined `--space: red` still makes `padding` invalid at computed-value time. A previous padding declaration will not rescue it. Avoid cycles. Custom properties cannot supply a media query threshold.

Custom property names are case-sensitive. For unitless input use `calc(var(--count) * 1rem)`; `var(--count)rem` cannot form a dimension. Keep numeric font weights unitless, including in `clamp()`. Use build-time variables for generated constants and CSS properties for values that change by context. Inherited custom properties can reach shadow trees through the host. Document public tokens, valid values, fallback behavior, states, and variants beside shared components. Check consumers before renaming or removing a token.

## Variable fonts

Inspect the actual file's axes, supported ranges, language coverage, and license. For an existing variable WOFF2 asset with weights 300–800:

```css
@font-face {
  font-family: "Site Sans";
  src: url("/fonts/site-sans.woff2") format("woff2");
  font-weight: 300 800;
  font-display: swap;
}
.headline {
  font-family: "Site Sans", system-ui, sans-serif;
  font-weight: 650;
  font-optical-sizing: auto;
  line-height: 1.15;
}
```

Use the font's actual path. Provide a separate italic face if required. Prefer `font-weight`, `font-style`, and automatic optical sizing for registered axes. Use `font-variation-settings` for supported custom axes; each declaration replaces the full list. Compare initial fallback and loaded text for line breaks, clipped accents, and layout shifts. Measure the file cost against the static faces actually needed.

## Theme by role

Define reusable decisions at the theme boundary. Keep one-off measurements local. This example assumes the site supports automatic light and dark themes with an optional explicit choice on the root element.

```css
:root {
  color-scheme: light dark;
  --surface: light-dark(#fff, #131923);
  --ink: light-dark(#172133, #edf2fb);
  --accent: light-dark(#164bb0, #a8caff);
  --warning: light-dark(#92400e, #ffce80);
}
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"]  { color-scheme: dark; }

body { background: var(--surface); color: var(--ink); }
a { color: var(--accent); text-underline-offset: 0.18em; }
```

Remove `data-theme` to follow the system. `color-scheme` also informs native controls. Check actual foreground/background combinations, including hover, focus, disabled, and selected states. Aim for at least 4.5:1 for normal text and 3:1 for large text and essential UI boundaries. Measure derived colors too; `oklch()` and `color-mix()` do not guarantee contrast.

[light-dark()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/light-dark) uses the element's active scheme. Check image arguments separately. For older targets, provide light tokens and override them under `@media (prefers-color-scheme: dark)` with explicit user choices taking precedence. If persisting a choice, apply it before first paint using the project's existing mechanism. Check icons, shadows, charts, native inputs, and photos individually. Forced colors can remove gradients and shadows; retain real borders and outlines where needed.

For a palette, tune lightness, chroma, and hue independently in OKLCH. Check gamut clipping on the target displays. Mix with the local surface for a tinted background; mixing with transparent changes the result depending on what sits behind it. Keep a solid background beneath gradients. Use linear gradients for a directional change, radial for a localized highlight, and conic for angular segments. Supply text equivalents for data. Check contrast throughout the gradient, including intermediate stops.

```css
.highlight {
  background-color: var(--surface);
  background-image: linear-gradient(120deg,
    color-mix(in oklch, var(--accent) 12%, var(--surface)),
    var(--surface));
  color: var(--ink);
}
```

## Make states perceivable

Use links for navigation and buttons for actions. Style native states or existing semantic attributes such as `[aria-expanded="true"]`. Ensure the behavior updates the attribute. Pair color with text, shape, or an icon for errors and selection. Preserve a visible keyboard focus indicator and check it against adjacent surfaces.

```css
.action:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: 3px;
}

.action[aria-expanded="true"] .chevron {
  transform: rotate(180deg);
}

@media (prefers-reduced-motion: no-preference) {
  .action .chevron { transition: transform 160ms ease-out; }
}
```

The expanded state remains visible with motion disabled. Limit transitions to specific properties. Keep essential actions accessible without hover. Check forced colors and ensure overflow clipping does not cut off outlines.

MDN: [Cascade layers](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@layer) · [Fluid sizing](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/clamp) · [Variable axes](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-variation-settings) · [Color schemes](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/color-scheme) · [OKLCH](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklch) · [Color mixing](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/color-mix) · [Focus](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:focus-visible) · [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)
