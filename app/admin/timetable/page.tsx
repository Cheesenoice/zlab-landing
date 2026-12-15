'use client';

import { Plus, Sparkles } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '@/components/portal/Modal';
import { PageHeader } from '@/components/portal/PageHeader';
import type { CalendarData, CalendarSlot } from '@/lib/timetable/api';
import { DAYS, DEFAULT_ROOMS, dayLabel, detectConflicts, roomKey, toMinutes,
  type TimetableCandidate, type TimetableConflict, type TimetableDay, type TimetableSuggestion } from '@/lib/timetable/scheduler';
import type { CourseCategory, TimetableSlot } from '@/lib/types/zlab';
import '../../timetable.css';

const timetableUrl = '/api/admin/timetable';
const hourHeight = 54;
const categoryLabels: Record<CourseCategory, string> = {
  IELTS: 'IELTS',
  CAMBRIDGE: 'Cambridge',
  THCS_THPT: 'THCS và THPT',
  TOAN_VAN: 'Toán và Ngữ văn',
};
type SlotDraft = TimetableCandidate & { status: TimetableSlot['status'] };

class TimetableRequestError extends Error {
  constructor(message: string, readonly conflicts: TimetableConflict[] = []) {
    super(message);
  }
}

async function request(url: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(url, { cache: 'no-store', ...options });
  if (response.ok) return response;
  if (response.status === 401 || response.status === 403) {
    throw new TimetableRequestError('Phiên đăng nhập đã hết hạn hoặc bạn không có quyền quản trị.');
  }
  if ([400, 404, 409].includes(response.status)) {
    const result = await response.json().catch(() => null) as { error?: string; conflicts?: TimetableConflict[] } | null;
    if (result?.error) throw new TimetableRequestError(result.error, result.conflicts);
  }
  throw new TimetableRequestError('Chưa thể hoàn tất thao tác. Vui lòng thử lại.');
}

function send(url: string, method: 'POST' | 'PATCH', data: object) {
  return request(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}

function ConflictList({ conflicts }: { conflicts: readonly TimetableConflict[] }) {
  return (
    <ul className="timetable-conflict-list">
      {conflicts.map((conflict) => (
        <li key={`${conflict.conflicting_slot_id}-${conflict.type}`}>{conflict.message}</li>
      ))}
    </ul>
  );
}

function SlotEditor({ data, item, onClose, onSaved }: {
  data: CalendarData;
  item?: CalendarSlot;
  onClose: () => void;
  onSaved: (notice: string) => void;
}) {
  const [draft, setDraft] = useState<SlotDraft>(() => item ? {
    class_id: item.class_id, teacher_id: item.teacher_id, day_of_week: item.day_of_week,
    start_time: item.start_time, end_time: item.end_time, room: item.room, status: item.status,
  } : {
    class_id: '', teacher_id: '', day_of_week: 1, start_time: '18:00',
    end_time: '20:00', room: '', status: 'ACTIVE',
  });
  const [suggestions, setSuggestions] = useState<TimetableSuggestion[] | null>(null);
  const [pending, setPending] = useState<'save' | 'delete' | 'suggest' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [serverConflicts, setServerConflicts] = useState<TimetableConflict[]>([]);
  const validTime = toMinutes(draft.start_time) < toMinutes(draft.end_time);
  const liveConflicts = validTime ? detectConflicts(data.slots, draft, item?.id).conflicts : [];
  const conflicts = serverConflicts.length ? serverConflicts : liveConflicts;
  const itemUrl = item ? `${timetableUrl}/${encodeURIComponent(item.id)}` : timetableUrl;

  function change(values: Partial<SlotDraft>) {
    setDraft((previous) => ({ ...previous, ...values }));
    setError('');
    setServerConflicts([]);
    setConfirmDelete(false);
    if (values.class_id !== undefined || values.teacher_id !== undefined) setSuggestions(null);
  }

  function report(reason: unknown) {
    setError(reason instanceof TimetableRequestError ? reason.message : 'Chưa thể kết nối. Vui lòng thử lại.');
    setServerConflicts(reason instanceof TimetableRequestError ? reason.conflicts : []);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !validTime || conflicts.length) return;
    setPending('save');
    setError('');
    try {
      await send(itemUrl, item ? 'PATCH' : 'POST', draft);
      onSaved(item ? 'Đã cập nhật buổi học.' : 'Đã xếp lịch cho buổi học.');
    } catch (reason) {
      report(reason);
    } finally {
      setPending(null);
    }
  }

  async function remove() {
    if (!item || pending) return;
    setPending('delete');
    setError('');
    try {
      await request(itemUrl, { method: 'DELETE' });
      onSaved('Đã xóa buổi học.');
    } catch (reason) {
      report(reason);
    } finally {
      setPending(null);
    }
  }

  async function getSuggestions() {
    if (pending) return;
    setSuggestions(null);
    setPending('suggest');
    setError('');
    try {
      const response = await send(`${timetableUrl}/suggest`, 'POST', {
        class_id: draft.class_id, teacher_id: draft.teacher_id, exclude_slot_id: item?.id,
      });
      const result = await response.json() as { suggestions: TimetableSuggestion[] };
      setSuggestions(result.suggestions);
    } catch (reason) {
      report(reason);
    } finally {
      setPending(null);
    }
  }

  return (
    <Modal open onOpenChange={(open) => { if (!open && pending !== 'save' && pending !== 'delete') onClose(); }}
      title={item ? 'Chỉnh sửa buổi học' : 'Xếp lịch học'}>
      <form className="timetable-editor" onSubmit={save}>
        <fieldset disabled={pending !== null} className="timetable-fields">
          <label>Lớp học
            <select required value={draft.class_id} onChange={(event) => {
              const class_id = event.target.value;
              change({ class_id, teacher_id: data.classes.find((entry) => entry.id === class_id)?.teacher_id ?? '' });
            }}>
              <option value="">Chọn lớp học</option>
              {data.classes.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {entry.code}</option>)}
            </select>
          </label>
          <label>Giáo viên
            <select required value={draft.teacher_id} onChange={(event) => change({ teacher_id: event.target.value })}>
              <option value="">Chọn giáo viên</option>
              {data.teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.full_name}</option>)}
            </select>
          </label>
          <label>Ngày trong tuần
            <select value={draft.day_of_week} onChange={(event) => change({ day_of_week: Number(event.target.value) as TimetableDay })}>
              {DAYS.map((day) => <option key={day} value={day}>{dayLabel(day)}</option>)}
            </select>
          </label>
          <label>Phòng học
            <input required maxLength={100} list="timetable-rooms" value={draft.room}
              onChange={(event) => change({ room: event.target.value })} placeholder="Ví dụ P101" />
            <datalist id="timetable-rooms">
              {Array.from(new Map([...DEFAULT_ROOMS, ...data.slots.map((slot) => slot.room)]
                .map((room) => [roomKey(room), room])).values()).map((room) => <option key={room} value={room} />)}
            </datalist>
          </label>
          <label>Giờ bắt đầu
            <input type="time" required value={draft.start_time} onChange={(event) => change({ start_time: event.target.value })} />
          </label>
          <label>Giờ kết thúc
            <input type="time" required value={draft.end_time} onChange={(event) => change({ end_time: event.target.value })} />
          </label>
          {item && <label>Trạng thái
            <select value={draft.status} onChange={(event) => change({ status: event.target.value as SlotDraft['status'] })}>
              <option value="ACTIVE">Đang áp dụng</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
          </label>}
        </fieldset>

        <div aria-live="polite">
          {(!validTime || conflicts.length > 0 || error) && <div className="timetable-alert">
            {error && <p>{error}</p>}
            {!validTime && <p>Giờ kết thúc phải sau giờ bắt đầu.</p>}
            {conflicts.length > 0 && <ConflictList conflicts={conflicts} />}
          </div>}
        </div>

        <button type="button" className="timetable-button" onClick={getSuggestions}
          disabled={pending !== null || !draft.class_id || !draft.teacher_id}>
          <Sparkles size={17} aria-hidden="true" />
          {pending === 'suggest' ? 'Đang tìm khung giờ…' : 'Gợi ý khung giờ trống'}
        </button>
        {suggestions && <section aria-label="Khung giờ gợi ý">
          {suggestions.length ? <ul className="timetable-suggestions">
            {suggestions.map(({ day_of_week, start_time, end_time, room, reason }) => (
              <li key={`${day_of_week}-${start_time}-${room}`}>
                <button type="button" className="timetable-button" disabled={pending !== null}
                  onClick={() => {
                    change({ day_of_week, start_time, end_time, room, status: 'ACTIVE' });
                    setSuggestions(null);
                  }}>
                  <strong>{dayLabel(day_of_week)} · {start_time}–{end_time} · {room}</strong>
                  <small>{reason}</small>
                </button>
              </li>
            ))}
          </ul> : <p role="status">Không tìm thấy khung giờ trống trong các ca tiêu chuẩn.</p>}
        </section>}

        {confirmDelete && <p className="timetable-alert" role="status">Bạn có muốn xóa buổi học này khỏi thời khóa biểu?</p>}
        <div className="timetable-editor-actions">
          {item && <button type="button" className="timetable-button timetable-button-danger" disabled={pending !== null}
            onClick={() => { if (confirmDelete) void remove(); else setConfirmDelete(true); }}>
            {pending === 'delete' ? 'Đang xóa…' : confirmDelete ? 'Xác nhận xóa' : 'Xóa buổi học'}
          </button>}
          <button type="button" className="timetable-button" disabled={pending === 'save' || pending === 'delete'}
            onClick={() => { if (confirmDelete) setConfirmDelete(false); else onClose(); }}>
            {confirmDelete ? 'Quay lại' : 'Đóng'}
          </button>
          {!confirmDelete && <button type="submit" className="timetable-button timetable-button-primary"
            disabled={pending !== null || !validTime || conflicts.length > 0 || !draft.class_id || !draft.teacher_id || !draft.room.trim()}>
            {pending === 'save' ? 'Đang lưu…' : 'Lưu lịch học'}
          </button>}
        </div>
      </form>
    </Modal>
  );
}

function SlotCard({ slot, onEdit, top, height }: {
  slot: CalendarSlot;
  onEdit: (slot: CalendarSlot) => void;
  top?: number;
  height?: number;
}) {
  const time = `${slot.start_time}–${slot.end_time}`;
  const cancelled = slot.status === 'CANCELLED';
  const label = `${slot.name} · ${dayLabel(slot.day_of_week)} · ${time} · ${slot.room} · ${slot.teacher_name}${cancelled ? ' · Đã hủy' : ''}`;
  return (
    <button type="button" className="timetable-slot" data-category={slot.category} data-cancelled={cancelled}
      style={top === undefined ? undefined : { top, height }} title={label} aria-label={`Chỉnh sửa ${label}`}
      onClick={() => onEdit(slot)}>
      <span className="timetable-slot-time">{time}{cancelled && ' · Đã hủy'}</span>
      <strong>{slot.name}</strong>
      <span>{slot.room} · {slot.teacher_name}</span>
    </button>
  );
}

function WeekCalendar({ slots, onEdit }: { slots: CalendarSlot[]; onEdit: (slot: CalendarSlot) => void }) {
  const days = DAYS.map((day) => {
    const entries = slots.filter((slot) => slot.day_of_week === day);
    const lanes: CalendarSlot[][] = [];
    for (const slot of entries) {
      const lane = lanes.find((entries) => entries[entries.length - 1].end_time <= slot.start_time);
      if (lane) lane.push(slot);
      else lanes.push([slot]);
    }
    return { day, entries, lanes };
  });
  const startHour = slots.reduce((hour, slot) => Math.min(hour, Math.floor(toMinutes(slot.start_time) / 60)), 8);
  const endHour = slots.reduce((hour, slot) => Math.max(hour, Math.ceil(toMinutes(slot.end_time) / 60)), 22);
  const hours = Array.from({ length: endHour - startHour }, (_, index) => startHour + index);

  return (
    <>
      <div className="timetable-scroll" role="region" aria-label="Lịch học theo tuần" tabIndex={0}>
        <div className="timetable-week" style={{
          gridTemplateColumns: `66px ${days.map(({ lanes }) => `minmax(${Math.max(1, lanes.length) * 112}px, 1fr)`).join(' ')}`,
        }}>
          <div className="timetable-day-heading">Giờ</div>
          {days.map(({ day }) => <h2 key={day} className="timetable-day-heading">{dayLabel(day)}</h2>)}
          <div className="timetable-hours" aria-hidden="true">
            {hours.map((hour) => <div key={hour}>{String(hour).padStart(2, '0')}:00</div>)}
          </div>
          {days.map(({ day, lanes }) => (
            <div key={day} className="timetable-timeline" style={{ gridTemplateColumns: `repeat(${Math.max(1, lanes.length)}, minmax(0, 1fr))` }}>
              {lanes.map((lane, index) => (
                <div key={index} className="timetable-lane">
                  {lane.map((slot) => <SlotCard key={slot.id} slot={slot} onEdit={onEdit}
                    top={(toMinutes(slot.start_time) / 60 - startHour) * hourHeight}
                    height={(toMinutes(slot.end_time) - toMinutes(slot.start_time)) / 60 * hourHeight} />)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="timetable-agenda" aria-label="Lịch học từng ngày">
        {days.map(({ day, entries }) => (
          <section key={day}>
            <h2>{dayLabel(day)}</h2>
            {entries.length ? entries.map((slot) => <SlotCard key={slot.id} slot={slot} onEdit={onEdit} />)
              : <p>Không có buổi học.</p>}
          </section>
        ))}
      </div>
    </>
  );
}

export default function TimetablePage() {
  const [data, setData] = useState<CalendarData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState<{ item?: CalendarSlot } | null>(null);
  const [teacher, setTeacher] = useState('');
  const [room, setRoom] = useState('');
  const [classId, setClassId] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    void request(timetableUrl, { signal: controller.signal })
      .then((response) => response.json() as Promise<CalendarData>)
      .then((result) => { if (!controller.signal.aborted) setData(result); })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(reason instanceof TimetableRequestError ? reason.message : 'Chưa tải được thời khóa biểu.');
        }
      });
    return () => controller.abort();
  }, [reload]);

  function refresh() {
    setLoadError('');
    setReload((value) => value + 1);
  }

  const rooms = new Map(data?.slots.map((slot) => [roomKey(slot.room), slot.room]));
  const selectedRoom = rooms.has(room) ? room : '';
  const visibleSlots = data?.slots.filter((slot) => (!teacher || slot.teacher_id === teacher)
    && (!selectedRoom || roomKey(slot.room) === selectedRoom) && (!classId || slot.class_id === classId)) ?? [];
  const slotById = new Map(data?.slots.map((slot) => [slot.id, slot]));

  return (
    <div className="timetable-page">
      <PageHeader title="Thời khóa biểu" description="Lịch học hằng tuần của trung tâm"
        action={<button type="button" className="timetable-button timetable-button-primary"
          disabled={!data?.classes.length || !data.teachers.length} onClick={() => setEditor({})}>
          <Plus size={18} aria-hidden="true" /> Xếp lịch học
        </button>} />
      <p className="timetable-notice" role="status">{notice}</p>
      {loadError && <div className="timetable-alert" role="alert">
        <p>{loadError}</p>
        <button type="button" className="timetable-button" onClick={refresh}>Tải lại</button>
      </div>}
      {!data && !loadError && <p role="status">Đang tải thời khóa biểu…</p>}
      {data && <>
        <div className="timetable-filters">
          <label>Giáo viên
            <select value={teacher} onChange={(event) => setTeacher(event.target.value)}>
              <option value="">Tất cả giáo viên</option>
              {data.teachers.map((entry) => <option key={entry.id} value={entry.id}>{entry.full_name}</option>)}
            </select>
          </label>
          <label>Phòng học
            <select value={selectedRoom} onChange={(event) => setRoom(event.target.value)}>
              <option value="">Tất cả phòng học</option>
              {Array.from(rooms).sort().map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>Lớp học
            <select value={classId} onChange={(event) => setClassId(event.target.value)}>
              <option value="">Tất cả lớp học</option>
              {data.classes.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {entry.code}</option>)}
            </select>
          </label>
        </div>
        {data.conflicts.length > 0 && <details className="timetable-alert">
          <summary>Phát hiện {data.conflicts.length} trường hợp trùng lịch</summary>
          <ul className="timetable-conflict-list">
            {data.conflicts.map(({ slot_id, conflicting_slot_id, type, message }) => (
              <li key={`${slot_id}-${conflicting_slot_id}-${type}`}>
                <button type="button" className="timetable-conflict-link" onClick={() => setEditor({ item: slotById.get(slot_id) })}>
                  {slotById.get(slot_id)?.name}
                </button>
                {' · '}{message}
              </li>
            ))}
          </ul>
        </details>}
        <ul className="timetable-legend" aria-label="Màu theo nhóm khóa học">
          {Object.entries(categoryLabels).map(([category, label]) => <li key={category} data-category={category}>{label}</li>)}
        </ul>
        {visibleSlots.length
          ? <WeekCalendar slots={visibleSlots} onEdit={(item) => setEditor({ item })} />
          : <p className="timetable-empty">{data.slots.length ? 'Không có buổi học phù hợp với bộ lọc.' : 'Chưa có buổi học nào trong thời khóa biểu.'}</p>}
        {editor && <SlotEditor data={data} item={editor.item} onClose={() => setEditor(null)}
          onSaved={(message) => {
            setEditor(null);
            setNotice(message);
            refresh();
          }} />}
      </>}
    </div>
  );
}
