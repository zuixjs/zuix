'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const ObjectObserver = require('../src/js/observable/ObjectObserver');

test('observable arrays support native iteration and spread', () => {
  const values = new ObjectObserver().observable([1, 2]).proxy;
  const seen = [];
  for (const n of values) seen.push(n);
  assert.deepEqual(seen, [1, 2]);
  assert.deepEqual([...values], seen);
  assert.deepEqual(Array.from(values), seen);
  assert.deepEqual(Array.from(values.entries()), [[0, 1], [1, 2]]);
  assert.ok(values.every(n => n > 0));
});

test('iterated nested entries remain observable through their string paths', () => {
  const observable = new ObjectObserver().observable({items: [{alive: true}]});
  const changes = [];
  observable.subscribe({
    get(target, key, value, path) {
      assert.equal(typeof key, 'string');
      assert.equal(typeof path, 'string');
    },
    change(target, key, value, path) {
      changes.push([key, value, path]);
    }
  });
  const model = observable.proxy;
  for (const item of model.items) item.alive = false;
  assert.equal(model.items[0].alive, false);
  assert.deepEqual(changes, [['alive', false, "items['0'].alive"]]);
});

test('symbol metadata bypasses string path tracking, including writes and deletes', () => {
  const key = Symbol('metadata');
  const target = {[Symbol.toStringTag]: 'Model', name: 'first'};
  const observable = new ObjectObserver().observable(target);
  const model = observable.proxy;
  const paths = [];
  observable.subscribe({
    get(t, k, v, path) { paths.push(path); },
    set(t, k, v, path) { paths.push(path); }
  });
  const data = {};
  model[key] = data;
  assert.equal(model[key], data);
  assert.equal(Object.prototype.toString.call(model), '[object Model]');
  assert.equal(delete model[key], true);
  assert.equal(key in target, false);
  assert.deepEqual(paths, []);
  model.name = 'second';
  assert.equal(model.name, 'second');
  assert.deepEqual(paths, ['name', 'name']);
});

test('symbol accessors keep the proxy receiver and respect read-only keys', () => {
  const key = Symbol('label');
  const target = {
    get [key]() { return this; },
    set [key](value) { this.name = value; }
  };
  const locked = Symbol('locked');
  Object.defineProperty(target, locked, {value: 1});
  const proxy = new ObjectObserver().observable(target).proxy;
  assert.equal(proxy[key], proxy);
  proxy[key] = 'updated';
  assert.equal(target.name, 'updated');
  assert.equal(Reflect.set(proxy, locked, 2), false);
  assert.equal(Reflect.deleteProperty(proxy, locked), false);
});