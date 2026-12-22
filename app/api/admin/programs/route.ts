import { programFields, readFields } from '@/lib/api/admin';
import { all, insert, one } from '@/lib/api/db';
import { ADMIN, authorized, body, json } from '@/lib/api/http';

export async function GET() {
  return authorized(ADMIN, () => json({ programs: all('SELECT * FROM programs ORDER BY sort_order,title') }));
}

export async function POST(request: Request) {
  return authorized(ADMIN, async () => {
    const id = insert('programs',readFields(await body(request),programFields,false));
    return json({ program: one('SELECT * FROM programs WHERE id=?',id) },201);
  });
}
