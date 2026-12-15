import { postFields, postSlug, readFields } from '@/lib/api/admin';
import { now, one, remove, transaction, update } from '@/lib/api/db';
import { ADMIN, authorized, body, fail, json, type IdContext } from '@/lib/api/http';

export async function PATCH(request: Request, { params }: IdContext) {
  return authorized(ADMIN, async () => {
    const { id } = await params;
    const input = await body(request);
    const fields = readFields(input, postFields, true);
    return transaction(() => {
      const post = one<{ published_at: string | null }>('SELECT published_at FROM posts WHERE id = ?', id);
      if (!post) fail(404, 'Post not found');
      if (Object.hasOwn(input, 'slug')) fields.slug = postSlug(input.slug, false, id);
      if (Object.keys(fields).length === 0) fail(400, 'No supported fields to update');
      const timestamp = now();
      if (fields.status === 'PUBLISHED') fields.published_at = post.published_at ?? timestamp;
      if (fields.status === 'DRAFT') fields.published_at = null;
      update('posts', id, { ...fields, updated_at: timestamp });
      return json({ post: one('SELECT * FROM posts WHERE id = ?', id) });
    });
  });
}

export async function DELETE(_request: Request, { params }: IdContext) {
  return authorized(ADMIN, async () => {
    const { id } = await params;
    remove('posts', id);
    return json({ deleted: true });
  });
}
