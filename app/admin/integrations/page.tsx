'use client';

import { Copy, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { sampleLeadPayload } from '@/lib/automation/payload';
import { automationChannels, type AutomationDeliveryStatus, type AutomationLog, type AutomationWebhook } from '@/lib/types/zlab';

const channelLabels: Record<AutomationWebhook['channel'], string> = {
  GOOGLE_SHEETS: 'Google Sheets',
  TELEGRAM: 'Telegram Bot',
  ZALO_OA: 'Zalo OA',
  GMAIL: 'Gmail',
};

const deliveryLabels = {
  PENDING: { label: 'Đang chờ', tone: 'quiet' },
  PROCESSING: { label: 'Đang gửi', tone: 'info' },
  SUCCESS: { label: 'Thành công', tone: 'positive' },
  FAILED: { label: 'Thất bại', tone: 'alert' },
  DRY_RUN: { label: 'Chạy mô phỏng', tone: 'attention' },
} as const satisfies Record<AutomationDeliveryStatus, { label: string; tone: string }>;

const logTime = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short', timeStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh',
});

type Integrations = { webhooks: AutomationWebhook[]; logs: AutomationLog[] };

function readConfig(text: string): Record<string, unknown> {
  const config: unknown = JSON.parse(text);
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error();
  return config as Record<string, unknown>;
}

function IntegrationCard({ webhook, onChange }: { webhook: AutomationWebhook; onChange: () => void }) {
  const [endpoint, setEndpoint] = useState(webhook.endpoint_url);
  const [configText, setConfigText] = useState(webhook.config_json);
  const [enabled, setEnabled] = useState(webhook.is_enabled);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ message: '', error: false });

  const dirty = endpoint !== webhook.endpoint_url || configText !== webhook.config_json || enabled !== webhook.is_enabled;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const test = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'test';
    let config: Record<string, unknown>;
    try {
      config = readConfig(configText);
    } catch {
      setFeedback({ message: 'Cấu hình phải là một đối tượng JSON hợp lệ.', error: true });
      return;
    }

    setBusy(true);
    setFeedback({ message: '', error: false });
    let saved = false;
    try {
      if (!test || dirty) {
        const response = await fetch('/api/admin/integrations', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ channel: webhook.channel, endpoint_url: endpoint, config_json: config, is_enabled: enabled }),
        });
        if (!response.ok) throw new Error();
        const { webhook: updated }: { webhook: AutomationWebhook } = await response.json();
        setEndpoint(updated.endpoint_url);
        setConfigText(updated.config_json);
        setEnabled(updated.is_enabled);
        saved = true;
        onChange();
      }
      if (test) {
        const response = await fetch('/api/admin/integrations/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ webhookId: webhook.id }),
        });
        if (!response.ok) throw new Error();
        const { log }: { log: AutomationLog } = await response.json();
        const code = log.response_code ? ` (HTTP ${log.response_code})` : '';
        setFeedback({ message: `Gửi thử nghiệm: ${deliveryLabels[log.status].label}${code}.`, error: log.status === 'FAILED' });
        onChange();
      } else {
        setFeedback({ message: 'Đã lưu cấu hình.', error: false });
      }
    } catch {
      setFeedback({
        message: saved ? 'Đã lưu cấu hình nhưng chưa gửi được thử nghiệm.'
          : test && !dirty ? 'Chưa gửi được thử nghiệm. Vui lòng thử lại.'
          : 'Chưa lưu được cấu hình. Hãy kiểm tra URL webhook và thử lại.',
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }

  async function copySample() {
    let config: Record<string, unknown>;
    try {
      config = readConfig(configText);
    } catch {
      setFeedback({ message: 'Hãy sửa cấu hình JSON trước khi sao chép.', error: true });
      return;
    }
    try {
      await navigator.clipboard.writeText(JSON.stringify(sampleLeadPayload(config), null, 2));
      setFeedback({ message: 'Đã sao chép JSON mẫu.', error: false });
    } catch {
      setFeedback({ message: 'Không thể sao chép JSON mẫu. Hãy kiểm tra quyền truy cập bảng nhớ tạm.', error: true });
    }
  }

  return <article className="portal-card portal-cms-card">
    <h2>{channelLabels[webhook.channel]}</h2>
    <form className="portal-form" onSubmit={submit}>
      <label className="portal-check">
        <input type="checkbox" checked={enabled} disabled={busy} onChange={(event) => setEnabled(event.target.checked)} />
        Bật gửi tự động
      </label>
      <label className="portal-field">URL webhook
        <input type="url" value={endpoint} disabled={busy} maxLength={2048}
          placeholder="https://…" onChange={(event) => setEndpoint(event.target.value)} />
      </label>
      <label className="portal-field">Cấu hình JSON
        <textarea value={configText} rows={5} spellCheck={false} disabled={busy} onChange={(event) => setConfigText(event.target.value)} />
      </label>
      {webhook.last_status && <div className="portal-actions">
        <StatusBadge {...deliveryLabels[webhook.last_status]} />
        {webhook.last_triggered_at && <time className="portal-muted" dateTime={webhook.last_triggered_at}>
          {logTime.format(new Date(webhook.last_triggered_at))}
        </time>}
      </div>}
      <div className="portal-actions">
        <button className="portal-button portal-button-primary" type="submit" disabled={busy || !dirty}>Lưu cấu hình</button>
        <button className="portal-button portal-button-quiet" type="submit" value="test" disabled={busy}>
          <Send size={15} aria-hidden="true" /> Gửi thử nghiệm
        </button>
        <button className="portal-button portal-button-quiet" type="button" disabled={busy} onClick={copySample}>
          <Copy size={15} aria-hidden="true" /> Sao chép JSON mẫu
        </button>
      </div>
      {busy && <p role="status" className="portal-muted">Đang xử lý…</p>}
      {feedback.message && <p role={feedback.error ? 'alert' : 'status'}
        className={feedback.error ? 'portal-form-error' : 'portal-muted'}>{feedback.message}</p>}
    </form>
  </article>;
}

export default function AdminIntegrationsPage() {
  const [data, setData] = useState<Integrations | null>(null);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  const refresh = () => setReload((value) => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number;
    async function load() {
      try {
        const response = await fetch('/api/admin/integrations', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error();
        const latest: Integrations = await response.json();
        if (!controller.signal.aborted) {
          setData(latest);
          setError(false);
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(load, 5000);
      }
    }
    void load();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [reload]);

  return <>
    <PageHeader title="Tích hợp và tự động hóa"
      description="Gửi dữ liệu đăng ký tư vấn đến các webhook đã bật. Để trống URL nếu chỉ muốn chạy mô phỏng." />
    {error && <EmptyState title="Chưa tải được dữ liệu tích hợp" action={
      <button type="button" className="portal-button portal-button-quiet" onClick={refresh}>Tải lại</button>
    } />}
    {!data && !error && <p role="status" className="portal-muted">Đang tải cấu hình…</p>}
    {data && <>
      <div className="portal-form-grid">
        {automationChannels.map((channel) => {
          const webhook = data.webhooks.find((item) => item.channel === channel);
          return webhook && <IntegrationCard key={webhook.id} webhook={webhook} onChange={refresh} />;
        })}
      </div>
      <section className="portal-section" aria-labelledby="delivery-history-title">
        <div className="portal-section-header"><h2 id="delivery-history-title">Lịch sử gửi webhook</h2></div>
        {!data.logs.length ? <EmptyState title="Chưa có lượt gửi nào" />
          : <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Bảng lịch sử gửi webhook">
            <table className="portal-table">
              <thead><tr>
                <th scope="col">Thời gian</th><th scope="col">Kênh</th><th scope="col">Sự kiện</th>
                <th scope="col">Kết quả</th><th scope="col">Mã HTTP</th>
              </tr></thead>
              <tbody>{data.logs.map((log) => <tr key={log.id}>
                <td><time dateTime={log.created_at}>{logTime.format(new Date(log.created_at))}</time></td>
                <td>{channelLabels[log.channel]}</td>
                <td>{log.event_type === 'WEBHOOK_TEST' ? 'Gửi thử nghiệm'
                  : log.event_type === 'LEAD_CREATED' ? 'Đăng ký mới'
                  : log.event_type === 'LEAD_UPDATED' ? 'Cập nhật đăng ký' : 'Sự kiện webhook'}</td>
                <td><StatusBadge {...deliveryLabels[log.status]} /></td>
                <td>{log.response_code ?? '—'}</td>
              </tr>)}</tbody>
            </table>
          </div>}
      </section>
    </>}
  </>;
}
