import { messengerIcon, messengerUrl, zaloIcon } from './contact-icons';
import Image from 'next/image';
import type { ReactNode } from 'react';
import { Caveat, Lora } from 'next/font/google';
import { ArrowDown, ArrowUpRight, MapPin, Phone, Plus } from 'lucide-react';
import type { LandingContent, PublicClass, PublicCourse } from '@/lib/public/shared';
import Brand from './Brand';
import ConsultationNotebook, { ConsultationButton } from './ConsultationNotebook';
import Collage from './Collage';
import { ChatSticker, Heart } from './Stationery';
import { publicPrograms } from '@/lib/public/data';
import { catalogUrl, textOn } from './programs-data';
import Link from 'next/link';
import Joint from './PuzzleJoint';
import { Sticker } from './Sticker';
import Programs from './Programs';
import { stories } from './stories-data';
import { Stories } from './Stories';
import { Header } from './Actions';
import { FreeTests, ReadingCorner } from './LearningResources';
import s from './puzzle.module.css';

const pen = Caveat({ weight: '700', subsets: ['latin'], variable: '--pen' });
const serif = Lora({ style: 'italic', weight: '500', subsets: ['latin', 'vietnamese'], variable: '--serif' });

const faq = [
  ['Mình chưa biết nên bắt đầu từ đâu?', 'Bạn có thể làm một đề mẫu trong Kho đề miễn phí hoặc để lại số điện thoại ở nút Tư vấn. Thầy cô sẽ hỏi về mục tiêu và những phần bạn thấy khó để gợi ý lớp phù hợp.'],
  ['Nên thi Cambridge hay IELTS?', 'Cambridge A2 Key và B1 Preliminary giúp bạn đặt mục tiêu theo từng cấp độ. Nếu bạn cần điểm IELTS để xét tuyển, hãy trao đổi với ZLAB về mức điểm trường yêu cầu và thời gian còn lại trước kỳ thi.'],
  ['Xem học phí và thời lượng khóa học ở đâu?', 'Chọn một khóa trong mục Chi tiết khóa học để xem thông tin. Bấm Tư vấn để nhận lịch và học phí theo lớp bạn quan tâm.'],
  ['Có thể luyện đề tại nhà không?', 'Có. Hãy vào Kho đề để làm bài mẫu. Nếu đã có tài khoản do trung tâm cấp, bạn có thể đăng nhập Góc học tập để xem bài tập và theo dõi kết quả.'],
];

// Fall back to the live subtitle whenever an editor changes the course copy.
const mobileCopy = new Map([
  ['Ôn ngữ pháp, luyện giao tiếp và ôn thi tiếng Anh vào lớp 10.', 'Giao tiếp và ôn thi vào lớp 10'],
  ['KET tiêu chuẩn, KET toàn diện và lộ trình lên PET (B1).', 'Từ KET (A2) đến PET (B1)'],
  ['Pre-IELTS, Foundation, Heroer và Intensive theo từng mức điểm.', 'Từ Pre-IELTS đến Intensive'],
  ['Lớp theo khối 6–9 và nhóm bổ trợ Toán, Văn cho học sinh lớp 6–8.', 'Lớp 6–9 và nhóm học bổ trợ'],
]);

function ProgramOverview({programs}: {programs: ReturnType<typeof publicPrograms>}) {
  return (
    <section id="chuong-trinh" className={s.explorerSection}>
      <div id="khoa-hoc" className={s.explorerHead}>
        <h2>Chương trình <em>học</em></h2>
      </div>
      <div className={s.programs}>
        {programs.map((program, index) => {
          return (
            <Link href={catalogUrl(program.id)} key={program.id} style={{ zIndex: programs.length-index, background: program.color || '#cceaff', color: program.color || '#cceaff' }}>
              <div style={{color:textOn(program.color || '#cceaff')}}>
                <h3>{program.title}</h3>
                <p className={s.fullCopy}>{program.subtitle}</p>
                <p className={s.shortCopy}>{mobileCopy.get(program.subtitle ?? '') ?? program.subtitle}</p>
                <span><b className={s.fullCopy}>Xem chương trình</b><b className={s.shortCopy}>Xem chi tiết</b> <ArrowUpRight size={17}/></span>
              </div>
              {program.image_url?.startsWith('/uploads/') ?
                <Image src={program.image_url} width={116} height={116} unoptimized className={s.programImage} alt="" /> :
                <Sticker index={program.sticker}/>}

              {index % 2 === 0 && index+1 < programs.length && <Joint className={s.sideJoint} />}
              {index+2 < programs.length && <Joint className={s.bottomJoint} />}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default function PuzzleLanding({
  content,
  courses,
  classes,
  afterIntro,
  afterTests,
}: {
  content: LandingContent;
  courses: PublicCourse[];
  classes: PublicClass[];
  afterIntro?: ReactNode;
  afterTests?: ReactNode;
}) {

  const programs = publicPrograms();
  const map = content.mapUrl || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(content.address);

  return (
    <div className={[s.page, pen.variable, serif.variable].join(' ')} id="dau-trang">
      <Header />
      <main id="noi-dung">
        <section className={s.hero}>
          <Collage />
          <div className={s.intro}>
            <h1>
              Học tiếng Anh<br />
              <em>
                theo cách{' '}
                <span>
                  của bạn
                  <svg viewBox="0 0 250 23" aria-hidden="true">
                    <path d="M3 12C49 3 165 -8 246 11Q254 15 245 17Q151 7 7 22Q-1 23 3 12" fill="#ffcf00" />
                  </svg>
                </span>
              </em>
            </h1>
            <p>Khám phá các lớp tiếng Anh THCS, THPT, Cambridge và IELTS tại Trung tâm Anh ngữ ZLAB Nhà Bè.</p>
            <ConsultationButton className={s.cta} />
          </div>
          <a className={s.notch} href="#khoa-hoc" aria-label="Khám phá khóa học">
            <svg viewBox="0 0 222 66" aria-hidden="true">
              <path d="M0 66C55 66 44 1 97 1H125C177 1 169 66 222 66Z" fill="white" />
            </svg>
            <ArrowDown size={26} strokeWidth={1.7} />
          </a>
        </section>

        <ProgramOverview programs={programs} />
        <Programs programs={programs} classes={classes} courses={courses} />

        <section id="ve-zlab" className={s.about}>
          <figure>
            <Image src="/assets/speak-campaign.webp" width={900} height={600} alt="Minh họa một buổi luyện nói tại ZLAB" />
            <figcaption>Let’s speak!</figcaption>
            <ChatSticker className={s.smallPiece} />
          </figure>
          <div>
            <h2>Mỗi kỹ năng là <em>một mảnh ghép</em></h2>
            <p>Khi nghe một câu chuyện, bạn học cách người khác diễn đạt. Khi kể lại câu chuyện ấy, bạn tập chọn từ và nói theo cách của mình.</p>
            <p>Tại ZLAB, thầy cô kết hợp nghe, nói, đọc và viết trong từng chủ đề. Bạn được sửa bài trên lớp, luyện đề tại nhà và theo dõi kết quả trong Góc học tập.</p>
            <a href="#kho-de" className={s.link}>
              Làm thử đề mẫu <ArrowUpRight size={19} />
            </a>
          </div>
        </section>

        {afterIntro}

        <section className={s.voices} id="hoc-vien">
          <Stories stories={stories} />
          <Heart className={s.spark} />
        </section>

        <FreeTests />
        {afterTests}
        <ReadingCorner />

        <section id="giai-dap" className={s.faq}>
          <h2>Bạn còn <em>thắc mắc?</em></h2>
          <div>
            {faq.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}<Plus size={21} /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

      </main>

      <footer className={s.footer} id="lien-he">
        <div className={s.footerBody}>
          <a href="#dau-trang" aria-label="ZLAB – Về đầu trang"><Brand /></a>
          <address className={s.directory}>
          <strong>Liên hệ ZLAB</strong>
          <a href={map} target="_blank" rel="noreferrer"><MapPin />{content.address}</a>
          <a href={messengerUrl(content.facebookUrl)} target="_blank" rel="noreferrer"><Image src={messengerIcon} unoptimized width={22} height={22} alt="" />Nhắn Messenger</a>
          <a href={content.zaloUrl} target="_blank" rel="noreferrer"><Image src={zaloIcon} unoptimized width={22} height={22} alt="" />Nhắn Zalo</a>
          <a href={'tel:' + content.phoneHref}><Phone />{content.phone}</a>
        </address>
        <nav aria-label="Liên kết cuối trang">
          <strong>Góc học viên</strong>
        <a href="/tests">Kho đề</a>
        <a href="/blog">Bài viết</a>
        <a href="/login">Góc học tập</a>
        <a href={content.facebookUrl || 'https://www.facebook.com/profile.php?id=61586687183939'} target="_blank" rel="noreferrer">Facebook ↗</a>
        </nav>
        </div>
        <div className={s.copyright}>© {new Date().getFullYear()} Anh ngữ ZLAB</div>
      </footer>

      <ConsultationNotebook contact={content} />
    </div>
  );
}
