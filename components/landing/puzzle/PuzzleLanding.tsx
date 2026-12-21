import Image from 'next/image';
import { Caveat, Lora } from 'next/font/google';
import { ArrowDown, ArrowUpRight, MapPin, MessageCircle, Phone, Plus } from 'lucide-react';
import type { LandingContent, PublicClass, PublicCourse } from '@/lib/public/shared';
import { ConceptSwitcher } from '../LandingLabShared';
import Collage, { Piece, Spark } from './Collage';
import Programs from './Programs';
import { Stories } from './Stories';
import { Header, PuzzleProgramExplorer, Signup, Timetable } from './Actions';
import s from './puzzle.module.css';

const pen = Caveat({ weight: '700', subsets: ['latin'], variable: '--pen' });
const serif = Lora({ style: 'italic', weight: '500', subsets: ['latin', 'vietnamese'], variable: '--serif' });

const faq = [
  ['Mình chưa biết nên bắt đầu từ đâu?', 'Hãy kể cho ZLAB về lớp bạn đang học, mục tiêu và kỹ năng bạn thấy khó nhất. Chọn “Cần tư vấn thêm” trong biểu mẫu để cùng thầy cô tìm lớp phù hợp.'],
  ['Nên thi Cambridge hay IELTS?', 'Cambridge A2 Key và B1 Preliminary giúp bạn đặt mục tiêu theo từng cấp độ. Nếu bạn cần điểm IELTS để xét tuyển, hãy trao đổi với ZLAB về mức điểm trường yêu cầu và thời gian còn lại trước kỳ thi.'],
  ['Xem học phí và thời lượng khóa học ở đâu?', 'Chọn từng khóa học trong mục Chương trình học hoặc bấm vào từng mảnh ghép để xem học phí, thời lượng và lịch khai giảng trực tiếp.'],
  ['Có thể luyện đề tại nhà không?', 'Có. Hãy vào Kho đề để làm bài mẫu. Nếu đã có tài khoản do trung tâm cấp, bạn có thể đăng nhập Góc học tập để xem bài tập và theo dõi kết quả.'],
];

export default function PuzzleLanding({
  content,
  courses,
  classes,
}: {
  content: LandingContent;
  courses: PublicCourse[];
  classes: PublicClass[];
}) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  const openClasses = classes.filter(
    (row) => row.status === 'OPEN' && row.start_date.slice(0, 10) >= today
  );
  const englishOpenClasses = openClasses.filter((row) => row.category !== 'TOAN_VAN');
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
            <a className={s.cta} href="#lien-he">
              Đăng ký tư vấn <ArrowUpRight size={21} />
            </a>
          </div>
          <a className={s.notch} href="#khoa-hoc" aria-label="Khám phá khóa học">
            <svg viewBox="0 0 222 66" aria-hidden="true">
              <path d="M0 66C55 66 44 1 97 1H125C177 1 169 66 222 66Z" fill="white" />
            </svg>
            <ArrowDown size={26} strokeWidth={1.7} />
          </a>
        </section>

        <Programs />

        <PuzzleProgramExplorer courses={courses} classes={openClasses} contact={content} />

        <section id="ve-zlab" className={s.about}>
          <figure>
            <Image src="/assets/speak-campaign.webp" width={900} height={600} alt="Minh họa một buổi luyện nói tại ZLAB" />
            <figcaption>Let’s speak!</figcaption>
            <Piece className={s.smallPiece} />
          </figure>
          <div>
            <h2>Mỗi kỹ năng là <em>một mảnh ghép</em></h2>
            <p>Khi nghe một câu chuyện, bạn học cách người khác diễn đạt. Khi kể lại câu chuyện ấy, bạn tập chọn từ và nói theo cách của mình.</p>
            <p>Tại ZLAB, thầy cô kết hợp nghe, nói, đọc và viết trong từng chủ đề. Bạn được sửa bài trên lớp, luyện đề tại nhà và theo dõi kết quả trong Góc học tập.</p>
            <a href="/tests" className={s.link}>
              Làm thử đề mẫu <ArrowUpRight size={19} />
            </a>
          </div>
        </section>

        <section className={s.voices} id="hoc-vien">
          <Stories />
          <Spark className={s.spark} />
        </section>

        <Timetable classes={englishOpenClasses} contact={content} />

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

        <section id="lien-he" className={s.contact}>
          <div className={s.reach}>
            <h2>Cùng ZLAB <em>bắt đầu nhé!</em></h2>
            <p>Để lại thông tin để thầy cô tư vấn lộ trình, học phí và khung giờ phù hợp với bạn.</p>
            <a href={'tel:' + content.phoneHref}><Phone />{content.phone}</a>
            <a href={content.zaloUrl} target="_blank" rel="noreferrer"><MessageCircle />Nhắn Zalo</a>
            <a href={map} target="_blank" rel="noreferrer"><MapPin />{content.address}</a>
          </div>
          <Signup contact={content} />
        </section>
      </main>

      <footer className={s.footer}>
        <a href="#dau-trang"><img src="/assets/logo-zlab.png" alt="ZLAB – Về đầu trang" /></a>
        <span>© {today.slice(0, 4)} Anh ngữ ZLAB</span>
        <a href="/tests">Kho đề</a>
        <a href="/blog">Bài viết</a>
        <a href="/login">Góc học tập</a>
        <a href={content.facebookUrl || 'https://www.facebook.com/profile.php?id=61586687183939'} target="_blank" rel="noreferrer">Facebook ↗</a>
      </footer>

      <ConceptSwitcher current="puzzle" />
    </div>
  );
}
