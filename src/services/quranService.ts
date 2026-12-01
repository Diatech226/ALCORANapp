import { RECITERS, SURAHS_INDEX } from '../data/surahsIndex';
import { Ayah, SurahDetail, TranslationEdition } from '../types/quran';

const ALQURAN_CLOUD_BASE = 'https://api.alquran.cloud/v1';
const BISMILLAH_PREFIX = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

const arabicEdition = 'quran-uthmani';
const frenchEdition = 'fr.hamidullah';
export const TRANSLATORS: Record<TranslationEdition, string> = {
  'fr.hamidullah': 'Muhammad Hamidullah',
  'en.pickthall': 'Mohammed Marmaduke William Pickthall',
};

const surahCache = new Map<string, Promise<SurahDetail>>();
const offsets = SURAHS_INDEX.map((_, index) =>
  SURAHS_INDEX.slice(0, index).reduce((sum, surah) => sum + surah.ayahCount, 0)
);

export function getGlobalAyahNumber(surah: number, verse: number): number | undefined {
  const summary = SURAHS_INDEX[surah - 1];
  if (!summary || !Number.isInteger(verse) || verse < 1 || verse > summary.ayahCount) return;
  return offsets[surah - 1] + verse;
}

interface AlQuranCloudEditionResponse {
  code: number;
  data: Array<{
    number: number;
    name: string;
    englishName: string;
    revelationType: 'Meccan' | 'Medinan';
    edition: { identifier: string };
    ayahs: Array<{
      number: number;
      numberInSurah: number;
      juz: number;
      page: number;
      text: string;
    }>;
  }>;
}

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

export function getAudioUrls(
  reciterId: string,
  surahNumber: number,
  ayahNumber: number,
  globalAyahNumber: number
): { primary: string; fallback: string } {
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];
  return {
    primary: `https://cdn.islamic.network/quran/audio/${reciter.bitrate}/${reciter.id}/${globalAyahNumber}.mp3`,
    fallback: `https://everyayah.com/data/${reciter.everyAyahFolder}/${pad3(surahNumber)}${pad3(ayahNumber)}.mp3`,
  };
}

type EditionResponse = AlQuranCloudEditionResponse['data'][number];

function indexedVerses(surah: number, edition?: EditionResponse) {
  const verses = new Map<number, EditionResponse['ayahs'][number]>();
  const seen = new Set<number>();
  for (const verse of Array.isArray(edition?.ayahs) ? edition.ayahs : []) {
    if (!verse) continue;
    const n = verse.numberInSurah;
    if (seen.has(n)) {
      verses.delete(n);
      continue;
    }
    seen.add(n);
    if (getGlobalAyahNumber(surah, n) === verse.number && typeof verse.text === 'string' && verse.text.trim()) {
      verses.set(n, verse);
    }
  }
  return verses;
}

async function fetchEditions(surah: number, selected: TranslationEdition) {
  const ids = [...new Set([arabicEdition, frenchEdition, selected])];
  const response = await fetch(`${ALQURAN_CLOUD_BASE}/surah/${surah}/editions/${ids.join(',')}`, {
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const payload = await response.json() as AlQuranCloudEditionResponse;
  const find = (id: string) => {
    const matching = Array.isArray(payload.data)
      ? payload.data.filter(edition => edition?.number === surah && edition.edition?.identifier === id)
      : [];
    return indexedVerses(surah, matching.length === 1 ? matching[0] : undefined);
  };
  return { arabic: find(arabicEdition), french: find(frenchEdition), selected: find(selected) };
}

function stripBasmala(text: string, surah: number, verse: number) {
  const clean = text.replace(/^\uFEFF/, '').trim();
  return verse === 1 && surah !== 1 && surah !== 9 && clean.startsWith(BISMILLAH_PREFIX)
    ? clean.slice(BISMILLAH_PREFIX.length).trim()
    : clean;
}

async function fetchDetail(surah: number, selected: TranslationEdition): Promise<SurahDetail> {
  const localRequest = fetch(`/data/surahs/${surah}.json`).then(async response => {
    if (!response.ok) return undefined;
    const local = await response.json() as SurahDetail;
    return local.number === surah && Array.isArray(local.ayahs) ? local : undefined;
  }).catch(() => undefined);
  const [local, remote] = await Promise.all([localRequest, fetchEditions(surah, selected).catch(() => undefined)]);
  const summary = SURAHS_INDEX[surah - 1];
  const localRows = new Map<number, Ayah>();
  const seen = new Set<number>();
  for (const row of local?.ayahs ?? []) {
    if (!row) continue;
    if (seen.has(row.n)) localRows.delete(row.n);
    else if (row.g === getGlobalAyahNumber(surah, row.n) && typeof row.ar === 'string' && row.ar.trim()) {
      localRows.set(row.n, row);
    }
    seen.add(row.n);
  }
  const ayahs = Array.from({ length: summary.ayahCount }, (_, index): Ayah => {
    const n = index + 1;
    const localRow = localRows.get(n);
    const arabic = remote?.arabic.get(n);
    const text = arabic?.text ?? localRow?.ar;
    if (!text) throw new Error('surahUnavailable');
    const fr = remote?.french.get(n)?.text ?? localRow?.fr ?? '';
    return {
      n, g: getGlobalAyahNumber(surah, n)!,
      j: arabic?.juz ?? localRow?.j ?? summary.juz,
      p: arabic?.page ?? localRow?.p ?? 0,
      ar: stripBasmala(text, surah, n),
      fr,
      translation: selected === frenchEdition ? fr : remote?.selected.get(n)?.text,
    };
  });
  return {
    number: surah,
    name: local?.name ?? summary.arabicName,
    englishName: local?.englishName ?? summary.transliteration,
    revelationType: summary.revelation === 'Mecquoise' ? 'Meccan' : 'Medinan',
    ayahs,
    source: remote?.arabic.size ? 'alquran-cloud' : 'local-cache',
  };
}

export function fetchSurahDetail(surahNumber: number, selected: TranslationEdition = frenchEdition): Promise<SurahDetail> {
  const surah = Number.isFinite(surahNumber) ? Math.max(1, Math.min(114, Math.floor(surahNumber))) : 1;
  const key = `${surah}:${selected}`;
  const cached = surahCache.get(key);
  if (cached) return cached;
  const request = fetchDetail(surah, selected).then(detail => {
    if (detail.source === 'local-cache' || (selected !== frenchEdition && detail.ayahs.some(ayah => !ayah.translation))) {
      surahCache.delete(key);
    }
    return detail;
  }, error => {
    surahCache.delete(key);
    throw error;
  });
  surahCache.set(key, request);
  return request;
}
