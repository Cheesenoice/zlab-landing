import type { SQLInputValue } from 'node:sqlite';
import { hashPassword } from '@/lib/auth/password';
import { one, type Values } from './db';
import { choice, date, fail, flag, nullableText, number, text, type Input } from './http';

type Reader = (value: unknown, field: string) => SQLInputValue;
type Field = Reader | { read: Reader; default: SQLInputValue };
type Fields = Record<string, Field>;

export function readFields(input: Input, fields: Fields, partial: boolean): Values {
  const values: Values = {};
  for (const [key, field] of Object.entries(fields)) {
    if (Object.hasOwn(input, key)) {
      values[key] = (typeof field === 'function' ? field : field.read)(input[key], key);
    } else if (!partial) {
      if (typeof field === 'function') values[key] = field(undefined, key);
      else values[key] = field.default;
    }
  }
  return values;
}

export const optional = (read: Reader, defaultValue: SQLInputValue = null): Field => ({
  read,
  default: defaultValue,
});
export const longText: Reader = (value, field) => text(value, field, 100_000);
export const notes: Reader = (value, field) => nullableText(value, field, 10_000);

export const roles = ['STUDENT', 'TEACHER', 'ADMIN'] as const;
export const accountFields: Fields = {
  email(value, field) {
    const email = text(value, field, 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) fail(400, 'Invalid email');
    return email;
  },
  username(value, field) {
    const username = text(value, field, 64).toLowerCase();
    if (!/^[a-z0-9_.-]+$/.test(username)) fail(400, 'Invalid username');
    return username;
  },
  full_name: text,
  phone: optional((value, field) => nullableText(value, field, 40)),
  role: (value, field) => choice(value, field, roles),
  status: optional((value, field) => choice(value, field, ['ACTIVE', 'INACTIVE']), 'ACTIVE'),
};

export function passwordHash(value: unknown): string {
  const password = text(value, 'password', 1024, false);
  if (password.length < 8) fail(400, 'Password must contain at least 8 characters');
  return hashPassword(password);
}

const displayFields: Fields = {
  color: optional((v,k) => {
    if (!v) return null;
    const color = text(v,k,7);
    if (!/^#[0-9a-f]{6}$/i.test(color)) fail(400,'Invalid color');
    return color;
  }),
  image_url: optional((v,k) => {
    if (!v) return null;
    const url = text(v,k,500);
    if (!/^\/(uploads|assets)\/[a-z0-9_/-]+\.(png|webp|jpe?g)$/i.test(url)) fail(400,'Invalid image');
    return url;
  }),
  sort_order: optional((v,k) => number(v,k,0,9999,true),100),
};

export const courseFields: Fields = {
  short_title: optional(nullableText), audience: optional(notes), focus: optional(notes), fee_period: optional(nullableText),
  ...displayFields,
  program_id: optional(text),
  code: (value, field) => text(value, field, 64),
  title: text,
  category: (value, field) => choice(value, field, ['IELTS', 'CAMBRIDGE', 'THCS_THPT', 'TOAN_VAN']),
  level_label: text,
  tuition_fee: optional((value, field) => value === null ? null : number(value, field, 0, Number.MAX_SAFE_INTEGER)),
  duration_text: optional(nullableText),
  description: optional(notes),
  is_published: optional(flag, 0),
};

export const programFields: Fields = {
  description: optional(notes), reference_schedule: optional(notes), schedule_notice: optional(notes),
  ...displayFields, title: text, subtitle: optional(notes), category: courseFields.category,
  sticker: optional((v,k) => number(v,k,0,3,true),0), is_published: optional(flag,0),
};

export function checkProgram(fields: Values) {
  if (fields.program_id) {
    const program = one('SELECT category FROM programs WHERE id=?',fields.program_id);
    if (!program) fail(400,'Invalid program');
    fields.category = program.category;
  } else if (fields.category) {
    const program = one('SELECT id FROM programs WHERE category=? ORDER BY sort_order,id LIMIT 1',fields.category);
    if (!program) fail(400,'Missing program');
    fields.program_id = program.id;
  } else if (fields.program_id === null) fail(400,'Missing program');
}

export const classFields: Fields = {
  description: optional(notes), is_demo: optional(flag,0),
  ...displayFields,
  code: (value, field) => text(value, field, 64),
  name: text,
  course_id: text,
  teacher_id: text,
  campus: text,
  schedule_text: text,
  start_date: date,
  max_students: (value, field) => number(value, field, 1, 100_000, true),
  status: optional((value, field) => choice(value, field, ['OPEN', 'ONGOING', 'COMPLETED']), 'OPEN'),
  is_public_schedule: optional(flag, 0),
};

export function validateClassReferences(values: Values) {
  if (values.course_id !== undefined && !one('SELECT id FROM courses WHERE id = ?', values.course_id)) {
    fail(400, 'course_id must identify an existing course');
  }
  if (values.teacher_id !== undefined && !one(
    "SELECT id FROM users WHERE id = ? AND role = 'TEACHER' AND status = 'ACTIVE'", values.teacher_id,
  )) fail(400, 'teacher_id must identify an active teacher');
}

export const postFields: Fields = {
  title: text,
  excerpt: optional(notes),
  content_md: longText,
  cover_image: optional((value, field) => nullableText(value, field, 2048)),
  category: text,
  status: optional((value, field) => choice(value, field, ['DRAFT', 'PUBLISHED']), 'DRAFT'),
  seo_title: optional(nullableText),
  seo_description: optional(notes),
};

export function postSlug(value: unknown, autogenerated: boolean, existingId = ''): string {
  const slug = text(value, 'slug source').normalize('NFKD').toLowerCase().replace(/đ/g, 'd')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
    .slice(0, 150).replace(/^-+|-+$/g, '');
  if (!slug && !autogenerated) fail(400, 'Slug must contain a letter or number');

  const base = slug || 'bai-viet';
  let candidate = base;
  for (let suffix = 2; one('SELECT id FROM posts WHERE slug = ? AND id <> ?', candidate, existingId); suffix++) {
    if (!autogenerated) fail(409, 'Slug already exists');
    candidate = `${base}-${suffix}`;
  }
  return candidate;
}
