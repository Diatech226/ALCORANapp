package com.diatech226.alcoranapp;

import org.junit.Before;
import org.junit.Test;
import java.nio.file.Files;
import java.nio.file.Path;
import static org.junit.Assert.*;

public class QuranRepositoryTest {
    private QuranRepository repository;

    @Before public void loadAssets() throws Exception {
        repository = new QuranRepository(name -> Files.newInputStream(Path.of("src/main/assets", name)));
    }

    @Test public void canonicalReferencesAndAudio() throws Exception {
        assertEquals(114, repository.surahs.size());
        int global = 0;
        for (int s = 1; s <= 114; s++) {
            assertEquals(s, repository.surahs.get(s - 1).number());
            for (var verse : repository.verses(s)) {
                assertEquals(++global, verse.global());
                assertFalse(verse.arabic().isBlank());
            }
        }
        assertEquals(6236, global);
        var reciter = repository.reciters.get(0);
        var verse = repository.verses(2).get(0);
        assertTrue(reciter.url(verse, false).endsWith("/8.mp3"));
        assertTrue(reciter.url(verse, true).endsWith("/002001.mp3"));
    }

    @Test public void exactAndAdjacentVerses() throws Exception {
        var first = repository.verses(1);
        assertTrue(repository.search("إهدنا الصراط المستقيم ٦").verses().contains(first.get(5)));
        assertTrue(repository.search("مالك يوم الدين اياك نعبد").verses().contains(first.get(3)));
        assertTrue(repository.search("الحمد لله رب العالمين").verses().size() > 1);
        assertTrue(repository.search("الله").verses().isEmpty());
    }

    @Test public void approximateSearchRequiresContext() throws Exception {
        var result = repository.search("الحمد لله رب العالمن");
        assertTrue(result.approximate());
        assertTrue(result.verses().contains(repository.verses(1).get(1)));
        assertTrue(repository.search("رب العالمن").verses().isEmpty());
    }

    @Test public void mixedDaggerAlifSpellingsAcrossVerses() throws Exception {
        assertPassage("الرحمن الرحيم مالك يوم الدين", 3);
        assertPassage("الحمد لله رب العالمين الرحمن الرحيم", 2);
        assertPassage("الرحمن الرحيم مالك يوم الدين إياك نعبد", 3);
    }

    private void assertPassage(String query, int verse) throws Exception {
        var result = repository.search(query);
        assertFalse(result.approximate());
        assertEquals(java.util.List.of(repository.verses(1).get(verse - 1)), result.verses());
    }

    @Test public void neverCrossesSurahBoundaries() throws Exception {
        String last = repository.verses(1).get(6).arabic();
        String first = repository.verses(2).get(0).arabic();
        assertTrue(repository.search(last + " " + first).verses().isEmpty());
    }

    @Test public void modernAndUthmaniSpellingsFindSameOriginalVerse() throws Exception {
        var verse = repository.verses(2).get(42);
        String original = verse.arabic();
        for (String text : java.util.List.of("وأقيموا الصلاة", "وأقيموا الصلاة وآتوا الزكاة",
                "وأقيموا الصلوة وءاتوا الزكوة", original)) {
            var result = repository.search(text);
            assertFalse(text, result.approximate());
            assertTrue(text, result.verses().contains(verse));
        }
        assertEquals(original, repository.verses(2).get(42).arabic());
    }

    @Test public void handlesArabicAndPersianDigits() {
        assertEquals("112", QuranRepository.normalizeDigits("١١٢"));
        assertEquals("114", QuranRepository.normalizeDigits("۱۱۴"));
        assertEquals("الفاتحة", QuranRepository.normalizeDigits("الفاتحة"));
    }

    @Test public void dictationUsesFirstArabicTranscriptAndHandlesMissingResults() throws Exception {
        assertEquals("", QuranRepository.arabicTranscript(null));
        assertEquals("", QuranRepository.arabicTranscript(java.util.List.of("123", "hello")));
        var text = QuranRepository.arabicTranscript(java.util.List.of("", "  قل هو الله أحد  ", "نص آخر"));
        assertEquals("قل هو الله أحد", text);
        assertTrue(repository.search(text).verses().contains(repository.verses(112).get(0)));
    }
}
