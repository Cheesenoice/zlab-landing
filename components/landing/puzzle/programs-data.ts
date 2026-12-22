import { remainingSeats, type PublicClass, type PublicCourse } from '@/lib/public/shared';

export function availableClasses(classes: PublicClass[], courses: PublicCourse[]) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  const published = new Set(courses.map(course => course.id));
  return classes.filter(item => published.has(item.course_id) && item.status === 'OPEN'
    && item.start_date.slice(0, 10) >= today && remainingSeats(item) > 0);
}

export function catalogUrl(id: string, code?: string, classId?: string) {
  const query = new URLSearchParams();
  if (code) query.set('course', code);
  if (classId) query.set('class', classId);
  return '/schedule/puzzle/' + encodeURIComponent(id) + (query.size ? '?' + query : '');
}
export function textOn(color: string) {
  const [r,g,b] = [1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  return r*.299+g*.587+b*.114 < 135 ? '#fff' : '#131621';
}
