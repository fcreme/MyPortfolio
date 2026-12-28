import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Backdrop from './Backdrop';

window.IS_REACT_ACT_ENVIRONMENT = true;

// Every preload is held until the test settles it, so each step of a swap can be looked at.
let images;
class FakeImage {
  constructor() {
    images.push(this);
    this.decoded = new Promise((resolve, reject) => {
      this.load = resolve;
      this.fail = reject;
    });
  }

  decode() {
    return this.decoded;
  }

  removeAttribute(name) {
    if (name === 'src') delete this.src;
  }
}

const RealImage = window.Image;
let host;
let root;

beforeEach(() => {
  jest.useFakeTimers();
  images = [];
  window.Image = FakeImage;
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  if (root) act(() => root.unmount());
  host.remove();
  window.Image = RealImage;
  delete window.matchMedia;
  jest.useRealTimers();
});

// root.render is React's own, which the Testing Library rule takes for its render().
// eslint-disable-next-line testing-library/no-unnecessary-act
const show = (props) => act(() => {
  root.render(<Backdrop opacity={1} position="center center" settleMs={0} {...props} />);
});
const unmount = () => {
  act(() => root.unmount());
  root = null;
};
const layerEls = () => [...host.querySelectorAll('.nvim-backdrop-layer')];
const layers = () => layerEls().map((el) => ({
  src: el.dataset.src, state: el.dataset.state, opacity: el.style.opacity,
}));
const nextFrame = () => act(() => jest.advanceTimersToNextTimer());
const advance = (ms) => act(() => jest.advanceTimersByTime(ms));

test('the first picture shows at once, without a preload', () => {
  show({ src: 'a.gif', opacity: 0.5, position: 'right bottom' });
  expect(layers()).toEqual([{ src: 'a.gif', state: 'shown', opacity: '0.5' }]);
  expect(layerEls()[0].style.backgroundImage).toContain('a.gif');
  expect(layerEls()[0].style.backgroundPosition).toBe('right bottom');
  expect(images).toHaveLength(0);
});

test('the old picture stays until the new one has loaded, then the two crossfade', async () => {
  show({ src: 'a.gif' });
  show({ src: 'b.gif', opacity: 0.4 });
  expect(images.map((i) => i.src)).toEqual(['b.gif']);
  expect(layers()).toEqual([{ src: 'a.gif', state: 'shown', opacity: '1' }]);

  await act(async () => images[0].load());
  expect(layers()).toEqual([
    { src: 'a.gif', state: 'shown', opacity: '1' },
    { src: 'b.gif', state: 'entering', opacity: '0' },
  ]);

  // One frame later the new picture fades in and, in the same update, the old one fades out.
  nextFrame();
  expect(layers()).toEqual([
    { src: 'a.gif', state: 'shown', opacity: '0' },
    { src: 'b.gif', state: 'shown', opacity: '0.4' },
  ]);
  advance(149);
  expect(layers()).toHaveLength(2);
  advance(1);
  expect(layers()).toEqual([{ src: 'b.gif', state: 'shown', opacity: '0.4' }]);
});

test('under an opaque new picture the old one keeps its opacity until it is removed', async () => {
  show({ src: 'a.gif', opacity: 0.45 });
  show({ src: 'b.png', opacity: 1 });
  await act(async () => images[0].load());
  nextFrame();
  expect(layers()).toEqual([
    { src: 'a.gif', state: 'shown', opacity: '0.45' },
    { src: 'b.png', state: 'shown', opacity: '1' },
  ]);
  advance(149);
  expect(layers()).toHaveLength(2);
  advance(1);
  expect(layers()).toEqual([{ src: 'b.png', state: 'shown', opacity: '1' }]);
});

test('a change waits for the rest, so a picture only passed over never loads', () => {
  show({ src: 'a.gif', settleMs: 200 });
  show({ src: 'b.gif', settleMs: 200 });
  advance(150);
  show({ src: 'c.gif', settleMs: 200 });
  advance(199);
  expect(images).toHaveLength(0);
  advance(1);
  expect(images.map((i) => i.src)).toEqual(['c.gif']);
});

test('a newer change drops the load in flight, which never lands', async () => {
  show({ src: 'a.gif' });
  show({ src: 'b.gif' });
  show({ src: 'c.gif' });
  expect(images).toHaveLength(2);
  expect(images[0].src).toBeUndefined();
  await act(async () => images[0].load());
  expect(layers().map((l) => l.src)).toEqual(['a.gif']);
  await act(async () => images[1].load());
  expect(layers().map((l) => l.src)).toEqual(['a.gif', 'c.gif']);
});

test('going back to the picture on top drops the load and changes nothing', async () => {
  show({ src: 'a.gif', settleMs: 200 });
  show({ src: 'b.gif', settleMs: 200 });
  advance(250);
  expect(images).toHaveLength(1);
  show({ src: 'a.gif', settleMs: 0 });
  await act(async () => images[0].load());
  advance(10000);
  expect(images).toHaveLength(1);
  expect(layers()).toEqual([{ src: 'a.gif', state: 'shown', opacity: '1' }]);
});

test('a picture that never loads (offline, a 404) keeps the old one up', async () => {
  show({ src: 'a.gif' });
  show({ src: 'missing.gif', opacity: 0.4 });
  // A failed load leaves a broken image: complete, with no size.
  Object.assign(images[0], { complete: true, naturalWidth: 0 });
  await act(async () => images[0].fail(new Error('EncodingError')));
  expect(jest.getTimerCount()).toBe(0);
  advance(10000);
  expect(layers()).toEqual([{ src: 'a.gif', state: 'shown', opacity: '1' }]);

  // The next change still swaps as usual.
  show({ src: 'b.gif', opacity: 0.4 });
  Object.assign(images[1], { complete: true, naturalWidth: 640 });
  await act(async () => images[1].load());
  nextFrame();
  advance(150);
  expect(layers()).toEqual([{ src: 'b.gif', state: 'shown', opacity: '0.4' }]);
});

test('a decode() that rejects for a picture that did load still shows it', async () => {
  show({ src: 'a.gif' });
  show({ src: 'b.gif' });
  Object.assign(images[0], { complete: true, naturalWidth: 640 });
  await act(async () => images[0].fail(new Error('EncodingError')));
  nextFrame();
  advance(150);
  expect(layers().map((l) => l.src)).toEqual(['b.gif']);
});

test('without decode() (browsers before 2019) a load waits for onload, and onerror keeps the old picture', () => {
  window.Image = class extends FakeImage {
    constructor() {
      super();
      this.decode = undefined;
    }
  };
  show({ src: 'a.gif' });
  show({ src: 'missing.gif' });
  expect(images.map((i) => i.src)).toEqual(['missing.gif']);
  act(() => images[0].onerror());
  advance(10000);
  expect(layers().map((l) => l.src)).toEqual(['a.gif']);

  show({ src: 'b.gif' });
  expect(layers().map((l) => l.src)).toEqual(['a.gif']);
  act(() => images[1].onload());
  nextFrame();
  advance(150);
  expect(layers().map((l) => l.src)).toEqual(['b.gif']);
});

test('without a next frame (a background tab) the old picture stays up', async () => {
  show({ src: 'a.gif' });
  const realFrame = window.requestAnimationFrame;
  window.requestAnimationFrame = () => 0;
  try {
    show({ src: 'b.gif' });
    await act(async () => images[0].load());
    advance(10000);
    expect(layers()).toEqual([
      { src: 'a.gif', state: 'shown', opacity: '1' },
      { src: 'b.gif', state: 'entering', opacity: '0' },
    ]);
  } finally {
    window.requestAnimationFrame = realFrame;
  }
});

test('the same picture with a new opacity or position changes in place', () => {
  show({ src: 'a.gif', opacity: 0.5, position: 'center center' });
  show({ src: 'a.gif', opacity: 0.8, position: 'left top' });
  expect(images).toHaveLength(0);
  expect(layers()).toEqual([{ src: 'a.gif', state: 'shown', opacity: '0.8' }]);
  expect(layerEls()[0].style.backgroundPosition).toBe('left top');
});

test('a load lands with the opacity and position of the latest render', async () => {
  show({ src: 'a.gif' });
  show({ src: 'b.gif', opacity: 0.3, position: 'center center' });
  show({ src: 'b.gif', opacity: 0.6, position: 'right bottom' });
  expect(images).toHaveLength(1);
  await act(async () => images[0].load());
  nextFrame();
  expect(layers()[1]).toEqual({ src: 'b.gif', state: 'shown', opacity: '0.6' });
  expect(layerEls()[1].style.backgroundPosition).toBe('right bottom');
});

test('under reduced motion the new picture replaces the old at once, with no fade', async () => {
  window.matchMedia = (query) => ({
    matches: query === '(prefers-reduced-motion: reduce)',
    addEventListener() {},
    removeEventListener() {},
  });
  show({ src: 'a.gif' });
  show({ src: 'b.gif', opacity: 0.4 });
  await act(async () => images[0].load());
  expect(layers()).toEqual([{ src: 'b.gif', state: 'shown', opacity: '0.4' }]);
  expect(jest.getTimerCount()).toBe(0);
});

test.each([
  ['while it waits for the rest', async () => {}],
  ['while the new picture waits for a frame', async () => {
    advance(200);
    await act(async () => images[0].load());
  }],
  ['during the fade', async () => {
    advance(200);
    await act(async () => images[0].load());
    nextFrame();
  }],
])('unmounting %s leaves no timer or frame behind', async (_, reach) => {
  show({ src: 'a.gif', settleMs: 200 });
  show({ src: 'b.gif', settleMs: 200 });
  await reach();
  expect(jest.getTimerCount()).toBe(1);
  unmount();
  expect(jest.getTimerCount()).toBe(0);
});

test('unmounting drops a load in flight', async () => {
  show({ src: 'a.gif' });
  show({ src: 'b.gif' });
  unmount();
  expect(images[0].src).toBeUndefined();
  await act(async () => images[0].load());
});
