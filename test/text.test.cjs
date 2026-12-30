'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');

global.window = {console, addEventListener() {}, removeEventListener() {}};
global.document = {readyState: 'loading'};
global.HTMLCollection = class {};
global.NodeList = class {};
global.Element = global.HTMLElement = global.Node = class {
  constructor(text) {
    this.content = text;
    this.writes = 0;
  }
  get textContent() { return this.content; }
  set textContent(value) {
    this.content = value;
    this.writes++;
  }
  set innerHTML(value) { assert.fail('Unexpected HTML write'); }
};
const $ = require('../src/js/helpers/ZxQuery');

test('text reads the first element and writes literal text to every element', () => {
  const elements = [new Element('first'), new Element('second')];
  const selection = $(elements);
  assert.equal(selection.text(), 'first');
  const label = '<b>1 & 2</b>';
  assert.equal(selection.text(label), selection);
  assert.deepEqual(elements.map(el => el.textContent), [label, label]);
  assert.equal(selection.text(label).text(), label);
  assert.deepEqual(elements.map(el => el.writes), [1, 1]);
});

test('text preserves zero and false and clears with an empty string', () => {
  const selection = $(new Element('initial'));
  assert.equal(selection.text(0).text(), '0');
  assert.equal(selection.text(false).text(), 'false');
  assert.equal(selection.text(null), 'false');
  assert.equal(selection.text(undefined), 'false');
  assert.equal(selection.text('').text(), '');
});

test('empty selections support reads and chained writes', () => {
  const selection = $([]);
  assert.equal(selection.text(), undefined);
  assert.equal(selection.text('ignored'), selection);
});

test('toggleClass chains and toggles each distinct class per element', () => {
  const nodes = [new Element(), new Element()];
  const states = [new Set(['on']), new Set()];
  nodes.forEach((node, i) => {
    node.classList = {toggle(name, ...args) {
      const add = args.length ? args[0] : !states[i].has(name);
      if (add) states[i].add(name);
      else states[i].delete(name);
    }};
  });
  const selection = $(nodes);
  assert.equal(selection.toggleClass(' on, on | busy '), selection);
  assert.deepEqual(states, [new Set(['busy']), new Set(['on', 'busy'])]);
  selection.toggleClass('busy', false).toggleClass('on', true);
  assert.deepEqual(states, [new Set(['on']), new Set(['on'])]);
  const empty = $([]);
  assert.equal(empty.toggleClass('on'), empty);
});
