import { createWorker, OEM, PSM, type Worker as TesseractWorker } from 'tesseract.js';
import workerUrl from 'tesseract.js/dist/worker.min.js?url';
import coreUrl from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';

self.onmessage = async ({ data: image }: MessageEvent<Blob>) => {
  let stage: 'unavailable' | 'invalidImage' = 'unavailable';
  let worker: TesseractWorker | undefined;
  try {
    worker = await new Promise<TesseractWorker>((resolve, reject) => {
      // Tesseract 6 does not reject createWorker for some model errors.
      void createWorker('ara', OEM.LSTM_ONLY, {
        workerPath: workerUrl,
        corePath: coreUrl,
        langPath: new URL('/ocr/', self.location.href).href,
        workerBlobURL: false,
        cacheMethod: 'none',
        errorHandler: reject,
      }).then(resolve, reject);
    });
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    stage = 'invalidImage';
    const { data } = await worker.recognize(image);
    self.postMessage({ text: data.text.trim() });
  } catch {
    self.postMessage({ error: stage });
  } finally {
    await worker?.terminate();
  }
};
