# Elements and media

## Match styling to behavior

| Need | Start with | Check |
| --- | --- | --- |
| Navigate | `<a href="…">` with descriptive text | Keep text links underlined. Style `[aria-current="page"]` for current navigation, `:active` for the moment of activation, and `:target` for a fragment destination. |
| Perform an action | `<button type="button">` or explicit `type="submit"` | Test Enter and Space. Explain disabled actions. Use `aria-pressed` for a toggle with a stable label. |
| Reveal content | `<details><summary>…</summary>…</details>` | Style `details[open]`. For a custom disclosure, synchronize `aria-expanded`, visibility, and keyboard behavior. |
| Choose an option | Native labeled checkbox or radio | Style `:checked` or its label with `:has()`. Keep the control focusable. |
| Express a visual variant | `.panel[data-density="compact"]` | `[data-open]` also matches `data-open="false"`. Test an explicit value or remove the attribute. Keep meaningful content in HTML. |

Avoid nesting controls inside links. For a linked entry with secondary actions, link the title and keep those actions as siblings. Give icon-only buttons a meaningful accessible name. For standalone targets, aim for a comfortable 44 × 44 CSS px or larger, with separation. Check focus rings against surrounding colors, especially on filled buttons.

```css
.tool {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5em;
  min-inline-size: 2.75rem;
  min-block-size: 2.75rem;
  padding: 0.5em 0.875em;
  font: inherit;
  overflow-wrap: break-word;
}
.tool > svg { flex: none; inline-size: 1em; block-size: 1em; }
```

`opacity: 0`, offscreen transforms, and `pointer-events: none` can leave controls in the tab sequence. Use native closed states, `hidden`, or `inert` as appropriate. Check that author `display` rules preserve hidden behavior.

## Form in a page or dialog

Place `.fields` inside `.form-slot`. Keep each label, control, hint, and error in a `.field`. Let the host decide when two columns fit. Put a long address, message, or action row across the grid.

```css
.form-slot { container: form-slot / inline-size; }
.fields, .field { display: grid; grid-template-columns: minmax(0, 1fr); }
.fields { gap: 1.25rem; align-items: start; }
.field { gap: 0.375rem; overflow-wrap: anywhere; }
.field--wide { grid-column: 1 / -1; }
.field > :where(.text-input, select, textarea) {
  box-sizing: border-box;
  min-inline-size: 0;
  inline-size: 100%;
  padding: 0.625em;
  font: inherit;
}
.field:focus-within > label { text-decoration-line: underline; }
.field:has(:user-invalid) > label {
  text-decoration-line: underline;
  text-decoration-style: wavy;
}

@container form-slot (inline-size >= 38rem) {
  .fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
```

Use explicit `for`/`id` pairs. Group related options with `fieldset` and `legend`. Prefer `:user-invalid` to avoid flagging untouched required fields. Provide actionable error text and associate it with the field using `aria-describedby`. Reflect application errors through `aria-invalid` when appropriate. Test after invalid submission and after correction.

## Modal dialog

Use `showModal()` when the rest of the document should become inert. `show()` opens a nonmodal dialog. Give the dialog an accessible title, a visible close action, and a deliberate initial focus target. Keep `display` changes on an inner wrapper or the open state.

```html
<button type="button" id="open-help">Delivery details</button>
<dialog class="help" aria-labelledby="help-title">
  <h2 id="help-title">Delivery details</h2>
  <p>Orders ship on weekdays.</p>
  <form method="dialog"><button type="submit">Close</button></form>
</dialog>
<script>
  const help = document.querySelector('dialog.help');
  document.querySelector('#open-help').addEventListener('click', () => help.showModal());
</script>
```

```css
.help {
  box-sizing: border-box;
  inline-size: min(34rem, 100% - 2rem);
  max-block-size: calc(100dvh - 2rem);
  overflow: auto;
  overflow-wrap: anywhere;
}
.help::backdrop { background: rgb(0 0 0 / 55%); }
```

Test Escape, focus return, background scrolling, and access to the close action on short screens. For nonmodal contextual help, consider a disclosure or a popover with appropriate semantics. Check the exact invoker and dismissal features separately.

## Tables, lists, and print

- Preserve table structure for two-axis comparisons. Include a `caption`, header cells with appropriate `scope`, and explicit row groups. The HTML parser can insert `tbody`, affecting selectors. Use a wrapper for scrolling. Ensure keyboard users can scroll it; give a focusable region an accessible name.
- Let columns size to their content by default. Use `table-layout: fixed` only with a definite table width and a plan for overflow. Cell backgrounds cover row striping. With collapsed borders, `border-spacing` has no effect.

```css
.table-wrap { min-inline-size: 0; overflow-x: auto; }
.data { inline-size: 100%; border-collapse: collapse; }
.data :where(th, td) {
  padding: 0.625em 1em;
  text-align: start;
  vertical-align: top;
  border-block-end: 1px solid currentColor;
}
.data .number { text-align: end; font-variant-numeric: tabular-nums; }

@media print {
  .print-hide { display: none; }
  .table-wrap { overflow: visible; }
  .data :where(th, td) { padding: 0.25em; overflow-wrap: anywhere; }
  .data tr { break-inside: avoid; }
}
```

Check print preview with backgrounds disabled. Remove sticky positioning and height limits for printable content. For public references where the URL is useful, `a[href^="https:"]::after { content: " (" attr(href) ")"; }` can supplement printed text. Exclude private and excessively long URLs.

Use `ol` with `start`, `reversed`, or `li[value]` for meaningful sequences. Use `list-style-type` for presentation. For supplemental numbering, set `counter-reset: section` on the wrapper and `counter-increment: section` on each heading, then `content: counter(section) ". "` on `::before`. `counters(section, ".")` joins nested levels. Keep essential identifiers in markup. For outside markers, make room with the list's `padding-inline-start`; padding on the item only changes the gap between marker and text. Marker styling supports a restricted property set.

## Responsive images and SVG

Use the project's actual assets and image pipeline. Separate resource selection from CSS sizing. For an image spanning the viewport minus two 1rem gutters, capped at 48rem:

```html
<img class="feature-image" src="harbor-768.jpg"
     srcset="harbor-480.jpg 480w, harbor-768.jpg 768w, harbor-1536.jpg 1536w"
     sizes="(min-width: 50rem) 48rem, calc(100vw - 2rem)"
     width="768" height="512" alt="Fishing boats moored along the quay">
```

```css
.feature-image {
  display: block;
  inline-size: min(100%, 48rem);
  block-size: auto;
  margin-inline: auto;
}
```

- Each `w` is the file's actual pixel width. `sizes` estimates the rendered slot before layout; adjust it when gutters, rails, or track counts change. Check `currentSrc`, rendered width, and transfer size on a fresh load. Use `1x`/`2x` for a fixed-size slot. Keep each set visually equivalent.
- For art direction or format alternatives, use `picture` with ordered `source` elements carrying `media` or `type` and `srcset`. Finish with `img` including `src`, dimensions, and `alt`. Reserve the correct aspect ratio per crop. Lazy-load offscreen images; load the primary visible image promptly.
- For a fixed crop, set `aspect-ratio`, leave one dimension automatic, use `object-fit: cover`, and tune `object-position`. Choose `contain` when all detail matters. Use CSS backgrounds and `image-set()` for decorative assets.
- For themeable inline SVG preserve `viewBox`, size the outer SVG, and use `fill="currentColor"` for solid icons or `fill="none" stroke="currentColor"` for outlines. A path's explicit fill overrides inherited paint. Keep essential geometry in markup. CSS on the host page cannot select paths inside an external `img`.
- Hide decorative icons from assistive technology when adjacent text supplies the label. Give an informative SVG an accessible name and complex charts a text or table equivalent. A missing icon should leave an understandable action. Provide raster alternatives only for targets that need them.

Sources: [Dialog](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog), [Validation](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:user-invalid), [Counters](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/counter-reset), [Picture](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture), [SVG fill](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/fill).
