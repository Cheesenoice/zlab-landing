import { findSubmission, publishedAssignment } from '@/lib/api/assignments';
import { authorized, json, STUDENT, type IdContext } from '@/lib/api/http';

export async function GET(_request: Request, { params }: IdContext) {
  return authorized(STUDENT, async (user) => {
    const { id } = await params;
    const assignment = publishedAssignment(id, user);
    return json({ assignment, submission: findSubmission(id, user.id) });
  });
}
