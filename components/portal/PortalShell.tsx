'use client';

import * as Dialog from '@radix-ui/react-dialog';
import {
  BookOpen, CalendarDays, ChartNoAxesColumn, ChevronLeft, ChevronRight, ClipboardList, GraduationCap,
  House, LayoutDashboard, LogOut, Menu, MessageSquare, NotebookPen, Settings, Users, Workflow, X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useState, type ReactNode } from 'react';
import type { SessionUser, UserRole } from '@/lib/types/zlab';
import { StatusBadge } from './StatusBadge';
import { Toast } from './Toast';

const navigation = {
  ADMIN: [
    { href: '/admin', label: 'Tổng quan', icon: LayoutDashboard },
    { href: '/admin/timetable', label: 'Lịch giảng dạy', icon: CalendarDays },
    { href: '/admin/classes', label: 'Khóa & Lớp học', icon: GraduationCap },
    { href: '/admin/users', label: 'Tài khoản', icon: Users },
    { href: '/admin/leads', label: 'Tư vấn & Leads', icon: MessageSquare },
    { href: '/admin/posts', label: 'Bài viết SEO', icon: BookOpen },
    { href: '/admin/integrations', label: 'Tự động hóa', icon: Workflow },
    { href: '/admin/cms', label: 'Cài đặt Trang chủ', icon: Settings },
  ],
  TEACHER: [
    { href: '/teacher', label: 'Tổng quan', icon: LayoutDashboard },
    { href: '/teacher/classes', label: 'Lớp phụ trách', icon: GraduationCap },
    { href: '/teacher/assignments', label: 'Giao bài Classroom', icon: NotebookPen },
    { href: '/teacher/quizzes', label: 'Kho đề & Luyện thi', icon: ClipboardList },
  ],
  STUDENT: [
    { href: '/student', label: 'Góc học viên', mobileLabel: 'Tổng quan', icon: House },
    { href: '/student/classes', label: 'Lớp & Tài liệu', mobileLabel: 'Lớp học', icon: BookOpen },
    { href: '/student/assignments', label: 'Bài tập lớp', mobileLabel: 'Bài tập', icon: NotebookPen },
    { href: '/student/quizzes', label: 'Luyện đề IELTS', mobileLabel: 'Luyện đề', icon: ClipboardList },
    { href: '/student/reports', label: 'Điểm danh & Báo cáo', mobileLabel: 'Báo cáo', icon: ChartNoAxesColumn },
  ],
} satisfies Record<UserRole, { href: string; label: string; mobileLabel?: string; icon: typeof House }[]>;

export function PortalShell({ children, user, section }: { children: ReactNode; user: SessionUser; section: UserRole }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const clearError = useCallback(() => setError(''), []);

  async function logout() {
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) throw new Error();
      router.replace('/login');
      router.refresh();
    } catch {
      setError('Chưa thể đăng xuất. Vui lòng thử lại.');
      setPending(false);
    }
  }

  const home = navigation[section][0].href;
  const activeLink = (href: string) => pathname === href || (href !== home && pathname.startsWith(href + '/'));
  const isStudentFocus = section === 'STUDENT' && pathname.startsWith('/student/quizzes/') && pathname !== '/student/quizzes';

  if (isStudentFocus) {
    return (
      <div className="portal-focus-mode" data-section="STUDENT">
        <a href="#portal-main" className="skip">Đến nội dung</a>
        <main id="portal-main" className="portal-focus-main" tabIndex={-1}>{children}</main>
        <Toast message={error} tone="error" onDismiss={clearError} />
      </div>
    );
  }

  function nav(compact = false) {
    return (
      <nav className="portal-side-nav" aria-label="Điều hướng tài khoản">
        {navigation[section].map(({ href, label, icon: Icon }) => {
          return (
            <Link key={href} href={href} aria-current={activeLink(href) ? 'page' : undefined} aria-label={label}
              title={compact ? label : undefined} onClick={() => setDrawer(false)}>
              <Icon size={19} aria-hidden="true" /><span>{label}</span>
            </Link>
          );
        })}
        <Link href="/" aria-label="Trang chủ ZLAB" title={compact ? 'Trang chủ ZLAB' : undefined}>
          <House size={19} aria-hidden="true" /><span>Trang chủ ZLAB</span>
        </Link>
      </nav>
    );
  }

  if (section === 'STUDENT') {
    return (
      <div className="portal-shell portal-student-shell" data-section="STUDENT">
        <a href="#portal-main" className="skip">Đến nội dung</a>
        <header className="portal-topbar portal-student-topbar">
          <div className="portal-student-topbar-inner">
            <Link href={home} className="portal-brand" aria-label="ZLAB">
              <img src="/assets/logo.avif" alt="" /><span>ZLAB</span>
            </Link>
            <nav className="portal-student-nav" aria-label="Điều hướng học viên">
              {navigation.STUDENT.map(({ href, mobileLabel, icon: Icon }) => (
                <Link key={href} href={href} aria-current={activeLink(href) ? 'page' : undefined}>
                  <Icon size={17} aria-hidden="true" /><span>{mobileLabel ?? href}</span>
                </Link>
              ))}
            </nav>
            <div className="portal-student-actions">
              <div className="portal-account"><strong>{user.full_name}</strong><StatusBadge status={user.role} /></div>
              <button type="button" className="portal-button portal-button-quiet portal-logout" onClick={logout} disabled={pending} aria-label="Đăng xuất">
                <LogOut size={17} aria-hidden="true" /><span>{pending ? 'Đang đăng xuất…' : 'Đăng xuất'}</span>
              </button>
            </div>
          </div>
        </header>
        <main id="portal-main" className="portal-main" tabIndex={-1}>{children}</main>
        <nav className="portal-bottom-nav" aria-label="Điều hướng nhanh">
          {navigation.STUDENT.map(({ href, mobileLabel, icon: Icon }) => (
            <Link key={href} href={href} aria-current={activeLink(href) ? 'page' : undefined}>
              <Icon size={20} aria-hidden="true" /><span>{mobileLabel}</span>
            </Link>
          ))}
        </nav>
        <Toast message={error} tone="error" onDismiss={clearError} />
      </div>
    );
  }

  return (
    <div className="portal-shell" data-collapsed={collapsed} data-section={section}>
      <a href="#portal-main" className="skip">Đến nội dung</a>
      <aside className="portal-sidebar">
        <Link href={home} className="portal-brand" aria-label="ZLAB"><img src="/assets/logo.avif" alt="" /><span>ZLAB</span></Link>
        {nav(collapsed)}
        <button type="button" className="portal-icon-button portal-collapse" onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'} aria-expanded={!collapsed}>
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </aside>
      <div className="portal-shell-body">
        <header className="portal-topbar">
          <Dialog.Root open={drawer} onOpenChange={setDrawer}>
            <Dialog.Trigger asChild><button className="portal-icon-button portal-drawer-trigger" aria-label="Mở menu"><Menu size={23} /></button></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="portal-overlay" />
              <Dialog.Content className="portal-drawer">
                <Dialog.Title>ZLAB</Dialog.Title>
                <Dialog.Description className="sr-only">Điều hướng tài khoản ZLAB</Dialog.Description>
                <Dialog.Close className="portal-icon-button portal-dialog-close" aria-label="Đóng menu"><X size={21} /></Dialog.Close>
                {nav()}
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <div className="portal-account"><strong>{user.full_name}</strong><StatusBadge status={user.role} /></div>
          <button type="button" className="portal-button portal-button-quiet portal-logout" onClick={logout} disabled={pending} aria-label="Đăng xuất">
            <LogOut size={17} aria-hidden="true" /><span>{pending ? 'Đang đăng xuất…' : 'Đăng xuất'}</span>
          </button>
        </header>
        <main id="portal-main" className="portal-main" tabIndex={-1}>{children}</main>
      </div>
      <Toast message={error} tone="error" onDismiss={clearError} />
    </div>
  );
}
