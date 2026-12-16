export function splitReadingParagraphs(passage: string | null) {
  return (passage ?? '').trim().split(/\r?\n(?:\s*\r?\n)+|\r?\n(?=\s*\[[A-Z]+\])/i).filter(Boolean);
}
