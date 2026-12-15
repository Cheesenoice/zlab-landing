'use client';

import { Download, Pencil, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { Modal } from '@/components/portal/Modal';
import { PageHeader } from '@/components/portal/PageHeader';
import { StatStrip } from '@/components/portal/StatStrip';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { localDate } from '@/lib/public/shared';
import { consultationLeadStatuses, type ConsultationLead, type ConsultationLeadStatus } from '@/lib/types/zlab';

const leadLabels = {
  NEW: { label: 'Mới', tone: 'info' },
  CONTACTED: { label: 'Đã liên hệ', tone: 'attention' },
  SCHEDULED: { label: 'Đã hẹn test', tone: 'info' },
  ENROLLED: { label: 'Đã nhập học', tone: 'positive' },
  CLOSED: { label: 'Đã đóng', tone: 'quiet' },
} as const;

const automationLabels = {
  PENDING: { label: 'Chưa gửi', tone: 'quiet' },
  SENT: { label: 'Đã gửi', tone: 'positive' },
  PARTIAL: { label: 'Gửi một phần', tone: 'attention' },
  FAILED: { label: 'Gửi thất bại', tone: 'alert' },
} as const;

type LeadList = {
  leads: ConsultationLead[];
  counts: Record<ConsultationLeadStatus, number>;
};

function exportLeads(leads: ConsultationLead[]) {
  const rows = [
    ['Họ và tên', 'Số điện thoại', 'Email', 'Khóa học', 'Lịch mong muốn', 'Trạng thái', 'Webhook', 'Ghi chú', 'Nguồn', 'Ngày đăng ký'],
    ...leads.map((lead) => [
      lead.full_name, lead.phone, lead.email, lead.target_course, lead.preferred_schedule,
      leadLabels[lead.status].label, automationLabels[lead.automation_status].label, lead.notes,
      lead.source_page, localDate(lead.created_at),
    ]),
  ];
  const csv = rows.map((row) => row.map((value) => {
    const cell = value ?? '';
    const safeCell = /^(?:\s*[=+@-]|[\t\r\n])/.test(cell) ? `'${cell}` : cell;
    return `"${safeCell.replaceAll('"', '""')}"`;
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'dang-ky-tu-van.csv';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AdminLeadsPage() {
  const [status, setStatus] = useState<ConsultationLeadStatus | ''>('');
  const [query, setQuery] = useState('');
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; data: LeadList | null }>();
  const [editing, setEditing] = useState<ConsultationLead | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (query.trim()) params.set('q', query.trim());
  const url = `/api/admin/leads?${params}`;
  const requestKey = `${url}#${reload}`;
  const current = result?.key === requestKey ? result : null;

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error();
        const data: LeadList = await response.json();
        if (!controller.signal.aborted) setResult({ key: requestKey, data });
      } catch {
        if (!controller.signal.aborted) setResult({ key: requestKey, data: null });
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [requestKey, url]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || busy) return;
    const retrigger = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'retrigger';
    setBusy(true);
    setFormError('');
    setNotice('');
    try {
      const response = await fetch(`/api/admin/leads/${encodeURIComponent(editing.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: editing.status,
          target_course: editing.target_course,
          preferred_schedule: editing.preferred_schedule,
          notes: editing.notes,
          retrigger,
        }),
      });
      if (!response.ok) throw new Error();
      const { lead }: { lead: ConsultationLead } = await response.json();
      setEditing(null);
      setNotice(retrigger ? `Đã lưu. Webhook: ${automationLabels[lead.automation_status].label}.` : 'Đã lưu thông tin tư vấn.');
      setReload((value) => value + 1);
    } catch {
      setFormError('Chưa lưu được thông tin. Vui lòng tải lại danh sách hoặc thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Đăng ký tư vấn" description="Theo dõi và cập nhật từng lượt đăng ký từ lúc tiếp nhận đến khi nhập học."
        action={<button type="button" className="portal-button portal-button-quiet"
          disabled={!current?.data?.leads.length} onClick={() => current?.data && exportLeads(current.data.leads)}>
          <Download size={16} aria-hidden="true" /> Xuất CSV
        </button>} />
      <StatStrip stats={consultationLeadStatuses.slice(0, 4).map((item) => ({
        label: leadLabels[item].label, value: result?.data?.counts[item] ?? '—',
      }))} />

      <section className="portal-section" aria-label="Danh sách đăng ký tư vấn">
        <div className="portal-filter-row">
          <div className="portal-tabs" role="group" aria-label="Lọc theo trạng thái">
            <button type="button" aria-pressed={!status} onClick={() => setStatus('')}>Tất cả</button>
            {consultationLeadStatuses.map((item) => (
              <button key={item} type="button" aria-pressed={status === item} onClick={() => setStatus(item)}>
                {leadLabels[item].label}
              </button>
            ))}
          </div>
          <label className="portal-search">
            <Search size={17} aria-hidden="true" />
            <span className="sr-only">Tìm đăng ký tư vấn</span>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm tên, số điện thoại, email…" />
          </label>
        </div>
        {notice && <p role="status" className="portal-muted">{notice}</p>}
        {!current ? <p role="status" className="portal-muted">Đang tải danh sách…</p>
          : !current.data ? <EmptyState title="Chưa tải được danh sách" action={
            <button type="button" className="portal-button portal-button-quiet" onClick={() => setReload((value) => value + 1)}>Tải lại</button>
          } />
          : !current.data.leads.length ? <EmptyState title="Không tìm thấy đăng ký phù hợp" />
          : <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Bảng đăng ký tư vấn">
            <table className="portal-table">
              <thead><tr>
                <th scope="col">Người đăng ký</th><th scope="col">Khóa học</th><th scope="col">Trạng thái</th>
                <th scope="col">Webhook</th><th scope="col">Ngày đăng ký</th><th scope="col">Thao tác</th>
              </tr></thead>
              <tbody>{current.data.leads.map((lead) => <tr key={lead.id}>
                <td><strong>{lead.full_name}</strong><small>{lead.phone}</small>{lead.email && <small>{lead.email}</small>}</td>
                <td>{lead.target_course ?? '—'}{lead.preferred_schedule && <small>{lead.preferred_schedule}</small>}</td>
                <td><StatusBadge {...leadLabels[lead.status]} /></td>
                <td><StatusBadge {...automationLabels[lead.automation_status]} /></td>
                <td><time dateTime={lead.created_at}>{localDate(lead.created_at)}</time></td>
                <td><button type="button" className="portal-button portal-button-quiet"
                  aria-label={`Chỉnh sửa đăng ký của ${lead.full_name}`}
                  onClick={() => { setFormError(''); setEditing(lead); }}>
                  <Pencil size={15} aria-hidden="true" /> Chỉnh sửa
                </button></td>
              </tr>)}</tbody>
            </table>
          </div>}
      </section>

      <Modal open={Boolean(editing)} title="Chỉnh sửa đăng ký tư vấn" description={editing?.full_name}
        onOpenChange={(open) => { if (!open && !busy) setEditing(null); }}>
        {editing && <form className="portal-form" onSubmit={save}>
          <div className="portal-form-grid">
            <label className="portal-field">Trạng thái
              <select value={editing.status} disabled={busy}
                onChange={(event) => setEditing({ ...editing, status: event.target.value as ConsultationLeadStatus })}>
                {consultationLeadStatuses.map((item) => <option key={item} value={item}>{leadLabels[item].label}</option>)}
              </select>
            </label>
            <label className="portal-field">Khóa học
              <input value={editing.target_course ?? ''} maxLength={80} disabled={busy}
                onChange={(event) => setEditing({ ...editing, target_course: event.target.value })} />
            </label>
            <label className="portal-field portal-field-wide">Lịch mong muốn
              <input value={editing.preferred_schedule ?? ''} maxLength={40} disabled={busy}
                onChange={(event) => setEditing({ ...editing, preferred_schedule: event.target.value })} />
            </label>
            <label className="portal-field portal-field-wide">Ghi chú tư vấn
              <textarea value={editing.notes ?? ''} maxLength={1000} rows={4} disabled={busy}
                onChange={(event) => setEditing({ ...editing, notes: event.target.value })} />
            </label>
          </div>
          {formError && <p className="portal-form-error" role="alert">{formError}</p>}
          <div className="portal-form-actions">
            <button type="submit" className="portal-button portal-button-primary" disabled={busy}>
              {busy ? 'Đang xử lý…' : 'Lưu thay đổi'}
            </button>
            <button type="submit" className="portal-button portal-button-quiet" value="retrigger" disabled={busy}>Gửi lại Webhook</button>
          </div>
        </form>}
      </Modal>
    </>
  );
}
