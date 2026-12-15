'use client';

import { ArrowUpRight, Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { UserRole } from '@/lib/types/zlab';

const destination: Record<UserRole, string> = { ADMIN: '/admin', TEACHER: '/teacher', STUDENT: '/student' };

function target(next: string | undefined, role: UserRole) {
  if (!next || !next.startsWith('/') || /^\/[\\/]/.test(next) || /[\u0000-\u0020\\]/.test(next)) return destination[role];
  const url = new URL(next, window.location.origin);
  if (url.origin !== window.location.origin || /^\/(?:login|api)(?:\/|$)/.test(url.pathname)) return destination[role];
  const area = /^\/(admin|teacher|student)(?:\/|$)/.exec(url.pathname)?.[1];
  if (area && role !== 'ADMIN' && `/${area}` !== destination[role]) return destination[role];
  return url.pathname + url.search + url.hash;
}

const demos = [
  ['Admin', 'admin@zlab.edu.vn'],
  ['Giáo viên', 'gv.minh@zlab.edu.vn'],
  ['Học viên', 'hv.anhkhoa@zlab.edu.vn'],
] as const;

export function LoginForm({ next, demo }: { next?: string; demo: boolean }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      if (response.status === 401) {
        setError('Tài khoản hoặc mật khẩu chưa đúng.');
        return;
      }
      if (!response.ok) throw new Error();
      const data = await response.json() as { user: { role: UserRole } };
      window.location.assign(target(next, data.user.role));
    } catch {
      setError('Chưa thể đăng nhập. Vui lòng thử lại.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} className="portal-form">
        <label htmlFor="identifier">Email hoặc tên đăng nhập</label>
        <input autoComplete="username" id="identifier" value={identifier} onChange={(event) => setIdentifier(event.target.value)} required maxLength={254} />
        <label htmlFor="password">Mật khẩu</label>
        <div className="portal-password">
          <input id="password" type={visible ? 'text' : 'password'} autoComplete="current-password" value={password}
            onChange={(event) => setPassword(event.target.value)} required maxLength={1024} />
          <button className="portal-icon-button" type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button>
        </div>
        {error && <p className="portal-form-error" role="alert">{error}</p>}
        <button type="submit" className="portal-button portal-button-primary" disabled={pending}>
          {pending ? 'Đang đăng nhập…' : 'Đăng nhập'} <ArrowUpRight size={18} />
        </button>
      </form>
      {demo && <div className="portal-demo-login">
        <p>Đăng nhập nhanh (Local Dev)</p>
        <div>{demos.map(([label, email]) => <button key={email} type="button" className="portal-button portal-button-quiet" disabled={pending}
          onClick={() => { setIdentifier(email); setPassword('Zlab@2026'); setError(''); }}>{label}</button>)}</div>
      </div>}
    </>
  );
}
