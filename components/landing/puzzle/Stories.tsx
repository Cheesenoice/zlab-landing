'use client';

import Image from 'next/image';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { animate, type AnimationPlaybackControls } from 'motion';
import { ArrowLeft, ArrowRight, Maximize2, X } from 'lucide-react';
import { Medal } from './Stationery';
import s from './stories.module.css';

import type { StudentStory } from './stories-data';

const stationery = [
  ['#99ebd8', '#ffb9d9'], ['#ffea85', '#a9dafe'], ['#ffc9a7', '#99ebd8'],
  ['#bce1ff', '#ffdc55'], ['#ffd0e2', '#a5eedc'], ['#d6cbff', '#ffdc55'],
];
// Keep adjacent notes distinct, including the last-to-first transition.
function pickColors(stories: StudentStory[]) {
  const colors = new Map<string, string[]>();
  stories.forEach(({ id }, i) => {
    const previous = i ? colors.get(stories[i - 1].id) : undefined;
    const before = i > 1 ? colors.get(stories[i - 2].id) : undefined;
    const first = i >= stories.length - 2 ? colors.get(stories[0].id) : undefined;
    const second = i === stories.length - 1 && i > 1 ? colors.get(stories[1].id) : undefined;
    const choices = stationery.filter(pair => ![previous, before, first, second].includes(pair));
    colors.set(id, choices[Math.floor(Math.random() * choices.length)]);
  });
  return colors;
}

function Poster({ story }: { story: StudentStory }) {
  return story.ratio ? (
    <span className={s.corrected} style={{ '--ratio': story.ratio } as CSSProperties}>
      <Image src={story.src} alt={story.name + ' · ' + story.result} fill draggable={false} />
    </span>
  ) : (
    <img src={story.src} alt={story.name + ' · ' + story.result} draggable={false} />
  );
}

const slideDuration = 2250;

export function Stories({ stories }: { stories: StudentStory[] }) {
  if (!stories.length) return null;
  return <Deck key={JSON.stringify(stories.map(story => story.id))} stories={stories} />;
}

function Deck({ stories }: { stories: StudentStory[] }) {
  const total = stories.length;
  const wrap = (value: number) => ((value % total) + total) % total;
  const [colors, setColors] = useState(new Map<string, string[]>());
  useLayoutEffect(() => {
    setColors(pickColors(stories));
  }, [stories]);
  const [index, setIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(false);
  const [holding, setHolding] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [wheeling, setWheeling] = useState(false);
  const gallery = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const animation = useRef<AnimationPlaybackControls | null>(null);
  const previousIndex = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const activeCard = useRef<HTMLButtonElement>(null);
  const start = useRef<{ x: number; y: number; id: number; time: number; width: number; position: number } | null>(null);
  const swiped = useRef(false);
  const swipeDuration = useRef(0);
  const current = stories[index];
  const playing = total > 1 && inView && visible && !holding && !wheeling && !expanded;

  // Keep the old visual position through React's index change, then glide to center.
  function settle(step: number, duration = 0) {
    animation.current?.stop();
    const deck = stack.current!;
    const from = Number(deck.style.getPropertyValue('--drag')) + step;
    if (!from) {
      deck.style.removeProperty('--drag');
      return;
    }
    deck.style.setProperty('--drag', String(from));
    animation.current = animate(from, 0, {
      duration: duration || 1.75,
      ease: duration ? [0.16, 0.8, 0.32, 1] : [0.36, 0.1, 0.25, 1],
      onUpdate: value => deck.style.setProperty('--drag', String(value)),
      onComplete: () => deck.style.removeProperty('--drag'),
    });
  }

  useLayoutEffect(() => {
    const delta = index - previousIndex.current;
    const step = delta > total / 2 ? delta - total : delta < -total / 2 ? delta + total : delta;
    previousIndex.current = index;
    if (step) settle(step, swipeDuration.current);
    swipeDuration.current = 0;
    return () => animation.current?.stop();
  }, [index]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(stack.current!);
    const updateVisibility = () => setVisible(!document.hidden);
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setIndex(previous => wrap(previous + 1)), slideDuration);
    return () => window.clearTimeout(timer);
  }, [playing, index]);

  function move(step: number) {
    if (activeCard.current === document.activeElement) {
      requestAnimationFrame(() => activeCard.current?.focus({ preventScroll: true }));
    }
    setIndex(previous => wrap(previous + step));
  }

  useEffect(() => {
    const region = gallery.current;
    if (!region || total < 2) return;
    let last = -Infinity;
    let direction = 0;
    let distance = 0;
    let peak = 0;
    let previous = 0;
    let switched = false;
    let resume = 0;

    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.metaKey || start.current || event.defaultPrevented) return;
      const { deltaMode, deltaX, deltaY, shiftKey, timeStamp } = event;
      const dx = shiftKey && Math.abs(deltaY) > Math.abs(deltaX) ? deltaY : deltaX;
      if (!dx || (!shiftKey && Math.abs(dx) <= Math.abs(deltaY))) return;
      event.preventDefault();
      const amount = Math.abs(dx) * (deltaMode === 1 ? 16 : deltaMode === 2 ? 100 : 1);
      const step = Math.sign(dx);
      // A fresh push can start while the previous flick is still decelerating.
      const renewed = previous < peak * 0.55 && amount >= Math.max(5, previous * 1.8);
      const notch = deltaMode !== 0 || (shiftKey && amount >= 40);
      if (notch || step !== direction || timeStamp - last > 75 || renewed) {
        switched = false;
        distance = peak = 0;
      }
      last = timeStamp;
      direction = step;
      previous = amount;
      peak = Math.max(peak, amount);
      distance += amount;
      window.clearTimeout(resume);
      setWheeling(true);
      resume = window.setTimeout(() => setWheeling(false), 350);
      if (switched || distance < 15) return;
      switched = true;
      swipeDuration.current = 0.32;
      move(step);
    }

    region.addEventListener('wheel', wheel, { passive: false });
    return () => {
      region.removeEventListener('wheel', wheel);
      window.clearTimeout(resume);
    };
  }, [total]);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  }

  function begin(event: PointerEvent<HTMLElement>) {
    if (total === 1 || !event.isPrimary || event.button !== 0) return;
    swiped.current = false;
    setHolding(true);
    animation.current?.stop();
    const position = Number(stack.current!.style.getPropertyValue('--drag'));
    start.current = {
      x: event.clientX, y: event.clientY, id: event.pointerId,
      time: event.timeStamp, width: stack.current!.offsetWidth, position,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function drag(event: PointerEvent<HTMLElement>) {
    const origin = start.current;
    if (!origin || event.pointerId !== origin.id) return;
    const dx = event.clientX - origin.x;
    if (!swiped.current && Math.abs(dx) < Math.max(7, Math.abs(event.clientY - origin.y))) return;
    swiped.current = true;
    if (expanded) return;
    const deck = stack.current!;
    const progress = Math.min(1, Math.max(-1, origin.position + dx / origin.width));
    deck.dataset.dragging = 'true';
    deck.style.setProperty('--drag', String(progress));
  }

  function release(step = 0, duration = 0.2) {
    start.current = null;
    setHolding(false);
    const deck = stack.current!;
    delete deck.dataset.dragging;
    if (step) {
      swipeDuration.current = duration;
      move(step);
    } else {
      settle(0, duration);
    }
  }

  function finish(event: PointerEvent<HTMLElement>) {
    const origin = start.current;
    if (!origin || origin.id !== event.pointerId) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    const speed = Math.abs(dx) / Math.max(1, event.timeStamp - origin.time);
    if (Math.abs(dx) > Math.abs(dy) && (Math.abs(dx) > origin.width * 0.2 || (Math.abs(dx) > 16 && speed > 0.45))) {
      swiped.current = true;
      // A swipe may catch autoplay before the new index is visually centered.
      const target = Math.round(origin.position) + Math.sign(dx);
      release(-Math.max(-1, Math.min(1, target)), Math.max(0.16, 0.28 - speed * 0.1));
    } else release();
  }

  const swipe = {
    onPointerDown: begin, onPointerMove: drag, onPointerUp: finish,
    onPointerCancel: () => release(),
    onLostPointerCapture: (event: PointerEvent) => {
      if (start.current?.id === event.pointerId) release();
    },
  };
  const controls = total > 1 && (
    <div className={s.controls}>
      <button type="button" aria-label="Thành tích trước" onClick={() => move(-1)}><ArrowLeft /></button>
      <span aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
        {String(index + 1).padStart(2, '0')} / {total}
        <span className="sr-only"> · {current.name} · {current.result}</span>
      </span>
      <button type="button" aria-label="Thành tích tiếp theo" onClick={() => move(1)}><ArrowRight /></button>
    </div>
  );

  return (
    <div ref={gallery} className={s.gallery} role="region" aria-roledescription="băng chuyền" aria-labelledby="achievements" onKeyDown={onKeyDown}>
      <h2 id="achievements">Thành tích <em>học viên</em></h2>
      <div className={s.viewport}>
        <div className={s.stack} ref={stack}>
          {(total === 1 ? [0] : [-2, -1, 0, 1, 2]).map(offset => {
            const position = wrap(index + offset);
            const story = stories[position];
            const [paper, tape] = colors.get(story.id) ?? stationery[position % stationery.length];
            const active = offset === 0;
            return (
              <button key={total < 5 ? offset : story.id} type="button" className={s.card} data-offset={offset} style={{ '--paper': paper, '--tape': tape } as CSSProperties}
                aria-hidden={Math.abs(offset) === 2}
                ref={active ? activeCard : undefined} tabIndex={active ? 0 : -1}
                aria-label={(active ? 'Phóng to ảnh ' : 'Xem ') + story.name + ' · ' + story.result}
                {...swipe}
                onClick={event => {
                  if (event.detail && swiped.current) return;
                  if (active) {
                    setExpanded(true);
                    dialog.current?.showModal();
                  }
                  else move(offset);
                }}>
                <span className={s.media}>
                  <Poster story={story} />
                </span>
                <span className={s.caption}>
                  <strong>{story.name}</strong>
                  <span>{story.result}</span>
                </span>
                <span className={s.zoom}><Maximize2 size={17}/></span>
              </button>
            );
          })}
        </div>
      </div>
      <Medal className={s.piece}/>
      {controls}
      <dialog ref={dialog} className={s.viewer} aria-label="Xem ảnh thành tích"
        onClose={() => setExpanded(false)}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <button type="button" className={s.close} aria-label="Đóng ảnh" onClick={() => dialog.current?.close()}><X /></button>
        <div className={s.large} {...swipe}>
          <div className={s.enlarged} key={current.src}><Poster story={current} /></div>
        </div>
        {controls}
      </dialog>
    </div>
  );
}
