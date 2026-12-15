'use client';

import { Eraser, Highlighter, Minus, Plus } from 'lucide-react';
import { useRef, useState, type CSSProperties } from 'react';

type Color = 'yellow' | 'blue';
type Highlight = { start: number; end: number; color: Color };

function updateHighlights(highlights: Highlight[], start: number, end: number, color?: Color) {
  const remaining = highlights.flatMap((highlight) => {
    if (highlight.end <= start || end <= highlight.start) return [highlight];
    return [
      ...(highlight.start < start ? [{ ...highlight, end: start }] : []),
      ...(highlight.end > end ? [{ ...highlight, start: end }] : []),
    ];
  });
  if (color) remaining.push({ start, end, color });
  return remaining.sort((first, second) => first.start - second.start);
}

export function ReadingPassage({ passage }: { passage: string | null }) {
  const [color, setColor] = useState<Color>('yellow');
  const [fontSize, setFontSize] = useState(16);
  const [highlights, setHighlights] = useState<Record<number, Highlight[]>>({});
  const textNodes = useRef(new Map<number, HTMLSpanElement>());
  const paragraphs = (passage ?? '').trim().split(/\r?\n(?:\s*\r?\n)+|\r?\n(?=\s*\[[A-Z]+\])/i).filter(Boolean);

  function applySelection(nextColor?: Color) {
    const selection = window.getSelection();
    const range = selection && selection.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0) : null;
    const selected: { index: number; start: number; end: number }[] = [];
    if (range) {
      for (const [index, element] of textNodes.current) {
        if (!range.intersectsNode(element)) continue;
        const prefix = document.createRange();
        prefix.selectNodeContents(element);
        const length = prefix.toString().length;
        const offset = (node: Node, position: number, fallback: number) => {
          if (!element.contains(node)) return fallback;
          prefix.setEnd(node, position);
          return prefix.toString().length;
        };
        const start = offset(range.startContainer, range.startOffset, 0);
        const end = offset(range.endContainer, range.endOffset, length);
        if (end > start) selected.push({ index, start, end });
      }
    }
    if (nextColor) setColor(nextColor);
    if (!selected.length) {
      if (!nextColor) setHighlights({});
      return;
    }
    setHighlights((previous) => {
      const next = { ...previous };
      for (const { index, start, end } of selected) next[index] = updateHighlights(next[index] ?? [], start, end, nextColor);
      return next;
    });
    selection?.removeAllRanges();
  }

  return <section id="practice-reading" className="practice-pane practice-reading" aria-label="Bài đọc" tabIndex={0}>
    <div className="practice-pane-bar">
      <h2>Bài đọc</h2>
      <div className="practice-controls" role="group" aria-label="Đánh dấu và cỡ chữ">
        <button className="practice-button" type="button" data-color="yellow" aria-pressed={color === 'yellow'}
          onMouseDown={(event) => event.preventDefault()} onClick={() => applySelection('yellow')}><Highlighter size={15} aria-hidden="true" /> Vàng</button>
        <button className="practice-button" type="button" data-color="blue" aria-pressed={color === 'blue'}
          onMouseDown={(event) => event.preventDefault()} onClick={() => applySelection('blue')}><Highlighter size={15} aria-hidden="true" /> Xanh</button>
        <button className="practice-button" type="button" onMouseDown={(event) => event.preventDefault()}
          onClick={() => applySelection()}><Eraser size={15} aria-hidden="true" /> Xóa highlight</button>
        <button className="practice-button" type="button" aria-label="Giảm cỡ chữ" disabled={fontSize <= 16}
          onClick={() => setFontSize((size) => size - 1)}>A<Minus size={13} aria-hidden="true" /></button>
        <button className="practice-button" type="button" aria-label="Tăng cỡ chữ" disabled={fontSize >= 18}
          onClick={() => setFontSize((size) => size + 1)}>A<Plus size={13} aria-hidden="true" /></button>
      </div>
    </div>
    <div className="practice-passage" style={{ '--practice-reading-size': `${fontSize}px` } as CSSProperties}>
      {paragraphs.length ? paragraphs.map((paragraph, index) => {
        const match = paragraph.match(/^\[([A-Z]+)\]\s*/i);
        const label = match?.[1] ?? (index < 26 ? String.fromCharCode(65 + index) : String(index + 1));
        const content = paragraph.slice(match?.[0].length ?? 0);
        const marks = highlights[index] ?? [];
        const marked = marks.some((highlight) => highlight.start === 0 && highlight.end === content.length && highlight.color === color);
        return <p key={index}><button type="button" className="practice-paragraph-label" aria-label={`Đánh dấu đoạn ${label}`}
          aria-pressed={marked} onClick={() => setHighlights((previous) => ({
            ...previous, [index]: marked || !content ? [] : [{ start: 0, end: content.length, color }],
          }))}>[{label}]</button>{' '}
          <span ref={(element) => { if (element) textNodes.current.set(index, element); else textNodes.current.delete(index); }}>
            {marks.map((highlight, markIndex) => <span key={highlight.start}>
              {content.slice(marks[markIndex - 1]?.end ?? 0, highlight.start)}
              <mark data-color={highlight.color}>{content.slice(highlight.start, highlight.end)}</mark>
            </span>)}
            {content.slice(marks.at(-1)?.end ?? 0)}
          </span>
        </p>;
      }) : <p>Đề này chưa có bài đọc.</p>}
    </div>
  </section>;
}
