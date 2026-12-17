# ALCORANapp pour Android

ALCORANapp est un lecteur du Coran développé en Java pour Android 7.0 (API 24) et versions ultérieures. Les 114 sourates et les 6 236 versets arabes sont inclus dans l’application.

## Fonctions disponibles

| Fonction | Connexion Internet |
| --- | --- |
| Lecture du texte arabe, recherche par nom ou numéro de sourate, filtres par juz et lieu de révélation | Non |
| Favoris, notes personnelles, position de lecture et préférences | Non |
| Recherche de passages arabes par saisie, photo ou import d’image | Non |
| Dictée en arabe avec le service vocal Android | Selon le service et les langues installées |
| Traduction anglaise de Pickthall via Al Quran Cloud | Oui |
| Récitation verset par verset via Islamic Network, avec EveryAyah en secours | Oui |

L’interface est disponible en anglais, en arabe (de droite à gauche) et en fulfuldé. Le choix de la langue de l’interface est indépendant de la traduction des versets.

Le scanner utilise Tesseract4Android sur l’appareil. Les images restent locales. Si l’accès à la caméra est refusé, on peut importer une image ou saisir le passage. Les correspondances approximatives sont signalées et doivent être vérifiées.

## Rechercher un verset au microphone

1. Dans l’index ou le lecteur, ouvrir la recherche 🎙 puis choisir **Speak in Arabic** ou **تحدّث بالعربية**. La récitation en cours se met en pause.
2. Dicter quelques mots en arabe, par exemple **وأقيموا الصلاة وآتوا الزكاة**. La recherche démarre dès réception du texte. Parmi les résultats attendus figure Al-Baqara 2:43.
3. Si nécessaire, modifier la transcription et relancer la recherche. Toucher un résultat pour ouvrir le verset.

La recherche compare jusqu’à cinq transcriptions proposées par Android. Elle privilégie les correspondances exactes, puis les passages les plus longs à qualité égale. En cas d’égalité, elle conserve l’ordre des propositions du service vocal. Une transcription trop courte reste modifiable. Pour lancer la recherche, dicter au moins deux mots totalisant cinq lettres ou plus.

Si la dictée est annulée, indisponible ou ne détecte aucun texte arabe, la récitation reprend uniquement si elle était en cours ou en chargement avant la dictée. Après une dictée réussie, elle reste en pause pour permettre la consultation des résultats.

L’application transmet la demande de dictée au service vocal Android et reçoit du texte. Elle demande le traitement hors connexion, mais le service peut envoyer l’audio à ses serveurs selon sa configuration. Si la dictée est indisponible, utiliser la saisie ou une image. La caméra est demandée uniquement pour prendre une photo.

La recherche accepte plusieurs graphies arabes sans modifier les versets affichés. L’index des sourates accepte les chiffres occidentaux, arabes et persans, par exemple **112**, **١١٢** et **۱۱۲**.

## Lire, annoter et écouter

- **Reprendre la lecture** — Pendant le défilement manuel, l’application mémorise le premier verset visible. Pour choisir un verset précis, ouvrir son menu et enregistrer la position. La récitation actualise aussi la position quand la sourate en cours est affichée.
- **Gérer les favoris et les notes** — Toucher un verset dans le lecteur ou faire un appui long dans la liste des favoris et notes. Une étoile ★ indique un favori. Retirer l’étoile conserve la note. Pour effacer la note, enregistrer un texte vide. Le verset disparaît de cette liste lorsqu’il ne contient plus de note et ne figure plus parmi les favoris.
- **Copier un verset** — La copie inclut le texte arabe et sa référence. Si la traduction est activée, l’application cherche le texte anglais correspondant, y compris depuis les favoris. En cas d’indisponibilité, elle signale le problème et copie le texte arabe avec sa référence.
- **Écouter une sourate** — Choisir l’un des cinq récitateurs dans les paramètres. Le lecteur conserve la récitation lors d’une rotation de l’écran. Si les deux sources audio échouent, le lecteur se ferme et un message apparaît.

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

## Vérifier les fonctionnalités

Les [tests unitaires](app/src/test/java/com/diatech226/alcoranapp) couvrent les références des 6 236 versets, la construction des adresses audio, la recherche de passages, la validation des traductions, la conservation des notes et le format du texte copié.

### Contrôles sur téléphone ou émulateur

| Scénario | Résultat attendu |
| --- | --- |
| Faire défiler une sourate sans audio, puis reprendre la lecture depuis l’index | La lecture reprend au premier verset visible mémorisé. |
| Annoter un favori, le retirer des favoris et redémarrer | La note reste accessible sans étoile. |
| Activer la traduction et copier un favori d’une autre sourate | Le texte anglais disponible correspond à la référence copiée. |
| Tourner l’écran pendant une récitation | Le son continue et le verset actif reste surligné dans le lecteur. |
| Passer hors connexion et lancer une nouvelle récitation | Après l’échec des deux sources, un message apparaît. La lecture du texte arabe reste possible. |
| Refuser l’accès à la caméra | L’import d’image et la saisie manuelle restent disponibles. |

## Organisation du code

Les cinq classes Java se trouvent dans [le module Android](app/src/main/java/com/diatech226/alcoranapp).

| Classe | Rôle |
| --- | --- |
| `MainActivity` | Écrans, réglages, navigation et sauvegarde de la position |
| `QuranRepository` | Chargement des sourates, recherche et vérification de la traduction |
| `ReadingEntry` | Gestion des favoris et des notes, mise en forme du texte copié |
| `RecitationPlayer` | Lecture audio avec MediaPlayer et conservation du lecteur via ViewModel |
| `NativeOcr` | Préparation des images et reconnaissance du texte arabe |

## Données et mise à jour

- Les sourates sont dans [les ressources locales](app/src/main/assets/data/surahs). Le modèle OCR arabe provient de [tessdata_best](https://github.com/tesseract-ocr/tessdata_best) via `@tesseract.js-data/ara@1.0.0`. Voir la [licence du modèle](app/src/main/assets/tessdata-LICENSE.txt).
- L’application stocke les données personnelles dans `SharedPreferences`. Les favoris et les notes de l’ancienne WebView ne sont pas importés automatiquement.
- La variante de test utilise `com.diatech226.alcoranapp.native` et possède ses propres données. La variante de diffusion utilise `com.diatech226.alcoranapp`. Avant publication, vérifier le code de version dans [app/build.gradle](app/build.gradle) et signer avec la clé de diffusion appropriée.
