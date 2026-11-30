import test from 'node:test';
import assert from 'node:assert/strict';
import { QUIZ_QUESTIONS } from '../public/js/data/quizData.js';

const SUITS = ['萬', '筒', '索'];
const HONORS = ['東', '南', '西', '北', '白', '發', '中'];
const ALL_TILES = [...SUITS.flatMap((suit) => Array.from({ length: 9 }, (_, i) => `${i + 1}${suit}`)), ...HONORS];

function tileIndex(tile) {
  const suit = tile.at(-1);
  const suitIndex = SUITS.indexOf(suit);
  if (suitIndex >= 0) return suitIndex * 9 + Number(tile.slice(0, -1)) - 1;
  return 27 + HONORS.indexOf(tile);
}

function canMakeMelds(counts, melds = 0) {
  if (melds === 4) return counts.every((count) => count === 0);
  const first = counts.findIndex(Boolean);
  if (first < 0) return false;

  if (counts[first] >= 3) {
    const next = [...counts];
    next[first] -= 3;
    if (canMakeMelds(next, melds + 1)) return true;
  }

  if (first < 27 && first % 9 <= 6 && counts[first + 1] && counts[first + 2]) {
    const next = [...counts];
    next[first] -= 1;
    next[first + 1] -= 1;
    next[first + 2] -= 1;
    if (canMakeMelds(next, melds + 1)) return true;
  }
  return false;
}

function isWinningHand(counts) {
  return counts.some((count, pair) => {
    if (count < 2) return false;
    const rest = [...counts];
    rest[pair] -= 2;
    return canMakeMelds(rest);
  });
}

function waitsOf(hand) {
  const counts = Array(34).fill(0);
  hand.forEach((tile) => {
    counts[tileIndex(tile)] += 1;
  });
  return ALL_TILES.filter((tile, i) => {
    if (counts[i] >= 4) return false;
    const completed = [...counts];
    completed[i] += 1;
    return isWinningHand(completed);
  });
}

test('クイズは2種類に10問ずつ、合計20問ある', () => {
  assert.equal(QUIZ_QUESTIONS.rules.length, 10);
  assert.equal(QUIZ_QUESTIONS.waits.length, 10);
  assert.equal(Object.values(QUIZ_QUESTIONS).flat().length, 20);
});

test('問題IDと選択肢が正しく設定されている', () => {
  const questions = Object.values(QUIZ_QUESTIONS).flat();
  assert.equal(new Set(questions.map((question) => question.id)).size, questions.length);
  questions.forEach((question) => {
    assert.equal(question.options.length, 4, question.id);
    assert.ok(question.options.some((option) => option.id === question.answer), question.id);
  });
});

test('待ち牌問題の全候補がデータの正解と一致する', () => {
  QUIZ_QUESTIONS.waits.forEach((question) => {
    assert.equal(question.hand.length, 13, question.id);
    assert.deepEqual(waitsOf(question.hand), question.winningTiles, question.id);
  });
});
