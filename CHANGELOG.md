# Changelog

## 1.2.11 (unreleased)

- Update the TypeScript declarations in zuix-dist for ZxQuery.text(), ZxQuery.toggleClass(), the optional scriptlet error details and the optional attribute argument to runScriptlet().
- Declare the chainable return types of loadComponent(), playAnimation() and playTransition() for strict TypeScript projects.
- Remove the Markdown template's dependency on taffydb and normalize generated documentation paths on Windows.

## 1.2.10

- Add chainable `.toggleClass(names[, force])` on ZxQuery selections. `button.toggleClass('active', isOn)` sets the state on every match. Omitting the flag inverts each class independently.
- Report synchronous scriptlet failures through `error(error, context, detail)`. The optional third argument contains `componentId`, `contextId`, `element`, `attribute`, `expression` and the original `error`. Direct calls can omit the attribute. Repeated failures on the same element and attribute are suppressed until the expression or error changes or execution succeeds. Inline event handlers still rethrow after reporting.
- Add `ZxQuery.text()` to read the first element's text and `.text(value)` to write literal text to all selected elements. For example, `this.field('points').text(0)` displays zero.
- Fix `for...of`, spread and other iterator consumers on observable arrays. Symbol keys now use native property access. Changes to ordinary fields on iterated objects still notify observers.

## 1.2.9

- Add `@show-if` for conditional visibility without changing the existing behavior of `@if`, `@then` or `@else`.

## 1.2.8

- Static component views now emit refresh:active and refresh:inactive when subscribed, including listeners added after initialization. IntersectionObserver tracks viewport visibility without a polling loop.
- Handle zero-size views becoming visible, document visibility changes and listener removal. Disconnect observers when the view is disposed.
- Follow shadow hosts and assigned slots when checking visibility and scroll parents, including closed shadow roots.
