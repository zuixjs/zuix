'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {getEventListeners} = require('node:events');

// Drive browser notifications explicitly so tests need no timers or browser install.
class View extends EventTarget {
  tagName = 'DIV';
  height = 50;
  isConnected = true;
  display = 'block';
  classList = {contains: () => false, add() {}, remove() {}};
  getBoundingClientRect() {
    return {width: 100, height: this.height, left: 0, top: 0, right: 100, bottom: this.height};
  }
}
class Observer {
  constructor(callback) { this.notify = callback; }
  observe(view) { view[this.constructor.name] = this; }
  disconnect() { this.closed = true; }
}
global.window = {console, addEventListener() {}, removeEventListener() {}};
global.document = Object.assign(new EventTarget(), {
  body: new View(), documentElement: {clientWidth: 800, clientHeight: 600}
});
global.HTMLCollection = class {};
global.NodeList = class {};
global.Element = global.HTMLElement = global.Node = View;
global.getComputedStyle = view => view;
global.IntersectionObserver = class Intersection extends Observer {
  emit(ratio) { this.notify([{isIntersecting: ratio > 0, intersectionRatio: ratio}]); }
};
global.ResizeObserver = class Resize extends Observer {};
const $ = require('../src/js/helpers/ZxQuery');

test('static views only observe while subscribed, including late listeners', () => {
  const view = new View();
  const events = [];
  const listener = event => events.push(event.type);
  $.staticRefresh(view, true);
  assert.equal(view.Intersection, undefined);
  $(view).on('refresh:active', listener);
  const first = view.Intersection;
  $(view).on('refresh:inactive', listener);
  first.emit(1);
  first.emit(0.5);
  first.emit(0);
  $(view).off('refresh:inactive', listener);
  assert.ok(!first.closed);
  $(view).off('refresh:active', listener);
  assert.ok(first.closed && view.Resize.closed);
  $(view).on('refresh:active', listener);
  first.emit(1);
  view.Intersection.emit(1);
  $.staticRefresh(view, false);
  assert.ok(view.Intersection.closed && view.Resize.closed);
  assert.equal(getEventListeners(document, 'visibilitychange').length, 0);
  view.Intersection.emit(0);
  view.Intersection.emit(1);
  assert.deepEqual(events, ['refresh:active', 'refresh:inactive', 'refresh:active']);
  $(view).reset();
});

test('zero height, resize and document visibility produce one transition each', () => {
  const view = new View();
  const events = [];
  view.height = 0;
  $(view).on('refresh:active', () => events.push(true));
  $(view).on('refresh:inactive', () => events.push(false));
  assert.equal(view.Intersection, undefined);
  $.staticRefresh(view, true);
  view.Intersection.emit(1);
  view.height = 50;
  view.Resize.notify();
  for (const hidden of [true, true, false]) {
    document.hidden = hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  }
  $.staticRefresh(view, false);
  $(view).reset();
  assert.deepEqual(events, [false, true, false, true]);
});

test('position follows a shadow root to its hidden host', () => {
  const view = new View();
  const host = new View();
  view.parentNode = {host};
  assert.equal($.getPosition(view).visible, true);
  host.display = 'none';
  assert.equal($.getPosition(view).visible, false);
});

