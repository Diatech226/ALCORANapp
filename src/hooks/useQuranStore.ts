import { useCallback, useEffect, useState } from 'react';
import { ARABIC_FONTS, LATIN_FONTS, RECITERS } from '../data/surahsIndex';
import { isAppLanguage } from '../data/i18n';
import { AppLanguage, BookmarkItem, ReaderSettings, ReadingProgress } from '../types/quran';

const STORAGE_KEYS = {
  bookmarks: 'quran_fr_bookmarks_v1',
  progress: 'quran_fr_progress_v1',
  settings: 'quran_fr_settings_v1',
};

const DEFAULT_PROGRESS: ReadingProgress = {
  surahNumber: 1,
  ayahNumber: 1,
  updatedAt: new Date().toISOString(),
};

const DEFAULT_SETTINGS: ReaderSettings = {
  showTranslation: true,
  translationEdition: "en.pickthall",
  language: null,
  arabicSize: 'comfortable',
  reciterId: 'ar.alafasy',
  theme: 'light',
  arabicFont: 'amiri',
  latinFont: 'literata',
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useQuranStore() {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    safeReadJson<BookmarkItem[]>(STORAGE_KEYS.bookmarks, [])
  );
  const [readingProgress, setReadingProgress] = useState<ReadingProgress>(() =>
    safeReadJson<ReadingProgress>(STORAGE_KEYS.progress, DEFAULT_PROGRESS)
  );
  const [settings, setSettings] = useState<ReaderSettings>(() => {
    const stored = safeReadJson<Partial<ReaderSettings> & { showFrench?: boolean }>(STORAGE_KEYS.settings, {}) ?? {};
    const validReciter = RECITERS.some((r) => r.id === stored.reciterId);
    const validTheme = stored.theme === 'dark' || stored.theme === 'light' ? stored.theme : 'light';
    const validArabicFont = ARABIC_FONTS.some((f) => f.id === stored.arabicFont);
    const validLatinFont = LATIN_FONTS.some((f) => f.id === stored.latinFont);
    return {
      showTranslation: stored.showTranslation ?? stored.showFrench ?? DEFAULT_SETTINGS.showTranslation,
      translationEdition: DEFAULT_SETTINGS.translationEdition,
      arabicSize: stored.arabicSize ?? DEFAULT_SETTINGS.arabicSize,
      reciterId: validReciter ? stored.reciterId! : DEFAULT_SETTINGS.reciterId,
      theme: validTheme,
      arabicFont: validArabicFont ? stored.arabicFont! : DEFAULT_SETTINGS.arabicFont,
      latinFont: validLatinFont ? stored.latinFont! : DEFAULT_SETTINGS.latinFont,
      language: isAppLanguage(stored.language) ? stored.language : null,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // Ignore storage quota errors
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(readingProgress));
    } catch {
      // Ignore storage quota errors
    }
  }, [readingProgress]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    const arabicFontOption =
      ARABIC_FONTS.find((f) => f.id === settings.arabicFont) ?? ARABIC_FONTS[0];
    const latinFontOption =
      LATIN_FONTS.find((f) => f.id === settings.latinFont) ?? LATIN_FONTS[0];
    document.documentElement.style.setProperty(
      '--reader-arabic-font',
      arabicFontOption.cssFamily
    );
    document.documentElement.style.setProperty(
      '--reader-latin-font',
      latinFontOption.cssFamily
    );

    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const isBookmarked = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      const id = `${surahNumber}:${ayahNumber}`;
      return bookmarks.some((b) => b.id === id);
    },
    [bookmarks]
  );

  const getBookmark = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      const id = `${surahNumber}:${ayahNumber}`;
      return bookmarks.find((b) => b.id === id);
    },
    [bookmarks]
  );

  const toggleBookmark = useCallback(
    (item: Omit<BookmarkItem, 'id' | 'createdAt'>) => {
      const id = `${item.surahNumber}:${item.ayahNumber}`;
      setBookmarks((prev) => {
        const exists = prev.some((b) => b.id === id);
        if (exists) {
          return prev.filter((b) => b.id !== id);
        }
        return [
          {
            ...item,
            id,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    []
  );

  const saveBookmarkNote = useCallback(
    (item: Omit<BookmarkItem, 'id' | 'createdAt'>, noteText: string) => {
      const id = `${item.surahNumber}:${item.ayahNumber}`;
      const cleaned = noteText.trim();
      setBookmarks((prev) => {
        const existingIndex = prev.findIndex((b) => b.id === id);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            note: cleaned || undefined,
          };
          return updated;
        }
        return [
          {
            ...item,
            id,
            note: cleaned || undefined,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    []
  );

  const removeBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const updateProgress = useCallback((surahNumber: number, ayahNumber: number) => {
    setReadingProgress({
      surahNumber,
      ayahNumber,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const updateSettings = useCallback((partial: Partial<ReaderSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const completeLanguageOnboarding = useCallback((language: AppLanguage) => {
    setSettings((prev) => ({
      ...prev,
      language,
      latinFont: language === 'ff' && prev.latinFont === 'literata' ? 'andika' : prev.latinFont,
    }));
  }, []);

  return {
    bookmarks,
    readingProgress,
    settings,
    isBookmarked,
    getBookmark,
    toggleBookmark,
    saveBookmarkNote,
    removeBookmark,
    updateProgress,
    updateSettings,
    completeLanguageOnboarding,
  };
}
