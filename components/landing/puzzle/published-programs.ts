// Source: output/Facebook ZLAB/HUONG-DAN-SEO-VA-MEDIA.md, sections 1–5.
// These are dated examples, never live availability or guaranteed scores.
import type { CourseCategory } from '@/lib/types/zlab';

export const profiles: Record<string, {
  title: string; level: string; focus: string; description: string; date: string;
}> = {
  'ENG-THCS-THPT': {
    title: 'Tiếng Anh THCS–THPT', level: 'Lớp 6–12', focus: 'Ngữ pháp & giao tiếp',
    description: 'Củng cố từ vựng và ngữ pháp theo bài học ở trường. Học sinh lớp 9 có thể ôn tiếng Anh vào lớp 10 và luyện làm đề.',
    date: 'Chương trình phổ thông · 2026',
  },
  'CAM-KET': {
    title: 'Cambridge KET (A2 Key)', level: 'Lớp 6–8 · A2 Key', focus: '2 hoặc 4 buổi/tuần',
    description: 'Lớp tiêu chuẩn luyện nghe, nói, đọc, viết và làm quen dạng đề KET trong 2 buổi. Lớp toàn diện thêm 2 buổi ôn từ vựng và ngữ pháp ở trường.',
    date: 'Đợt KET tháng 11/2026',
  },
  'CAM-PET': {
    title: 'Cambridge PET (B1)', level: 'B1 Preliminary', focus: 'Sau trình độ A2',
    description: 'Nếu đã học KET, bạn có thể hỏi thầy cô về bước tiếp theo ở trình độ B1. ZLAB đã giới thiệu PET cùng KET và IELTS, chưa công bố lịch PET riêng trong đợt này.',
    date: 'Thông báo ngày 31/05/2026',
  },
  'PRE-IELTS': {
    title: 'Pre-IELTS', level: '0.0 → 3.5+', focus: 'Làm quen với IELTS',
    description: 'Dành cho người bắt đầu từ nền tảng cơ bản. Mục tiêu của đợt tháng 11 là 3.5+, mốc đầu vào lớp Foundation cùng tháng.',
    date: 'Mục tiêu tháng 11/2026',
  },
  'IELTS-FOUNDATION': {
    title: 'IELTS Foundation', level: '3.5 → 5.0+', focus: 'Từ vựng & ngữ pháp',
    description: 'Củng cố ngữ pháp, mở rộng vốn từ và làm quen các dạng bài IELTS. Đợt tháng 11 nhận học viên từ band 3.5, hướng tới 5.0+.',
    date: 'Mục tiêu tháng 11/2026',
  },
  'IELTS-65': {
    title: 'IELTS Intensive', level: '6.0 → 7.0+', focus: 'Luyện thi chuyên sâu',
    description: 'Intensive dành cho học viên đã đạt khoảng 6.0. Nếu đang ở band 5.0, bạn có thể hỏi về Heroer để luyện Speaking, Writing và được chữa bài 1:1.',
    date: 'Mục tiêu tháng 6/2026',
  },
  'TOAN-VAN-6-9': {
    title: 'Toán & Ngữ văn 6–9', level: 'THCS · Lớp 6–9', focus: '2 buổi/tuần · 90 phút/buổi',
    description: 'Toán và Ngữ văn học riêng theo khối. Lớp 6–8 có nhóm bổ trợ tối đa 10 học viên. Toán 9 chia nhóm theo điểm cuối kỳ, Văn 9 có lịch giữa tuần và cuối tuần.',
    date: 'Đợt tháng 7/2026',
  },
};

export const schedules: Record<CourseCategory, string[][]> = {
  THCS_THPT: [
    ['Tiếng Anh lớp 6–8', 'Cuối tuần', 'Thứ 7 và Chủ nhật', 'ZLAB từng có các lớp cuối tuần cho từng khối. Hỏi thầy cô về giờ học theo lớp.'],
    ['Ôn thi vào lớp 10', 'Lớp 9', 'Liên hệ nhận lịch', 'Ôn chương trình tiếng Anh lớp 9 và luyện đề tuyển sinh.'],
    ['Tiếng Anh THPT', 'Lớp 10–12', 'Liên hệ theo khối', 'Trao đổi với ZLAB về trình độ và mục tiêu học ở trường.'],
    ['Tiếng Anh giao tiếp', '11/2026', 'Liên hệ nhận lịch', 'ZLAB giới thiệu lớp giao tiếp ngày 08/11, chưa nêu giờ học.'],
  ],
  CAMBRIDGE: [
    ['KET lớp 6–8', '11/2026', 'Thứ 2 và 4 · 18:00–20:00', 'Khung giờ trên poster ngày 30/11. Hỏi thêm lịch 2 buổi tiếng Anh ở trường nếu chọn gói toàn diện.'],
    ['KET cuối tuần', '06/2026', 'Thứ 7 và Chủ nhật · 09:30–11:30', 'Đợt hè có thêm hai nhóm tối thứ 2 và 4 hoặc thứ 3 và 5, cùng học 18:00–20:00.'],
    ['PET · B1 Preliminary', '05/2026', 'Liên hệ nhận lịch', 'Có thông báo chiêu sinh ngày 31/05, chưa có lịch học cụ thể.'],
  ],
  IELTS: [
    ['Zeroer · 0.0 → 3.0+', '06/2026', 'Thứ 3 và 5 · 19:00–21:00', 'Nhóm cuối tuần học thứ 7 và Chủ nhật, 13:00–15:00.'],
    ['Pre-IELTS · 0.0 → 3.5+', '11/2026', 'Thứ 2 và 4 · 18:00–20:00', 'Ngày khai giảng dự kiến của đợt này là 09/11/2026.'],
    ['Foundation · 3.5 → 5.0+', '11/2026', 'Thứ 3 và 5 · 19:00–21:00', 'Ngày khai giảng dự kiến của đợt này là 24/11/2026.'],
    ['Heroer · 5.0 → 6.0+', '06/2026', 'Thứ 7 và Chủ nhật · 15:30–17:30', 'Nhóm Hero-er 2 luyện Speaking và Writing. Đợt tháng 9 giới thiệu mục tiêu 6.5+.'],
    ['Intensive · 6.0 → 7.0+', '06/2026', 'Thứ 2 và 4 · Hỏi giờ học', 'Luyện thi IELTS chuyên sâu. Liên hệ để xác nhận giờ học theo đợt.'],
    ['Bổ trợ kỹ năng', '05/2026', 'Lịch linh hoạt', 'Học 1:1, 1:2 hoặc 1:3 theo nhu cầu luyện nghe, nói, đọc hoặc viết.'],
  ],
  TOAN_VAN: [
    ['Toán 6, 7 và 8', '07/2026', 'Lớp 6 và 7 · 17:30–19:00', 'Lớp 6 học thứ 3 và 5. Lớp 7 học thứ 2 và 4. Lớp 8 học thứ 3 và 5, 19:15–20:45.'],
    ['Ngữ văn 6–8', '07/2026', 'Thứ 2 và 4 hoặc thứ 3 và 5 · 17:30–19:00', 'Hai nhóm cùng khung giờ, mỗi buổi 90 phút.'],
    ['Bổ trợ Toán hoặc Văn 6–8', '07/2026', 'Thứ 6 · 19:15–20:45 và sáng thứ 7', 'Thứ 7 học Văn 08:00–09:30 hoặc Toán 09:45–11:15. Mỗi nhóm tối đa 10 học viên.'],
    ['Toán 9', '07/2026', 'Hai nhóm theo điểm cuối kỳ', 'Từ 8 điểm học thứ 2 và 4, 19:15–20:45. Từ 6 đến dưới 8 điểm học thứ 6, 17:30–19:00 và thứ 7, 08:00–09:30.'],
    ['Ngữ văn 9', '07/2026', 'Thứ 3 và 5 · 19:15–20:45', 'Nhóm cuối tuần học thứ 6, 19:15–20:45 và thứ 7, 09:45–11:15.'],
  ],
};

type Topic = { label: string; code: string } & typeof profiles[string];

export const topics: Record<CourseCategory, Topic[]> = {
  THCS_THPT: [
    { label: 'THCS', code: 'ENG-THCS', title: 'Tiếng Anh THCS', level: 'Lớp 6–9', focus: 'Từ vựng & ngữ pháp', description: 'Ôn bài trên lớp, luyện giao tiếp và củng cố kiến thức nền. ZLAB từng tổ chức lớp cuối tuần cho khối 6, 7 và 8.', date: 'Chương trình phổ thông · 2026' },
    { label: 'Ôn thi lớp 10', code: 'ENG-10', title: 'Ôn thi tiếng Anh vào lớp 10', level: 'Học sinh lớp 9', focus: 'Ôn kiến thức & luyện đề', description: 'Hệ thống lại kiến thức tiếng Anh THCS và thực hành các dạng bài tuyển sinh vào lớp 10.', date: 'Ôn thi chuyển cấp · 2026' },
    { label: 'THPT', code: 'ENG-THPT', title: 'Tiếng Anh THPT', level: 'Lớp 10–12', focus: 'Tiếng Anh ở trường', description: 'Củng cố ngữ pháp, luyện giao tiếp và phát triển kỹ năng theo trình độ. Liên hệ thầy cô để chọn lớp phù hợp với khối đang học.', date: 'Chương trình phổ thông · 2026' },
    { label: 'Giao tiếp', code: 'ENG-SPEAK', title: 'Tiếng Anh giao tiếp', level: 'Trao đổi với giáo viên', focus: 'Giao tiếp tiếng Anh', description: 'ZLAB đã giới thiệu lớp giao tiếp trong tháng 11. Hãy cho thầy cô biết tình huống bạn muốn luyện nói để được tư vấn xếp lớp.', date: 'Thông báo ngày 08/11/2026' },
  ],
  CAMBRIDGE: [
    { ...profiles['CAM-KET'], label: 'KET tiêu chuẩn', code: 'CAM-KET', title: 'KET tiêu chuẩn · A2 Key', focus: '2 buổi/tuần', description: 'Luyện nghe, nói, đọc và viết theo dạng đề Cambridge A2 Key. Đợt tháng 11 hướng đến học sinh lớp 6–8.' },
    { ...profiles['CAM-KET'], label: 'KET toàn diện', code: 'CAM-KET-PLUS', title: 'KET toàn diện · A2 Key', focus: '4 buổi/tuần', description: 'Kết hợp 2 buổi luyện KET và 2 buổi học tiếng Anh theo chương trình ở trường để củng cố từ vựng, ngữ pháp.', date: 'Chương trình KET · 2026' },
    { ...profiles['CAM-PET'], label: 'PET · B1', code: 'CAM-PET' },
  ],
  IELTS: [
    { ...profiles['PRE-IELTS'], label: 'Pre-IELTS', code: 'PRE-IELTS' },
    { ...profiles['IELTS-FOUNDATION'], label: 'Foundation', code: 'IELTS-FOUNDATION' },
    { label: 'Heroer', code: 'IELTS-HERO', title: 'IELTS Heroer', level: '5.0 → 6.0+', focus: 'Speaking & Writing', description: 'Luyện chiến thuật làm bài và được chữa bài 1:1. Đợt tháng 6 hướng tới 6.0+, đợt tháng 9 giới thiệu mục tiêu 6.5+.', date: 'Mục tiêu tháng 6 và 9/2026' },
    { ...profiles['IELTS-65'], label: 'Intensive', code: 'IELTS-65' },
    { label: 'Bổ trợ kỹ năng', code: 'IELTS-SKILLS', title: 'Bổ trợ từng kỹ năng IELTS', level: 'Theo nhu cầu', focus: '1:1, 1:2 hoặc 1:3', description: 'Chọn kỹ năng nghe, nói, đọc hoặc viết cần luyện thêm. Thời gian học linh hoạt theo nhóm.', date: 'Đợt tháng 5/2026' },
  ],
  TOAN_VAN: [
    { ...profiles['TOAN-VAN-6-9'], label: 'Toán', code: 'MATH-69', title: 'Toán lớp 6–9', description: 'Khối 6–8 học riêng từng lớp. Toán 9 có hai nhóm theo điểm cuối kỳ, từ 6 đến dưới 8 và từ 8 trở lên.' },
    { ...profiles['TOAN-VAN-6-9'], label: 'Ngữ văn', code: 'LIT-69', title: 'Ngữ văn lớp 6–9', description: 'Khối 6–8 có hai nhóm buổi tối. Học sinh lớp 9 có thể chọn lịch giữa tuần hoặc cuối tuần theo đợt tháng 7.' },
    { ...profiles['TOAN-VAN-6-9'], label: 'Bổ trợ', code: 'TV-SUPPORT', title: 'Bổ trợ Toán hoặc Ngữ văn', level: 'Lớp 6–8', focus: 'Tối đa 10 học viên', description: 'Củng cố kiến thức nền theo từng môn. Đợt tháng 7 học tối thứ 6 và sáng thứ 7, mỗi buổi 90 phút.' },
  ],
};
