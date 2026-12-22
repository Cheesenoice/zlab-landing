import { classFields, readFields, validateClassReferences } from '@/lib/api/admin';
import { all, one, remove, managedClass, roster, transaction, update } from '@/lib/api/db';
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

export async function DELETE(_: Request, {params}: IdContext) {
  return authorized(ADMIN, async () => {
    const {id} = await params;
    return transaction(() => {
      // Refuse cascading deletion of linked teaching data, including inactive enrollments.
      for (const {name} of all<{name:string}>("SELECT name FROM sqlite_master WHERE type='table'")) {
        if (!/^[a-z_0-9]+$/i.test(name)) continue;
        const refs = all<{column_name:string}>('SELECT "from" AS column_name FROM pragma_foreign_key_list(?) WHERE "table"=?', name, 'classes');
        for (const ref of refs) {
          if (one('SELECT 1 FROM "' + name + '" WHERE "' + ref.column_name + '"=? LIMIT 1', id)) fail(409,'Class has linked records');
        }
      }
      remove('classes',id);
      return json({deleted:true});
    });
  });
}
