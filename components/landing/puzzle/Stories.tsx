'use client';

import Image from 'next/image';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Quote } from 'lucide-react';
import s from './puzzle.module.css';

const stories = [
  {
    name: 'Kiều Phụng',
    score: 'IELTS 7.0',
    file: 'kieu-phung',
    quote: 'Em quyết định học IELTS vì muốn có thêm lợi thế xét tuyển đại học. Khi đạt 7.0 IELTS, em đã có thêm cơ hội để bước vào Đại học Bách Khoa.',
  },
  {
    name: 'Phương Uyên',
    score: 'IELTS 6.0',
    file: 'phuong-uyen',
    quote: 'Mình từng nghĩ IELTS chỉ dành cho những bạn học giỏi tiếng Anh. Nhưng giờ mình đã chứng minh rằng chỉ cần đúng phương pháp, 6.0 Overall hoàn toàn có thể đạt được.',
  },
  {
    name: 'Lê Tự Anh Khoa',
    score: '10/10 Tiếng Anh tuyển sinh lớp 10',
    file: 'anh-khoa',
    quote: 'Nhờ sự đồng hành tận tâm của các thầy cô tại Anh ngữ ZLAB, mình đã đạt 10/10 môn Tiếng Anh trong kỳ thi Tuyển sinh 10 và trúng tuyển THPT Chuyên Lê Hồng Phong.',
  },
];

export function Stories() {
  const [index, setIndex] = useState(0);
  const story = stories[index];
  return (
    <div className={s.story}>
      <Image src={'/assets/' + story.file + '.jpg'} alt={'Poster thành tích của ' + story.name} width={380} height={570} />
      <div>
        <p className={s.label}>Thành tích học viên</p>
        <h2>Học viên ZLAB chia sẻ</h2>
        <Quote fill="currentColor" size={38} />
        <div aria-live="polite">
          <blockquote>{story.quote}</blockquote>
          <h3>{story.name}</h3>
          <b>{story.score}</b>
        </div>
        <div className={s.controls}>
          <button type="button" aria-label="Học viên trước" onClick={() => setIndex((index + stories.length - 1) % stories.length)}>
            <ArrowLeft />
          </button>
          {index + 1} / {stories.length}
          <button type="button" aria-label="Học viên tiếp theo" onClick={() => setIndex((index + 1) % stories.length)}>
            <ArrowRight />
          </button>
        </div>
      </div>
    </div>
  );
}
