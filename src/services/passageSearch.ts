export interface PassageVerse {
  surah: number;
  verse: number;
  arabic: string;
}

function normalizeArabic(text: string, expandDaggerAlif = true): string {
  return text.normalize('NFKC')
    .replace(/\u0670/g, expandDaggerAlif ? 'ا' : '')
    .replace(/[\p{M}\u0640\p{Cf}]/gu, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{Script=Arabic}\s]|\p{N}/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function findPassage(text: string, verses: PassageVerse[]): { verses: PassageVerse[]; approximate: boolean } {
  const words = normalizeArabic(text).split(' ').filter(Boolean);
  if (words.length < 2 || words.join('').length < 5) return { verses: [], approximate: false };
  const query = ` ${words.join(' ')} `;
  const standard = verses.map(row => normalizeArabic(row.arabic));
  const unexpanded = verses.map(row => normalizeArabic(row.arabic, false));
  const exact = verses.filter((row, index) => {
    const next = verses[index + 1];
    const adjacent = next?.surah === row.surah && next.verse === row.verse + 1;
    return [standard, unexpanded].some(normalized => {
      const current = ` ${normalized[index]} `;
      if (current.includes(query)) return true;
      if (!adjacent) return false;
      const following = ` ${normalized[index + 1]} `;
      return !following.includes(query) && `${current}${following.slice(1)}`.includes(query);
    });
  });
  if (exact.length || words.length < 3) return { verses: exact, approximate: false };

  const suggestions = verses.filter((_, index) => [standard[index], unexpanded[index]].some(variant => {
    const candidate = variant.split(' ');
    for (let offset = 0; offset <= candidate.length - words.length; offset++) {
      let mismatch = -1;
      for (let word = 0; word < words.length; word++) {
        if (words[word] === candidate[offset + word]) continue;
        if (mismatch >= 0) { mismatch = -2; break; }
        mismatch = word;
      }
      if (mismatch >= 0 && oneLetterApart(words[mismatch], candidate[offset + mismatch])) return true;
    }
    return false;
  }));
  return { verses: suggestions, approximate: suggestions.length > 0 };
}

function oneLetterApart(first: string, second: string): boolean {
  if (Math.min(first.length, second.length) < 3 || Math.abs(first.length - second.length) > 1) return false;
  const [shorter, longer] = first.length <= second.length ? [first, second] : [second, first];
  let index = 0;
  while (index < shorter.length && shorter[index] === longer[index]) index++;
  return shorter.length === longer.length
    ? shorter.slice(index + 1) === longer.slice(index + 1)
    : shorter.slice(index) === longer.slice(index + 1);
}
