package com.muostafa.academy;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.Window;
import android.webkit.*;
import android.database.Cursor;
import java.io.*;
import java.util.*;

public class MainActivity extends Activity {
  private WebView web;
  private static final String HOST = "appassets.academy";
  private static final int REQ_IMPORT = 71;
  private static final int REQ_EXPORT = 72;
  private String pendingExportPath = null;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    Window w = getWindow();
    w.setStatusBarColor(Color.parseColor("#0b0f1a"));
    w.setNavigationBarColor(Color.parseColor("#0b0f1a"));
    web = new WebView(this);
    web.setBackgroundColor(Color.parseColor("#0b0f1a"));
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.addJavascriptInterface(new Bridge(), "Android");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!HOST.equals(u.getHost())) return null;
        String p = u.getPath(); if (p == null || p.equals("/")) p = "/index.html";
        try {
          InputStream in = getAssets().open("web" + p);
          return new WebResourceResponse(mime(p), "utf-8", in);
        } catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0])); }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (HOST.equals(r.getUrl().getHost())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) {}
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient());
    web.loadUrl("https://" + HOST + "/index.html");
  }

  private String mime(String p) {
    if (p.endsWith(".js") || p.endsWith(".mjs")) return "text/javascript";
    if (p.endsWith(".html")) return "text/html";
    if (p.endsWith(".css")) return "text/css";
    if (p.endsWith(".json")) return "application/json";
    if (p.endsWith(".svg")) return "image/svg+xml";
    if (p.endsWith(".wasm")) return "application/wasm";
    if (p.endsWith(".zip") || p.endsWith(".whl")) return "application/zip";
    if (p.endsWith(".png")) return "image/png";
    if (p.endsWith(".woff2")) return "font/woff2";
    return "application/octet-stream";
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("window.__back&&window.__back()", new ValueCallback<String>() { public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); } });
  }

  /* ---------- نظام ملفات المشاريع ---------- */
  private File projectsRoot() {
    File d = new File(getFilesDir(), "projects");
    if (!d.exists()) d.mkdirs();
    return d;
  }
  private File safeFile(String rel) throws IOException {
    String clean = (rel == null ? "" : rel).replace('\\', '/');
    while (clean.startsWith("/")) clean = clean.substring(1);
    File f = new File(projectsRoot(), clean);
    String canon = f.getCanonicalPath();
    if (!canon.equals(projectsRoot().getCanonicalPath()) && !canon.startsWith(projectsRoot().getCanonicalPath() + File.separator))
      throw new IOException("bad path");
    return f;
  }
  private static String esc(String s) {
    StringBuilder o = new StringBuilder("\"");
    for (int i = 0; i < s.length(); i++) {
      char c = s.charAt(i);
      if (c == '"' || c == '\\') o.append('\\').append(c);
      else if (c == '\n') o.append("\\n");
      else if (c == '\r') o.append("\\r");
      else if (c == '\t') o.append("\\t");
      else if (c < 32) o.append(String.format("\\u%04x", (int) c));
      else o.append(c);
    }
    return o.append('"').toString();
  }
  private static byte[] readAll(InputStream in) throws IOException {
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    byte[] buf = new byte[8192]; int n;
    while ((n = in.read(buf)) != -1) o.write(buf, 0, n);
    return o.toByteArray();
  }

  @Override protected void onActivityResult(int req, int res, Intent data) {
    super.onActivityResult(req, res, data);
    if (res != RESULT_OK || data == null || data.getData() == null) {
      String cb = req == REQ_IMPORT ? "__fsImportCb" : "__fsExportCb";
      web.evaluateJavascript("window." + cb + " && window." + cb + "({\"ok\":false,\"err\":\"cancelled\"})", null);
      return;
    }
    Uri uri = data.getData();
    if (req == REQ_IMPORT) {
      try {
        String name = "file";
        Cursor c = getContentResolver().query(uri, null, null, null, null);
        if (c != null) {
          int i = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
          if (i >= 0 && c.moveToFirst()) name = c.getString(i);
          c.close();
        }
        InputStream in = getContentResolver().openInputStream(uri);
        String b64 = Base64.encodeToString(readAll(in), Base64.NO_WRAP);
        in.close();
        web.evaluateJavascript("window.__fsImportCb && window.__fsImportCb({\"ok\":true,\"name\":" + esc(name) + ",\"b64\":\"" + b64 + "\"})", null);
      } catch (Exception e) {
        web.evaluateJavascript("window.__fsImportCb && window.__fsImportCb({\"ok\":false,\"err\":" + esc(String.valueOf(e.getMessage())) + "})", null);
      }
    } else if (req == REQ_EXPORT) {
      try {
        File f = safeFile(pendingExportPath);
        InputStream in = new FileInputStream(f);
        OutputStream out = getContentResolver().openOutputStream(uri);
        byte[] buf = new byte[8192]; int n;
        while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
        in.close(); out.close();
        web.evaluateJavascript("window.__fsExportCb && window.__fsExportCb({\"ok\":true})", null);
      } catch (Exception e) {
        web.evaluateJavascript("window.__fsExportCb && window.__fsExportCb({\"ok\":false,\"err\":" + esc(String.valueOf(e.getMessage())) + "})", null);
      }
    }
  }

  public class Bridge {
    @JavascriptInterface public String saveFile(String name, String mime, String b64) {
      try {
        byte[] data = Base64.decode(b64, Base64.DEFAULT);
        if (Build.VERSION.SDK_INT >= 29) {
          ContentValues cv = new ContentValues();
          cv.put(MediaStore.Downloads.DISPLAY_NAME, name);
          cv.put(MediaStore.Downloads.MIME_TYPE, mime);
          cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
          Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
          OutputStream o = getContentResolver().openOutputStream(u); o.write(data); o.close();
          return "ok";
        }
        File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
        FileOutputStream o = new FileOutputStream(new File(dir, name)); o.write(data); o.close();
        return "ok";
      } catch (Exception e) { return "err:" + e.getMessage(); }
    }
    @JavascriptInterface public int sdk() { return Build.VERSION.SDK_INT; }

    /* ---- ملفات المشاريع (تخزين التطبيق الداخلي) ---- */
    @JavascriptInterface public String fsList(String dir) {
      try {
        File d = safeFile(dir);
        if (!d.exists()) d.mkdirs();
        File[] kids = d.listFiles();
        Arrays.sort(kids, new Comparator<File>() {
          public int compare(File a, File b) {
            if (a.isDirectory() != b.isDirectory()) return a.isDirectory() ? -1 : 1;
            return a.getName().compareToIgnoreCase(b.getName());
          }
        });
        StringBuilder o = new StringBuilder("{\"ok\":true,\"items\":[");
        for (int i = 0; i < kids.length; i++) {
          if (i > 0) o.append(',');
          o.append("{\"name\":").append(esc(kids[i].getName()))
           .append(",\"dir\":").append(kids[i].isDirectory())
           .append(",\"size\":").append(kids[i].isDirectory() ? 0 : kids[i].length()).append('}');
        }
        return o.append("]}").toString();
      } catch (Exception e) { return "{\"ok\":false,\"err\":" + esc(String.valueOf(e.getMessage())) + "}"; }
    }
    @JavascriptInterface public String fsRead(String path) {
      try {
        File f = safeFile(path);
        if (!f.isFile()) return "{\"ok\":false,\"err\":\"not a file\"}";
        InputStream in = new FileInputStream(f);
        String b64 = Base64.encodeToString(readAll(in), Base64.NO_WRAP);
        in.close();
        return "{\"ok\":true,\"b64\":\"" + b64 + "\"}";
      } catch (Exception e) { return "{\"ok\":false,\"err\":" + esc(String.valueOf(e.getMessage())) + "}"; }
    }
    @JavascriptInterface public String fsWrite(String path, String b64) {
      try {
        File f = safeFile(path);
        File parent = f.getParentFile();
        if (parent != null && !parent.exists()) parent.mkdirs();
        byte[] data = Base64.decode(b64, Base64.DEFAULT);
        FileOutputStream o = new FileOutputStream(f); o.write(data); o.close();
        return "{\"ok\":true}";
      } catch (Exception e) { return "{\"ok\":false,\"err\":" + esc(String.valueOf(e.getMessage())) + "}"; }
    }
    @JavascriptInterface public String fsMkdir(String path) {
      try {
        File f = safeFile(path);
        if (!f.exists() && !f.mkdirs()) return "{\"ok\":false,\"err\":\"mkdir failed\"}";
        return "{\"ok\":true}";
      } catch (Exception e) { return "{\"ok\":false,\"err\":" + esc(String.valueOf(e.getMessage())) + "}"; }
    }
    @JavascriptInterface public String fsDelete(String path) {
      try {
        File f = safeFile(path);
        if (!f.exists()) return "{\"ok\":false,\"err\":\"not found\"}";
        deleteRec(f);
        return "{\"ok\":true}";
      } catch (Exception e) { return "{\"ok\":false,\"err\":" + esc(String.valueOf(e.getMessage())) + "}"; }
    }
    @JavascriptInterface public String fsRename(String from, String to) {
      try {
        File a = safeFile(from), b = safeFile(to);
        if (!a.exists()) return "{\"ok\":false,\"err\":\"not found\"}";
        File parent = b.getParentFile();
        if (parent != null && !parent.exists()) parent.mkdirs();
        if (!a.renameTo(b)) return "{\"ok\":false,\"err\":\"rename failed\"}";
        return "{\"ok\":true}";
      } catch (Exception e) { return "{\"ok\":false,\"err\":" + esc(String.valueOf(e.getMessage())) + "}"; }
    }
    @JavascriptInterface public void fsImport() {
      runOnUiThread(new Runnable() { public void run() {
        try {
          Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
          i.addCategory(Intent.CATEGORY_OPENABLE);
          i.setType("*/*");
          startActivityForResult(i, REQ_IMPORT);
        } catch (Exception e) {
          web.evaluateJavascript("window.__fsImportCb && window.__fsImportCb({\"ok\":false,\"err\":" + esc(String.valueOf(e.getMessage())) + "})", null);
        }
      }});
    }
    @JavascriptInterface public void fsExport(final String path) {
      runOnUiThread(new Runnable() { public void run() {
        try {
          pendingExportPath = path;
          String name = path == null ? "file" : new File(path).getName();
          Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
          i.addCategory(Intent.CATEGORY_OPENABLE);
          i.setType("*/*");
          i.putExtra(Intent.EXTRA_TITLE, name);
          startActivityForResult(i, REQ_EXPORT);
        } catch (Exception e) {
          web.evaluateJavascript("window.__fsExportCb && window.__fsExportCb({\"ok\":false,\"err\":" + esc(String.valueOf(e.getMessage())) + "})", null);
        }
      }});
    }
  }
  private static void deleteRec(File f) {
    if (f.isDirectory()) { File[] k = f.listFiles(); if (k != null) for (File c : k) deleteRec(c); }
    f.delete();
  }
}
