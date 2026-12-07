package com.legend.bealegend;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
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
        // The game is fully bundled; no website or remote update check is required.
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

    private void checkUpdate() {
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(VERSION_URL).openConnection();
                c.setConnectTimeout(8000); c.setReadTimeout(8000);
                InputStream in = c.getInputStream();
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] buf = new byte[4096]; int n;
                while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
                in.close();
                String json = bo.toString("UTF-8");
                int code = num(json, "versionCode");
                String link = str(json, "url");
                String name = str(json, "versionName");
                long have = installedCode();
                if (code > 0 && have > 0 && code > have && link != null && link.startsWith("http")) {
                    final int fc = code; final String fl = link;
                    runOnUiThread(() -> offerUpdate(fc, fl));
                }
            } catch (Exception e) { /* offline: no update prompt, the game still runs */ }
        }).start();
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
        @JavascriptInterface public void installUpdate(String link) { runOnUiThread(() -> download(link)); }
    }

    private void download(String link) {
        Toast.makeText(this, "جاري تحميل التحديث...", Toast.LENGTH_SHORT).show();
        new Thread(() -> {
            try {
                File dir = new File(getExternalFilesDir(null), "updates");
                if (!dir.exists()) dir.mkdirs();
                File out = new File(dir, "legend-update.apk");
                HttpURLConnection c = (HttpURLConnection) new URL(link).openConnection();
                c.setConnectTimeout(15000); c.setReadTimeout(20000); c.setInstanceFollowRedirects(true);
                InputStream in = c.getInputStream();
                FileOutputStream fo = new FileOutputStream(out);
                byte[] buf = new byte[8192]; int n;
                while ((n = in.read(buf)) > 0) fo.write(buf, 0, n);
                fo.close(); in.close();
                runOnUiThread(() -> install(out));
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "تعذّر تحميل التحديث", Toast.LENGTH_SHORT).show());
            }
        }).start();
    }

    private void install(File apk) {
        try {
            Uri u = FileProvider.getUriForFile(this, "com.legend.bealegend.fileprovider", apk);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(u, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) {
            Toast.makeText(this, "افتح الإعدادات واسمح بتثبيت التطبيقات لهذا التطبيق", Toast.LENGTH_LONG).show();
        }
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
