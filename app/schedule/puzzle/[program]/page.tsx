import type { Metadata } from 'next';
import { Lora } from 'next/font/google';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Phone } from 'lucide-react';
import { publicPrograms, landingSettings, publicClasses, publicCourses } from '@/lib/public/data';
import { formatTuition, remainingSeats } from '@/lib/public/shared';
import { availableClasses, catalogUrl, textOn } from '@/components/landing/puzzle/programs-data';
import { Sticker } from '@/components/landing/puzzle/Sticker';
import Brand from '@/components/landing/puzzle/Brand';
import PuzzleScheduleStudio from '@/components/landing/puzzle/PuzzleScheduleStudio';
import s from '@/components/landing/puzzle/puzzle-schedule.module.css';

const serif = Lora({ style: 'italic', weight: '500', subsets: ['latin', 'vietnamese'], variable: '--serif' });
type Props = PageProps<'/schedule/puzzle/[program]'>;

async function getProgram(params: Props['params']) {
  const { program } = await params;
  return publicPrograms().find(item => item.id === program) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const group = await getProgram(params);
  return { title: group.title + ' tại ZLAB Nhà Bè | Lịch khai giảng', description: group.subtitle };
}

export default async function ProgramPage({ params, searchParams }: Props) {
  const group = await getProgram(params);
  const query = await searchParams;
  const { content } = landingSettings();
  const courses = publicCourses(group.category).filter(item => item.program_id === group.id);
  const available = availableClasses(publicClasses(group.category), courses);
  const course = query.course !== undefined
    ? courses.find(item => item.code === query.course) ?? notFound()
    : courses.find(item => available.some(row => row.course_id === item.id)) ?? courses[0];
  const classes = available.filter(row => row.course_id === course?.id);
  const seats = classes.reduce((total, row) => total + remainingSeats(row), 0);
  const initialId = classes.find(row => row.id === query.class)?.id ?? classes[0]?.id;
  const phone = 'tel:' + content.phoneHref;

  return (
    <div className={[s.page, serif.variable].join(' ')}>
      <header className={s.header}>
        <Link href="/landing-lab/puzzle"><Brand /></Link>
        <Link className={s.back} href="/landing-lab/puzzle#chuong-trinh" aria-label="Chương trình học"><ArrowLeft size={17}/> Chương trình học</Link>
        <a className={s.call} href={phone} aria-label={'Gọi ' + content.phone}><Phone size={16}/> {content.phone}</a>
      </header>
      <main>
        <section className={s.hero} style={{ background: course?.color || group.color || '#cceaff', color: textOn(course?.color || group.color || '#cceaff') }}>
          <div>
            {courses.length > 1 && (
              <nav className={s.levels} aria-label={'Khóa học ' + group.title}>
                {courses.map(item => (
                  <Link key={item.id} href={catalogUrl(group.id, item.code)}
                    aria-current={item.id === course.id ? 'page' : undefined}>
                    {item.short_title || item.title}
                  </Link>
                ))}
              </nav>
            )}
            <h1>{course?.title ?? group.title}</h1>
            {group.description && <p style={{whiteSpace:'pre-line'}}>{group.description}</p>}
            <p>{course?.description || group.subtitle}</p>
            {course?.audience && <p><strong>Đối tượng</strong> · {course.audience}</p>}
            {course?.focus && <p><strong>Trọng tâm</strong> · {course.focus}</p>}

            {course && (
              <dl className={s.facts}>
                <div><dt>Trình độ &amp; đầu ra</dt><dd>{course.level_label || 'Theo đầu vào'}</dd></div>
                <div><dt>Thời lượng</dt><dd>{course.duration_text || 'Liên hệ'}</dd></div>
                <div><dt>Học phí</dt><dd>{formatTuition(course.tuition_fee)}{course.tuition_fee != null && course.fee_period && ' / '+course.fee_period}</dd></div>
              </dl>
            )}
            <a className={s.cta} href={phone}>Nhận lịch và học phí mới <Phone size={16}/></a>
          </div>
          <figure className={s.photo}>
            <img src={course?.image_url || group.image_url || '/assets/demo/hero-classroom.jpg'} alt="" />
            <Sticker index={group.sticker}/>
          </figure>
        </section>
        <section id="lich-hoc" className={s.schedule}>
          <h2>Lịch <em>khai giảng</em></h2>
          {group.schedule_notice && <p>{group.schedule_notice}</p>}
          {group.reference_schedule && <details>
            <summary>Lịch tham khảo đã công bố</summary>
            <p style={{whiteSpace:'pre-line'}}>{group.reference_schedule}</p>
          </details>}
          <details style={{ marginTop: 28 }} open={seats > 0}>
            <summary style={{ cursor: 'pointer' }}>Xem mô phỏng chọn chỗ ngồi</summary>
          {seats > 0 ? (
            <>
              <PuzzleScheduleStudio key={course.id + ':' + initialId} classes={classes} initialId={initialId} contact={content} />
            </>
          ) : <p>Chưa có lớp còn chỗ.</p>}
          </details>
        </section>
      </main>
      <footer className={s.footer}><span>{content.address}</span><a href={phone}>{content.phone}</a></footer>
    </div>
  );
}
