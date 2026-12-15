import { readFile } from 'node:fs/promises';
import { all } from '@/lib/api/db';
import { fail, respond } from '@/lib/api/http';
import { privateAttachment } from '@/lib/api/private-uploads';
import { getSessionUser } from '@/lib/auth/session';

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  return respond(async () => {
    const user = await getSessionUser();
    if (!user) fail(401, 'Authentication required');
    const { filename } = await params;
    const attachment = privateAttachment(filename);
    if (!attachment) fail(404, 'Attachment not found');

    if (user.role !== 'ADMIN') {
      const submissions = all<{ student_id: string; teacher_id: string }>(`
        SELECT s.student_id, c.teacher_id
        FROM assignment_submissions s
        JOIN assignments a ON a.id = s.assignment_id
        JOIN classes c ON c.id = a.class_id
        WHERE s.file_url = ?
      `, attachment.url);
      if (!submissions.length) fail(404, 'Attachment not found');
      if (!submissions.some((item) => item.student_id === user.id
        || (user.role === 'TEACHER' && item.teacher_id === user.id))) fail(403, 'Forbidden');
    }

    const file = await readFile(attachment.path).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') fail(404, 'Attachment not found');
      throw error;
    });
    return new Response(new Uint8Array(file), {
      headers: {
        'Content-Type': attachment.type,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(file.byteLength),
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  });
}
