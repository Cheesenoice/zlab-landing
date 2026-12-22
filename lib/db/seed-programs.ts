// Explicit local demo setup. Run from the project root with node lib/db/seed-programs.ts.
import { DatabaseSync } from 'node:sqlite';
import { topics } from '../../components/landing/puzzle/published-programs.ts';
import { syncClassScheduleText } from '../timetable/scheduler.ts';

const db = new DatabaseSync('data/zlab.db');
const now = new Date().toISOString();
const marker = 'seed_puzzle_programs_v1';
const groups = [
  ['ENG-10', 'minh', [1,3], '08:00','09:30',12,8],
  ['ENG-SPEAK', 'ngoc', [2,4], '10:45','12:15',12,7],
  ['CAM-KET-PLUS','linh',[1,2,3,4],'13:00','14:30',12,9],
  ['IELTS-HERO','nam',[1,3],'10:00','12:00',12,10],
  ['IELTS-SKILLS','truc',[2,4],'15:00','16:30',3,2],
  ['MATH-69','minh',[1,3],'15:00','16:30',12,9],
  ['LIT-69','ngoc',[2,4],'07:00','08:30',12,8],
  ['TV-SUPPORT','minh',[5,6],'11:00','12:30',10,6],
] as const;

db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; BEGIN IMMEDIATE');
try {
  if (!db.prepare('SELECT 1 FROM schema_migrations WHERE id=?').get(marker)) {
    const students = db.prepare("SELECT id FROM users WHERE id GLOB 'usr-st-[0-9][0-9]' AND role='STUDENT' ORDER BY id").all();
    if (students.length < 12) throw Error('Missing demo students');
    const lookup = db.prepare('SELECT id,title FROM courses WHERE code=?');
    for (const [category, items] of Object.entries(topics)) {
      for (const item of items) {
        if (lookup.get(item.code)) continue;
        db.prepare(`INSERT INTO courses(id,code,title,category,level_label,description,is_published,created_at)
          VALUES (?,?,?,?,?,?,1,?)`).run('demo-'+item.code,item.code,item.title,category,item.level,item.description,now);
      }
    }
    for (const [id,code] of [['cls-thcs-p202-t46','ENG-THCS'],['cls-thpt-p301-t35','ENG-THPT']]) {
      db.prepare("UPDATE classes SET course_id=? WHERE id=? AND course_id='crs-thcs-thpt'").run(lookup.get(code)!.id,id);
    }
    for (const [i,[code,teacher,days,start,end,capacity,count]] of groups.entries()) {
      const course = lookup.get(code)!;
      const id = 'demo-class-'+code;
      const teacherId = 'usr-'+teacher;
      const date = '2027-01-'+String(10+days[0]).padStart(2,'0');
      const room = 'P101';
      db.prepare(`INSERT INTO classes(id,code,name,course_id,teacher_id,campus,schedule_text,start_date,max_students,status,is_public_schedule,created_at)
        VALUES (?,?,?,?,?,'1914 Huỳnh Tấn Phát, Nhà Bè','',?,?,'OPEN',1,?)`)
        .run(id,'DEMO-'+code,course.title+' · '+days.map(day=>'T'+(day+1)).join('–'),course.id,teacherId,date,capacity,now);
      for (const day of days) {
        if (db.prepare(`SELECT 1 FROM timetable_slots WHERE day_of_week=? AND status='ACTIVE' AND start_time<? AND end_time>? AND (room=? OR teacher_id=?)`).get(day,end,start,room,teacherId)) throw Error('Conflict '+code);
        db.prepare(`INSERT INTO timetable_slots(id,class_id,day_of_week,start_time,end_time,room,teacher_id,effective_from,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?)`).run(id+'-'+day,id,day,start,end,room,teacherId,date,now,now);
      }
      syncClassScheduleText(db,id);
      let added = 0;
      for (let j=0; j<students.length && added<count; j++) {
        const student = students[(i*5+j)%students.length].id;
        if (db.prepare(`SELECT 1 FROM class_enrollments e JOIN timetable_slots s ON s.class_id=e.class_id JOIN timetable_slots t ON t.day_of_week=s.day_of_week
          WHERE t.class_id=? AND e.student_id=? AND e.status='ACTIVE' AND s.status='ACTIVE' AND s.start_time<t.end_time AND s.end_time>t.start_time`).get(id,student)) continue;
        db.prepare("INSERT INTO class_enrollments(id,class_id,student_id,enrolled_at,status) VALUES (?,?,?,?,'ACTIVE')").run(id+'-'+student,id,student,now);
        added++;
      }
    }
    for (const items of Object.values(topics)) {
      items.forEach((topic,i)=>db.prepare("UPDATE courses SET short_title=?, focus=?, sort_order=? WHERE code=? AND short_title IS NULL AND focus IS NULL AND sort_order=100").run(topic.label,topic.focus,(i+1)*10,topic.code));
    }
    db.exec("UPDATE classes SET is_demo=1 WHERE id LIKE 'demo-class-%'");
    db.exec("UPDATE courses SET is_published=0 WHERE id IN ('crs-thcs-thpt','crs-toan-van')");
    db.prepare('INSERT INTO schema_migrations(id,applied_at) VALUES (?,?)').run(marker,now);
  }
  db.exec('COMMIT');
} finally {
  db.close();
}
