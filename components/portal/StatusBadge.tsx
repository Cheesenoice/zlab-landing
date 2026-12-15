const labels: Record<string, { label: string; tone: 'positive' | 'attention' | 'quiet' | 'info' | 'alert' }> = {
  ACTIVE: { label: 'Đang hoạt động', tone: 'positive' },
  INACTIVE: { label: 'Ngừng hoạt động', tone: 'quiet' },
  OPEN: { label: 'Đang tuyển sinh', tone: 'positive' },
  ONGOING: { label: 'Đang học', tone: 'info' },
  COMPLETED: { label: 'Đã kết thúc', tone: 'quiet' },
  PRESENT: { label: 'Có mặt', tone: 'positive' },
  ABSENT: { label: 'Vắng', tone: 'alert' },
  LATE: { label: 'Đi muộn', tone: 'attention' },
  EXCUSED: { label: 'Vắng có phép', tone: 'info' },
  DRAFT: { label: 'Bản nháp', tone: 'quiet' },
  PUBLISHED: { label: 'Đã đăng', tone: 'positive' },
  DROPPED: { label: 'Đã rời lớp', tone: 'quiet' },
  ADMIN: { label: 'Quản trị viên', tone: 'info' },
  TEACHER: { label: 'Giáo viên', tone: 'info' },
  STUDENT: { label: 'Học viên', tone: 'positive' },
};

export function StatusBadge({ status, label, tone }: {
  status?: string;
  label?: string;
  tone?: (typeof labels)[string]['tone'];
}) {
  const preset = status ? labels[status] : undefined;
  return <span className="portal-badge" data-tone={tone ?? preset?.tone ?? 'quiet'}>{label ?? preset?.label ?? status}</span>;
}
