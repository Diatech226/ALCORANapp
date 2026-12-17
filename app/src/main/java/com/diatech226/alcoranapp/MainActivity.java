package com.diatech226.alcoranapp;

import android.Manifest;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.ClipboardManager;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognizerIntent;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.Spinner;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.FileProvider;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.recyclerview.widget.DiffUtil;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public final class MainActivity extends ComponentActivity {
    private static final String PICKTHALL = "Mohammed Marmaduke William Pickthall";
    private static final String BASMALA = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
    private final ExecutorService network = Executors.newFixedThreadPool(2);
    private final ExecutorService scanning = Executors.newSingleThreadExecutor();
    private QuranRepository quran;
    private RecitationPlayer player;
    private SharedPreferences prefs, bookmarks;
    private JSONObject strings = new JSONObject();
    private String language = "", screen = "index";
    private LinearLayout root, controls, playerBar, playerContainer;
    private ProgressBar audioProgress;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable updateAudioProgress = new Runnable() {
        @Override public void run() {
            if (audioProgress == null || player == null) return;
            audioProgress.setProgress(player.progress());
            if (player.playing()) handler.postDelayed(this, 250);
        }
    };
    private RecyclerView list;
    private RowAdapter adapter;
    private List<QuranRepository.Verse> reading = Collections.emptyList();
    private Map<Integer, String> translations = Collections.emptyMap();
    private int surah = 1, currentVerse = 1, viewGeneration;
    private boolean translationLoading;
    private int bg, ink, muted, accent, panel;
    private String search = "";
    private int juz, revelation;
    private boolean notesOnly;
    private AlertDialog noteDialog;
    private EditText noteDraft;
    private String noteKey;
    private AlertDialog scanner;
    private String lastSearch;
    private int resultPage;
    private static final int PAGE_SIZE = 12;
    private EditText scannerText;
    private TextView scannerStatus;
    private LinearLayout scannerResults;
    private Future<?> scanJob;
    private NativeOcr ocr;
    private int scanGeneration;
    private File cameraFile;
    private File scanningPhoto;
    private final ActivityResultLauncher<Intent> dictation = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(), result -> {
                if (player == null) return;
                if (scanner == null || !scanner.isShowing() || result.getResultCode() != RESULT_OK) {
                    player.endDictation(true);
                    return;
                }
                Intent data = result.getData();
                List<String> options = data == null ? null :
                        data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                if (options == null || options.isEmpty()) {
                    noSpeech();
                    return;
                }
                scan(null, null, null, 0, options);
            });
    private boolean rootAfterRestore;

    private final ActivityResultLauncher<String> cameraPermission = registerForActivityResult(
            new ActivityResultContracts.RequestPermission(), this::onCameraPermission);
    private final ActivityResultLauncher<Uri> capture = registerForActivityResult(
            new ActivityResultContracts.TakePicture(), success -> {
                File photo = cameraFile;
                cameraFile = null;
                if (photo == null) return;
                if (success && scanner != null && scanner.isShowing()) scan(Uri.fromFile(photo), "", photo);
                else photo.delete();
            });
    private final ActivityResultLauncher<String[]> pickImage = registerForActivityResult(
            new ActivityResultContracts.OpenDocument(), uri -> {
                if (uri != null && scanner != null && scanner.isShowing()) scan(uri, "");
            });

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (!"index".equals(screen) && !language.isEmpty()) showIndex();
                else finish();
            }
        });
        prefs = getSharedPreferences("native-settings", MODE_PRIVATE);
        bookmarks = getSharedPreferences("native-bookmarks", MODE_PRIVATE);
        try {
            quran = new QuranRepository(getAssets()::open);
        } catch (Exception error) {
            dialogBuilder().setMessage("The Quran data could not be opened.")
                    .setPositiveButton(android.R.string.ok, (dialog, which) -> finish()).show();
            return;
        }
        player = new androidx.lifecycle.ViewModelProvider(this).get(RecitationPlayer.class);
        RecitationPlayer.Listener playbackListener = new RecitationPlayer.Listener() {
            @Override public void changed() { refreshPlayer(); }
            @Override public void started(QuranRepository.Verse verse) {
                if ("reader".equals(screen) && verse.surah() == surah) {
                    remember(verse.surah(), verse.number());
                    scrollTo(verse.number() - 1);
                }
            }
            @Override public void ended(QuranRepository.Verse verse) { skip(1, false); }
            @Override public void failed() { toast(t("audioUnavailable", "Unable to play the recitation.")); }
        };
        language = prefs.getString("language", "");
        if (state != null) {
            surah = state.getInt("surah", 1);
            currentVerse = state.getInt("verse", 1);
            screen = state.getString("screen", "index");
            String image = state.getString("cameraFile");
            if (image != null) cameraFile = new File(image);
            if (state.getBoolean("scanner")) rootAfterRestore = true;
        }
        if (language.isEmpty()) onboarding();
        else {
            loadLanguage();
            if ("reader".equals(screen)) openSurah(surah, currentVerse);
            else if ("bookmarks".equals(screen)) showBookmarks();
            else showIndex();
            if (rootAfterRestore) {
                showScanner();
                scannerText.setText(state.getString("scannerText", ""));
                String query = state.getString("lastSearch");
                if (query != null) scan(null, query, null, state.getInt("page", 0));
            } else if (state != null && state.containsKey("noteKey")) {
                editNote(state.getString("noteKey"), state.getString("noteDraft"));
            }
        }
        player.attach(playbackListener);
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        state.putString("screen", screen);
        state.putInt("surah", surah);
        state.putInt("verse", currentVerse);
        if (scanner != null && scanner.isShowing()) {
            state.putBoolean("scanner", true);
            state.putString("scannerText", scannerText.getText().toString());
            state.putString("lastSearch", lastSearch);
            state.putInt("page", resultPage);
        }
        if (noteDialog != null && noteDialog.isShowing()) {
            state.putString("noteKey", noteKey);
            state.putString("noteDraft", noteDraft.getText().toString());
        }
        if (cameraFile != null) state.putString("cameraFile", cameraFile.getAbsolutePath());
        super.onSaveInstanceState(state);
    }

    @Override public boolean dispatchTouchEvent(MotionEvent event) {
        if (prefs != null && !language.isEmpty() && event.getActionMasked() == MotionEvent.ACTION_DOWN
                && !prefs.getBoolean("welcome-shown", false)) {
            prefs.edit().putBoolean("welcome-shown", true).apply();
            toast("السلام عليكم");
        }
        return super.dispatchTouchEvent(event);
    }

    private void onboarding() {
        base(false);
        TextView heading = label("Choose your language", 27);
        heading.setGravity(Gravity.CENTER);
        root.addView(heading);
        for (int i = 0; i < quran.languages.length(); i++) {
            JSONObject entry = quran.languages.optJSONObject(i);
            root.addView(button(entry.optString("nativeName"), () -> {
                language = entry.optString("id");
                prefs.edit().putString("language", language).apply();
                loadLanguage();
                showIndex();
            }));
        }
    }

    private void loadLanguage() {
        for (int i = 0; i < quran.languages.length(); i++) {
            JSONObject entry = quran.languages.optJSONObject(i);
            if (language.equals(entry.optString("id"))) strings = entry.optJSONObject("translations");
        }
    }

    private String t(String key, String fallback) { return strings.optString(key, fallback); }

    private String local(String english, String arabic, String fulfulde) {
        return switch (language) { case "ar" -> arabic; case "ff" -> fulfulde; default -> english; };
    }

    private void base(boolean navigation) {
        viewGeneration++;
        boolean dark = prefs.getBoolean("dark", false);
        bg = Color.parseColor(dark ? "#111713" : "#FAF8F5");
        panel = Color.parseColor(dark ? "#202B24" : "#FFFFFF");
        ink = Color.parseColor(dark ? "#F3F1EA" : "#1C1E21");
        muted = Color.parseColor(dark ? "#BCCBC2" : "#43544B");
        accent = Color.parseColor(dark ? "#88DCB4" : "#0F5C4D");
        root = column();
        root.setBackgroundColor(bg);
        root.setLayoutDirection("ar".equals(language) ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        root.setPadding(dp(12), dp(8), dp(12), dp(8));
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, insets) -> {
            var safe = insets.getInsets(WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            view.setPadding(safe.left + dp(12), safe.top + dp(8), safe.right + dp(12), safe.bottom + dp(8));
            return insets;
        });
        setContentView(root);
        root.requestApplyInsets();
        controls = column();
        list = null;
        adapter = null;
        handler.removeCallbacks(updateAudioProgress);
        playerBar = null;
        audioProgress = null;
        if (!navigation) return;
        LinearLayout nav = new LinearLayout(this);
        compact(nav, t("navSurahsShort", "Surahs"), this::showIndex);
        compact(nav, t("navBookmarks", "Bookmarks"), this::showBookmarks);
        compact(nav, t("readingSettings", "Settings"), this::showSettings);
        root.addView(nav);
        root.addView(controls);
    }

    private void makeList() {
        list = new RecyclerView(this);
        list.setLayoutManager(new LinearLayoutManager(this));
        adapter = new RowAdapter();
        list.setAdapter(adapter);
        root.addView(list, new LinearLayout.LayoutParams(-1, 0, 1));
        playerContainer = column();
        audioProgress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        audioProgress.setMax(1000);
        audioProgress.setProgressTintList(ColorStateList.valueOf(accent));
        playerContainer.addView(audioProgress, new LinearLayout.LayoutParams(-1, dp(4)));
        playerBar = new LinearLayout(this);
        playerContainer.addView(playerBar);
        root.addView(playerContainer);
        refreshPlayer();
    }

    private void showIndex() {
        screen = "index";
        base(true);
        controls.addView(label(t("titleSurahs", "Surah index"), 25));
        LinearLayout actions = new LinearLayout(this);
        compact(actions, t("continueReading", "Continue reading"), () ->
                openSurah(prefs.getInt("surah", 1), prefs.getInt("verse", 1)));
        compact(actions, local("🎙 Find verse", "🎙 بحث عن آية", "🎙 Yiylo aaya"), this::showScanner);
        compact(actions, t("quickAccess", "Quick access"), this::quickAccess);
        controls.addView(actions);
        EditText query = field(t("searchPlaceholder", "Search by name or number"), search);
        query.setSingleLine(true);
        controls.addView(query);
        LinearLayout filters = new LinearLayout(this);
        ArrayList<String> juzItems = new ArrayList<>();
        juzItems.add(t("allJuz", "All juz"));
        for (int i = 1; i <= 30; i++) juzItems.add(t("juz", "Juz") + " " + i);
        addSelect(filters, juzItems.toArray(new String[0]), juz, i -> { juz = i; updateIndex(); });
        addSelect(filters, new String[] {t("filterAll", "All"), t("filterMeccan", "Meccan"), t("filterMedinan", "Medinan")},
                revelation, i -> { revelation = i; updateIndex(); });
        controls.addView(filters);
        makeList();
        watch(query, value -> { search = value; updateIndex(); });
        updateIndex();
    }

    private void quickAccess() {
        int[] ids = {1, 18, 36, 55, 67, 112};
        String[] choices = new String[ids.length];
        for (int i = 0; i < ids.length; i++) choices[i] = quran.surahs.get(ids[i] - 1).name();
        dialogBuilder().setTitle(t("quickAccess", "Quick access"))
                .setItems(choices, (dialog, index) -> openSurah(ids[index], 1)).show();
    }

    private void updateIndex() {
        if (!"index".equals(screen) || adapter == null) return;
        String query = QuranRepository.normalizeDigits(search.trim()).toLowerCase(java.util.Locale.ROOT);
        String plain = java.text.Normalizer.normalize(query, java.text.Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        String arabic = QuranRepository.normalizeArabic(query, true);
        List<Row> rows = new ArrayList<>();
        for (QuranRepository.Surah entry : quran.surahs) {
            if (juz > 0 && !entry.starts().containsKey(juz)) continue;
            if (revelation != 0 && (revelation == 1) != "Mecquoise".equals(entry.revelation())) continue;
            String name = java.text.Normalizer.normalize(entry.name().toLowerCase(java.util.Locale.ROOT),
                    java.text.Normalizer.Form.NFD).replaceAll("\\p{M}", "");
            if (!query.isEmpty() && !name.contains(plain) && !String.valueOf(entry.number()).equals(query)
                    && (arabic.isEmpty() || !QuranRepository.normalizeArabic(entry.arabic(), true).contains(arabic))) continue;
            int start = entry.starts().getOrDefault(juz, 1);
            rows.add(new Row(entry.number() + ". " + entry.name(), entry.arabic(), "",
                    () -> openSurah(entry.number(), start), null));
        }
        if (rows.isEmpty()) rows.add(new Row(t("noSurahFound", "No matching surahs"), "", "", null, null));
        adapter.set(rows);
    }

    private void openSurah(int number, int verse) {
        surah = number;
        currentVerse = verse;
        screen = "reader";
        try { reading = quran.verses(number); }
        catch (Exception error) { showIndex(); toast(t("surahUnavailable", "Unable to load the surah.")); return; }
        remember(number, verse);
        base(true);
        QuranRepository.Surah chapter = quran.surahs.get(number - 1);
        LinearLayout title = new LinearLayout(this);
        Button previous = button("‹", () -> openSurah(number - 1, 1));
        previous.setContentDescription(local("Previous surah", "السورة السابقة", "Suura ɓennunde"));
        previous.setEnabled(number > 1);
        title.addView(previous);
        title.addView(label(chapter.name() + " · " + chapter.arabic(), 22), new LinearLayout.LayoutParams(0, -2, 1));
        Button next = button("›", () -> openSurah(number + 1, 1));
        next.setContentDescription(local("Next surah", "السورة التالية", "Suura aroore"));
        next.setEnabled(number < quran.surahs.size());
        title.addView(next);
        controls.addView(title);
        if (showsTranslation()) {
            TextView credit = label(local("English translation", "الترجمة الإنجليزية", "Firo Engeleere")
                    + " · \u2066" + PICKTHALL + "\u2069", 13);
            controls.addView(credit);
        }
        if (number != 1 && number != 9) {
            TextView basmala = label(BASMALA, 21);
            basmala.setGravity(Gravity.CENTER);
            controls.addView(basmala);
        }
        LinearLayout actions = new LinearLayout(this);
        compact(actions, t("listenSurah", "Listen to the surah"), () -> play(reading.get(0)));
        compact(actions, t("jumpToVerse", "Go to verse"), this::jump);
        compact(actions, local("🎙 Search", "🎙 بحث", "🎙 Yiylo"), this::showScanner);
        controls.addView(actions);
        makeList();
        list.addOnScrollListener(new RecyclerView.OnScrollListener() {
            private boolean manual;
            @Override public void onScrollStateChanged(RecyclerView view, int state) {
                if (state == RecyclerView.SCROLL_STATE_DRAGGING) manual = true;
                if (state == RecyclerView.SCROLL_STATE_IDLE) manual = false;
            }
            @Override public void onScrolled(RecyclerView view, int dx, int dy) {
                if (!manual || dy == 0 || view != list || !"reader".equals(screen)) return;
                var manager = (LinearLayoutManager) view.getLayoutManager();
                int index = manager.findFirstVisibleItemPosition();
                if (index >= 0 && index < reading.size() && currentVerse != index + 1)
                    remember(number, index + 1);
            }
        });
        translations = Collections.emptyMap();
        translationLoading = showsTranslation();
        updateReader();
        scrollTo(verse - 1);
        if (!translationLoading) return;
        int generation = viewGeneration;
        network.execute(() -> {
            Map<Integer, String> data;
            try { data = quran.translations(number); }
            catch (Exception error) { data = Collections.emptyMap(); }
            Map<Integer, String> result = data;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed() || generation != viewGeneration) return;
                translationLoading = false;
                translations = result;
                updateReader();
            });
        });
    }

    private boolean showsTranslation() { return prefs.getBoolean("translation", true); }

    private void updateReader() {
        if (!"reader".equals(screen) || adapter == null) return;
        List<Row> rows = new ArrayList<>();
        for (QuranRepository.Verse verse : reading) {
            String ref = reference(verse);
            String translation = showsTranslation() ? translations.getOrDefault(verse.number(),
                    translationLoading ? local("Loading translation…", "جارٍ تحميل الترجمة…", "Ina loowa firo…")
                            : t("editionUnavailable", "Translation unavailable.")) : "";
            rows.add(new Row(ref, verse.arabic(), translation, () -> verseActions(verse), verse));
        }
        adapter.set(rows);
    }

    private void jump() {
        String[] options = new String[reading.size()];
        for (int i = 0; i < options.length; i++) options[i] = reference(reading.get(i));
        dialogBuilder().setTitle(t("jumpToVerse", "Go to verse"))
                .setItems(options, (dialog, which) -> { remember(surah, which + 1); scrollTo(which); }).show();
    }

    private void verseActions(QuranRepository.Verse verse) {
        String ref = reference(verse);
        boolean saved = entry(ref).marked();
        String[] options = {local("Listen to verse", "استمع إلى الآية", "Heɗo aaya") + " " + ref,
                t("currentPosition", "Reading position"),
                saved ? t("removeBookmark", "Remove bookmark") : t("addBookmark", "Add bookmark"),
                t("personalNote", "Personal note"), t("copyVerse", "Copy verse")};
        dialogBuilder().setTitle(ref).setItems(options, (dialog, which) -> {
            switch (which) {
                case 0 -> play(verse);
                case 1 -> { remember(verse.surah(), verse.number()); toast(t("savedPositionLabel", "Saved position")); }
                case 2 -> {
                    storeEntry(ref, entry(ref).toggle());
                    if ("bookmarks".equals(screen)) showBookmarks();
                }
                case 3 -> editNote(ref);
                case 4 -> copyVerse(verse);
            }
        }).show();
    }

    private int copyRequest;

    private void copyVerse(QuranRepository.Verse verse) {
        int request = ++copyRequest;
        if (!showsTranslation()) {
            writeClipboard(verse, null);
            return;
        }
        String cached = verse.surah() == surah ? translations.get(verse.number()) : null;
        if (cached != null) {
            writeClipboard(verse, cached);
            return;
        }
        int generation = viewGeneration;
        network.execute(() -> {
            String text;
            try { text = quran.translations(verse.surah()).get(verse.number()); }
            catch (Exception unavailable) { text = null; }
            String translation = text;
            runOnUiThread(() -> {
                if (isDestroyed() || isFinishing() || generation != viewGeneration || request != copyRequest) return;
                if (translation == null) toast(t("editionUnavailable", "Translation unavailable."));
                writeClipboard(verse, translation);
            });
        });
    }

    private void writeClipboard(QuranRepository.Verse verse, String translation) {
        getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText(
                reference(verse), ReadingEntry.clipboard(verse, translation, PICKTHALL)));
    }

    private ReadingEntry entry(String ref) {
        boolean marked = bookmarks.contains(ref);
        return new ReadingEntry(marked, bookmarks.getString(marked ? ref : ReadingEntry.noteKey(ref), ""));
    }

    private void storeEntry(String ref, ReadingEntry value) {
        var editor = bookmarks.edit().remove(ref).remove(ReadingEntry.noteKey(ref));
        if (value.keep()) editor.putString(value.key(ref), value.note());
        editor.apply();
    }

    private void editNote(String key) {
        editNote(key, entry(key).note());
    }

    private void editNote(String key, String draft) {
        noteKey = key;
        noteDraft = field(t("personalNote", "Personal note"), draft);
        EditText note = noteDraft;
        noteDialog = dialogBuilder().setTitle(t("personalNote", "Personal note")).setView(note)
                .setNegativeButton(t("cancel", "Cancel"), null)
                .setPositiveButton(t("saveNote", "Save note"), (dialog, which) -> {
                    storeEntry(key, entry(key).edit(note.getText().toString()));
                    if ("bookmarks".equals(screen)) showBookmarks();
                }).show();
    }

    private void showBookmarks() {
        screen = "bookmarks";
        base(true);
        controls.addView(label(t("bookmarksTitle", "Bookmarks and notes"), 25));
        EditText query = field(t("searchBookmarksPlaceholder", "Search bookmarks"), "");
        controls.addView(query);
        Switch filter = new Switch(this);
        filter.setText(local("Only verses with notes", "الآيات التي تحتوي على ملاحظات", "Aayeeje jogiiɗe binndanɗe"));
        filter.setTextColor(ink);
        filter.setChecked(notesOnly);
        controls.addView(filter);
        makeList();
        filter.setOnCheckedChangeListener((view, checked) -> {
            notesOnly = checked;
            updateBookmarks(query.getText().toString());
        });
        watch(query, this::updateBookmarks);
        updateBookmarks("");
    }

    private void updateBookmarks(String query) {
        List<Row> rows = new ArrayList<>();
        String filter = query.trim().toLowerCase(java.util.Locale.ROOT);
        ArrayList<String> keys = new ArrayList<>();
        for (String stored : bookmarks.getAll().keySet()) keys.add(ReadingEntry.reference(stored));
        Collections.sort(keys, (first, second) -> {
            int[] a = parseRef(first), b = parseRef(second);
            return Integer.compare(a[0] * 1000 + a[1], b[0] * 1000 + b[1]);
        });
        for (String key : keys) {
            int[] ref = parseRef(key);
            try {
                QuranRepository.Verse verse = quran.verses(ref[0]).get(ref[1] - 1);
                String note = entry(key).note();
                if (notesOnly && note.trim().isEmpty()) continue;
                String title = (bookmarks.contains(key) ? "★ " : "") + quran.surahs.get(ref[0] - 1).name() + " · " + key;
                if (!(title + " " + note + " " + verse.arabic()).toLowerCase(java.util.Locale.ROOT).contains(filter)) continue;
                rows.add(new Row(title, verse.arabic(), note, () -> openSurah(ref[0], ref[1]), verse));
            } catch (Exception ignored) { /* Skip invalid saved references. */ }
        }
        if (rows.isEmpty()) rows.add(new Row(t("noBookmarksTitle", "No saved bookmarks"), "", "", null, null));
        adapter.set(rows);
    }

    private static int[] parseRef(String key) {
        try {
            String[] parts = key.split(":");
            return new int[] {Integer.parseInt(parts[0]), Integer.parseInt(parts[1])};
        } catch (RuntimeException invalid) { return new int[] {0, 0}; }
    }

    private String[] fontNames() {
        return new String[] {local("System", "خط النظام", "Binndi yuɓɓo"),
                local("Serif", "بزوائد", "Binndi jogiiɗi ceŋe"),
                local("Sans serif", "بلا زوائد", "Binndi ɗi ngalaa ceŋe")};
    }

    private void showSettings() {
        boolean returnToReader = "reader".equals(screen);
        ScrollViewContainer content = new ScrollViewContainer();
        LinearLayout settings = content.body;
        settings.setPadding(dp(16), dp(8), dp(16), dp(8));
        settings.addView(label(t("appLanguageLabel", "Interface language"), 16));
        String[] languageNames = new String[quran.languages.length()];
        int selectedLanguage = 0;
        for (int i = 0; i < languageNames.length; i++) {
            JSONObject option = quran.languages.optJSONObject(i);
            languageNames[i] = option.optString("nativeName");
            if (language.equals(option.optString("id"))) selectedLanguage = i;
        }
        addSelect(settings, languageNames, selectedLanguage, index -> {
            language = quran.languages.optJSONObject(index).optString("id");
            prefs.edit().putString("language", language).apply();
            loadLanguage();
        });
        settings.addView(settingSwitch(t("nightModeTitle", "Dark mode"), "dark", false));
        settings.addView(settingSwitch(t("verseTranslation", "Verse translation"), "translation", true));
        settings.addView(label(t("arabicSizeTitle", "Arabic text size"), 16));
        addSelect(settings, new String[] {t("sizeCompact", "Small"), t("sizeComfortable", "Medium"), t("sizeLarge", "Large")},
                prefs.getInt("size", 1), index -> prefs.edit().putInt("size", index).apply());
        settings.addView(label(t("arabicFontTitle", "Arabic font"), 16));
        addSelect(settings, fontNames(), prefs.getInt("arabic-font", 0),
                index -> prefs.edit().putInt("arabic-font", index).apply());
        settings.addView(label(t("latinFontTitle", "Latin font"), 16));
        addSelect(settings, fontNames(), prefs.getInt("latin-font", 0),
                index -> prefs.edit().putInt("latin-font", index).apply());
        settings.addView(label(t("reciterTitle", "Reciter"), 16));
        String[] reciters = new String[quran.reciters.size()];
        for (int i = 0; i < reciters.length; i++) reciters[i] = quran.reciters.get(i).name();
        addSelect(settings, reciters, prefs.getInt("reciter", 0), index -> {
            int previous = prefs.getInt("reciter", 0);
            if (index == previous) return;
            prefs.edit().putInt("reciter", index).apply();
            player.changeReciter(quran.reciters.get(index));
        });
        dialogBuilder().setTitle(t("readingSettings", "Reading settings")).setView(content.scroll)
                .setPositiveButton(android.R.string.ok, (dialog, which) -> {})
                .setOnDismissListener(dialog -> {
                    if (returnToReader) openSurah(surah, currentVerse);
                    else if ("bookmarks".equals(screen)) showBookmarks();
                    else showIndex();
                }).show();
    }

    private void showScanner() {
        if (scanner != null && scanner.isShowing()) return;
        ScrollViewContainer content = new ScrollViewContainer();
        LinearLayout layout = content.body;
        layout.setPadding(dp(16), dp(8), dp(16), dp(8));
        lastSearch = null;
        scannerStatus = label("", 15);
        scannerText = field(local("Arabic text to search", "النص العربي للبحث", "Binndi Arabre ngam yiylorde"), "");
        scannerText.setTextDirection(View.TEXT_DIRECTION_RTL);
        LinearLayout actions = new LinearLayout(this);
        compact(actions, local("Take photo", "التقاط صورة", "Ƴettu natal"), () -> {
            if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) takePhoto();
            else cameraPermission.launch(Manifest.permission.CAMERA);
        });
        compact(actions, local("Import photo", "استيراد صورة", "Suɓo natal"), () -> {
            try { pickImage.launch(new String[] {"image/*"}); }
            catch (RuntimeException unavailable) { scannerStatus.setText(scannerFailure()); }
        });
        layout.addView(button(local("🎙 Speak in Arabic", "🎙 تحدّث بالعربية", "🎙 Haal e Arabre"),
                this::startDictation));
        layout.addView(actions);
        layout.addView(scannerText);
        layout.addView(button(local("Find verse", "ابحث عن الآية", "Yiylo aaya"),
                () -> scan(null, scannerText.getText().toString())));
        layout.addView(scannerStatus);
        scannerResults = column();
        layout.addView(scannerResults);
        scanner = dialogBuilder().setTitle(local("Find a verse", "البحث عن آية", "Yiylo aaya"))
                .setView(content.scroll).setNegativeButton(local("Close", "إغلاق", "Uddu"), null).create();
        scanner.setOnDismissListener(dialog -> stopScan());
        scanner.show();
    }

    private void noSpeech() {
        player.endDictation(true);
        scannerStatus.setText(local("No Arabic speech detected. Try again or type the passage.",
                "لم يتم التعرف على كلام عربي. حاول مجددًا أو اكتب المقطع.",
                "Alaa konngol Arabre heɓaa. Eto kadi walla winndu."));
    }

    private void startDictation() {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, QuranRepository.MAX_TRANSCRIPTS)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ar-SA")
                .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                .putExtra(RecognizerIntent.EXTRA_PROMPT, local("Recite a few words in Arabic",
                        "اقرأ بضع كلمات بالعربية", "Tar kelme seeɗa e Arabre"));
        try {
            stopScan();
            scannerStatus.setText("");
            player.beginDictation();
            dictation.launch(intent);
        } catch (ActivityNotFoundException | SecurityException unavailable) {
            player.endDictation(true);
            scannerStatus.setText(local("Voice input unavailable. Type the passage or import a photo.",
                    "الإدخال الصوتي غير متاح. اكتب المقطع أو استورد صورة.",
                    "Daande heɓotaako. Winndu walla suɓo natal."));
        }
    }

    private void onCameraPermission(boolean granted) {
        if (scanner == null || !scanner.isShowing()) return;
        if (granted) {
            takePhoto();
        } else scannerStatus.setText(local("Camera access unavailable. You can import a photo.",
                "تعذر الوصول إلى الكاميرا. يمكنك استيراد صورة.", "Kamera heɓotaako. Aɗa waawi suɓaade natal."));
    }

    private void takePhoto() {
        try {
            File directory = new File(getCacheDir(), "scanner");
            if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("Camera directory");
            cameraFile = File.createTempFile("passage-", ".jpg", directory);
            Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".photos", cameraFile);
            capture.launch(uri);
        } catch (IOException | RuntimeException error) {
            if (cameraFile != null) cameraFile.delete();
            cameraFile = null;
            scannerStatus.setText(scannerFailure());
        }
    }

    private boolean comparingSpeech;

    private void stopScan() {
        if (comparingSpeech) {
            comparingSpeech = false;
            player.endDictation(true);
        }
        scanGeneration++;
        if (ocr != null) ocr.cancel();
        ocr = null;
        if (scanJob != null) scanJob.cancel(true);
        scanJob = null;
        if (scanningPhoto != null) scanningPhoto.delete();
        scanningPhoto = null;
    }

    private void scan(Uri image, String text) { scan(image, text, null); }

    private void scan(Uri image, String text, File temporaryImage) {
        scan(image, text, temporaryImage, 0);
    }

    private void scan(Uri image, String text, File temporaryImage, int page) {
        scan(image, text, temporaryImage, page, null);
    }

    private void scan(Uri image, String text, File temporaryImage, int page, List<String> options) {
        stopScan();
        comparingSpeech = options != null;
        lastSearch = image == null ? text : null;
        resultPage = page;
        int generation = scanGeneration;
        scannerResults.removeAllViews();
        scannerStatus.setText(local("Searching…", "جارٍ البحث…", "Ina yiyla…"));
        NativeOcr recognition = new NativeOcr();
        ocr = recognition;
        scanningPhoto = temporaryImage;
        scanJob = scanning.submit(() -> {
            try {
                String recognized;
                QuranRepository.Match result;
                if (options != null) {
                    var choice = quran.searchVoice(options);
                    recognized = choice.text();
                    result = choice.match();
                } else {
                    recognized = image == null ? text : recognition.read(this, image);
                    result = quran.search(recognized);
                }
                runOnUiThread(() -> {
                    if (generation != scanGeneration || scanner == null || !scanner.isShowing()) return;
                    if (options != null) {
                        comparingSpeech = false;
                        if (recognized.isEmpty()) { noSpeech(); return; }
                        player.endDictation(false);
                    }
                    lastSearch = recognized;
                    if (image != null || options != null) {
                        scannerText.setText(recognized);
                        scannerText.setSelection(recognized.length());
                    }
                    if (options != null && !QuranRepository.longEnough(QuranRepository.normalizeArabic(recognized, true))) {
                        scannerStatus.setText(local("Say at least two words or complete the text.",
                                "قل كلمتين على الأقل أو أكمل النص.", "Haal kelme ɗiɗi walla timmin binndi ɗee."));
                        return;
                    }
                    scannerStatus.setText(result.verses().isEmpty()
                            ? local("No match. Try more words or correct the text.", "لا توجد نتيجة. جرّب كلمات إضافية أو صحح النص.", "Alaa aaya nannduɗo.")
                            : result.approximate() ? local("Possible matches. Check the Arabic.", "نتائج محتملة. تحقّق من النص العربي.", "Ƴeewto binndi Arabre hade suɓaade.") : "");
                    showMatches(result.verses(), page);
                });
            } catch (Exception error) {
                runOnUiThread(() -> {
                    if (generation != scanGeneration || scanner == null || !scanner.isShowing()) return;
                    if (options != null) {
                        comparingSpeech = false;
                        player.endDictation(true);
                        scannerStatus.setText(local("Voice search failed. Try typing the passage.",
                                "تعذر البحث الصوتي. اكتب المقطع.", "Yiylo daande waawaani. Winndu taƴre ndee."));
                    } else scannerStatus.setText(scannerFailure());
                });
            } finally {
                if (temporaryImage != null) temporaryImage.delete();
            }
        });
    }

    private void showMatches(List<QuranRepository.Verse> matches, int page) {
        scannerResults.removeAllViews();
        resultPage = Math.max(0, Math.min(page, (matches.size() - 1) / PAGE_SIZE));
        int start = resultPage * PAGE_SIZE;
        int end = Math.min(start + PAGE_SIZE, matches.size());
        if (matches.size() > PAGE_SIZE) {
            LinearLayout nav = new LinearLayout(this);
            if (start > 0) compact(nav, "‹", local("Previous", "السابق", "Ɓennundu"),
                    () -> showMatches(matches, resultPage - 1));
            nav.addView(label((start + 1) + "–" + end + " / " + matches.size(), 15));
            if (end < matches.size()) compact(nav, "›", local("Next", "التالي", "Dewndu"),
                    () -> showMatches(matches, resultPage + 1));
            scannerResults.addView(nav);
        }
        for (QuranRepository.Verse verse : matches.subList(start, end)) {
            String title = quran.surahs.get(verse.surah() - 1).name() + " · " + reference(verse);
            scannerResults.addView(button(title + "\n" + verse.arabic(), () -> {
                scanner.dismiss();
                openSurah(verse.surah(), verse.number());
            }));
        }
    }

    private String scannerFailure() {
        return local("Unable to read this photo. Try another or enter the Arabic text.",
                "تعذرت قراءة الصورة. جرّب صورة أخرى أو أدخل النص العربي.",
                "Natal ngol janngaaki. Etto natal goɗngol walla winndu binndi Arabre.");
    }

    private void play(QuranRepository.Verse verse) {
        player.select(verse, quran.reciters.get(prefs.getInt("reciter", 0)), true);
    }

    private void skip(int delta, boolean resumeAtEnd) {
        QuranRepository.Verse track = player.verse();
        if (track == null) return;
        try {
            List<QuranRepository.Verse> verses = quran.verses(track.surah());
            int next = track.number() + delta;
            if (next >= 1 && next <= verses.size()) play(verses.get(next - 1));
            else if (!resumeAtEnd) refreshPlayer();
        } catch (Exception error) { toast(t("audioUnavailable", "Unable to play the recitation.")); }
    }

    private void refreshPlayer() {
        if (adapter != null) adapter.highlight(player.playing() ? player.verse() : null);
        if (playerBar == null) return;
        playerBar.removeAllViews();
        QuranRepository.Verse track = player.verse();
        handler.removeCallbacks(updateAudioProgress);
        if (track == null) { playerContainer.setVisibility(View.GONE); return; }
        playerContainer.setVisibility(View.VISIBLE);
        updateAudioProgress.run();
        compact(playerBar, reference(track), () -> openSurah(track.surah(), track.number()));
        compact(playerBar, "⏮", t("previousVerse", "Previous verse"), () -> skip(-1, true));
        compact(playerBar, player.playbackRequested() ? "⏸" : "▶",
                player.playbackRequested() ? t("pauseAudio", "Pause") : t("playRecitation", "Play recitation"), player::toggle);
        compact(playerBar, "⏭", t("nextVerse", "Next verse"), () -> skip(1, true));
        compact(playerBar, "×", t("closePlayer", "Close audio player"), player::close);
    }

    private void remember(int chapter, int verse) {
        currentVerse = verse;
        prefs.edit().putInt("surah", chapter).putInt("verse", verse).apply();
    }

    private void scrollTo(int position) {
        if (list != null && list.getLayoutManager() instanceof LinearLayoutManager manager) {
            manager.scrollToPositionWithOffset(position, dp(4));
        }
    }

    private static String reference(QuranRepository.Verse verse) { return verse.surah() + ":" + verse.number(); }
    private int dp(int size) { return Math.round(size * getResources().getDisplayMetrics().density); }
    private void toast(String message) { Toast.makeText(this, message, Toast.LENGTH_SHORT).show(); }
    private LinearLayout column() {
        LinearLayout view = new LinearLayout(this);
        view.setOrientation(LinearLayout.VERTICAL);
        return view;
    }

    private TextView label(String value, int size) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextColor(ink);
        view.setTextSize(size);
        view.setPadding(dp(6), dp(5), dp(6), dp(5));
        return view;
    }

    private EditText field(String hint, String value) {
        EditText edit = new EditText(this);
        edit.setHint(hint);
        edit.setText(value);
        edit.setTextColor(ink);
        edit.setHintTextColor(muted);
        return edit;
    }

    private Button button(String title, Runnable action) {
        Button button = new Button(this);
        button.setAllCaps(false);
        button.setText(title);
        button.setOnClickListener(view -> action.run());
        button.setTextColor(accent);
        button.setBackgroundTintList(ColorStateList.valueOf(panel));
        return button;
    }

    private void compact(LinearLayout parent, String title, Runnable action) { compact(parent, title, title, action); }
    private void compact(LinearLayout parent, String title, String accessibility, Runnable action) {
        Button button = button(title, action);
        button.setContentDescription(accessibility);
        button.setPadding(dp(4), 0, dp(4), 0);
        button.setMinWidth(0);
        parent.addView(button, new LinearLayout.LayoutParams(0, -2, 1));
    }

    private AlertDialog.Builder dialogBuilder() {
        return new AlertDialog.Builder(this, prefs.getBoolean("dark", false)
                ? android.R.style.Theme_Material_Dialog_Alert
                : android.R.style.Theme_Material_Light_Dialog_Alert);
    }

    private Switch settingSwitch(String title, String key, boolean value) {
        Switch control = new Switch(this);
        control.setText(title);
        control.setTextColor(ink);
        control.setChecked(prefs.getBoolean(key, value));
        control.setOnCheckedChangeListener((view, checked) -> prefs.edit().putBoolean(key, checked).apply());
        control.setPadding(0, dp(8), 0, dp(8));
        return control;
    }

    private void addSelect(LinearLayout parent, String[] values, int value, java.util.function.IntConsumer onSelect) {
        Spinner spinner = new Spinner(this);
        spinner.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, values));
        spinner.setSelection(value);
        spinner.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
            @Override public void onItemSelected(android.widget.AdapterView<?> p, View view, int index, long id) { onSelect.accept(index); }
            @Override public void onNothingSelected(android.widget.AdapterView<?> p) {}
        });
        parent.addView(spinner, parent.getOrientation() == LinearLayout.HORIZONTAL
                ? new LinearLayout.LayoutParams(0, dp(48), 1) : new LinearLayout.LayoutParams(-1, dp(48)));
    }

    private void watch(EditText edit, java.util.function.Consumer<String> onChange) {
        edit.addTextChangedListener(new android.text.TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) { onChange.accept(s.toString()); }
            @Override public void afterTextChanged(android.text.Editable value) {}
        });
    }

    private final class ScrollViewContainer {
        final android.widget.ScrollView scroll = new android.widget.ScrollView(MainActivity.this);
        final LinearLayout body = column();
        ScrollViewContainer() { scroll.addView(body); }
    }

    private record Row(String title, String arabic, String subtitle, Runnable action, QuranRepository.Verse verse) {}

    private final class RowAdapter extends RecyclerView.Adapter<RowHolder> {
        private List<Row> rows = Collections.emptyList();
        private QuranRepository.Verse highlighted;

        void highlight(QuranRepository.Verse next) {
            if (java.util.Objects.equals(highlighted, next)) return;
            QuranRepository.Verse previous = highlighted;
            highlighted = next;
            for (int i = 0; i < rows.size(); i++) {
                QuranRepository.Verse verse = rows.get(i).verse();
                if (verse != null && (verse.equals(previous) || verse.equals(next))) notifyItemChanged(i);
            }
        }

        void set(List<Row> next) {
            List<Row> old = rows;
            DiffUtil.DiffResult changes = DiffUtil.calculateDiff(new DiffUtil.Callback() {
                @Override public int getOldListSize() { return old.size(); }
                @Override public int getNewListSize() { return next.size(); }
                @Override public boolean areItemsTheSame(int i, int j) {
                    return old.get(i).title().equals(next.get(j).title());
                }
                @Override public boolean areContentsTheSame(int i, int j) {
                    Row before = old.get(i), after = next.get(j);
                    // Index actions may point to a different first verse after a juz change.
                    return before.verse() != null && before.verse().equals(after.verse())
                            && before.subtitle().equals(after.subtitle());
                }
            }, false);
            rows = next;
            changes.dispatchUpdatesTo(this);
        }
        @Override public int getItemCount() { return rows.size(); }
        @Override public RowHolder onCreateViewHolder(ViewGroup parent, int type) { return new RowHolder(); }
        @Override public void onBindViewHolder(RowHolder holder, int position) {
            Row row = rows.get(position);
            holder.title.setText(row.title());
            holder.arabic.setText(row.arabic());
            holder.subtitle.setText(row.subtitle());
            boolean englishVerse = "reader".equals(screen) && row.verse() != null
                    && translations.containsKey(row.verse().number()) && showsTranslation();
            holder.subtitle.setTextLocale(englishVerse ? java.util.Locale.ENGLISH : java.util.Locale.forLanguageTag(language));
            holder.subtitle.setTextDirection(englishVerse ? View.TEXT_DIRECTION_LTR : View.TEXT_DIRECTION_FIRST_STRONG);
            holder.subtitle.setTextAlignment(View.TEXT_ALIGNMENT_TEXT_START);
            holder.arabic.setVisibility(row.arabic().isEmpty() ? View.GONE : View.VISIBLE);
            holder.subtitle.setVisibility(row.subtitle().isEmpty() ? View.GONE : View.VISIBLE);
            holder.arabic.setTypeface(font("arabic-font"));
            holder.subtitle.setTypeface(font("latin-font"));
            boolean active = row.verse() != null && row.verse().equals(highlighted);
            holder.card.setBackgroundColor(active ? Color.parseColor(prefs.getBoolean("dark", false) ? "#244634" : "#D9F1E2") : panel);
            holder.card.setOnClickListener(row.action() == null ? null : view -> row.action().run());
            holder.card.setOnLongClickListener(row.verse() == null ? null : view -> { verseActions(row.verse()); return true; });
        }
    }

    private Typeface font(String preference) {
        return switch (prefs.getInt(preference, 0)) {
            case 1 -> Typeface.SERIF;
            case 2 -> Typeface.SANS_SERIF;
            default -> Typeface.DEFAULT;
        };
    }

    private final class RowHolder extends RecyclerView.ViewHolder {
        final LinearLayout card;
        final TextView title, arabic, subtitle;
        RowHolder() {
            super(column());
            card = (LinearLayout) itemView;
            RecyclerView.LayoutParams params = new RecyclerView.LayoutParams(-1, -2);
            params.bottomMargin = dp(6);
            card.setLayoutParams(params);
            card.setPadding(dp(8), dp(5), dp(8), dp(5));
            title = label("", 17);
            title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
            arabic = label("", new int[] {23, 28, 35}[prefs.getInt("size", 1)]);
            arabic.setTextDirection(View.TEXT_DIRECTION_RTL);
            arabic.setTextLocale(java.util.Locale.forLanguageTag("ar"));
            arabic.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            arabic.setGravity(Gravity.START);
            subtitle = label("", 16);
            card.addView(title);
            card.addView(arabic);
            card.addView(subtitle);
        }
    }

    @Override protected void onDestroy() {
        if (noteDialog != null) noteDialog.dismiss();
        if (scanner != null) scanner.dismiss();
        if (player != null) player.detach();
        handler.removeCallbacks(updateAudioProgress);
        stopScan();
        scanning.shutdownNow();
        network.shutdownNow();
        if (isFinishing() && cameraFile != null) cameraFile.delete();
        super.onDestroy();
    }
}
