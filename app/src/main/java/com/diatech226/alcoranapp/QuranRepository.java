package com.diatech226.alcoranapp;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

final class QuranRepository {
    record Verse(int surah, int number, int global, int juz, int page, String arabic) {}
    record Surah(int number, String name, String arabic, String revelation, int count, Map<Integer, Integer> starts) {}
    record Reciter(String name, String edition, int bitrate, String fallbackFolder) {
        String url(Verse verse, boolean fallback) {
            if (fallback) return String.format(java.util.Locale.US, "https://everyayah.com/data/%s/%03d%03d.mp3",
                    fallbackFolder, verse.surah, verse.number);
            return "https://cdn.islamic.network/quran/audio/" + bitrate + "/" + edition + "/" + verse.global + ".mp3";
        }
    }
    record Match(List<Verse> verses, boolean approximate) {}
    private static final Pattern MARKS = Pattern.compile("[\\p{M}\\p{Cf}ـ]");
    private static final Pattern NON_ARABIC = Pattern.compile("[^\\p{IsArabic}\\s]|\\p{N}");
    private static final Pattern SPACES = Pattern.compile("\\s+");

    interface Assets { InputStream open(String path) throws IOException; }
    private final Assets assets;
    final List<Surah> surahs = new ArrayList<>();
    final List<Reciter> reciters = new ArrayList<>();
    final JSONArray languages;
    private final Map<Integer, List<Verse>> local = new HashMap<>();
    private final Map<Integer, Map<Integer, String>> translations = new java.util.concurrent.ConcurrentHashMap<>();

    QuranRepository(Assets assets) throws IOException, JSONException {
        this.assets = assets;
        JSONObject catalog = new JSONObject(asset("catalog.json"));
        JSONArray entries = catalog.getJSONArray("surahs");
        for (int i = 0; i < entries.length(); i++) {
            JSONObject item = entries.getJSONObject(i);
            JSONObject starts = item.getJSONObject("firstByJuz");
            Map<Integer, Integer> byJuz = new HashMap<>();
            for (var keys = starts.keys(); keys.hasNext();) {
                String key = keys.next();
                byJuz.put(Integer.parseInt(key), starts.getInt(key));
            }
            surahs.add(new Surah(item.getInt("number"), item.getString("transliteration"), item.getString("arabicName"),
                    item.getString("revelation"), item.getInt("ayahCount"), byJuz));
        }
        entries = catalog.getJSONArray("reciters");
        for (int i = 0; i < entries.length(); i++) {
            JSONObject item = entries.getJSONObject(i);
            reciters.add(new Reciter(item.getString("name"), item.getString("id"), item.getInt("bitrate"),
                    item.getString("everyAyahFolder")));
        }
        languages = new JSONArray(asset("languages.json"));
    }

    private String asset(String file) throws IOException {
        try (InputStream input = assets.open(file)) { return read(input); }
    }

    private static String read(InputStream input) throws IOException {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        byte[] bytes = new byte[8192];
        for (int size; (size = input.read(bytes)) != -1;) buffer.write(bytes, 0, size);
        return new String(buffer.toByteArray(), StandardCharsets.UTF_8);
    }

    synchronized List<Verse> verses(int surah) throws IOException, JSONException {
        List<Verse> cached = local.get(surah);
        if (cached != null) return cached;
        JSONArray data = new JSONObject(asset("data/surahs/" + surah + ".json")).getJSONArray("ayahs");
        ArrayList<Verse> verses = new ArrayList<>();
        int offset = 0;
        for (int i = 0; i < surah - 1; i++) offset += surahs.get(i).count;
        for (int i = 0; i < data.length(); i++) {
            JSONObject row = data.getJSONObject(i);
            if (row.getInt("n") != i + 1 || row.getInt("g") != offset + i + 1) {
                throw new JSONException("Invalid canonical verse reference");
            }
            verses.add(new Verse(surah, i + 1, offset + i + 1, row.getInt("j"), row.getInt("p"), row.getString("ar")));
        }
        if (verses.size() != surahs.get(surah - 1).count) throw new JSONException("Incomplete surah");
        local.put(surah, verses);
        return verses;
    }

    Map<Integer, String> translations(int surah) throws Exception {
        Map<Integer, String> cached = translations.get(surah);
        if (cached != null) return cached;
        List<Verse> canonical = verses(surah);
        HttpURLConnection connection = (HttpURLConnection) new URL(
                "https://api.alquran.cloud/v1/surah/" + surah + "/en.pickthall").openConnection();
        connection.setConnectTimeout(5000);
        connection.setReadTimeout(5000);
        try (InputStream body = connection.getInputStream()) {
            Map<Integer, String> text = parsePickthall(
                    new JSONObject(read(body)).getJSONObject("data"), surah, canonical);
            if (text.size() == canonical.size()) translations.put(surah, text);
            return text;
        } finally {
            connection.disconnect();
        }
    }

    static Map<Integer, String> parsePickthall(JSONObject edition, int surah, List<Verse> canonical)
            throws JSONException {
        if (edition.getInt("number") != surah ||
                !"en.pickthall".equals(edition.getJSONObject("edition").getString("identifier"))) {
            throw new JSONException("Unexpected translation edition");
        }
        Map<Integer, String> text = new HashMap<>();
        Set<Integer> seen = new HashSet<>();
        JSONArray rows = edition.getJSONArray("ayahs");
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.optJSONObject(i);
            if (row == null) continue;
            int number = row.optInt("numberInSurah");
            if (!seen.add(number)) {
                text.remove(number);
                continue;
            }
            Object value = row.opt("text");
            if (number > 0 && number <= canonical.size()
                    && row.optInt("number") == canonical.get(number - 1).global()
                    && value instanceof String original && !original.trim().isEmpty()) {
                text.put(number, original);
            }
        }
        return text;
    }

    static final int MAX_TRANSCRIPTS = 5;

    record VoiceResult(String text, Match match) {}

    // Android orders alternatives by confidence. Retain that order for equal scores.
    VoiceResult searchVoice(List<String> options) throws IOException, JSONException {
        VoiceResult best = new VoiceResult("", new Match(java.util.Collections.emptyList(), false));
        int bestRank = -1, bestLength = 0;
        Set<String> seen = new HashSet<>();
        if (options == null) return best;
        for (int i = 0; i < Math.min(options.size(), MAX_TRANSCRIPTS); i++) {
            String text = options.get(i);
            if (text == null) continue;
            String normalized = normalizeArabic(text, true);
            if (normalized.isEmpty() || !seen.add(normalized)) continue;
            Match match = search(text);
            int rank = match.verses().isEmpty() ? (longEnough(normalized) ? 1 : 0)
                    : match.approximate() ? 2 : 3;
            int length = normalized.split(" ").length;
            if (rank > bestRank || (rank == bestRank && rank >= 2 && length > bestLength)) {
                best = new VoiceResult(text.trim(), match);
                bestRank = rank;
                bestLength = length;
            }
        }
        return best;
    }

    static boolean longEnough(String normalized) {
        return normalized.contains(" ") && normalized.replace(" ", "").length() >= 5;
    }

    static String normalizeDigits(String input) {
        StringBuilder result = new StringBuilder(input.length());
        for (char c : input.toCharArray()) {
            int digit = Character.digit(c, 10);
            result.append(digit < 0 ? c : (char) ('0' + digit));
        }
        return result.toString();
    }

    static String normalizeArabic(String text, boolean expand) {
        String value = Normalizer.normalize(text, Normalizer.Form.NFKC).replace("ٰ", expand ? "ا" : "");
        value = MARKS.matcher(value).replaceAll("").replaceAll("[أإآٱ]", "ا").replace('ى', 'ي');
        // Search keys only. Preserve the original Uthmani text for display and copying.
        value = value.replace("ءا", "ا")
                .replace("صلواة", "صلاة").replace("صلوة", "صلاة")
                .replace("زكواة", "زكاة").replace("زكوة", "زكاة")
                .replace("حيواة", "حياة").replace("حيوة", "حياة");
        return SPACES.matcher(NON_ARABIC.matcher(value).replaceAll(" ").trim()).replaceAll(" ");
    }

    // Build once per surah on the search worker. Never publish a partial index.
    private final Map<Integer, List<Token>> index = new java.util.concurrent.ConcurrentHashMap<>();

    private List<Token> searchTokens(int number) throws IOException, JSONException {
        List<Token> cached = index.get(number);
        if (cached != null) return cached;
        // Match whole words across verse boundaries, always within one surah.
        List<Token> tokens = new ArrayList<>();
        for (Verse verse : verses(number)) {
            if (Thread.currentThread().isInterrupted()) throw new java.io.InterruptedIOException();
            String[] full = normalizeArabic(verse.arabic, true).split(" ");
            String[] shortForm = normalizeArabic(verse.arabic, false).split(" ");
            if (full.length == shortForm.length) {
                for (int i = 0; i < full.length; i++) tokens.add(new Token(verse, full[i], shortForm[i]));
            } else {
                // A standalone diacritic can disappear from the shortened form.
                for (String raw : verse.arabic.split("\\s+")) {
                    String expanded = normalizeArabic(raw, true);
                    if (!expanded.isEmpty()) tokens.add(new Token(verse, expanded, normalizeArabic(raw, false)));
                }
            }
        }
        index.put(number, tokens);
        return tokens;
    }

    Match search(String text) throws IOException, JSONException {
        String query = normalizeArabic(text, true);
        String[] words = query.split(" ");
        if (!longEnough(query)) return new Match(java.util.Collections.emptyList(), false);
        List<Verse> exact = new ArrayList<>();
        List<Verse> similar = new ArrayList<>();
        for (Surah surah : surahs) {
            if (Thread.currentThread().isInterrupted()) throw new java.io.InterruptedIOException();
            List<Token> tokens = searchTokens(surah.number);
            for (int start = 0; start + words.length <= tokens.size(); start++) {
                Verse first = tokens.get(start).verse;
                if (!exact.isEmpty() && exact.get(exact.size() - 1) == first) continue;
                int differences = 0;
                for (int i = 0; i < words.length; i++) {
                    Token token = tokens.get(start + i);
                    if (token.full.equals(words[i]) || token.shortForm.equals(words[i])) continue;
                    if (words.length < 3 || differences != 0 || !exact.isEmpty()
                            || !(oneLetterApart(token.full, words[i]) || oneLetterApart(token.shortForm, words[i]))) {
                        differences = 2;
                        break;
                    }
                    differences++;
                }
                if (differences == 0) exact.add(first);
                else if (differences == 1 && (similar.isEmpty() || similar.get(similar.size() - 1) != first))
                    similar.add(first);
            }
        }
        return exact.isEmpty() ? new Match(similar, !similar.isEmpty()) : new Match(exact, false);
    }

    private record Token(Verse verse, String full, String shortForm) {}

    private static boolean oneLetterApart(String first, String second) {
        String shorter = first.length() <= second.length() ? first : second;
        String longer = first.length() <= second.length() ? second : first;
        if (shorter.length() < 3 || longer.length() - shorter.length() > 1) return false;
        int i = 0;
        while (i < shorter.length() && shorter.charAt(i) == longer.charAt(i)) i++;
        int skip = shorter.length() == longer.length() ? 1 : 0;
        return shorter.substring(i + skip).equals(longer.substring(i + 1));
    }
}
