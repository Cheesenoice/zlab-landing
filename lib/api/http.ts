import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/session';
import type { SessionUser, UserRole } from '@/lib/types/zlab';

export const ADMIN = ['ADMIN'] as const;
export const STAFF = ['TEACHER', 'ADMIN'] as const;
export const STUDENT = ['STUDENT', 'ADMIN'] as const;
export type IdContext = { params: Promise<{ id: string }> };

class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export function fail(status: number, message: string): never {
  throw new ApiError(status, message);
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function respond(action: () => Response | Promise<Response>): Promise<Response> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof ApiError) return json({ error: error.message }, error.status);
    if (error instanceof Error && 'errcode' in error) {
      if (error.errcode === 787) return json({ error: 'This record is referenced by other data' }, 409);
      if (error.errcode === 1555 || error.errcode === 2067) {
        return json({ error: 'A record with these unique values already exists' }, 409);
      }
    }
    console.error('ZLAB API error:', error);
    return json({ error: 'Internal server error' }, 500);
  }
}

export function authorized(
  roles: readonly UserRole[],
  action: (user: SessionUser) => Response | Promise<Response>,
) {
  return respond(async () => {
    const result = await requireRole(roles);
    if (result.errorResponse) return result.errorResponse;
    return action(result.user);
  });
}

export type Input = Record<string, unknown>;

export function object(value: unknown, label = 'body'): Input {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail(400, `${label} must be a JSON object`);
  }
  return value as Input;
}

export async function body(request: Request): Promise<Input> {
  let value: unknown;
  try {
    value = await request.json();
  } catch {
    fail(400, 'Invalid JSON body');
  }
  return object(value);
}

export function text(value: unknown, field: string, max = 500, trim = true): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    fail(400, `${field} must be a nonempty string of at most ${max} characters`);
  }
  return trim ? value.trim() : value;
}

export function nullableText(value: unknown, field: string, max = 500): string | null {
  if (value === null || (typeof value === 'string' && !value.trim())) return null;
  return text(value, field, max);
}

export function choice<const T extends string>(value: unknown, field: string, choices: readonly T[]): T {
  if (typeof value !== 'string' || !choices.some((item) => item === value)) {
    fail(400, `${field} must be one of ${choices.join(', ')}`);
  }
  return value as T;
}

export function number(value: unknown, field: string, min: number, max: number, integer = false): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max
    || (integer && !Number.isInteger(value))) {
    fail(400, `${field} must be ${integer ? 'an integer' : 'a number'} between ${min} and ${max}`);
  }
  return value;
}

export function flag(value: unknown, field: string): 0 | 1 {
  if (value === true || value === 1) return 1;
  if (value === false || value === 0) return 0;
  fail(400, `${field} must be a boolean or 0/1`);
}

export function date(value: unknown, field: string): string {
  const day = text(value, field, 10);
  const stamp = new Date(day);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(stamp.valueOf())
    || stamp.toISOString().slice(0, 10) !== day) fail(400, `${field} must be a valid YYYY-MM-DD date`);
  return day;
}

export function list(value: unknown, field: string, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) fail(400, `${field} must be an array of at most ${max} items`);
  return value;
}
