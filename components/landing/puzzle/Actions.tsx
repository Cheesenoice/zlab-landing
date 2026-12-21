'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle, ChevronDown, Menu, X } from 'lucide-react';
import { Modal } from '@/components/portal/Modal';
import { consultationCourse, consultationSchedules } from '@/lib/public/consultation';
import {
  categories, formatTuition, localDate, remainingSeats,
  type LandingContent, type PublicClass, type PublicCourse,
} from '@/lib/public/shared';
import s from './puzzle.module.css';

const groups = [
  ['IELTS', 'Luyện thi IELTS'],
  ['CAMBRIDGE', 'Cambridge'],
  ['THCS_THPT', 'Tiếng Anh THCS–THPT'],
] as const;

const links = [
  ['khoa-hoc', 'Khóa học'],
  ['chuong-trinh', 'Chương trình học'],
  ['ve-zlab', 'Về ZLAB'],
  ['hoc-vien', 'Học viên'],
  ['lich-hoc', 'Lịch học'],
  ['giai-dap', 'Hỏi đáp'],
];

const COURSE_PAPER: Record<string, string> = {
  THCS_THPT: '#FFEA85',
  CAMBRIDGE: '#D7C6FF',
  IELTS: '#99EBD8',
  TOAN_VAN: '#E5F3FF',
};

const COURSE_PHOTOS = [
  '/assets/demo/cambridge-class.jpg',
  '/assets/demo/hero-classroom.jpg',
  '/assets/demo/speaking-1on1.jpg',
  '/assets/demo/reading-lab.jpg',
  '/assets/demo/students-group.jpg',
  '/assets/demo/campus-lounge.jpg',
];

export function Header() {
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  function close() { setOpen(false); }

  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (!header.current?.contains(event.target as Node)) close();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  return (
    <header
      className={s.header}
      ref={header}
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') { close(); toggle.current?.focus(); }
      }}
    >
      <a href="#dau-trang" onClick={close} aria-label="ZLAB – Trang chủ">
        <img src="/assets/logo-zlab.png" alt="ZLAB" loading="eager" />
      </a>
      <button
        type="button"
        className={s.toggle}
        ref={toggle}
        aria-controls="puzzle-menu"
        aria-label={open ? 'Đóng menu' : 'Mở menu'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav id="puzzle-menu" className={open ? s.open : ''} aria-label="Điều hướng chính">
        {links.map(([hash, label]) => (
          <a key={hash} onClick={close} href={'#' + hash}>{label}</a>
        ))}
      </nav>
      <a className={s.dark} onClick={close} href="#lien-he">
        Liên hệ <ArrowUpRight size={17} />
      </a>
    </header>
  );
}

export function PuzzleProgramExplorer({
  courses,
  classes,
  contact,
}: {
  courses: PublicCourse[];
  classes: PublicClass[];
  contact: LandingContent;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [trialOpen, setTrialOpen] = useState(false);

  const activeCourse = courses[selectedIndex] ?? courses[0];

  const matchingClasses = useMemo(() => {
    if (!activeCourse) return [];
    const exact = classes.filter((item) => item.course_title === activeCourse.title);
    if (exact.length > 0) return exact;
    return classes.filter((item) => item.category === activeCourse.category);
  }, [activeCourse, classes]);

  const matchingSeats = matchingClasses.reduce((sum, item) => sum + remainingSeats(item), 0);
  const scheduleHref = activeCourse
    ? `/schedule/puzzle?category=${activeCourse.category}&course=${encodeURIComponent(activeCourse.title)}`
    : '/schedule/puzzle';

  if (!activeCourse) return null;

  return (
    <section id="chuong-trinh" className={s.explorerSection}>
      <div className={s.explorerHead}>
        <div>
          <h2>Chương trình <em>học</em></h2>
          <p>Chọn từng chương trình để xem đầu ra, thời lượng, học phí và số lớp đang mở tuyển sinh.</p>
        </div>
        <Link href="/courses" className={s.explorerAllBtn}>
          <span>Xem tất cả khóa học</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className={s.explorerGrid}>
        <div className={s.explorerTabs} role="tablist" aria-label="Danh sách chương trình học">
          {courses.map((course, index) => (
            <button
              key={course.id}
              type="button"
              role="tab"
              className={s.explorerTab}
              aria-selected={selectedIndex === index}
              onClick={() => setSelectedIndex(index)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <span
                  className={s.explorerDot}
                  style={{ background: COURSE_PAPER[course.category] ?? '#E5F3FF', border: '1px solid rgba(19,22,33,.2)' }}
                  aria-hidden="true"
                />
                <span>{course.title}</span>
              </span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className={s.explorerPhoto}>
          <img
            src={COURSE_PHOTOS[selectedIndex % COURSE_PHOTOS.length]}
            alt={`Lớp học ${activeCourse.title} tại ZLAB`}
          />
        </div>

        <article className={s.explorerCard}>
          <span
            className={s.explorerPaperPill}
            style={{ background: COURSE_PAPER[activeCourse.category] ?? '#E5F3FF' }}
          >
            {categories[activeCourse.category]}
          </span>
          <h3>{activeCourse.title}</h3>
          <div className={s.explorerMeta}>
            <strong>Đầu ra &amp; trình độ:</strong> {activeCourse.level_label}
          </div>
          <div className={s.explorerMeta}>
            <strong>Thời lượng:</strong> {activeCourse.duration_text ?? 'Theo lộ trình'} ·{' '}
            <strong>Học phí:</strong> {formatTuition(activeCourse.tuition_fee)}
          </div>
          <div className={s.explorerMeta}>
            <strong>Mô tả chương trình:</strong>{' '}
            {activeCourse.description ?? 'Lộ trình cá nhân hóa cùng giảng viên theo sát tiến độ từng buổi.'}
          </div>
          <div className={s.explorerAvail}>
            <span>
              {matchingClasses.length > 0
                ? `Hiện có ${matchingClasses.length} lớp đang mở (${matchingSeats} chỗ trống)`
                : `Có ${activeCourse.open_class_count} lớp đang mở (${activeCourse.open_seat_count} chỗ trống)`}
            </span>
            <Link href={scheduleHref}>Xem lịch</Link>
          </div>
          <div className={s.explorerActions}>
            <Modal
              title={`Đăng ký học thử · ${activeCourse.title}`}
              description={`${activeCourse.level_label} · ${formatTuition(activeCourse.tuition_fee)}`}
              open={trialOpen}
              onOpenChange={setTrialOpen}
              trigger={
                <button type="button" className={s.explorerPrimaryBtn}>
                  Đăng ký học thử
                </button>
              }
            >
              <Signup contact={contact} defaultCourseTitle={activeCourse.title} />
            </Modal>
            <Link href={scheduleHref} className={s.explorerSecondaryBtn}>
              Xem lịch khai giảng
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}

type Contact = { contact: LandingContent };

export function Timetable({ classes, contact }: Contact & { classes: PublicClass[] }) {
  const [category, setCategory] = useState('');
  const [teacher, setTeacher] = useState('');
  const [more, setMore] = useState(false);
  const matching = classes.filter((row) => !category || row.category === category);
  const teachers = [...new Set(matching.map((row) => row.teacher_name))];
  const list = matching.filter((row) => !teacher || row.teacher_name === teacher);

  return (
    <section id="lich-hoc" className={s.timetable}>
      <div className={s.explorerHead} style={{ marginBottom: 12 }}>
        <h2 style={{ marginBottom: 0 }}>Lịch <em>khai giảng</em></h2>
        <Link href="/schedule/puzzle" className={s.explorerAllBtn}>
          <span>Mở sơ đồ lớp &amp; chọn chỗ</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className={s.filters}>
        {[['', 'Tất cả'], ...groups].map(([key, name]) => (
          <button
            type="button"
            key={key}
            aria-pressed={key === category}
            onClick={() => { setCategory(key); setMore(false); setTeacher(''); }}
          >
            {name}
          </button>
        ))}
        {teachers.length > 0 && (
          <select
            aria-label="Chọn giáo viên"
            value={teacher}
            onChange={(e) => { setTeacher(e.target.value); setMore(false); }}
          >
            <option value="">Tất cả giáo viên</option>
            {teachers.map((name) => <option key={name}>{name}</option>)}
          </select>
        )}
      </div>
      {list.slice(0, more ? undefined : 4).map((row) => (
        <article key={row.id} className={s.lesson}>
          <div><h3>{row.name}</h3><p>{row.teacher_name}</p></div>
          <div><b>Khai giảng {localDate(row.start_date)}</b><p>{row.schedule_text}</p></div>
          <span>Còn {remainingSeats(row)} chỗ</span>
          <InquiryButton contact={contact} lesson={row} />
        </article>
      ))}
      {!list.length && (
        <a className={s.link} href="#lien-he">Liên hệ để nhận lịch học mới <ArrowUpRight size={19} /></a>
      )}
      {list.length > 4 && (
        <button type="button" className={s.more} onClick={() => setMore(!more)}>
          {more ? 'Thu gọn' : 'Xem thêm lớp'} <ChevronDown style={{ rotate: more ? '180deg' : '0deg' }} size={17} />
        </button>
      )}
    </section>
  );
}

function InquiryButton({ lesson, contact }: Contact & { lesson: PublicClass }) {
  const [open, setOpen] = useState(false);
  return (
    <Modal
      title={lesson.name}
      description={lesson.schedule_text + ' · ' + lesson.teacher_name}
      open={open}
      onOpenChange={setOpen}
      trigger={<button type="button" className={s.link}>Tư vấn lớp <ArrowUpRight size={18} /></button>}
    >
      <Signup contact={contact} lesson={lesson} />
    </Modal>
  );
}

const pet = 'Cambridge PET';

function mapCourseTitleToOption(title?: string): string {
  if (!title) return '';
  if (/PET/i.test(title)) return pet;
  if (/KET/i.test(title)) return 'Cambridge KET';
  if (/Pre-?IELTS/i.test(title)) return 'Pre-IELTS';
  if (/IELTS/i.test(title)) return 'IELTS';
  if (/THCS|THPT|Toán/i.test(title)) return 'Tiếng Anh phổ thông';
  return '';
}

export function Signup({
  contact,
  lesson,
  defaultCourseTitle,
}: Contact & { lesson?: PublicClass; defaultCourseTitle?: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === 'sending') return;
    const form = new FormData(e.currentTarget);
    const course = lesson
      ? (/\bPET\b/i.test(lesson.course_title) ? pet : consultationCourse(lesson.category, lesson.course_title))
      : form.get('course');
    const notes = [lesson && lesson.name + ' (' + lesson.code + ')', course === pet && pet, form.get('notes')].filter(Boolean).join('\n');
    setState('sending');
    try {
      const response = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.get('name'),
          phone: form.get('phone'),
          notes,
          consent: form.has('consent'),
          preferred_schedule: form.get('schedule'),
          source_page: '/landing-lab/puzzle',
          target_course: course === pet ? null : course,
        }),
      });
      setState(response.status === 201 ? 'done' : 'failed');
    } catch {
      setState('failed');
    }
  }
  if (state === 'done') {
    return (
      <div className={s.sent} role="status">
        <CheckCircle size={38} />
        <h3>ZLAB đã nhận yêu cầu của bạn</h3>
        <p>Thầy cô sẽ liên hệ qua số điện thoại bạn đã cung cấp.</p>
      </div>
    );
  }
  return (
    <form className={s.signup} onSubmit={submit} aria-busy={state === 'sending'}>
      <label>
        Họ và tên
        <input name="name" autoComplete="name" required maxLength={120} pattern=".*\S.*" placeholder="Tên của bạn" />
      </label>
      <label>
        Số điện thoại
        <input name="phone" type="tel" autoComplete="tel" required maxLength={30} pattern="\+?[0-9](?:[ .\-]*[0-9]){7,14}" title="Nhập từ 8 đến 15 chữ số" placeholder="Số liên hệ" />
      </label>
      {!lesson && (
        <>
          <label>
            Khóa học quan tâm
            <select name="course" defaultValue={mapCourseTitleToOption(defaultCourseTitle)}>
              <option value="">Cần tư vấn thêm</option>
              {['Tiếng Anh phổ thông', 'Cambridge KET', pet, 'Pre-IELTS', 'IELTS'].map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Thời gian học
            <select name="schedule">
              <option value="">Chưa xác định</option>
              {consultationSchedules.map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
        </>
      )}
      <label className={s.wide}>
        Lời nhắn (không bắt buộc)
        <textarea rows={2} name="notes" maxLength={600} placeholder="Bạn muốn cải thiện kỹ năng nào?" />
      </label>
      <label className={s.consent}>
        <input required type="checkbox" name="consent" />
        Tôi đồng ý để ZLAB sử dụng thông tin trên để liên hệ tư vấn khóa học.
      </label>
      {state === 'failed' && (
        <p role="alert">Chưa gửi được. Vui lòng thử lại hoặc <a href={'tel:' + contact.phoneHref}>gọi {contact.phone}</a>.</p>
      )}
      <button type="submit" className={s.cta} disabled={state === 'sending'}>
        {state === 'sending' ? 'Đang gửi…' : 'Gửi yêu cầu tư vấn'} <ArrowUpRight size={20} />
      </button>
    </form>
  );
}
