'use client';

import { Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { Modal } from '@/components/portal/Modal';
import { PageHeader } from '@/components/portal/PageHeader';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Toast } from '@/components/portal/Toast';
import { fold } from '@/lib/public/editorial';
import type { SessionUser, User, UserRole } from '@/lib/types/zlab';

type Account = Omit<User, 'password_hash'>;
type DialogState = { mode: 'create' } | { mode: 'edit' | 'password' | 'status' | 'delete'; user: Account };
const roles: Record<UserRole, string> = { STUDENT: 'Học viên', TEACHER: 'Giáo viên', ADMIN: 'Quản trị viên' };
const titles = { create: 'Tạo tài khoản', edit: 'Sửa tài khoản', password: 'Đặt lại mật khẩu', status: 'Đổi trạng thái', delete: 'Xóa tài khoản' };
const endpoint = '/api/admin/users';

export default function UsersPage() {
  const [session, setSession] = useState<SessionUser | null>(null);
  const [users, setUsers] = useState<Account[] | null>(null);
  const [role, setRole] = useState<UserRole | ''>('');
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [pending, setPending] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  const dismiss = useCallback(() => setNotice(''), []);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([fetch('/api/auth/me', { signal: controller.signal }), fetch(endpoint, { signal: controller.signal, cache: 'no-store' })])
      .then(async ([auth, response]) => {
        if (!auth.ok || !response.ok) throw new Error();
        const [identity, accounts] = await Promise.all([auth.json(), response.json()]) as [{ user: SessionUser }, { users: Account[] }];
        setSession(identity.user);
        setUsers(accounts.users);
      }).catch(() => { if (!controller.signal.aborted) setLoadError(true); });
    return () => controller.abort();
  }, [reload]);

  function open(next: DialogState) { setFormError(''); setDialog(next); }
  const account = dialog && 'user' in dialog ? dialog.user : undefined;
  const matches = users?.filter((user) => (!role || user.role === role)
    && fold(`${user.full_name} ${user.email} ${user.username} ${user.phone ?? ''}`).includes(fold(search.trim()))) ?? [];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || pending) return;
    const form = new FormData(event.currentTarget);
    const selected = 'user' in dialog ? dialog.user : undefined;
    const method = dialog.mode === 'create' ? 'POST' : dialog.mode === 'delete' ? 'DELETE' : 'PATCH';
    let payload: Record<string, unknown> = {};
    if (dialog.mode === 'create' || dialog.mode === 'edit') {
      payload = { full_name: form.get('full_name'), email: form.get('email'), username: form.get('username'),
        phone: form.get('phone'), role: form.get('role') };
      if (dialog.mode === 'create') payload.password = form.get('password');
    }
    if (dialog.mode === 'password') {
      if (form.get('password') !== form.get('confirmation')) { setFormError('Hai mật khẩu chưa khớp.'); return; }
      payload = { password: form.get('password') };
    }
    if (dialog.mode === 'status') payload = { status: selected?.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' };
    setFormError('');
    setPending(true);
    try {
      const response = await fetch(selected ? `${endpoint}/${encodeURIComponent(selected.id)}` : endpoint, {
        method, ...(method === 'DELETE' ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
      });
      if (response.status === 409) {
        const result = await response.json() as { error?: string };
        const reason = result.error ?? '';
        throw new Error(reason.includes('administrator') ? 'Phải giữ lại ít nhất một quản trị viên đang hoạt động.'
          : reason.includes('unique') ? 'Email hoặc tên đăng nhập đã được sử dụng.'
          : reason.includes('Reassign') ? 'Hãy bàn giao các lớp phụ trách trước khi đổi vai trò.'
          : 'Tài khoản có dữ liệu liên quan nên chưa thể thực hiện thao tác này.');
      }
      if (!response.ok) throw new Error(response.status === 400 ? 'Thông tin chưa hợp lệ. Hãy kiểm tra các trường đã nhập.' : 'Chưa thể lưu thay đổi. Vui lòng thử lại.');
      if (method === 'DELETE') {
        setUsers((list) => list?.filter(({ id }) => id !== selected?.id) ?? []);
      } else {
        const { user } = await response.json() as { user: Account };
        setUsers((list) => [...(list ?? []).filter(({ id }) => id !== user.id), user].sort((a, b) => a.full_name.localeCompare(b.full_name, 'vi')));
      }
      setNotice(dialog.mode === 'delete' ? 'Đã xóa tài khoản.' : dialog.mode === 'password' ? 'Đã đặt lại mật khẩu.' : 'Đã lưu tài khoản.');
      setDialog(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Chưa thể hoàn tất thao tác.');
    } finally { setPending(false); }
  }

  const content = <>
    <PageHeader title="Tài khoản" description="Tìm và quản lý tài khoản học viên, giáo viên và quản trị viên."
      action={<button type="button" className="portal-btn portal-btn-primary" onClick={() => open({ mode: 'create' })} disabled={!users}><Plus size={18} /> Tạo tài khoản</button>} />
    <div className="portal-filter-row">
      <div className="portal-tabs" role="group" aria-label="Lọc theo vai trò">
        <button type="button" aria-pressed={!role} onClick={() => setRole('')}>Tất cả</button>
        {(Object.keys(roles) as UserRole[]).map((key) => <button type="button" key={key} aria-pressed={role === key} onClick={() => setRole(key)}>{roles[key]}</button>)}
      </div>
      <div className="portal-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Tìm tài khoản" placeholder="Tìm tên, email, tên đăng nhập…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
    </div>
    {loadError ? <EmptyState title="Chưa tải được tài khoản" action={<button className="portal-btn portal-btn-secondary" onClick={() => { setLoadError(false); setReload((n) => n + 1); }}>Tải lại</button>} />
      : !users ? <p role="status" className="portal-muted">Đang tải tài khoản…</p>
      : !matches.length ? <EmptyState title="Không tìm thấy tài khoản" description="Thử đổi từ khóa hoặc bộ lọc vai trò." />
      : <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Tài khoản ZLAB"><table className="portal-table">
        <thead><tr><th scope="col">Họ và tên</th><th scope="col">Vai trò</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th></tr></thead>
        <tbody>{matches.map((user) => <tr key={user.id}>
          <td><strong>{user.full_name}</strong><small>{user.email} · {user.username}</small></td><td><StatusBadge status={user.role} /></td><td><StatusBadge status={user.status} /></td>
          <td><div className="portal-actions">
            <button className="portal-btn portal-btn-ghost" type="button" onClick={() => open({ mode: 'edit', user })}>Sửa</button>
            <button className="portal-btn portal-btn-ghost" type="button" onClick={() => open({ mode: 'password', user })}>Đặt lại mật khẩu</button>
            <button className="portal-btn portal-btn-ghost" type="button" onClick={() => open({ mode: 'status', user })}>{user.status === 'ACTIVE' ? 'Ngừng hoạt động' : 'Kích hoạt'}</button>
            <button className="portal-btn portal-btn-danger" type="button" onClick={() => open({ mode: 'delete', user })}>Xóa</button>
          </div></td>
        </tr>)}</tbody>
      </table></div>}
    {dialog && <Modal open onOpenChange={(shown) => { if (!shown && !pending) setDialog(null); }} title={titles[dialog.mode]}
      description={account ? `${account.full_name} · ${account.email}` : 'Chọn một trong ba vai trò của ZLAB.'}>
      <form className="portal-form" onSubmit={submit}>
        {(dialog.mode === 'create' || dialog.mode === 'edit') && <div className="portal-form-grid">
          <div className="portal-field"><label htmlFor="account-name">Họ và tên</label><input id="account-name" name="full_name" defaultValue={account?.full_name} required maxLength={500} /></div>
          <div className="portal-field"><label htmlFor="account-email">Email</label><input id="account-email" name="email" type="email" defaultValue={account?.email} required maxLength={254} /></div>
          <div className="portal-field"><label htmlFor="account-username">Tên đăng nhập</label><input id="account-username" name="username" defaultValue={account?.username} required pattern="[a-zA-Z0-9_.\-]+" maxLength={64} /></div>
          <div className="portal-field"><label htmlFor="account-phone">Điện thoại</label><input id="account-phone" name="phone" type="tel" defaultValue={account?.phone ?? ''} maxLength={40} /></div>
          <div className="portal-field"><label htmlFor="account-role">Vai trò</label><select id="account-role" name="role" defaultValue={account?.role ?? 'STUDENT'}>
            {(Object.keys(roles) as UserRole[]).map((key) => <option key={key} value={key}>{roles[key]}</option>)}
          </select></div>
        </div>}
        {(dialog.mode === 'create' || dialog.mode === 'password') && <div className="portal-field">
          <label htmlFor="account-password">{dialog.mode === 'password' ? 'Mật khẩu mới' : 'Mật khẩu'}</label>
          <input id="account-password" name="password" required type="password" autoComplete="new-password" minLength={8} maxLength={1024} />
        </div>}
        {dialog.mode === 'password' && <div className="portal-field"><label htmlFor="account-confirmation">Nhập lại mật khẩu mới</label>
          <input id="account-confirmation" name="confirmation" required type="password" autoComplete="new-password" minLength={8} maxLength={1024} /></div>}
        {dialog.mode === 'status' && <p>{account?.status === 'ACTIVE' ? 'Tài khoản sẽ không thể đăng nhập sau khi ngừng hoạt động.' : 'Tài khoản sẽ có thể đăng nhập trở lại.'}</p>}
        {dialog.mode === 'delete' && <p>Bạn có muốn xóa tài khoản này? Thao tác không thể hoàn tác.</p>}
        {formError && <p className="portal-form-error" role="alert">{formError}</p>}
        <div className="portal-form-actions">
          <button className="portal-btn portal-btn-ghost" type="button" disabled={pending} onClick={() => setDialog(null)}>Hủy</button>
          <button className={`portal-btn ${dialog.mode === 'delete' ? 'portal-btn-danger' : 'portal-btn-primary'}`} disabled={pending} type="submit">
            {pending ? 'Đang xử lý…' : dialog.mode === 'delete' ? 'Xóa tài khoản' : dialog.mode === 'status' ? 'Xác nhận' : 'Lưu'}
          </button>
        </div>
      </form>
    </Modal>}
    <Toast message={notice} onDismiss={dismiss} />
  </>;
  return session ? <PortalShell section="ADMIN" user={session}>{content}</PortalShell> : <main className="portal-main">{content}</main>;
}
