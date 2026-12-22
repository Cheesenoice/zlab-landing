'use client';

import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { Modal } from '@/components/portal/Modal';
import { PageHeader } from '@/components/portal/PageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Toast } from '@/components/portal/Toast';
import { categories, localDate } from '@/lib/public/shared';
import type { ClassItem, Course, User } from '@/lib/types/zlab';

import type { Appearance, CatalogProgram, PublicCourse, PublicClass } from '@/lib/public/shared';

function DisplayFields({item}: {item?: Appearance}) {
  const [color,setColor] = useState(item?.color || '');
  const [preview,setPreview] = useState(item?.image_url || '');
  useEffect(() => () => { if (preview.startsWith('blob:')) URL.revokeObjectURL(preview); }, [preview]);
  return <>
    <div className="portal-field"><label htmlFor="order">Thứ tự trên Puzzle · số nhỏ đứng trước</label>
      <input type="number" name="sort_order" id="order" min="0" max="9999" required defaultValue={item?.sort_order ?? 100} /></div>
    <div className="portal-field"><label htmlFor="accent">Màu nền</label>
      <div className="portal-actions"><input id="accent" type="color" style={{width:70,height:42,padding:3}} value={color || '#cceaff'} onChange={e=>setColor(e.target.value)} />
      <span>{color || 'Mặc định'}</span><button type="button" className="portal-btn portal-btn-ghost" onClick={()=>setColor('')}>Đặt lại</button></div>
      <input type="hidden" name="color" value={color} /></div>
    <div className="portal-field portal-field-wide"><label htmlFor="photo">Ảnh trên Puzzle · JPG, PNG, WebP tối đa 10 MB</label>
      {preview && <img src={preview} alt="Xem trước" style={{width:150,height:94,objectFit:'cover',borderRadius:12}} />}
      <input name="image_url" type="hidden" value={preview.startsWith('/') ? preview : ''} />
      <input type="file" name="photo" id="photo" accept="image/jpeg,image/png,image/webp" onChange={e=>{
        const file=e.target.files?.[0];
        setPreview(file ? URL.createObjectURL(file) : item?.image_url || '');
      }} />
      {preview && <button type="button" className="portal-btn portal-btn-ghost" onClick={()=>{setPreview(''); (document.getElementById('photo') as HTMLInputElement).value=''}}>Gỡ ảnh</button>}
    </div>
  </>;
}

type CourseRow = Pick<PublicCourse, "focus"|"short_title"|"audience"|"fee_period"> & Appearance & {program_id:string} & Omit<Course, 'is_published'> & { is_published: number | boolean };
type ClassRow = Pick<PublicClass, "description"|"is_demo"> & Appearance & Omit<ClassItem, 'is_public_schedule'> & {
  is_public_schedule: number | boolean; teacher_name: string; course_title: string; enrolled_count: number;
};
type Account = Pick<User, 'id' | 'role' | 'status' | 'full_name' | 'email'>;
type Member = { student_id: string; full_name: string; email: string };
type Editor = { kind: 'program'; item?: CatalogProgram } | { kind: 'course'; item?: CourseRow } | { kind: 'class'; item?: ClassRow } | { kind: 'roster'; item: ClassRow };
const programUrl = '/api/admin/programs';
const classUrl = '/api/admin/classes';
const courseUrl = '/api/admin/courses';
const classPath = (id: string) => `${classUrl}/${encodeURIComponent(id)}`;

async function read<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: 'no-store', ...options });
  if (!response.ok) {
    const error = await response.json().catch(() => null) as { error?: string } | null;
    if (response.status === 409) {
      const reason = error?.error ?? '';
      throw new Error(reason.includes('full') ? 'Lớp đã đủ chỗ.' : reason.includes('Capacity') ? 'Sĩ số tối đa không thể thấp hơn số học viên đang học.'
        : reason.includes('already enrolled') ? 'Học viên đã có trong lớp.' : reason.includes('completed') ? 'Lớp đã kết thúc.'
        : 'Mã này đã được sử dụng hoặc dữ liệu vừa thay đổi. Vui lòng kiểm tra lại.');
    }
    throw new Error(response.status === 400 ? 'Thông tin chưa hợp lệ. Hãy kiểm tra các trường đã nhập.' : 'Chưa thể hoàn tất thao tác. Vui lòng thử lại.');
  }
  return response.json() as Promise<T>;
}

export default function ClassesPage() {
  const [data, setData] = useState<{ programs: CatalogProgram[]; courses: CourseRow[]; classes: ClassRow[]; users: Account[] } | null>(null);
  const [tab, setTab] = useState<'classes' | 'courses' | 'programs'>('programs');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [roster, setRoster] = useState<Member[] | null>(null);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [rosterRetry, setRosterRetry] = useState(0);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [pending, setPending] = useState(false);
  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState('');
  const dismiss = useCallback(() => setNotice(''), []);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    void Promise.all([
      read<{ programs: CatalogProgram[] }>(programUrl, options),
      read<{ courses: CourseRow[] }>(courseUrl, options),
      read<{ classes: ClassRow[] }>(classUrl, options),
      read<{ users: Account[] }>('/api/admin/users', options),
    ]).then(([programs, courses, classes, users]) => {
      setData({ ...programs, ...courses, ...classes, ...users });
    }).catch(() => { if (!controller.signal.aborted) setLoadError(true); });
    return () => controller.abort();
  }, [reload]);

  const rosterId = editor?.kind === 'roster' ? editor.item.id : undefined;
  useEffect(() => {
    if (!rosterId) return;
    const controller = new AbortController();
    void read<{ roster: Member[]; class: ClassRow }>(classPath(rosterId), { signal: controller.signal }).then((value) => {
      setRoster(value.roster);
      setData((previous) => previous && { ...previous, classes: previous.classes.map((item) => item.id === rosterId ? value.class : item) });
    }).catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Chưa tải được danh sách lớp.'); });
    return () => controller.abort();
  }, [rosterId, rosterRetry]);

  function open(next: Editor) {
    setError(''); setRoster(null); setSelectedStudent(''); setRemoveId(null); setEditor(next);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || editor.kind === 'roster' || pending) return;
    const form = new FormData(event.currentTarget);
    const fields: Record<string, unknown> = Object.fromEntries(form.entries());
    const isCourse = editor.kind === 'course';
    const base = editor.kind === 'program' ? programUrl : isCourse ? courseUrl : classUrl;
    delete fields.photo;
    fields.sort_order = Number(fields.sort_order);
    if (editor.kind === 'program') {
      fields.is_published = form.has('is_published');
      fields.sticker = Number(fields.sticker);
    } else if (isCourse) {
      fields.category = data?.programs.find(g=>g.id===fields.program_id)?.category;
      fields.tuition_fee = form.get('tuition_fee') === '' ? null : Number(form.get('tuition_fee'));
      fields.is_published = form.has('is_published');
    } else {
      fields.is_demo = form.has('is_demo');
      fields.max_students = Number(form.get('max_students'));
      fields.is_public_schedule = form.has('is_public_schedule');
      if (editor.kind === 'class' && editor.item?.teacher_id === fields.teacher_id) delete fields.teacher_id;
    }
    setPending(true); setError('');
    try {
      const file = form.get('photo');
      if (file instanceof File && file.size) {
        if (!/\.(png|webp|jpe?g)$/i.test(file.name) || file.size>10485760) throw Error('Chọn ảnh JPG, WebP hoặc PNG tối đa 10 MB.');
        const upload = new FormData();
        upload.set('file',file);
        fields.image_url = (await read<{url:string}>('/api/uploads',{method:'POST',body:upload})).url;
      }
      const result = await read<{ course?: CourseRow; class?: ClassRow }>(
        editor.item ? `${base}/${encodeURIComponent(editor.item.id)}` : base,
        { method: editor.item ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields) },
      );
      setData((previous) => {
        if (!previous) return previous;
        if (result.course) {
          const course = result.course;
          return { ...previous, courses: [...previous.courses.filter(({ id }) => id !== course.id), course].sort((a, b) => a.title.localeCompare(b.title, 'vi')),
            classes: previous.classes.map((item) => item.course_id === course.id ? { ...item, course_title: course.title } : item) };
        }
        if (result.class) {
          const item = result.class;
          return { ...previous, classes: [...previous.classes.filter(({ id }) => id !== item.id), item].sort((a, b) => b.start_date.localeCompare(a.start_date)) };
        }
        return previous;
      });
      setReload(n=>n+1);
      setNotice(editor.kind==='program' ? 'Đã lưu chương trình.' : isCourse ? 'Đã lưu khóa học.' : 'Đã lưu lớp học.');
      setEditor(null);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa thể lưu.'); }
    finally { setPending(false); }
  }

  async function changeEnrollment(student: string, remove = false) {
    if (!rosterId || !student || !roster || pending) return;
    setPending(true); setError('');
    const path = `${classPath(rosterId)}/enrollments`;
    try {
      await read(remove ? `${path}?studentId=${encodeURIComponent(student)}` : path, remove ? { method: 'DELETE' } : {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ student_id: student }),
      });
      const account = data?.users.find(({ id }) => id === student);
      setRoster((current) => !current ? current : remove ? current.filter(({ student_id }) => student_id !== student) : account ? [
        ...current, { student_id: account.id, full_name: account.full_name, email: account.email },
      ].sort((a, b) => a.full_name.localeCompare(b.full_name, 'vi')) : current);
      setData((previous) => previous && { ...previous, classes: previous.classes.map((item) => item.id === rosterId
        ? { ...item, enrolled_count: item.enrolled_count + (remove ? -1 : 1) } : item) });
      setNotice(remove ? 'Đã chuyển học viên ra khỏi lớp.' : 'Đã ghi danh học viên.');
      setSelectedStudent(''); setRemoveId(null);
      setRosterRetry((n) => n + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa thể cập nhật danh sách lớp.'); }
    finally { setPending(false); }
  }

  const activeClass = data?.classes.find(({ id }) => id === rosterId);
  const studentOptions = data?.users.filter((user) => user.role === 'STUDENT' && user.status === 'ACTIVE'
    && !roster?.some((member) => member.student_id === user.id)) ?? [];
  const teachers = data?.users.filter((user) => user.role === 'TEACHER' && user.status === 'ACTIVE') ?? [];
  const classItem = editor?.kind === 'class' ? editor.item : undefined;
  const courseItem = editor?.kind === 'course' ? editor.item : undefined;
  async function erase(base:string,id:string,title:string) {
    if (pending || !window.confirm('Xóa “'+title+'”? Thao tác này không thể hoàn tác.')) return;
    setPending(true);
    try {
      const response = await fetch(base+'/'+encodeURIComponent(id),{method:'DELETE'});
      if (!response.ok) throw Error(response.status===409 ? 'Đang có dữ liệu liên kết. Hãy tắt công khai để ẩn mục này.' : 'Không thể xóa.');
      setNotice('Đã xóa '+title); setReload(n=>n+1);
    } catch(e) { setNotice((e as Error).message); } finally {setPending(false);}
  }
  const programItem = editor?.kind==='program' ? editor.item : undefined;
  const content = <>
    <PageHeader title="Chương trình, khóa học và lớp học" description="Quản lý nội dung Puzzle theo chương trình, khóa học và từng lớp. Số thứ tự nhỏ hiển thị trước."
      action={<button type="button" className="portal-btn portal-btn-primary" disabled={!data || (tab==='courses' && !data.programs.length) || (tab === 'classes' && (!teachers.length || !data.courses.length))}
        onClick={() => open(tab === 'programs' ? {kind:'program'} : tab === 'classes' ? { kind: 'class' } : { kind: 'course' })}><Plus size={17} /> {tab === 'programs' ? 'Tạo chương trình' : tab === 'classes' ? 'Tạo lớp học' : 'Tạo khóa học'}</button>} />
    <div className="portal-tabs portal-filter-row" role="group" aria-label="Nhóm quản lý">
      <button type="button" aria-pressed={tab==='programs'} onClick={()=>setTab('programs')}>Chương trình</button>
      <button type="button" aria-pressed={tab === 'courses'} onClick={() => setTab('courses')}>Khóa học</button>
      <button type="button" aria-pressed={tab === 'classes'} onClick={() => setTab('classes')}>Lớp học</button>
    </div>
    {loadError ? <EmptyState title="Chưa tải được khóa và lớp học" action={<button type="button" className="portal-btn portal-btn-secondary" onClick={() => { setLoadError(false); setReload((n) => n + 1); }}>Tải lại</button>} />
      : !data ? <p role="status" className="portal-muted">Đang tải dữ liệu…</p>
      : tab === 'programs' ? <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,290px),1fr))',gap:18}}>
        {data.programs.map(g=><article key={g.id} className="portal-card" style={{borderTop:'7px solid '+(g.color || '#cceaff')}}>
          {g.image_url && <img src={g.image_url} alt="" style={{width:'100%',height:145,objectFit:'cover',borderRadius:12}} />}
          <p className="portal-muted">Thứ tự {g.sort_order} · {g.is_published?'Công khai':'Nội bộ'} · {data.courses.filter(c=>c.program_id===g.id).length} khóa</p>
          <h2>{g.title}</h2><p>{g.subtitle}</p>
          <div className="portal-actions"><button className="portal-btn portal-btn-secondary" onClick={()=>open({kind:'program',item:g})}>Sửa</button>
          <button className="portal-btn portal-btn-ghost" onClick={()=>erase(programUrl,g.id,g.title)}>Xóa</button></div>
        </article>)}
        {!data.programs.length && <p>Chưa có chương trình.</p>}
      </div> : tab === 'classes' ? <>
        {(!teachers.length || !data.courses.length) && <p className="portal-muted">Cần ít nhất một khóa học và một giáo viên đang hoạt động để tạo lớp.</p>}
        {data.classes.length ? <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Danh sách lớp học"><table className="portal-table">
          <thead><tr><th scope="col">Lớp học</th><th scope="col">Giáo viên</th><th scope="col">Lịch học</th><th scope="col">Sĩ số</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th></tr></thead>
          <tbody>{data.classes.map((item) => <tr key={item.id}>
            <td><strong>{item.name}</strong><small className="portal-mark">{item.code}</small><small>{item.course_title}</small></td>
            <td>{item.teacher_name}</td><td>{item.schedule_text}<small>{localDate(item.start_date)}</small></td>
            <td className="portal-mark">{item.enrolled_count} / {item.max_students}</td>
            <td><StatusBadge status={item.status} /><small>{item.is_public_schedule ? 'Lịch công khai' : 'Lịch nội bộ'}</small></td>
            <td><div className="portal-actions"><button className="portal-btn portal-btn-ghost" type="button" onClick={() => open({ kind: 'class', item })}>Sửa</button>
              <button className="portal-btn portal-btn-ghost" type="button" onClick={() => open({ kind: 'roster', item })}>Quản lý học viên lớp</button><button className="portal-btn portal-btn-ghost" onClick={()=>erase(classUrl,item.id,item.name)}>Xóa</button></div></td>
          </tr>)}</tbody>
        </table></div> : <EmptyState title="Chưa có lớp học" />}
      </> : data.courses.length ? <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Danh sách khóa học"><table className="portal-table">
        <thead><tr><th scope="col">Khóa học</th><th scope="col">Chương trình</th><th scope="col">Học phí</th><th scope="col">Hiển thị</th><th scope="col">Thao tác</th></tr></thead>
        <tbody>{data.courses.map((item) => <tr key={item.id}>
          <td><strong>{item.title}</strong><small><span className="portal-mark">{item.code}</span> · {item.level_label}{item.duration_text ? ` · ${item.duration_text}` : ''}</small></td>
          <td>{data.programs.find(g=>g.id===item.program_id)?.title ?? categories[item.category]}</td><td className="portal-mark">{item.tuition_fee === null ? '—' : `${item.tuition_fee.toLocaleString('vi-VN')} ₫`}</td>
          <td><StatusBadge label={item.is_published ? 'Công khai' : 'Nội bộ'} tone={item.is_published ? 'positive' : 'quiet'} /></td>
          <td><button className="portal-btn portal-btn-ghost" type="button" onClick={() => open({ kind: 'course', item })}>Sửa</button><button className="portal-btn portal-btn-ghost" onClick={()=>erase(courseUrl,item.id,item.title)}>Xóa</button></td>
        </tr>)}</tbody>
      </table></div> : <EmptyState title="Chưa có khóa học" />}
    {editor && <Modal open onOpenChange={(shown) => { if (!shown && !pending) setEditor(null); }}
      title={editor.kind === 'roster' ? 'Quản lý học viên lớp' : `${editor.item ? 'Sửa' : 'Tạo'} ${editor.kind==='program' ? 'chương trình' : editor.kind === 'course' ? 'khóa học' : 'lớp học'}`}
      description={editor.kind === 'roster' ? `${editor.item.name} · ${editor.item.code}` : undefined}>
      {editor.kind === 'roster' ? <>
        <p><strong>Sĩ số: <span className="portal-mark">{activeClass?.enrolled_count ?? editor.item.enrolled_count} / {activeClass?.max_students ?? editor.item.max_students}</span></strong></p>
        {error && <p className="portal-form-error" role="alert">{error}</p>}
        {!roster ? <div className="portal-section">{error ? <button type="button" className="portal-btn portal-btn-ghost" onClick={() => { setError(''); setRosterRetry((n) => n + 1); }}>Tải lại danh sách</button> : <p role="status">Đang tải danh sách học viên…</p>}</div> : <>
          <form className="portal-form portal-section" onSubmit={(event) => { event.preventDefault(); void changeEnrollment(selectedStudent); }}>
            <div className="portal-field"><label htmlFor="enroll-student">Ghi danh học viên đang hoạt động</label>
              <select id="enroll-student" required value={selectedStudent} onChange={(event) => setSelectedStudent(event.target.value)}
                disabled={pending || !studentOptions.length || activeClass?.status === 'COMPLETED' || (activeClass ? activeClass.enrolled_count >= activeClass.max_students : false)}>
                <option value="">{studentOptions.length ? 'Chọn học viên' : 'Không còn học viên phù hợp'}</option>
                {studentOptions.map((student) => <option key={student.id} value={student.id}>{student.full_name} · {student.email}</option>)}
              </select>
            </div>
            <div className="portal-form-actions"><button className="portal-btn portal-btn-primary" type="submit" disabled={pending || !selectedStudent}>Ghi danh</button></div>
          </form>
          {!roster.length ? <EmptyState title="Lớp chưa có học viên" /> : <div className="portal-table-wrap"><table className="portal-table">
            <thead><tr><th scope="col">Học viên</th><th scope="col">Thao tác</th></tr></thead><tbody>{roster.map((student) => <tr key={student.student_id}>
              <td>{student.full_name}<small>{student.email}</small></td><td>
                {removeId === student.student_id ? <div className="portal-actions"><button className="portal-btn portal-btn-danger" type="button" disabled={pending} onClick={() => void changeEnrollment(student.student_id, true)}>Xác nhận đưa ra khỏi lớp</button>
                  <button className="portal-btn portal-btn-ghost" type="button" disabled={pending} onClick={() => setRemoveId(null)}>Hủy</button></div>
                  : <button className="portal-btn portal-btn-ghost" type="button" disabled={pending} onClick={() => setRemoveId(student.student_id)}>Đưa ra khỏi lớp</button>}
              </td>
            </tr>)}</tbody>
          </table></div>}
        </>}
      </> : <form className="portal-form" onSubmit={save}>
        <div className="portal-form-grid">
          {editor.kind==='program' ? <>
            <label className="portal-field">Tên chương trình<input required name="title" defaultValue={programItem?.title} /></label>
            <label className="portal-field">Nhóm chuyên môn<select name="category" defaultValue={programItem?.category}>{Object.entries(categories).map(([v,label])=><option value={v} key={v}>{v==='CAMBRIDGE'?'Cambridge':label}</option>)}</select></label>
            <label className="portal-field portal-field-wide">Giới thiệu<textarea name="subtitle" defaultValue={programItem?.subtitle || ''} /></label>
            <label className="portal-field">Sticker<select name="sticker" defaultValue={programItem?.sticker}>{['Sách','Địa cầu','Tai nghe','Máy tính'].map((v,i)=><option key={v} value={i}>{v}</option>)}</select></label>
            <label className="portal-check"><input type="checkbox" name="is_published" defaultChecked={Boolean(programItem?.is_published)} /> Công khai chương trình</label>
          </> : <>
          <div className="portal-field"><label htmlFor="catalog-code">Mã {editor.kind === 'course' ? 'khóa' : 'lớp'}</label><input id="catalog-code" name="code" defaultValue={editor.item?.code} required maxLength={64} /></div>
          <div className="portal-field"><label htmlFor="catalog-name">Tên {editor.kind === 'course' ? 'khóa' : 'lớp'}</label><input id="catalog-name"
            name={editor.kind === 'course' ? 'title' : 'name'} defaultValue={courseItem?.title ?? classItem?.name} required maxLength={500} /></div>
          {editor.kind === 'course' ? <>
            <div className="portal-field"><label htmlFor="catalog-category">Chương trình</label><select id="catalog-category" required name="program_id" defaultValue={courseItem?.program_id ?? ''}>
              <option value="">Chọn chương trình</option>
              {data?.programs.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select></div>
            <div className="portal-field"><label htmlFor="catalog-level">Trình độ</label><input id="catalog-level" name="level_label" defaultValue={courseItem?.level_label} required maxLength={500} /></div>
            <div className="portal-field"><label htmlFor="catalog-fee">Học phí (₫)</label><input id="catalog-fee" name="tuition_fee" type="number" min={0} max={Number.MAX_SAFE_INTEGER} step="any" defaultValue={courseItem?.tuition_fee ?? ''} /></div>
            <div className="portal-field"><label htmlFor="catalog-duration">Thời lượng</label><input id="catalog-duration" name="duration_text" defaultValue={courseItem?.duration_text ?? ''} maxLength={500} /></div>
            <div className="portal-field portal-field-wide"><label htmlFor="catalog-description">Mô tả</label><textarea id="catalog-description" name="description" rows={3} defaultValue={courseItem?.description ?? ''} maxLength={10000} /></div>
            <label className="portal-check portal-field-wide"><input type="checkbox" name="is_published" defaultChecked={Boolean(courseItem?.is_published)} /> Công khai khóa học</label>
          </> : <>
            <div className="portal-field"><label htmlFor="catalog-course">Khóa học</label><select id="catalog-course" name="course_id" required defaultValue={classItem?.course_id ?? ''}>
              <option value="">Chọn khóa học</option>{data?.courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
            </select></div>
            <div className="portal-field"><label htmlFor="catalog-teacher">Giáo viên phụ trách</label><select id="catalog-teacher" name="teacher_id" required defaultValue={classItem?.teacher_id ?? ''}>
              <option value="">Chọn giáo viên</option>
              {classItem && !teachers.some((teacher) => teacher.id === classItem.teacher_id) && <option value={classItem.teacher_id}>{classItem.teacher_name} (ngừng hoạt động)</option>}
              {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.full_name}</option>)}
            </select></div>
            <div className="portal-field"><label htmlFor="catalog-campus">Cơ sở</label><input id="catalog-campus" name="campus" defaultValue={classItem?.campus} required maxLength={500} /></div>
            <div className="portal-field"><label htmlFor="catalog-schedule">Lịch học</label><input id="catalog-schedule" name="schedule_text" placeholder="Thứ 2 & Thứ 4 · 18:00–20:00" defaultValue={classItem?.schedule_text} required maxLength={500} /></div>
            <div className="portal-field"><label htmlFor="catalog-start">Ngày khai giảng</label><input id="catalog-start" name="start_date" type="date" defaultValue={classItem?.start_date} required /></div>
            <div className="portal-field"><label htmlFor="catalog-capacity">Sĩ số tối đa</label><input id="catalog-capacity" name="max_students" type="number" required
              min={Math.max(1, classItem?.enrolled_count ?? 0)} max={100000} step={1} defaultValue={classItem?.max_students ?? 15} /></div>
            <div className="portal-field"><label htmlFor="catalog-status">Trạng thái</label><select id="catalog-status" name="status" defaultValue={classItem?.status ?? 'OPEN'}>
              <option value="OPEN">Đang tuyển sinh</option><option value="ONGOING">Đang học</option><option value="COMPLETED">Đã kết thúc</option>
            </select></div>
            <label className="portal-check"><input name="is_public_schedule" type="checkbox" defaultChecked={Boolean(classItem?.is_public_schedule)} /> Công khai lịch học</label>
          </>}</>}
          {editor.kind === 'program' && <>
            <label className="portal-field portal-field-wide">Mô tả chương trình trên Puzzle<textarea rows={3} name="description" defaultValue={programItem?.description ?? ''} /></label>
            <label className="portal-field portal-field-wide">Ghi chú lịch học<textarea name="schedule_notice" defaultValue={programItem?.schedule_notice ?? ''} /></label>
            <label className="portal-field portal-field-wide">Lịch tham khảo đã công bố · để trống để ẩn<textarea rows={5} name="reference_schedule" defaultValue={programItem?.reference_schedule ?? ''} /></label>
          </>}
          {editor.kind === 'course' && <>
            <label className="portal-field">Tên ngắn trên nút chọn<input name="short_title" placeholder="Mặc định dùng tên khóa" defaultValue={courseItem?.short_title ?? ''} /></label>
            <label className="portal-field">Kỳ thu học phí<input name="fee_period" placeholder="tháng, khóa, 8 buổi…" defaultValue={courseItem?.fee_period ?? ''} /></label>
            <label className="portal-field">Đối tượng<input name="audience" defaultValue={courseItem?.audience ?? ''} /></label>
            <label className="portal-field">Trọng tâm<input name="focus" defaultValue={courseItem?.focus ?? ''} /></label>
          </>}
          {editor.kind === 'class' && <>
            <label className="portal-field portal-field-wide">Mô tả lớp và lưu ý công khai<textarea name="description" defaultValue={classItem?.description ?? ''} /></label>
            <label className="portal-check"><input type="checkbox" name="is_demo" defaultChecked={Boolean(classItem?.is_demo)} /> Lớp mẫu trên Puzzle</label>
          </>}
          <DisplayFields item={editor.item} />
        </div>
        {error && <p className="portal-form-error" role="alert">{error}</p>}
        <div className="portal-form-actions"><button className="portal-btn portal-btn-ghost" type="button" disabled={pending} onClick={() => setEditor(null)}>Hủy</button>
          <button className="portal-btn portal-btn-primary" type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu'}</button></div>
      </form>}
    </Modal>}
    <Toast message={notice} onDismiss={dismiss} />
  </>;
  return content;
}
