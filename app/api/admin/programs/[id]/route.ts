import { programFields, readFields } from '@/lib/api/admin';
import { one, remove, run, transaction, update } from '@/lib/api/db';
import { ADMIN, authorized, body, fail, json, type IdContext } from '@/lib/api/http';

export async function PATCH(request: Request, {params}: IdContext) {
  return authorized(ADMIN, async () => {
    const {id} = await params;
    const fields = readFields(await body(request),programFields,true);
    return transaction(() => {
      update('programs',id,fields);
      if (fields.category) run('UPDATE courses SET category=? WHERE program_id=?',fields.category,id);
      return json({program:one('SELECT * FROM programs WHERE id=?',id)});
    });
  });
}

export async function DELETE(_: Request, {params}: IdContext) {
  return authorized(ADMIN, async () => {
    const {id} = await params;
    return transaction(() => {
      if (one('SELECT 1 FROM courses WHERE program_id=? LIMIT 1',id)) fail(409,'Program has courses');
      remove('programs',id);
      return json({deleted:true});
    });
  });
}
