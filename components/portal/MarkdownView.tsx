import { Fragment, type ReactNode } from 'react';

function safeLink(value: string) {
  if (/[\u0000-\u0020\\]/.test(value)) return null;
  if (value.startsWith('#') || (value.startsWith('/') && !value.startsWith('//'))) return value;
  try {
    const url = new URL(value);
    if (['https:', 'http:', 'mailto:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch {
    return null;
  }
  return null;
}

function inline(text: string, depth = 0): ReactNode {
  if (depth > 4) return text;
  const tokens = /(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\[[^\]\n]+\]\([^\s)]+\))/g;
  const result: ReactNode[] = [];
  let position = 0;
  for (const token of Array.from(text.matchAll(tokens))) {
    const index = token.index ?? 0;
    const value = token[0];
    result.push(text.slice(position, index));
    if (value.startsWith('`')) {
      result.push(<code key={index}>{value.slice(1, -1)}</code>);
    } else if (value.startsWith('**') || value.startsWith('__')) {
      result.push(<strong key={index}>{inline(value.slice(2, -2), depth + 1)}</strong>);
    } else {
      const divider = value.lastIndexOf('](');
      const label = value.slice(1, divider);
      const href = safeLink(value.slice(divider + 2, -1));
      result.push(href ? <a key={index} href={href}>{inline(label, depth + 1)}</a> : <Fragment key={index}>{label}</Fragment>);
    }
    position = index + value.length;
  }
  result.push(text.slice(position));
  return result;
}

const headingPattern = /^\s{0,3}(#{1,6})\s+(.+)$/;
const listPattern = /^\s{0,3}([-*+]|\d+[.)])\s+(.+)$/;
const quotePattern = /^\s{0,3}>\s?/;
const fencePattern = /^\s{0,3}```/;

function blocks(value: string, depth = 0): ReactNode[] {
  const lines = value.replace(/\r\n?/g, '\n').split('\n');
  const nodes: ReactNode[] = [];
  let cursor = 0;
  while (cursor < lines.length) {
    const start = cursor;
    const line = lines[cursor++];
    if (!line.trim()) continue;
    const heading = headingPattern.exec(line);
    const list = listPattern.exec(line);
    if (fencePattern.test(line)) {
      const code: string[] = [];
      while (cursor < lines.length && !fencePattern.test(lines[cursor])) code.push(lines[cursor++]);
      if (cursor < lines.length) cursor++;
      nodes.push(<pre key={start}><code>{code.join('\n')}</code></pre>);
    } else if (heading) {
      const tags = ['h2', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;
      const Tag = tags[heading[1].length - 1];
      nodes.push(<Tag key={start}>{inline(heading[2].replace(/\s+#+$/, ''))}</Tag>);
    } else if (list) {
      const ordered = /^\d/.test(list[1]);
      const items = [list[2]];
      while (cursor < lines.length) {
        const next = listPattern.exec(lines[cursor]);
        if (!next || /^\d/.test(next[1]) !== ordered) break;
        items.push(next[2]);
        cursor++;
      }
      const children = items.map((item, i) => <li key={i}>{inline(item)}</li>);
      nodes.push(ordered ? <ol key={start} start={parseInt(list[1], 10)}>{children}</ol> : <ul key={start}>{children}</ul>);
    } else if (quotePattern.test(line) && depth < 4) {
      const quote = [line.replace(quotePattern, '')];
      while (cursor < lines.length && quotePattern.test(lines[cursor])) quote.push(lines[cursor++].replace(quotePattern, ''));
      nodes.push(<blockquote key={start}>{blocks(quote.join('\n'), depth + 1)}</blockquote>);
    } else {
      const paragraph = [line.trim()];
      while (cursor < lines.length && lines[cursor].trim() && ![headingPattern, listPattern, quotePattern, fencePattern]
        .some((pattern) => pattern.test(lines[cursor]))) {
        paragraph.push(lines[cursor++].trim());
      }
      nodes.push(<p key={start}>{inline(paragraph.join(' '))}</p>);
    }
  }
  return nodes;
}

export function MarkdownView({ markdown }: { markdown: string }) {
  return <div className="portal-markdown">{blocks(markdown)}</div>;
}
