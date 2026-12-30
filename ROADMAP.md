# zuix.js roadmap

## 1.3.0 study · generated widgets and API compatibility

Resume after the next HomeGenie release is consolidated. These are design proposals, not a 1.2.x contract. Until clients ship compatible behavior, keep authoring guidance, targeted repairs and validation in AI Genie. No framework upgrade is required for that release.

### Design principle

Make code easier for language models to generate **only when that preserves a coherent, simple and effective framework**. Ask first:

> Would this change still make sense if language models did not exist?

A recurring repair identifies friction. To justify a new API, show a small hand-written component that benefits, compare the existing idiom and specify one predictable meaning for each operation. If the framework already expresses the intent clearly, improve the examples or the diagnostic. If several interpretations are plausible, leave the choice to the author.

For example, `.text()` belongs alongside `.html()` because reading and writing literal text is a distinct DOM operation. A sensor label containing `<b>` should be able to display those characters literally. A generic `.set()` leaves the reader guessing whether it changes text, a form value, an attribute or the model.

### Regression cases from HomeGenie

- The working Q3 game kept a single canvas mounted and controlled independent overlays with `@hide-if`. Use it as the control.
- Q3 Dynamic v3.5 at 0.7 reused `#gameRoot` on two containers. Input and resize observers targeted the first matching node, which disappeared on start. End screens lived under a parent hidden on game over. Fixing standalone conditions and field selectors alone cannot repair those state transitions.
- At 0.4, `#score` and `#lives` collided with explicit declarations. The generated script failed with `Identifier 'score' has already been declared`. A JavaScript retry updated text while retaining the collision. Check the original diagnostic again after repair.
- The previous Q3 at 0.4 used an empty `@then` marker on the game and a sibling `@else` on Restart. The overlay intercepted input at score zero. Test initial rendering, start, launch, pause, win, loss, restart and disposal. Separate game logic defects (initial paddle position and ball drawing) from framework behavior.
- Static countdown visibility and Shadow DOM tracking shipped in 1.2.8. The earlier visibility proposal below is historical. Keep those tests. Version 1.2.9 adds `@show-if`.
- Panel P19.p reproduced a silent state loss on 1.2.9. After `this.model({phase: 'ready', score: 0})`, calling `this.model({score: 1})` makes `model.phase` undefined. All overlays comparing it to a named state disappear and input guards can reject the next action. Use property writes or `Object.assign(this.model(), changes)` today.

### Work packages

The [repair review](#130-review-of-homegenie-repairs) records the current priorities. Exploratory items require a separate design decision before implementation.

1. **ZX13.1 — Baseline.** Audit recurring validator edits across models. Reproduce each issue with a minimal, independent fixture. Compare unchanged 1.2.9 components and candidate behavior in a browser.
2. **ZX13.2 — ZxQuery.** The chainable `.text()` method moved to 1.2.10. Chainable `.toggleClass(name, force)` also moved to 1.2.10. Defer `.prop()`. Test getter and setter overloads, literal markup, false, zero, empty and multiple selections, extension conflicts and chaining. Keep setters specific to their operation.
3. **ZX13.3 — Conditions.** Prioritize diagnostics for standalone `@if`, adjacent sibling `@else` and empty `@then` markers. Defer syntax changes. Preserve executable same-element branches and their change semantics. Consider removing hidden branches from layout while keeping DOM state. Test restoring flex/grid, focus, nested conditions, observer wake-up, orphan branches and conflicts with space-preserving `@show-if` and `@hide-if`.
4. **ZX13.4 — Bindings.** Consider explicit declarations taking precedence over implicit DOM aliases. Preserve `$score` and `this.field('score')` as field access, `score` as the DOM alias when unclaimed, and independent model properties. Check generated aliases, reserved names, invalid identifiers and collisions after camel-case conversion.
5. **ZX13.5 — Selectors.** Diagnose likely ID and field confusion without changing lookup rules. Preserve actual IDs, complex CSS and component boundaries. Test legitimate multi-element fields before warning about ambiguous use.
6. **ZX13.6 — Lifecycle.** Evaluate `this.animate((time, delta) => …)` with cancellation, automatic suspension, reset of elapsed time after resume and disposal. Test zero-size canvases, resize, hidden tabs, slots and closed shadow roots.
7. **ZX13.7 — Imports.** Separate feasibility study for static imports in controllers. Review relative URL resolution, loading order, cache, failures, CSP and bundles before committing to syntax.
8. **ZX13.8 — Diagnostics.** The 1.2.10 scriptlet callback supplies source and component details. Extend diagnostics to alias collisions and precise recovery suggestions. Document compatibility and migration examples. Test old branch expressions and real existing components before release.
9. **ZX13.9 — HomeGenie.** Review prompts, knowledge base and validator against supported runtime versions. Retire only redundant repairs. Keep host sizing, JSON validation and handling of ambiguous or unsafe operations in HomeGenie. Compare first-pass success, retry count, prefill and input tokens using equivalent prompts on Q3, Q8 and an online model.
10. **ZX13.10 — Partial model updates.** Evaluate an explicit `patchModel(changes)` method for shallow updates to an existing observable object. Preserve the replacement semantics of `model(obj)`. Compare with `Object.assign` before adding an API. Test retained keys and identity, nested values, explicit null, false and zero, refresh of scriptlets and bound fields, observer notifications, and behavior for missing or non-object models. Verify the Panel regression through initialization, updates and reset.
11. **ZX13.11 — Text interpolation.** Panel reproduced literal `Vite: {{model.lives}}` and `{{model.won ? 'You win' : 'Game over'}}` in a Q3 widget on 1.2.9. Defer new syntax. If the design passes the review, test interpolation in component text nodes, including mixed literals and multiple expressions. Evaluate in the owning component's scriptlet scope and update text on model changes. Keep the original template across refreshes. Render values as text, never HTML. Specify literal escaping and opt-in behavior for existing templates. Skip attributes, scripts, styles, code examples and nested component owners. Test initial values, zero, false, missing fields, conditional expressions, model replacement, Shadow DOM, error reporting and disposal. Keep explicit field updates in Panel prompts until the bundled runtime supports this feature.

## 1.2.9: conditional visibility

The new `@show-if` handler complements `@hide-if` and preserves layout space.

## 1.3.0 deferred proposal for branchless @if

In a generated Breakout widget, both full-size end screens used `@if="gameOver()"` or
`@if="victory()"` without branches. Both stayed visible at score zero and intercepted
Start and canvas input. In 1.2.8, `@if` selects `@then` or `@else`. It does not hide the element.

- Consider a branchless `@if` as shorthand only after checking existing components for side effects and conflicts. Keep either branch sufficient to retain current behavior. Decide how to diagnose conflicting visibility directives.
- Test both initial states, transitions, keyboard and pointer input, hidden ancestors, closed shadow roots and restart. Verify existing branch handlers still run exactly once per intended change.
- Panel can rewrite a simple visibility predicate to `@show-if="condition"`. Keep ambiguous markup unchanged. Evaluate the intended layout before choosing a visibility directive.

## Visibility events for static views

Historical design notes for the behavior shipped in 1.2.8.

**Proposal.** A controller that subscribes to `refresh:active` or `refresh:inactive` on its own view should receive visibility notifications even when the template contains no active attributes or refresh script.

### Reproduction and diagnosis

A HomeGenie countdown rendered its initial value and the CSS stars kept animating. A controller that initializes a visibility flag to false and waits for the first active event can leave its timer stopped indefinitely. Reproduce the lifecycle problem with a visible, static view and a controller that registers both handlers in `onCreate`. Hide the view, show it, then dispose it. Record the events independently of the timer.

In the 1.2.7 integration, [Zuix.js](src/js/zuix/Zuix.js) starts the refresh loop when it has allocated handlers or a view refresh script. Registering a view listener alone does not satisfy this condition. A dummy `@set="void 0"` causes handler allocation as a side effect. [ActiveRefresh.js](src/js/zuix/ActiveRefresh.js) reads `@active` inside the loop to force activity. It cannot start a missing loop and forcing activity can suppress the inactive transition needed to pause work.

### Proposed contract and tests

- Prefer listener-driven observation. Consider an explicit `@refresh` opt-in only if listener lifetime cannot be tracked reliably. Preserve the existing meaning of `@active`.
- Deliver the initial state after registration in `onCreate`. Test initially visible and hidden views, late listeners, repeated hide/show and detach/reattach. Check a running countdown against wall time after resume.
- Reuse existing visibility tracking for dynamic views. Multiple listeners must not multiply refresh loops. Test removal of one listener, removal of the last listener, and disposal while a notification is pending.
- Keep static views without listeners idle. Measure callback count and idle CPU on a dashboard with many cards. Verify existing refresh scripts, delays and forced activity before release.

## 1.3.0 review of HomeGenie repairs

These recommendations apply across Server and Panel. The two validators cover different subsets. A recommendation to keep a check in the host does not imply that every client already performs it.

### Framework work

| Observed problem | Decision and reason |
| --- | --- |
| Literal text, markup and direct `textContent` writes on a selection | Keep `.text()` for literal text and `.html()` for trusted markup. Native nodes already have `textContent`. Leave valid calls alone. A label-only repair of `.set()` can eventually target `.text()` when the receiver and intent are certain. |
| Observable arrays fail with iteration or spread | Keep the Symbol handling fix. Ordinary JavaScript iteration should work on observable arrays independently of the authoring tool. |
| Static views miss visibility transitions | Keep the visibility lifecycle and Shadow DOM regression tests. Authors should not need dummy active attributes to receive notifications. |
| `.toggleClass(name, force)` | Included in 1.2.10 as a companion to `addClass`, `removeClass` and `hasClass`. One chained call updates the full selection and distinguishes an omitted force from explicit false. |
| Implicit field aliases collide with declarations | Prioritize a precise collision diagnostic and reliable explicit field access. Test duplicate names, reserved words and normalized aliases before changing precedence. |
| Scriptlet failures are hard to locate | Included in 1.2.10 for synchronous failures. The error callback receives the component context, attribute, expression and cause. Test initialization, subsequent refreshes and disposal. The host decides whether to offer an AI repair. |

### Existing API and authoring guidance

| Observed problem | Decision and reason |
| --- | --- |
| `.set()`, `.prop()`, slider values and disabled controls | Decline a generic setter. Use `.value()` for form values, `.attr()` for attributes and a checked native node for DOM properties. Defer `.prop()` until a recurring multi-node task warrants it. Preserve unrelated methods such as `Map.set()`. |
| `this.element()`, root access, missing or repeated `.get()` | Teach `this.view()`, `this.field(name)` and the distinction between a selection and a native node. Check for an empty selection. Avoid additional aliases and automatic forwarding to the first node. |
| `#camelCase`, mismatched field names, IDs and CSS selectors | HTML attribute names can lose case. Show `z-field="tempValue"` for case-sensitive names. Keep CSS ID lookup distinct from field lookup. An unmatched ID must not silently resolve to a field. Preserve intentional multiple matches. |
| Missing `this.`, bare model names and inline handlers | Keep controller, model and scriptlet scope explicit. Document `(click)` and `(input)`. Repair only unambiguous references to known members or handlers. Respect local bindings and existing listeners. |
| Standalone `@if`, empty branches, sibling `@else` and inverted fallback messages | Prefer `@show-if` and `@hide-if` for visibility. Diagnose incomplete branches. Preserve executable same-element handlers. Warn when conflicting panels share a predicate, since changing its polarity requires knowing the intended state. |
| `this.model` used as an object, or a partial replacement erases state | Teach `this.model()` reads, property writes and `Object.assign` for shallow updates. Keep replacement explicit. Defer `patchModel` unless it provides observable guarantees beyond the existing idiom. |
| Literal `{{…}}` in a template | Keep explicit text bindings as the default. Reconsider interpolation only if a hand-written example demonstrates a substantial readability benefit over existing bindings and literal braces remain safe. |
| Frozen animation, lost listeners and timers after disposal | Diagnose zero deltas and missing cleanup in the host. Evaluate a lifecycle helper only for shared suspension, resumption and cancellation needs. Game state and physics stay with the application. |

### Host responsibilities

HomeGenie owns JSON extraction and validation, widget sizing (`big` to `large`, free layout and zero height), CSS and icon checks, module roles, event subscriptions, history, commands, preview errors and repair retries. Keep these out of the framework. For each automatic rewrite, test a positive fixture, an ambiguous case that stays untouched and a second pass that makes no further changes.

## Evidence and rollout

1. Group validator corrections by receiver, operation, model and framework version. Count affected generations and retries without retaining prompts, images or user code.
2. Keep host conventions in the host. HomeGenie's small, medium and large presets, legacy big alias and dashboard mode belong to its widget hosts.
3. Compare equivalent static and dynamic examples on Q3, Q8 and an online model. Record first-pass success, validation retries, prompt tokens and prefill time.
4. Ship framework changes with regression tests and migration examples. Simplify host guidance and remove redundant repairs only after supported runtimes implement the new behavior. Keep checks for unsafe or ambiguous code.

