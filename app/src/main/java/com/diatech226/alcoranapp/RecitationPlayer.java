package com.diatech226.alcoranapp;

import android.media.AudioAttributes;
import android.media.MediaPlayer;
import java.io.IOException;

public final class RecitationPlayer extends androidx.lifecycle.ViewModel {
    interface Listener {
        void changed();
        void started(QuranRepository.Verse verse);
        void ended(QuranRepository.Verse verse);
        void failed();
    }

    private Listener listener;
    private boolean pendingEnd, pendingFailure, pendingStart;
    private MediaPlayer player;
    private QuranRepository.Verse verse;
    private QuranRepository.Reciter reciter;
    private boolean prepared;
    private boolean playWhenReady;
    private boolean fallback;

    void attach(Listener target) {
        listener = target;
        if (pendingFailure) target.failed();
        else if (pendingEnd) target.ended(verse);
        else if (pendingStart) target.started(verse);
        pendingEnd = pendingFailure = pendingStart = false;
        target.changed();
    }

    void detach() { listener = null; }

    @Override protected void onCleared() {
        detach();
        resetPlayer();
    }

    private void changed() {
        if (listener != null) listener.changed();
    }

    QuranRepository.Verse verse() { return verse; }
    // During prepareAsync the playback request can be active before sound starts.
    boolean playbackRequested() { return playWhenReady; }

    void changeReciter(QuranRepository.Reciter next) {
        if (verse != null) select(verse, next, playWhenReady);
    }

    boolean playing() { return prepared && player != null && player.isPlaying(); }

    int progress() {
        if (!prepared || player == null) return 0;
        int duration = player.getDuration();
        return duration > 0 ? (int) Math.min(1000L, 1000L * player.getCurrentPosition() / duration) : 0;
    }

    void select(QuranRepository.Verse verse, QuranRepository.Reciter reciter, boolean autoPlay) {
        pausedForDictation = false;
        this.verse = verse;
        this.reciter = reciter;
        playWhenReady = autoPlay;
        fallback = false;
        open();
    }

    private void open() {
        resetPlayer();
        MediaPlayer source = new MediaPlayer();
        player = source;
        source.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
        source.setOnPreparedListener(ready -> {
            if (player != source) return;
            prepared = true;
            if (playWhenReady) start();
            else changed();
        });
        source.setOnErrorListener((failed, what, extra) -> {
            handleFailure(source);
            return true;
        });
        source.setOnCompletionListener(finished -> {
            if (player != source) return;
            playWhenReady = false;
            if (listener != null) listener.ended(verse);
            else pendingEnd = true;
        });
        try {
            source.setDataSource(reciter.url(verse, fallback));
            source.prepareAsync();
            changed();
        } catch (IOException | RuntimeException failure) {
            handleFailure(source);
        }
    }

    private void handleFailure(MediaPlayer source) {
        if (player != source) return;
        if (!fallback) {
            fallback = true;
            open();
        } else {
            close();
            if (listener != null) listener.failed();
            else pendingFailure = true;
        }
    }

    private void start() {
        player.start();
        if (listener != null) listener.started(verse);
        else pendingStart = true;
        changed();
    }

    void toggle() {
        pausedForDictation = false;
        if (verse == null) return;
        playWhenReady = !playWhenReady;
        if (player == null) { fallback = false; open(); }
        else if (prepared && playWhenReady) start();
        else if (prepared) player.pause();
        changed();
    }

    private boolean pausedForDictation;

    void beginDictation() {
        if (!playWhenReady) return;
        pausedForDictation = true;
        playWhenReady = false;
        if (playing()) player.pause();
        changed();
    }

    void endDictation(boolean cancelled) {
        boolean resume = cancelled && pausedForDictation && !playWhenReady;
        pausedForDictation = false;
        if (resume) toggle();
    }

    void close() {
        pausedForDictation = false;
        resetPlayer();
        verse = null;
        playWhenReady = false;
        changed();
    }

    private void resetPlayer() {
        MediaPlayer old = player;
        player = null;
        prepared = false;
        if (old != null) old.release();
    }
}
