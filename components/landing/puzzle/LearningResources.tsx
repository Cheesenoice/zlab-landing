import Image from 'next/image';
import { ArrowUpRight, Clock3, MoveRight } from 'lucide-react';
import { publishedPosts, sampleQuizzes, webUrl } from '@/lib/public/data';
import { ZLAB_BOOK_SERIES } from '../zlab-books';
import { TimerSticker } from './Stationery';
import { Pushpin } from './classroom/Drawings';
import s from './learning-resources.module.css';

// A volume opens its matching published sample. Retired samples fall back to the library.
const sampleByBook: Record<string, string> = {
  'zlab-reading-vol1': 'quiz-ielts-reading-urban',
  'zlab-listening-vol2': 'quiz-ielts-listening-library',
  'zlab-cambridge-vol3': 'quiz-ket-sample',
  'zlab-vocab-vol4': 'quiz-ielts-sample',
};

export function FreeTests() {
  const tests = sampleQuizzes().filter(test => test.question_count > 0);
  return (
    <section id="kho-de" className={s.library} aria-labelledby="test-heading">
      <div className={s.head}>
        <div>
          <h2 id="test-heading">Kho đề <em>miễn phí</em></h2>
        </div>
        <a href="/tests">Xem tất cả đề <ArrowUpRight size={18} /></a>
      </div>
      <div className={s.shelf}>
        <TimerSticker className={s.timer} />
        <h3>Bộ sách luyện đề <span lang="en">ZLAB Teen Edition</span></h3>
        <div className={s.books}>
          {ZLAB_BOOK_SERIES.map(book => {
            const sample = tests.find(test => test.id === sampleByBook[book.id]);
            return (
              <a key={book.id} href={sample ? '/tests/' + encodeURIComponent(sample.id) : book.href}
                aria-label={sample ? 'Làm đề ' + sample.title + ', ' + sample.duration_minutes + ' phút' : 'Vào kho đề ' + book.shortTitle}>
                <div className={s.cover}>
                  <Image src={book.coverSrc} alt="" width={450} height={600} />
                  <div className={s.coverText}>
                    <small>{book.vol}</small>
                    <strong lang="en">{book.shortTitle}</strong>
                  </div>
                </div>
                <span className={s.start}>
                  {sample ? <><Clock3 size={15} />{sample.duration_minutes} phút</> : 'Vào kho đề'}
                  <ArrowUpRight size={17} />
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const art: Record<string, string> = {
  'lo-trinh-pre-ielts-nha-be': 'students-group',
  'hoc-tu-vung-ielts-theo-cum-tu-ngu-canh': 'reading-lab',
  'ielts-speaking-part-1-mo-rong-cau-tra-loi': 'speaking-1on1',
  'ielts-writing-task-2-doan-van-mach-lac': 'hero-classroom',
};

export function ReadingCorner() {
  const articles = publishedPosts().slice(0, 4);
  return (
    <section className={s.reading} id="goc-tu-hoc" aria-labelledby="reading-heading">
      <div className={s.head}>
        <h2 id="reading-heading">Góc <em>tự học</em></h2>
        <a href="/blog">Tất cả bài viết <ArrowUpRight size={18} /></a>
      </div>
      <div className={s.articles}>
        {articles.map((article, index) => {
          const source = webUrl(article.cover_image) ?? '/assets/demo/' + (art[article.slug] ?? 'cambridge-class') + '.jpg';
          return (
            <article key={article.id}>
              {index === 0 && <Pushpin className={s.pin} />}
              <a href={'/blog/' + encodeURIComponent(article.slug)}>
                <div className={s.visual}>
                  <img src={source} alt="" loading="lazy" />
                  {index === 0 && <span>Đọc bài viết <ArrowUpRight size={17} /></span>}
                </div>
                <div className={s.copy}>
                  <div className={s.meta}>
                    <span>{article.category}</span>
                    <small>{Math.max(1, Math.ceil(article.text_length / 950))} phút đọc</small>
                  </div>
                  <h3>{article.title}</h3>
                  {index === 0 && article.excerpt && <p>{article.excerpt}</p>}
                </div>
                {index !== 0 && <MoveRight className={s.arrow} size={21} />}
              </a>
            </article>
          );
        })}
      </div>
      {!articles.length && <p>Trong lúc chờ bài viết mới, bạn có thể <a href="/tests">luyện đề miễn phí</a>.</p>}
    </section>
  );
}
