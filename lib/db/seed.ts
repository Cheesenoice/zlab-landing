import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { hashPassword } from '../auth/password.ts';
import { getDb } from './client.ts';
import { seedLeadsAndWebhooks } from './seed-leads.ts';
import { seedTimetable } from './seed-timetable.ts';
import { seedAssignments } from './seed-assignments.ts';
import { seedIeltsPractice } from './seed-ielts.ts';

const now = '2026-12-12T10:00:00.000Z';
const passwordHash = hashPassword('Zlab@2026');
const users = [
  ['usr-admin', 'admin@zlab.edu.vn', 'admin', 'Ban quản trị ZLAB', null, 'ADMIN'],
  ['usr-minh', 'gv.minh@zlab.edu.vn', 'thayminh', 'Thầy Minh Quân', '0903000001', 'TEACHER'],
  ['usr-linh', 'gv.linh@zlab.edu.vn', 'colinh', 'Cô Khánh Linh', '0903000002', 'TEACHER'],
  ['usr-anhkhoa', 'hv.anhkhoa@zlab.edu.vn', 'anhkhoa', 'Lê Trần Anh Khoa', '0904000001', 'STUDENT'],
  ['usr-dangkhoa', 'hv.dangkhoa@zlab.edu.vn', 'dangkhoa', 'Đinh Quốc Đăng Khoa', '0904000002', 'STUDENT'],
  ['usr-hongphuong', 'hv.hongphuong@zlab.edu.vn', 'hongphuong', 'Đinh Thị Hồng Phương', '0904000003', 'STUDENT'],
  ['usr-minhthu', 'hv.minhthu@zlab.edu.vn', 'minhthu', 'Nguyễn Minh Thư', '0904000004', 'STUDENT'],
  ['usr-giahan', 'hv.giahan@zlab.edu.vn', 'giahan', 'Trần Gia Hân', '0904000005', 'STUDENT'],
  ['usr-quocbao', 'hv.quocbao@zlab.edu.vn', 'quocbao', 'Phạm Quốc Bảo', '0904000006', 'STUDENT'],
] as const;

const courses = [
  ['crs-pre-ielts', 'PRE-IELTS', 'Pre-IELTS', 'IELTS', 'Foundation', 4800000, '12 tuần', 'Xây nền tảng ngữ pháp, từ vựng và bốn kỹ năng trước khi bước vào lộ trình IELTS.'],
  ['crs-ielts-foundation', 'IELTS-FOUNDATION', 'IELTS Foundation', 'IELTS', 'Band 3.0–4.5', 6200000, '16 tuần', 'Củng cố nền tảng và chiến lược học tập để hướng đến IELTS 4.5.'],
  ['crs-ket', 'CAM-KET', 'Cambridge KET (A2 Key)', 'CAMBRIDGE', 'A2 Key', 5200000, '14 tuần', 'Luyện đủ Reading, Writing, Listening và Speaking theo định dạng Cambridge A2 Key.'],
  ['crs-toan-van', 'TOAN-VAN-6-9', 'Toán & Ngữ văn 6–9', 'TOAN_VAN', 'Lớp 6–9', 3500000, 'Theo học kỳ', 'Bám sát chương trình phổ thông, củng cố kiến thức và kỹ năng làm bài.'],
] as const;

const classes = [
  ['cls-pre-t24', 'IELZR-T24-T11.26', 'Pre-IELTS T24', 'crs-pre-ielts', 'usr-minh', '1914 Huỳnh Tấn Phát, Nhà Bè', 'Thứ 2 & Thứ 4 · 18:00–20:00', '2026-11-09', 15, 'ONGOING', 1],
  ['cls-ket-a2', 'KET-A2-T12.26', 'Cambridge KET A2', 'crs-ket', 'usr-linh', '1914 Huỳnh Tấn Phát, Nhà Bè', 'Thứ 3 & Thứ 5 · 17:30–19:00', '2026-12-15', 12, 'OPEN', 1],
  ['cls-ielts-f1', 'IELTS-F1-T10.26', 'IELTS Foundation F1', 'crs-ielts-foundation', 'usr-minh', '1914 Huỳnh Tấn Phát, Nhà Bè', 'Thứ 7 · 08:00–11:00', '2026-10-17', 10, 'ONGOING', 1],
  ['cls-toan-van', 'TV-THCS-T01.27', 'Toán & Văn THCS', 'crs-toan-van', 'usr-linh', '1914 Huỳnh Tấn Phát, Nhà Bè', 'Chủ nhật · 14:00–16:00', '2027-01-10', 12, 'OPEN', 1],
] as const;

type Question = { q: string; options: string[]; answer: string; explanation: string };
const quizSeeds: { id: string; classId: string | null; title: string; subject: string; category: string; desc: string; minutes: number; sample: number; published: number; questions: Question[] }[] = [
  { id: 'quiz-ielts-sample', classId: null, title: 'IELTS Grammar & Vocabulary – Foundation', subject: 'English', category: 'IELTS', desc: 'Bài kiểm tra mẫu 8 câu về ngữ pháp và từ vựng nền tảng.', minutes: 15, sample: 1, published: 1, questions: [
    { q: 'Choose the correct form: She ___ English every evening.', options: ['study', 'studies', 'studying', 'studied'], answer: 'B', explanation: 'Chủ ngữ ngôi thứ ba số ít ở hiện tại đơn dùng động từ thêm -s/-es.' },
    { q: 'I have lived in Nhà Bè ___ 2022.', options: ['for', 'since', 'during', 'from'], answer: 'B', explanation: 'Since đi với mốc thời gian; for đi với khoảng thời gian.' },
    { q: 'The word “improve” is closest in meaning to…', options: ['make better', 'make shorter', 'make slower', 'make louder'], answer: 'A', explanation: 'Improve nghĩa là cải thiện hoặc làm cho tốt hơn.' },
    { q: 'If it rains tomorrow, we ___ at home.', options: ['stay', 'stayed', 'will stay', 'would stayed'], answer: 'C', explanation: 'Câu điều kiện loại 1: If + hiện tại đơn, will + động từ nguyên mẫu.' },
    { q: 'There isn’t ___ milk left in the fridge.', options: ['many', 'a few', 'much', 'several'], answer: 'C', explanation: 'Milk là danh từ không đếm được, dùng much trong câu phủ định.' },
    { q: 'Choose the correct passive sentence: “They built this school in 2010.”', options: ['This school built in 2010.', 'This school was built in 2010.', 'This school is build in 2010.', 'This school has build in 2010.'], answer: 'B', explanation: 'Bị động quá khứ đơn có dạng was/were + past participle.' },
    { q: 'Which linking word shows contrast?', options: ['Therefore', 'Moreover', 'However', 'Because'], answer: 'C', explanation: 'However diễn đạt sự tương phản giữa hai ý.' },
    { q: '“Affordable” means…', options: ['too expensive', 'reasonably priced', 'very distant', 'unavailable'], answer: 'B', explanation: 'Affordable mô tả thứ có mức giá phù hợp, có thể chi trả được.' },
  ] },
  { id: 'quiz-ket-sample', classId: null, title: 'Cambridge A2 Key – Everyday English', subject: 'English', category: 'CAMBRIDGE_THCS', desc: 'Bài mẫu 6 câu theo chủ điểm giao tiếp và ngữ pháp KET.', minutes: 12, sample: 1, published: 1, questions: [
    { q: '“Would you like some tea?” – “___”', options: ['Yes, please.', 'Yes, I like.', 'No, I wouldn’t.', 'I am tea.'], answer: 'A', explanation: 'Yes, please là lời nhận lời lịch sự với lời mời.' },
    { q: 'My brother is ___ than me.', options: ['tall', 'taller', 'the tallest', 'more tall'], answer: 'B', explanation: 'Tính từ ngắn dùng dạng so sánh hơn + -er.' },
    { q: 'We ___ to the cinema last Saturday.', options: ['go', 'went', 'have gone', 'are going'], answer: 'B', explanation: 'Last Saturday là mốc quá khứ, dùng quá khứ đơn went.' },
    { q: 'You ___ wear a helmet when riding a motorbike.', options: ['should', 'would', 'might to', 'can to'], answer: 'A', explanation: 'Should diễn đạt lời khuyên hoặc điều nên làm.' },
    { q: 'The library is ___ the post office and the bank.', options: ['between', 'under', 'through', 'across'], answer: 'A', explanation: 'Between dùng để chỉ vị trí ở giữa hai địa điểm.' },
    { q: '“How long does the lesson last?” asks about…', options: ['duration', 'distance', 'frequency', 'price'], answer: 'A', explanation: 'How long hỏi khoảng thời gian hoặc thời lượng.' },
  ] },
  { id: 'quiz-homework-t24', classId: 'cls-pre-t24', title: 'Homework: Present Simple & Study Habits', subject: 'English', category: 'HOMEWORK', desc: 'Ôn tập hiện tại đơn và thói quen học tập sau buổi học.', minutes: 20, sample: 0, published: 1, questions: [
    { q: 'My sister ___ her vocabulary before bed.', options: ['review', 'reviews', 'reviewing', 'reviewed'], answer: 'B', explanation: 'My sister là ngôi thứ ba số ít nên động từ thêm -s.' },
    { q: 'They ___ football on Sundays.', options: ['doesn’t play', 'don’t play', 'isn’t play', 'not plays'], answer: 'B', explanation: 'Chủ ngữ số nhiều dùng don’t + động từ nguyên mẫu.' },
    { q: 'Choose the correct question.', options: ['Does he studies English?', 'Do he study English?', 'Does he study English?', 'Is he study English?'], answer: 'C', explanation: 'Does + chủ ngữ + động từ nguyên mẫu.' },
    { q: 'I usually ___ my homework after dinner.', options: ['do', 'make', 'take', 'have'], answer: 'A', explanation: 'Cụm từ tự nhiên trong tiếng Anh là do homework.' },
    { q: 'How often ___ your teacher give a quiz?', options: ['do', 'does', 'is', 'are'], answer: 'B', explanation: 'Your teacher là ngôi thứ ba số ít: does.' },
    { q: 'Choose the sentence with correct word order.', options: ['Always I arrive on time.', 'I arrive always on time.', 'I always arrive on time.', 'I on time always arrive.'], answer: 'C', explanation: 'Trạng từ tần suất thường đứng trước động từ thường.' },
  ] },
];

function insertMany(db: DatabaseSync, sql: string, rows: readonly (readonly SQLInputValue[])[]): void {
  const statement = db.prepare(sql);
  for (const row of rows) statement.run(...row);
}

const reportPeriod = 'Tháng 11/2026';
const reports = [
  ['rpt-khoa', 'usr-anhkhoa', '82 · tích cực', 'Thái độ học tập tích cực.', 'Em tiến bộ rõ ở đọc hiểu và vốn từ. Tiếp tục luyện phát âm đuôi -s/-es.'],
  ['rpt-phuong', 'usr-hongphuong', '91 · nổi bật', 'Thái độ học tập nổi bật.', 'Phương chủ động phát biểu, bài viết có bố cục tốt. Cần mở rộng ví dụ cho từng luận điểm.'],
] as const;

function repairSeedReportPeriods(db: DatabaseSync): void {
  const repair = db.prepare(`
    UPDATE progress_reports AS report
    SET period_label = ?,
        general_comment = CASE WHEN general_comment = ? THEN ? ELSE general_comment END
    WHERE id = ? AND class_id = 'cls-pre-t24' AND student_id = ? AND period_label = ?
      AND NOT EXISTS (
        SELECT 1 FROM progress_reports AS existing
        WHERE existing.class_id = report.class_id AND existing.student_id = report.student_id AND existing.period_label = ?
      )
  `);
  for (const [id, studentId, legacySuffix, attitude, comment] of reports) {
    repair.run(reportPeriod, comment, `${attitude} ${comment}`, id, studentId, `${reportPeriod} · ${legacySuffix}`, reportPeriod);
  }
}

export function seedDatabase(db: DatabaseSync = getDb()): void {
  if ((db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }).count > 0) {
    seedSettings(db);
    repairSeedReportPeriods(db);
    return;
  }
  db.exec('BEGIN IMMEDIATE');
  try {
    insertMany(db, 'INSERT OR IGNORE INTO users (id,email,username,password_hash,full_name,phone,role,status,created_at) VALUES (?,?,?,?,?,?,?,\'ACTIVE\',?)', users.map(([id,email,username,name,phone,role]) => [id,email,username,passwordHash,name,phone,role,now]));
    insertMany(db, 'INSERT OR IGNORE INTO courses (id,code,title,category,level_label,tuition_fee,duration_text,description,is_published,created_at) VALUES (?,?,?,?,?,?,?,?,1,?)', courses.map((r) => [...r, now]));
    insertMany(db, 'INSERT OR IGNORE INTO classes (id,code,name,course_id,teacher_id,campus,schedule_text,start_date,max_students,status,is_public_schedule,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', classes.map((r) => [...r, now]));
    const studentIds = users.filter((u) => u[5] === 'STUDENT').map((u) => u[0]);
    for (const [index, studentId] of studentIds.entries()) {
      const classId = index < 4 ? 'cls-pre-t24' : index === 4 ? 'cls-ket-a2' : 'cls-ielts-f1';
      db.prepare('INSERT OR IGNORE INTO class_enrollments (id,class_id,student_id,enrolled_at,status) VALUES (?,?,?,?,?)').run(`enr-${studentId}`, classId, studentId, '2026-11-09T10:00:00.000Z', 'ACTIVE');
    }
    const sessionRows = [
      ['att-pre-1','cls-pre-t24',1,'2026-11-09','Course orientation & learning goals'],
      ['att-pre-2','cls-pre-t24',2,'2026-11-11','Present simple and daily routines'],
      ['att-pre-3','cls-pre-t24',3,'2026-11-16','Vocabulary strategies: word families'],
    ];
    insertMany(db, 'INSERT OR IGNORE INTO attendance_sessions (id,class_id,session_number,session_date,topic,notes,created_by,created_at) VALUES (?,?,?,?,?,?,?,?)', sessionRows.map(([id,classId,num,date,topic]) => [id,classId,num,date,topic,null,'usr-minh',now]));
    const attendanceStatuses = [['PRESENT','PRESENT','PRESENT','LATE','PRESENT','ABSENT'],['PRESENT','LATE','PRESENT','PRESENT','ABSENT','PRESENT'],['PRESENT','PRESENT','LATE','PRESENT','PRESENT','PRESENT']];
    sessionRows.forEach(([sessionId], si) => studentIds.forEach((studentId, ui) => db.prepare('INSERT OR IGNORE INTO attendance_records (id,session_id,student_id,status,note,updated_by,updated_at) VALUES (?,?,?,?,?,?,?)').run(`rec-${si+1}-${studentId}`,sessionId,studentId,attendanceStatuses[si][ui],attendanceStatuses[si][ui] === 'LATE' ? 'Đến lớp muộn 10 phút.' : attendanceStatuses[si][ui] === 'ABSENT' ? 'Đã xin phép nghỉ.' : null,'usr-minh',now)));
    const materials = [
      ['mat-1','cls-pre-t24','Unit 1 · Study routines','LESSON','# Study routines\n\nTừ vựng về thói quen học tập, trạng từ tần suất và hiện tại đơn.',null,null],
      ['mat-2','cls-pre-t24','Grammar reference: Present Simple','THEORY','## Form\n\nS + V(s/es).\n\nUse do/does for questions and don’t/doesn’t for negatives.',null,null],
      ['mat-3','cls-pre-t24','Homework · Daily routine paragraph','HOMEWORK','Viết đoạn văn 100–120 từ về một ngày học của em. Gạch chân trạng từ tần suất.',null,'2026-11-18'],
      ['mat-4','cls-ket-a2','A2 Key speaking picture prompts','FILE',null,'https://zlab.edu.vn/materials/ket-speaking-prompts.pdf',null],
    ];
    insertMany(db, 'INSERT OR IGNORE INTO materials (id,class_id,title,type,content_md,file_url,due_date,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?)', materials.map((r) => [...r,'usr-admin',now]));
    for (const quiz of quizSeeds) {
      db.prepare('INSERT OR IGNORE INTO quizzes (id,class_id,title,subject,category,description,duration_minutes,is_sample,is_published,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(quiz.id,quiz.classId,quiz.title,quiz.subject,quiz.category,quiz.desc,quiz.minutes,quiz.sample,quiz.published,'usr-admin',now);
      quiz.questions.forEach((q, index) => db.prepare('INSERT OR IGNORE INTO quiz_questions (id,quiz_id,order_index,question_text,options_json,correct_option,explanation,points) VALUES (?,?,?,?,?,?,?,?)').run(`${quiz.id}-q${index+1}`,quiz.id,index+1,q.q,JSON.stringify(q.options.map((value,i)=>`${String.fromCharCode(65+i)}. ${value}`)),q.answer,q.explanation,1));
    }
    reports.forEach(([id,studentId,,attitude,comment], index) => db.prepare('INSERT OR IGNORE INTO progress_reports (id,class_id,student_id,period_label,absent_count,homework_completion,listening_score,listening_note,reading_score,reading_note,speaking_score,speaking_note,writing_score,writing_note,general_comment,next_month_plan,created_by,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,'cls-pre-t24',studentId,reportPeriod,index, index ? 0.95 : 0.82, index ? 8 : 7,'Nắm ý chính tốt, luyện nghe chi tiết.',index ? 8.5 : 7.5,'Đọc nhanh và xác định từ khóa hiệu quả.',index ? 8 : 7,'Tự tin hơn khi trình bày ý kiến.',index ? 8.5 : 7,'Bài viết rõ ý; chú ý đa dạng cấu trúc câu.',`${attitude} ${comment}`,'Luyện nghe 15 phút mỗi ngày và hoàn thành một đoạn viết mỗi tuần.','usr-minh',now));
    const posts = [
      ['post-writing','IELTS Writing Task 2: cách xây dựng đoạn văn mạch lạc','ielts-writing-task-2-doan-van-mach-lac','Hướng dẫn từng bước để viết đoạn thân bài IELTS có luận điểm, giải thích và ví dụ rõ ràng.','# Viết đoạn IELTS Task 2 mạch lạc\n\nMột đoạn thân bài hiệu quả thường bắt đầu bằng câu chủ đề trả lời trực tiếp câu hỏi. Sau đó, giải thích vì sao luận điểm hợp lý và đưa ra ví dụ cụ thể.\n\n## Công thức PEEL\n\n- **Point:** Nêu luận điểm chính.\n- **Explain:** Giải thích cơ chế hoặc nguyên nhân.\n- **Example:** Đưa ra ví dụ phù hợp.\n- **Link:** Kết nối lại với câu hỏi.\n\n## Cách luyện tập\n\nGiới hạn mỗi đoạn ở một ý lớn, dùng từ nối vừa đủ và dành thời gian kiểm tra sự hòa hợp chủ ngữ – động từ. Học viên Pre-IELTS nên luyện độ rõ ràng trước khi cố gắng dùng từ vựng quá phức tạp.','IELTS Writing','Cẩm nang thực hành cách phát triển luận điểm, giải thích và ví dụ trong IELTS Writing Task 2.'],
      ['post-speaking','IELTS Speaking: mở rộng câu trả lời tự nhiên trong Part 1','ielts-speaking-part-1-mo-rong-cau-tra-loi','Mẹo trả lời đủ ý trong IELTS Speaking Part 1 mà vẫn tự nhiên và đúng trọng tâm.','# Mở rộng câu trả lời Speaking Part 1\n\nCâu trả lời tốt không cần dài, nhưng nên có hơn một từ. Hãy trả lời trực tiếp rồi bổ sung lý do hoặc một chi tiết cá nhân.\n\n## Khung Answer–Reason–Example\n\nVí dụ với câu hỏi “Do you enjoy reading?”: “Yes, especially short stories, because they help me relax after class. I usually read for twenty minutes before bed.”\n\n## Luyện nói hiệu quả\n\nGhi âm câu trả lời trong 20–30 giây, nghe lại để phát hiện chỗ ngập ngừng và luyện nối âm. Không học thuộc một bài mẫu cố định; hãy chuẩn bị ý tưởng và từ vựng theo chủ đề.','IELTS Speaking','Cách trả lời Part 1 tự nhiên bằng ý chính, lý do và chi tiết cá nhân.'],
      ['post-vocabulary','Học từ vựng IELTS theo cụm từ và ngữ cảnh','hoc-tu-vung-ielts-theo-cum-tu-ngu-canh','Một phương pháp ghi nhớ từ vựng bền vững bằng collocations, ví dụ và ôn tập ngắt quãng.','# Học từ vựng IELTS theo ngữ cảnh\n\nGhi nhớ một từ riêng lẻ thường khó áp dụng. Thay vào đó, hãy học từ cùng cụm từ thường đi với nó và một câu ví dụ của chính mình.\n\n## Sổ từ vựng 4 cột\n\nGhi từ/cụm từ, nghĩa theo ngữ cảnh, collocation đi kèm và câu ví dụ. Chẳng hạn: “improve academic performance” thay vì chỉ ghi “performance”.\n\n## Ôn tập ngắt quãng\n\nÔn lại sau một ngày, ba ngày và một tuần. Mỗi lần ôn, hãy tự đặt câu hoặc dùng từ trong câu trả lời nói thay vì chỉ nhìn nghĩa tiếng Việt.','IELTS Vocabulary','Phương pháp học collocations và ôn tập ngắt quãng giúp ghi nhớ từ vựng IELTS.'],
      ['post-preielts','Lộ trình Pre-IELTS cho người mới bắt đầu tại Nhà Bè','lo-trinh-pre-ielts-nha-be','Lộ trình xây nền ngữ pháp, phát âm và bốn kỹ năng trước khi học IELTS chuyên sâu.','# Lộ trình Pre-IELTS cho người mới bắt đầu\n\nPre-IELTS giúp học viên xây nền vững trước khi luyện đề. Tại ZLAB Nhà Bè, lộ trình bắt đầu bằng đánh giá đầu vào để xác định điểm mạnh và phần cần củng cố.\n\n## Giai đoạn 1: nền tảng\n\nÔn cấu trúc câu, thì cơ bản, phát âm âm cuối và từ vựng theo chủ đề quen thuộc.\n\n## Giai đoạn 2: làm quen bốn kỹ năng\n\nLuyện nghe ý chính, đọc tìm thông tin, viết câu và đoạn văn, nói về bản thân và trải nghiệm hằng ngày.\n\n## Giai đoạn 3: chiến lược học\n\nHình thành thói quen tự học, ghi nhận lỗi thường gặp và làm quen tiêu chí chấm điểm. Học viên nên duy trì thời gian ôn ngắn mỗi ngày để tiến bộ ổn định.','Lộ trình học','Lộ trình Pre-IELTS tại Nhà Bè với các bước xây nền ngữ pháp, phát âm và bốn kỹ năng.'],
    ];
    posts.forEach(([id,title,slug,excerpt,content,category,seoDescription], i) => db.prepare('INSERT OR IGNORE INTO posts (id,title,slug,excerpt,content_md,cover_image,category,status,seo_title,seo_description,author_id,published_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,title,slug,excerpt,content,null,category,'PUBLISHED',title,seoDescription,'usr-admin',`2026-12-${String(i+1).padStart(2,'0')}T08:00:00.000Z`,now));
    seedSettings(db);
    seedLeadsAndWebhooks(db);
    seedTimetable(db);
    seedAssignments(db);
    seedIeltsPractice(db);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function seedSettings(db: DatabaseSync): void {
  const settings: [string, unknown][] = [
    ['landing.hero', { eyebrow: 'ZLAB · NHÀ BÈ', title: 'Vững nền tảng, mở tương lai', subtitle: 'Tiếng Anh, Cambridge KET, Toán & Ngữ văn với lộ trình rõ ràng và lớp học gần gũi.', cta: 'Đăng ký tư vấn' }],
    ['landing.about', { title: 'Học chắc từng bước cùng ZLAB', body: 'Trung tâm đào tạo tại Nhà Bè với lớp học quy mô phù hợp, giáo viên đồng hành sát sao và chương trình hướng đến tiến bộ thực chất.' }],
    ['landing.contact', { address: '1914 Huỳnh Tấn Phát, Nhà Bè, TP. Hồ Chí Minh', phone: '0900 000 000', email: 'hello@zlab.edu.vn', map_url: '' }],
    ['landing.seo', { title: 'ZLAB Nhà Bè | Tiếng Anh, IELTS, Cambridge KET, Toán & Văn', description: 'ZLAB Nhà Bè đồng hành cùng học viên trong lộ trình IELTS, Cambridge KET, Toán và Ngữ văn. Tư vấn lớp học phù hợp ngay hôm nay.' }],
  ];
  const statement = db.prepare('INSERT OR IGNORE INTO site_settings (key,value_json,updated_at) VALUES (?,?,?)');
  for (const [key, value] of settings) statement.run(key, JSON.stringify(value), now);
}

export function ensureSeeded(): void { seedDatabase(getDb()); }

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/lib/db/seed.ts')) {
  seedDatabase(getDb());
  console.log('ZLAB database seeded successfully.');
}
