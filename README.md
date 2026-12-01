# ALCORANapp · The Noble Quran

ALCORANapp is a React 19 and Vite Quran reader with all 114 surahs. It supports surah search, verse navigation, reading progress, bookmarks, personal notes, and verse-by-verse recitation. Reading preferences and bookmarks stay in the current browser or Android WebView.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run lint
npm run build
```

The development server listens on port 3000. Vite writes the production website to `dist/`. With JDK 21 and Android SDK 36 available, `npm run android:apk` builds the Capacitor debug APK at `android/app/build/outputs/apk/debug/app-debug.apk`. Quran data and audio requests do not require a Gemini key.

## Interface languages and verse editions

Choose French, English, Arabic, or Fulfulde on first launch. The choice can be changed in the reader settings. Arabic uses a right-to-left layout. The interface language and verse edition are saved independently. Existing bookmarks retain their saved Arabic and French text and any personal notes.

| Content | Source | Fallback |
| --- | --- | --- |
| Uthmani Arabic | AlQuran Cloud `quran-uthmani` | Bundled surah JSON |
| French, Muhammad Hamidullah | AlQuran Cloud `fr.hamidullah` | Bundled Hamidullah text |
| English, Mohammed Marmaduke William Pickthall, *The Meaning of the Glorious Koran* | AlQuran Cloud `en.pickthall` | A per-verse unavailable message when English text cannot be fetched |

The [AlQuran Cloud API](https://alquran.cloud/api) returns Pickthall's full name and edition ID in its [edition metadata](https://api.alquran.cloud/v1/surah/1/en.pickthall). The [provider terms](https://alquran.cloud/terms-and-conditions) require crediting translators by name when republishing and state that translation and recitation rights remain with their creators. The reader credits both translators. English is fetched at runtime and the full English dataset is not bundled. The [Tanzil translation catalogue](https://tanzil.net/trans/) also identifies Pickthall and limits its own translation downloads to non-commercial purposes unless permission is obtained. Verify rights for the specific dataset and jurisdiction before redistributing a translation corpus commercially.

The primary recitation source is the [Islamic Network CDN](https://cdn.islamic.network/). The fallback is [EveryAyah](https://everyayah.com/). The primary path uses the global verse number. The fallback path uses three-digit surah and verse numbers. The provider terms allow personal and educational streaming and explain that reciters may request removal from commercial products.

## Validation

- `npm test` checks all 6,236 global verse numbers, edition and verse order, missing or duplicate entries, mismatched global numbers, French fallback, and basmala handling in surahs 1, 2 and 9.
- Chromium at 390 px and 1,440 px verified the audio reference, visible card, Uthmani text and Pickthall translation for Al-Fatiha 1:1–1:3. The browser decoded actual Alafasy MP3 recordings downloaded from the CDN and served through test routes. The checks advanced playback near the end of each recording and let the browser fire its native ending event. They also checked pause/resume, manual selection, source fallback with EveryAyah recordings and stopping on 1:7. Network failures were injected.
- A separate simulated audio run exercised rapid verse changes, stale events and promise rejections, progress without repeated scrolling, reciter changes and localized errors. Browser checks covered the four interface languages, Arabic RTL, persistence and an existing bookmark. At 360 × 450 px, the card for 2:255 was taller than the viewport. The reader showed its start under the sticky navigation, respected reduced motion and kept its position after clearing the navigation target.

Fulfulde is a draft UI localization. A native reviewer should check the target regional variety and especially **Ɗemngal kuutorgal** (interface language), **Yamre firo** (translation edition), **Seerndu e nokku jipporgal** (filter by place of revelation), **Yahrude janngugol e suura** (reading progress), **Sabbo aaya … seeɗa** (pause verse), **Maanto aaya … nokku janngugol** (set reading position), and the audio and translation errors **Hejtagol ngol waawa fuɗɗaade** and **Firo ndee aaya heɓotaako**. The bookmark onboarding sentence and terms for audio playback, bookmarks and notes also need native review for consistency.

Live browser network requests on production hosting, playback on a physical Android device and native-speaker linguistic review remain to be validated.
