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

export function findPassage(text: string, verses: PassageVerse[]): PassageVerse[] {
  const words = normalizeArabic(text).split(' ').filter(Boolean);
  if (words.length < 2 || words.join('').length < 5) return [];
  const query = ` ${words.join(' ')} `;
  const standard = verses.map(row => normalizeArabic(row.arabic));
  const unexpanded = verses.map(row => normalizeArabic(row.arabic, false));
  return verses.filter((row, index) => {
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
}
