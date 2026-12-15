import { managedClass, one, remove, transaction } from '@/lib/api/db';
import { authorized, fail, json, STAFF, type IdContext } from '@/lib/api/http';

export async function DELETE(_request: Request, { params }: IdContext) {
  return authorized(STAFF, async (user) => {
    const { id } = await params;
    return transaction(() => {
      const material = one<{ class_id: string }>('SELECT class_id FROM materials WHERE id = ?', id);
      if (!material) fail(404, 'Material not found');
      managedClass(material.class_id, user);
      remove('materials', id);
      return json({ deleted: true });
    });
  });
}
