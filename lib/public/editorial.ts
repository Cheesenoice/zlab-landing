export const blogTabs = [
  ['all', 'Tất cả'], ['ielts', 'IELTS'], ['speaking', 'Speaking'],
  ['vocabulary', 'Vocabulary'], ['learning-path', 'Lộ trình học'],
] as const;

export function fold(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}

export function inBlogCategory(category: string, tab: string) {
  const label = fold(category);
  if (tab === 'learning-path') return label.includes('lo trinh');
  return tab === 'all' || label.includes(tab);
}
