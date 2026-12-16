package com.diatech226.alcoranapp;

// Existing bookmarks use the bare verse reference, with the note as their value.
record ReadingEntry(boolean marked, String note) {
    static String noteKey(String ref) { return "note/" + ref; }
    static String reference(String key) { return key.startsWith("note/") ? key.substring(5) : key; }
    String key(String ref) { return marked ? ref : noteKey(ref); }
    boolean keep() { return marked || !note.trim().isEmpty(); }
    ReadingEntry toggle() { return new ReadingEntry(!marked, note); }
    ReadingEntry edit(String text) { return new ReadingEntry(marked, text); }

    static String clipboard(QuranRepository.Verse verse, String translation, String author) {
        String extra = translation == null ? "" : "\n\n" + translation + "\n— " + author;
        return verse.arabic() + extra + "\n\n" + verse.surah() + ":" + verse.number();
    }
}
