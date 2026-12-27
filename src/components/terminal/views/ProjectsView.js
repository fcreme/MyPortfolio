import React, { useState } from 'react';
import { Line, Empty } from '../Line';
import { LinkPreview } from '../../ui/link-preview';
import { SpecialText } from '../../ui/special-text';

// The other buffers keep their lines short (experience.md's longest is 77
// characters), so every row on screen has a line number. One long <Line>
// soft-wraps instead, into rows with a blank number column, so projects.tsx
// keeps its lines within the same limit.
const LINE_MAX = 77;

// A description is one long string, so it is laid out the way a long string
// is written in a real .tsx file: short strings joined with +, one per line.
// 60 characters of text keep each row, with its indent, quotes and +, near
// 70 characters: inside LINE_MAX.
const DESC_WIDTH = 60;

/**
 * Splits a project's description into lines of at most DESC_WIDTH characters,
 * breaking only at spaces and never inside the hover-link phrase. Each space
 * stays at the end of its line, inside the quotes, so the lines join back into
 * the exact description. Returns one array of { text, link } parts per line.
 */
const wrapDescription = ({ descBefore = '', descLinkText, descAfter = '' }) => {
  const full = `${descBefore}${descLinkText || ''}${descAfter}`;
  const linkStart = descBefore.length;
  const linkEnd = linkStart + (descLinkText ? descLinkText.length : 0);

  const chunks = [];
  let start = 0;
  for (let i = 0; i < full.length; i++) {
    const canBreak = full[i] === ' ' && full[i + 1] !== ' ' && (i < linkStart || i >= linkEnd);
    if (canBreak || i === full.length - 1) {
      chunks.push([start, i + 1]);
      start = i + 1;
    }
  }

  const lines = [];
  let line = null;
  for (const [s, e] of chunks) {
    if (line && full.slice(line[0], e).trimEnd().length > DESC_WIDTH) {
      lines.push(line);
      line = null;
    }
    line = line ? [line[0], e] : [s, e];
  }
  if (line) lines.push(line);

  return lines.map(([s, e]) => {
    if (!descLinkText) return [{ text: full.slice(s, e), link: false }];
    return [
      { text: full.slice(s, Math.min(e, linkStart)), link: false },
      { text: full.slice(Math.max(s, linkStart), Math.min(e, linkEnd)), link: true },
      { text: full.slice(Math.max(s, linkEnd), e), link: false },
    ].filter((part) => part.text);
  });
};

/**
 * The technologies array stays on one line while it fits in LINE_MAX. Past
 * that, its items move onto lines of their own. Returns null when it fits,
 * otherwise the items in rows.
 */
const packTechnologies = (items) => {
  const quoted = (list) => list.map((t) => `"${t}"`).join(', ');
  if (`    technologies: [${quoted(items)}],`.length <= LINE_MAX) return null;
  const rows = [];
  let row = [];
  for (const t of items) {
    if (row.length && `      ${quoted([...row, t])},`.length > LINE_MAX) {
      rows.push(row);
      row = [];
    }
    row.push(t);
  }
  if (row.length) rows.push(row);
  return rows;
};

const ProjectsView = ({ onRunTstyles }) => {
  const [linkReady, setLinkReady] = useState({});
  // The tryIt button's dashed underline is the button's own border, which
  // the scrambling text can't hide: it switches on once the text is in,
  // signalled by the last piece, which starts last and runs longest.
  const [tryReady, setTryReady] = useState({});
  const projects = [
    {
      title: 'TerminalStyles - Terminal Theme Switcher',
      descBefore: 'PowerShell module on the PowerShell Gallery that ',
      descLinkText: 'themes your terminal live',
      descLinkUrl: 'https://github.com/fcreme/TerminalStyles',
      // The picker demo from the repo's README, cut down for a hover card
      // (the README's GIF is 6.5 MB, and the card preloads its image): only
      // frames 9-48, where the picker previews each style. The frames either
      // side show Capcom's Resident Evil footage, logo included, so they are
      // left out rather than altered.
      descLinkImg: '/tstyles-demo.webp',
      descLinkWidth: 320,
      descLinkHeight: 192,
      descAfter: '. Arrow through 15 bundled styles previewing each one in the current tab, Enter keeps it and Esc reverts exactly how it was. Sets color scheme, cursor, font, opacity and background in one command, and installs coding fonts from their official sources. Works on Windows Terminal, Terminal.app, iTerm2 and anything speaking OSC sequences, styling zsh and bash as well as PowerShell.',
      technologies: ['PowerShell', 'Pester', 'ANSI / OSC', 'Windows Terminal', 'iTerm2'],
      tryCommand: ':tstyles',
      liveUrl: 'https://www.powershellgallery.com/packages/TerminalStyles',
      githubUrl: 'https://github.com/fcreme/TerminalStyles',
    },
    {
      title: 'Digital Wounds - Atmospheric Experience',
      descBefore: '',
      descLinkText: null,
      descLinkUrl: null,
      descLinkImg: null,
      descAfter: 'Native C++ dark atmospheric desktop experience inspired by Resident Evil Remake and Silent Hill. Hybrid rendering with pre-rendered Blender backgrounds, real-time 3D objects, interactive books, dynamic lighting, and cinematic post-processing effects (film grain, vignette, bloom).',
      technologies: ['C++17', 'SDL2', 'OpenGL', 'GLSL', 'CMake', 'Blender'],
      liveUrl: null,
      githubUrl: 'https://github.com/fcreme/digital-wounds',
    },
  ];

  let n = 0;
  const l = () => ++n;
  let d = 0;
  const next = (step = 0.03) => { d += step; return d; };

  const techRows = projects.map((project) => packTechnologies(project.technologies));
  // indent goes in front of the first quote, so a wrapped row lines up.
  const techItems = (list, indent = '') => list.map((t, i) => (
    <React.Fragment key={i}>
      <SpecialText speed={5} delay={next(0.01)} className="syn-string">{`${i === 0 ? indent : ''}"`}</SpecialText>
      <SpecialText speed={5} delay={next(0.01)} className="syn-string">{t}</SpecialText>
      <SpecialText speed={5} delay={next(0.01)} className="syn-string">{'"'}</SpecialText>
      {i < list.length - 1 && <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">{', '}</SpecialText>}
    </React.Fragment>
  ));

  return (
    <div className="content-view">
      <Line n={l()}>
        <SpecialText speed={5} delay={next()} className="syn-comment">{'// projects.tsx — Featured Projects'}</SpecialText>
      </Line>
      <Empty n={l()} />
      <Line n={l()}>
        <SpecialText speed={5} delay={next()} className="syn-keyword">{'interface '}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-type">Project</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">{' {'}</SpecialText>
      </Line>
      <Line n={l()}>
        <SpecialText speed={5} delay={next(0.02)} className="syn-property">{'  title'}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{': '}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-type">string</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">;</SpecialText>
      </Line>
      <Line n={l()}>
        <SpecialText speed={5} delay={next(0.02)} className="syn-property">{'  description'}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{': '}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-type">string</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">;</SpecialText>
      </Line>
      <Line n={l()}>
        <SpecialText speed={5} delay={next(0.02)} className="syn-property">{'  technologies'}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{': '}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-type">string</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">{'[];'}</SpecialText>
      </Line>
      <Line n={l()}>
        <SpecialText speed={5} delay={next(0.02)} className="syn-property">{'  liveUrl'}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{': '}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-type">string</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">;</SpecialText>
      </Line>
      <Line n={l()}>
        <SpecialText speed={5} delay={next(0.02)} className="syn-property">{'  githubUrl'}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{': '}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-type">string</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{' | '}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-type">null</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">;</SpecialText>
      </Line>
      <Line n={l()}>
        <SpecialText speed={5} delay={next(0.02)} className="syn-punctuation">{'}'}</SpecialText>
      </Line>
      <Empty n={l()} />
      <Line n={l()}>
        <SpecialText speed={5} delay={next()} className="syn-keyword">{'const '}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-variable">projects</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{': '}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-type">Project</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">{'[]'}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{' = '}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">[</SpecialText>
      </Line>

      {projects.map((project, idx) => (
        <React.Fragment key={idx}>
          <Line n={l()}>
            <SpecialText speed={5} delay={next(0.03)} className="syn-punctuation">{'  {'}</SpecialText>
          </Line>
          <Line n={l()}>
            <SpecialText speed={5} delay={next(0.02)} className="syn-property">{'    title'}</SpecialText>
            <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{': '}</SpecialText>
            <SpecialText speed={5} delay={next(0.01)} className="syn-string">{'"'}</SpecialText>
            <SpecialText speed={8} delay={next(0.01)} className="syn-string">{project.title}</SpecialText>
            <SpecialText speed={5} delay={next(0.01)} className="syn-string">{'"'}</SpecialText>
            <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">,</SpecialText>
          </Line>
          <Line n={l()}>
            <SpecialText speed={5} delay={next(0.02)} className="syn-property">{'    description'}</SpecialText>
            <SpecialText speed={5} delay={next(0.01)} className="syn-operator">:</SpecialText>
          </Line>
          {wrapDescription(project).map((parts, i, lines) => (
            <Line n={l()} key={`desc-${i}`}>
              <SpecialText speed={5} delay={next(0.01)} className="syn-string">{'      "'}</SpecialText>
              {parts.map((part, j) => (part.link ? (
                <LinkPreview key={j} url={project.descLinkUrl} imageSrc={project.descLinkImg} width={project.descLinkWidth} height={project.descLinkHeight} newTab className="text-cyan-400 hover:text-cyan-300 cursor-pointer" disabled={!linkReady[idx]}>
                  <SpecialText speed={6} delay={next(0.01)} onComplete={() => setLinkReady(prev => ({...prev, [idx]: true}))}>{part.text}</SpecialText>
                </LinkPreview>
              ) : (
                <SpecialText key={j} speed={6} delay={next(0.01)} className="syn-string">{part.text}</SpecialText>
              )))}
              <SpecialText speed={5} delay={next(0.01)} className="syn-string">{'"'}</SpecialText>
              {i < lines.length - 1
                ? <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{' +'}</SpecialText>
                : <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">,</SpecialText>}
            </Line>
          ))}
          <Line n={l()}>
            <SpecialText speed={5} delay={next(0.02)} className="syn-property">{'    technologies'}</SpecialText>
            <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{': '}</SpecialText>
            <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">[</SpecialText>
            {!techRows[idx] && techItems(project.technologies)}
            {!techRows[idx] && <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">{'],'}</SpecialText>}
          </Line>
          {techRows[idx] && techRows[idx].map((row, r) => (
            <Line n={l()} key={`tech-${r}`}>
              {techItems(row, '      ')}
              <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">,</SpecialText>
            </Line>
          ))}
          {techRows[idx] && (
            <Line n={l()}>
              <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">{'    ],'}</SpecialText>
            </Line>
          )}
          <Line n={l()}>
            <SpecialText speed={5} delay={next(0.02)} className="syn-property">{'    liveUrl'}</SpecialText>
            <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{': '}</SpecialText>
            {project.liveUrl ? (
              <>
                <SpecialText speed={5} delay={next(0.01)} className="syn-string">{'"'}</SpecialText>
                <a className="syn-link" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                  <SpecialText speed={5} delay={next(0.01)}>{project.liveUrl}</SpecialText>
                </a>
                <SpecialText speed={5} delay={next(0.01)} className="syn-string">{'"'}</SpecialText>
              </>
            ) : (
              <SpecialText speed={5} delay={next(0.01)} className="syn-keyword">null</SpecialText>
            )}
            <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">,</SpecialText>
          </Line>
          <Line n={l()}>
            <SpecialText speed={5} delay={next(0.02)} className="syn-property">{'    githubUrl'}</SpecialText>
            <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{': '}</SpecialText>
            {project.githubUrl ? (
              <>
                <SpecialText speed={5} delay={next(0.01)} className="syn-string">{'"'}</SpecialText>
                <a className="syn-link" href={project.githubUrl} target="_blank" rel="noopener noreferrer">
                  <SpecialText speed={5} delay={next(0.01)}>{project.githubUrl}</SpecialText>
                </a>
                <SpecialText speed={5} delay={next(0.01)} className="syn-string">{'"'}</SpecialText>
              </>
            ) : (
              <SpecialText speed={5} delay={next(0.01)} className="syn-keyword">null</SpecialText>
            )}
            <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">,</SpecialText>
          </Line>
          {project.tryCommand && (
            <Line n={l()}>
              <SpecialText speed={5} delay={next(0.02)} className="syn-property">{'    tryIt'}</SpecialText>
              <SpecialText speed={5} delay={next(0.01)} className="syn-operator">{': '}</SpecialText>
              <span
                className={tryReady[idx] ? 'try-command is-ready' : 'try-command'}
                onClick={onRunTstyles}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return;
                  e.preventDefault();
                  onRunTstyles();
                }}
                role="button"
                tabIndex={0}
                title="Open the style picker"
              >
                <SpecialText speed={5} delay={next(0.01)} className="syn-string">{'"run '}</SpecialText>
                <SpecialText speed={6} delay={next(0.01)} className="syn-command">{project.tryCommand}</SpecialText>
                <SpecialText speed={5} delay={next(0.01)} className="syn-string" onComplete={() => setTryReady(prev => ({...prev, [idx]: true}))}>{' right here"'}</SpecialText>
              </span>
              <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">,</SpecialText>
            </Line>
          )}
          <Line n={l()}>
            <SpecialText speed={5} delay={next(0.02)} className="syn-punctuation">{'  }'}</SpecialText>
            {idx < projects.length - 1 && <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">,</SpecialText>}
          </Line>
        </React.Fragment>
      ))}

      <Line n={l()}>
        <SpecialText speed={5} delay={next(0.03)} className="syn-punctuation">{'];'}</SpecialText>
      </Line>
      <Empty n={l()} />
      <Line n={l()}>
        <SpecialText speed={5} delay={next()} className="syn-comment">{'// More projects at: '}</SpecialText>
        <a className="syn-link" href="https://github.com/fcreme" target="_blank" rel="noopener noreferrer">
          <SpecialText speed={5} delay={next(0.01)}>github.com/fcreme</SpecialText>
        </a>
      </Line>
      <Empty n={l()} />
      <Line n={l()}>
        <SpecialText speed={5} delay={next()} className="syn-keyword">{'export default '}</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-variable">projects</SpecialText>
        <SpecialText speed={5} delay={next(0.01)} className="syn-punctuation">;</SpecialText>
      </Line>
    </div>
  );
};

export default ProjectsView;
