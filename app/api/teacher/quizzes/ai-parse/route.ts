import { authorized, body, fail, json, STAFF, text } from '@/lib/api/http';
import { parseQuizText } from '@/lib/api/parse-quiz';

export async function POST(request: Request) {
  return authorized(STAFF, async () => {
    const input = await body(request);
    const draft = parseQuizText(text(input.rawText, 'rawText', 50_000));
    if (!draft.questions.length) fail(400, 'No questions could be drafted from this text');
    return json(draft);
  });
}
