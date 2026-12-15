import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { authorized, fail, json, STAFF } from '@/lib/api/http';
import { uploadDirectory, uploadTypes } from '@/lib/api/uploads';

const maxBytes = 10 * 1024 * 1024;
const maxMultipartBytes = maxBytes + 128 * 1024;

export async function POST(request: Request) {
  return authorized(STAFF, async () => {
    const contentType = request.headers.get('content-type');
    if (!contentType || !/^multipart\/form-data\s*;/i.test(contentType) || !request.body) {
      fail(400, 'Expected multipart/form-data');
    }
    if (Number(request.headers.get('content-length')) > maxMultipartBytes) fail(400, 'File exceeds 10 MB');
    let bytes = 0;
    const stream = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        bytes += chunk.byteLength;
        if (bytes > maxMultipartBytes) fail(400, 'File exceeds 10 MB');
        controller.enqueue(chunk);
      },
    }));
    const form = await new Response(stream, { headers: { 'Content-Type': contentType } })
      .formData().catch(() => fail(400, 'Invalid multipart body or upload exceeds 10 MB'));
    const file = form.get('file');
    if (!(file instanceof File)) fail(400, 'file is required');
    if (file.size === 0 || file.size > maxBytes) fail(400, 'File must be between 1 byte and 10 MB');

    const extension = path.extname(file.name).toLowerCase();
    if (!Object.hasOwn(uploadTypes, extension)) fail(400, 'Unsupported file extension');
    const base = path.basename(file.name, path.extname(file.name)).normalize('NFKD')
      .replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^[-_]+|[-_]+$/g, '').slice(0, 80);
    const filename = `${randomUUID()}-${base || 'file'}${extension}`;
    const directory = uploadDirectory();
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, filename), Buffer.from(await file.arrayBuffer()), { flag: 'wx' });
    return json({ url: `/uploads/${filename}` }, 201);
  });
}
