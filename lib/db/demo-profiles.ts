import type { DatabaseSync } from 'node:sqlite';
import { topics } from '../../components/landing/puzzle/published-programs.ts';

// Only replace exact original demo fixtures, including their placeholder fees and durations.
const fixtures = [
['crs-pre-ielts', 'PRE-IELTS', 'Pre-IELTS', 'IELTS', 'Foundation', 4800000, '12 tuần', 'Xây nền tảng ngữ pháp, từ vựng và bốn kỹ năng trước khi bước vào lộ trình IELTS.'],
  ['crs-ielts-foundation', 'IELTS-FOUNDATION', 'IELTS Foundation', 'IELTS', 'Band 3.0–4.5', 6200000, '16 tuần', 'Củng cố nền tảng và chiến lược học tập để hướng đến IELTS 4.5.'],
  ['crs-ket', 'CAM-KET', 'Cambridge KET (A2 Key)', 'CAMBRIDGE', 'A2 Key', 5200000, '14 tuần', 'Luyện đủ Reading, Writing, Listening và Speaking theo định dạng Cambridge A2 Key.'],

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
  
] as const;

export function applyDemoProfiles(db: DatabaseSync) {
  const update = db.prepare(`UPDATE courses SET title=?,level_label=?,description=?,tuition_fee=NULL,duration_text=NULL
    WHERE id=? AND code=? AND title=? AND category=? AND level_label=? AND tuition_fee=? AND duration_text=? AND description=?`);
  for (const row of fixtures) {
    const topic = topics[row[3]].find(item => item.code === row[1]);
    if (topic) update.run(topic.title,topic.level,topic.description,...row);
  }
}
