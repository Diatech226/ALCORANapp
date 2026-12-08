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
  assert.deepEqual(result, [verses.find(row => row.surah === 1 && row.verse === 6)]);
});

test('accepts text across adjacent verses and keeps ambiguous references', () => {
  assert.ok(findPassage('مالك يوم الدين اياك نعبد', verses).some(row => row.surah === 1 && row.verse === 4));
  const phrase = verses.find(row => row.surah === 1 && row.verse === 2)!;
  const duplicated = { ...phrase, surah: 99 };
  assert.deepEqual(findPassage('الحمد لله رب العالمين', [phrase, duplicated]), [phrase, duplicated]);
  assert.deepEqual(findPassage('الله', verses), []);
});
