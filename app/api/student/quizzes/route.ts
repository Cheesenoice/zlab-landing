import { authorized, json, STUDENT } from '@/lib/api/http';
import { studentAttempts, studentQuizzes } from '@/lib/api/student';

export async function GET() {
  return authorized(STUDENT, (user) => json({
    quizzes: studentQuizzes(user),
    attempts: studentAttempts(user.id, -1),
  }));
}
