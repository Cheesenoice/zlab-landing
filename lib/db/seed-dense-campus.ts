import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from '../auth/password.ts';
import { syncClassScheduleText } from '../timetable/scheduler.ts';

const CAMPUS = '1914 Huỳnh Tấn Phát, Nhà Bè';
const NOW = '2026-12-18T10:00:00.000Z';

const extraTeachers = [
  ['usr-truc', 'gv.truc@zlab.edu.vn', 'cotruc', 'Cô Thanh Trúc', '0903000003'],
  ['usr-nam', 'gv.nam@zlab.edu.vn', 'thaynam', 'Thầy Hoàng Nam', '0903000004'],
  ['usr-ngoc', 'gv.ngoc@zlab.edu.vn', 'congoc', 'Cô Bảo Ngọc', '0903000005'],
] as const;

const studentLastNames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Võ', 'Đặng', 'Bùi'];
const studentFirstNames = [
  'Gia Bảo', 'Khánh Vy', 'Minh Khôi', 'Thảo My', 'Quang Huy', 'Ngọc Hân',
  'Tuấn Kiệt', 'Phương Nhi', 'Đức Anh', 'Bảo Trâm', 'Hoàng Long', 'Tường Vy',
  'Nhật Minh', 'Thanh Thảo', 'Anh Tuấn', 'Kiều Oanh', 'Hải Đăng', 'Mỹ Duyên',
  'Phúc Thịnh', 'Yến Nhi', 'Trung Kiên', 'Hà My', 'Văn Khánh', 'Lan Anh',
  'Trí Dũng', 'Ngọc Mai',
];

const extraCourses = [
  [
    'crs-ielts-65',
    'IELTS-65',
    'IELTS Intensive 6.5+',
    'IELTS',
    'Band 5.5–6.5+',
    7600000,
    '16 tuần',
    'Luyện chuyên sâu 4 kỹ năng, chữa bài Writing/Speaking 1:1 và thực chiến phòng đề số hóa.',
  ],
  [
    'crs-pet',
    'CAM-PET',
    'Cambridge PET (B1)',
    'CAMBRIDGE',
    'B1 Preliminary',
    5600000,
    '14 tuần',
    'Nâng cao 4 kỹ năng tiếng Anh học thuật cho học sinh THCS hướng tới chứng chỉ Cambridge B1.',
  ],
  [
    'crs-thcs-thpt',
    'ENG-THCS-THPT',
    'Tiếng Anh THCS–THPT',
    'THCS_THPT',
    'Lớp 6–12',
    4200000,
    '16 tuần',
    'Bám sát chương trình phổ thông, tăng tốc ngữ pháp, đọc hiểu và ôn thi chuyển cấp.',
  ],
] as const;

interface DenseClassSeed {
  id: string;
  code: string;
  name: string;
  courseId: string;
  teacherId: string;
  startDate: string;
  maxStudents: number;
  days: readonly [1 | 2 | 3 | 4 | 5 | 6 | 7, 1 | 2 | 3 | 4 | 5 | 6 | 7];
  start: string;
  end: string;
  room: string;
  enrollTarget: number;
}

const denseClasses: DenseClassSeed[] = [
  {
    id: 'cls-pre-p101-t35',
    code: 'PRE-P101-T35',
    name: 'Pre-IELTS Sáng T3–T5',
    courseId: 'crs-pre-ielts',
    teacherId: 'usr-truc',
    startDate: '2027-01-05',
    maxStudents: 12,
    days: [2, 4],
    start: '08:30',
    end: '10:30',
    room: 'P101',
    enrollTarget: 13,
  },
  {
    id: 'cls-ket-p101-t7cn',
    code: 'KET-P101-T7CN',
    name: 'Cambridge KET Cuối tuần',
    courseId: 'crs-ket',
    teacherId: 'usr-ngoc',
    startDate: '2027-01-09',
    maxStudents: 12,
    days: [6, 7],
    start: '14:00',
    end: '16:00',
    room: 'P101',
    enrollTarget: 10,
  },
  {
    id: 'cls-pet-p102-t24',
    code: 'PET-P102-T24',
    name: 'Cambridge PET T2–T4',
    courseId: 'crs-pet',
    teacherId: 'usr-linh',
    startDate: '2027-01-04',
    maxStudents: 14,
    days: [1, 3],
    start: '18:00',
    end: '20:00',
    room: 'P102',
    enrollTarget: 14,
  },
  {
    id: 'cls-ielts-p102-t46',
    code: 'IELTS-P102-T46',
    name: 'IELTS Foundation T4–T6',
    courseId: 'crs-ielts-foundation',
    teacherId: 'usr-nam',
    startDate: '2027-01-06',
    maxStudents: 14,
    days: [3, 5],
    start: '19:30',
    end: '21:30',
    room: 'P102',
    enrollTarget: 11,
  },
  {
    id: 'cls-ielts65-p201-t24',
    code: 'I65-P201-T24',
    name: 'IELTS Intensive 6.5+ T2–T4',
    courseId: 'crs-ielts-65',
    teacherId: 'usr-truc',
    startDate: '2027-01-04',
    maxStudents: 14,
    days: [1, 3],
    start: '18:00',
    end: '20:00',
    room: 'P201',
    enrollTarget: 9,
  },
  {
    id: 'cls-thcs-p202-t46',
    code: 'THCS-P202-T46',
    name: 'Tiếng Anh THCS T4–T6',
    courseId: 'crs-thcs-thpt',
    teacherId: 'usr-ngoc',
    startDate: '2027-01-06',
    maxStudents: 16,
    days: [3, 5],
    start: '17:30',
    end: '19:00',
    room: 'P202',
    enrollTarget: 12,
  },
  {
    id: 'cls-ielts-p301-t24',
    code: 'IELTS-P301-T24',
    name: 'IELTS Đại học T2–T4',
    courseId: 'crs-ielts-foundation',
    teacherId: 'usr-nam',
    startDate: '2027-01-04',
    maxStudents: 24,
    days: [1, 3],
    start: '18:00',
    end: '20:00',
    room: 'P301',
    enrollTarget: 19,
  },
  {
    id: 'cls-thpt-p301-t35',
    code: 'THPT-P301-T35',
    name: 'Tiếng Anh THPT 12 T3–T5',
    courseId: 'crs-thcs-thpt',
    teacherId: 'usr-minh',
    startDate: '2027-01-05',
    maxStudents: 24,
    days: [2, 4],
    start: '17:30',
    end: '19:00',
    room: 'P301',
    enrollTarget: 18,
  },
  {
    id: 'cls-ielts65-p302-t46',
    code: 'I65-P302-T46',
    name: 'IELTS 6.5+ Chiều T4–T6',
    courseId: 'crs-ielts-65',
    teacherId: 'usr-truc',
    startDate: '2027-01-06',
    maxStudents: 26,
    days: [3, 5],
    start: '15:00',
    end: '17:00',
    room: 'P302',
    enrollTarget: 22,
  },
  {
    id: 'cls-tv-p302-t7cn',
    code: 'TV-P302-T7CN',
    name: 'Toán & Văn Cấp 2 Cuối tuần',
    courseId: 'crs-toan-van',
    teacherId: 'usr-ngoc',
    startDate: '2027-01-09',
    maxStudents: 26,
    days: [6, 7],
    start: '08:30',
    end: '10:30',
    room: 'P302',
    enrollTarget: 20,
  },
  {
    id: 'cls-ielts-p401-t35',
    code: 'I65-P401-T35',
    name: 'IELTS Tổng ôn Tối T3–T5',
    courseId: 'crs-ielts-65',
    teacherId: 'usr-nam',
    startDate: '2027-01-05',
    maxStudents: 26,
    days: [2, 4],
    start: '19:00',
    end: '21:00',
    room: 'P401',
    enrollTarget: 23,
  },
  {
    id: 'cls-pet-p401-t7cn',
    code: 'PET-P401-T7CN',
    name: 'Cambridge PET Chiều Cuối tuần',
    courseId: 'crs-pet',
    teacherId: 'usr-minh',
    startDate: '2027-01-09',
    maxStudents: 26,
    days: [6, 7],
    start: '14:00',
    end: '16:00',
    room: 'P401',
    enrollTarget: 17,
  },
];

export function seedDenseCampus(db: DatabaseSync): void {
  const passwordHash = hashPassword('Zlab@2026');
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users
      (id, email, username, password_hash, full_name, phone, role, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)
  `);

  for (const [id, email, username, fullName, phone] of extraTeachers) {
    insertUser.run(id, email, username, passwordHash, fullName, phone, 'TEACHER', NOW);
  }

  const allStudentIds: string[] = [
    'usr-anhkhoa',
    'usr-dangkhoa',
    'usr-hongphuong',
    'usr-minhthu',
    'usr-giahan',
    'usr-quocbao',
  ];

  studentFirstNames.forEach((firstName, idx) => {
    const num = String(idx + 7).padStart(2, '0');
    const id = `usr-st-${num}`;
    const lastName = studentLastNames[idx % studentLastNames.length];
    const username = `hocvien${num}`;
    const email = `hv.${username}@zlab.edu.vn`;
    const phone = `09050000${num}`;
    insertUser.run(id, email, username, passwordHash, `${lastName} ${firstName}`, phone, 'STUDENT', NOW);
    allStudentIds.push(id);
  });

  const insertCourse = db.prepare(`
    INSERT OR IGNORE INTO courses
      (id, code, title, category, level_label, tuition_fee, duration_text, description, is_published, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  for (const row of extraCourses) {
    insertCourse.run(...row, NOW);
  }

  // Align existing open classes with exact 4-floor small-room capacities
  db.prepare('UPDATE classes SET max_students = 14 WHERE id = ?').run('cls-ket-a2');
  db.prepare('UPDATE classes SET max_students = 16 WHERE id = ?').run('cls-toan-van');

  const insertClass = db.prepare(`
    INSERT OR IGNORE INTO classes
      (id, code, name, course_id, teacher_id, campus, schedule_text, start_date, max_students, status, is_public_schedule, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', 1, ?)
  `);
  const insertSlot = db.prepare(`
    INSERT OR IGNORE INTO timetable_slots
      (id, class_id, day_of_week, start_time, end_time, room, teacher_id, effective_from, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertEnroll = db.prepare(`
    INSERT OR IGNORE INTO class_enrollments (id, class_id, student_id, enrolled_at, status)
    VALUES (?, ?, ?, ?, 'ACTIVE')
  `);

  for (const [clsIndex, cls] of denseClasses.entries()) {
    insertClass.run(
      cls.id,
      cls.code,
      cls.name,
      cls.courseId,
      cls.teacherId,
      CAMPUS,
      'Đang cập nhật lịch học',
      cls.startDate,
      cls.maxStudents,
      NOW
    );

    for (const day of cls.days) {
      insertSlot.run(
        `slot-${cls.id}-${day}`,
        cls.id,
        day,
        cls.start,
        cls.end,
        cls.room,
        cls.teacherId,
        cls.startDate,
        NOW,
        NOW
      );
    }
    syncClassScheduleText(db, cls.id);

    const existingCount = (
      db.prepare("SELECT COUNT(*) AS count FROM class_enrollments WHERE class_id = ? AND status = 'ACTIVE'").get(cls.id) as {
        count: number;
      }
    ).count;

    if (existingCount === 0) {
      const target = Math.min(allStudentIds.length, cls.enrollTarget);
      for (let i = 0; i < target; i += 1) {
        const studentId = allStudentIds[(i + clsIndex * 3) % allStudentIds.length];
        insertEnroll.run(`enr-${cls.id}-${studentId}`, cls.id, studentId, NOW);
      }
    }
  }

  // Also bump existing open classes slightly so seat map looks realistically busy
  const existingOpenTargets: [string, number][] = [
    ['cls-ket-a2', 10],
    ['cls-toan-van', 11],
  ];
  for (const [clsId, targetCount] of existingOpenTargets) {
    const classExists = db.prepare('SELECT 1 FROM classes WHERE id = ?').get(clsId);
    if (!classExists) continue;
    for (let i = 0; i < targetCount; i += 1) {
      const studentId = allStudentIds[(i + 2) % allStudentIds.length];
      insertEnroll.run(`enr-${clsId}-${studentId}`, clsId, studentId, NOW);
    }
  }
}
