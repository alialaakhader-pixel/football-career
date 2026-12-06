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

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class MainActivity extends Activity {
    private static final String GAME_URL = "https://alialaakhader-pixel.github.io/football-career/index.html";
    private static final String VERSION_URL = "https://raw.githubusercontent.com/alialaakhader-pixel/football-career/main/apk/version.json";
    private WebView web;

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
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        setContentView(web);
        web.loadUrl(GAME_URL);
        hideBars();
        checkUpdate();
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
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[4096]; int n;
                while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
                in.close();
                String json = bo.toString("UTF-8");
                int code = num(json, "versionCode");
                String link = str(json, "url");
                String name = str(json, "versionName");
                long have = installedCode();
                // only offer an update when both numbers are readable and the published one is strictly newer
                if (code > 0 && have > 0 && code > have && link != null && link.startsWith("http")) {
                    final int fc = code; final String fl = link; final String fn = name == null ? "" : name;
                    runOnUiThread(() -> offerUpdate(fc, fn, fl));
                }
            } catch (Exception e) { /* stay quiet: no update check failures shown to the player */ }
        }).start();
    }

    private static int num(String json, String key) {
        try {
            int i = json.indexOf("\"" + key + "\"");
            if (i < 0) return -1;
            int c = json.indexOf(':', i);
            int e = c + 1;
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
            int q1 = json.indexOf('"', c);
            int q2 = json.indexOf('"', q1 + 1);
            if (q1 < 0 || q2 < 0) return null;
            return json.substring(q1 + 1, q2);
        } catch (Exception e) { return null; }
    }

    private void offerUpdate(int code, String name, String link) {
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
        @JavascriptInterface public void installUpdate(String link) {
            runOnUiThread(() -> download(link));
        }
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
}
