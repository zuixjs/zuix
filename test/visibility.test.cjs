'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');

global.CSS = {escape: String};
global.window = {console, addEventListener() {}, removeEventListener() {}};
global.document = {readyState: 'loading'};
require('../src/js/helpers/ZxQuery').appendCss = () => {};
const zuix = require('../src/js/zuix/Zuix')();
const handlers = zuix.store('handlers');

test('show-if hides initially, handles state changes and skips redundant writes', () => {
  const writes = [];
  const el = {attr: key => key, css: style => writes.push(style.visibility)};
  let state;
  for (const value of [undefined, false, 1, true, 0]) {
    zuix.runScriptlet = code => {
      assert.equal(code, '@show-if');
      return value;
    };
    handlers['show-if']({}, el, state, next => state = next);
    assert.equal(state, Boolean(value));
  }
  assert.deepEqual(writes, ['hidden', 'visible', 'hidden']);
});

test('if still runs its branches without changing visibility', () => {
  const branches = [];
  let state;
  for (const value of [true, true, false]) {
    zuix.runScriptlet = code => code === '@if' ? value : branches.push(code);
    handlers.if({}, {attr: key => key}, state, next => state = next);
  }
  assert.deepEqual(branches, ['@then', '@else']);
});
