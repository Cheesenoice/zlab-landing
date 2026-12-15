import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fail, respond } from '@/lib/api/http';
import { uploadDirectory, uploadTypes } from '@/lib/api/uploads';

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  return respond(async () => {
    const { filename } = await params;
    if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}-[a-z0-9_-]{1,80}\.[a-z]+$/i.test(filename)) {
      fail(404, 'Upload not found');
    }
    const mime = uploadTypes[path.extname(filename).toLowerCase()];
    if (!mime) fail(404, 'Upload not found');

    // Production Next servers may index public files on startup, before the upload exists.
    const file = await readFile(path.join(uploadDirectory(), filename)).catch((error: unknown) => {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') fail(404, 'Upload not found');
      throw error;
    });
    return new Response(new Uint8Array(file), {
      headers: {
        'Content-Type': mime,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=3600',
        'Content-Disposition': `${mime.startsWith('image/') ? 'inline' : 'attachment'}; filename="${filename}"`,
      },
    });
  });
}
