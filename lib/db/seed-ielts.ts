import type { DatabaseSync } from 'node:sqlite';

type SeedQuestion = { id: string; type: string; text: string; options: string[]; answer: string; accepted?: string[]; explanation: string; section: string };

const readingPassage = `[A] Across many cities, unused rooftops and warehouses are being reconsidered as places to grow food. Vertical farms place crops in stacked trays inside carefully controlled buildings. They can sit close to consumers, reducing the distance that leafy vegetables travel and allowing harvests throughout the year. Advocates say this reliability matters as heat waves and irregular rainfall make outdoor production less predictable.

[B] Most commercial indoor farms use hydroponics, in which roots receive water containing measured nutrients instead of growing in soil. LEDs provide light, while sensors track temperature, humidity and the movement of water. Because the building is sealed, growers can limit many pests and avoid some pesticides. Yet the system depends on skilled staff: a failed pump or an incorrect nutrient mixture can affect several shelves at once.

[C] The main economic challenge is energy. Lighting and climate control operate for long periods, and electricity can account for a large share of operating costs. Some operators place farms near renewable power or use waste heat from nearby buildings. These strategies can improve the balance, but they do not remove the need to compare each crop's price with the cost of producing it indoors.

[D] For this reason, researchers generally describe urban farms as a complement to rural agriculture rather than a replacement. Compact greens and herbs are well suited to stacked production, while grains and other low-value crops require much more space. City farms may also support education and provide fresh produce to nearby neighbourhoods. Their long-term contribution will depend on practical design, reliable energy and careful choices about which crops to grow.`;

const readingQuestions: SeedQuestion[] = [
  { id: 'quiz-ielts-reading-urban-q1', type: 'TFNG', text: 'Vertical farms can provide harvests in every season.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], answer: 'TRUE', explanation: 'Paragraph A says indoor farms allow harvests throughout the year.', section: 'Reading Passage' },
  { id: 'quiz-ielts-reading-urban-q2', type: 'TFNG', text: 'The passage says every indoor farm uses solar panels.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], answer: 'NOT GIVEN', explanation: 'The passage discusses renewable power generally and does not say every farm uses solar panels.', section: 'Reading Passage' },
  { id: 'quiz-ielts-reading-urban-q3', type: 'FILL_BLANK', text: 'In hydroponics, plant roots receive water containing measured ____.', options: [], answer: 'nutrients', accepted: ['nutrients'], explanation: 'Paragraph B describes water containing measured nutrients.', section: 'Reading Passage' },
  { id: 'quiz-ielts-reading-urban-q4', type: 'MCQ', text: 'Which operating cost is identified as the main economic challenge?', options: ['A. Packaging', 'B. Energy', 'C. Transport', 'D. Staff uniforms'], answer: 'B', explanation: 'Paragraph C identifies energy as the main economic challenge.', section: 'Reading Passage' },
  { id: 'quiz-ielts-reading-urban-q5', type: 'MATCHING', text: 'Which paragraph describes the consequences of a pump failure?', options: ['A. Paragraph A', 'B. Paragraph B', 'C. Paragraph C', 'D. Paragraph D'], answer: 'B', explanation: 'Paragraph B explains that a failed pump can affect multiple shelves.', section: 'Reading Passage' },
  { id: 'quiz-ielts-reading-urban-q6', type: 'FILL_BLANK', text: 'The passage presents urban farms as a ____ to rural agriculture.', options: [], answer: 'complement', accepted: ['complement'], explanation: 'Paragraph D calls urban farms a complement to rural agriculture.', section: 'Reading Passage' },
];

const listeningQuestions: SeedQuestion[] = [
  { id: 'quiz-ielts-listening-library-q1', type: 'FILL_BLANK', text: 'The visitor wants to register for a study ____.', options: [], answer: 'hub', accepted: ['hub', 'study hub'], explanation: 'The caller asks to register for the community study hub.', section: 'Section 1' },
  { id: 'quiz-ielts-listening-library-q2', type: 'FILL_BLANK', text: 'The visitor is available on Tuesday and ____.', options: [], answer: 'Thursday', accepted: ['Thursday'], explanation: 'The visitor says Tuesday and Thursday evenings work.', section: 'Section 1' },
  { id: 'quiz-ielts-listening-library-q3', type: 'MCQ', text: 'What should the visitor bring for registration?', options: ['A. A library card', 'B. A photo ID', 'C. A laptop', 'D. A printed timetable'], answer: 'B', explanation: 'The staff member asks the visitor to bring photo identification.', section: 'Section 1' },
  { id: 'quiz-ielts-listening-library-q4', type: 'FILL_BLANK', text: 'The monthly fee is ____ dollars.', options: [], answer: '18', accepted: ['18', 'eighteen'], explanation: 'The staff member states that membership costs eighteen dollars a month.', section: 'Section 1' },
  { id: 'quiz-ielts-listening-library-q5', type: 'MCQ', text: 'Where is the orientation held?', options: ['A. Room 12', 'B. Room 2', 'C. The main hall', 'D. The computer lab'], answer: 'A', explanation: 'The orientation is scheduled in Room 12.', section: 'Section 1' },
];

const listeningScript = `[Staff]: Good afternoon, Riverside Community Study Hub. How can I help you?
[Caller]: Hello, I'd like to register for evening study sessions. I saw the notice at the library.
[Staff]: Certainly. We have spaces on Monday, Tuesday and Thursday. Which days suit you?
[Caller]: Tuesday and Thursday would be ideal. I finish work at six.
[Staff]: The hub opens at six thirty. Please bring a photo ID when you register. You don't need a library card.
[Caller]: Great. Is there a membership fee?
[Staff]: It's eighteen dollars per month, and that includes Wi-Fi and tea. The first orientation is in Room 12, just beside reception.
[Caller]: Perfect. I'll come on Tuesday evening.
[Staff]: We look forward to seeing you.`;

const writingQuestion: SeedQuestion = { id: 'quiz-ielts-writing-tech-q1', type: 'ESSAY', text: 'Write an essay responding to the task prompt.', options: [], answer: '', explanation: 'Address both views and give a clear, supported opinion.', section: 'Task 2' };

export function seedIeltsPractice(db: DatabaseSync): void {
  const now = '2026-12-16T00:00:00.000Z';
  const quizzes = [
    { id: 'quiz-ielts-reading-urban', title: 'IELTS Reading Practice: Urban Vertical Farming', skill: 'READING', minutes: 20, passage: readingPassage, audio: null, prompt: null, minWords: null, sections: [{ id: 'reading-1', label: 'Reading Passage', instructions_md: 'Read the passage and answer all six questions.' }] },
    { id: 'quiz-ielts-listening-library', title: 'IELTS Listening Practice: Community Study Hub', skill: 'LISTENING', minutes: 12, passage: null, audio: null, prompt: null, minWords: null, sections: [{ id: 'listening-1', label: 'Section 1', instructions_md: 'Listen to the conversation and complete each answer.', audio_script: listeningScript }] },
    { id: 'quiz-ielts-writing-tech', title: 'IELTS Writing Task 2: Technology and Society', skill: 'WRITING', minutes: 40, passage: null, audio: null, prompt: 'Some people believe that technology has made communication between people less personal. Others think it has improved the way people stay connected. Discuss both views and give your own opinion.', minWords: 250, sections: [{ id: 'writing-1', label: 'Task 2', instructions_md: 'Write at least 250 words. Support your ideas with reasons and examples.', writing_prompt: 'Some people believe that technology has made communication between people less personal. Others think it has improved the way people stay connected. Discuss both views and give your own opinion.', writing_min_words: 250 }] },
  ];
  const insertQuiz = db.prepare(`INSERT OR IGNORE INTO quizzes
    (id,class_id,title,subject,category,description,duration_minutes,is_sample,is_published,created_by,created_at,
     skill_type,passage_md,audio_url,audio_script,writing_prompt,writing_min_words,sections_json,import_schema_version)
    VALUES (?,NULL,?,'English','IELTS',?, ?,1,1,'usr-admin',?,?,?,?,?,?,?,?, '1')`);
  const insertQuestion = db.prepare(`INSERT OR IGNORE INTO quiz_questions
    (id,quiz_id,order_index,question_text,options_json,correct_option,explanation,points,question_type,section_label,accepted_answers_json)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
  for (const quiz of quizzes) {
    insertQuiz.run(quiz.id, quiz.title, `IELTS ${quiz.skill.toLowerCase()} practice sample.`, quiz.minutes, now,
      quiz.skill, quiz.passage, quiz.audio, quiz.id === 'quiz-ielts-listening-library' ? listeningScript : null,
      quiz.prompt, quiz.minWords, JSON.stringify(quiz.sections));
    const questions = quiz.skill === 'READING' ? readingQuestions : quiz.skill === 'LISTENING' ? listeningQuestions : [writingQuestion];
    questions.forEach((question, index) => insertQuestion.run(question.id, quiz.id, index + 1, question.text,
      JSON.stringify(question.options), question.answer, question.explanation, 1, question.type, question.section,
      question.accepted ? JSON.stringify(question.accepted) : null));
  }
}
