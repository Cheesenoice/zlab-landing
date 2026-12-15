import { all, classSelect } from '@/lib/api/db';
import { authorized, json, STAFF } from '@/lib/api/http';

export async function GET() {
  return authorized(STAFF, (user) => json({
    classes: all(`${classSelect} WHERE (? = 'ADMIN' OR c.teacher_id = ?) ORDER BY c.start_date DESC, c.id`,
      user.role, user.id),
  }));
}
