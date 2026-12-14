import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fetchSurahDetail, getGlobalAyahNumber } from '../src/services/quranService';
import type { SurahDetail } from '../src/types/quran';

async function localSurah(surah: number): Promise<SurahDetail> {
  return JSON.parse(await readFile(new URL(`../public/data/surahs/${surah}.json`, import.meta.url), 'utf8'));
}

test('global verse numbers agree with all 114 bundled surahs', async () => {
  let count = 0;
  for (let surah = 1; surah <= 114; surah++) {
    for (const ayah of (await localSurah(surah)).ayahs) {
      assert.equal(ayah.g, ++count);
      assert.equal(getGlobalAyahNumber(surah, ayah.n), ayah.g);
    }
  }
  assert.equal(count, 6236);
  assert.equal(getGlobalAyahNumber(1, 8), undefined);
  assert.equal(getGlobalAyahNumber(115, 1), undefined);
});

test('editions are joined by identity, with per-verse fallback and correct basmala handling', async t => {
  const translations = [1, 2, 9].map(async n => [n, await localSurah(n)] as const);
  const surahs = new Map(await Promise.all(translations));
  const prefix = surahs.get(1)!.ayahs[0].ar.trim();
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    const number = Number(url.match(/(?:surahs|surah)\/(\d+)/)?.[1]);
    const local = surahs.get(number)!;
    if (url.startsWith('/data/')) return Response.json(local);

    const edition = (identifier: string) => ({
      number,
      edition: { identifier },
      ayahs: local.ayahs.map(a => ({
        number: a.g,
        numberInSurah: a.n,
        juz: a.j,
        page: a.p,
        text: identifier === 'quran-uthmani'
          ? (number === 2 && a.n === 1 ? `${prefix} ${a.ar}` : a.ar)
          : `fixture ${a.n}`,
      })).reverse(),
    });

    const arabic = edition('quran-uthmani');
    const english = edition('en.pickthall');
    if (number === 2) {
      const duplicated = english.ayahs.find(a => a.numberInSurah === 2)!;
      english.ayahs.push({ ...duplicated });
      english.ayahs = english.ayahs.filter(a => a.numberInSurah !== 3);
      english.ayahs.find(a => a.numberInSurah === 4)!.number = -1;
    }
    const data = number === 9 ? [arabic] : [english, arabic];
    return Response.json({ code: 200, data });
  });

  const first = await fetchSurahDetail(1, 'en.pickthall');
  const second = await fetchSurahDetail(2, 'en.pickthall');
  const ninth = await fetchSurahDetail(9, 'en.pickthall');
  assert.equal(first.ayahs[0].ar, prefix);
  assert.equal(second.ayahs[0].ar, surahs.get(2)!.ayahs[0].ar);
  assert.equal(ninth.ayahs[0].ar, surahs.get(9)!.ayahs[0].ar);
  assert.deepEqual(second.ayahs.slice(0, 5).map(a => a.translation),
    ['fixture 1', undefined, undefined, undefined, 'fixture 5']);
  assert.equal(ninth.ayahs[0].translation, undefined);
  assert.equal((await fetchSurahDetail(2)).ayahs[1].translation, undefined);
});

test('retries a missing translation and caches a complete edition', async t => {
  const local = await localSurah(112);
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url.startsWith('/data/')) return Response.json(local);
    const edition = (identifier: string) => ({
      number: 112,
      edition: { identifier },
      ayahs: local.ayahs.map(ayah => ({
        number: ayah.g, numberInSurah: ayah.n, juz: ayah.j, page: ayah.p,
        text: identifier === 'quran-uthmani' ? ayah.ar : 'published fixture',
      })),
    });
    const arabic = edition('quran-uthmani');
    return Response.json({ data: ++requests === 1 ? [arabic] : [arabic, edition('en.pickthall')] });
  });
  assert.equal((await fetchSurahDetail(112)).ayahs[0].translation, undefined);
  assert.equal((await fetchSurahDetail(112)).ayahs[0].translation, 'published fixture');
  assert.equal((await fetchSurahDetail(112)).ayahs[0].translation, 'published fixture');
  assert.equal(requests, 2);
});
