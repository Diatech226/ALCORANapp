# ALCORANapp pour Android

Application native en Java 17 pour Android 7.0 (API 24) et versions ultérieures. Ouvrir la racine dans Android Studio avec le JDK 21 et le SDK Android 36. Le wrapper Gradle est inclus. La première compilation nécessite un accès à Google Maven, Maven Central et JitPack.

## Compilation et tests

```sh
./gradlew assembleDebug testDebugUnitTest lintDebug
```

Sous Windows, utiliser `gradlew.bat`. L’APK de test se trouve dans `app/build/outputs/apk/debug/app-debug.apk`. Installer sur un appareil connecté avec `./gradlew installDebug`.

L’identifiant de test est `com.diatech226.alcoranapp.native`. La version de diffusion conserve `com.diatech226.alcoranapp` et utilise le code de version 2. Pour publier une mise à jour, vérifier le dernier code publié et signer avec la clé appropriée.

## Fonctionnement

- Les 114 sourates et 6 236 versets arabes sont inclus dans `app/src/main/assets/data/surahs`. Recherche par sourate, juz ou lieu de révélation.
- Interface en anglais, arabe et fulfuldé. Les préférences, la position de lecture, les favoris et les notes sont enregistrés via SharedPreferences. Les données de l’ancienne WebView ne sont pas importées automatiquement.
- La traduction anglaise de Pickthall provient de l’API Al Quran Cloud. La récitation utilise MediaPlayer, le CDN Islamic Network et EveryAyah en secours. Ces fonctions nécessitent Internet.
- Le scanner traite les photos localement avec Tesseract4Android. Le modèle arabe vient de [tessdata_best](https://github.com/tesseract-ocr/tessdata_best) via @tesseract.js-data/ara 1.0.0. Sa licence est dans les ressources. L’import d’image et la saisie manuelle restent disponibles sans caméra.

## Vérifications sur appareil

Tester les trois langues et le sens de lecture, la reprise après fermeture, la copie de versets, la récitation continue et le scanner avec autorisation accordée puis refusée. Vérifier la lecture hors ligne et la conservation des notes après redémarrage.
