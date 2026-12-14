# ALCORANapp · The Noble Quran

ALCORANapp is a React 19 Quran reader with 114 surahs, verse navigation, bookmarks, personal notes, and verse-by-verse recitation. Reading position and preferences are stored in the browser or Android WebView.

A separate [native Android project in Java](android-native/README.md) is available for Android Studio. It shares the bundled Quran data with the web app.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm run lint
npm test
npm run build
npm run preview
```

The development server listens on port 3000. The production website is built in `dist/`. Use JDK 21 and Android SDK 36 with `npm run android:apk` to build a Capacitor debug APK at `android/app/build/outputs/apk/debug/app-debug.apk`. The app requires no Gemini key.

## Languages and verse editions

The confirmed interface languages are **English**, **العربية** (Arabic, right-to-left), and **Fulfulde**. The fourth interface language is awaiting confirmation. First launch, reading settings, and the index use the same language list. Existing French preferences prompt once for a new language. Reading progress, bookmarks and user notes are preserved. Legacy bookmark translations are no longer displayed.

The interface language does not change the Quran text or choose an edition. The reading settings let users show or hide the verse translation.

| Content | Published edition | Offline behavior |
| --- | --- | --- |
| Arabic Quran text | AlQuran Cloud `quran-uthmani`, Uthmani script | Bundled Arabic verses |
| English translation | AlQuran Cloud `en.pickthall`, Mohammed Marmaduke William Pickthall, *The Meaning of the Glorious Koran* | Localized unavailable message per verse |

The [provider's edition metadata](https://api.alquran.cloud/v1/surah/1/en.pickthall) identifies Pickthall by name. The app fetches his edition at runtime and credits him in the reader and in copied translated verses. See the [AlQuran Cloud terms](https://alquran.cloud/terms-and-conditions) for attribution, translation rights and recitation use. The project does not bundle Pickthall's edition.

Audio uses the [Islamic Network CDN](https://cdn.islamic.network/) as its primary source, with [EveryAyah](https://everyayah.com/) as a fallback. The player follows the surah and verse of the source that actually starts playing. The primary URL uses the global verse number, and the fallback uses the surah and verse numbers.

## Welcome and passage scanner

- After choosing an interface language, the first tap shows **السلام عليكم** as a silent welcome toast for four seconds. The app remembers locally that the welcome has been shown.
- **Scan a Quran passage** requests camera access as soon as the scanner opens. On the web, camera access requires HTTPS or localhost. On Android the WebView requests the camera permission declared in the manifest. The scanner never requests microphone access. If the camera is denied or unavailable, import an image with the system file picker.
- Frame a short Arabic passage or import a sharp, tightly cropped photo. Tesseract.js and its Arabic model run on the device. Images are not uploaded. Edit the recognized text if needed, then select a matching reference to open the original verse and its translation when available. Multiple references are listed when the passage is ambiguous. If there is no exact match, the scanner can suggest verses for a single-letter OCR error in a query of three or more words. Suggestions are marked for manual verification. The OCR engine, model and search index are bundled; the Pickthall translation still uses the edition provider.

## Production hosting

Run `npm ci`, `npm run lint`, `npm test`, and `npm run build`. Publish the complete `dist/` directory at the site root over HTTPS. Keep the `ocr/`, `assets/`, and `data/` directories together with `index.html`. Deploy the output as a unit so the HTML and the hashed JavaScript assets refer to the same build.

After deployment, check that camera permission is requested on the first scanner opening, photo import works after refusal, and typing an Arabic passage still works when the OCR model fails to load. Verify camera permission and capture again in the Android WebView before publishing an Android release.

## Validation

`npm test` checks all 6,236 global verse numbers, out-of-order and invalid edition data, and basmala handling in surahs 1, 2 and 9. It renders the production verse text component and checks that the displayed and copied content use the same translation, including the localized fallback for a missing verse.

The production build was exercised in Chromium at 390 px and 1,440 px. Al-Fatiha 1:1–1:3 were played with actual Alafasy recordings from the primary CDN delivered through test routes. The second verse began outside the viewport. The tests compared the media reference, highlighted card, Arabic, Pickthall text and copied payload. The browser reached the native end of each recording after a seek near the end. EveryAyah fallback used actual recordings and an injected primary failure. Tests also exercised pause/resume, manual selection and the last verse.

Simulated audio events covered rapid verse selection, stale events, reciter changes and progress updates. Browser checks exercised onboarding and persisted preferences for the three confirmed languages, Arabic direction, existing saved notes, and a blocked translation endpoint. Clipboard writes were intercepted to validate the text passed by the Copy button.

The Fulfulde interface needs native review for dialect consistency, especially **Ɗemngal kuutoragol** (interface language), **Seerndu e nokku jipporgal** (filter by place of revelation), **Firo aayeeje** (verse translation), **Heɗo sura oo** versus **Heɗo aaya …** (listen to the surah versus a verse), **Sabbo aaya … seeɗa** (pause a verse), and the errors **Hejtagol ngol waawa fuɗɗaade** and **Firo ndee aaya heɓotaako**. Check the preferred vocabulary for bookmarks, as the current strings include both **maandorde** and **maandere**.

Physical Android testing still needs to cover playback, fallback, clipboard and scroll behavior in the WebView.
