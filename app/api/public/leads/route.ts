import { randomUUID } from 'node:crypto';
import { now, run } from '@/lib/api/db';
import { body, choice, fail, json, nullableText, respond, text } from '@/lib/api/http';
import { consultationCourses, consultationSchedules } from '@/lib/public/consultation';

export async function POST(request: Request) {
  return respond(async () => {
    const input = await body(request);
    const fullName = text(input.full_name, 'full_name', 120);
    const phone = text(input.phone, 'phone', 30).replace(/[\s().-]/g, '');
    if (!/^\+?\d{8,15}$/.test(phone)) fail(400, 'Invalid phone number');

    const email = nullableText(input.email ?? null, 'email', 254);
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail(400, 'Invalid email address');

    const course = nullableText(input.target_course ?? null, 'target_course', 80);
    const schedule = nullableText(input.preferred_schedule ?? null, 'preferred_schedule', 40);
    const targetCourse = course ? choice(course, 'target_course', consultationCourses) : null;
    const preferredSchedule = schedule ? choice(schedule, 'preferred_schedule', consultationSchedules) : null;
    const notes = nullableText(input.notes ?? null, 'notes', 1000);
    const sourcePage = text(input.source_page, 'source_page', 200);
    if (!/^\/(?:[a-z0-9_-]+(?:\/[a-z0-9_-]+)*)?$/i.test(sourcePage)) fail(400, 'Invalid source_page');
    if (input.consent !== true) fail(400, 'Consent is required');

    const createdAt = now();
    run(`
      INSERT INTO consultation_leads (
        id, full_name, phone, email, target_course, preferred_schedule, source_page, notes,
        consent_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, randomUUID(), fullName, phone, email, targetCourse, preferredSchedule, sourcePage, notes,
    createdAt, createdAt, createdAt);
    return json({ received: true }, 201);
  });
}
