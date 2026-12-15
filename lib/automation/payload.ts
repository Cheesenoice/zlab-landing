import type { ConsultationLead } from '@/lib/types/zlab';

export type LeadEvent = 'LEAD_CREATED' | 'LEAD_UPDATED';

export function sampleLeadPayload(config: unknown, timestamp = new Date().toISOString()) {
  const lead = {
    id: 'sample-lead',
    full_name: 'Nguyễn Minh An',
    phone: '0900000101',
    email: 'an@example.com',
    target_course: 'IELTS',
    preferred_schedule: 'Cuối tuần',
    source_page: '/lien-he',
    status: 'NEW',
    notes: null,
    automation_status: 'PENDING',
    assigned_to: null,
    consent_at: timestamp,
    created_at: timestamp,
    updated_at: timestamp,
  } satisfies ConsultationLead;
  return { event: 'WEBHOOK_TEST', timestamp, lead, config };
}
