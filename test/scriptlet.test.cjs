'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const runner = require('../src/js/zuix/ScriptletRunner');

function fixture(t) {
  const calls = [];
  const ctx = {componentId: 'metrics', contextId: 'metrics-1', error(...params) {
    assert.equal(this, ctx);
    calls.push(params);
  }};
  const log = t.mock.method(console, 'error', () => {});
  return {ctx, calls, log};
}

test('diagnostics distinguish attributes, elements and recovery with a new selection', t => {
  const {ctx, calls, log} = fixture(t);
  const error = new ReferenceError('hasClimate is not defined');
  let failing = true;
  const run = runner(ctx, function(el, code, args) {
    assert.equal(this, el.get());
    if (failing) throw error;
    return args;
  });
  const a = {getAttribute: () => '!hasClimate'};
  const b = {...a};
  const check = (node, attr) => run.call(node, {get: () => node}, '!hasClimate', false, attr);
  assert.equal(check(a, '@hide-if'), undefined);
  check(a, '@hide-if');
  check(a, '@disable-if');
  check(b, '@hide-if');
  assert.equal(calls.length, 3);
  assert.equal(ctx._error, error);
  assert.deepEqual(calls[0], [error, ctx, {componentId: 'metrics', contextId: 'metrics-1',
    element: a, attribute: '@hide-if', expression: '!hasClimate', error}]);
  assert.equal(log.mock.calls[0].arguments[0], 'SCRIPTLET ERROR');
  failing = false;
  assert.equal(check(a, '@hide-if'), false);
  failing = true;
  check(a, '@hide-if');
  check(a, '@disable-if');
  assert.equal(calls.length, 4);
});

test('inline events preserve receiver, arguments, result and thrown error', t => {
  const {ctx, calls} = fixture(t);
  const node = {getAttribute: () => 'start()'};
  const err = new Error('start failed');
  const run = runner(ctx, () => function(ok) {
    if (!ok) throw err;
    return this;
  });
  const click = run(node, 'generated handler', null, '(click)');
  assert.throws(() => click(false), err);
  assert.throws(() => click(false), err);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][2].expression, 'start()');
  assert.equal(click.call(node, true), node);
  assert.throws(() => click(false), err);
  assert.equal(calls.length, 2);
});

test('direct scriptlets and component options preserve the original source', t => {
  const {ctx, calls} = fixture(t);
  const run = runner(ctx, () => { throw null; });
  const node = {getAttribute: () => 'missing.value'};
  run(node, 'x');
  run(node, 'y');
  run(node, '[missing.value][0]', undefined, 'z-model');
  assert.deepEqual(calls.map(c => c[2].expression), ['x', 'y', 'missing.value']);
});
