package com.diatech226.alcoranapp;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.Test;

import java.util.List;
import java.util.Map;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertThrows;

public class PickthallTest {
    private final List<QuranRepository.Verse> verses = List.of(
            new QuranRepository.Verse(2, 1, 8, 1, 2, "Arabic fixture"),
            new QuranRepository.Verse(2, 2, 9, 1, 2, "Arabic fixture"),
            new QuranRepository.Verse(2, 3, 10, 1, 2, "Arabic fixture"),
            new QuranRepository.Verse(2, 4, 11, 1, 2, "Arabic fixture"),
            new QuranRepository.Verse(2, 5, 12, 1, 2, "Arabic fixture"));

    private static JSONObject row(int number, int global, Object text) throws JSONException {
        return new JSONObject().put("numberInSurah", number).put("number", global).put("text", text);
    }

    private static JSONObject edition(String identifier) throws JSONException {
        return new JSONObject().put("number", 2).put("edition", new JSONObject().put("identifier", identifier))
                .put("ayahs", new JSONArray());
    }

    @Test public void joinsByVerseAndRejectsMissingDuplicateOrMismatchedText() throws Exception {
        JSONObject payload = edition("en.pickthall");
        payload.getJSONArray("ayahs")
                .put(row(5, 12, "fixture five"))
                .put(row(2, 9, JSONObject.NULL))
                .put(row(1, 8, "  published fixture  "))
                .put(row(3, 999, "wrong global reference"))
                .put(row(4, 11, "duplicate one"))
                .put(row(4, 11, "duplicate two"));
        assertEquals(Map.of(1, "  published fixture  ", 5, "fixture five"),
                QuranRepository.parsePickthall(payload, 2, verses));
    }

    @Test public void rejectsWrongEditionAndSurah() {
        assertThrows(JSONException.class,
                () -> QuranRepository.parsePickthall(edition("fr.hamidullah"), 2, verses));
        assertThrows(JSONException.class,
                () -> QuranRepository.parsePickthall(edition("en.pickthall"), 1, verses));
    }
}
