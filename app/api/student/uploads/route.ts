import { authorized, json, STUDENT } from '@/lib/api/http';
import { savePrivateUpload } from '@/lib/api/private-uploads';

export async function POST(request: Request) {
  return authorized(STUDENT, async (user) => json({ url: await savePrivateUpload(request, user.id) }, 201));
}
