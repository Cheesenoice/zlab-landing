import { postFields, postSlug, readFields } from '@/lib/api/admin';
import { all, insert, now, one, transaction } from '@/lib/api/db';
import { ADMIN, authorized, body, json } from '@/lib/api/http';

export async function GET() {
  return authorized(ADMIN, () => json({ posts: all('SELECT * FROM posts ORDER BY updated_at DESC, id') }));
}

export async function POST(request: Request) {
  return authorized(ADMIN, async (user) => {
    const input = await body(request);
    const fields = readFields(input, postFields, false);
    return transaction(() => {
      const timestamp = now();
      const id = insert('posts', {
        ...fields,
        slug: postSlug(input.slug === undefined ? fields.title : input.slug, input.slug === undefined),
        author_id: user.id,
        published_at: fields.status === 'PUBLISHED' ? timestamp : null,
        updated_at: timestamp,
      });
      return json({ post: one('SELECT * FROM posts WHERE id = ?', id) }, 201);
    });
  });
}
