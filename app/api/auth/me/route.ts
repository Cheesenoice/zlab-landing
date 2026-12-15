import { getSessionUser } from '@/lib/auth/session';
import { json, respond } from '@/lib/api/http';

export async function GET() {
  return respond(async () => {
    const user = await getSessionUser();
    return json(user ? { user } : { user: null, error: 'Authentication required' }, user ? 200 : 401);
  });
}
