// 参加者向け麻雀クイズ。進捗は大会データとは分けて、この端末だけに保存する
import { h } from '../ui.js';
import { QUIZ_CATEGORIES, QUIZ_QUESTIONS } from '../data/quizData.js';

const VERSION = 1;

export const quizProgressKey = (tid, playerId) => `majan-quiz-${VERSION}-${tid}-${playerId}`;

const emptySession = () => ({ index: 0, answers: {} });
const emptyProgress = () => ({ version: VERSION, selectedCategory: null, categories: { rules: emptySession(), waits: emptySession() } });

function loadProgress(ctx, playerId) {
  const tid = ctx.state.t.id;
  const key = quizProgressKey(tid, playerId);
  if (ctx.state.quizProgress?.[key]) return ctx.state.quizProgress[key];
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (!saved || saved.version !== VERSION) return rememberProgress(ctx, key, emptyProgress());
    const progress = emptyProgress();
    progress.selectedCategory = QUIZ_CATEGORIES.some((c) => c.id === saved.selectedCategory) ? saved.selectedCategory : null;
    QUIZ_CATEGORIES.forEach(({ id }) => {
      const session = saved.categories?.[id];
      if (!session) return;
      progress.categories[id].index = Math.max(0, Math.min(Number(session.index) || 0, QUIZ_QUESTIONS[id].length));
      progress.categories[id].answers = session.answers && typeof session.answers === 'object' ? session.answers : {};
    });
    return rememberProgress(ctx, key, progress);
  } catch {
    return rememberProgress(ctx, key, emptyProgress());
  }
}
function rememberProgress(ctx, key, progress) {
  ctx.state.quizProgress ||= {};
  ctx.state.quizProgress[key] = progress;
  return progress;
}

function saveProgress(tid, playerId, progress) {
  try {
    localStorage.setItem(quizProgressKey(tid, playerId), JSON.stringify(progress));
  } catch {
    // 保存できない端末でも、現在表示している問題には回答できる
  }
}

function update(ctx, me, progress) {
  rememberProgress(ctx, quizProgressKey(ctx.state.t.id, me), progress);
  saveProgress(ctx.state.t.id, me, progress);
  ctx.rerender();
}

export function renderQuiz(ctx, me) {
  const progress = loadProgress(ctx, me);
  if (!progress.selectedCategory) return renderCategoryPicker(ctx, me, progress);
  return renderCategory(ctx, me, progress, progress.selectedCategory);
}

function renderCategoryPicker(ctx, me, progress) {
  return h(
    'div',
    { class: 'quiz' },
    h(
      'section',
      { class: 'card quiz-intro' },
      h('span', { class: 'quiz-kicker' }, '対局の合間に腕試し'),
      h('h2', { class: 'quiz-title' }, '麻雀クイズ'),
      h('p', { class: 'muted' }, '大会の成績には影響しません。好きな問題から遊べます。'),
    ),
    h(
      'div',
      { class: 'quiz-categories' },
      QUIZ_CATEGORIES.map((category) => {
        const session = progress.categories[category.id];
        const total = QUIZ_QUESTIONS[category.id].length;
        const answered = Object.keys(session.answers).length;
        const done = session.index >= total;
        return h(
          'button',
          {
            type: 'button',
            class: 'card quiz-category',
            onClick: () => {
              progress.selectedCategory = category.id;
              update(ctx, me, progress);
              window.scrollTo(0, 0);
            },
          },
          h('span', { class: `quiz-category-icon ${category.id}` }, category.id === 'rules' ? '問' : '待'),
          h(
            'span',
            { class: 'quiz-category-copy' },
            h('strong', {}, category.title),
            h('span', { class: 'muted' }, category.description),
            h('span', { class: 'quiz-progress-text' }, done ? `${total}問 完了` : answered ? `${answered}/${total}問 回答済み・続きから` : `${total}問`),
          ),
          h('span', { class: 'quiz-category-arrow', 'aria-hidden': 'true' }, '›'),
        );
      }),
    ),
  );
}
function renderCategory(ctx, me, progress, categoryId) {
  const category = QUIZ_CATEGORIES.find((c) => c.id === categoryId);
  const questions = QUIZ_QUESTIONS[categoryId];
  const session = progress.categories[categoryId];

  if (session.index >= questions.length) return renderResult(ctx, me, progress, category, questions, session);

  const question = questions[session.index];
  const selected = session.answers[question.id] || null;
  const correct = selected === question.answer;

  return h(
    'div',
    { class: 'quiz' },
    h(
      'div',
      { class: 'quiz-head' },
      h(
        'button',
        {
          type: 'button',
          class: 'btn link quiz-back',
          onClick: () => {
            progress.selectedCategory = null;
            update(ctx, me, progress);
          },
        },
        '‹ 種類を選ぶ',
      ),
      h('span', { class: 'muted quiz-count' }, `${session.index + 1} / ${questions.length}`),
    ),
    h('div', { class: 'quiz-meter', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': questions.length, 'aria-valuenow': session.index }, h('span', { style: `width: ${(session.index / questions.length) * 100}%` })),
    h(
      'section',
      { class: 'card quiz-question' },
      h('span', { class: 'badge' }, category.title),
      h('h2', {}, question.question),
      question.hand && renderHand(question.hand),
      h(
        'div',
        { class: 'quiz-options' },
        question.options.map((option, optionIndex) => {
          let kind = '';
          if (selected && option.id === question.answer) kind = 'correct';
          else if (selected && option.id === selected) kind = 'wrong';
          return h(
            'button',
            {
              type: 'button',
              class: `quiz-option ${kind}`,
              disabled: Boolean(selected),
              onClick: () => {
                session.answers[question.id] = option.id;
                update(ctx, me, progress);
              },
            },
            h('span', { class: 'quiz-option-mark' }, String.fromCharCode(65 + optionIndex)),
            h('span', {}, option.label),
            selected && option.id === question.answer && h('span', { class: 'quiz-option-result', 'aria-label': '正解' }, '✓'),
            selected && option.id === selected && option.id !== question.answer && h('span', { class: 'quiz-option-result', 'aria-label': '不正解' }, '×'),
          );
        }),
      ),
    ),
    selected &&
      h(
        'section',
        { class: `card quiz-feedback ${correct ? 'correct' : 'wrong'}`, 'aria-live': 'polite' },
        h('h2', {}, correct ? '正解！' : '不正解'),
        !correct && h('p', { class: 'quiz-answer' }, `正解：${question.options.find((o) => o.id === question.answer)?.label}`),
        h('p', {}, question.explanation),
        h(
          'button',
          {
            type: 'button',
            class: 'btn primary big',
            onClick: () => {
              session.index += 1;
              update(ctx, me, progress);
              window.scrollTo(0, 0);
            },
          },
          session.index + 1 === questions.length ? '結果を見る' : '次の問題へ',
        ),
      ),
  );
}

function renderHand(hand) {
  return h(
    'div',
    { class: 'mahjong-hand', 'aria-label': `手牌：${hand.join('、')}` },
    hand.map((tile) => {
      const suit = tile.at(-1);
      const isHonor = !['萬', '筒', '索'].includes(suit);
      return h('span', { class: `mahjong-tile ${isHonor ? 'honor' : ''}`, 'aria-hidden': 'true' }, isHonor ? tile : [h('strong', {}, tile.slice(0, -1)), h('small', {}, suit)]);
    }),
  );
}

function renderResult(ctx, me, progress, category, questions, session) {
  const score = questions.filter((q) => session.answers[q.id] === q.answer).length;
  return h(
    'div',
    { class: 'quiz' },
    h(
      'section',
      { class: 'card quiz-result center' },
      h('span', { class: 'quiz-kicker' }, `${category.title} 完了`),
      h('h2', {}, 'おつかれさまでした！'),
      h('div', { class: 'quiz-score' }, h('strong', {}, score), h('span', {}, ` / ${questions.length} 問正解`)),
      h('p', { class: 'muted' }, score === questions.length ? '全問正解です！' : score >= questions.length / 2 ? 'いい調子です。解説を思い出してもう一度挑戦してみましょう。' : '解説を確認しながら、少しずつ覚えていきましょう。'),
      h(
        'button',
        {
          type: 'button',
          class: 'btn primary big',
          onClick: () => {
            progress.categories[category.id] = emptySession();
            update(ctx, me, progress);
            window.scrollTo(0, 0);
          },
        },
        'もう一度挑戦',
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn big',
          onClick: () => {
            progress.selectedCategory = null;
            update(ctx, me, progress);
            window.scrollTo(0, 0);
          },
        },
        'ほかの問題を選ぶ',
      ),
    ),
  );
}
