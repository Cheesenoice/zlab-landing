import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, Clock3, MapPin, UserRound } from 'lucide-react';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PublicFrame } from '@/components/portal/PublicFrame';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { landingSettings, publicClasses } from '@/lib/public/data';
import { categories, formatTuition, localDate, remainingSeats } from '@/lib/public/shared';
import type { CourseCategory } from '@/lib/types/zlab';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Lịch học và lớp còn chỗ tại Nhà Bè | ZLAB',
  description: 'Xem giờ học, ngày khai giảng, giáo viên và số chỗ còn trống cho các lớp IELTS, Cambridge KET, tiếng Anh, Toán và Ngữ văn tại ZLAB.',
  alternates: { canonical: '/schedule' },
};

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ category?: string | string[] }> }) {
  const { category } = await searchParams;
  const selected = typeof category === 'string' && Object.hasOwn(categories, category) ? category as CourseCategory : undefined;
  const classes = publicClasses(selected);
  const { content } = landingSettings();

  return (
    <PublicFrame current="/schedule">
      <PageHeader title="Lịch học tại ZLAB" description="Xem ngày khai giảng, giờ học và số chỗ còn trống ở từng lớp tại Nhà Bè." />
      <nav className="portal-tabs portal-filter-row" aria-label="Nhóm khóa học">
        <Link href="/schedule" aria-current={!selected ? 'page' : undefined}>Tất cả lớp</Link>
        {Object.entries(categories).map(([key, label]) => <Link key={key} href={`/schedule?category=${key}`}
          aria-current={selected === key ? 'page' : undefined}>{label}</Link>)}
      </nav>
      {classes.length ? <div className="portal-schedule-list">
        {classes.map((item) => {
          const seats = remainingSeats(item);
          return <article className="portal-schedule-row" key={item.id}>
            <div className="portal-schedule-name">
              <p className="portal-mark">{item.code}</p><h2>{item.name}</h2><p className="portal-muted">{item.course_title} · {item.level_label}</p>
              <dl className="portal-course-facts">
                <div><dt>Học phí</dt><dd className={item.tuition_fee === null ? undefined : 'portal-mark'}>{formatTuition(item.tuition_fee)}</dd></div>
                <div><dt>Thời lượng</dt><dd>{item.duration_text || 'Liên hệ'}</dd></div>
              </dl>
            </div>
            <ul className="portal-detail-list">
              <li><UserRound size={17} /><span>{item.teacher_name}</span></li>
              <li><Clock3 size={17} /><span>{item.schedule_text}</span></li>
              <li><CalendarDays size={17} /><time dateTime={item.start_date}>Khai giảng {localDate(item.start_date)}</time></li>
              <li><MapPin size={17} /><span>{item.campus}</span></li>
            </ul>
            <div className="portal-schedule-actions">
              <div><StatusBadge status={item.status} /> <StatusBadge label={seats ? `Còn ${seats} chỗ` : 'Đã đủ chỗ'} tone={seats ? 'positive' : 'quiet'} /></div>
              <progress className="portal-seat-progress" value={seats} max={item.max_students}
                aria-label={`Chỗ còn trống lớp ${item.name}`}>{seats} / {item.max_students}</progress>
              <a className="portal-button portal-button-primary" href={content.zaloUrl} target="_blank" rel="noreferrer">
                {seats ? 'Đăng ký qua Zalo' : 'Hỏi lịch lớp khác'} <ArrowUpRight size={17} />
              </a>
            </div>
          </article>;
        })}
      </div> : <EmptyState title="Chưa có lịch trong nhóm này" description="Xem các lớp khác hoặc hỏi ZLAB về đợt khai giảng tiếp theo."
        action={<Link href="/schedule" className="portal-button portal-button-quiet">Xem tất cả lớp</Link>} />}
    </PublicFrame>
  );
}
