import { checkProgram, courseFields, readFields } from '@/lib/api/admin';
import { all, insert, now, one } from '@/lib/api/db';
import { ADMIN, authorized, body, json } from '@/lib/api/http';

export async function GET() {
  return authorized(ADMIN, () => json({ courses: all('SELECT * FROM courses ORDER BY sort_order,title,id') }));
}

export async function POST(request: Request) {
  return authorized(ADMIN, async () => {
    const values = readFields(await body(request), courseFields, false);
    checkProgram(values);
    const id = insert('courses', { ...values, created_at: now() });
    return json({ course: one('SELECT * FROM courses WHERE id = ?', id) }, 201);
  });
}
