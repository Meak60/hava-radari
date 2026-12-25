package io.github.meak60.havaradari;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.AlertDialog;
import android.app.ApplicationExitInfo;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import java.io.InputStream;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.util.List;
import java.util.Locale;

/**
 * Uygulama beklenmedik şekilde kapandıysa bir sonraki açılışta sebebini kısa bir pencerede gösterir
 * (kullanıcı ekran görüntüsü alıp geliştiriciye iletebilsin diye). Bilgi yalnız bu cihazda kalır, hiçbir yere gönderilmez.
 */
final class CrashInfo {
    private static final String PREFS = "boran_crash";

    private CrashInfo() { }

    /** Java tarafındaki yakalanmamış hataları kaydeder; ardından sistemin normal davranışı sürer. */
    static void install(Context ctx) {
        final Context app = ctx.getApplicationContext();
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            try {
                StringWriter sw = new StringWriter();
                e.printStackTrace(new PrintWriter(sw));
                String s = sw.toString();
                if (s.length() > 3000) s = s.substring(0, 3000);
                app.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                        .putString("java", "Thread: " + t.getName() + "\n" + s)
                        .putLong("javaAt", System.currentTimeMillis()).commit();
            } catch (Throwable ignored) { }
            if (prev != null) prev.uncaughtException(t, e);
        });
    }

    /** Haritayı çizen WebView süreci kapandıysa not al (bir sonraki açılışta gösterilir). */
    static void renderGone(Context ctx, boolean didCrash, int priority) {
        try {
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                    .putString("java", "WebView çizim süreci kapandı: " + (didCrash ? "çöktü" : "sistem tarafından kapatıldı (bellek)") + ", öncelik " + priority)
                    .putLong("javaAt", System.currentTimeMillis()).commit();
        } catch (Throwable ignored) { }
    }

    /** Önceki kapanış beklenmedikse sebebini gösterir. */
    static void showIfAny(Activity act) {
        try {
            SharedPreferences p = act.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            StringBuilder out = new StringBuilder();
            long shown = p.getLong("shownAt", 0), newest = shown;

            String j = p.getString("java", null);
            long jAt = p.getLong("javaAt", 0);
            if (j != null && jAt > shown) { out.append(j).append("\n\n"); newest = Math.max(newest, jAt); }

            if (Build.VERSION.SDK_INT >= 30) {
                ActivityManager am = (ActivityManager) act.getSystemService(Context.ACTIVITY_SERVICE);
                List<ApplicationExitInfo> list = am.getHistoricalProcessExitReasons(act.getPackageName(), 0, 3);
                for (ApplicationExitInfo x : list) {
                    if (x.getTimestamp() <= shown) continue;
                    int r = x.getReason();
                    boolean bad = r == ApplicationExitInfo.REASON_CRASH || r == ApplicationExitInfo.REASON_CRASH_NATIVE
                            || r == ApplicationExitInfo.REASON_ANR || r == ApplicationExitInfo.REASON_LOW_MEMORY
                            || r == ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE || r == ApplicationExitInfo.REASON_INITIALIZATION_FAILURE
                            || r == ApplicationExitInfo.REASON_DEPENDENCY_DIED || r == ApplicationExitInfo.REASON_SIGNALED;
                    if (!bad) continue;
                    newest = Math.max(newest, x.getTimestamp());
                    out.append("Neden: ").append(reason(r)).append(" (").append(r).append(")")
                            .append(" | sinyal ").append(x.getStatus())
                            .append(" | ").append(x.getProcessName()).append("\n");
                    if (x.getDescription() != null) out.append(x.getDescription()).append("\n");
                    if (r == ApplicationExitInfo.REASON_ANR || r == ApplicationExitInfo.REASON_CRASH_NATIVE) {
                        try (InputStream in = x.getTraceInputStream()) {
                            if (in != null) {
                                // yerel çökme kaydı ikili biçimde: yalnız okunur metin parçaları (kütüphane ve işlev adları) alınır
                                byte[] buf = new byte[65536]; int len = 0, k;
                                while (len < buf.length && (k = in.read(buf, len, buf.length - len)) > 0) len += k;
                                StringBuilder run = new StringBuilder(); int n = 0;
                                for (int i = 0; i <= len && n < 30; i++) {
                                    int c = i < len ? buf[i] & 0xff : 0;
                                    if (c >= 32 && c < 127) { run.append((char) c); continue; }
                                    String s = run.toString().trim(); run.setLength(0);
                                    if (s.length() >= 6 && !s.matches("[0-9a-f]{20,}") && (s.contains(".so") || s.contains("(") || s.contains("signal") || s.contains("Abort") || s.contains("Cause") || s.contains("."))) {
                                        out.append(s).append("\n"); n++;
                                    }
                                }
                            }
                        } catch (Throwable ignored) { }
                    }
                    out.append("\n");
                }
            }
            if (out.length() == 0) return;
            p.edit().putLong("shownAt", newest).apply();
            final String text = "Boran " + ver(act) + " · Android " + Build.VERSION.RELEASE + " · " + Build.MANUFACTURER + " " + Build.MODEL + "\n\n" + out.toString().trim();
            boolean tr = "tr".equals(Locale.getDefault().getLanguage());
            new AlertDialog.Builder(act)
                    .setTitle(tr ? "Uygulama son açılışta kapandı" : "The app closed last time")
                    .setMessage((tr ? "Lütfen bu ekranın görüntüsünü geliştiriciye gönderin:\n\n" : "Please send a screenshot of this to the developer:\n\n") + text)
                    .setPositiveButton(tr ? "Kopyala" : "Copy", (d, w) -> {
                        ClipboardManager cm = (ClipboardManager) act.getSystemService(Context.CLIPBOARD_SERVICE);
                        if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Boran", text));
                    })
                    .setNegativeButton(tr ? "Kapat" : "Close", null)
                    .show();
        } catch (Throwable ignored) { }
    }

    private static String ver(Context c) {
        try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName; } catch (Throwable e) { return "?"; }
    }

    private static String reason(int r) {
        switch (r) {
            case 4: return "CRASH";
            case 5: return "CRASH_NATIVE";
            case 6: return "ANR";
            case 3: return "LOW_MEMORY";
            case 9: return "EXCESSIVE_RESOURCE_USAGE";
            case 7: return "INITIALIZATION_FAILURE";
            case 12: return "DEPENDENCY_DIED";
            case 2: return "SIGNALED";
            default: return "OTHER";
        }
    }
}
