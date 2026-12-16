package com.diatech226.alcoranapp;

import org.junit.Test;
import static org.junit.Assert.*;

public class ReadingEntryTest {
    @Test public void removingAndRestoringBookmarkPreservesLegacyNote() {
        var original = new ReadingEntry(true, "My note");
        assertEquals("2:8", original.key("2:8"));
        var note = original.toggle();
        assertTrue(note.keep());
        assertFalse(note.marked());
        assertEquals("My note", note.note());
        assertEquals("2:8", ReadingEntry.reference(note.key("2:8")));
        assertEquals(original, note.toggle());
    }

    @Test public void deletingNotePreservesOnlyExplicitBookmark() {
        var entry = new ReadingEntry(true, "note").edit("");
        assertTrue(entry.keep());
        assertFalse(entry.toggle().keep());
        assertTrue(entry.toggle().edit("new note").keep());
    }

    @Test public void clipboardIncludesTranslationAndReferenceWhenAvailable() {
        var verse = new QuranRepository.Verse(2, 1, 8, 1, 2, "Arabic");
        assertEquals("Arabic\n\nEnglish\n— Pickthall\n\n2:1",
                ReadingEntry.clipboard(verse, "English", "Pickthall"));
        assertEquals("Arabic\n\n2:1", ReadingEntry.clipboard(verse, null, "Pickthall"));
    }
}
