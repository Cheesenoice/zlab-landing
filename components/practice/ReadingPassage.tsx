'use client';

import { Eraser, Eye, EyeOff, Highlighter, Lightbulb, Maximize2, Minimize2, Minus, Plus, X } from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { splitReadingParagraphs } from '@/lib/practice/passage';

type Color = 'yellow' | 'green';
type RailEdge = 'right' | 'left' | 'top' | 'bottom';
const RAIL_STORAGE_KEY = 'zlab_reading_rail_v1';
type Highlight = { start: number; end: number; color: Color };
type Highlights = Record<number, Highlight[]>;
type SelectionRange = { index: number; start: number; end: number };
type WordPoint = { p: number; ws: number; we: number };
type WordToken = { start: number; end: number; text: string; isWord: boolean };
type PointerState = {
  pointerId: number;
  startX: number;
  startY: number;
  startPoint: WordPoint;
  currentPoint: WordPoint;
  anchorMark: Highlight | null;
  mode: 'pending' | 'highlight' | 'scroll';
};
type EraserTarget = { p: number; mark: Highlight; rect: DOMRect };

export type ReadingEvidence = { questionOrder: number; quote?: string | null; paragraph?: number | null };
export type ReadingHint = {
  questionOrder: number;
  questionId: string;
  quote?: string | null;
  paragraph?: number | null;
  hintText?: string | null;
  explanation?: string | null;
};

function updateHighlights(highlights: Highlight[], start: number, end: number, color?: Color): Highlight[] {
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
  quizId, passage, activeEvidence, onClearEvidence, hints, hintMode, onToggleHintMode, reviewMode, fontSize = 17, onFontSizeChange,
}: {
  quizId: string;
  passage: string | null;
  activeEvidence?: ReadingEvidence | null;
  onClearEvidence?: () => void;
  hints?: ReadingHint[];
  hintMode?: boolean;
  onToggleHintMode?: () => void;
  reviewMode?: boolean;
  fontSize?: number;
  onFontSizeChange?: (nextSize: number) => void;
}) {
  const storageKey = 'zlab_highlights_' + quizId;
  const [stored, setStored] = useState<{ key: string; highlights: Highlights }>();
  const [brushColor, setBrushColor] = useState<Color>('yellow');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [fontOpen, setFontOpen] = useState(false);
  const [showHighlights, setShowHighlights] = useState(true);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [railEdge, setRailEdge] = useState<RailEdge>('right');
  const [railOffset, setRailOffset] = useState(14);
  const [railDrag, setRailDrag] = useState<{ x: number; y: number; previewEdge: RailEdge } | null>(null);
  const [stroke, setStroke] = useState<{ start: WordPoint; current: WordPoint } | null>(null);
  const [eraser, setEraser] = useState<EraserTarget | null>(null);
  const [openHint, setOpenHint] = useState<{ hint: ReadingHint; rect: DOMRect } | null>(null);

  const pointerRef = useRef<PointerState | null>(null);
  const sectionNode = useRef<HTMLElement>(null);
  const passageNode = useRef<HTMLDivElement>(null);
  const railNode = useRef<HTMLDivElement>(null);
  const railDragRef = useRef<{ pointerId: number; startX: number; startY: number; dragging: boolean } | null>(null);
  const suppressRailClick = useRef(false);
  const eraserNode = useRef<HTMLDivElement>(null);
  const hintPopover = useRef<HTMLDivElement>(null);
  const evidenceMark = useRef<HTMLElement>(null);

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
        const list = saved?.[index] as { start?: unknown; end?: unknown; color?: unknown }[] | undefined;
        if (Array.isArray(list)) {
          loaded[index] = list.reduce<Highlight[]>((valid, item) => {
            const color: Color | null = item?.color === 'yellow' ? 'yellow' : (item?.color === 'green' || item?.color === 'blue') ? 'green' : null;
            if (!item || typeof item.start !== 'number' || typeof item.end !== 'number' ||
              !Number.isInteger(item.start) || !Number.isInteger(item.end) ||
              item.start < 0 || item.end <= item.start || item.end > content.length || !color) return valid;
            return updateHighlights(valid, item.start, item.end, color);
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
    setShowHighlights(!hintMode);
    if (hintMode) setEraser(null);
    else setOpenHint(null);
  }, [hintMode]);

  useEffect(() => {
    function onPointerDownOutside(event: globalThis.PointerEvent) {
      if (!(event.target instanceof Node)) return;
      if ((pickerOpen || fontOpen) && railNode.current && !railNode.current.contains(event.target)) {
        setPickerOpen(false);
        setFontOpen(false);
      }
      if (eraser && eraserNode.current && !eraserNode.current.contains(event.target)) setEraser(null);
      if (hintPopover.current && !hintPopover.current.contains(event.target) &&
        !(event.target instanceof Element && event.target.closest('.practice-hint-badge'))) {
        setOpenHint(null);
      }
    }
    function onScrollOrResize() {
      setOpenHint(null);
      setEraser(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenHint(null);
        setEraser(null);
        setPickerOpen(false);
        setFontOpen(false);
      }
    }
    document.addEventListener('pointerdown', onPointerDownOutside, true);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('pointerdown', onPointerDownOutside, true);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [eraser, fontOpen, pickerOpen]);

  useEffect(() => {
    if (evidence) evidenceMark.current?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  }, [evidence]);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    setCanFullscreen(!standalone && Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen));
    function onFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    onFullscreenChange();
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { /* Fullscreen may be blocked by browser policy. */ }
  }

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(RAIL_STORAGE_KEY) ?? 'null') as { edge?: RailEdge; offset?: number } | null;
      if (saved?.edge && ['right', 'left', 'top', 'bottom'].includes(saved.edge)) setRailEdge(saved.edge);
      if (typeof saved?.offset === 'number' && Number.isFinite(saved.offset)) setRailOffset(Math.min(86, Math.max(12, saved.offset)));
    } catch { /* Storage unavailable. */ }
  }, []);

  function visibleReadingBounds() {
    const rect = sectionNode.current?.getBoundingClientRect();
    const left = Math.max(0, rect?.left ?? 0);
    const right = Math.min(window.innerWidth, rect?.right ?? window.innerWidth);
    const top = Math.max(60, rect?.top ?? 60);
    const bottom = Math.min(window.innerHeight, rect?.bottom ?? window.innerHeight);
    return {
      left,
      right: Math.max(left + 120, right),
      top,
      bottom: Math.max(top + 120, bottom),
    };
  }

  function nearestRailEdge(cx: number, cy: number, bounds: ReturnType<typeof visibleReadingBounds>): RailEdge {
    const distances: [RailEdge, number][] = [
      ['right', Math.abs(bounds.right - cx)],
      ['left', Math.abs(cx - bounds.left)],
      ['top', Math.abs(cy - bounds.top)],
      ['bottom', Math.abs(bounds.bottom - cy)],
    ];
    distances.sort((a, b) => a[1] - b[1]);
    return distances[0][0];
  }

  function clampRailOffset(edge: RailEdge, cx: number, cy: number, bounds: ReturnType<typeof visibleReadingBounds>) {
    if (edge === 'left' || edge === 'right') {
      const h = Math.max(1, bounds.bottom - bounds.top);
      return Math.round(Math.min(86, Math.max(12, ((cy - bounds.top) / h) * 100)));
    }
    const w = Math.max(1, bounds.right - bounds.left);
    return Math.round(Math.min(86, Math.max(12, ((cx - bounds.left) / w) * 100)));
  }

  function beginRailDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    if (event.target instanceof Element && event.target.closest('.practice-color-swatches, .practice-font-popover')) return;
    railDragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, dragging: false };
  }

  function moveRailDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const state = railDragRef.current;
    if (!state || state.pointerId !== event.pointerId) return;
    if (!state.dragging) {
      if (Math.hypot(event.clientX - state.startX, event.clientY - state.startY) < 8) return;
      state.dragging = true;
      setPickerOpen(false);
      setFontOpen(false);
      try { railNode.current?.setPointerCapture(event.pointerId); } catch { /* Ignore capture error. */ }
    }
    event.preventDefault();
    const bounds = visibleReadingBounds();
    const x = Math.min(bounds.right - 26, Math.max(bounds.left + 26, event.clientX));
    const y = Math.min(bounds.bottom - 26, Math.max(bounds.top + 26, event.clientY));
    setRailDrag({ x, y, previewEdge: nearestRailEdge(x, y, bounds) });
  }

  function endRailDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const state = railDragRef.current;
    if (!state || state.pointerId !== event.pointerId) return;
    railDragRef.current = null;
    if (!state.dragging) return;
    try {
      if (railNode.current?.hasPointerCapture(event.pointerId)) {
        railNode.current.releasePointerCapture(event.pointerId);
      }
    } catch { /* Ignore release error. */ }
    const bounds = visibleReadingBounds();
    const x = Math.min(bounds.right - 26, Math.max(bounds.left + 26, event.clientX));
    const y = Math.min(bounds.bottom - 26, Math.max(bounds.top + 26, event.clientY));
    const nextEdge = nearestRailEdge(x, y, bounds);
    const nextOffset = clampRailOffset(nextEdge, x, y, bounds);
    setRailEdge(nextEdge);
    setRailOffset(nextOffset);
    setRailDrag(null);
    suppressRailClick.current = true;
    window.setTimeout(() => { suppressRailClick.current = false; }, 120);
    try { localStorage.setItem(RAIL_STORAGE_KEY, JSON.stringify({ edge: nextEdge, offset: nextOffset })); } catch { /* Ignore storage error. */ }
  }

  function effectiveStartPoint(state: PointerState, current: WordPoint): WordPoint {
    if (!state.anchorMark || state.anchorMark.color !== brushColor) return state.startPoint;
    if (current.p > state.startPoint.p || (current.p === state.startPoint.p && current.we >= state.anchorMark.end)) {
      return { p: state.startPoint.p, ws: state.anchorMark.start, we: state.anchorMark.end };
    }
    return { p: state.startPoint.p, ws: state.anchorMark.start, we: state.anchorMark.end };
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest('.practice-hint-badge')) return;
    const point = readWordElement(event.target);
    if (!point) return;
    setPickerOpen(false);
    const anchorMark = (highlights[point.p] ?? []).find((m) => m.start <= point.ws && m.end >= point.we) ?? null;
    pointerRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPoint: point,
      currentPoint: point,
      anchorMark,
      mode: 'pending',
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const state = pointerRef.current;
    if (!state || state.pointerId !== event.pointerId || state.mode === 'scroll') return;

    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;

    if (state.mode === 'pending') {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx) * 1.15) {
        state.mode = 'scroll';
        setStroke(null);
        return;
      }
      if (Math.abs(dx) >= 6 && Math.abs(dx) >= Math.abs(dy) * 0.85) {
        state.mode = 'highlight';
        setEraser(null);
        if (passageNode.current) passageNode.current.style.touchAction = 'none';
        try { passageNode.current?.setPointerCapture(event.pointerId); } catch { /* Ignore capture error. */ }
        setStroke({ start: effectiveStartPoint(state, state.currentPoint), current: state.currentPoint });
      } else {
        return;
      }
    }

    event.preventDefault();
    const el = document.elementFromPoint(event.clientX, event.clientY);
    const point = readWordElement(el);
    if (!point) return;
    if (point.p === state.currentPoint.p && point.ws === state.currentPoint.ws) return;
    state.currentPoint = point;
    setStroke({ start: effectiveStartPoint(state, point), current: point });
  }

  function resetTouchAction() {
    if (passageNode.current) passageNode.current.style.touchAction = '';
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const state = pointerRef.current;
    if (!state || state.pointerId !== event.pointerId) return;
    pointerRef.current = null;
    resetTouchAction();
    try {
      if (passageNode.current?.hasPointerCapture(event.pointerId)) {
        passageNode.current.releasePointerCapture(event.pointerId);
      }
    } catch { /* Ignore release error. */ }

    if (state.mode === 'scroll') {
      setStroke(null);
      return;
    }

    if (state.mode === 'highlight') {
      const startAnchor = effectiveStartPoint(state, state.currentPoint);
      const [from, to] = orderedBounds(startAnchor, state.currentPoint);
      const next = { ...highlights };
      for (let p = from.p; p <= to.p; p++) {
        const tokens = paragraphs[p]?.tokens ?? [];
        if (!tokens.length) continue;
        const rawStart = p === from.p ? from.ws : 0;
        const rawEnd = p === to.p ? to.we : tokens[tokens.length - 1].end;
        const snapped = snapToWords(tokens, rawStart, rawEnd);
        next[p] = updateHighlights(next[p] ?? [], snapped.start, snapped.end, brushColor);
      }
      setStored({ key: storageKey, highlights: next });
      setShowHighlights(true);
      setStroke(null);
      return;
    }

    // Clean single tap (< 6px): if word is already highlighted -> open Eraser icon; else highlight word separately.
    const tapped = state.startPoint;
    const currentMarks = highlights[tapped.p] ?? [];
    const existingMark = showHighlights ? currentMarks.find((m) => m.start <= tapped.ws && m.end >= tapped.we) : undefined;
    if (existingMark) {
      const targetEl = document.elementFromPoint(event.clientX, event.clientY);
      const rect = (targetEl instanceof Element ? targetEl.closest('mark') ?? targetEl : null)?.getBoundingClientRect()
        ?? new DOMRect(event.clientX - 18, event.clientY - 18, 36, 24);
      setEraser({ p: tapped.p, mark: existingMark, rect });
      return;
    }

    setEraser(null);
    setShowHighlights(true);
    setStored({
      key: storageKey,
      highlights: { ...highlights, [tapped.p]: updateHighlights(currentMarks, tapped.ws, tapped.we, brushColor) },
    });
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    const state = pointerRef.current;
    if (!state || state.pointerId !== event.pointerId) return;
    pointerRef.current = null;
    resetTouchAction();
    setStroke(null);
    try {
      if (passageNode.current?.hasPointerCapture(event.pointerId)) {
        passageNode.current.releasePointerCapture(event.pointerId);
      }
    } catch { /* Ignore release error. */ }
  }

  function removeEraserHighlight() {
    if (!eraser) return;
    const { p, mark } = eraser;
    const currentMarks = highlights[p] ?? [];
    setStored({
      key: storageKey,
      highlights: { ...highlights, [p]: updateHighlights(currentMarks, mark.start, mark.end, undefined) },
    });
    setEraser(null);
  }

  function renderParagraph(tokens: WordToken[], index: number) {
    const marks = showHighlights ? (highlights[index] ?? []) : [];
    const spotlight = evidence && evidence.index === index ? evidence : null;
    const paragraphHints = locatedHints.filter((item) => item.range.index === index);
    const previewBounds = stroke ? orderedBounds(stroke.start, stroke.current) : null;
    const inPreviewParagraph = Boolean(previewBounds && index >= previewBounds[0].p && index <= previewBounds[1].p);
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

    function isTokenInPreview(token: WordToken) {
      if (!inPreviewParagraph || !previewBounds) return false;
      const [from, to] = previewBounds;
      if (index > from.p && index < to.p) return true;
      if (index === from.p && index === to.p) return token.end > from.ws && token.start < to.we;
      if (index === from.p) return token.end > from.ws;
      return token.start < to.we;
    }

    function renderToken(token: WordToken): ReactNode {
      const inPreview = isTokenInPreview(token);
      const inHint = paragraphHints.some(({ range }) => token.end > range.start && token.start < range.end);
      if (!token.isWord) {
        return (inPreview || inHint)
          ? <span className="practice-space" data-preview={inPreview ? brushColor : undefined} data-hint={inHint ? 'true' : undefined}>{token.text}</span>
          : token.text;
      }
      const inSpotlight = Boolean(spotlight && token.end > spotlight.start && token.start < spotlight.end);
      const isFirstEvidenceToken = inSpotlight && !attachedEvidenceRef;
      if (isFirstEvidenceToken) attachedEvidenceRef = true;
      const badgeHints = hintEndTokens.get(token.start);

      const wordSpan = (
        <span
          className={'practice-word' + (isFirstEvidenceToken ? ' practice-evidence-mark' : '')}
          ref={isFirstEvidenceToken ? evidenceMark : undefined}
          data-p={index}
          data-ws={token.start}
          data-we={token.end}
          data-hint={inHint ? 'true' : undefined}
          data-evidence={inSpotlight ? 'true' : undefined}
          data-preview={inPreview ? brushColor : undefined}
          data-evidence-label={isFirstEvidenceToken ? 'Câu ' + activeEvidence?.questionOrder : undefined}
        >
          {token.text}
        </span>
      );

      if (!badgeHints?.length) return wordSpan;
      return (
        <>
          {wordSpan}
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
        </>
      );
    }

    // Group consecutive tokens inside the same Highlight interval into one continuous <mark>.
    const nodes: ReactNode[] = [];
    let i = 0;
    while (i < tokens.length) {
      const token = tokens[i];
      const mark = marks.find((m) => token.end > m.start && token.start < m.end);
      if (!mark) {
        nodes.push(<Fragment key={token.start}>{renderToken(token)}</Fragment>);
        i++;
        continue;
      }
      const group: WordToken[] = [];
      while (i < tokens.length && tokens[i].end > mark.start && tokens[i].start < mark.end) {
        group.push(tokens[i]);
        i++;
      }
      nodes.push(
        <mark key={'hl-' + mark.start} className="practice-hl-group" data-color={mark.color}>
          {group.map((item) => <Fragment key={item.start}>{renderToken(item)}</Fragment>)}
        </mark>,
      );
    }
    return nodes;
  }

  const effectiveRailEdge = railDrag?.previewEdge ?? railEdge;
  const railStyle: CSSProperties = railDrag
    ? { left: railDrag.x + 'px', top: railDrag.y + 'px', right: 'auto', bottom: 'auto' }
    : { '--rail-offset': railOffset } as CSSProperties;

  return <section id="practice-reading" ref={sectionNode} className="practice-pane practice-reading" aria-label="Bài đọc" tabIndex={0}>
    <div
      className="practice-reading-rail"
      ref={railNode}
      role="group"
      aria-label="Công cụ bài đọc"
      data-edge={effectiveRailEdge}
      data-dragging={railDrag ? 'true' : undefined}
      style={railStyle}
      onPointerDown={beginRailDrag}
      onPointerMove={moveRailDrag}
      onPointerUp={endRailDrag}
      onPointerCancel={endRailDrag}
      onContextMenu={(event) => event.preventDefault()}
      onClickCapture={(event) => {
        if (suppressRailClick.current) {
          event.stopPropagation();
          event.preventDefault();
        }
      }}
    >
      {hints && hints.length > 0 && onToggleHintMode && (
        <button
          className="practice-rail-button practice-hint-toggle"
          type="button"
          aria-pressed={Boolean(hintMode)}
          aria-label={hintMode ? 'Tắt gợi ý' : 'Bật gợi ý'}
          title={hintMode ? 'Tắt gợi ý' : 'Bật gợi ý'}
          onClick={onToggleHintMode}
        >
          <Lightbulb size={18} aria-hidden="true" />
        </button>
      )}
      <div className="practice-rail-picker">
        <button
          className="practice-rail-button practice-highlighter-btn"
          type="button"
          data-color={brushColor}
          aria-expanded={pickerOpen}
          aria-label="Chọn màu highlight"
          title="Chọn màu highlight"
          onClick={() => { setPickerOpen((open) => !open); setFontOpen(false); }}
        >
          <Highlighter size={18} aria-hidden="true" />
        </button>
        {pickerOpen && (
          <div className="practice-color-swatches" role="group" aria-label="Bảng màu highlight">
            <button
              type="button"
              className="practice-color-swatch"
              data-color="yellow"
              aria-pressed={brushColor === 'yellow'}
              aria-label="Màu vàng"
              onClick={() => { setBrushColor('yellow'); setShowHighlights(true); setPickerOpen(false); }}
            />
            <button
              type="button"
              className="practice-color-swatch"
              data-color="green"
              aria-pressed={brushColor === 'green'}
              aria-label="Màu xanh lá"
              onClick={() => { setBrushColor('green'); setShowHighlights(true); setPickerOpen(false); }}
            />
            <button
              type="button"
              className="practice-swatch-eye"
              aria-pressed={!showHighlights}
              aria-label={showHighlights ? 'Ẩn highlight' : 'Hiện highlight'}
              title={showHighlights ? 'Ẩn highlight' : 'Hiện highlight'}
              onClick={() => {
                setShowHighlights((visible) => {
                  if (visible) setEraser(null);
                  return !visible;
                });
              }}
            >
              {showHighlights ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
            </button>
          </div>
        )}
      </div>
      {onFontSizeChange && (
        <div className="practice-rail-picker">
          <button
            className="practice-rail-button practice-font-btn"
            type="button"
            aria-expanded={fontOpen}
            aria-label="Cỡ chữ"
            title="Cỡ chữ"
            onClick={() => { setFontOpen((open) => !open); setPickerOpen(false); }}
          >
            <span aria-hidden="true">A</span>
          </button>
          {fontOpen && (
            <div className="practice-font-popover" role="group" aria-label="Điều chỉnh cỡ chữ">
              <button
                type="button"
                aria-label="Giảm cỡ chữ"
                disabled={fontSize <= 8}
                onClick={() => onFontSizeChange(fontSize - 1)}
              >
                <Minus size={15} aria-hidden="true" />
              </button>
              <span className="practice-font-value">{fontSize}px</span>
              <button
                type="button"
                aria-label="Tăng cỡ chữ"
                disabled={fontSize >= 22}
                onClick={() => onFontSizeChange(fontSize + 1)}
              >
                <Plus size={15} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
      {canFullscreen && (
        <button
          className="practice-rail-button practice-fullscreen-btn"
          type="button"
          aria-pressed={isFullscreen}
          aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
          title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
          onClick={() => void toggleFullscreen()}
        >
          {isFullscreen ? <Minimize2 size={17} aria-hidden="true" /> : <Maximize2 size={17} aria-hidden="true" />}
        </button>
      )}
    </div>

    {evidence && activeEvidence && (
      <div className="practice-evidence-banner">
        <span>Đang định vị Câu {activeEvidence.questionOrder}</span>
        {onClearEvidence && (
          <button type="button" aria-label="Tắt định vị đáp án" onClick={onClearEvidence}>
            <X size={13} aria-hidden="true" />
          </button>
        )}
      </div>
    )}

    <div className="practice-reading-scroll">
      <div
        className="practice-passage"
        ref={passageNode}
        data-spotlighting={Boolean(evidence)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onContextMenu={(event) => event.preventDefault()}
      >
        {paragraphs.length ? paragraphs.map(({ label, tokens }, index) => (
          <p key={index} data-has-evidence={evidence?.index === index ? 'true' : undefined}>
            <span className="practice-paragraph-label">[{label}]</span>{' '}
            <span>{renderParagraph(tokens, index)}</span>
          </p>
        )) : <p>Đề này chưa có bài đọc.</p>}
      </div>
    </div>

    {eraser && (
      <div
        ref={eraserNode}
        className="practice-eraser-popover"
        style={{
          left: 'clamp(28px, ' + (eraser.rect.left + eraser.rect.width / 2) + 'px, calc(100vw - 28px))',
          top: Math.max(66, eraser.rect.top - 8),
        }}
      >
        <button
          type="button"
          className="practice-eraser-btn"
          aria-label="Xóa highlight"
          title="Xóa highlight"
          onClick={removeEraserHighlight}
        >
          <Eraser size={17} aria-hidden="true" />
        </button>
      </div>
    )}

    {openHint && (
      <div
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
      </div>
    )}
  </section>;
}
