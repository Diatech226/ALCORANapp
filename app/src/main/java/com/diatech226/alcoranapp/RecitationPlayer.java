package com.diatech226.alcoranapp;

import android.media.AudioAttributes;
import android.media.MediaPlayer;
import java.io.IOException;

final class RecitationPlayer {
    interface Listener {
        void changed();
        void started(QuranRepository.Verse verse);
        void ended(QuranRepository.Verse verse);
        void failed();
    }

    private final Listener listener;
    private MediaPlayer player;
    private QuranRepository.Verse verse;
    private QuranRepository.Reciter reciter;
    private boolean prepared;
    private boolean playWhenReady;
    private boolean fallback;

    RecitationPlayer(Listener listener) { this.listener = listener; }
    QuranRepository.Verse verse() { return verse; }
    boolean playing() { return prepared && player != null && player.isPlaying(); }

    int progress() {
        if (!prepared || player == null) return 0;
        int duration = player.getDuration();
        return duration > 0 ? (int) Math.min(1000L, 1000L * player.getCurrentPosition() / duration) : 0;
    }

    void select(QuranRepository.Verse verse, QuranRepository.Reciter reciter, boolean autoPlay) {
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
            else listener.changed();
        });
        source.setOnErrorListener((failed, what, extra) -> {
            handleFailure(source);
            return true;
        });
        source.setOnCompletionListener(finished -> {
            if (player != source) return;
            playWhenReady = false;
            listener.ended(verse);
        });
        try {
            source.setDataSource(reciter.url(verse, fallback));
            source.prepareAsync();
            listener.changed();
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
            resetPlayer();
            playWhenReady = false;
            listener.failed();
        }
    }

    private void start() {
        player.start();
        listener.started(verse);
        listener.changed();
    }

    void toggle() {
        if (verse == null) return;
        playWhenReady = !playWhenReady;
        if (player == null) { fallback = false; open(); }
        else if (prepared && playWhenReady) start();
        else if (prepared) player.pause();
        listener.changed();
    }

    void pause() {
        playWhenReady = false;
        if (playing()) player.pause();
        listener.changed();
    }

    void close() {
        resetPlayer();
        verse = null;
        playWhenReady = false;
        listener.changed();
    }

    private void resetPlayer() {
        MediaPlayer old = player;
        player = null;
        prepared = false;
        if (old != null) old.release();
    }
}
