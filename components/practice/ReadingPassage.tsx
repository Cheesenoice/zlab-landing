'use client';

import { Eraser, Highlighter, Minus, Plus, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { splitReadingParagraphs } from '@/lib/practice/passage';

type Color = 'yellow' | 'blue';
type Highlight = { start: number; end: number; color: Color };
type Highlights = Record<number, Highlight[]>;
type SelectionRange = { index: number; start: number; end: number };
type CapturedSelection = { ranges: SelectionRange[]; rect: DOMRect };
export type ReadingEvidence = { questionOrder: number; quote?: string | null; paragraph?: number | null };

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

// Keep source offsets even when whitespace collapses or an apostrophe changes.
function normalize(value: string) {
  const offsets: { start: number; end: number }[] = [];
  let text = '';
  for (const match of value.matchAll(/\s+|\P{M}\p{M}*|\p{M}/gu)) {
    const original = match[0];
    const part = /^\s/.test(original) ? ' ' : original.normalize('NFKC').toLowerCase()
      .replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
    const offset = { start: match.index, end: match.index + original.length };
    text += part;
    for (let index = 0; index < part.length; index++) offsets.push(offset);
  }
  return { text, offsets };
}

function locateEvidence(paragraphs: { content: string }[], evidence: ReadingEvidence): SelectionRange | undefined {
  const quote = normalize(evidence.quote ?? '').text.trim();
  const preferred = (evidence.paragraph ?? 0) - 1;
  if (quote) {
    const matches = paragraphs.flatMap(({ content }, index) => {
      const normalized = normalize(content);
      const start = normalized.text.indexOf(quote);
      return start < 0 ? [] : [{
        index, start: normalized.offsets[start].start, end: normalized.offsets[start + quote.length - 1].end,
      }];
    });
    const match = matches.find(({ index }) => index === preferred) ?? matches[0];
    if (match) return match;
  }
  const content = paragraphs[preferred]?.content;
  if (content) return { index: preferred, start: 0, end: content.length };
}

export function ReadingPassage({ quizId, passage, activeEvidence, onClearEvidence }: {
  quizId: string; passage: string | null; activeEvidence?: ReadingEvidence | null; onClearEvidence?: () => void;
}) {
  const storageKey = 'zlab_highlights_' + quizId;
  const [fontSize, setFontSize] = useState(17);
  const [stored, setStored] = useState<{ key: string; highlights: Highlights }>();
  const [selection, setSelection] = useState<CapturedSelection | null>(null);
  const captured = useRef<CapturedSelection | null>(null);
  const passageNode = useRef<HTMLDivElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const evidenceMark = useRef<HTMLElement>(null);
  const textNodes = useRef(new Map<number, HTMLSpanElement>());
  const paragraphs = useMemo(() => splitReadingParagraphs(passage).map((paragraph, index) => {
    const match = paragraph.match(/^\[([A-Z]+)\]\s*/i);
    return {
      label: match?.[1] ?? (index < 26 ? String.fromCharCode(65 + index) : String(index + 1)),
      content: paragraph.slice(match?.[0].length ?? 0),
    };
  }), [passage]);
  const highlights = stored?.key === storageKey ? stored.highlights : {};
  const evidence = useMemo(() => activeEvidence && locateEvidence(paragraphs, activeEvidence), [activeEvidence, paragraphs]);

  useEffect(() => {
    let highlights: Highlights = {};
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Highlights | null;
      paragraphs.forEach(({ content }, index) => {
        if (Array.isArray(saved?.[index])) {
          highlights[index] = saved[index].reduce<Highlight[]>((valid, item) => {
            if (!item || !Number.isInteger(item.start) || !Number.isInteger(item.end) ||
              item.start < 0 || item.end <= item.start || item.end > content.length ||
              (item.color !== 'yellow' && item.color !== 'blue')) return valid;
            return updateHighlights(valid, item.start, item.end, item.color);
          }, []);
        }
      });
    } catch { /* Storage may be unavailable. */ }
    setStored({ key: storageKey, highlights });
  }, [paragraphs, storageKey]);

  useEffect(() => {
    if (stored?.key !== storageKey) return;
    try { localStorage.setItem(storageKey, JSON.stringify(stored.highlights)); } catch { /* Keep the in-memory marks. */ }
  }, [storageKey, stored]);

  const dismissSelection = useCallback(() => {
    captured.current = null;
    setSelection(null);
  }, []);

  const captureSelection = useCallback(() => {
    const selected = window.getSelection();
    const passage = passageNode.current;
    if (!selected || selected.isCollapsed || !selected.rangeCount || !passage ||
      !passage.contains(selected.anchorNode) || !passage.contains(selected.focusNode)) return;
    const range = selected.getRangeAt(0);
    const ranges: SelectionRange[] = [];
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
      if (end > start) ranges.push({ index, start, end });
    }
    const rect = Array.from(range.getClientRects()).find((area) =>
      area.width > 0 && area.top >= 56 && area.top < window.innerHeight - 54) ?? range.getBoundingClientRect();
    if (!ranges.length || !rect.width) return;
    captured.current = { ranges, rect };
    setSelection(captured.current);
  }, []);

  useEffect(() => {
    function pointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !toolbar.current?.contains(event.target)) dismissSelection();
    }
    function trackScroll() {
      if (!captured.current) return;
      if (window.getSelection()?.isCollapsed) dismissSelection();
      else captureSelection();
    }
    document.addEventListener('selectionchange', captureSelection);
    document.addEventListener('pointerdown', pointerDown, true);
    window.addEventListener('scroll', trackScroll, true);
    window.addEventListener('resize', trackScroll);
    return () => {
      document.removeEventListener('selectionchange', captureSelection);
      document.removeEventListener('pointerdown', pointerDown, true);
      window.removeEventListener('scroll', trackScroll, true);
      window.removeEventListener('resize', trackScroll);
    };
  }, [captureSelection, dismissSelection]);

  useEffect(() => {
    if (evidence) evidenceMark.current?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  }, [evidence]);

  function applySelection(color?: Color) {
    const selected = captured.current;
    if (!selected) return;
    const next = { ...highlights };
    for (const { index, start, end } of selected.ranges) {
      next[index] = updateHighlights(next[index] ?? [], start, end, color);
    }
    setStored({ key: storageKey, highlights: next });
    window.getSelection()?.removeAllRanges();
    dismissSelection();
  }

  function renderParagraph(content: string, index: number) {
    const marks = highlights[index] ?? [];
    const spotlight = evidence && evidence.index === index ? evidence : null;
    const chunks = (start: number, end: number) => {
      const parts: ReactNode[] = [];
      let cursor = start;
      for (const mark of marks) {
        const from = Math.max(start, mark.start);
        const to = Math.min(end, mark.end);
        if (to <= from) continue;
        parts.push(<Fragment key={from}>{content.slice(cursor, from)}
          <mark data-color={mark.color} tabIndex={0} role="button" aria-label={'Xóa đánh dấu: ' + content.slice(mark.start, mark.end)}
            onClick={() => {
              if (window.getSelection()?.isCollapsed === false) return;
              setStored({ key: storageKey, highlights: { ...highlights, [index]: marks.filter((item) => item !== mark) } });
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return;
              event.preventDefault();
              setStored({ key: storageKey, highlights: { ...highlights, [index]: marks.filter((item) => item !== mark) } });
            }}>{content.slice(from, to)}</mark>
        </Fragment>);
        cursor = to;
      }
      return <>{parts}{content.slice(cursor, end)}</>;
    };
    if (!spotlight) return chunks(0, content.length);
    const label = 'Câu ' + activeEvidence?.questionOrder;
    return <>{chunks(0, spotlight.start)}
      <mark className="practice-evidence-mark" ref={evidenceMark} data-evidence-label={label} aria-label={label}>
        {chunks(spotlight.start, spotlight.end)}
      </mark>{chunks(spotlight.end, content.length)}</>;
  }

  return <section id="practice-reading" className="practice-pane practice-reading" aria-label="Bài đọc" tabIndex={0}>
    <div className="practice-pane-bar">
      <div className="practice-pane-title">
        <h2>Bài đọc</h2>
        {evidence && activeEvidence && <span className="practice-evidence-pill">
          Đang định vị Câu {activeEvidence.questionOrder}
          {onClearEvidence && <button type="button" aria-label="Tắt định vị đáp án" onClick={onClearEvidence}><X size={13} aria-hidden="true" /></button>}
        </span>}
      </div>
      <div className="practice-controls" role="group" aria-label="Đánh dấu và cỡ chữ">
        <button className="practice-button" type="button" aria-label="Giảm cỡ chữ" disabled={fontSize <= 15}
          onClick={() => setFontSize((size) => size - 1)}>A<Minus size={13} aria-hidden="true" /></button>
        <button className="practice-button" type="button" aria-label="Tăng cỡ chữ" disabled={fontSize >= 21}
          onClick={() => setFontSize((size) => size + 1)}>A<Plus size={13} aria-hidden="true" /></button>
        <button className="practice-button" type="button" disabled={!Object.values(highlights).some((marks) => marks.length)}
          onClick={() => { setStored({ key: storageKey, highlights: {} }); dismissSelection(); }}>Xóa tất cả</button>
      </div>
    </div>
    <div className="practice-passage" ref={passageNode} data-spotlighting={Boolean(evidence)} onMouseUp={captureSelection} onTouchEnd={captureSelection}
      style={{ '--practice-reading-size': fontSize + 'px' } as CSSProperties}>
      {paragraphs.length ? paragraphs.map(({ label, content }, index) => <p key={index} data-has-evidence={evidence?.index === index ? 'true' : undefined}>
        <span className="practice-paragraph-label">[{label}]</span>{' '}
        <span ref={(element) => { if (element) textNodes.current.set(index, element); else textNodes.current.delete(index); }}>
          {renderParagraph(content, index)}
        </span>
      </p>) : <p>Đề này chưa có bài đọc.</p>}
    </div>
    {selection && <div className="practice-selection-toolbar" ref={toolbar} role="group" aria-label="Đánh dấu phần đã chọn"
      style={{ left: "clamp(119px, " + (selection.rect.left + selection.rect.width / 2) + "px, calc(100% - 119px))", top: Math.max(110, selection.rect.top) }}
      onPointerDown={(event) => { if (event.pointerType === 'mouse') event.preventDefault(); }}
      onKeyDown={(event) => { if (event.key === 'Escape') { window.getSelection()?.removeAllRanges(); dismissSelection(); } }}>
      <button className="practice-button" type="button" data-color="yellow" onClick={() => applySelection('yellow')}><Highlighter size={15} aria-hidden="true" /> Vàng</button>
      <button className="practice-button" type="button" data-color="blue" onClick={() => applySelection('blue')}><Highlighter size={15} aria-hidden="true" /> Xanh</button>
      <button className="practice-button" type="button" onClick={() => applySelection()}><Eraser size={15} aria-hidden="true" /> Xóa</button>
    </div>}
  </section>;
}
