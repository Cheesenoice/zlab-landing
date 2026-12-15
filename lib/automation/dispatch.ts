import { randomUUID } from 'node:crypto';
import { all, now, one, run, transaction } from '@/lib/api/db';
import type { AutomationLog, AutomationWebhook, ConsultationLead } from '@/lib/types/zlab';
import { sampleLeadPayload, type LeadEvent } from './payload';

type Webhook = Pick<AutomationWebhook, 'id' | 'channel' | 'endpoint_url' | 'config_json'>;
type Delivery = Pick<AutomationLog, 'response_code' | 'response_body' | 'error_message'> & {
  status: 'SUCCESS' | 'FAILED' | 'DRY_RUN';
};

export function webhookUrl(value: string): URL | null {
  if (!/^https?:\/\//i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.hostname && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

async function responsePreview(response: Response): Promise<string | null> {
  const reader = response.body?.getReader();
  if (!reader) return null;

  const decoder = new TextDecoder();
  let remaining = 4096;
  let preview = '';
  try {
    while (remaining > 0) {
      const { done, value } = await reader.read();
      if (done) return preview + decoder.decode();
      preview += decoder.decode(value.subarray(0, remaining), { stream: true });
      remaining -= value.byteLength;
    }
    return preview + decoder.decode();
  } finally {
    void reader.cancel().catch(() => undefined);
  }
}

type DeliveryResult = Delivery & { payload_json: string };

async function deliver(webhook: Webhook, payload: Record<string, unknown>): Promise<DeliveryResult> {
  const endpoint = webhook.endpoint_url.trim();
  const outcome: DeliveryResult = {
    status: 'DRY_RUN', response_code: null, response_body: null, error_message: null,
    payload_json: JSON.stringify(payload),
  };
  try {
    const config: unknown = JSON.parse(webhook.config_json);
    outcome.payload_json = JSON.stringify({ ...payload, config });
    if (!endpoint) return outcome;

    const url = webhookUrl(endpoint);
    if (!url) throw new Error('Invalid webhook endpoint URL');
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: outcome.payload_json,
      signal: AbortSignal.timeout(5000),
      redirect: 'manual',
    });
    outcome.response_code = response.status;
    outcome.response_body = await responsePreview(response);
    outcome.status = response.ok ? 'SUCCESS' : 'FAILED';
    if (!response.ok) outcome.error_message = `Webhook returned HTTP ${response.status}`;
  } catch (error) {
    if (!endpoint) return outcome;
    outcome.status = 'FAILED';
    outcome.error_message = error instanceof Error ? error.message : 'Webhook delivery failed';
  }
  return outcome;
}

function recordDelivery(
  webhook: Webhook,
  event: LeadEvent | 'WEBHOOK_TEST',
  timestamp: string,
  leadId: string | null,
  result: DeliveryResult,
): AutomationLog {
  const id = randomUUID();
  const log = one<AutomationLog>(`
    INSERT INTO automation_logs (
      id, webhook_id, lead_id, channel, event_type, idempotency_key, status, attempt_count,
      response_code, response_body, payload_json, error_message, created_at, completed_at
    ) VALUES (?, ?, (SELECT id FROM consultation_leads WHERE id = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    RETURNING *
  `, id, webhook.id, leadId, webhook.channel, event, id, result.status, result.status === 'DRY_RUN' ? 0 : 1,
  result.response_code, result.response_body, result.payload_json, result.error_message, timestamp, now());
  if (!log) throw new Error('Webhook delivery log was not saved');

  run(`
    UPDATE automation_webhooks SET last_triggered_at = ?, last_status = ?
    WHERE id = ? AND (last_triggered_at IS NULL OR last_triggered_at <= ?)
  `, timestamp, result.status, webhook.id, timestamp);
  return log;
}

export async function dispatchLeadEvent(lead: ConsultationLead, eventType: LeadEvent): Promise<void> {
  const timestamp = now();
  const webhooks = all<Webhook>(`
    SELECT id, channel, endpoint_url, config_json FROM automation_webhooks WHERE is_enabled = 1
  `);
  const deliveries = await Promise.all(webhooks.map(async (webhook) => ({
    webhook,
    result: await deliver(webhook, { event: eventType, timestamp, lead, config: {} }),
  })));
  const succeeded = deliveries.some(({ result }) => result.status === 'SUCCESS');
  const failed = deliveries.some(({ result }) => result.status === 'FAILED');
  const status = failed ? (succeeded ? 'PARTIAL' : 'FAILED') : (succeeded ? 'SENT' : 'PENDING');

  transaction(() => {
    for (const { webhook, result } of deliveries) {
      recordDelivery(webhook, eventType, timestamp, lead.id, result);
    }
    run(`
      UPDATE consultation_leads SET automation_status = ? WHERE id = ?
        AND NOT EXISTS (SELECT 1 FROM automation_logs WHERE lead_id = ? AND created_at > ?)
    `, status, lead.id, lead.id, timestamp);
  });
}

export async function testWebhookChannel(webhookId: string): Promise<AutomationLog | undefined> {
  const webhook = one<Webhook>(`
    SELECT id, channel, endpoint_url, config_json FROM automation_webhooks WHERE id = ?
  `, webhookId);
  if (!webhook) return undefined;

  const timestamp = now();
  const result = await deliver(webhook, sampleLeadPayload({}, timestamp));
  return transaction(() => recordDelivery(webhook, 'WEBHOOK_TEST', timestamp, null, result));
}
