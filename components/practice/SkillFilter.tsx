'use client';

import { Search } from 'lucide-react';
import { fold } from '@/lib/public/editorial';
import { useState, type ReactNode } from 'react';
import type { PracticeSkillType } from '@/lib/types/zlab';

export const skillLabels: Record<PracticeSkillType, string> = {
  READING: 'IELTS Reading', LISTENING: 'IELTS Listening', WRITING: 'IELTS Writing', GENERAL: 'Tổng hợp',
};
export type SkillFilterValue = PracticeSkillType | '';
export const skillFilters = [
  ['', 'Tất cả'], ['READING', 'Reading'], ['LISTENING', 'Listening'], ['WRITING', 'Writing'], ['GENERAL', 'Tổng hợp'],
] as const;

export function SkillBadge({ skill }: { skill: PracticeSkillType }) {
  return <span className="practice-badge" data-skill={skill}>{skillLabels[skill] ?? skillLabels.GENERAL}</span>;
}

export function SkillFilter({ value, onChange }: { value: SkillFilterValue; onChange: (value: SkillFilterValue) => void }) {
  return <nav className="practice-filters" aria-label="Lọc theo kỹ năng">
    {skillFilters.map(([key, label]) => <button key={key} type="button" className="practice-button"
      aria-pressed={value === key} onClick={() => onChange(key)}>{label}</button>)}
  </nav>;
}

export function FilteredTestCards({ entries, empty }: {
  entries: { id: string; skill: PracticeSkillType; searchText: string; card: ReactNode }[]; empty: ReactNode;
}) {
  const [filter, setFilter] = useState<SkillFilterValue>('');
  const [search, setSearch] = useState('');
  const terms = fold(search.trim()).split(/\s+/);
  const visible = entries.filter((entry) => (!filter || (entry.skill ?? 'GENERAL') === filter)
    && terms.every((term) => fold(entry.searchText).includes(term)));
  return <>
    <label className="practice-search practice-library-search"><Search size={19} aria-hidden="true" />
      <input className="practice-input" type="search" aria-label="Tìm đề thi" placeholder="Tìm theo tên đề, mã đề hoặc độ khó…"
        value={search} onChange={(event) => setSearch(event.target.value)} />
    </label>
    <SkillFilter value={filter} onChange={setFilter} />
    {visible.length ? <div className="portal-test-grid">{visible.map((entry) =>
      <article className="portal-card portal-test-card" key={entry.id}>{entry.card}</article>)}</div>
      : <p role="status" className="portal-muted">{search.trim() ? 'Không tìm thấy đề phù hợp.' : empty}</p>}
  </>;
}
