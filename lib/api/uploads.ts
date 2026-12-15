import path from 'node:path';

export const uploadDirectory = () => path.join(process.cwd(), 'public', 'uploads');
export const uploadTypes: Readonly<Record<string, string>> = Object.freeze({
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
});
