import { all } from '@/lib/api/db';
import { ADMIN, authorized, choice, json } from '@/lib/api/http';
import { consultationLeadStatuses, type ConsultationLead, type ConsultationLeadStatus } from '@/lib/types/zlab';

function searchText(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('đ', 'd');
}

export function GET(request: Request) {
  return authorized(ADMIN, () => {
    const params = new URL(request.url).searchParams;
    const status = params.get('status');
    const selectedStatus = status ? choice(status, 'status', consultationLeadStatuses) : null;
    const query = searchText(params.get('q')?.trim() ?? '');
    const allLeads = all<ConsultationLead>('SELECT * FROM consultation_leads ORDER BY created_at DESC, id DESC');
    const counts: Record<ConsultationLeadStatus, number> = { NEW: 0, CONTACTED: 0, SCHEDULED: 0, ENROLLED: 0, CLOSED: 0 };
    for (const lead of allLeads) counts[lead.status]++;

    const leads = allLeads.filter((lead) => {
      if (selectedStatus && lead.status !== selectedStatus) return false;
      return !query || [lead.full_name, lead.phone, lead.email, lead.target_course, lead.preferred_schedule, lead.notes]
        .some((value) => value && searchText(value).includes(query));
    });
    return json({ leads, counts });
  });
}
