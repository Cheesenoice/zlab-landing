import { all, now, one, type Values } from '@/lib/api/db';
import { ADMIN, authorized, body, choice, fail, flag, json, nullableText, object } from '@/lib/api/http';
import { webhookUrl } from '@/lib/automation/dispatch';
import { automationChannels, type AutomationLog, type AutomationWebhook } from '@/lib/types/zlab';

type WebhookRow = Omit<AutomationWebhook, 'is_enabled'> & { is_enabled: 0 | 1 };

function serializeWebhook(webhook: WebhookRow): AutomationWebhook {
  return { ...webhook, is_enabled: Boolean(webhook.is_enabled) };
}

export function GET() {
  return authorized(ADMIN, () => json({
    webhooks: all<WebhookRow>('SELECT * FROM automation_webhooks ORDER BY channel, id').map(serializeWebhook),
    logs: all<AutomationLog>('SELECT * FROM automation_logs ORDER BY created_at DESC, rowid DESC LIMIT 20'),
  }));
}

export function PUT(request: Request) {
  return authorized(ADMIN, async () => {
    const input = await body(request);
    const channel = choice(input.channel, 'channel', automationChannels);
    const values: Values = {};
    if ('endpoint_url' in input) {
      const endpoint = nullableText(input.endpoint_url, 'endpoint_url', 2048) ?? '';
      if (endpoint && !webhookUrl(endpoint)) fail(400, 'Invalid webhook endpoint URL');
      values.endpoint_url = endpoint;
    }
    if ('config_json' in input) {
      let config = input.config_json;
      if (typeof config === 'string') {
        try {
          config = JSON.parse(config) as unknown;
        } catch {
          fail(400, 'Invalid config_json');
        }
      }
      values.config_json = JSON.stringify(object(config, 'config_json'), null, 2);
    }
    if ('is_enabled' in input) values.is_enabled = flag(input.is_enabled, 'is_enabled');
    const fields = Object.keys(values);
    if (!fields.length) fail(400, 'No supported fields to update');

    const webhook = one<WebhookRow>(`
      UPDATE automation_webhooks SET ${fields.map((field) => `${field} = ?`).join(', ')}, updated_at = ?
      WHERE id = (SELECT id FROM automation_webhooks WHERE channel = ? ORDER BY id LIMIT 1)
      RETURNING *
    `, ...Object.values(values), now(), channel);
    if (!webhook) fail(404, 'Webhook not found');
    return json({ webhook: serializeWebhook(webhook) });
  });
}
