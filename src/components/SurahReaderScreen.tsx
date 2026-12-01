import { LanguageSelect, useLanguage } from '../i18n';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  MapPin,
  Pause,
  PenLine,
  Play,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  RECITERS,
  SURAHS_INDEX,
  getSurahSummary,
  toArabicIndicDigits,
} from '../data/surahsIndex';
import { fetchSurahDetail, TRANSLATORS } from '../services/quranService';
import {
  ArabicSizeOption,
  Ayah,
  BookmarkItem,
  ReaderSettings,
  ReadingProgress,
  SurahDetail,
} from '../types/quran';
import { AudioTrackState } from './MiniAudioPlayer';

interface SurahReaderScreenProps {
  surahNumber: number;
  targetAyahNumber: number | null;
  settings: ReaderSettings;
  readingProgress: ReadingProgress;
  audioTrack: AudioTrackState | null;
  isBookmarked: (surahNumber: number, ayahNumber: number) => boolean;
  getBookmark: (surahNumber: number, ayahNumber: number) => BookmarkItem | undefined;
  onBackToList: () => void;
  onChangeSurah: (surahNumber: number, ayahNumber?: number) => void;
  onToggleBookmark: (item: Omit<BookmarkItem, 'id' | 'createdAt'>) => void;
  onSaveNote: (item: Omit<BookmarkItem, 'id' | 'createdAt'>, note: string) => void;
  onUpdateProgress: (surahNumber: number, ayahNumber: number) => void;
  onUpdateSettings: (partial: Partial<ReaderSettings>) => void;
  onPlayAyah: (surahNumber: number, ayah: Ayah, totalAyahs: number) => void;
  onToggleAudioPlay: () => void;
  onClearTargetAyah: () => void;
}

const ARABIC_SIZE_CLASSES: Record<ArabicSizeOption, string> = {
  compact: 'text-[22px] leading-[40px]',
  comfortable: 'text-[26px] leading-[48px]',
  large: 'text-[32px] leading-[58px]',
};

function scrollToVerse(element: HTMLElement) {
  const mobile = window.innerWidth < 768;
  const top = mobile ? 52 : window.innerWidth < 1024 ? 116 : 88;
  const bottom = window.innerHeight - (document.querySelector('[data-mini-player]') ? (mobile ? 145 : 100) : mobile ? 70 : 12);
  const rect = element.getBoundingClientRect();
  if (rect.top >= top && rect.bottom <= bottom) return;
  window.scrollTo({
    top: window.scrollY + rect.top - top,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
}

export function SurahReaderScreen({
  surahNumber,
  targetAyahNumber,
  settings,
  readingProgress,
  audioTrack,
  isBookmarked,
  getBookmark,
  onBackToList,
  onChangeSurah,
  onToggleBookmark,
  onSaveNote,
  onUpdateProgress,
  onUpdateSettings,
  onPlayAyah,
  onToggleAudioPlay,
  onClearTargetAyah,
}: SurahReaderScreenProps) {
  const t = useLanguage();
  const [surahDetail, setSurahDetail] = useState<SurahDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);
  const [editingNoteAyah, setEditingNoteAyah] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [retry, setRetry] = useState(0);
  const [highlightedAyah, setHighlightedAyah] = useState<number | null>(null);

  const settingsButton = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeSettingsButton = useRef<HTMLButtonElement>(null);
  const ayahRefs = useRef<Map<number, HTMLElement>>(new Map());
  const lastFollowed = useRef<string | null>(null);
  const activeAyah = audioTrack?.surahNumber === surahNumber && audioTrack.isPlaying ? audioTrack.ayahNumber : null;
  const [detailEdition, setDetailEdition] = useState(settings.translationEdition);
  const ready = !loading && surahDetail?.number === surahNumber && detailEdition === settings.translationEdition;
  const surahSummary = getSurahSummary(surahNumber);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setEditingNoteAyah(null);

    fetchSurahDetail(surahNumber, settings.translationEdition)
      .then((data) => {
        if (!cancelled) {
          setSurahDetail(data);
          setDetailEdition(settings.translationEdition);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('surahUnavailable');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [surahNumber, settings.translationEdition, retry]);

  useEffect(() => {
    if (!ready || !targetAyahNumber) return;
    const el = ayahRefs.current.get(targetAyahNumber);
    if (el) {
      scrollToVerse(el);
      setHighlightedAyah(targetAyahNumber);
    }
    onClearTargetAyah();
  }, [ready, targetAyahNumber, onClearTargetAyah]);

  useEffect(() => {
    if (highlightedAyah == null) return;
    const timer = setTimeout(() => setHighlightedAyah(null), 2200);
    return () => clearTimeout(timer);
  }, [highlightedAyah]);

  useEffect(() => {
    if (!ready || activeAyah == null) {
      if (!audioTrack || audioTrack.errorMessage || audioTrack.progressPercent === 100) lastFollowed.current = null;
      return;
    }
    const key = `${surahNumber}:${activeAyah}`;
    if (lastFollowed.current === key) return;
    const el = ayahRefs.current.get(activeAyah);
    if (el) {
      lastFollowed.current = key;
      scrollToVerse(el);
    }
  }, [ready, activeAyah, surahNumber, audioTrack == null, audioTrack?.errorMessage, audioTrack?.progressPercent === 100]);

  useEffect(() => {
    if (!mobileSettingsOpen) return;
    closeSettingsButton.current?.focus();
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') setMobileSettingsOpen(false);
      if (event.key !== 'Tab') return;
      const controls = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), select:not([disabled])');
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('keydown', escape);
      settingsButton.current?.focus();
    };
  }, [mobileSettingsOpen]);

  const handleCopyVerse = async (ayah: Ayah) => {
    const payload = `${ayah.ar}\n\n« ${ayah.translation ?? t("translationUnavailable")} »\n— Coran, ${surahSummary.transliteration} (${surahSummary.number}:${ayah.n})`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedAyah(ayah.n);
      setTimeout(() => setCopiedAyah((prev) => (prev === ayah.n ? null : prev)), 2000);
    } catch {
      // Clipboard blocked in some contexts
    }
  };

  const handleJumpToAyah = (ayahNum: number) => {
    const el = ayahRefs.current.get(ayahNum);
    if (el) {
      scrollToVerse(el);
      setHighlightedAyah(ayahNum);

    }
  };

  const openNoteEditor = (ayah: Ayah) => {
    const existing = getBookmark(surahNumber, ayah.n);
    setNoteDraft(existing?.note ?? '');
    setEditingNoteAyah(ayah.n);
  };

  const commitNote = (ayah: Ayah) => {
    onSaveNote(
      {
        surahNumber,
        ayahNumber: ayah.n,
        globalAyahNumber: ayah.g,
        juz: ayah.j,
        ar: ayah.ar,
        fr: ayah.fr,
      },
      noteDraft
    );
    setEditingNoteAyah(null);
  };

  const isPlayingThisSurah =
    audioTrack?.surahNumber === surahNumber && audioTrack.isPlaying;

  const handlePlaySurah = () => {
    if (!surahDetail || surahDetail.ayahs.length === 0) return;
    if (audioTrack?.surahNumber === surahNumber) {
      onToggleAudioPlay();
    } else {
      onPlayAyah(surahNumber, surahDetail.ayahs[0], surahDetail.ayahs.length);
    }
  };

  const renderSettingsControls = (layout: "desktop" | "mobile") => (
    <div className="space-y-5">
      {/* French Translation Toggle */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#1C1E21]">{t("Traduction des versets")}</p>
          <p className="text-xs text-[#5A5F66]">{TRANSLATORS[settings.translationEdition]}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-label={t("Afficher la traduction")}
          aria-checked={settings.showFrench}
          onClick={() => onUpdateSettings({ showFrench: !settings.showFrench })}
          className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
            settings.showFrench ? 'bg-[#0F5C4D]' : 'bg-[#D9DADE]'
          }`}
        >
          <span
            className={`block w-5 h-5 rounded-full bg-white transition-transform ${
              settings.showFrench ? 'ltr:translate-x-5 rtl:-translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      <label className="block text-sm font-semibold">
        {t("Édition de traduction")}
        <select className="block w-full min-h-11 mt-1" value={settings.translationEdition}
          onChange={event => onUpdateSettings({ translationEdition: event.target.value as ReaderSettings['translationEdition'] })}>
          <option value="fr.hamidullah" lang="fr">Français · Muhammad Hamidullah</option>
          <option value="en.pickthall" lang="en">English · M. M. Pickthall</option>
        </select>
      </label>
      <LanguageSelect language={settings.language} onChange={language => onUpdateSettings({ language })} />

      {/* Arabic Text Size */}
      <div>
        <p className="text-sm font-semibold text-[#1C1E21] mb-2">{t("Taille de l’écriture arabe")}</p>
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2EFE9] rounded-lg">
          {(
            [
              { id: 'compact', label: t("Compact") },
              { id: 'comfortable', label: t("Confort") },
              { id: 'large', label: t("Grand") },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdateSettings({ arabicSize: opt.id })}
              className={`min-h-[36px] text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                settings.arabicSize === opt.id
                  ? 'bg-[#0F5C4D] text-white'
                  : 'text-[#5A5F66] hover:text-[#1C1E21]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Reciter Selection */}
      <div>
        <label
          htmlFor={`reciter-select-${layout}`}
          className="block text-sm font-semibold text-[#1C1E21] mb-2"
        >
          {t("Récitateur audio")}
        </label>
        <select
          id={`reciter-select-${layout}`}
          value={settings.reciterId}
          onChange={(e) => onUpdateSettings({ reciterId: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 bg-[#F2EFE9] text-sm text-[#1C1E21] rounded-lg border border-transparent focus:bg-white focus:border-[#0F5C4D] focus:outline-none cursor-pointer"
        >
          {RECITERS.map((reciter) => (
            <option key={reciter.id} value={reciter.id}>
              {reciter.name} ({t(reciter.style)})
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="pb-28 md:pb-16">
      {/* Mobile Compact Sticky Reading Top Bar (<= 48px) */}
      <div className="lg:hidden sticky top-0 md:top-16 z-30 h-12 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E6E1D8] px-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToList}
          aria-label={t("Retour à la liste des sourates")}
          className="min-h-[44px] px-2 inline-flex items-center gap-1 text-sm font-semibold text-[#0F5C4D] cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
          <span>{t("Sourates")}</span>
        </button>

        <span className="text-sm font-semibold text-[#1C1E21] truncate tabular-nums">
          {surahSummary.number}. {surahSummary.transliteration}
        </span>

        <button
          type="button"
          ref={settingsButton}
          onClick={() => setMobileSettingsOpen(true)}
          aria-label={t("Paramètres de lecture")}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5A5F66] hover:text-[#1C1E21] cursor-pointer shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      </div>

      <main className="max-w-6xl mx-auto px-5 sm:px-6 pt-6">
        <div className="lg:grid lg:grid-cols-12 lg:gap-8 items-start">
          {/* Desktop Left/Right Reading Column (Optimal 680px width) */}
          <div className="lg:col-span-8 min-w-0">
            <div className="max-w-[680px] mx-auto">
              {/* Desktop Breadcrumb Back Link */}
              <div className="hidden md:flex items-center justify-between mb-4">
                <button
                  type="button"
                  onClick={onBackToList}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5A5F66] hover:text-[#0F5C4D] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                  <span>{t("Retour à la liste des sourates")}</span>
                </button>

                <div className="flex items-center gap-2 text-xs text-[#5A5F66] tabular-nums">
                  <span>{t("Sourate")} {surahSummary.number} {t("sur 114")}</span>
                </div>
              </div>

              {/* Surah Opening Card */}
              <header className="bg-white border border-[#E6E1D8] rounded-2xl p-6 sm:p-8 text-center mb-6">
                <p
                  className="font-arabic-verse text-3xl sm:text-4xl text-[#0F5C4D] leading-snug"
                  lang="ar"
                >
                  سُورَةُ {surahSummary.arabicName}
                </p>

                <h1 className="font-editorial text-[26px] sm:text-[28px] font-semibold text-[#1C1E21] mt-3">
                  <bdi>{surahSummary.transliteration}</bdi>{settings.language === "fr" && ` — ${surahSummary.frenchTitle}`}
                </h1>

                <p className="text-sm text-[#5A5F66] mt-1.5 tabular-nums">
                  {t("Sourate")} {surahSummary.number} · {t(surahSummary.revelation)} ·{' '}
                  {surahSummary.ayahCount} {t("versets · Juz")} {surahSummary.juz}
                </p>

                {settings.showFrench && (
                  <p className="text-sm text-[#5A5F66] mt-2">
                    {t("Traduction des versets")} · <bdi>{TRANSLATORS[settings.translationEdition]}</bdi>
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handlePlaySurah}
                    disabled={!ready}
                    className="min-h-[48px] px-5 py-2.5 bg-[#0F5C4D] hover:bg-[#004337] disabled:opacity-50 text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    {isPlayingThisSurah ? (
                      <>
                        <Pause className="w-4 h-4" fill="currentColor" />
                        <span>{t("Mettre en pause")}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" fill="currentColor" />
                        <span>{t("Écouter la sourate")}</span>
                      </>
                    )}
                  </button>

                  {surahDetail && (
                    <select
                      aria-label={t("Aller au verset")}
                      value=""
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (val) handleJumpToAyah(val);
                      }}
                      className="min-h-[48px] px-4 py-2 bg-[#F2EFE9] hover:bg-[#E8E4DB] text-sm font-semibold text-[#1C1E21] rounded-lg cursor-pointer"
                    >
                      <option value="" disabled>
                        {t("Aller au verset...")}
                      </option>
                      {surahDetail.ayahs.map((a) => (
                        <option key={a.n} value={a.n}>
                          {t("Verset")} {a.n}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </header>

              {/* Bismillah Banner (All Surahs except Al-Fatiha #1 and At-Tawbah #9) */}
              {surahNumber !== 1 && surahNumber !== 9 && (
                <div className="py-6 px-4 text-center border-b border-[#E6E1D8]">
                  <p className="font-arabic-verse text-2xl sm:text-3xl text-[#1C1E21]" lang="ar">
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                  </p>

                </div>
              )}

              {/* Loading / Error / Verse List */}
              {loading && (
                <div className="py-12 space-y-6" aria-busy="true">
                  {[1, 2, 3, 4].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="py-6 border-b border-[#E6E1D8] animate-pulse space-y-4"
                    >
                      <div className="h-4 w-24 bg-[#E6E1D8] rounded" />
                      <div className="h-7 w-4/5 ml-auto bg-[#E6E1D8] rounded" />
                      <div className="h-4 w-full bg-[#F2EFE9] rounded" />
                      <div className="h-4 w-2/3 bg-[#F2EFE9] rounded" />
                    </div>
                  ))}
                </div>
              )}

              {error && (
                <div className="bg-white border border-[#E6E1D8] rounded-2xl p-8 text-center my-6">
                  <p className="font-editorial text-lg font-semibold text-[#1C1E21]">
                    {t(error)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setRetry(value => value + 1)}
                    className="mt-4 min-h-[44px] px-4 py-2 bg-[#0F5C4D] text-white text-sm font-semibold rounded-lg cursor-pointer"
                  >
                    {t("Réessayer")}
                  </button>
                </div>
              )}

              {ready && !error && surahDetail && (
                <section aria-label={t("Versets de la sourate")}>
                  {surahDetail.ayahs.map((ayah) => {
                    const bookmarked = isBookmarked(surahNumber, ayah.n);
                    const bookmarkData = getBookmark(surahNumber, ayah.n);
                    const isPlayingThisAyah =
                      audioTrack?.surahNumber === surahNumber &&
                      audioTrack?.ayahNumber === ayah.n &&
                      audioTrack.isPlaying;
                    const isAudioCurrent =
                      audioTrack?.surahNumber === surahNumber &&
                      audioTrack?.ayahNumber === ayah.n && !audioTrack.errorMessage;
                    const isProgressHere =
                      readingProgress.surahNumber === surahNumber &&
                      readingProgress.ayahNumber === ayah.n;
                    const isHighlighted = highlightedAyah === ayah.n || isAudioCurrent;

                    return (
                      <article
                        key={ayah.n}
                        data-verse={`${surahNumber}:${ayah.n}`}
                        aria-current={isPlayingThisAyah ? "true" : undefined}
                        ref={(el) => {
                          if (el) ayahRefs.current.set(ayah.n, el);
                          else ayahRefs.current.delete(ayah.n);
                        }}
                        className={`py-7 border-b border-[#E6E1D8] transition-colors duration-300 ${
                          isPlayingThisAyah
                            ? 'bg-emerald-50 ring-2 ring-inset ring-emerald-700 rounded-xl px-3'
                            : isHighlighted
                            ? 'bg-[#0F5C4D]/[0.045] rounded-2xl px-4 -mx-4'
                            : ''
                        }`}
                      >
                        {/* Verse Utility Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                          <div className="flex items-center gap-2 text-xs text-[#5A5F66] tabular-nums">
                            <span className="font-semibold text-sm text-[#0F5C4D]">
                              {surahNumber}:{ayah.n}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{t("Juz")} {ayah.j}</span>
                            <span aria-hidden="true">·</span>
                            <span>{t("Page")} {ayah.p}</span>
                            {isProgressHere && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#0F5C4D] font-semibold">
                                  {t("Position actuelle")}
                                </span>
                              </>
                            )}
                          </div>

                          {/* Verse Actions (44px+ hit targets) */}
                          <div className="flex items-center -mr-2">
                            <button
                              type="button"
                              onClick={() => onUpdateProgress(surahNumber, ayah.n)}
                              title={t("Marquer comme position de lecture")}
                              aria-label={t('Marquer le verset {n} comme position de lecture', ayah.n)}
                              className={`min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                isProgressHere
                                  ? 'text-[#0F5C4D]'
                                  : 'text-[#5A5F66] hover:text-[#0F5C4D]'
                              }`}
                            >
                              <MapPin className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (isAudioCurrent) {
                                  onToggleAudioPlay();
                                } else {
                                  onPlayAyah(surahNumber, ayah, surahDetail.ayahs.length);
                                }
                              }}
                              title={
                                isPlayingThisAyah ? t("Mettre en pause") : t("Écouter ce verset")
                              }
                              aria-label={
                                isPlayingThisAyah
                                  ? t('Mettre en pause le verset {n}', ayah.n)
                                  : t('Écouter le verset {n}', ayah.n)
                              }
                              className={`min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                isAudioCurrent
                                  ? 'text-[#0F5C4D]'
                                  : 'text-[#5A5F66] hover:text-[#0F5C4D]'
                              }`}
                            >
                              {isPlayingThisAyah ? (
                                <Pause className="w-4 h-4" fill="currentColor" />
                              ) : (
                                <Play className="w-4 h-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => openNoteEditor(ayah)}
                              title={t("Ajouter ou modifier une note")}
                              aria-label={t('Note sur le verset {n}', ayah.n)}
                              className={`min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                bookmarkData?.note
                                  ? 'text-[#0F5C4D]'
                                  : 'text-[#5A5F66] hover:text-[#1C1E21]'
                              }`}
                            >
                              <PenLine className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onToggleBookmark({
                                  surahNumber,
                                  ayahNumber: ayah.n,
                                  globalAyahNumber: ayah.g,
                                  juz: ayah.j,
                                  ar: ayah.ar,
                                  fr: ayah.fr,
                                })
                              }
                              title={
                                bookmarked
                                  ? t("Retirer des signets")
                                  : t("Enregistrer dans les signets")
                              }
                              aria-label={
                                bookmarked
                                  ? t('Retirer le verset {n} des signets', ayah.n)
                                  : t('Ajouter le verset {n} aux signets', ayah.n)
                              }
                              className={`min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                bookmarked
                                  ? 'text-[#B8860B]'
                                  : 'text-[#5A5F66] hover:text-[#B8860B]'
                              }`}
                            >
                              <Bookmark
                                className="w-4 h-4"
                                fill={bookmarked ? 'currentColor' : 'none'}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyVerse(ayah)}
                              title={t("Copier le verset")}
                              aria-label={t('Copier le verset {n}', ayah.n)}
                              className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5A5F66] hover:text-[#1C1E21] transition-colors cursor-pointer"
                            >
                              {copiedAyah === ayah.n ? (
                                <Check className="w-4 h-4 text-[#0F5C4D]" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Arabic Verse Text with Warm Gold Verse End Rosette */}
                        <p
                          data-arabic
                          lang="ar"
                          dir="rtl"
                          className={`font-arabic-verse text-right text-[#1C1E21] ${
                            ARABIC_SIZE_CLASSES[settings.arabicSize]
                          }`}
                        >
                          {ayah.ar}{' '}
                          <span
                            className="text-[#B8860B] text-[0.85em] px-1 select-none inline-block"
                            aria-hidden="true"
                          >
                            ﴿{toArabicIndicDigits(ayah.n)}﴾
                          </span>
                        </p>

                        {/* French Translation */}
                        {settings.showFrench && (
                          <p data-translation={settings.translationEdition} lang={settings.translationEdition.slice(0, 2)} dir="ltr" className="font-french-prose text-start [overflow-wrap:anywhere] text-[17px] sm:text-[18px] leading-[29px] sm:leading-[30px] text-[#1C1E21] mt-4">
                            {ayah.translation || t("translationUnavailable")}
                          </p>
                        )}

                        {/* Saved Personal Note Display */}
                        {bookmarkData?.note && editingNoteAyah !== ayah.n && (
                          <div className="mt-4 bg-[#F2EFE9]/75 rounded-xl px-4 py-3 flex items-start justify-between gap-3">
                            <div className="text-sm text-[#1C1E21]">
                              <span className="font-semibold text-xs text-[#0F5C4D] block mb-0.5">
                                {t("Note personnelle")}
                              </span>
                              <p className="leading-relaxed">{bookmarkData.note}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => openNoteEditor(ayah)}
                              className="text-xs font-semibold text-[#5A5F66] hover:text-[#0F5C4D] shrink-0 py-1 cursor-pointer"
                            >
                              {t("Modifier")}
                            </button>
                          </div>
                        )}

                        {/* Inline Note Editor */}
                        {editingNoteAyah === ayah.n && (
                          <div className="mt-4 bg-white border border-[#E6E1D8] rounded-xl p-4">
                            <label
                              htmlFor={`note-input-${ayah.n}`}
                              className="block text-xs font-semibold text-[#1C1E21] mb-2"
                            >
                              {t("Note personnelle sur le verset")} {surahNumber}:{ayah.n}
                            </label>
                            <textarea
                              id={`note-input-${ayah.n}`}
                              rows={3}
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              placeholder={t("Écrivez votre réflexion ou un rappel personnel...")}
                              className="w-full p-3 bg-[#FAF8F5] border border-[#E6E1D8] rounded-lg text-sm text-[#1C1E21] focus:border-[#0F5C4D] focus:outline-none resize-y"
                            />
                            <div className="mt-3 flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingNoteAyah(null)}
                                className="min-h-[40px] px-4 py-1.5 text-xs font-semibold text-[#5A5F66] hover:text-[#1C1E21] rounded-lg cursor-pointer"
                              >
                                {t("Annuler")}
                              </button>
                              <button
                                type="button"
                                onClick={() => commitNote(ayah)}
                                className="min-h-[40px] px-4 py-1.5 text-xs font-semibold bg-[#0F5C4D] hover:bg-[#004337] text-white rounded-lg cursor-pointer"
                              >
                                {t("Enregistrer la note")}
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </section>
              )}

              {/* Previous / Next Surah Footer Navigation */}
              <nav
                aria-label={t("Navigation entre les sourates")}
                className="mt-8 pt-4 flex items-center justify-between gap-3"
              >
                {surahNumber > 1 ? (
                  <button
                    type="button"
                    onClick={() => onChangeSurah(surahNumber - 1)}
                    className="min-h-[48px] px-4 py-2.5 bg-white border border-[#E6E1D8] hover:border-[#0F5C4D] rounded-xl inline-flex items-center gap-2 text-sm font-semibold text-[#1C1E21] hover:text-[#0F5C4D] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4 shrink-0 rtl:rotate-180" />
                    <span className="truncate">
                      {getSurahSummary(surahNumber - 1).transliteration}
                    </span>
                  </button>
                ) : (
                  <div />
                )}

                {surahNumber < 114 && (
                  <button
                    type="button"
                    onClick={() => onChangeSurah(surahNumber + 1)}
                    className="min-h-[48px] px-4 py-2.5 bg-white border border-[#E6E1D8] hover:border-[#0F5C4D] rounded-xl inline-flex items-center gap-2 text-sm font-semibold text-[#1C1E21] hover:text-[#0F5C4D] transition-colors cursor-pointer ml-auto"
                  >
                    <span className="truncate">
                      {getSurahSummary(surahNumber + 1).transliteration}
                    </span>
                    <ChevronRight className="w-4 h-4 shrink-0 rtl:rotate-180" />
                  </button>
                )}
              </nav>
            </div>
          </div>

          {/* Desktop Quiet Reading Controls Sidebar */}
          <aside
            aria-label={t("Outils de lecture")}
            className="hidden lg:block lg:col-span-4 sticky top-24 space-y-4"
          >
            <div className="bg-white border border-[#E6E1D8] rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-[#1C1E21] mb-4">
                {t("Changer de sourate")}
              </h2>
              <select
                aria-label={t("Sélectionner une sourate")}
                value={surahNumber}
                onChange={(e) => onChangeSurah(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2 bg-[#F2EFE9] text-sm font-medium text-[#1C1E21] rounded-lg border border-transparent focus:bg-white focus:border-[#0F5C4D] focus:outline-none cursor-pointer"
              >
                {SURAHS_INDEX.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. {s.transliteration}{settings.language === "fr" && ` — ${s.frenchTitle}`}
                  </option>
                ))}
              </select>

              <div className="mt-6 pt-5 border-t border-[#E6E1D8]">
                <h2 className="text-sm font-semibold text-[#1C1E21] mb-4">
                  {t("Confort de lecture")}
                </h2>
                {renderSettingsControls("desktop")}
              </div>

              <div className="mt-6 pt-5 border-t border-[#E6E1D8] flex items-center justify-between text-xs text-[#5A5F66] tabular-nums">
                <span>{t("Position enregistrée")}</span>
                <span className="font-semibold text-[#1C1E21]">
                  {getSurahSummary(readingProgress.surahNumber).transliteration} (v.{' '}
                  {readingProgress.ayahNumber})
                </span>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile Bottom Sheet for Reading Settings */}
      {mobileSettingsOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-xs"
          onClick={() => setMobileSettingsOpen(false)}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={t("Paramètres de lecture")}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[85dvh] overflow-y-auto bg-white rounded-t-3xl p-6 pb-8 border-t border-[#E6E1D8]"
          >
            <div className="w-10 h-1.5 bg-[#D9DADE] rounded-full mx-auto mb-5" />
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-editorial text-lg font-semibold text-[#1C1E21]">
                {t("Paramètres de lecture")}
              </h2>
              <button
                type="button"
                ref={closeSettingsButton}
                onClick={() => setMobileSettingsOpen(false)}
                aria-label={t("Fermer")}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5A5F66]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSettingsControls("mobile")}
          </div>
        </div>
      )}
    </div>
  );
}
