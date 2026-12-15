import type { DatabaseSync } from 'node:sqlite';

export function seedAssignments(db: DatabaseSync): void {
  const findClass = db.prepare('SELECT teacher_id FROM classes WHERE id = ?');
  const insertAssignment = db.prepare(`
    INSERT OR IGNORE INTO assignments
      (id, class_id, title, instructions_md, due_at, max_score, status, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'PUBLISHED', ?, ?, ?)
  `);
  const insertSubmission = db.prepare(`
    INSERT OR IGNORE INTO assignment_submissions
      (id, assignment_id, student_id, text_answer, submitted_at, status, score, teacher_feedback, graded_by, graded_at)
    SELECT ?, a.id, e.student_id, ?, ?, ?, ?, ?, ?, ?
    FROM assignments a
    JOIN class_enrollments e ON e.class_id = a.class_id AND e.status = 'ACTIVE'
    WHERE a.id = ? AND e.student_id = ?
  `);
  const today = Date.now();
  const day = (offset: number) => new Date(today + offset * 86_400_000).toISOString();
  const foundationClassId = findClass.get('cls-ielts-found') ? 'cls-ielts-found' : 'cls-ielts-f1';
  const assignments = [
    {
      id: 'assignment-study-routine', classId: 'cls-pre-t24', due: -1, maxScore: 10,
      title: 'Viết đoạn văn về thói quen học tập',
      instructions: 'Viết **100–120 từ** bằng tiếng Anh về một ngày học của em.\n\n- Dùng thì hiện tại đơn.\n- Dùng ít nhất ba trạng từ chỉ tần suất.\n- Kết bài bằng một thói quen em muốn cải thiện.',
    },
    {
      id: 'assignment-speaking-hometown', classId: 'cls-pre-t24', due: 5, maxScore: 10,
      title: 'Ghi âm giới thiệu nơi em sống',
      instructions: 'Ghi âm **60–90 giây** bằng tiếng Anh. Giới thiệu nơi em sống, kể về một địa điểm yêu thích và giải thích vì sao em thích nơi đó. Nộp tệp MP3 hoặc M4A.',
    },
    {
      id: 'assignment-foundation-overview', classId: foundationClassId, due: 7, maxScore: 10,
      title: 'Luyện viết phần tổng quan cho IELTS Writing Task 1',
      instructions: 'Tỉ lệ học sinh đi xe buýt đến trường tăng từ 25% lên 40%, còn tỉ lệ đi xe đạp giảm từ 35% xuống 20% trong cùng giai đoạn. Viết **hai câu tổng quan bằng tiếng Anh**, nêu xu hướng chính và tránh liệt kê từng con số.',
    },
  ];
  for (const assignment of assignments) {
    const item = findClass.get(assignment.classId) as { teacher_id: string } | undefined;
    if (!item) continue;
    insertAssignment.run(assignment.id, assignment.classId, assignment.title, assignment.instructions,
      day(assignment.due), assignment.maxScore, item.teacher_id, day(-8), day(-8));
  }

  const preTeacher = findClass.get('cls-pre-t24') as { teacher_id: string } | undefined;
  if (preTeacher) {
    insertSubmission.run('submission-study-routine-khoa',
      'I usually review new words before school. After class, I often study with a friend. I sometimes forget to check my mistakes, so I want to spend ten minutes on them every evening.',
      day(-3), 'GRADED', 8, 'Em dùng đúng các trạng từ chỉ tần suất. Hãy phát triển thêm ví dụ để đủ số từ.',
      preTeacher.teacher_id, day(-2), 'assignment-study-routine', 'usr-anhkhoa');
  }
  insertSubmission.run('submission-foundation-overview-bao',
    'Overall, travelling to school by bus became more common, while cycling declined. By the end of the period, more students took the bus than cycled.',
    day(-1), 'SUBMITTED', null, null, null, null, 'assignment-foundation-overview', 'usr-quocbao');
}
