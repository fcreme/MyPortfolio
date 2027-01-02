import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'fs';
import path from 'path';
import ExperienceView from './ExperienceView';

// LinkPreview's hover card loads @radix-ui/primitive/is-development, which only the
// package's exports map defines. Jest 27 can't read exports maps, so the jest section of
// package.json points that import at the file a resolver without a development flag picks.

window.IS_REACT_ACT_ENVIRONMENT = true;

const CERTS_DIR = path.resolve(__dirname, '../../../../public/certs');

// The certificate pictures, by the name each certification's card loads.
const PICTURES = [
  'introduction-to-subagents',
  'mcp-advanced-topics',
  'introduction-to-mcp',
  'claude-code-in-action',
  'claude-101',
];

// The size a WebP file declares in its first chunk: a simple lossy file starts with
// "VP8 ", an extended one (alpha, animation) with "VP8X".
const webpSize = (bytes) => {
  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') {
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8X') {
    return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
  }
  throw new Error(`unexpected first WebP chunk ${JSON.stringify(chunk)}`);
};

describe('certificate pictures', () => {
  // The card is 240 x 185, the certificate's 792 x 612 pt page scaled down: twice that
  // keeps the text sharp on a high-density screen without cropping the page.
  test('each is a 480x371 WebP under 40 KB', () => {
    for (const name of PICTURES) {
      const bytes = fs.readFileSync(path.join(CERTS_DIR, `${name}.webp`));
      expect({ name, riff: bytes.toString('ascii', 0, 4), webp: bytes.toString('ascii', 8, 12) })
        .toEqual({ name, riff: 'RIFF', webp: 'WEBP' });
      expect({ name, ...webpSize(bytes) }).toEqual({ name, width: 480, height: 371 });
      expect({ name, small: bytes.byteLength < 40 * 1024 }).toEqual({ name, small: true });
    }
  });
});

// What each certification should read and where it should lead, newest first.
const CERTIFICATIONS = [
  { title: 'Introduction to subagents', date: 'Jun 2026', url: 'https://verify.skilljar.com/c/d6ia5bnsxvs4' },
  { title: 'Model Context Protocol: Advanced Topics', date: 'Feb 2026', url: 'https://verify.skilljar.com/c/xjqpnkw35afc' },
  { title: 'Introduction to Model Context Protocol', date: 'Feb 2026', url: 'https://verify.skilljar.com/c/x9dv4ys6mrhk' },
  { title: 'Claude Code in Action', date: 'Jan 2026', url: 'https://verify.skilljar.com/c/w54pnzj343bu' },
  { title: 'Claude 101', date: 'Feb 2026', url: 'https://verify.skilljar.com/c/bxmty8hsg3q7' },
];

describe('certification links', () => {
  let host;
  let root;

  beforeEach(() => {
    jest.useFakeTimers();
    // jsdom has neither; the letter animation asks both whether to run.
    window.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() { return []; }
    };
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    delete window.IntersectionObserver;
    delete window.matchMedia;
    jest.useRealTimers();
  });

  const mount = ({ reducedMotion = false } = {}) => {
    window.matchMedia = jest.fn(() => ({ matches: reducedMotion, addEventListener() {}, removeEventListener() {} }));
    // root.render is React's own, which the Testing Library rule takes for its render().
    // eslint-disable-next-line testing-library/no-unnecessary-act
    act(() => {
      root.render(<ExperienceView />);
    });
  };

  // Runs the letter animation to its end, 50 ms at a time: React applies each step's
  // state when act returns, and the next timers start from that state.
  const typeIn = () => {
    for (let i = 0; i < 1000 && jest.getTimerCount() > 0; i += 1) {
      act(() => {
        jest.advanceTimersByTime(50);
      });
    }
    expect(jest.getTimerCount()).toBe(0);
  };

  const certLinks = () => [...host.querySelectorAll('a[href^="https://verify.skilljar.com/"]')];
  const readiness = () => certLinks().map((a) => [a.style.pointerEvents, a.classList.contains('is-ready')]);

  test('lists the five certifications newest first, each opening its verification page in a new tab', () => {
    mount();
    typeIn();
    const links = certLinks();
    expect(links.map((a) => a.textContent)).toEqual(CERTIFICATIONS.map((c) => c.title));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(CERTIFICATIONS.map((c) => c.url));
    expect(links.map((a) => [a.target, a.rel])).toEqual(CERTIFICATIONS.map(() => ['_blank', 'noopener noreferrer']));
    expect(links.map((a) => a.closest('.nvim-line').querySelector('.line-content').textContent))
      .toEqual(CERTIFICATIONS.map((c) => `- ${c.title} — Anthropic, ${c.date}`));
  });

  test('lists the Harvard course first, as in progress, with no link or card', () => {
    mount();
    typeIn();
    const course = certLinks()[0].closest('.nvim-line').previousElementSibling;
    expect(course?.querySelector('.line-content')?.textContent)
      .toBe('- Computer Science for Python Programming — HarvardX, in progress');
    expect(course?.querySelector('a, img')).toBeNull();
  });

  test('a certification ignores the pointer and shows no underline until its title has typed in', () => {
    mount();
    expect(readiness()).toEqual(CERTIFICATIONS.map(() => ['none', false]));
    typeIn();
    expect(readiness()).toEqual(CERTIFICATIONS.map(() => ['', true]));
  });

  test('with reduced motion every certification is ready at once', () => {
    mount({ reducedMotion: true });
    expect(readiness()).toEqual(CERTIFICATIONS.map(() => ['', true]));
  });

  test('each certification warms its own certificate picture', () => {
    mount();
    expect(certLinks().map((a) => a.closest('.nvim-line').querySelector('img').getAttribute('src')))
      .toEqual(PICTURES.map((name) => `/certs/${name}.webp`));
  });
});
