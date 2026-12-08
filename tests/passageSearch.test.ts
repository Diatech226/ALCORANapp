import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { findPassage, type PassageVerse } from '../src/services/passageSearch';

const verses: PassageVerse[] = [1, 2].flatMap(surah => {
  const data = JSON.parse(readFileSync(new URL(`../public/data/surahs/${surah}.json`, import.meta.url), 'utf8'));
  return data.ayahs.map(({ n, ar }: { n: number; ar: string }) => ({ surah, verse: n, arabic: ar }));
});

test('matches an Arabic excerpt without diacritics and preserves the original text', () => {
  const result = findPassage('إهدنا الصراط المستقيم ٦', verses);
  assert.deepEqual(result.verses, [verses.find(row => row.surah === 1 && row.verse === 6)]);
});

test('accepts text across adjacent verses and keeps ambiguous references', () => {
  assert.ok(findPassage('مالك يوم الدين اياك نعبد', verses).verses.some(row => row.surah === 1 && row.verse === 4));
  const phrase = verses.find(row => row.surah === 1 && row.verse === 2)!;
  const duplicated = { ...phrase, surah: 99 };
  assert.deepEqual(findPassage('الحمد لله رب العالمين', [phrase, duplicated]).verses, [phrase, duplicated]);
  assert.deepEqual(findPassage('الله', verses).verses, []);
});

test('suggests a one-letter OCR correction only with enough surrounding words', () => {
  const result = findPassage('الحمد لله رب العالمن', verses);
  assert.equal(result.approximate, true);
  assert.ok(result.verses.some(row => row.surah === 1 && row.verse === 2));
  assert.equal(findPassage('رب العالمن', verses).verses.length, 0);
  assert.equal(findPassage('الحمد لله رب العالمين', verses).approximate, false);
});
