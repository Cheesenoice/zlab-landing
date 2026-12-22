'use client';

import { useState } from 'react';
import { ArrowUpRight, CalendarDays, Check, Clock3, MapPin } from 'lucide-react';
import { Modal } from '@/components/portal/Modal';
import { localDate, remainingSeats, type LandingContent, type PublicClass } from '@/lib/public/shared';
import { Signup } from './Actions';
import s from './puzzle-schedule.module.css';

function dayPair(schedule: string) {
  return schedule.split('·')[0].trim().replace(/Thứ\s*/gi, 'T').replace(/Chủ nhật/gi, 'CN').replace(/\s*&\s*/g, ' – ');
}

export default function PuzzleScheduleStudio({ classes, initialId, contact }: {
  classes: PublicClass[];
  initialId?: string;
  contact: LandingContent;
}) {
  const [day, setDay] = useState('');
  const [classId, setClassId] = useState(initialId);
  const days = [...new Set(classes.map(item => dayPair(item.schedule_text)))];
  const visible = classes.filter(item => !day || dayPair(item.schedule_text) === day);
  const selected = visible.find(item => item.id === classId) ?? visible[0];
  if (!selected) return null;

  return (
    <div className={s.studio}>
      <div className={s.list}>
        {days.length > 1 && (
          <div className={s.filters} role="group" aria-label="Lọc theo ngày học">
            {['', ...days].map(value => (
              <button key={value} type="button" aria-pressed={day === value}
                onClick={() => { setDay(value); setClassId(undefined); }}>
                {value || 'Tất cả lịch'}
              </button>
            ))}
          </div>
        )}
        {visible.map(item => (
          <button type="button" key={item.id} className={s.lesson}
            aria-pressed={selected.id === item.id} onClick={() => setClassId(item.id)}>
            <strong>{item.name} {selected.id === item.id && <Check size={18}/>}</strong>
            <span><Clock3 size={16}/> {item.schedule_text}{item.is_demo ? ' (mẫu)' : ''}</span>
            {item.description && <span>{item.description}</span>}
            <span><CalendarDays size={16}/> Khai giảng {localDate(item.start_date)}</span>
            <span>{item.teacher_name} <b>Còn {remainingSeats(item)} chỗ</b></span>
          </button>
        ))}
      </div>
      <SeatPicker key={selected.id + ':' + selected.enrolled_count + ':' + selected.max_students} lesson={selected} contact={contact}/>
    </div>
  );
}

function SeatPicker({ lesson, contact }: { lesson: PublicClass; contact: LandingContent }) {
  const [seat, setSeat] = useState('');
  const [open, setOpen] = useState(false);
  const columns = lesson.max_students <= 16 ? 4 : 6;
  const rows = Math.ceil(lesson.max_students / columns);
  // Rank actual positions by distance from the room center, including a shorter last row.
  const positions = Array.from({ length: lesson.max_students }, (_, index) => {
    const row = Math.floor(index / columns);
    const width = Math.min(columns, lesson.max_students - row * columns);
    const x = index % columns - (width - 1) / 2;
    const y = row - (rows - 1) / 2;
    return { index, distance: x * x + y * y, lateral: Math.abs(x) };
  });
  positions.sort((a, b) => a.distance - b.distance || a.lateral - b.lateral || a.index - b.index);
  const occupied = new Set(positions.slice(0, Math.max(0, lesson.enrolled_count)).map(p => p.index));
  return (
    <section className={s.panel} aria-label="Sơ đồ lớp học mô phỏng">
      <h3>{lesson.name}</h3>
      <p><MapPin size={16}/> {lesson.campus || contact.address}</p>
      <div className={s.board}>Bảng giáo viên</div>
      <div className={s.matrix} role="group" aria-label="Thử chọn ghế trên sơ đồ">
        {Array.from({ length: rows }, (_, row) => {
          const count = Math.min(columns, lesson.max_students - row * columns);
          return (
            <div className={s.row} key={row}>
              {Array.from({ length: count }, (_, col) => {
                const code = String.fromCharCode(65 + row) + (col + 1);
                const taken = occupied.has(row * columns + col);
                return (
                  <button type="button" key={code} aria-pressed={seat === code} disabled={taken}
                    aria-label={code + (taken ? ' · Đã có người' : ' · Còn trống')}
                    style={col === Math.ceil(count / 2) ? { marginLeft: '4%' } : undefined}
                    onClick={() => setSeat(seat === code ? '' : code)}>{taken ? '×' : code}</button>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className={s.legend}>
        <span>Đã đăng ký {lesson.enrolled_count}/{lesson.max_students}</span>
        <span>Còn {remainingSeats(lesson)} chỗ</span>
      </div>
      <p>Sơ đồ chỉ mô phỏng sĩ số lớp. Bạn ngồi tự do khi đến học, không cần chọn ghế trước.</p>
      <div className={s.summary}>
        <strong aria-live="polite">{seat ? 'Ghế mô phỏng ' + seat : 'Chỗ ngồi tự do'}</strong>
        <Modal title="Đăng ký học thử" open={open} onOpenChange={setOpen}
          description={[lesson.name, lesson.schedule_text].join(' · ')}
          trigger={<button type="button" className={s.cta}>Đăng ký học thử <ArrowUpRight size={17}/></button>}>
          <Signup contact={contact} lesson={lesson}/>
        </Modal>
      </div>
    </section>
  );
}
