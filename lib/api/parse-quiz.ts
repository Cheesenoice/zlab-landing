import { optionKey } from './quizzes';

type Draft = {
  question_text: string;
  options: string[];
  correct_option: string;
  explanation: string;
  points: number;
  answer_source: 'marked' | 'guessed' | 'passage';
};

function parseBlock(block: string): Draft | null {
  const answer = /(?:^|\s)(?:đáp\s*án(?:\s*đúng)?|correct\s+answer|answer(?:\s+key)?|key)\s*[:：-]\s*(?:\(\s*)?([A-H])\b/i.exec(block);
  const explanation = /(?:^|\s)(?:giải\s*thích|explanation|rationale)\s*[:：-]\s*/i.exec(block);
  const end = Math.min(answer?.index ?? block.length, explanation?.index ?? block.length);
  const main = block.slice(0, end);
  const markers = Array.from(main.matchAll(/(?:^|\s)([A-H])[.)：:]\s*(?=\S)/gim));
  // Only accept consecutive labels starting from A, to avoid splitting initials in the prompt.
  const first = markers.findIndex((marker) => marker[1].toUpperCase() === 'A');
  if (first < 0) return null;
  const choices = markers.slice(first);
  if (choices.length < 2 || choices.some((marker, index) => marker[1].toUpperCase() !== optionKey(index))) return null;

  const startOfChoice = (marker: RegExpMatchArray) => marker.index ?? 0;
  const prompt = main.slice(0, startOfChoice(choices[0])).trim();
  const options = choices.map((marker, index) => main.slice(
    startOfChoice(marker) + marker[0].length,
    index + 1 < choices.length ? startOfChoice(choices[index + 1]) : main.length,
  ).trim());
  if (!prompt || options.some((option) => !option)) return null;

  const marked = answer?.[1].toUpperCase();
  const markedIndex = options.findIndex((_, index) => optionKey(index) === marked);
  const explicitNote = explanation && block.slice(explanation.index + explanation[0].length).trim();
  const note = explicitNote ? explicitNote.split(/\n\s*(?:đáp\s*án|answer)\s*:/i)[0].trim() : '';
  // A missing answer has no ground truth. Give the editor a draft they must check.
  const guess = options.findIndex((option) => /[✓✔]|\(correct\)|\(đúng\)/i.test(option));
  const index = markedIndex >= 0 ? markedIndex : Math.max(guess, 0);
  const answerSource = markedIndex >= 0 || guess >= 0 ? 'marked' : 'guessed';

  return {
    question_text: prompt,
    options: options.map((option, i) => `${optionKey(i)}. ${option.replace(/\s*(?:[✓✔]|\(correct\)|\(đúng\))/gi, '').trim() || option}`),
    correct_option: optionKey(index),
    explanation: note || (answerSource === 'marked'
      ? `Đáp án ${optionKey(index)} được đánh dấu trong văn bản nguồn.`
      : 'Văn bản thiếu đáp án hợp lệ. Đây là đáp án tạm để giáo viên kiểm tra.'),
    points: 1,
    answer_source: answerSource,
  };
}

const commonWords = ['learning', 'research', 'community', 'environment', 'develop', 'practice', 'experience'];
const stopWords = new Set(['which', 'where', 'these', 'those', 'about', 'their', 'would', 'could', 'there', 'because', 'should']);
const words = (passage: string) => (passage.match(/[A-Za-z]{5,}/g) ?? []).filter((word) => !stopWords.has(word.toLowerCase()));

function fromPassage(passage: string): Draft[] {
  const sentences = passage.match(/[^.!?\n]+(?:[.!?]+|$)/g) ?? [passage];
  const candidates = Array.from(new Set([...words(passage).map((word) => word.toLowerCase()), ...commonWords]));
  const drafts: Draft[] = [];
  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (sentence.length > 1400) continue;
    const target = words(sentence).sort((a, b) => b.length - a.length)[0];
    if (!target) continue;
    const distractors = candidates.filter((word) => word !== target.toLowerCase()
      && !word.startsWith(target.toLowerCase()) && !target.toLowerCase().startsWith(word))
      .sort((a, b) => Math.abs(a.length - target.length) - Math.abs(b.length - target.length)).slice(0, 3);
    if (distractors.length < 3) continue;
    const answerIndex = (drafts.length + 1) % 4;
    distractors.splice(answerIndex, 0, target);
    drafts.push({
      question_text: `Complete the sentence from the passage: ${sentence.replace(new RegExp(`\\b${target}\\b`), '_____')}`,
      options: distractors.map((option, i) => `${optionKey(i)}. ${option}`),
      correct_option: optionKey(answerIndex),
      explanation: `The source sentence uses “${target}”: ${sentence}`,
      points: 1,
      answer_source: 'passage',
    });
    if (drafts.length === 8) break;
  }
  return drafts;
}

export function parseQuizText(raw: string) {
  const normalized = raw.replace(/\r\n?/g, '\n');
  const numbered = normalized.split(/(?:^|\n)\s*(?:(?:question|câu(?:\s+hỏi)?)\s*)?\d{1,3}[.):]\s*/i)
    .map((block) => block.trim()).filter(Boolean);
  const blocks = numbered.length > 1 || numbered[0] !== normalized
    ? numbered
    : normalized.split(/\n\s*\n(?=\s*[^\n]+\n\s*A[.)])/i);
  const parsed = blocks.map(parseBlock).filter((draft): draft is Draft => draft !== null).slice(0, 100);
  const mode = parsed.length ? 'multiple_choice' : 'passage';
  const questions = (parsed.length ? parsed : fromPassage(normalized)).map((draft, index) => ({
    ...draft,
    order_index: index + 1,
  }));
  const warnings: string[] = [];
  if (questions.some((question) => question.answer_source === 'guessed')) {
    warnings.push('Review the guessed answers before publishing.');
  }
  if (parsed.length && parsed.length < blocks.length) warnings.push('Some text blocks did not contain a complete question.');
  return { mode, questions, warnings };
}
