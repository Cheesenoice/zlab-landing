import { studentAssignments } from '@/lib/api/assignments';
import { authorized, json, STUDENT } from '@/lib/api/http';

export async function GET() {
  return authorized(STUDENT, (user) => json({ assignments: studentAssignments(user.id) }));
}
