'use strict';

// Each component owns its diagnostics. Removed elements can be garbage collected.
module.exports = function scriptletRunner(context, evaluate) {
  const failures = new WeakMap();

  function report(element, attribute, code, error) {
    const source = attribute && element.getAttribute ? element.getAttribute(attribute) : null;
    const expression = source == null ? code : source;
    let entries = failures.get(element);
    if (!entries) {
      entries = new Map();
      failures.set(element, entries);
    }
    const previous = entries.get(attribute);
    let message;
    try {
      message = String(error);
    } catch (ignored) { // eslint-disable-line no-unused-vars -- ES6 requires a catch binding.
      message = error;
    }
    if (previous && previous.expression === expression && previous.message === message) return;
    entries.set(attribute, {expression, message});
    const {componentId, contextId} = context;
    const detail = {componentId, contextId, element, attribute, expression, error};
    context._error = error;
    console.error('SCRIPTLET ERROR', error, '\n', context, element, '\n', expression, detail);
    if (context.error) context.error(error, context, detail);
  }

  return function runScriptlet($el, code, args, attribute) {
    const element = typeof $el.get === 'function' ? $el.get() : $el;

    let result;
    try {
      result = evaluate.call(this, $el, code, args);
    } catch (error) {
      report(element, attribute, code, error);
      return;
    }
    const entries = failures.get(element);
    if (entries) entries.delete(attribute);
    if (attribute && attribute.startsWith('(') && typeof result === 'function') {
      return function(...params) {
        try {
          const value = result.apply(this, params);
          const active = failures.get(element);
          if (active) active.delete(attribute);
          return value;
        } catch (error) {
          report(element, attribute, code, error);
          throw error;
        }
      };
    }
    return result;
  };
};
