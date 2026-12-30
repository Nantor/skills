# Debugging and enhancements

## Trace a failure

These steps assume browser DevTools. Without them, follow the same order through the source and the built CSS: confirm the rule ships and matches, find what overrides it, then work out the sizes by hand. Say which steps were reasoned and not observed.

1. Capture the failing width, host dimensions, zoom, content, interaction, and expected behavior. Compare with a working case. Force the relevant pseudo-class in DevTools.
2. **Missing rule:** inspect the rendered DOM, generated classes, stylesheet request and MIME type, build output, media conditions, and eligible query container. Relative `url()` paths in external CSS resolve against the stylesheet. Check parser errors and unsupported selector branches.
3. **Overridden rule:** expand the property in Computed. Trace inline declarations, layers, shorthands that reset longhands, and runtime style injection. The order of class names in HTML has no bearing on source order. Active transitions can temporarily outrank important declarations; keyframe animations outrank normal declarations.
4. **Winning rule, wrong result:** inspect substituted custom properties, the containing block, automatic minimum sizes, and the actual space available after padding and gaps. Toggle one constraint at a time. A temporary `outline` reveals boundaries without moving them; a translucent background with `background-clip: content-box` exposes padding.
5. **Overlap or clipping:** compare the nearest competing stacking contexts. Inspect positioned ancestors with `z-index`, transforms, filters, opacity below 1, and isolation. A child cannot escape its parent's stacking context with a larger number. Check clipping separately. A transformed ancestor can also change the containing block for fixed descendants.
6. **Still unclear:** reduce to the smallest failing markup and styles, keeping the original host width. Reintroduce global rules and ancestors in groups until the problem returns. Apply the fix to authored code and retest both cases.

For horizontal overflow, select the affected element in a browser inspector that exposes `$0`, then run this in its console. Look for where the widths first diverge. Intentional scroll regions also appear here.

```js
{
  const rows = [];
  for (let el = $0; el; el = el.parentElement) {
    const style = getComputedStyle(el);
    rows.push({ element: el, display: style.display, min: style.minInlineSize,
      width: el.clientWidth, content: el.scrollWidth, overflow: style.overflowX });
  }
  console.table(rows);
}
```

For a vertical scroller compare `clientHeight`, `scrollHeight`, `minBlockSize`, and `overflowY`. Check `getBoundingClientRect()` for transformed bounds. Remove temporary debugging styles and logs.

## Motion and performance

- Define the resting and final states first. Use a transition for a reversible state change, `@keyframes` for a sequence. Reuse project duration and easing tokens. Start around 120–180ms for short feedback and adjust after testing interrupted and rapid interactions.
- Add nonessential motion under `prefers-reduced-motion: no-preference`. Never make visibility, focus restoration, or completing an action depend solely on an animation event. Provide a static loading status even when the animated indicator is disabled.
- Prefer `transform` and `opacity` for visual movement. Transforms leave the original space in flow. A collapsing section that moves siblings needs a real layout change. Avoid arbitrary `max-height` caps that clip expanded text. Check transform order and origin when multiple effects combine.
- Record the interaction in browser performance tools. Separate style recalculation, layout, paint, and compositing. Inspect layout shifts, paint flashing, dropped frames, and layer count. Blur, shadow, gradient movement, and font-axis changes can be expensive. Compositing is an optimization the browser chooses. Apply `will-change` only for a measured issue and release it afterward.

## Optional enhancements

Recheck the linked MDN pages for the exact syntax and project targets before use. The following patterns keep their base behavior independent of the enhancement.

### Position a hint near its trigger

Keep the hint in normal flow by default. Establish the semantic relationship in markup, for example an input's `aria-describedby` referencing the hint's `id`. For a single trigger and short, noninteractive hint in a region with spare space:

```css
.hint { max-inline-size: min(100%, 24rem); overflow-wrap: anywhere; }

@supports (anchor-name: --help) and (position-anchor: --help) and
          (position-area: block-end) and (position-try-fallbacks: flip-block) {
  .hint-trigger { anchor-name: --help; }
  .hint {
    position: absolute;
    position-anchor: --help;
    position-area: block-end;
    position-try-fallbacks: flip-block;
  }
}
```

Use unique anchor names for repeated instances or verify support for scoping. Test scroll, zoom, corners, clipping, RTL, and the case where neither placement fits. Keep essential instructions in flow if they might be obscured. Check `anchor()` for individual insets, `anchor-size()` for sizing, and `@position-try` for alternate sizes independently.

### Transition a view change

For an existing same-document interaction, call the update exactly once. Unsupported browsers need an explicit path. Keep the DOM update short and let the existing application manage focus. A skipped transition rejects `ready`, for example when a second one starts first, and a failed update also rejects `finished`. Handle both so only the returned promise reports the failure.

```js
function changeView(update) {
  if (typeof document.startViewTransition !== 'function' ||
      !matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    return Promise.resolve().then(update);
  }
  const transition = document.startViewTransition(update);
  transition.ready.catch(() => {});
  transition.finished.catch(() => {});
  return transition.updateCallbackDone;
}
```

The default transition crossfades the root. To animate a shared element, give the old and new counterparts the same `view-transition-name`, unique within each rendered state. Cross-document transitions require separate support and opt-in on both eligible same-origin pages. Preserve ordinary links and skip optional navigation motion for reduced motion.

### Typed properties and worklets

For interpolation of a custom angle, `@property --dial-angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }` supplies a type and default. Set `--dial-angle: 0deg` on the component too. Verify discrete updates and ordinary inheritance remain safe when registration is ignored. Prefer transitioning `transform` directly for simple rotation.

Check Houdini APIs separately. Use standard CSS properties for essential styling, Grid or Flexbox for layout, and a solid color, gradient, or SVG for decorative artwork. If a paint worklet is requested, feature-detect it and activate its background only after successful registration. Keep the fallback on load failure. For Typed OM, keep ordinary CSSOM access available.

MDN: [Computed style](https://developer.mozilla.org/en-US/docs/Web/API/Window/getComputedStyle) · [will-change](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/will-change) · [Anchor positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/position-anchor) · [Fallback positions](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/position-try-fallbacks) · [Same-document transitions](https://developer.mozilla.org/en-US/docs/Web/API/Document/startViewTransition) · [Cross-document transitions](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@view-transition) · [@property](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@property) · [CSS Painting API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Painting_API)
