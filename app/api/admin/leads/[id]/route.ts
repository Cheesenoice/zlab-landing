import { now, one, remove, update, type Values } from '@/lib/api/db';
import { ADMIN, authorized, body, choice, fail, json, nullableText, type IdContext } from '@/lib/api/http';
import { dispatchLeadEvent } from '@/lib/automation/dispatch';
import { consultationLeadStatuses, type ConsultationLead } from '@/lib/types/zlab';

export function PATCH(request: Request, { params }: IdContext) {
  return authorized(ADMIN, async () => {
    const { id } = await params;
    const input = await body(request);
    if ('retrigger' in input && typeof input.retrigger !== 'boolean') fail(400, 'retrigger must be a boolean');

    const values: Values = {};
    if ('status' in input) values.status = choice(input.status, 'status', consultationLeadStatuses);
    if ('notes' in input) values.notes = nullableText(input.notes, 'notes', 1000);
    if ('target_course' in input) values.target_course = nullableText(input.target_course, 'target_course', 80);
    if ('preferred_schedule' in input) {
      values.preferred_schedule = nullableText(input.preferred_schedule, 'preferred_schedule', 40);
    }
    if (Object.keys(values).length) update('consultation_leads', id, { ...values, updated_at: now() });
    else if (input.retrigger !== true) fail(400, 'No supported fields to update');

    let lead = one<ConsultationLead>('SELECT * FROM consultation_leads WHERE id = ?', id);
    if (!lead) fail(404, 'Consultation lead not found');

    if (input.retrigger === true) {
      await dispatchLeadEvent(lead, 'LEAD_UPDATED');
      lead = one<ConsultationLead>('SELECT * FROM consultation_leads WHERE id = ?', id);
      if (!lead) fail(404, 'Consultation lead not found');
    }
    return json({ lead });
  });
}

export function DELETE(_request: Request, { params }: IdContext) {
  return authorized(ADMIN, async () => {
    const { id } = await params;
    remove('consultation_leads', id);
    return new Response(null, { status: 204 });
  });
}
