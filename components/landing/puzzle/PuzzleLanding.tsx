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
  ['Con học lớp 6–8, nên chọn KET tiêu chuẩn hay KET toàn diện?', 'KET tiêu chuẩn có 2 buổi mỗi tuần để luyện nghe, nói, đọc và viết theo dạng đề Cambridge A2 Key. Nếu con cần ôn cả bài trên trường, KET toàn diện có thêm 2 buổi củng cố từ vựng và ngữ pháp, tổng cộng 4 buổi mỗi tuần.'],
  ['Lớp 9 muốn ôn thi vào lớp 10 thì học gì ở ZLAB?', 'Với môn tiếng Anh, bạn có thể chọn lớp ôn thi vào lớp 10 để ôn kiến thức lớp 9 và luyện đề. ZLAB cũng có các lớp Toán 9 và Ngữ văn 9. Khi nhắn thầy cô, bạn nhớ ghi môn cần ôn và phần mình hay mất điểm nhé.'],
  ['Mới bắt đầu học IELTS thì chọn lớp nào?', 'Nếu bạn cần học lại từ vựng và ngữ pháp căn bản, hãy bắt đầu với Pre-IELTS. Nếu đã ở khoảng 3.5 và muốn hướng tới 5.0+, bạn có thể cân nhắc IELTS Foundation. Hãy gửi thầy cô kết quả gần nhất và ngày dự định thi để được tư vấn.'],
  ['ZLAB có lớp buổi tối hoặc cuối tuần không?', 'Có. ZLAB từng mở lớp KET vào tối thứ Hai và thứ Tư, từ 18h đến 20h, hoặc sáng thứ Bảy và Chủ nhật. Lịch thay đổi theo đợt. Bạn có thể nhắn Zalo cho thầy cô biết lớp muốn học và giờ rảnh để hỏi lịch mới nhất cùng học phí.'],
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
            <h2>Học tiếng Anh <em>ở Nhà Bè</em></h2>
            <p>Ở ZLAB, có bạn đang học lớp 6 muốn tự tin hơn khi nói tiếng Anh, có bạn lớp 9 đang tập làm đề để thi vào lớp 10. Mỗi bạn có một mục tiêu riêng.</p>
            <p>Bạn có thể chọn lớp bám sát chương trình THCS, THPT hoặc luyện thi Cambridge và IELTS. Nếu muốn vừa học KET vừa theo kịp bài trên trường, bạn có thể kết hợp cả hai trong lớp KET toàn diện.</p>
            <a href="#chuong-trinh" className={s.link}>
              Xem chương trình học <ArrowUpRight size={19} />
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
          <h2>Chọn lớp <em>thế nào?</em></h2>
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
          <strong>Liên hệ ZLAB Nhà Bè</strong>
          <a href={map} target="_blank" rel="noreferrer"><MapPin />{content.address}</a>
          <a href={messengerUrl(content.facebookUrl)} target="_blank" rel="noreferrer"><Image src={messengerIcon} unoptimized width={22} height={22} alt="" />Nhắn Messenger</a>
          <a href={content.zaloUrl} target="_blank" rel="noreferrer"><Image src={zaloIcon} unoptimized width={22} height={22} alt="" />Nhắn Zalo</a>
          <a href={'tel:' + content.phoneHref}><Phone />{content.phone}</a>
        </address>
        <nav aria-label="Liên kết cuối trang">
          <strong>Góc học viên</strong>
        <a href="/tests">Kho đề miễn phí</a>
        <a href="/blog">Bài viết tự học</a>
        <a href="/login">Đăng nhập Góc học tập</a>
        <a href={content.facebookUrl || 'https://www.facebook.com/profile.php?id=61586687183939'} target="_blank" rel="noreferrer">Facebook ↗</a>
        </nav>
        </div>
        <div className={s.copyright}>© {new Date().getFullYear()} Anh ngữ ZLAB</div>
      </footer>

      <ConsultationNotebook contact={content} />
    </div>
  );
}
