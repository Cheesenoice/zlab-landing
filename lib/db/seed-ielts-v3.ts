import type { DatabaseSync } from 'node:sqlite';
import type { LinearExplanationData, PracticeVocabularyItem } from '../types/zlab.ts';

const daviesId = 'quiz-ielts-reading-davies';
const urbanId = 'quiz-ielts-reading-urban';

const paragraphs = [
  'Elin and Nia Davies grew up in a house overlooking the docks of a Welsh port. Their grandfather had made his fortune by importing timber, which arrived in heavy ships from northern Europe. The family owned warehouses beside the harbour, and the sisters remembered watching the cargo being unloaded from the upstairs windows.',
  'The sisters received most of their schooling at home, where a succession of tutors taught them languages, history and music. Their mother preferred quiet lessons to the busy routine at the local academy. The girls nevertheless spent several weeks each summer with cousins whose parents encouraged them to sketch outdoors.',
  'Travelling as young women, Elin and Nia began to visit public galleries without a guide. They recorded their first reactions to paintings in diaries, sometimes disagreeing sharply about the same landscape. These private entries reveal an interest in how an artist used colour rather than in how much a picture was worth.',
  'Once the pair started buying art, they asked dealers to set their advice down in writing. The letters they exchanged with dealers show how carefully they compared prices before buying. Receipts tell later historians what the sisters paid, but only the correspondence explains why a proposed purchase sometimes fell through.',
  'A turning point came on a voyage to Norway. Their visit to Lofoten prompted them to buy paintings of northern coastlines, especially works that captured rapidly changing coastal light. They later passed through Bergen, where they arranged to ship the larger canvases home.',
  'The outbreak of the First World War interrupted their travels. In 1915 the sisters helped turn part of a coastal hotel into a hospital for wounded soldiers. Elin organised supplies while Nia kept the accounts. A separate shelter nearby was set up for families who had lost their homes.',
  'War changed the way they thought about the collection as well. Some paintings were lent to a small exhibition intended to raise money for medical supplies. Attendance was higher than the organisers expected, and the sisters began to consider whether more people could see the works once peace returned.',
  'In the years after the war, they invited local teachers and their pupils to see the collection. Visitors were allowed to spend time in each room and were encouraged to compare pictures instead of listening to a formal lecture. The sisters kept notes on which works attracted the most discussion.',
  'Newspaper profiles often portrayed the pair as remote and difficult to approach. Their acquaintances, however, remembered them as approachable and generous with their time. These accounts describe unhurried conversations in which Elin and Nia listened closely to anyone who wanted to discuss a picture.',
  'By the time parts of the collection entered public galleries, the sisters had become better known for sharing art than for buying it. The surviving records show that this outcome developed slowly. What began with two young travellers recording their own impressions became a way for other people to develop opinions of their own.',
];

const daviesVocabulary: PracticeVocabularyItem[] = [
  { word: 'cargo', pos: 'noun', ipa: '/ˈkɑːɡəʊ/', meaning_vi: 'hàng hóa được vận chuyển', example: 'Workers unloaded the cargo at the harbour.' },
  { word: 'succession', pos: 'noun', ipa: '/səkˈseʃən/', meaning_vi: 'một loạt người hoặc sự việc nối tiếp nhau', example: 'A succession of tutors taught the sisters at home.' },
  { word: 'dealer', pos: 'noun', ipa: '/ˈdiːlə/', meaning_vi: 'người buôn bán, ở đây là người buôn tranh', example: 'The dealer offered advice about the painting.' },
  { word: 'correspondence', pos: 'noun', ipa: '/ˌkɒrəˈspɒndəns/', meaning_vi: 'thư từ trao đổi', example: 'Their correspondence explains why the sale fell through.' },
  { word: 'fall through', pos: 'phrasal verb', ipa: '/fɔːl θruː/', meaning_vi: 'đổ bể, không thành như dự định', example: 'The sale fell through after the price changed.' },
  { word: 'canvas', pos: 'noun', ipa: '/ˈkænvəs/', meaning_vi: 'vải vẽ hoặc bức tranh vẽ trên vải', example: 'The larger canvas was shipped home.' },
  { word: 'portray', pos: 'verb', ipa: '/pɔːˈtreɪ/', meaning_vi: 'khắc họa, mô tả ai đó theo một cách nhất định', example: 'The article portrayed them as reserved.' },
  { word: 'approachable', pos: 'adjective', ipa: '/əˈprəʊtʃəbəl/', meaning_vi: 'dễ gần, dễ bắt chuyện', example: 'The visitors found both sisters approachable.' },
];

const urbanVocabulary: PracticeVocabularyItem[] = [
  { word: 'hydroponics', pos: 'noun', meaning_vi: 'phương pháp trồng cây không cần đất, dùng dung dịch dinh dưỡng' },
  { word: 'nutrient', pos: 'noun', meaning_vi: 'chất dinh dưỡng' },
  { word: 'renewable', pos: 'adjective', meaning_vi: 'có thể tái tạo' },
  { word: 'complement', pos: 'noun', meaning_vi: 'yếu tố bổ trợ' },
];

function linearExplanation(prediction: string, location: string, connection: string, selection: string,
  quote: string, paraphrases: NonNullable<LinearExplanationData['paraphrases']>, distractor: string): LinearExplanationData {
  return {
    steps: [
      { title: 'Step 01: Phân tích câu hỏi và predict', body: prediction },
      { title: 'Step 02: Locate thông tin liên quan', body: location, highlight_quote: quote },
      { title: 'Step 03: Đọc thông tin theo Linearthinking', body: connection },
      { title: 'Step 04: Chọn từ điền vào ô trống', body: selection },
    ],
    paraphrases,
    distractor_note: distractor,
  };
}

const daviesGroups = [
  { title: 'Family and early life', questions: [
    {
      text: 'Their grandfather built his fortune by importing ____.', answer: 'timber', paragraph: 1,
      quote: 'Their grandfather had made his fortune by importing timber',
      prediction: 'Sau “importing” cần một danh từ chỉ mặt hàng ông ngoại nhập khẩu.',
      location: 'Tìm “their grandfather” ở đoạn 1, phần giới thiệu nguồn gốc tài sản của gia đình.',
      connection: 'Cụm “by importing” cho biết cách ông làm giàu. Danh từ ngay sau đó chỉ mặt hàng được nhập.',
      selection: 'Điền “timber”. Từ này đứng sau “importing” trong câu gốc và đáp ứng giới hạn một từ.',
      paraphrases: [{ question_text: 'built his fortune', passage_text: 'had made his fortune' }],
      distractor: '“Ships” là phương tiện chở hàng. “Warehouses” là nơi gia đình chứa hàng.',
    },
    {
      text: 'The sisters received most of their ____ at home.', answer: 'schooling', paragraph: 2,
      quote: 'The sisters received most of their schooling at home',
      prediction: 'Cụm “most of their” cần một danh từ chỉ điều hai chị em được tiếp nhận ở nhà.',
      location: 'Tìm cụm “at home” ở đoạn 2 và đọc câu mô tả việc học của hai chị em.',
      connection: 'Từ “received” dẫn tới “schooling”. Mệnh đề sau giải thích hình thức học qua các gia sư.',
      selection: 'Điền “schooling”, danh từ chỉ việc học của hai chị em.',
      paraphrases: [{ question_text: 'received most of their ____ at home', passage_text: 'received most of their schooling at home' }],
      distractor: '“Tutors” chỉ những người dạy. “Languages” chỉ một trong các môn học.',
    },
  ] },
  { title: 'The sisters as art collectors', questions: [
    {
      text: 'They wrote their first impressions of paintings in their ____.', answer: 'diaries', paragraph: 3,
      quote: 'They recorded their first reactions to paintings in diaries',
      prediction: 'Sau “in their” cần một danh từ chỉ nơi họ ghi lại cảm nhận.',
      location: 'Đọc đoạn 3 về những lần hai chị em tự đi xem tranh ở các phòng trưng bày.',
      connection: '“First reactions” tương ứng với “first impressions”. Cụm “in diaries” cho biết họ ghi lại cảm nhận ở đâu.',
      selection: 'Điền “diaries”, giữ nguyên dạng số nhiều trong bài đọc.',
      paraphrases: [{ question_text: 'wrote their first impressions', passage_text: 'recorded their first reactions' }],
      distractor: '“Galleries” là nơi hai chị em xem tranh. Nhật ký là nơi họ ghi chép.',
    },
    {
      text: 'Their ____ with art dealers reveal how they compared prices.', answer: 'letters', paragraph: 4,
      quote: 'The letters they exchanged with dealers show how carefully they compared prices before buying.',
      prediction: 'Động từ “reveal” gợi ý một danh từ số nhiều chỉ tài liệu trao đổi với người bán tranh.',
      location: 'Tìm “dealers” và “compared prices” ở đoạn 4.',
      connection: 'Chủ ngữ của “show” là “the letters”. Phần sau liên kết trực tiếp các lá thư với việc so sánh giá.',
      selection: 'Điền “letters”. Đây là danh từ số nhiều đứng làm chủ ngữ trong câu dẫn chứng.',
      paraphrases: [{ question_text: 'with art dealers reveal', passage_text: 'exchanged with dealers show' }],
      distractor: '“Receipts” cho biết số tiền đã trả. Chi tiết về cách cân nhắc giá nằm trong các lá thư.',
    },
    {
      text: 'A trip to ____ inspired them to buy paintings of northern coastlines.', answer: 'Lofoten', paragraph: 5,
      quote: 'Their visit to Lofoten prompted them to buy paintings of northern coastlines',
      prediction: 'Sau “a trip to” cần một địa danh.',
      location: 'Đọc đoạn 5 về chuyến đi Na Uy và tìm cụm “northern coastlines”.',
      connection: 'Chủ ngữ “their visit to Lofoten” đứng trước “prompted”, cho biết chuyến thăm nào dẫn đến việc mua tranh.',
      selection: 'Điền “Lofoten”, tên địa điểm nêu ngay trước quan hệ nguyên nhân và kết quả.',
      paraphrases: [{ question_text: 'a trip to … inspired them', passage_text: 'their visit to … prompted them' }],
      distractor: 'Bergen là nơi họ thu xếp chuyển tranh về. Chi tiết này xuất hiện sau quyết định mua tranh.',
    },
  ] },
  { title: 'Impact of First World War', questions: [
    {
      text: 'Part of a coastal hotel became a ____ for wounded soldiers.', answer: 'hospital', paragraph: 6,
      quote: 'turn part of a coastal hotel into a hospital for wounded soldiers',
      prediction: 'Sau “a” cần một danh từ số ít chỉ nơi phục vụ binh sĩ bị thương.',
      location: 'Đọc đoạn 6, tìm cụm “coastal hotel” và đối chiếu đối tượng “wounded soldiers”.',
      connection: 'Cấu trúc “turn A into B” cho biết công dụng mới của khách sạn. Ở đây B là nơi chăm sóc binh sĩ bị thương.',
      selection: 'Điền “hospital”, từ đứng sau “into a” trong câu dẫn chứng.',
      paraphrases: [{ question_text: 'part of a coastal hotel became', passage_text: 'turn part of a coastal hotel into' }],
      distractor: '“Shelter” là một cơ sở riêng dành cho các gia đình mất nhà.',
    },
  ] },
  { title: 'How the sisters were viewed', questions: [
    {
      text: 'Their ____ described the sisters as easy to talk to.', answer: 'acquaintances', paragraph: 9,
      quote: 'Their acquaintances, however, remembered them as approachable and generous with their time.',
      prediction: 'Sau “their” cần một danh từ chỉ những người đưa ra nhận xét.',
      location: 'Tìm đoạn 9, nơi bài đọc đối chiếu chân dung trên báo với ký ức của những người từng gặp hai chị em.',
      connection: '“Approachable” diễn đạt ý “easy to talk to”. Chủ ngữ của “remembered” là nhóm người có nhận xét này.',
      selection: 'Điền “acquaintances”, giữ nguyên dạng số nhiều trong bài đọc.',
      paraphrases: [{ question_text: 'described the sisters as easy to talk to', passage_text: 'remembered them as approachable' }],
      distractor: 'Các bài báo cho rằng hai chị em khó gần. Từ “however” báo hiệu ý kiến khác ở câu kế tiếp.',
    },
  ] },
];

const urbanEvidence = [
  { paragraph: 1, quote: 'allowing harvests throughout the year', prediction: 'Đối chiếu tần suất thu hoạch.', location: 'Tìm câu nói về lợi ích của vị trí và môi trường canh tác trong đoạn A.', connection: '“Throughout the year” bao gồm mọi mùa.', selection: 'Chọn TRUE.', paraphrase: 'in every season', distractor: 'Đoạn A cũng nói đến thời tiết, nhưng theo mạch giải thích lợi ích của việc trồng trong nhà.' },
  { paragraph: 3, quote: 'Some operators place farms near renewable power or use waste heat from nearby buildings.', prediction: 'Kiểm tra cả phạm vi “every” và nguồn điện “solar panels”.', location: 'Đọc đoạn C về năng lượng.', connection: 'Câu dẫn chỉ nêu một số đơn vị dùng nguồn năng lượng tái tạo hoặc nhiệt thừa. Bài không xác định họ dùng pin mặt trời.', selection: 'Chọn NOT GIVEN.', paraphrase: 'uses solar panels', distractor: 'Năng lượng tái tạo có nhiều nguồn. Việc nhắc đến năng lượng tái tạo chưa đủ để kết luận về pin mặt trời.' },
  { paragraph: 2, quote: 'roots receive water containing measured nutrients', prediction: 'Tìm danh từ chỉ chất có trong nước.', location: 'Đọc định nghĩa về thủy canh ở đoạn B.', connection: '“Measured” bổ nghĩa cho danh từ ở ngay sau nó.', selection: 'Điền “nutrients”.', paraphrase: 'water containing measured ____', distractor: '“Soil” thuộc phần đối chiếu với cách trồng cây trong đất.' },
  { paragraph: 3, quote: 'The main economic challenge is energy.', prediction: 'Tìm loại chi phí được coi là thách thức chính.', location: 'Đọc câu mở đầu đoạn C.', connection: 'Động từ “is” nối “main economic challenge” với “energy”.', selection: 'Chọn B, “Energy”.', paraphrase: 'which operating cost is identified', distractor: 'Đoạn A có đề cập vận chuyển. Đoạn C mới xác định thách thức chính về chi phí.' },
  { paragraph: 2, quote: 'a failed pump or an incorrect nutrient mixture can affect several shelves at once', prediction: 'Tìm đoạn nói về hậu quả khi máy bơm hỏng.', location: 'Tìm cụm “failed pump” ở cuối đoạn B.', connection: 'Cụm “affect several shelves at once” mô tả hậu quả trực tiếp.', selection: 'Chọn đoạn B.', paraphrase: 'the consequences of a pump failure', distractor: 'Đoạn C nói về chi phí vận hành. Chi tiết sự cố máy bơm nằm trong đoạn mô tả hệ thống.' },
  { paragraph: 4, quote: 'a complement to rural agriculture rather than a replacement', prediction: 'Tìm danh từ chỉ quan hệ giữa hai hình thức canh tác.', location: 'Đọc câu mở đầu đoạn D.', connection: 'Tác giả đặt “complement” và “replacement” trong thế đối chiếu để làm rõ vai trò bổ trợ.', selection: 'Điền “complement”.', paraphrase: 'a ____ to rural agriculture', distractor: '“Replacement” là khả năng mà câu dẫn loại trừ.' },
];

export function seedIeltsV3(db: DatabaseSync): void {
  const passage = paragraphs.map((paragraph, index) => `[${String.fromCharCode(65 + index)}] ${paragraph}`).join('\n\n');
  let questionNumber = 0;
  const questions = daviesGroups.flatMap(({ title, questions }) => questions.map((question) => ({
    ...question, title, order: ++questionNumber,
  })));
  const noteTemplate = daviesGroups.map(({ title }) => [
    `## ${title}`,
    ...questions.filter((question) => question.title === title).map(({ text, order }) => `- ${text.replace('____', `{{${order}}}`)}`),
  ].join('\n')).join('\n\n');
  const result = db.prepare(`INSERT OR IGNORE INTO quizzes
    (id, title, subject, category, description, duration_minutes, is_sample, is_published, created_by, created_at,
     skill_type, passage_md, sections_json, import_schema_version, test_code, difficulty_label, note_template_md, vocabulary_json)
    VALUES (?, 'The Davies sisters', 'English', 'IELTS', ?, 20, 1, 1, 'usr-admin', ?, 'READING', ?, ?, '2',
      '21 - Reading Test 1', 'Band 6.5–8.0', ?, ?)`).run(daviesId,
    'Đọc bài và điền một từ trong bài đọc vào mỗi chỗ trống.', new Date().toISOString(), passage,
    JSON.stringify(daviesGroups.map(({ title }, index) => ({ id: `davies-section-${index + 1}`, label: title }))),
    noteTemplate, JSON.stringify(daviesVocabulary));

  if (result.changes) {
    const insertQuestion = db.prepare(`INSERT INTO quiz_questions
      (id, quiz_id, order_index, question_text, options_json, correct_option, explanation, points, question_type,
       section_label, accepted_answers_json, evidence_id, evidence_paragraph, evidence_quote, explanation_steps_json)
      VALUES (?, ?, ?, ?, '[]', ?, ?, 1, 'NOTE_COMPLETION', ?, ?, ?, ?, ?, ?)`);
    for (const question of questions) {
      insertQuestion.run(`${daviesId}-q${question.order}`, daviesId, question.order, question.text,
        question.answer, question.selection, question.title, JSON.stringify([question.answer]), `location-${question.order}`,
        question.paragraph, question.quote, JSON.stringify(linearExplanation(question.prediction, question.location,
          question.connection, question.selection, question.quote, question.paraphrases, question.distractor)));
    }
  }

  db.prepare(`UPDATE quizzes SET test_code = '20 - Reading Test 2', difficulty_label = 'Band 6.0–7.5',
    vocabulary_json = ? WHERE id = ?`).run(JSON.stringify(urbanVocabulary), urbanId);
  const updateUrban = db.prepare(`UPDATE quiz_questions SET evidence_id = ?, evidence_paragraph = ?, evidence_quote = ?,
    explanation_steps_json = ? WHERE id = ? AND quiz_id = ?`);
  const urban = db.prepare('SELECT passage_md FROM quizzes WHERE id = ?').get(urbanId);
  if (typeof urban?.passage_md !== 'string') return;
  const urbanParagraphs = urban.passage_md.split(/\n\s*\n/);
  urbanEvidence.forEach((item, index) => {
    if (!urbanParagraphs[item.paragraph - 1]?.includes(item.quote)) return;
    const explanation = linearExplanation(item.prediction, item.location, item.connection, item.selection, item.quote,
      [{ question_text: item.paraphrase, passage_text: item.quote }], item.distractor);
    explanation.steps[3].title = 'Bước 04: Chọn đáp án';
    updateUrban.run(`location-${index + 1}`, item.paragraph, item.quote, JSON.stringify(explanation),
      `${urbanId}-q${index + 1}`, urbanId);
  });
}
