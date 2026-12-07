package com.legend.bealegend;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import androidx.core.content.FileProvider;

import java.io.BufferedOutputStream;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.net.URLDecoder;

public class MainActivity extends Activity {
    private static final String VERSION_URL = "https://raw.githubusercontent.com/alialaakhader-pixel/football-career/main/apk/version.json";
    private WebView web;
    private AssetServer server;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setBackgroundColor(0xFF0A0F1A);
        hideBars();
        String local = null;
        try { server = new AssetServer(this); server.start(); local = server.url(); } catch (Exception e) { server = null; }
        if (local != null) { setContentView(web); web.loadUrl(local); }
        else { showLocalFailure(); }
        /* Check for a content-only update in the background. The installed APK remains usable offline;
           updated files are staged and switched atomically after a successful download. */
        if (CONTENT_UPDATES_ENABLED) checkContentUpdate();
        checkApkUpdate();
    }

    /* If the bundled files cannot be served, say so on screen. Never fall back to the network:
       the app must fail visibly rather than quietly load the website. */
    private void showLocalFailure() {
        android.widget.TextView t = new android.widget.TextView(this);
        t.setText("تعذّر تشغيل ملفات اللعبة داخل التطبيق.\n\nاضغط هنا للمحاولة مرة أخرى.");
        t.setTextColor(0xFFFFFFFF);
        t.setBackgroundColor(0xFF0A0F1A);
        t.setGravity(android.view.Gravity.CENTER);
        t.setTextSize(17);
        t.setPadding(56, 56, 56, 56);
        t.setOnClickListener(v -> recreate());
        setContentView(t);
    }

    private void hideBars() {
        View d = getWindow().getDecorView();
        d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    private long installedCode() {
        try {
            PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
            if (Build.VERSION.SDK_INT >= 28) return pi.getLongVersionCode();
            return pi.versionCode;
        } catch (Exception e) { return -1; }
    }

    private volatile boolean apkUpdateDownloading = false;
    private File pendingApkInstall;

    private void checkApkUpdate() {
        new Thread(() -> {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(VERSION_URL + "?t=" + System.currentTimeMillis()).openConnection();
                c.setConnectTimeout(10000); c.setReadTimeout(15000);
                c.setRequestProperty("Cache-Control", "no-cache");
                if (c.getResponseCode() != HttpURLConnection.HTTP_OK) return;
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                try (InputStream in = c.getInputStream()) {
                    byte[] b = new byte[4096]; int n;
                    while ((n = in.read(b)) > 0) out.write(b, 0, n);
                }
                String json = out.toString("UTF-8");
                int latest = num(json, "versionCode");
                String link = str(json, "url");
                if (latest > installedCode() && link != null && link.startsWith("https://")) {
                    offerUpdate(latest, link);
                }
            } catch (Exception e) {
                android.util.Log.i("EL6Update", "APK update check failed", e);
            } finally { if (c != null) c.disconnect(); }
        }).start();
    }

    private void downloadAndInstallUpdate(String link) {
        if (apkUpdateDownloading || link == null || !link.startsWith("https://")) return;
        apkUpdateDownloading = true;
        runOnUiThread(() -> Toast.makeText(this, "جاري تنزيل تحديث EL6...", Toast.LENGTH_LONG).show());
        new Thread(() -> {
            HttpURLConnection c = null;
            try {
                File dir = new File(getExternalFilesDir(null), "updates");
                if (!dir.exists() && !dir.mkdirs()) throw new Exception("Cannot create update folder");
                File apk = new File(dir, "EL6-update.apk");
                c = (HttpURLConnection) new URL(link).openConnection();
                c.setConnectTimeout(15000); c.setReadTimeout(120000); c.setInstanceFollowRedirects(true);
                int status = c.getResponseCode();
                if (status != HttpURLConnection.HTTP_OK) throw new Exception("Download failed: HTTP " + status);
                try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(apk)) {
                    byte[] b = new byte[65536]; int n;
                    while ((n = in.read(b)) > 0) out.write(b, 0, n);
                }
                if (!apk.isFile() || apk.length() < 1024 * 1024) throw new Exception("Downloaded APK is incomplete");
                pendingApkInstall = apk;
                runOnUiThread(() -> {
                    apkUpdateDownloading = false;
                    Toast.makeText(this, "اكتمل التنزيل. أكّد تثبيت التحديث في الشاشة التالية.", Toast.LENGTH_LONG).show();
                    launchApkInstaller();
                });
            } catch (Exception e) {
                apkUpdateDownloading = false;
                android.util.Log.e("EL6Update", "APK download failed", e);
                runOnUiThread(() -> Toast.makeText(this, "تعذر تنزيل التحديث. جرّب لاحقاً.", Toast.LENGTH_LONG).show());
            } finally { if (c != null) c.disconnect(); }
        }).start();
    }

    private void launchApkInstaller() {
        try {
            if (pendingApkInstall == null || !pendingApkInstall.isFile()) return;
            if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName()));
                startActivity(settings);
                Toast.makeText(this, "اسمح للتطبيق بتثبيت التحديثات، ثم ارجع إلى EL6.", Toast.LENGTH_LONG).show();
                return;
            }
            Uri uri = FileProvider.getUriForFile(this,
                    "com.legend.bealegend.fileprovider", pendingApkInstall);
            Intent install = new Intent(Intent.ACTION_VIEW);
            install.setDataAndType(uri, "application/vnd.android.package-archive");
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(install);
        } catch (Exception e) {
            android.util.Log.e("EL6Update", "Could not launch APK installer", e);
            Toast.makeText(this, "تعذر فتح شاشة تثبيت التحديث.", Toast.LENGTH_LONG).show();
        }
    }

    private static final boolean CONTENT_UPDATES_ENABLED = true;

    private int bundledContentVersion() {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(getAssets().open("content-version.txt"), "UTF-8"))) {
            return Math.max(1, Integer.parseInt(reader.readLine().trim()));
        } catch (Exception ignored) { return 1; }
    }

    private static final String CONTENT_UPDATE_URL = "https://raw.githubusercontent.com/alialaakhader-pixel/football-career/main/content-update.json";

    private void checkContentUpdate() {
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(CONTENT_UPDATE_URL + "?t=" + System.currentTimeMillis()).openConnection();
                c.setConnectTimeout(10000); c.setReadTimeout(15000);
                c.setRequestProperty("Cache-Control", "no-cache");
                InputStream in = c.getInputStream();
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] buf = new byte[4096]; int n;
                while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
                in.close(); c.disconnect();
                String json = bo.toString("UTF-8");
                int latest = num(json, "contentVersion");
                String link = str(json, "contentUrl");
                int installed = getPreferences(MODE_PRIVATE).getInt("content_version", bundledContentVersion());
                if (latest > installed && link != null && link.startsWith("https://")) {
                    downloadContentUpdate(link, latest);
                }
            } catch (Exception e) { android.util.Log.i("EL6Update", "Offline or update check failed", e); }
        }).start();
    }

    private void downloadContentUpdate(String link, int version) {
        runOnUiThread(() -> Toast.makeText(this, "EL6: يتم تنزيل تحديث اللعبة تلقائياً...", Toast.LENGTH_LONG).show());
        new Thread(() -> {
            File tempZip = new File(getCacheDir(), "el6-content-update.zip");
            File stage = new File(getFilesDir(), "game-content-stage");
            File live = new File(getFilesDir(), "game-content");
            File backup = new File(getFilesDir(), "game-content-backup");
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(link).openConnection();
                c.setConnectTimeout(15000); c.setReadTimeout(60000); c.setInstanceFollowRedirects(true);
                try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(tempZip)) {
                    byte[] buf = new byte[65536]; int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                } finally { c.disconnect(); }
                deleteTree(stage);
                if (!stage.mkdirs() && !stage.isDirectory()) throw new Exception("Cannot create staging directory");
                unzipSafely(tempZip, stage);
                if (!new File(stage, "index.html").isFile()) throw new Exception("Update package is missing index.html");
                deleteTree(backup);
                if (live.exists() && !live.renameTo(backup)) throw new Exception("Cannot preserve current game files");
                if (!stage.renameTo(live)) {
                    if (backup.exists()) backup.renameTo(live);
                    throw new Exception("Cannot activate new game files");
                }
                deleteTree(backup);
                getPreferences(MODE_PRIVATE).edit().putInt("content_version", version).apply();
                runOnUiThread(() -> {
                    Toast.makeText(this, "تم تحديث EL6 بنجاح! جاري إعادة تشغيل اللعبة...", Toast.LENGTH_LONG).show();
                    if (web != null) { web.clearCache(true); web.reload(); }
                });
            } catch (Exception e) {
                deleteTree(stage);
                runOnUiThread(() -> Toast.makeText(this, "تعذر تطبيق التحديث؛ ستستمر اللعبة بالنسخة الحالية", Toast.LENGTH_LONG).show());
                android.util.Log.e("EL6Update", "Content update failed", e);
            } finally { try { tempZip.delete(); } catch (Exception ignored) { } }
        }).start();
    }

    private void unzipSafely(File zipFile, File destination) throws Exception {
        String root = destination.getCanonicalPath() + File.separator;
        try (ZipInputStream zis = new ZipInputStream(new java.io.FileInputStream(zipFile))) {
            ZipEntry entry;
            byte[] buffer = new byte[65536];
            while ((entry = zis.getNextEntry()) != null) {
                File target = new File(destination, entry.getName());
                String canonical = target.getCanonicalPath();
                if (!canonical.startsWith(root)) throw new Exception("Unsafe update archive path");
                if (entry.isDirectory()) {
                    if (!target.mkdirs() && !target.isDirectory()) throw new Exception("Cannot create update folder");
                } else {
                    File parent = target.getParentFile();
                    if (parent != null && !parent.exists() && !parent.mkdirs()) throw new Exception("Cannot create update folder");
                    try (FileOutputStream out = new FileOutputStream(target)) {
                        int n; while ((n = zis.read(buffer)) > 0) out.write(buffer, 0, n);
                    }
                }
                zis.closeEntry();
            }
        }
    }

    private void deleteTree(File file) {
        if (file == null || !file.exists()) return;
        if (file.isDirectory()) {
            File[] children = file.listFiles();
            if (children != null) for (File child : children) deleteTree(child);
        }
        try { file.delete(); } catch (Exception ignored) { }
    }

    private static int num(String json, String key) {
        try {
            int i = json.indexOf("\"" + key + "\"");
            if (i < 0) return -1;
            int c = json.indexOf(':', i); int e = c + 1;
            while (e < json.length() && "-0123456789".indexOf(json.charAt(e)) < 0) e++;
            int st = e;
            while (e < json.length() && "0123456789".indexOf(json.charAt(e)) >= 0) e++;
            if (st == e) return -1;
            return Integer.parseInt(json.substring(st, e));
        } catch (Exception e) { return -1; }
    }

    private static String str(String json, String key) {
        try {
            int i = json.indexOf("\"" + key + "\"");
            if (i < 0) return null;
            int c = json.indexOf(':', i);
            int q1 = json.indexOf('"', c); int q2 = json.indexOf('"', q1 + 1);
            if (q1 < 0 || q2 < 0) return null;
            return json.substring(q1 + 1, q2);
        } catch (Exception e) { return null; }
    }

    private void offerUpdate(int code, String link) {
        String js = "(function(){if(document.getElementById('apkupd'))return;"
                + "var d=document.createElement('div');d.id='apkupd';"
                + "d.style.cssText='position:fixed;left:10px;right:10px;bottom:10px;z-index:99999;background:#0e1c2e;border:1px solid #ffd23f;color:#fff;border-radius:14px;padding:12px 14px;font:600 14px sans-serif;direction:rtl;display:flex;gap:10px;align-items:center;box-shadow:0 8px 26px #000a';"
                + "d.innerHTML='<div style=\"flex:1\">تحديث جديد متاح ('+"+code+"+')</div>';"
                + "var b=document.createElement('button');b.textContent='تحديث';"
                + "b.style.cssText='background:linear-gradient(160deg,#ffe36a,#ff9a1f);border:0;color:#20180a;font-weight:800;border-radius:10px;padding:9px 16px;font-family:inherit';"
                + "b.onclick=function(){b.textContent='جاري التحميل...';AndroidApp.installUpdate('" + link + "')};"
                + "var x=document.createElement('button');x.textContent='لاحقاً';x.style.cssText='background:#16233a;border:1px solid #2c3d70;color:#fff;border-radius:10px;padding:9px 12px;font-family:inherit';x.onclick=function(){d.remove()};"
                + "d.appendChild(b);d.appendChild(x);document.body.appendChild(d);})();";
        try { web.evaluateJavascript(js, null); } catch (Exception e) { }
    }

    private class Bridge {
        @JavascriptInterface public void installUpdate(String link) { downloadAndInstallUpdate(link); }
    }

    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) { web.goBack(); return; }
        super.onBackPressed();
    }

    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); hideBars(); }
    @Override protected void onDestroy() { if (server != null) server.stop(); super.onDestroy(); }
}

/* Serves the bundled game out of assets over a loopback HTTP origin, so fetch/XHR,
   audio and module loading behave exactly like on the web, with no network. */
class AssetServer {
    private final Activity app;
    private ServerSocket ss;
    private volatile int port = 0;

    AssetServer(Activity a) { app = a; }

    void start() throws Exception {
        ss = new ServerSocket(0, 64, InetAddress.getByName("127.0.0.1"));
        port = ss.getLocalPort();
        Thread t = new Thread(() -> {
            while (ss != null && !ss.isClosed()) {
                try {
                    final Socket c = ss.accept();
                    Thread h = new Thread(() -> handle(c));
                    h.setDaemon(true);
                    h.start();
                } catch (Exception e) { break; }
            }
        });
        t.setDaemon(true);
        t.start();
    }

    String url() { return port > 0 ? "http://127.0.0.1:" + port + "/index.html?app=1" : null; }

    void stop() { try { if (ss != null) ss.close(); } catch (Exception e) { } ss = null; port = 0; }

    private void handle(Socket c) {
        try {
            c.setSoTimeout(20000);
            BufferedReader br = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
            String line = br.readLine();
            if (line == null) { c.close(); return; }
            String[] parts = line.split(" ");
            String path = parts.length > 1 ? parts[1] : "/";
            String rangeHdr = null;
            while ((line = br.readLine()) != null && line.length() > 0) {
                int i = line.indexOf(':');
                if (i > 0 && line.substring(0, i).trim().equalsIgnoreCase("range"))
                    rangeHdr = line.substring(i + 1).trim();
            }
            int qi = path.indexOf('?');
            if (qi >= 0) path = path.substring(0, qi);
            if (path.isEmpty() || path.equals("/")) path = "/index.html";
            if (path.startsWith("/")) path = path.substring(1);
            try { path = URLDecoder.decode(path, "UTF-8"); } catch (Exception e) { }
            if (path.contains("..")) { send(c, "403 Forbidden", "text/plain", "no".getBytes("UTF-8"), null); return; }
            byte[] data;
            try { data = readAsset(path); } catch (Exception e) { data = null; }
            if (data == null) { send(c, "404 Not Found", "text/plain", "missing".getBytes("UTF-8"), null); return; }
            String mime = mimeOf(path);
            if (rangeHdr != null && rangeHdr.toLowerCase().startsWith("bytes=")) {
                int st = 0, en = data.length - 1;
                String spec = rangeHdr.substring(6);
                int dash = spec.indexOf('-');
                try {
                    if (dash > 0) st = Integer.parseInt(spec.substring(0, dash).trim());
                    if (dash >= 0 && dash < spec.length() - 1) en = Math.min(data.length - 1, Integer.parseInt(spec.substring(dash + 1).trim()));
                } catch (Exception e) { }
                if (st < 0 || st > en || st >= data.length) {
                    send(c, "416 Range Not Satisfiable", "text/plain", "bad range".getBytes("UTF-8"), null);
                    return;
                }
                byte[] slice = new byte[en - st + 1];
                System.arraycopy(data, st, slice, 0, slice.length);
                send(c, "206 Partial Content", mime, slice, "bytes " + st + "-" + en + "/" + data.length);
            } else {
                send(c, "200 OK", mime, data, null);
            }
        } catch (Exception e) {
        } finally {
            try { c.close(); } catch (Exception e) { }
        }
    }

    private byte[] readAsset(String path) throws Exception {
        File updated = new File(app.getFilesDir(), "game-content/" + path);
        if (updated.isFile()) {
            try (InputStream override = new java.io.FileInputStream(updated); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] b = new byte[65536]; int n; while ((n = override.read(b)) > 0) out.write(b, 0, n); return out.toByteArray();
            }
        }
        InputStream is = app.getAssets().open(path);
        try {
            ByteArrayOutputStream bo = new ByteArrayOutputStream(Math.max(4096, is.available()));
            byte[] buf = new byte[65536];
            int n;
            while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
            return bo.toByteArray();
        } finally { is.close(); }
    }

    private void send(Socket c, String status, String mime, byte[] body, String contentRange) throws Exception {
        OutputStream o = new BufferedOutputStream(c.getOutputStream());
        StringBuilder h = new StringBuilder();
        h.append("HTTP/1.1 ").append(status).append("\r\n");
        h.append("Content-Type: ").append(mime).append("\r\n");
        h.append("Content-Length: ").append(body.length).append("\r\n");
        h.append("Accept-Ranges: bytes\r\n");
        h.append("Cache-Control: max-age=600\r\n");
        h.append("Access-Control-Allow-Origin: *\r\n");
        if (contentRange != null) h.append("Content-Range: ").append(contentRange).append("\r\n");
        h.append("Connection: close\r\n\r\n");
        o.write(h.toString().getBytes("UTF-8"));
        o.write(body);
        o.flush();
    }

    private String mimeOf(String p) {
        String l = p.toLowerCase();
        if (l.endsWith(".html") || l.endsWith(".htm")) return "text/html; charset=utf-8";
        if (l.endsWith(".js") || l.endsWith(".mjs")) return "application/javascript; charset=utf-8";
        if (l.endsWith(".css")) return "text/css; charset=utf-8";
        if (l.endsWith(".json") || l.endsWith(".webmanifest")) return "application/json; charset=utf-8";
        if (l.endsWith(".png")) return "image/png";
        if (l.endsWith(".jpg") || l.endsWith(".jpeg")) return "image/jpeg";
        if (l.endsWith(".webp")) return "image/webp";
        if (l.endsWith(".svg")) return "image/svg+xml";
        if (l.endsWith(".glb")) return "model/gltf-binary";
        if (l.endsWith(".gltf")) return "model/gltf+json";
        if (l.endsWith(".ogg")) return "audio/ogg";
        if (l.endsWith(".mp3")) return "audio/mpeg";
        if (l.endsWith(".wav")) return "audio/wav";
        if (l.endsWith(".woff2")) return "font/woff2";
        if (l.endsWith(".txt") || l.endsWith(".md")) return "text/plain; charset=utf-8";
        return "application/octet-stream";
    }
}
