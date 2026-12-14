package com.diatech226.alcoranapp;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.net.Uri;
import androidx.exifinterface.media.ExifInterface;
import com.googlecode.tesseract.android.TessBaseAPI;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InterruptedIOException;
import java.util.zip.GZIPInputStream;

final class NativeOcr {
    private TessBaseAPI active;
    private boolean cancelled;

    synchronized void cancel() {
        cancelled = true;
        if (active != null) active.stop();
    }

    private synchronized void checkCancelled() throws InterruptedIOException {
        if (cancelled || Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
    }

    String read(Context context, Uri uri) throws IOException {
        File data = prepareModel(context);
        checkCancelled();
        Bitmap bitmap = decode(context, uri);
        TessBaseAPI engine = new TessBaseAPI();
        try {
            if (!engine.init(data.getAbsolutePath(), "ara", TessBaseAPI.OEM_LSTM_ONLY)) {
                throw new IOException("Arabic OCR model unavailable");
            }
            engine.setPageSegMode(TessBaseAPI.PageSegMode.PSM_SINGLE_BLOCK);
            engine.setImage(bitmap);
            synchronized (this) {
                checkCancelled();
                active = engine;
            }
            String text = engine.getUTF8Text();
            checkCancelled();
            return text == null ? "" : text.trim();
        } finally {
            synchronized (this) { active = null; }
            engine.recycle();
            bitmap.recycle();
        }
    }

    private static synchronized File prepareModel(Context context) throws IOException {
        File root = new File(context.getFilesDir(), "quran-ocr");
        File directory = new File(root, "tessdata");
        if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("OCR model directory unavailable");
        File model = new File(directory, "ara.traineddata");
        if (model.isFile() && model.length() > 0) return root;
        File pending = File.createTempFile("ara-", ".pending", directory);
        try {
            try (InputStream source = new GZIPInputStream(context.getAssets().open("ara.traineddata.gz"));
                 FileOutputStream output = new FileOutputStream(pending)) {
                byte[] bytes = new byte[8192];
                for (int count; (count = source.read(bytes)) != -1;) output.write(bytes, 0, count);
            }
            if (!pending.renameTo(model)) throw new IOException("Cannot install OCR model");
            return root;
        } finally {
            pending.delete();
        }
    }

    private static InputStream open(Context context, Uri uri) throws IOException {
        InputStream input = context.getContentResolver().openInputStream(uri);
        if (input == null) throw new IOException("Image unavailable");
        return input;
    }

    private static Bitmap decode(Context context, Uri uri) throws IOException {
        BitmapFactory.Options options = new BitmapFactory.Options();
        options.inJustDecodeBounds = true;
        try (InputStream input = open(context, uri)) { BitmapFactory.decodeStream(input, null, options); }
        if (options.outWidth <= 0 || options.outHeight <= 0) throw new IOException("Unreadable image");
        options.inSampleSize = 1;
        while (Math.max(options.outWidth, options.outHeight) / options.inSampleSize > 2200) options.inSampleSize *= 2;
        options.inJustDecodeBounds = false;
        Bitmap image;
        try (InputStream input = open(context, uri)) { image = BitmapFactory.decodeStream(input, null, options); }
        if (image == null) throw new IOException("Unreadable image");
        int orientation;
        try (InputStream input = open(context, uri)) {
            orientation = new ExifInterface(input).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
        } catch (IOException unsupported) { return image; }

        Matrix transform = new Matrix();
        switch (orientation) {
            case ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> transform.setScale(-1, 1);
            case ExifInterface.ORIENTATION_ROTATE_180 -> transform.setRotate(180);
            case ExifInterface.ORIENTATION_FLIP_VERTICAL -> transform.setScale(1, -1);
            case ExifInterface.ORIENTATION_TRANSPOSE -> { transform.setRotate(90); transform.postScale(-1, 1); }
            case ExifInterface.ORIENTATION_ROTATE_90 -> transform.setRotate(90);
            case ExifInterface.ORIENTATION_TRANSVERSE -> { transform.setRotate(-90); transform.postScale(-1, 1); }
            case ExifInterface.ORIENTATION_ROTATE_270 -> transform.setRotate(-90);
            default -> { return image; }
        }
        Bitmap oriented = Bitmap.createBitmap(image, 0, 0, image.getWidth(), image.getHeight(), transform, true);
        if (image != oriented) image.recycle();
        return oriented;
    }
}
