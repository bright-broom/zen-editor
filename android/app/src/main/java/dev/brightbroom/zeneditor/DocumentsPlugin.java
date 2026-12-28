package dev.brightbroom.zeneditor;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "Documents")
public class DocumentsPlugin extends Plugin {

    private static final int MAX_FILE_SIZE = 10 * 1024 * 1024;
    private static final int READ_WRITE =
        Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;

    private WebView printPage;

    @Override
    public void load() {
        getActivity()
            .getOnBackPressedDispatcher()
            .addCallback(
                getActivity(),
                new OnBackPressedCallback(true) {
                    @Override
                    public void handleOnBackPressed() {
                        if (hasListeners("back")) notifyListeners("back", new JSObject());
                        else getActivity().moveTaskToBack(true);
                    }
                }
            );
        openFromIntent(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        openFromIntent(intent);
    }

    private void openFromIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_VIEW.equals(action) && !Intent.ACTION_EDIT.equals(action)) return;
        Uri uri = intent.getData();
        if (uri == null || !ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) return;
        intent.setAction(Intent.ACTION_MAIN);
        keepAccess(uri);
        JSArray files = new JSArray();
        files.put(describe(uri));
        notifyListeners("filesOpened", new JSObject().put("files", files), true);
    }

    @PluginMethod
    public void open(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("*/*")
            .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        startActivityForResult(call, intent, "handlePicked");
    }

    @PluginMethod
    public void create(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/octet-stream")
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "untitled.txt"));
        startActivityForResult(call, intent, "handlePicked");
    }

    @ActivityCallback
    private void handlePicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSArray files = new JSArray();
        Intent data = result.getData();
        if (result.getResultCode() == Activity.RESULT_OK && data != null) {
            for (Uri uri : getUris(data)) {
                keepAccess(uri);
                files.put(describe(uri));
            }
        }
        call.resolve(new JSObject().put("files", files));
    }

    private static List<Uri> getUris(Intent data) {
        List<Uri> uris = new ArrayList<>();
        ClipData clip = data.getClipData();
        if (clip != null) {
            for (int index = 0; index < clip.getItemCount(); index++) uris.add(clip.getItemAt(index).getUri());
        } else if (data.getData() != null) {
            uris.add(data.getData());
        }
        return uris;
    }

    private void keepAccess(Uri uri) {
        for (int flags : new int[] { READ_WRITE, Intent.FLAG_GRANT_READ_URI_PERMISSION }) {
            try {
                getContext().getContentResolver().takePersistableUriPermission(uri, flags);
                return;
            } catch (SecurityException ignored) {}
        }
    }

    private JSObject describe(Uri uri) {
        String name = null;
        try (Cursor cursor = query(uri, OpenableColumns.DISPLAY_NAME)) {
            if (cursor != null && cursor.moveToFirst()) name = cursor.getString(0);
        } catch (RuntimeException ignored) {}
        if (name == null) name = uri.getLastPathSegment();
        return new JSObject()
            .put("token", uri.toString())
            .put("key", uri.toString())
            .put("name", name == null ? "untitled.txt" : name);
    }

    private long getModified(Uri uri) {
        try (Cursor cursor = query(uri, DocumentsContract.Document.COLUMN_LAST_MODIFIED)) {
            return cursor != null && cursor.moveToFirst() ? cursor.getLong(0) : 0;
        } catch (RuntimeException ignored) {
            return 0;
        }
    }

    private Cursor query(Uri uri, String column) {
        return getContext().getContentResolver().query(uri, new String[] { column }, null, null, null);
    }

    @PluginMethod
    public void read(PluginCall call) {
        Uri uri = Uri.parse(call.getString("token", ""));
        long modified = getModified(uri);
        try (InputStream input = getContext().getContentResolver().openInputStream(uri)) {
            if (input == null) throw new FileNotFoundException();
            ByteArrayOutputStream content = new ByteArrayOutputStream();
            byte[] buffer = new byte[64 * 1024];
            for (int size; (size = input.read(buffer)) != -1;) {
                content.write(buffer, 0, size);
                if (content.size() > MAX_FILE_SIZE) {
                    call.reject("The file is too large", "TOO_LARGE");
                    return;
                }
            }
            call.resolve(
                new JSObject()
                    .put("data", Base64.encodeToString(content.toByteArray(), Base64.NO_WRAP))
                    .put("modified", modified)
            );
        } catch (Exception error) {
            reject(call, error);
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        Uri uri = Uri.parse(call.getString("token", ""));
        byte[] content = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
        try (OutputStream output = getContext().getContentResolver().openOutputStream(uri, "wt")) {
            if (output == null) throw new FileNotFoundException();
            output.write(content);
        } catch (Exception error) {
            reject(call, error);
            return;
        }
        call.resolve();
    }

    private void reject(PluginCall call, Exception error) {
        boolean isMissing =
            error instanceof FileNotFoundException ||
            error instanceof SecurityException ||
            error instanceof IllegalArgumentException;
        call.reject(error.getMessage(), isMissing ? "NOT_FOUND" : null, error);
    }

    @PluginMethod
    public void share(PluginCall call) {
        try {
            File folder = new File(getContext().getCacheDir(), "shared");
            if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("No cache folder");
            File file = new File(folder, call.getString("name", "untitled.txt").replace('/', '_'));
            try (FileOutputStream output = new FileOutputStream(file)) {
                output.write(Base64.decode(call.getString("data", ""), Base64.DEFAULT));
            }
            Uri uri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                file
            );
            Intent intent = new Intent(Intent.ACTION_SEND)
                .setType("text/plain")
                .putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            intent.setClipData(ClipData.newRawUri(null, uri));
            getActivity().startActivity(Intent.createChooser(intent, null));
            call.resolve();
        } catch (Exception error) {
            call.reject(error.getMessage(), error);
        }
    }

    @PluginMethod
    public void print(PluginCall call) {
        String name = call.getString("name", "Zen Editor");
        String html = call.getString("html", "");
        getActivity()
            .runOnUiThread(() -> {
                printPage = new WebView(getActivity());
                printPage.setWebViewClient(
                    new WebViewClient() {
                        @Override
                        public void onPageFinished(WebView view, String url) {
                            PrintManager manager = (PrintManager) getActivity()
                                .getSystemService(Context.PRINT_SERVICE);
                            manager.print(
                                name,
                                view.createPrintDocumentAdapter(name),
                                new PrintAttributes.Builder().build()
                            );
                            printPage = null;
                            call.resolve();
                        }
                    }
                );
                printPage.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
            });
    }

    @PluginMethod
    public void leave(PluginCall call) {
        getActivity().moveTaskToBack(true);
        call.resolve();
    }
}
