import { insert, managedClass, now, one, transaction } from '@/lib/api/db';
import { authorized, body, choice, date, fail, json, nullableText, STAFF, text } from '@/lib/api/http';

export async function POST(request: Request) {
  return authorized(STAFF, async (user) => {
    const input = await body(request);
    const classId = text(input.class_id ?? input.classId, 'class_id');
    const title = text(input.title, 'title');
    const type = choice(input.type, 'type', ['LESSON', 'THEORY', 'HOMEWORK', 'FILE']);
    const content = nullableText(input.content_md ?? null, 'content_md', 100_000);
    const url = nullableText(input.file_url ?? null, 'file_url', 2048);
    const dueDate = input.due_date == null ? null : date(input.due_date, 'due_date');
    if (!content && !url) fail(400, 'Provide content_md or file_url');
    if (type === 'FILE' && !url) fail(400, 'A FILE material requires file_url');
    if (url && !/^\/uploads\/[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(url)) {
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        fail(400, 'file_url must be an HTTP(S) URL or an uploaded file path');
      }
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
        fail(400, 'file_url must be an HTTP(S) URL or an uploaded file path');
      }
    }
    return transaction(() => {
      managedClass(classId, user);
      const id = insert('materials', {
        class_id: classId, title, type, content_md: content, file_url: url, due_date: dueDate,
        created_by: user.id, created_at: now(),
      });
      return json({ material: one('SELECT * FROM materials WHERE id = ?', id) }, 201);
    });
  });
}
