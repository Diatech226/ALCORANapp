# ALCORANapp pour Android

ALCORANapp est un lecteur du Coran développé en Java pour Android 7.0 (API 24) et versions ultérieures. Les 114 sourates et les 6 236 versets arabes sont inclus dans l’application.

## Fonctions disponibles

| Fonction | Connexion Internet |
| --- | --- |
| Lecture du texte arabe, recherche par nom ou numéro de sourate, filtres par juz et lieu de révélation | Non |
| Favoris, notes personnelles, position de lecture et préférences | Non |
| Recherche de passages arabes par saisie, photo ou import d’image | Non |
| Traduction anglaise de Pickthall via Al Quran Cloud | Oui |
| Récitation verset par verset via Islamic Network, avec EveryAyah en secours | Oui |

L’interface est disponible en anglais, en arabe (de droite à gauche) et en fulfuldé. Le choix de la langue de l’interface est indépendant de la traduction des versets.

Le scanner utilise Tesseract4Android sur l’appareil. Les images restent locales. Si l’accès à la caméra est refusé, on peut importer une image ou saisir le passage. Les correspondances approximatives sont signalées et doivent être vérifiées.

## Ouvrir le projet dans Android Studio

1. Cloner le dépôt et ouvrir le dossier contenant `settings.gradle`.

   ```sh
   git clone https://github.com/Diatech226/ALCORANapp.git
   cd ALCORANapp
   ```

2. Dans le gestionnaire de SDK, installer Android SDK Platform 36 et Android SDK Build-Tools 35.0.0.
3. Sélectionner le JDK 21 pour Gradle et synchroniser le projet. Le code source cible Java 17. Le wrapper fourni utilise Gradle 8.14.3.
4. Sélectionner le module `app`, choisir un téléphone ou un émulateur et lancer **Run**.

La première compilation télécharge Gradle et les dépendances depuis Google Maven, Maven Central, le portail des plugins Gradle et JitPack. Node.js et npm ne sont pas nécessaires.

## Compiler et vérifier en ligne de commande

Depuis la racine, avec `JAVA_HOME` pointant vers le JDK 21 et le chemin du SDK configuré via `ANDROID_HOME` ou `sdk.dir` dans `local.properties`, exécuter la commande adaptée au système.

**Linux et macOS**

```sh
./gradlew clean assembleDebug testDebugUnitTest lintDebug
```

**Windows PowerShell**

```powershell
.\gradlew.bat clean assembleDebug testDebugUnitTest lintDebug
```

| Résultat | Chemin |
| --- | --- |
| APK de test | `app/build/outputs/apk/debug/app-debug.apk` |
| Rapport des tests unitaires | `app/build/reports/tests/testDebugUnitTest/index.html` |
| Rapport Android Lint | `app/build/reports/lint-results-debug.html` |

Pour installer l’APK sur un émulateur démarré ou un téléphone avec le débogage USB autorisé, lancer `./gradlew installDebug` ou `.\gradlew.bat installDebug` sous Windows.

Les tests unitaires vérifient la numérotation des versets, les adresses audio, la recherche de passages et le traitement de la traduction. Sur appareil, vérifier aussi le défilement et le surlignage pendant la récitation, les filtres par juz, le refus de la caméra, la lecture hors connexion et la conservation des notes après redémarrage.

## Données et mise à jour

- Les sourates sont dans [les ressources locales](app/src/main/assets/data/surahs). Le modèle OCR arabe provient de [tessdata_best](https://github.com/tesseract-ocr/tessdata_best) via `@tesseract.js-data/ara@1.0.0`. Voir la [licence du modèle](app/src/main/assets/tessdata-LICENSE.txt).
- L’application stocke les données personnelles dans `SharedPreferences`. Les favoris et les notes de l’ancienne WebView ne sont pas importés automatiquement.
- La variante de test utilise `com.diatech226.alcoranapp.native` et possède ses propres données. La variante de diffusion utilise `com.diatech226.alcoranapp`. Avant publication, vérifier le code de version dans [app/build.gradle](app/build.gradle) et signer avec la clé de diffusion appropriée.
