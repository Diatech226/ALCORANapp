import { useCallback, useEffect, useRef, useState } from 'react';
import { PassageScanner } from './components/PassageScanner';
import { BookmarksScreen } from './components/BookmarksScreen';
import { LanguageSetupScreen } from './components/LanguageSetupScreen';
import { AudioTrackState, MiniAudioPlayer } from './components/MiniAudioPlayer';
import { SurahListScreen } from './components/SurahListScreen';
import { SurahReaderScreen } from './components/SurahReaderScreen';
import { TopNav } from './components/TopNav';
import { getLanguage } from './data/i18n';
import { useQuranStore } from './hooks/useQuranStore';
import { getAudioUrls, getGlobalAyahNumber } from './services/quranService';
import { getSurahSummary } from './data/surahsIndex';
import { Ayah, ScreenId } from './types/quran';

export default function App() {
  const {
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
  } = useQuranStore();

  // Initial screen is always Screen 1: Liste des Sourates
  const [activeScreen, setActiveScreen] = useState<ScreenId>('surahs');
  const [activeSurahNumber, setActiveSurahNumber] = useState<number>(
    readingProgress.surahNumber || 1
  );
  const [targetAyahNumber, setTargetAyahNumber] = useState<number | null>(null);
  const [audioTrack, setAudioTrack] = useState<AudioTrackState | null>(null);

  const [showGreeting, setShowGreeting] = useState(false);
  const greetingStarted = useRef(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioTrackRef = useRef<AudioTrackState | null>(null);
  const stopSource = useRef<(() => void) | null>(null);
  const toggleSource = useRef<(() => void) | null>(null);
  const wantsPlayback = useRef(false);
  const reciterRef = useRef(settings.reciterId);
  const language = settings.language ?? 'en';
  const { direction, translations: t } = getLanguage(language);

  const publishTrack = useCallback((track: AudioTrackState | null) => {
    audioTrackRef.current = track;
    setAudioTrack(track);
  }, []);

  const playAyahTrack = useCallback(function play(surahNumber: number, ayahNumber: number, autoplay = true) {
    const totalAyahs = getSurahSummary(surahNumber).ayahCount;
    const globalAyahNumber = getGlobalAyahNumber(surahNumber, ayahNumber);
    if (!globalAyahNumber) return;
    stopSource.current?.();
    wantsPlayback.current = autoplay;
    const track = { surahNumber, ayahNumber, totalAyahs, globalAyahNumber, isPlaying: false, progressPercent: 0 };
    publishTrack(track);
    const urls = getAudioUrls(reciterRef.current, surahNumber, ayahNumber, globalAyahNumber);

    function loadSource(fallback: boolean) {
      const audio = new Audio();
      audioRef.current = audio;
      let attempt = 0;
      const current = () => audioRef.current === audio;
      const update = (patch: Partial<AudioTrackState>) => {
        if (current() && audioTrackRef.current) publishTrack({ ...audioTrackRef.current, ...patch });
      };
      const fail = () => {
        if (!current()) return;
        stopSource.current?.();
        if (!fallback) loadSource(true);
        else {
          wantsPlayback.current = false;
          publishTrack({ ...track, errorMessage: 'audioUnavailable' });
        }
      };
      const resume = () => {
        const id = ++attempt;
        audio.play().catch((error) => {
          if (id === attempt && wantsPlayback.current && error?.name !== 'AbortError') fail();
        });
      };
      const onPlaying = () => {
        if (wantsPlayback.current && !audio.paused) update({ isPlaying: true });
      };
      const onPause = () => update({ isPlaying: false });
      const onTime = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          update({ progressPercent: audio.currentTime / audio.duration * 100 });
        }
      };
      const onEnded = () => {
        if (!current() || !wantsPlayback.current) return;
        if (ayahNumber < totalAyahs) play(surahNumber, ayahNumber + 1);
        else {
          wantsPlayback.current = false;
          update({ isPlaying: false, progressPercent: 100 });
        }
      };
      const events = { playing: onPlaying, pause: onPause, timeupdate: onTime, ended: onEnded, error: fail };
      for (const [event, handler] of Object.entries(events)) audio.addEventListener(event, handler);
      toggleSource.current = () => {
        wantsPlayback.current = !wantsPlayback.current;
        if (wantsPlayback.current) {
          if (audio.ended) audio.currentTime = 0;
          resume();
        } else {
          attempt++;
          audio.pause();
          if (audioTrackRef.current?.isPlaying) window.scrollTo({ top: window.scrollY, behavior: "instant" });
          onPause();
        }
      };
      stopSource.current = () => {
        audioRef.current = null;
        toggleSource.current = null;
        stopSource.current = null;
        for (const [event, handler] of Object.entries(events)) audio.removeEventListener(event, handler);
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      };
      update({ isPlaying: false });
      audio.src = fallback ? urls.fallback : urls.primary;
      if (wantsPlayback.current) resume();
    }
    loadSource(false);
  }, [publishTrack]);

  useEffect(() => {
    if (reciterRef.current === settings.reciterId) return;
    reciterRef.current = settings.reciterId;
    const track = audioTrackRef.current;
    if (track) playAyahTrack(track.surahNumber, track.ayahNumber, wantsPlayback.current);
  }, [settings.reciterId, playAyahTrack]);

  useEffect(() => () => stopSource.current?.(), []);

  const handleOpenSurah = useCallback(
    (surahNumber: number, ayahNumber?: number) => {
      setActiveSurahNumber(surahNumber);
      setTargetAyahNumber(ayahNumber ?? null);
      if (ayahNumber == null) window.scrollTo({ top: 0, behavior: "instant" });
      setActiveScreen('reader');
      updateProgress(surahNumber, ayahNumber ?? 1);
    },
    [updateProgress]
  );

  const handleNavigate = useCallback((screen: ScreenId) => {
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleResumeReading = useCallback(() => {
    handleOpenSurah(readingProgress.surahNumber, readingProgress.ayahNumber);
  }, [handleOpenSurah, readingProgress]);

  const handlePlayAyahFromReader = useCallback((surahNumber: number, ayah: Ayah) => {
    playAyahTrack(surahNumber, ayah.n);
  }, [playAyahTrack]);

  const handleToggleAudioPlay = useCallback(() => {
    if (toggleSource.current) {
      toggleSource.current();
    } else if (audioTrackRef.current) {
      const { surahNumber, ayahNumber } = audioTrackRef.current;
      playAyahTrack(surahNumber, ayahNumber);
    }
  }, [playAyahTrack]);

  const handlePrevAyah = useCallback(() => {
    const current = audioTrackRef.current;
    if (current && current.ayahNumber > 1) playAyahTrack(current.surahNumber, current.ayahNumber - 1);
  }, [playAyahTrack]);

  const handleNextAyah = useCallback(() => {
    const current = audioTrackRef.current;
    if (current && current.ayahNumber < current.totalAyahs) playAyahTrack(current.surahNumber, current.ayahNumber + 1);
  }, [playAyahTrack]);

  const handleCloseAudio = useCallback(() => {
    wantsPlayback.current = false;
    stopSource.current?.();
    publishTrack(null);
  }, [publishTrack]);

  const clearTargetAyah = useCallback(() => {
    setTargetAyahNumber(null);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    document.title = t.appName;
  }, [language, direction, t.appName]);

  function greetOnFirstTouch(event: React.MouseEvent) {
    if (event.detail === 0 || !event.nativeEvent.isTrusted || greetingStarted.current) return;
    greetingStarted.current = true;
    const key = 'quran_welcome_played_v1';
    try {
      if (localStorage.getItem(key)) return;
    } catch {
      // The greeting can still run once this session when storage is disabled.
    }
    setShowGreeting(true);
    const greeting = new Audio(new URL('audio/assalamu-alaykum.mp3', document.baseURI).href);
    void greeting.play().then(() => {
      try { localStorage.setItem(key, '1'); } catch { /* storage unavailable */ }
    }).catch(() => {
      // Keep the visible greeting and allow the next touch to retry playback.
      greetingStarted.current = false;
    });
  }

  if (!settings.language) {
    return (
      <LanguageSetupScreen
        initialLanguage={language}
        onConfirmLanguage={completeLanguageOnboarding}
      />
    );
  }

  return (
    <div
      dir={direction}
      onClickCapture={greetOnFirstTouch}
      className="min-h-screen bg-[#FAF8F5] dark:bg-[#121614] text-[#1C1E21] dark:text-[#ECE9E2] transition-colors"
    >
      <TopNav
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        onResumeReading={handleResumeReading}
        bookmarkCount={bookmarks.length}
        t={t}
      />

      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 pt-3 sm:px-6">
        <PassageScanner language={language} onOpenVerse={handleOpenSurah} />
        {showGreeting && <p role="status" lang="ar" dir="rtl" className="font-arabic-verse text-xl">السلام عليكم</p>}
      </div>

      {activeScreen === 'surahs' && (
        <SurahListScreen
          readingProgress={readingProgress}
          bookmarks={bookmarks}
          theme={settings.theme}
          language={language}
          t={t}
          onToggleTheme={() =>
            updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
          }
          onChangeLanguage={(lang) => updateSettings({ language: lang })}
          onSelectSurah={handleOpenSurah}
        />
      )}

      {activeScreen === 'reader' && (
        <SurahReaderScreen
          surahNumber={activeSurahNumber}
          targetAyahNumber={targetAyahNumber}
          settings={settings}
          readingProgress={readingProgress}
          audioTrack={audioTrack}
          t={t}
          isBookmarked={isBookmarked}
          getBookmark={getBookmark}
          onBackToList={() => handleNavigate('surahs')}
          onChangeSurah={handleOpenSurah}
          onToggleBookmark={toggleBookmark}
          onSaveNote={saveBookmarkNote}
          onUpdateProgress={updateProgress}
          onUpdateSettings={updateSettings}
          onPlayAyah={handlePlayAyahFromReader}
          onToggleAudioPlay={handleToggleAudioPlay}
          onClearTargetAyah={clearTargetAyah}
        />
      )}

      {activeScreen === 'bookmarks' && (
        <BookmarksScreen
          bookmarks={bookmarks}
          readingProgress={readingProgress}
          language={language}
          t={t}
          onOpenAyah={handleOpenSurah}
          onRemoveBookmark={removeBookmark}
          onUpdateNote={saveBookmarkNote}
          onGoToSurahs={() => handleNavigate('surahs')}
        />
      )}

      {audioTrack && (
        <MiniAudioPlayer
          track={audioTrack}
          reciterId={settings.reciterId}
          t={t}
          onTogglePlay={handleToggleAudioPlay}
          onPrevAyah={handlePrevAyah}
          onNextAyah={handleNextAyah}
          onClose={handleCloseAudio}
          onOpenSurah={handleOpenSurah}
        />
      )}
    </div>
  );
}
