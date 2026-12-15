import { classFields, readFields, validateClassReferences } from '@/lib/api/admin';
import { managedClass, roster, transaction, update } from '@/lib/api/db';
import { ADMIN, authorized, body, fail, json, type IdContext } from '@/lib/api/http';

export async function GET(_request: Request, { params }: IdContext) {
  return authorized(ADMIN, async (user) => {
    const { id } = await params;
    return json({ class: managedClass(id, user), roster: roster(id) });
  });
}

export async function PATCH(request: Request, { params }: IdContext) {
  return authorized(ADMIN, async (user) => {
    const { id } = await params;
    const fields = readFields(await body(request), classFields, true);
    return transaction(() => {
      const item = managedClass(id, user);
      validateClassReferences(fields);
      if (typeof fields.max_students === 'number' && fields.max_students < item.enrolled_count) {
        fail(409, 'Capacity cannot be lower than the number of active enrollments');
      }
      update('classes', id, fields);
      return json({ class: managedClass(id, user) });
    });
  });
}
