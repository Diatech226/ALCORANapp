import { useState } from 'react';
import { LANGUAGES, getLanguage, type AppLanguage } from '../data/i18n';

interface LanguageSetupScreenProps {
  initialLanguage: AppLanguage;
  onConfirmLanguage: (language: AppLanguage) => void;
}

export function LanguageSetupScreen({ initialLanguage, onConfirmLanguage }: LanguageSetupScreenProps) {
  const [selected, setSelected] = useState(initialLanguage);
  const { direction, translations: t } = getLanguage(selected);

  return (
    <main lang={selected} dir={direction} className="min-h-screen bg-[#FAF8F5] dark:bg-[#121614] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-lg bg-white dark:bg-[#1A201D] dark:text-[#ECE9E2] border border-[#E6E1D8] dark:border-[#2C3530] rounded-2xl p-6 sm:p-8">
        <h1 className="font-editorial text-2xl font-semibold text-center">{t.chooseLanguage}</h1>
        <fieldset aria-label={t.appLanguageLabel} className="mt-6 space-y-3">
          {LANGUAGES.map(({ id, nativeName, direction }) => (
            <label key={id} lang={id} dir={direction} className="flex items-center gap-3 min-h-14 p-4 rounded-xl border border-[#E6E1D8] dark:border-[#2C3530] cursor-pointer">
              <input type="radio" name="language" value={id} checked={selected === id} onChange={() => setSelected(id)} />
              {nativeName}
            </label>
          ))}
        </fieldset>
        <button type="button" onClick={() => onConfirmLanguage(selected)}
          className="mt-6 w-full min-h-12 rounded-xl bg-[#0F5C4D] text-white font-semibold">
          {t.startReading}
        </button>
      </div>
    </main>
  );
}
