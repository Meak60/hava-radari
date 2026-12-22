package io.github.meak60.havaradari;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.time.Instant;

/**
 * Ana ekran widget'ı: kayıtlı konum için şu anki sıcaklık, hava simgesi, durum, hissedilen ve hamle.
 * Veriyi uygulamanın kullandığı aynı GFS dosyasından kendisi indirir (yaklaşık 30 dakikada bir);
 * konumu ve dili uygulama kaydeder (WidgetBridge). Konum hiçbir yere gönderilmez.
 */
public class BoranWidget extends AppWidgetProvider {
    static final String PREFS = "boran_widget";
    private static final int GW = 720, GA = 361, GC = GA + 181;

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        final PendingResult res = goAsync();
        new Thread(() -> {
            try { render(ctx, mgr, ids); } catch (Throwable ignored) { } finally { res.finish(); }
        }).start();
    }

    /** Uygulama konum/dil kaydettiğinde tüm widget'ları yenile. */
    static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, BoranWidget.class));
        if (ids.length == 0) return;
        Intent i = new Intent(ctx, BoranWidget.class).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        ctx.sendBroadcast(i);
    }

    private static void render(Context ctx, AppWidgetManager mgr, int[] ids) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_boran);
        Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (open != null) v.setOnClickPendingIntent(R.id.w_root,
                PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        JSONObject cfg = null;
        try { cfg = new JSONObject(p.getString("cfg", "")); } catch (Exception ignored) { }
        if (cfg == null || !cfg.has("lat")) {
            v.setTextViewText(R.id.w_place, "Boran");
            v.setTextViewText(R.id.w_icon, "🌤️");
            v.setTextViewText(R.id.w_temp, "");
            v.setTextViewText(R.id.w_desc, cfg != null ? cfg.optString("hint", "") : "");
            v.setViewVisibility(R.id.w_extra, View.GONE);
            mgr.updateAppWidget(ids, v);
            return;
        }
        JSONObject now = null;
        try { now = fetchNow(cfg); p.edit().putString("last", now.toString()).apply(); } catch (Exception e) {
            try {   // çevrimdışı: son değer 3 saatten yeniyse göster
                JSONObject last = new JSONObject(p.getString("last", ""));
                if (System.currentTimeMillis() - last.getLong("at") < 3 * 3600_000L) now = last;
            } catch (Exception ignored) { }
        }
        JSONObject lang = cfg.optJSONObject("lang");
        v.setTextViewText(R.id.w_place, cfg.optString("name", ""));
        if (now == null) {
            v.setTextViewText(R.id.w_icon, "·");
            v.setTextViewText(R.id.w_temp, "--°");
            v.setTextViewText(R.id.w_desc, "");
            v.setViewVisibility(R.id.w_extra, View.GONE);
        } else {
            int code = now.optInt("code");
            boolean day = now.optBoolean("day", true);
            v.setTextViewText(R.id.w_icon, icon(code, day));
            v.setTextViewText(R.id.w_temp, Math.round(now.optDouble("t")) + "°");
            String desc = lang != null ? lang.optJSONObject("w") != null ? lang.optJSONObject("w").optString(descKey(code, day), "") : "" : "";
            v.setTextViewText(R.id.w_desc, desc);
            if (now.has("f")) {
                String feels = lang != null ? lang.optString("feels", "") : "";
                String kmh = lang != null ? lang.optString("kmh", "km/h") : "km/h";
                v.setTextViewText(R.id.w_extra, feels + " " + Math.round(now.optDouble("f")) + "° · 💨 " + Math.round(now.optDouble("g")) + " " + kmh);
                v.setViewVisibility(R.id.w_extra, View.VISIBLE);
            } else v.setViewVisibility(R.id.w_extra, View.GONE);
        }
        mgr.updateAppWidget(ids, v);
    }

    // ── veri ──
    private static byte[] get(String u) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(6000); c.setReadTimeout(8000);
        c.setRequestProperty("Cache-Control", "no-cache");
        try (InputStream in = c.getInputStream()) {
            if (c.getResponseCode() != 200) throw new Exception("http " + c.getResponseCode());
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[16384]; int n;
            while ((n = in.read(b)) > 0) o.write(b, 0, n);
            return o.toByteArray();
        } finally { c.disconnect(); }
    }

    private static JSONObject fetchNow(JSONObject cfg) throws Exception {
        String base = cfg.getString("url");
        double lat = cfg.getDouble("lat"), lon = cfg.getDouble("lon");
        JSONObject meta = new JSONObject(new String(get(base + "latest.json"), "UTF-8"));
        long t0 = Instant.parse(meta.getString("start")).toEpochMilli(), now = System.currentTimeMillis();
        int h = (int) Math.round((now - t0) / 3600_000.0);
        h = Math.max(0, Math.min(meta.getInt("hours") - 1, h));
        byte[] img = get(base + meta.getString("path") + String.format("h%03d.webp", h));
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inPreferredConfig = Bitmap.Config.ARGB_8888; o.inScaled = false; o.inPremultiplied = false;
        Bitmap bmp = BitmapFactory.decodeByteArray(img, 0, img.length, o);
        if (bmp == null || bmp.getWidth() != GW || bmp.getHeight() < GA + 181) throw new Exception("bad image");
        double[] s = sample(bmp, lat, lon);
        bmp.recycle();
        JSONObject r = new JSONObject();
        r.put("at", now).put("t", s[5]).put("code", wxCode(s)).put("day", sunElev(lat, lon, now) > -0.833);
        if (s.length > 6) r.put("f", s[7]).put("g", s[6]);
        return r;
    }

    private static int px(Bitmap b, int x, int y, int ch) {
        int c = b.getPixel(x, y);
        return ch == 0 ? (c >> 16) & 255 : ch == 1 ? (c >> 8) & 255 : c & 255;
    }

    /** app.js sampleAt ile aynı çözümleme (çift doğrusal). */
    static double[] sample(Bitmap d, double lat, double lon) {
        lon = ((lon % 360) + 360) % 360;
        lat = Math.max(-90, Math.min(90, lat));
        boolean ext = d.getHeight() >= GC + 181;
        double[] out = new double[ext ? 12 : 6];
        double y = (90 - lat) * 2, x = lon * 2;
        int i = Math.min(GA - 2, (int) Math.floor(y)), j = ((int) Math.floor(x)) % GW, j1 = (j + 1) % GW;
        double ty = y - i, tx = x - Math.floor(x);
        double[] w = { (1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty };
        int[][] q = { { j, i }, { j1, i }, { j, i + 1 }, { j1, i + 1 } };
        for (int k = 0; k < 4; k++) {
            double g = px(d, q[k][0], q[k][1], 1) / 50.0;
            out[0] += g * g * w[k];
            out[1] += px(d, q[k][0], q[k][1], 2) / 255.0 * w[k];
            out[2] += px(d, q[k][0], q[k][1], 0) / 255.0 * w[k];
        }
        y = 90 - lat; x = lon;
        i = Math.min(179, (int) Math.floor(y)); j = ((int) Math.floor(x)) % 360; j1 = (j + 1) % 360;
        ty = y - i; tx = x - Math.floor(x);
        w = new double[] { (1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty };
        q = new int[][] { { j, i }, { j1, i }, { j, i + 1 }, { j1, i + 1 } };
        for (int k = 0; k < 4; k++) {
            int cx = q[k][0], cy = q[k][1];
            out[3] += (px(d, cx, GA + cy, 0) - 128) / 2.0 * 3.6 * w[k];
            out[4] += (px(d, cx, GA + cy, 1) - 128) / 2.0 * 3.6 * w[k];
            out[5] += (px(d, cx, GA + cy, 2) / 2.0 - 60) * w[k];
            if (ext) {
                out[6] += px(d, cx + 360, GA + cy, 0) / 4.0 * 3.6 * w[k];
                out[7] += (px(d, cx + 360, GA + cy, 1) / 2.0 - 60) * w[k];
                out[8] += px(d, cx + 360, GA + cy, 2) / 2.55 * w[k];
                out[9] += px(d, cx, GC + cy, 0) * 100.0 * w[k];
                double sn = px(d, cx, GC + cy, 1) / 16.0, ce = px(d, cx, GC + cy, 2) / 4.0;
                out[10] += sn * sn * w[k];
                out[11] += ce * ce * w[k];
            }
        }
        return out;
    }

    private static double smooth(double a, double b, double x) {
        double t = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
    }

    /** app.js wxCode ile aynı. */
    static int wxCode(double[] v) {
        double P = v[0], SF = v[1], C = v[2];
        if (v.length > 11) {
            double k = smooth(150, 1200, v[11]) * smooth(0.15, 1.2, P);
            int st = k >= 0.55 ? 2 : k >= 0.2 ? 1 : 0;
            if (st > 0 && SF <= 0.5) return st == 2 ? 96 : 95;
            if (P < 0.1 && v[9] < 1000) return 45;
        }
        if (P >= 0.1) {
            if (SF > 0.5) return P < 0.5 ? 71 : P < 2 ? 73 : 75;
            return P < 0.5 ? 61 : P < 3 ? 63 : 65;
        }
        return C < 0.15 ? 0 : C < 0.45 ? 1 : C < 0.8 ? 2 : 3;
    }

    static String icon(int c, boolean day) {
        if (!day && (c == 0 || c == 1)) return "🌙";
        if (!day && c == 2) return "☁️";
        switch (c) {
            case 0: return "☀️"; case 1: return "🌤️"; case 2: return "⛅"; case 3: return "☁️";
            case 45: return "🌫️"; case 61: case 63: case 65: return "🌧️";
            case 71: case 73: return "🌨️"; case 75: return "❄️";
            case 95: case 96: return "⛈️";
            default: return "🌡️";
        }
    }

    static String descKey(int c, boolean day) {
        if (!day && c == 2) return "2";
        return String.valueOf(c);
    }

    /** Güneşin ufuktan yüksekliği (derece) — app.js sunElev ile aynı. */
    static double sunElev(double lat, double lon, long ms) {
        double rad = Math.PI / 180, n = ms / 864e5 - 10957.5;
        double g = (357.529 + 0.98560028 * n) * rad, q = 280.459 + 0.98564736 * n;
        double Lm = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, e = (23.439 - 4e-7 * n) * rad;
        double dec = Math.asin(Math.sin(e) * Math.sin(Lm));
        double ra = Math.atan2(Math.cos(e) * Math.sin(Lm), Math.cos(Lm));
        double ha = (280.46061837 + 360.98564736629 * n + lon) * rad - ra;
        return Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha)) / rad;
    }
}
