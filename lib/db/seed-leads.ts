import type { DatabaseSync } from 'node:sqlite';

export function seedLeadsAndWebhooks(db: DatabaseSync): void {
  const leads = [
    ['demo-lead-an', 'Nguyễn Minh An', '0900000101', 'an@example.com', 'IELTS', 'Cuối tuần', '/lien-he', 'NEW',
      'Muốn học IELTS để chuẩn bị hồ sơ du học.', '2026-12-14T08:15:00.000Z'],
    ['demo-lead-mai', 'Trần Ngọc Mai', '0900000102', null, 'Pre-IELTS', 'Tối 2-4', '/', 'CONTACTED',
      'Đã gửi học phí và lịch học qua Zalo.', '2026-12-12T10:30:00.000Z'],
    ['demo-lead-khang', 'Phạm Gia Khang', '0900000103', 'khang@example.com', 'Cambridge KET', 'Cuối tuần', '/lien-he', 'SCHEDULED',
      'Phụ huynh đã xác nhận lịch kiểm tra đầu vào sáng thứ Bảy.', '2026-12-10T09:00:00.000Z'],
    ['demo-lead-thu', 'Lê Anh Thư', '0900000104', 'thu@example.com', 'IELTS', 'Tối 3-5', '/', 'ENROLLED',
      'Đã đăng ký lớp IELTS và nhận lịch khai giảng.', '2026-12-08T11:45:00.000Z'],
  ] as const;
  const insertLead = db.prepare(`
    INSERT OR IGNORE INTO consultation_leads (
      id, full_name, phone, email, target_course, preferred_schedule, source_page, status, notes,
      consent_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const lead of leads) {
    const timestamp = lead[9];
    insertLead.run(...lead, timestamp, timestamp);
  }

  const channels = [
    ['google-sheets', 'GOOGLE_SHEETS', { spreadsheet_id: '', sheet_name: 'Consultation Leads' }],
    ['telegram', 'TELEGRAM', { chat_id: '', parse_mode: 'HTML' }],
    ['zalo-oa', 'ZALO_OA', { official_account_id: '', recipient_user_id: '', template_id: '' }],
    ['gmail', 'GMAIL', { recipient_email: '', subject: 'New consultation lead' }],
  ] as const;
  const insertWebhook = db.prepare(`
    INSERT OR IGNORE INTO automation_webhooks (id, channel, endpoint_url, config_json, is_enabled, created_at, updated_at)
    SELECT ?, ?, '', ?, 0, ?, ? WHERE NOT EXISTS (SELECT 1 FROM automation_webhooks WHERE channel = ?)
  `);
  const timestamp = new Date().toISOString();
  for (const [id, channel, config] of channels) {
    insertWebhook.run(`webhook-${id}`, channel, JSON.stringify(config, null, 2), timestamp, timestamp, channel);
  }
}
