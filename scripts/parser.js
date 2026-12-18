/**
 * Parser for all original questions. It preserves the exact source order
 * across question1, question2 and question3, then creates batches of 25.
 */
export class QuestionParser {
  constructor() {
    this.questions = [];
    this.parts = [];
  }

  async loadFile(filePath = './questions.txt') {
    const response = await fetch(filePath, { cache: 'no-cache' });
    if (!response.ok) throw new Error('Не найден файл questions.txt');
    return (await response.text()).replace(/^\uFEFF/, '');
  }

  parseQuestions(content, questionTag = 'all', idPrefix = 'quiz') {
    const wantedTag = String(questionTag).toLowerCase().replace(/[<>]/g, '');
    if (wantedTag !== 'all' && !/^question[123]$/.test(wantedTag)) {
      throw new Error('Допустимы теги all, question1, question2 и question3.');
    }

    const blocks = [...content.matchAll(/<(question[123])>\s*([\s\S]*?)(?=<(?:question[123])>|$)/gi)];
    const parsed = [];

    for (const [sourceIndex, match] of blocks.entries()) {
      if (wantedTag !== 'all' && match[1].toLowerCase() !== wantedTag) continue;
      const block = match[2].trim();
      const firstTag = block.search(/<(?:variantright|variant)>/i);
      const questionText = (firstTag >= 0 ? block.slice(0, firstTag) : block)
        .replace(/\s+/g, ' ').trim();
      const correctMatch = block.match(/<variantright>\s*([^<\r\n]+)/i);
      const correctAnswer = correctMatch?.[1]?.replace(/\s+/g, ' ').trim() || '';
      const alternatives = [...block.matchAll(/<variant>\s*([^<\r\n]+)/gi)]
        .map(item => item[1].replace(/\s+/g, ' ').trim())
        .filter(Boolean);
      const variants = [correctAnswer, ...alternatives];
      const uniqueVariants = [...new Map(variants.map(value => [normalize(value), value])).values()];

      if (!questionText || !correctAnswer || uniqueVariants.length !== 5 || alternatives.length !== 4) continue;

      parsed.push({
        id: idPrefix + '_q' + (sourceIndex + 1),
        sourceNumber: sourceIndex + 1,
        sourceTag: match[1].toLowerCase(),
        text: questionText,
        correctAnswer,
        variants
      });
    }

    this.questions = parsed;
    this.parts = [];
    return parsed;
  }

  organizeParts(batchSize = 25) {
    if (!Number.isInteger(batchSize) || batchSize < 1) {
      throw new RangeError('Размер блока должен быть положительным целым числом.');
    }
    const partCount = Math.ceil(this.questions.length / batchSize);
    this.parts = Array.from({ length: partCount }, (_, index) => {
      const start = index * batchSize;
      const sourceQuestions = this.questions.slice(start, start + batchSize);
      const questions = sourceQuestions.map((question, j) => ({
        ...question,
        id: question.id.replace(/_q\d+$/, '') + '_p' + (index + 1) + '_q' + (j + 1),
        partNumber: index + 1,
        questionNumber: j + 1
      }));
      return {
        partNumber: index + 1,
        startNumber: sourceQuestions[0]?.sourceNumber ?? start + 1,
        endNumber: sourceQuestions.at(-1)?.sourceNumber ?? start + questions.length,
        questions
      };
    });
    return this.parts;
  }

  validateStructure() {
    const errors = [];
    if (!this.questions.length) errors.push('Не найдено ни одного вопроса.');
    this.parts.forEach((part, index) => {
      if (!part.questions.length) errors.push('Пустой блок ' + (index + 1));
      part.questions.forEach((question, questionIndex) => {
        if (!question.text || !question.correctAnswer || question.variants.length !== 5) {
          errors.push('Некорректный вопрос в блоке ' + (index + 1) + ', №' + (questionIndex + 1));
        }
      });
    });
    return { valid: errors.length === 0, errors };
  }

  async initialize(filePath = './questions.txt', questionTag = 'all', idPrefix = 'quiz') {
    const content = await this.loadFile(filePath);
    this.parseQuestions(content, questionTag, idPrefix);
    this.organizeParts(25);
    return {
      parts: this.parts,
      totalQuestions: this.questions.length,
      validation: this.validateStructure()
    };
  }

  getPart(number) {
    if (!Number.isInteger(number) || number < 1 || number > this.parts.length) {
      throw new RangeError('Номер блока должен быть от 1 до ' + this.parts.length);
    }
    return this.parts[number - 1];
  }

  getAllParts() { return this.parts; }
}

function normalize(value) {
  return String(value).normalize('NFKC').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
}
