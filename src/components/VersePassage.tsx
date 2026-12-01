import { toArabicIndicDigits } from '../data/surahsIndex';
import type { Ayah, TranslationEdition } from '../types/quran';

interface VersePassageProps {
  ayah: Ayah;
  arabicSizeClass: string;
  showTranslation: boolean;
  edition: TranslationEdition;
  unavailable: string;
}

export function VersePassage({ ayah, arabicSizeClass, showTranslation, edition, unavailable }: VersePassageProps) {
  return (
    <>
      <p data-arabic lang="ar" dir="rtl"
        className={`font-arabic-verse text-right text-[#1C1E21] dark:text-[#ECE9E2] ${arabicSizeClass}`}>
        {ayah.ar}{' '}
        <span className="text-[#B8860B] dark:text-[#E0AF3E] text-[0.85em] px-1 select-none inline-block" aria-hidden="true">
          ﴿{toArabicIndicDigits(ayah.n)}﴾
        </span>
      </p>
      {showTranslation && (
        <p data-translation={edition} lang={ayah.translation ? 'en' : undefined} dir={ayah.translation ? 'ltr' : undefined}
          className="font-latin-prose text-[17px] sm:text-[18px] leading-[29px] sm:leading-[30px] text-[#1C1E21] dark:text-[#E2DFD7] mt-4">
          {ayah.translation ?? unavailable}
        </p>
      )}
    </>
  );
}

export function verseClipboardText(ayah: Ayah, citation: string, translator: string, unavailable: string, showTranslation: boolean) {
  if (!showTranslation) return [ayah.ar, citation].join('\n\n');
  const translated = ayah.translation ? `${ayah.translation}\n— ${translator}` : unavailable;
  return [ayah.ar, translated, citation].join('\n\n');
}
