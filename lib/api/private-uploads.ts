import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { one, run } from './db';
import { fail } from './http';
import { uploadTypes } from './uploads';

const maxBytes = 15 * 1024 * 1024;
const maxMultipartBytes = maxBytes + 128 * 1024;
const privateTypes: Readonly<Record<string, string>> = {
  ...uploadTypes,
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
};
const directory = () => path.join(process.cwd(), 'data', 'private-uploads');
const prefix = '/api/attachments/';
const filenamePattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.[a-z0-9]+$/;

export function privateAttachment(filename: string) {
  const extension = path.extname(filename);
  if (!filenamePattern.test(filename) || !Object.hasOwn(privateTypes, extension)) return null;
  return { path: path.join(directory(), filename), type: privateTypes[extension], url: prefix + filename };
}

export function ownsPrivateUpload(url: string, userId: string): boolean {
  if (!url.startsWith(prefix)) return false;
  const filename = url.slice(prefix.length);
  return Boolean(privateAttachment(filename) && one(
    'SELECT 1 FROM private_assignment_uploads WHERE filename = ? AND uploaded_by = ?', filename, userId,
  ));
}

export async function savePrivateUpload(request: Request, userId: string) {
  const contentType = request.headers.get('content-type');
  if (!contentType || !/^multipart\/form-data\s*;/i.test(contentType) || !request.body) {
    fail(400, 'Expected multipart/form-data');
  }
  if (Number(request.headers.get('content-length')) > maxMultipartBytes) fail(413, 'File exceeds 15 MB');

  let bytes = 0;
  const stream = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      if (bytes > maxMultipartBytes) fail(413, 'File exceeds 15 MB');
      controller.enqueue(chunk);
    },
  }));
  const form = await new Response(stream, { headers: { 'Content-Type': contentType } })
    .formData().catch(() => {
      if (bytes > maxMultipartBytes) fail(413, 'File exceeds 15 MB');
      fail(400, 'Invalid multipart body');
    });
  const file = form.get('file');
  if (!(file instanceof File) || !file.size) fail(400, 'A nonempty file is required');
  if (file.size > maxBytes) fail(413, 'File exceeds 15 MB');
  const filename = randomUUID() + path.extname(file.name).toLowerCase();
  const attachment = privateAttachment(filename);
  if (!attachment) fail(400, 'Unsupported file extension');

  await mkdir(directory(), { recursive: true });
  await writeFile(attachment.path, Buffer.from(await file.arrayBuffer()), { flag: 'wx', mode: 0o600 });
  try {
    run('INSERT INTO private_assignment_uploads (filename, uploaded_by) VALUES (?, ?)', filename, userId);
  } catch (error) {
    await unlink(attachment.path).catch(() => undefined);
    throw error;
  }
  return attachment.url;
}
