import { Camera, ScanText } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getSurahSummary } from '../data/surahsIndex';
import type { AppLanguage } from '../data/i18n';
import { findPassage, type PassageVerse } from '../services/passageSearch';

const labels = {
  en: {
    scan: 'Scan a Quran passage', camera: 'Use camera', cameraPending: 'Waiting for camera permission…',
    cameraUnavailable: 'Camera access unavailable. You can import a photo instead.',
    photo: 'Import a photo', capture: 'Take photo', close: 'Close',
    instructions: 'Frame a few Arabic words. Photos are processed on this device.',
    text: 'Arabic text to search', search: 'Find verse', processing: 'Reading the image or searching for a verse…',
    engineUnavailable: 'Photo recognition is unavailable. Try again or enter the Arabic text.',
    failed: 'Could not read this photo. Try a sharper image or enter the Arabic text.',
    noMatch: 'No match. Try more Arabic words or correct the recognized text.',
    tooLarge: 'Choose an image under 20 MB.', results: 'Matching verses', approximate: 'Possible matches. Check the Arabic before choosing.',
  },
  ar: {
    scan: 'مسح مقطع من القرآن', camera: 'استخدم الكاميرا', cameraPending: 'في انتظار إذن الكاميرا…',
    cameraUnavailable: 'تعذر الوصول إلى الكاميرا. يمكنك استيراد صورة.',
    photo: 'استيراد صورة', capture: 'التقاط صورة', close: 'إغلاق',
    instructions: 'ضع بضع كلمات عربية داخل الإطار. تُعالَج الصور على هذا الجهاز.',
    text: 'النص العربي للبحث', search: 'ابحث عن الآية', processing: 'جارٍ قراءة الصورة أو البحث عن الآية…',
    engineUnavailable: 'التعرّف على النص في الصور غير متاح. حاول مجددًا أو أدخل النص العربي.',
    failed: 'تعذرت قراءة الصورة. جرّب صورة أوضح أو أدخل النص العربي.',
    noMatch: 'لا توجد نتيجة مطابقة. أضف كلمات عربية أو صحح النص المستخرج.',
    tooLarge: 'اختر صورة أصغر من ٢٠ ميغابايت.', results: 'الآيات المطابقة', approximate: 'نتائج محتملة. تحقّق من النص العربي قبل الاختيار.',
  },
  ff: {
    scan: 'Ƴeewto taƴre Alkur’aana', camera: 'Huutoro kamera', cameraPending: 'Sabbo yamiroore kamera…',
    cameraUnavailable: 'Kamera heɓotaako. Aɗa waawi suɓaade natal.',
    photo: 'Suɓo natal', capture: 'Ƴettu natal', close: 'Uddu',
    instructions: 'Hollu kelme Arabre yoga. Natal ngol ƴeewtete ɗoo e kaɓirgol ngol.',
    text: 'Binndi Arabre ngam yiylorde', search: 'Yiylo aaya', processing: 'Ina jannga natal ngol walla yiyla aaya…',
    engineUnavailable: 'Janngugol natal ngol heɓotaako. Etto kadi walla winndu binndi Arabre.',
    failed: 'Natal ngol janngaaki. Etto natal laaɓngol walla winndu binndi Arabre.',
    noMatch: 'Alaa aaya nannduɗo. Ɓeydu kelme Arabre walla feewnu binndi ɗin.',
    tooLarge: 'Suɓo natal les 20 MB.', results: 'Aayeeje nannduɗe', approximate: 'Ina waawi nanndude. Ƴeewto binndi Arabre hade suɓaade.',
  },
} satisfies Record<AppLanguage, Record<string, string>>;

let corpus: Promise<PassageVerse[]> | undefined;
function loadCorpus() {
  corpus ??= fetch(new URL('ocr/verses.json', document.baseURI)).then(async response => {
    if (!response.ok) throw new Error('Verse index unavailable');
    return response.json() as Promise<PassageVerse[]>;
  }).catch(error => {
    corpus = undefined;
    throw error;
  });
  return corpus;
}

export function PassageScanner({ language, onOpenVerse }: {
  language: AppLanguage;
  onOpenVerse: (surah: number, verse: number) => void;
}) {
  const t = labels[language];
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const cameraRequest = useRef(0);
  const work = useRef<AbortController | null>(null);
  const [camera, setCamera] = useState<'off' | 'requesting' | 'ready' | 'unavailable'>('off');
  const [canCapture, setCanCapture] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<'failed' | 'engineUnavailable' | 'tooLarge' | null>(null);
  const [matches, setMatches] = useState<ReturnType<typeof findPassage> | null>(null);

  useEffect(() => () => {
    cameraRequest.current++;
    work.current?.abort();
    stream.current?.getTracks().forEach(track => track.stop());
  }, []);

  function stopCamera() {
    cameraRequest.current++;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setCanCapture(false);
    setCamera('off');
  }

  async function requestCamera() {
    const request = ++cameraRequest.current;
    setCamera('requesting');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera unavailable');
      const next = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } },
      });
      if (request !== cameraRequest.current || !dialog.current?.open || !video.current) {
        next.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = next;
      video.current.srcObject = next;
      setCamera('ready');
    } catch {
      if (request === cameraRequest.current) setCamera('unavailable');
    }
  }

  function openScanner() {
    dialog.current?.showModal();
    void requestCamera();
  }

  function finishSession() {
    work.current?.abort();
    stopCamera();
    setText('');
    setBusy(false);
    setMatches(null);
    setMessage(null);
    trigger.current?.focus();
  }

  async function runSearch(input: string | Blob) {
    work.current?.abort();
    const job = new AbortController();
    work.current = job;
    setMatches(null);
    setMessage(null);
    if (typeof input !== 'string' && input.size > 20 * 1024 * 1024) {
      setMessage('tooLarge');
      return;
    }
    setBusy(true);
    try {
      const recognized = typeof input === 'string' ? input : await (await import('../services/passageOcr')).recognizePassage(input, job.signal);
      if (job.signal.aborted) return;
      const verses = await loadCorpus();
      if (job.signal.aborted) return;
      setText(recognized);
      setMatches(findPassage(recognized, verses));
    } catch (error) {
      if (!job.signal.aborted) setMessage(error instanceof Error && error.message === 'ocrUnavailable' ? 'engineUnavailable' : 'failed');
    } finally {
      if (!job.signal.aborted) setBusy(false);
    }
  }

  function capture() {
    const preview = video.current;
    if (!preview?.videoWidth) return;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1800 / Math.max(preview.videoWidth, preview.videoHeight));
    canvas.width = Math.round(preview.videoWidth * scale);
    canvas.height = Math.round(preview.videoHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) return;
    context.drawImage(preview, 0, 0, canvas.width, canvas.height);
    const request = cameraRequest.current;
    canvas.toBlob(image => {
      if (!image || request !== cameraRequest.current || !dialog.current?.open) return;
      stopCamera();
      void runSearch(image);
    }, 'image/jpeg', 0.92);
  }

  return (
    <>
      <button ref={trigger} type="button" onClick={openScanner}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#E6E1D8] px-3 text-sm font-semibold dark:border-[#2C3530]">
        <ScanText size={17} aria-hidden="true" /> {t.scan}
      </button>
      <dialog ref={dialog} onClose={finishSession} aria-labelledby="scanner-title"
        className="m-auto max-h-[90dvh] w-[min(92vw,34rem)] overflow-y-auto rounded-2xl bg-white p-5 text-[#1C1E21] backdrop:bg-black/50 dark:bg-[#1A201D] dark:text-[#ECE9E2]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="scanner-title" className="text-xl font-semibold">{t.scan}</h2>
          <button type="button" autoFocus className="min-h-11 px-2" onClick={() => dialog.current?.close()}>{t.close}</button>
        </div>
        <p className="mb-3 text-sm">{t.instructions}</p>
        <video ref={video} autoPlay muted playsInline className="mb-3 max-h-64 w-full rounded-lg bg-black"
          hidden={camera !== 'ready'} onLoadedData={() => setCanCapture(true)} />
        {camera === 'requesting' && <p role="status">{t.cameraPending}</p>}
        {camera === 'unavailable' && <p role="status">{t.cameraUnavailable}</p>}
        <div className="my-3 flex flex-wrap gap-2">
          {camera === 'ready' ? (
            <button type="button" disabled={busy || !canCapture} onClick={capture} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#0F5C4D] px-3 text-white">
              <Camera size={16} aria-hidden="true" /> {t.capture}
            </button>
          ) : camera !== 'requesting' && (
            <button type="button" onClick={() => void requestCamera()} className="min-h-11 rounded-lg border px-3">{t.camera}</button>
          )}
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border px-3 focus-within:ring-2">
            {t.photo}
            <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) { stopCamera(); void runSearch(file); }
            }} />
          </label>
        </div>
        <form className="space-y-2" onSubmit={event => { event.preventDefault(); void runSearch(text); }}>
          <label className="block">
            {t.text}
            <textarea dir="rtl" lang="ar" value={text} onChange={event => setText(event.target.value)}
              className="mt-1 block w-full resize-y rounded-lg border bg-transparent p-2" />
          </label>
          <button type="submit" disabled={busy || !text.trim()} className="min-h-11 rounded-lg border px-3 disabled:opacity-50">{t.search}</button>
        </form>
        {busy && <p role="status" className="mt-3">{t.processing}</p>}
        {message && <p role="alert" className="mt-3">{t[message]}</p>}
        {matches?.verses.length === 0 && <p role="status" className="mt-3">{t.noMatch}</p>}
        {!!matches?.verses.length && (
          <section aria-label={t.results} className="mt-4 space-y-2">
            <h3 className="font-semibold">{t.results}</h3>
            {matches.approximate && <p className="text-sm" role="status">{t.approximate}</p>}
            {matches.verses.map(row => (
              <button key={`${row.surah}:${row.verse}`} type="button" className="block w-full rounded-lg border p-3 text-start"
                onClick={() => { dialog.current?.close(); onOpenVerse(row.surah, row.verse); }}>
                <bdi>{getSurahSummary(row.surah).transliteration} · {row.surah}:{row.verse}</bdi>
                <span lang="ar" dir="rtl" className="font-arabic-verse mt-1 block text-lg">{row.arabic}</span>
              </button>
            ))}
          </section>
        )}
      </dialog>
    </>
  );
}
