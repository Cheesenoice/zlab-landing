import { classFields, readFields, validateClassReferences } from '@/lib/api/admin';
import { all, classSelect, insert, managedClass, now, transaction } from '@/lib/api/db';
import { ADMIN, authorized, body, json } from '@/lib/api/http';

export async function GET() {
  return authorized(ADMIN, () => json({ classes: all(`${classSelect} ORDER BY c.sort_order,c.start_date DESC, c.id`) }));
}

export async function POST(request: Request) {
  return authorized(ADMIN, async (user) => {
    const values = readFields(await body(request), classFields, false);
    return transaction(() => {
      validateClassReferences(values);
      const id = insert('classes', { ...values, created_at: now() });
      return json({ class: managedClass(id, user) }, 201);
    });
  });
}
