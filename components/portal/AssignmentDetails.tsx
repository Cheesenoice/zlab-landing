import { StatusBadge } from './StatusBadge';
import type { AssignmentSubmission } from '@/lib/types/zlab';

const submissionLabels = {
  MISSING: { label: 'Chưa nộp', tone: 'quiet' },
  SUBMITTED: { label: 'Đã nộp', tone: 'info' },
  LATE: { label: 'Nộp trễ', tone: 'attention' },
  GRADED: { label: 'Đã chấm', tone: 'positive' },
} as const;

export function SubmissionBadge({ status }: { status: AssignmentSubmission['status'] | 'MISSING' }) {
  return <StatusBadge {...submissionLabels[status]} />;
}

export function assignmentDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(value));
}

export function DueBadge({ dueAt }: { dueAt: string | null }) {
  return <StatusBadge label={dueAt ? `Hạn nộp: ${assignmentDate(dueAt)}` : 'Không có hạn nộp'} />;
}

export async function assignmentRequest<T>(url: string, fallback: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { cache: 'no-store', ...options });
  } catch {
    throw new Error(fallback);
  }
  if (response.ok) return response.json() as Promise<T>;
  const messages: Record<number, string> = {
    401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    403: 'Bạn không có quyền thực hiện thao tác này.',
    404: 'Không tìm thấy nội dung yêu cầu.',
    413: 'Tệp vượt quá dung lượng cho phép.',
  };
  throw new Error(messages[response.status] ?? fallback);
}

export function assignmentJson(method: 'POST' | 'PATCH', data: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
}

export async function uploadAssignmentFile(endpoint: string, file: File) {
  const form = new FormData();
  form.set('file', file);
  const { url } = await assignmentRequest<{ url: string }>(
    endpoint, 'Không tải được tệp. Vui lòng kiểm tra định dạng và dung lượng tệp.',
    { method: 'POST', body: form },
  );
  return url;
}
