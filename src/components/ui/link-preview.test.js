import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { LinkPreview } from './link-preview';

window.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;
let focusVisible;
const realMatches = Element.prototype.matches;

beforeEach(() => {
  jest.useFakeTimers();
  // The open card's positioning watches its size.
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  // jsdom can't tell a keyboard focus from a tap: its :focus-visible is plain :focus.
  // A browser knows, so each test says which kind of focus it is.
  jest.spyOn(Element.prototype, 'matches').mockImplementation(function matches(selector) {
    return selector === ':focus-visible' ? focusVisible : realMatches.call(this, selector);
  });
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  // root.render is React's own, which the Testing Library rule takes for its render().
  // eslint-disable-next-line testing-library/no-unnecessary-act, testing-library/no-render-in-setup
  act(() => root.render(<LinkPreview url="https://example.com/" imageSrc="/preview.webp" newTab>Example</LinkPreview>));
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  delete window.ResizeObserver;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const link = () => host.querySelector('a[href="https://example.com/"]');
// Focuses the link, then lets the card's open delay pass.
const focusLink = (fromKeyboard) => {
  focusVisible = fromKeyboard;
  act(() => link().focus());
  act(() => jest.runOnlyPendingTimers());
};

// On a phone a tap focuses the link and then opens its page in a new tab: a card opened
// by that focus would still be showing when the visitor comes back.
test('a tap or click that focuses the link leaves its card closed', () => {
  focusLink(false);
  expect(link().getAttribute('data-state')).toBe('closed');
});

test('focusing the link from the keyboard opens its card', () => {
  focusLink(true);
  expect(link().getAttribute('data-state')).toBe('open');
});
