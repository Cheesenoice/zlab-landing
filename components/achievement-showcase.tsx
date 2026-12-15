'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, ArrowRight, ArrowUpRight, Expand, X } from 'lucide-react';
import { useRef } from 'react';

const students = [
  { name: 'Kiều Phụng', score: '7.0', unit: 'IELTS', date: 'Tháng 02/2026', file: 'kieu-phung.jpg' },
  { name: 'Phương Uyên', score: '6.0', unit: 'IELTS', date: 'Tháng 03/2026', file: 'phuong-uyen.jpg' },
  { name: 'Lê Tự Anh Khoa', score: '10', unit: 'Tiếng Anh tuyển sinh 10', date: 'Trúng tuyển Lê Hồng Phong', file: 'anh-khoa.jpg' },
];

export function AchievementShowcase() {
  const row = useRef<HTMLDivElement>(null);

  function move(direction: number) {
    const element = row.current;
    const entry = element?.firstElementChild;
    if (!element || !entry) return;
    element.scrollBy({
      left: direction * (entry.getBoundingClientRect().width + 18),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return <section id="hoc-vien" className="achievement-section zlab-honours">
    <div className="shell section">
      <div className="section-head"><h2>Nỗ lực có tên.<br />Thành quả có thật.</h2><p>Mỗi kết quả là một hành trình.<br />Cùng gặp những gương mặt được ZLAB vinh danh.</p></div>
      <div className="honours-controls">
        <span>Vuốt để xem hành trình tiếp theo</span>
        <div>
          <button type="button" aria-label="Xem học viên trước" onClick={() => move(-1)}><ArrowLeft size={19} /></button>
          <button type="button" aria-label="Xem học viên tiếp theo" onClick={() => move(1)}><ArrowRight size={19} /></button>
        </div>
      </div>
      <div className="honours-row" ref={row} tabIndex={0} aria-label="Thành tích học viên">
        {students.map((student, index) => {
          const file = student.file?.trim();
          const poster = file ? `/assets/${file}` : null;
          return <article className="honours-entry" key={student.name}>
            <div className="honours-top"><span>0{index + 1}</span><span>{student.unit}</span></div>
            {poster && <Dialog.Root>
              <Dialog.Trigger asChild>
                <button type="button" className="honours-poster" aria-label={`Xem kết quả của ${student.name}`}>
                  <img src={poster} alt={`ZLAB vinh danh ${student.name}: ${student.score} ${student.unit}`} loading="lazy" />
                  <span><Expand size={15} /> Xem kết quả</span>
                </button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="dialog-overlay" />
                <Dialog.Content className="poster-modal">
                  <Dialog.Title className="sr-only">Kết quả của {student.name}</Dialog.Title>
                  <Dialog.Description className="sr-only">{student.score} {student.unit}. {student.date}.</Dialog.Description>
                  <img src={poster} alt={`Poster thành tích của ${student.name}`} />
                  <Dialog.Close className="modal-close" aria-label="Đóng poster"><X /></Dialog.Close>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>}
            <div className="honours-details"><div><h3>{student.name}</h3><p>{student.date}</p></div><strong>{student.score}<small>{student.unit === 'IELTS' ? 'IELTS' : 'điểm'}</small></strong></div>
          </article>;
        })}
      </div>
      <div className="honours-bottom"><p>Những cột mốc đáng nhớ. Còn hành trình phía trước.</p>
        <a href="https://www.facebook.com/profile.php?id=61586687183939" target="_blank" rel="noopener">Xem thêm trên Facebook ZLAB <ArrowUpRight size={18} /></a>
      </div>
    </div>
  </section>;
}

