import { checkProgram, courseFields, readFields } from '@/lib/api/admin';
import { one, remove, update } from '@/lib/api/db';
import { ADMIN, authorized, body, json, type IdContext } from '@/lib/api/http';

export async function PATCH(request: Request, { params }: IdContext) {
  return authorized(ADMIN, async () => {
    const { id } = await params;
    const values = readFields(await body(request), courseFields, true);
    checkProgram(values);
    update('courses', id, values);
    return json({ course: one('SELECT * FROM courses WHERE id = ?', id) });
  });
}

export async function DELETE(_request: Request, { params }: IdContext) {
  return authorized(ADMIN, async () => {
    const { id } = await params;
    remove('courses', id);
    return json({ deleted: true });
  });
}
