import { json } from '@/lib/api/http';

export async function POST(request: Request) {
  const response = json({ user: null });
  response.cookies.set('zlab_session', '', {
    httpOnly: true,
    secure: new URL(request.url).protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
