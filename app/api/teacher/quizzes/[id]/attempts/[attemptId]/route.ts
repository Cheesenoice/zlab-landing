import { transaction } from '@/lib/api/db';
import { writeFeedback } from '@/lib/api/feedback';
import { authorized, body, json, STAFF } from '@/lib/api/http';
import { managedQuiz } from '@/lib/api/quizzes';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string; attemptId: string }> }) {
  return authorized(STAFF, async (user) => {
    const { id, attemptId } = await params;
    const input = await body(request);
    return transaction(() => {
      managedQuiz(id, user);
      return json({ attempt: writeFeedback(id, attemptId, input) });
    });
  });
}
