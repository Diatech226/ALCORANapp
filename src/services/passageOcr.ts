type OcrResult = { text: string } | { error: 'unavailable' | 'invalidImage' };

export function recognizePassage(image: Blob, signal: AbortSignal): Promise<string> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    // Owning the OCR worker lets us terminate it and its Tesseract subworker,
    // including while the model or the engine is still loading.
    const worker = new Worker(new URL('./passageOcr.worker.ts', import.meta.url), { type: 'module' });
    function finish(error: unknown, text?: string) {
      worker.terminate();
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      if (error) reject(error);
      else resolve(text ?? '');
    }
    function abort() {
      finish(signal.reason);
    }
    const timer = setTimeout(() => finish(new Error('ocrUnavailable')), 45_000);
    signal.addEventListener('abort', abort, { once: true });
    worker.onmessage = ({ data }: MessageEvent<OcrResult>) => {
      if ('error' in data) finish(new Error(data.error === 'unavailable' ? 'ocrUnavailable' : 'ocrInvalidImage'));
      else finish(null, data.text);
    };
    worker.onerror = event => {
      event.preventDefault();
      finish(new Error('ocrUnavailable'));
    };
    worker.onmessageerror = () => finish(new Error('ocrUnavailable'));
    try {
      worker.postMessage(image);
    } catch (error) {
      finish(error);
    }
  });
}
