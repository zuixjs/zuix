# zuix.js roadmap

## 1.2.9: conditional visibility

The new `@show-if` handler complements `@hide-if` and preserves layout space.

## 1.3.0 candidate: branchless @if

In a generated Breakout widget, both full-size end screens used `@if="gameOver()"` or
`@if="victory()"` without branches. Both stayed visible at score zero and intercepted
Start and canvas input. In 1.2.8, `@if` selects `@then` or `@else`. It does not hide the element.

- Consider a branchless `@if` as shorthand only after checking existing components for side effects and conflicts. Keep either branch sufficient to retain current behavior. Decide how to diagnose conflicting visibility directives.
- Test both initial states, transitions, keyboard and pointer input, hidden ancestors, closed shadow roots and restart. Verify existing branch handlers still run exactly once per intended change.
- Until supported clients agree, HomeGenie can rewrite simple standalone predicates to `@hide-if="!(condition)"`. Keep ambiguous markup unchanged. Retire that workaround only when older runtimes no longer need it.

## Visibility events for static views

**Proposal.** A controller that subscribes to `refresh:active` or `refresh:inactive` on its own view should receive visibility notifications even when the template contains no active attributes or refresh script.

### Reproduction and diagnosis

A HomeGenie countdown rendered its initial value and the CSS stars kept animating. A controller that initializes a visibility flag to false and waits for the first active event can leave its timer stopped indefinitely. Reproduce the lifecycle problem with a visible, static view and a controller that registers both handlers in `onCreate`. Hide the view, show it, then dispose it. Record the events independently of the timer.

In the 1.2.7 integration, [Zuix.js](src/js/zuix/Zuix.js) starts the refresh loop when it has allocated handlers or a view refresh script. Registering a view listener alone does not satisfy this condition. A dummy `@set="void 0"` causes handler allocation as a side effect. [ActiveRefresh.js](src/js/zuix/ActiveRefresh.js) reads `@active` inside the loop to force activity. It cannot start a missing loop and forcing activity can suppress the inactive transition needed to pause work.

### Proposed contract and tests

- Prefer listener-driven observation. Consider an explicit `@refresh` opt-in only if listener lifetime cannot be tracked reliably. Preserve the existing meaning of `@active`.
- Deliver the initial state after registration in `onCreate`. Test initially visible and hidden views, late listeners, repeated hide/show and detach/reattach. Check a running countdown against wall time after resume.
- Reuse existing visibility tracking for dynamic views. Multiple listeners must not multiply refresh loops. Test removal of one listener, removal of the last listener, and disposal while a notification is pending.
- Keep static views without listeners idle. Measure callback count and idle CPU on a dashboard with many cards. Verify existing refresh scripts, delays and forced activity before release.

## API usability review

Treat recurring corrections in generated widgets as evidence to investigate. Reproduce each issue with a minimal component before changing the API.

| Observed pattern | Investigation | Compatibility check |
| --- | --- | --- |
| Writing a label through HTML or unwrapping a DOM element | Evaluate a plain-text ZxQuery `.text()` getter and chainable setter | Literal markup, empty values, multiple nodes and existing extensions |
| Calling `.set()` on a selection or field | Separate text, value, attribute and model updates. Document the intended operation for each receiver before considering aliases | Preserve existing setters and avoid guessing an ambiguous target |
| Using `this.view('#name')` to access a field | Compare with `this.field('name')` and document field lookup versus DOM IDs | Test a field and a CSS ID with the same name. Preserve selector semantics |
| Repeated `.get()` calls | Identify common DOM operations worth exposing directly on ZxQuery | Test chaining, empty selections and return types |

## Evidence and rollout

1. Group validator corrections by receiver, operation, model and framework version. Count affected generations and retries without retaining prompts, images or user code.
2. Keep host conventions in the host. HomeGenie's small, medium and large presets, legacy big alias and dashboard mode belong to its widget hosts.
3. Compare equivalent static and dynamic examples on Q3, Q8 and an online model. Record first-pass success, validation retries, prompt tokens and prefill time.
4. Ship framework changes with regression tests and migration examples. Simplify host guidance and remove redundant repairs only after supported runtimes implement the new behavior. Keep checks for unsafe or ambiguous code.

