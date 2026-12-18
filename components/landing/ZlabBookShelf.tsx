'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRef } from 'react';
import { ZLAB_BOOK_SERIES } from './zlab-books';
import './zbook-shelf.css';

export { ZLAB_BOOK_SERIES, getTestIllustration, type ZlabBookItem } from './zlab-books';

export function ZlabBookShelf({
  heading = 'Bộ sách luyện đề ZLAB Teen Edition',
  subheading = 'Thiết kế riêng cho học sinh cấp 2 & cấp 3 — chọn cuốn bạn muốn luyện để vào kho đề miễn phí.',
  testCount,
}: {
  heading?: string;
  subheading?: string;
  testCount?: number;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  function scrollByCard(direction: -1 | 1) {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: direction * 280, behavior: 'smooth' });
  }

  return (
    <div className="zbook-section">
      <div className="zbook-head">
        <div>
          <h2>{heading}</h2>
          <p>{subheading}</p>
        </div>
        <div className="zbook-nav" aria-label="Điều hướng kệ sách">
          <button type="button" className="zbook-nav-btn" onClick={() => scrollByCard(-1)} aria-label="Cuộn sang trái">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button type="button" className="zbook-nav-btn" onClick={() => scrollByCard(1)} aria-label="Cuộn sang phải">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={trackRef} className="zbook-track">
        {ZLAB_BOOK_SERIES.map((book) => (
          <Link key={book.id} href={book.href} className="zbook-card">
            <div className="zbook-stage" style={{ background: book.stageBg }}>
              <div className="zbook-cover">
                <img src={book.coverSrc} alt={book.seriesTitle} />
                <span className="zbook-spine" aria-hidden="true" />
                <div className="zbook-masthead">
                  <span className="zbook-brand-pill">ZLAB Series</span>
                  <span className="zbook-cover-title">{book.shortTitle}</span>
                </div>
                <span className="zbook-vol">{book.vol}</span>
              </div>
            </div>

            <div className="zbook-meta">
              <span className="zbook-tag">{book.audienceTag}</span>
              <h3 className="zbook-title">{book.seriesTitle}</h3>
              <span className="zbook-sub">
                {testCount ? `${testCount} bài test mẫu · ` : ''}
                {book.subtitle}
              </span>
              <span className="zbook-cta">
                <span>Xem bài test</span>
                <ChevronRight size={15} aria-hidden="true" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
