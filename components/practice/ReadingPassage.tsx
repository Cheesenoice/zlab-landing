'use client';

import { Eraser, Highlighter, Lightbulb, Minus, Plus, X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { splitReadingParagraphs } from '@/lib/practice/passage';

type Color = 'yellow' | 'blue';
type BrushTool = Color | 'erase';
type Highlight = { start: number; end: number; color: Color };
type Highlights = Record<number, Highlight[]>;
type SelectionRange = { index: number; start: number; end: number };
type CapturedSelection = { ranges: SelectionRange[]; rect: DOMRect };
type WordPoint = { p: number; ws: number; we: number };
type BrushStroke = { pointerId: number; start: WordPoint; current: WordPoint };
type WordToken = { start: number; end: number; text: string; isWord: boolean };

export type ReadingEvidence = { questionOrder: number; quote?: string | null; paragraph?: number | null };
export type ReadingHint = {
  questionOrder: number;
  questionId: string;
  quote?: string | null;
  paragraph?: number | null;
  hintText?: string | null;
  explanation?: string | null;
};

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

function locateEvidence(paragraphs: { content: string }[], evidence: { quote?: string | null; paragraph?: number | null }): SelectionRange | undefined {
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
    if (matches.length) return matches.find((match) => match.index === preferred) ?? matches[0];
  }
  const paragraph = paragraphs[preferred];
  return paragraph?.content.trim() ? { index: preferred, start: 0, end: paragraph.content.length } : undefined;
}

function tokenizeParagraph(content: string): WordToken[] {
  const tokens: WordToken[] = [];
  for (const match of content.matchAll(/\S+|\s+/g)) {
    const text = match[0];
    const start = match.index ?? 0;
    tokens.push({ start, end: start + text.length, text, isWord: !/^\s/.test(text) });
  }
  return tokens;
}

function snapToWords(tokens: WordToken[], rawStart: number, rawEnd: number): { start: number; end: number } {
  const overlapping = tokens.filter((t) => t.isWord && t.end > rawStart && t.start < rawEnd);
  if (!overlapping.length) return { start: rawStart, end: rawEnd };
  return { start: overlapping[0].start, end: overlapping[overlapping.length - 1].end };
}

function orderedBounds(a: WordPoint, b: WordPoint): [WordPoint, WordPoint] {
  if (a.p < b.p || (a.p === b.p && a.ws <= b.ws)) return [a, b];
  return [b, a];
}

function readWordElement(target: EventTarget | null): WordPoint | null {
  if (!(target instanceof Element)) return null;
  const el = target.closest<HTMLElement>('[data-p][data-ws][data-we]');
  if (!el) return null;
  const p = Number(el.dataset.p);
  const ws = Number(el.dataset.ws);
  const we = Number(el.dataset.we);
  if (!Number.isInteger(p) || !Number.isInteger(ws) || !Number.isInteger(we)) return null;
  return { p, ws, we };
}

export function ReadingPassage({
  quizId, passage, activeEvidence, onClearEvidence, hints, hintMode, onToggleHintMode, reviewMode,
}: {
  quizId: string;
  passage: string | null;
  activeEvidence?: ReadingEvidence | null;
  onClearEvidence?: () => void;
  hints?: ReadingHint[];
  hintMode?: boolean;
  onToggleHintMode?: () => void;
  reviewMode?: boolean;
}) {
  const storageKey = 'zlab_highlights_' + quizId;
  const [fontSize, setFontSize] = useState(17);
  const [stored, setStored] = useState<{ key: string; highlights: Highlights }>();
  const [selection, setSelection] = useState<CapturedSelection | null>(null);
  const [brushMode, setBrushMode] = useState(false);
  const [brushTool, setBrushTool] = useState<BrushTool>('yellow');
  const [stroke, setStroke] = useState<BrushStroke | null>(null);
  const [openHint, setOpenHint] = useState<{ hint: ReadingHint; rect: DOMRect } | null>(null);

  const captured = useRef<CapturedSelection | null>(null);
  const passageNode = useRef<HTMLDivElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const hintPopover = useRef<HTMLDivElement>(null);
  const evidenceMark = useRef<HTMLElement>(null);
  const textNodes = useRef(new Map<number, HTMLSpanElement>());

  const paragraphs = useMemo(() => splitReadingParagraphs(passage).map((paragraph, index) => {
    const match = paragraph.match(/^\[([A-Z]+)\]\s*/i);
    const content = paragraph.slice(match?.[0].length ?? 0);
    return {
      label: match?.[1] ?? (index < 26 ? String.fromCharCode(65 + index) : String(index + 1)),
      content,
      tokens: tokenizeParagraph(content),
    };
  }), [passage]);

  const highlights = stored?.key === storageKey ? stored.highlights : {};
  const evidence = useMemo(() => activeEvidence && locateEvidence(paragraphs, activeEvidence), [activeEvidence, paragraphs]);
  const locatedHints = useMemo(() => {
    if (!hintMode || !hints?.length) return [];
    return hints.flatMap((hint) => {
      const range = locateEvidence(paragraphs, hint);
      return range ? [{ hint, range }] : [];
    });
  }, [hintMode, hints, paragraphs]);

  useEffect(() => {
    let loaded: Highlights = {};
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Highlights | null;
      paragraphs.forEach(({ content }, index) => {
        if (Array.isArray(saved?.[index])) {
          loaded[index] = saved[index].reduce<Highlight[]>((valid, item) => {
            if (!item || !Number.isInteger(item.start) || !Number.isInteger(item.end) ||
              item.start < 0 || item.end <= item.start || item.end > content.length ||
              (item.color !== 'yellow' && item.color !== 'blue')) return valid;
            return updateHighlights(valid, item.start, item.end, item.color);
          }, []);
        }
      });
    } catch { /* Storage may be unavailable. */ }
    setStored({ key: storageKey, highlights: loaded });
  }, [paragraphs, storageKey]);

  useEffect(() => {
    if (stored?.key !== storageKey) return;
    try { localStorage.setItem(storageKey, JSON.stringify(stored.highlights)); } catch { /* Keep the in-memory marks. */ }
  }, [storageKey, stored]);

  useEffect(() => {
    if (!hintMode) setOpenHint(null);
  }, [hintMode]);

  const dismissSelection = useCallback(() => {
    captured.current = null;
    setSelection(null);
  }, []);

  const captureSelection = useCallback(() => {
    if (brushMode) return;
    const selected = window.getSelection();
    const passageEl = passageNode.current;
    if (!selected || selected.isCollapsed || !selected.rangeCount || !passageEl ||
      !passageEl.contains(selected.anchorNode) || !passageEl.contains(selected.focusNode)) return;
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
      const rawStart = offset(range.startContainer, range.startOffset, 0);
      const rawEnd = offset(range.endContainer, range.endOffset, length);
      if (rawEnd > rawStart) {
        const snapped = snapToWords(paragraphs[index]?.tokens ?? [], rawStart, rawEnd);
        if (snapped.end > snapped.start) ranges.push({ index, start: snapped.start, end: snapped.end });
      }
    }
    const rect = Array.from(range.getClientRects()).find((area) =>
      area.width > 0 && area.top >= 56 && area.top < window.innerHeight - 54) ?? range.getBoundingClientRect();
    if (!ranges.length || !rect.width) return;
    captured.current = { ranges, rect };
    setSelection(captured.current);
  }, [brushMode, paragraphs]);

  useEffect(() => {
    function pointerDown(event: globalThis.PointerEvent) {
      if (event.target instanceof Node) {
        if (!toolbar.current?.contains(event.target)) dismissSelection();
        if (hintPopover.current && !hintPopover.current.contains(event.target) &&
          !(event.target instanceof Element && event.target.closest('.practice-hint-badge'))) {
          setOpenHint(null);
        }
      }
    }
    function trackScroll() {
      setOpenHint(null);
      if (!captured.current) return;
      if (window.getSelection()?.isCollapsed) dismissSelection();
      else captureSelection();
    }
    function keyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenHint(null);
    }
    document.addEventListener('selectionchange', captureSelection);
    document.addEventListener('pointerdown', pointerDown, true);
    document.addEventListener('keydown', keyDown);
    window.addEventListener('scroll', trackScroll, true);
    window.addEventListener('resize', trackScroll);
    return () => {
      document.removeEventListener('selectionchange', captureSelection);
      document.removeEventListener('pointerdown', pointerDown, true);
      document.removeEventListener('keydown', keyDown);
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

  function handleBrushDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!brushMode || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const point = readWordElement(event.target);
    if (!point) return;
    event.preventDefault();
    window.getSelection()?.removeAllRanges();
    dismissSelection();
    try { passageNode.current?.setPointerCapture(event.pointerId); } catch { /* Ignore capture error. */ }
    setStroke({ pointerId: event.pointerId, start: point, current: point });
  }

  function handleBrushMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!brushMode || !stroke || stroke.pointerId !== event.pointerId) return;
    const el = document.elementFromPoint(event.clientX, event.clientY);
    const point = readWordElement(el);
    if (!point) return;
    if (point.p === stroke.current.p && point.ws === stroke.current.ws) return;
    setStroke({ ...stroke, current: point });
  }

  function commitBrush(event: ReactPointerEvent<HTMLDivElement>) {
    if (!stroke || stroke.pointerId !== event.pointerId) return;
    try {
      if (passageNode.current?.hasPointerCapture(event.pointerId)) {
        passageNode.current.releasePointerCapture(event.pointerId);
      }
    } catch { /* Ignore release error. */ }
    const [from, to] = orderedBounds(stroke.start, stroke.current);
    const singleWord = from.p === to.p && from.ws === to.ws;
    const next = { ...highlights };
    for (let p = from.p; p <= to.p; p++) {
      const tokens = paragraphs[p]?.tokens ?? [];
      if (!tokens.length) continue;
      const start = p === from.p ? from.ws : 0;
      const end = p === to.p ? to.we : tokens[tokens.length - 1].end;
      const snapped = snapToWords(tokens, start, end);
      const currentMarks = next[p] ?? [];
      if (brushTool === 'erase') {
        next[p] = updateHighlights(currentMarks, snapped.start, snapped.end, undefined);
      } else if (singleWord && currentMarks.some((m) => m.color === brushTool && m.start <= snapped.start && m.end >= snapped.end)) {
        next[p] = updateHighlights(currentMarks, snapped.start, snapped.end, undefined);
      } else {
        next[p] = updateHighlights(currentMarks, snapped.start, snapped.end, brushTool);
      }
    }
    setStored({ key: storageKey, highlights: next });
    setStroke(null);
  }

  function toggleBrushMode() {
    setBrushMode((prev) => {
      const next = !prev;
      if (next) {
        window.getSelection()?.removeAllRanges();
        dismissSelection();
      } else {
        setStroke(null);
      }
      return next;
    });
  }

  function renderParagraph(tokens: WordToken[], index: number) {
    const marks = highlights[index] ?? [];
    const spotlight = evidence && evidence.index === index ? evidence : null;
    const paragraphHints = locatedHints.filter((item) => item.range.index === index);
    const previewBounds = stroke ? orderedBounds(stroke.start, stroke.current) : null;
    let attachedEvidenceRef = false;

    const hintEndTokens = new Map<number, ReadingHint[]>();
    for (const { hint, range } of paragraphHints) {
      const lastWord = [...tokens].reverse().find((t) => t.isWord && t.end > range.start && t.start < range.end);
      if (lastWord) {
        const list = hintEndTokens.get(lastWord.start) ?? [];
        list.push(hint);
        hintEndTokens.set(lastWord.start, list);
      }
    }

    return tokens.map((token) => {
      if (!token.isWord) return <Fragment key={token.start}>{token.text}</Fragment>;

      const mark = marks.find((m) => m.start <= token.start && m.end >= token.end);
      const inSpotlight = Boolean(spotlight && token.end > spotlight.start && token.start < spotlight.end);
      const inHint = paragraphHints.some(({ range }) => token.end > range.start && token.start < range.end);
      const inPreview = Boolean(
        previewBounds && index >= previewBounds[0].p && index <= previewBounds[1].p &&
        (index > previewBounds[0].p || token.end > previewBounds[0].ws) &&
        (index < previewBounds[1].p || token.start < previewBounds[1].we),
      );
      const isFirstEvidenceToken = inSpotlight && !attachedEvidenceRef;
      if (isFirstEvidenceToken) attachedEvidenceRef = true;

      const badgeHints = hintEndTokens.get(token.start);
      const commonProps = {
        className: 'practice-word' + (isFirstEvidenceToken ? ' practice-evidence-mark' : ''),
        'data-p': index,
        'data-ws': token.start,
        'data-we': token.end,
        'data-hint': inHint ? 'true' : undefined,
        'data-evidence': inSpotlight ? 'true' : undefined,
        'data-preview': inPreview ? brushTool : undefined,
        'data-evidence-label': isFirstEvidenceToken ? 'Câu ' + activeEvidence?.questionOrder : undefined,
      };

      const wordNode = mark ? (
        <mark
          {...commonProps}
          data-color={mark.color}
          ref={isFirstEvidenceToken ? evidenceMark : undefined}
          tabIndex={brushMode ? undefined : 0}
          role={brushMode ? undefined : 'button'}
          aria-label={brushMode ? undefined : 'Xóa đánh dấu: ' + token.text}
          onClick={() => {
            if (brushMode || window.getSelection()?.isCollapsed === false) return;
            setStored({ key: storageKey, highlights: { ...highlights, [index]: updateHighlights(marks, token.start, token.end, undefined) } });
          }}
          onKeyDown={(event) => {
            if (brushMode || (event.key !== 'Enter' && event.key !== ' ')) return;
            event.preventDefault();
            setStored({ key: storageKey, highlights: { ...highlights, [index]: updateHighlights(marks, token.start, token.end, undefined) } });
          }}
        >
          {token.text}
        </mark>
      ) : (
        <span {...commonProps} ref={isFirstEvidenceToken ? evidenceMark : undefined}>
          {token.text}
        </span>
      );

      if (!badgeHints?.length) return <Fragment key={token.start}>{wordNode}</Fragment>;

      return (
        <Fragment key={token.start}>
          {wordNode}
          {badgeHints.map((hint) => (
            <button
              key={hint.questionId}
              type="button"
              className="practice-hint-badge"
              data-active={openHint?.hint.questionId === hint.questionId ? 'true' : undefined}
              aria-label={'Xem gợi ý câu ' + hint.questionOrder}
              onClick={(event) => {
                event.stopPropagation();
                const rect = event.currentTarget.getBoundingClientRect();
                setOpenHint((prev) => prev?.hint.questionId === hint.questionId ? null : { hint, rect });
              }}
            >
              {hint.questionOrder}
            </button>
          ))}
        </Fragment>
      );
    });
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
      <div className="practice-controls" role="group" aria-label="Đánh dấu, gợi ý và cỡ chữ">
        {hints && hints.length > 0 && onToggleHintMode && (
          <button
            className="practice-button practice-hint-toggle"
            type="button"
            aria-pressed={Boolean(hintMode)}
            aria-label={hintMode ? 'Tắt gợi ý (Hint)' : 'Bật gợi ý (Hint)'}
            title={hintMode ? 'Tắt gợi ý (Hint)' : 'Bật gợi ý (Hint)'}
            onClick={onToggleHintMode}
          >
            <Lightbulb size={16} aria-hidden="true" />
            <span>Hint</span>
          </button>
        )}
        <button
          className="practice-button practice-brush-toggle"
          type="button"
          aria-pressed={brushMode}
          aria-label={brushMode ? 'Tắt bút tô 1 chạm' : 'Bật bút tô 1 chạm'}
          title="Chạm và kéo để tô theo từ"
          onClick={toggleBrushMode}
        >
          <Highlighter size={15} aria-hidden="true" />
          <span>Bút tô</span>
        </button>
        {brushMode && <div className="practice-brush-bar" role="group" aria-label="Chọn màu bút tô">
          <button type="button" className="practice-button" data-color="yellow" aria-pressed={brushTool === 'yellow'}
            onClick={() => setBrushTool('yellow')}>Vàng</button>
          <button type="button" className="practice-button" data-color="blue" aria-pressed={brushTool === 'blue'}
            onClick={() => setBrushTool('blue')}>Xanh</button>
          <button type="button" className="practice-button" aria-pressed={brushTool === 'erase'}
            onClick={() => setBrushTool('erase')}><Eraser size={14} aria-hidden="true" /> Xóa</button>
        </div>}
        <button className="practice-button" type="button" aria-label="Giảm cỡ chữ" disabled={fontSize <= 15}
          onClick={() => setFontSize((size) => size - 1)}>A<Minus size={13} aria-hidden="true" /></button>
        <button className="practice-button" type="button" aria-label="Tăng cỡ chữ" disabled={fontSize >= 21}
          onClick={() => setFontSize((size) => size + 1)}>A<Plus size={13} aria-hidden="true" /></button>
        <button className="practice-button" type="button" disabled={!Object.values(highlights).some((marks) => marks.length)}
          onClick={() => { setStored({ key: storageKey, highlights: {} }); dismissSelection(); }}>Xóa tất cả</button>
      </div>
    </div>
    <div
      className="practice-passage"
      ref={passageNode}
      data-spotlighting={Boolean(evidence)}
      data-brush={brushMode ? 'true' : undefined}
      onMouseUp={captureSelection}
      onTouchEnd={captureSelection}
      onPointerDown={handleBrushDown}
      onPointerMove={handleBrushMove}
      onPointerUp={commitBrush}
      onPointerCancel={commitBrush}
      onContextMenu={(event) => { if (brushMode) event.preventDefault(); }}
      style={{ '--practice-reading-size': fontSize + 'px' } as CSSProperties}
    >
      {paragraphs.length ? paragraphs.map(({ label, tokens }, index) => (
        <p key={index} data-has-evidence={evidence?.index === index ? 'true' : undefined}>
          <span className="practice-paragraph-label">[{label}]</span>{' '}
          <span ref={(element) => { if (element) textNodes.current.set(index, element); else textNodes.current.delete(index); }}>
            {renderParagraph(tokens, index)}
          </span>
        </p>
      )) : <p>Đề này chưa có bài đọc.</p>}
    </div>
    {selection && !brushMode && <div className="practice-selection-toolbar" ref={toolbar} role="group" aria-label="Đánh dấu phần đã chọn"
      style={{ left: 'clamp(119px, ' + (selection.rect.left + selection.rect.width / 2) + 'px, calc(100% - 119px))', top: Math.max(110, selection.rect.top) }}
      onPointerDown={(event) => { if (event.pointerType === 'mouse') event.preventDefault(); }}
      onKeyDown={(event) => { if (event.key === 'Escape') { window.getSelection()?.removeAllRanges(); dismissSelection(); } }}>
      <button className="practice-button" type="button" data-color="yellow" onClick={() => applySelection('yellow')}><Highlighter size={15} aria-hidden="true" /> Vàng</button>
      <button className="practice-button" type="button" data-color="blue" onClick={() => applySelection('blue')}><Highlighter size={15} aria-hidden="true" /> Xanh</button>
      <button className="practice-button" type="button" onClick={() => applySelection()}><Eraser size={15} aria-hidden="true" /> Xóa</button>
    </div>}
    {openHint && <div
      ref={hintPopover}
      className="practice-hint-popover"
      role="dialog"
      aria-label={'Gợi ý câu ' + openHint.hint.questionOrder}
      style={{
        left: 'clamp(16px, ' + Math.max(16, openHint.rect.left - 120) + 'px, calc(100vw - 316px))',
        top: Math.min(window.innerHeight - 190, Math.max(68, openHint.rect.bottom + 8)),
      }}
    >
      <header>
        <strong>Gợi ý Câu {openHint.hint.questionOrder}</strong>
        <button type="button" aria-label="Đóng gợi ý" onClick={() => setOpenHint(null)}><X size={15} aria-hidden="true" /></button>
      </header>
      <p>
        {(reviewMode ? (openHint.hint.explanation || openHint.hint.hintText) : openHint.hint.hintText)
          || `Đọc kỹ đoạn được đánh dấu để tìm thông tin cho câu ${openHint.hint.questionOrder}.`}
      </p>
    </div>}
  </section>;
}
