# Layout patterns

Use the project's existing box sizing and spacing tokens. These examples assume `border-box`. Each snippet is independent.

## Account for the box and its surroundings

- With `box-sizing: border-box`, the specified size includes padding and borders. Margins remain outside. For a new site, include pseudo-elements in the sizing rule. Reserve a transparent border before changing its color on interaction to avoid a size jump.
- Put internal space on the component with padding, sibling space on the parent with `gap` or a flow rule, and external placement on the surrounding layout. Padding on the actual control enlarges its clickable area.
- Adjacent block margins can collapse in normal flow, including through a parent with no separating content, border, or padding. Use `display: flow-root` to contain child margins and floats, or Grid/Flexbox with `gap` for a sequence. `flow-root` alone still permits sibling margins inside it to collapse.
- `overflow-wrap: anywhere` lets a long token break and also lowers the element's min-content size, so a flex or grid child can shrink below its longest word. Use it on items that must shrink. In shrink-to-fit contexts such as auto tracks, table cells, and non-wrapping flex rows, that smaller minimum can squeeze text to a few characters per line. Use `overflow-wrap: break-word` when the element should keep its longest word as a minimum and break only on overflow.
- Center inline content with `text-align: center`, a bounded block with `margin-inline: auto`, and a single child on both axes with `display: grid; place-items: center`. Give the parent extra block space if vertical centering should be visible.
- Use `rem` for shared scales, `em` for control padding tied to local text, `ch` for approximate measure, `%` for relative sizing, and `fr` for remaining track space. `min-content` exposes the smallest intrinsic size, `max-content` the unwrapped ideal, and `fit-content` bounds the result by available space subject to intrinsic minimums.
- Use `calc(100% - 2rem)` for mixed units; include whitespace around `+` and `-`. For fluid values, derive the slope from two design sizes. From 1rem at 20rem wide to 2rem at 70rem, the slope is `1 / 50`, giving `clamp(1rem, 0.6rem + 2vw, 2rem)`. For component-relative sizing, `cqi` uses the nearest eligible inline-size container; without one it falls back to the small viewport unit for that axis.

## Page shell with a footer in flow

Use this for direct header, main, aside, and footer children in reading order. Only the middle region splits. On a short page the main row fills the spare space; on a long page the footer follows the content.

```css
.shell {
  display: grid;
  min-block-size: 100svh;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr auto auto;
  grid-template-areas: "head" "main" "rail" "foot";
  gap: 1.5rem;
}
.shell > header { grid-area: head; }
.shell > main   { grid-area: main; }
.shell > aside  { grid-area: rail; }
.shell > footer { grid-area: foot; }

@media (width >= 60rem) {
  .shell {
    grid-template-columns: minmax(0, 1fr) 18rem;
    grid-template-rows: auto 1fr auto;
    grid-template-areas: "head head" "main rail" "foot foot";
  }
}
```

Choose `svh` for a stable height with browser controls visible, `dvh` when the layout should resize as controls move. Test mobile keyboards separately. For a reusable shell inside a split view, query the host width instead. Tune the threshold to the main content minimum plus rail, gap, and gutters.

Grid areas must form rectangles. Unexpected rows or columns often come from an item placed beyond the explicit grid. Inspect implicit tracks and use `grid-auto-rows` when they need a shared sizing rule. `grid-column: 1 / -1` spans the explicit columns. Avoid `grid-auto-flow: dense` for ordered content: backfilling gaps can disconnect visual order from focus order.

## Page frame and reading width

Let the section own its full-width background. Place a centered wrapper inside it and constrain prose separately. This lets images and collections use more space than the text without viewport-width breakout calculations.

```css
.frame {
  --gutter: clamp(1rem, 4vw, 3rem);
  max-inline-size: 76rem;
  margin-inline: auto;
  padding-inline: var(--gutter);
}

.prose {
  max-inline-size: 65ch;
  margin-inline: auto;
  overflow-wrap: anywhere;
}

.prose > * { margin-block: 0; }
.prose > * + * { margin-block-start: 1em; }
.prose > h2:not(:first-child) { margin-block-start: 2em; }
.prose :where(img, video) {
  display: block;
  max-inline-size: 100%;
  block-size: auto;
}
```

Tune the measure with the actual font. Provide intrinsic image dimensions in HTML to reserve space. Use `aspect-ratio` and `object-fit: cover` only when cropping is acceptable.

## Named lines for full-width media

When a single stream mixes prose and full-width figures, give each width a pair of named lines. The outer tracks absorb extra space. The inner track stays within the available width minus two gutters.

```css
.article {
  --edge: min(5%, 2rem);
  display: grid;
  grid-template-columns:
    [full-start] minmax(var(--edge), 1fr)
    [copy-start] min(65ch, 100% - 2 * var(--edge))
    [copy-end] minmax(var(--edge), 1fr) [full-end];
}
.article > * { grid-column: copy; min-inline-size: 0; }
.article > .panorama { grid-column: full; margin-inline: 0; }
```

Grid aligns the tracks as a group with `place-content`, all items within their cells with `place-items`, and one item with `place-self`. The first value addresses the block axis and the second the inline axis. For an overlay, assign both children to `grid-area: 1 / 1` and align the foreground with `place-self`. Both can contribute to sizing. Keep text readable over every image crop.

## A wrapping toolbar

Give the heading a preferred width and let the actions move to the next line as a group. Allow the group itself to wrap for large text.

```css
.toolbar,
.toolbar__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.toolbar__title {
  flex: 1 1 18rem;
  margin: 0;
  overflow-wrap: anywhere;
}

.toolbar__actions { margin-inline-start: auto; }
```

Use `flex: 1 1 0` for siblings sharing spare space equally, subject to minimum sizes. Use `flex: 0 0 auto` for something that must retain its size, such as an icon. Check whether a long button label can wrap.

`flex-basis` supplies the starting main size. Grow factors divide positive free space; shrink factors are scaled by the flex base sizes when space is short. Auto margins absorb spare space before `justify-content`. `align-items` aligns items across the line; `align-content` distributes multiple lines when the cross axis has extra space. A column changes the main axis, so check `flex-direction` before choosing alignment.

## A collection with aligned actions

```css
.collection {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  gap: 1.25rem;
}

.entry {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  overflow-wrap: anywhere;
}

.entry__actions { margin-block-start: auto; }
```

Choose the minimum based on real content. `min(100%, 17rem)` lets the track fit a narrower host. `auto-fit` collapses empty tracks; `auto-fill` keeps them when a sparse collection should retain column widths. The auto margin aligns actions within each grid row.

If titles, descriptions, and actions all need common row boundaries, replace the flex rules with the following. Each entry must have three direct children in that order. Give optional content an explicit row if a missing child would shift the others.

```css
.entry {
  display: grid;
  grid-row: span 3;
  grid-template-rows: subgrid;
  row-gap: 0.75rem;
  overflow-wrap: anywhere;
}
```

A subgrid inherits the parent's gap. The `row-gap` keeps the spacing inside each entry tighter than the spacing between entries.

## A component that adapts to its host

```html
<div class="story-slot">
  <article class="story">
    <img src="coast.jpg" width="800" height="600" alt="Waves below a cliff">
    <div><h2>Coastal walks</h2><p>Routes from the harbor.</p></div>
  </article>
</div>
```

```css
.story-slot { container-type: inline-size; }
.story { display: grid; gap: 1rem; overflow-wrap: anywhere; }
.story > img { inline-size: 100%; block-size: auto; }

@container (inline-size >= 34rem) {
  .story {
    grid-template-columns: 12rem minmax(0, 1fr);
    align-items: start;
  }
}
```

The threshold budgets 12rem for the image, 1rem for the gap, and 21rem for copy. Query an ancestor whose width comes from its surroundings. Inline-size containment changes intrinsic sizing, so check shrink-to-fit hosts. Name the container when another query container may intervene. The stacked base also works if the query is ignored.

## Adapt beyond viewport width

- Check for `<meta name="viewport" content="width=device-width, initial-scale=1">`. Preserve zoom. Avoid device identifiers and deprecated `device-width` queries. `orientation` describes viewport proportions.
- Write the narrow layout first. Use `@media (width >= 48rem)` for a change that persists, or `(36rem <= width < 48rem)` for an isolated range. Combine required conditions with `and`; commas separate alternatives. A query adds no selector specificity.
- Consider height for sticky navigation. Enable it only when it leaves enough room for content. Set `scroll-padding-block-start` on the scrolling element or `scroll-margin-block-start` on destinations to clear the header. For edge-to-edge layouts use `padding-bottom: max(1rem, env(safe-area-inset-bottom, 0px))` where needed.
- For a nested component, `container: results / inline-size` pairs with `@container results (inline-size >= 36rem)`. Use `size` only if both axes have an independent size. A nested container can change which ancestor supplies `cqi` even inside a named query.
- Use `@media (hover: hover) and (pointer: fine)` for optional pointer feedback. `any-pointer: coarse` can match on hybrid devices. Keep the base operable with keyboard and touch. Use `matchMedia()` with a `change` listener only if behavior must follow a preference outside CSS.

## Diagnose sizing failures

| Symptom | Inspect and correct |
| --- | --- |
| Main column pushes a sidebar off screen | Check automatic minimums. Try `grid-template-columns: minmax(0, 1fr) 18rem` above the point where both fit. Stack below it. |
| Flex child refuses to shrink | Apply `min-inline-size: 0` to the constrained item and give its content a wrapping or scrolling policy. For a vertical flex scroller, check `min-block-size: 0` and the ancestor height constraint. |
| Unexpected page scrollbar | Inspect the first oversized descendant, `100vw`, padding, intrinsic media sizes, and unbroken tokens. Avoid hiding overflow on the page. |
| Sticky header does not stick | Check its inset, nearest scrolling ancestor, available travel, and grid or flex stretching. |
| Overlay trapped behind another region | Trace ancestor stacking contexts, transforms, containment, and clipping before raising `z-index`. |

Sources: [Flexbox](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout), [Grid](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout), [Subgrid](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid), [Container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@container).
