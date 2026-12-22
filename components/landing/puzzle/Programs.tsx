'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, type CSSProperties } from 'react';
import { BookOpen, Clock3, Puzzle, Target, UsersRound, Wallet } from 'lucide-react';
import { remainingSeats, type CatalogProgram, formatTuition, type PublicClass, type PublicCourse } from '@/lib/public/shared';
import { availableClasses, catalogUrl, textOn } from './programs-data';
import Joint from './PuzzleJoint';

import { Sticker } from './Sticker';
import { ConsultationButton } from './ConsultationNotebook';
import s from './puzzle.module.css';
import p from './programs.module.css';


export default function Programs({ programs, courses, classes }: { programs: CatalogProgram[]; courses: PublicCourse[]; classes: PublicClass[] }) {
  const open = availableClasses(classes, courses);
  const [selectedId, setSelectedId] = useState('');
  const availableIds = new Set(open.map(row => row.course_id));
  const defaults = programs.map(program => {
    const options = courses.filter(course => course.program_id === program.id);
    return options.find(course => availableIds.has(course.id)) ?? options[0];
  });
  const selected = courses.find(item => item.id === selectedId)
    ?? defaults.find(course => course && availableIds.has(course.id))
    ?? defaults.find(Boolean);
  const group = programs.find(item=>item.id===selected?.program_id);
  if (!selected || !group) return null;
  const levels = courses.filter(item=>item.program_id===group.id);

  const rows = open.filter(item => item.course_id === selected.id);
  const seats = rows.reduce((sum, row) => sum + remainingSeats(row), 0);
  const capacity = rows.reduce((sum, row) => sum + row.max_students, 0);
  const url = catalogUrl(group.id, selected.code);
  const paper = selected.color || group.color || '#cceaff';
  const choose = (course: PublicCourse) => {
    setSelectedId(course.id);
  };

  return (
    <>
      <section id="chi-tiet-khoa-hoc" className={s.explorerSection}>
        <div className={s.explorerHead}>
          <div>
            <h2>Chi tiết <em>khóa học</em></h2>
          </div>
        </div>
        <div className={p.board} style={{ '--paper': paper } as CSSProperties}>
          <div className={p.list} role="group" aria-label="Chọn chương trình">
            {programs.map((item, index) => {
              const first = defaults[index];
              return first && (
                <button key={item.id} type="button" aria-pressed={group === item}
                  style={{ '--tone': item.color || '#cceaff', color:group===item ? textOn(item.color || '#cceaff') : undefined } as CSSProperties}
                  onClick={() => choose(first)}>
                  <Puzzle size={21} strokeWidth={1.7} aria-hidden="true" />
                  <span>{item.title}<small>{courses.filter(c=>c.program_id===item.id).map(c=>c.short_title || c.title).join(' · ')}</small></span>
                  {group === item && <Joint className={p.joint} />}
                </button>
              );
            })}
          </div>
          <figure className={p.photo}>
            <Image src={selected.image_url || group.image_url || '/assets/demo/hero-classroom.jpg'}
              alt={'Minh họa lớp ' + selected.title} unoptimized fill sizes="(max-width: 700px) 90vw, 400px" />
            <Sticker index={group.sticker} />
          </figure>
          <article className={p.note} aria-live="polite">
            <Joint className={p.joint} />
            <div className={p.levels} role="group" aria-label="Chọn lớp hoặc cấp độ">
              {levels.map((topic) => (
                <button key={topic.id} type="button" aria-pressed={topic.id === selected.id} onClick={() => choose(topic)}>
                  {topic.short_title || topic.title}
                </button>
              ))}
            </div>
            <h3>{selected.title}</h3>
            {group.description && <p style={{whiteSpace:'pre-line',margin:0}}>{group.description}</p>}
            <div className={p.facts}>
              <div><Target /><span><strong>Trình độ & mục tiêu</strong> {selected.level_label}</span></div>
              {selected.audience && <div><UsersRound /><span><strong>Đối tượng</strong> {selected.audience}</span></div>}
              {selected.focus && <div><BookOpen /><span><strong>Trọng tâm</strong> {selected.focus}</span></div>}
              {selected.duration_text && <div><Clock3 /><span><strong>Thời lượng</strong> {selected.duration_text}</span></div>}
              <div><Wallet /><span><strong>Học phí</strong> {formatTuition(selected.tuition_fee)}{selected.tuition_fee != null && selected.fee_period && ' / '+selected.fee_period}</span></div>
              <div><BookOpen /><span>{selected.description || group.subtitle}</span></div>
            </div>
            <div className={p.capacity}>
              {seats > 0 ? <>
                <div className={p.seatSummary}>
                  <span><UsersRound size={17} aria-hidden="true" />{rows.length} lớp đang mở</span>
                  <strong>Còn {seats} chỗ</strong>
                </div>
                <progress max={capacity} value={seats} aria-label="Tỷ lệ chỗ còn trống"
                  aria-valuetext={`Còn ${seats} trên ${capacity} chỗ`} />
              </> : 'Liên hệ để nhận lịch mở lớp mới'}
            </div>
            <div className={p.actions}>
              <ConsultationButton className={s.cta} />
              <Link href={url}>Xem chi tiết</Link>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
