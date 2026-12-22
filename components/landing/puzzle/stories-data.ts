export type StudentStory = { id: string; src: string; name: string; result: string; ratio?: number };

const archive = '/assets/puzzle/achievements/';
const posters: Record<string, { src: string; ratio: number }> = {
  '08-07-04': { src: '/assets/phuc-khang.jpg', ratio: 417 / 590 },
  '08-07-05': { src: archive + 'phuong-uyen-720.jpg', ratio: 3 / 4 },
};
export const stories: StudentStory[] = [
  ['08-07-02', 'Kiều Phụng', 'IELTS 7.0'],
  ['08-07-01', 'Lê Tự Anh Khoa', '10/10 Tiếng Anh · Thi vào lớp 10'],
  ['08-07-05', 'Phương Uyên', 'IELTS 6.0'],
  ['08-07-03', 'Nguyễn Tấn Khoa', '9,75/10 Tiếng Anh · Thi vào lớp 10'],
  ['08-07-04', 'Hồ Ngọc Phúc Khang', '10/10 Tiếng Anh · Thi vào lớp 10'],
  ['08-07-06', 'Phạm Huỳnh Đông', '10/10 Tiếng Anh · Thi vào lớp 10'],
  ['08-08-01', 'Thúy Vy', 'Nhất kỳ thi giữa kỳ · Foundationer'],
  ['08-09-01', 'Trọng Nguyên', 'Nhất kỳ thi giữa kỳ · Heroer'],
  ['03-29-01', 'Tiếng Anh lớp 6', 'Thứ 7 & Chủ nhật · 8–9,5 điểm'],
  ['03-29-02', 'Tiếng Anh lớp 7', 'Thứ 7 & Chủ nhật · 8–9 điểm'],
  ['03-31-01', 'Tiếng Anh lớp 8', 'Thứ 2 & Thứ 4 · 8–9,3 điểm'],
  ['03-31-02', 'Tiếng Anh lớp 8', 'Thứ 3 & Thứ 5 · 8–9,8 điểm'],
  ['03-28-01', 'Tiếng Anh lớp 8', 'Thứ 7 & Chủ nhật · 9,3–10 điểm'],
  ['03-28-02', 'Tiếng Anh lớp 8', 'Thứ 7 & Chủ nhật · 8–9 điểm'],
].map(([file, name, result]) => {
  return {
    id: file,
    src: posters[file]?.src ?? archive + '2026-' + file + '.jpg',
    ratio: posters[file]?.ratio, name, result,
  };
});
