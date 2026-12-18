export interface ZlabBookItem {
  id: string;
  vol: string;
  seriesTitle: string;
  shortTitle: string;
  audienceTag: string;
  stageBg: string;
  coverSrc: string;
  subtitle: string;
  href: string;
}

export const ZLAB_BOOK_SERIES: ZlabBookItem[] = [
  {
    id: 'zlab-reading-vol1',
    vol: 'Vol 01',
    seriesTitle: 'ZLAB IELTS Reading Lab',
    shortTitle: 'IELTS Reading Lab',
    audienceTag: 'THPT · Band 5.5–7.5+',
    stageBg: '#e5dcff',
    coverSrc: '/assets/books/cover-ielts-reading.jpg',
    subtitle: 'Luyện đọc hiểu, highlight dẫn chứng & giải thích chi tiết',
    href: '/tests',
  },
  {
    id: 'zlab-listening-vol2',
    vol: 'Vol 02',
    seriesTitle: 'ZLAB Listening & Focus',
    shortTitle: 'Listening & Focus',
    audienceTag: 'THPT · Luyện nghe chuẩn',
    stageBg: '#cfe0ff',
    coverSrc: '/assets/books/cover-ielts-listening.jpg',
    subtitle: 'Phản xạ nghe học thuật & chiến thuật bắt từ khóa',
    href: '/tests',
  },
  {
    id: 'zlab-cambridge-vol3',
    vol: 'Vol 03',
    seriesTitle: 'ZLAB Cambridge Junior',
    shortTitle: 'Cambridge Junior',
    audienceTag: 'THCS (Cấp 2) · KET / PET',
    stageBg: '#d2f2e8',
    coverSrc: '/assets/books/cover-cambridge-ket.jpg',
    subtitle: 'Bộ đề nền tảng cho học sinh cấp 2 tự tin thi chứng chỉ',
    href: '/tests',
  },
  {
    id: 'zlab-vocab-vol4',
    vol: 'Vol 04',
    seriesTitle: 'ZLAB Vocab & Grammar',
    shortTitle: 'Vocab & Grammar',
    audienceTag: 'Cấp 2 & Cấp 3 · Xây nền',
    stageBg: '#ece2ff',
    coverSrc: '/assets/books/cover-vocab-grammar.jpg',
    subtitle: 'Hệ thống từ vựng học thuật & cấu trúc câu cốt lõi',
    href: '/tests',
  },
];

export function getTestIllustration(index: number, skill?: string | null): string {
  const normalized = (skill ?? '').toUpperCase();
  if (normalized === 'LISTENING' || normalized === 'CAMBRIDGE' || normalized === 'SPEAKING') {
    return '/assets/books/thumb-listening-lab.jpg';
  }
  if (normalized === 'READING') {
    return '/assets/books/thumb-reading-quest.jpg';
  }
  return index % 2 === 0 ? '/assets/books/thumb-reading-quest.jpg' : '/assets/books/thumb-listening-lab.jpg';
}
