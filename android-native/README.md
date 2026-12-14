# ALCORANapp for Android · Java

Open this directory in Android Studio, with the rest of the repository alongside it. This project uses native Java views, RecyclerView, MediaPlayer, and Tesseract4Android. It builds with Gradle, JDK 21 and Android SDK 36. The Java build uses the checked-in Quran data in `../public/data/surahs/` and does not require Node.js.

## Verify from PowerShell

```powershell
cd android-native
.\gradlew.bat :app:compileDebugJavaWithJavac :app:testDebugUnitTest :app:lintDebug
```

On Linux or macOS use `./gradlew`. For installation on a test device, choose **Run** in Android Studio with the `debug` build variant. Debug uses the separate application ID `com.diatech226.alcoranapp.native` so it can coexist with the Capacitor version. A release uses `com.diatech226.alcoranapp`; verify your signing key and version code separately before distribution.

## Features

- The 114 surahs and their Arabic verses are available locally. The index can search and filter by juz and revelation. Pickthall's translation is fetched independently when enabled.
- Reading position, bookmarks, notes and preferences are stored in native SharedPreferences. The native app starts with a separate store. Existing WebView bookmarks and notes are not automatically imported.
- English, Arabic (right-to-left) and Fulfulde are based on the existing interface dictionaries. The Java interface uses Android font families and native controls.
- MediaPlayer plays recitations verse by verse, tries EveryAyah if the primary source fails and highlights the active verse. The first touch after language selection shows the silent Arabic welcome toast.
- The scanner requests camera access on opening, with system camera capture and image import available as separate actions. Tesseract recognizes Arabic locally, with a manual text search and marked approximate suggestions. No image is sent to a server. Pickthall and recitations still depend on their online providers.
- The bundled Arabic OCR model is from [tessdata](https://github.com/tesseract-ocr/tessdata_best) through `@tesseract.js-data/ara@1.0.0`, and its license is included under the app's assets.

The existing React web app remains available from the repository root. The translated Fulfulde strings and the native camera, recitation and OCR flows should be confirmed on a physical Android device.
