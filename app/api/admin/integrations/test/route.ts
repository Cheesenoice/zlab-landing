import { ADMIN, authorized, body, fail, json, text } from '@/lib/api/http';
import { testWebhookChannel } from '@/lib/automation/dispatch';

export function POST(request: Request) {
  return authorized(ADMIN, async () => {
    const input = await body(request);
    const log = await testWebhookChannel(text(input.webhookId, 'webhookId', 200));
    if (!log) fail(404, 'Webhook not found');
    return json({ log });
  });
}
