package io.github.meak60.havaradari;

import android.os.Bundle;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.util.Locale;

public class MainActivity extends BridgeActivity {

    private long lastBack = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        CrashInfo.install(this);              // beklenmedik kapanmanın sebebini sakla
        registerPlugin(WidgetBridge.class);   // ana ekran widget'ı için köprü
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        CrashInfo.showIfAny(this);            // önceki açılış beklenmedik kapandıysa sebebini göster

        // Telefon hafıza için haritayı çizen WebView'i kapatırsa uygulama çökmesin: sayfayı yeniden aç
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView webView, RenderProcessGoneDetail detail) {
                CrashInfo.renderGone(MainActivity.this, detail != null && detail.didCrash(), detail != null ? detail.rendererPriorityAtExit() : -1);
                runOnUiThread(MainActivity.this::recreate);
                return true;
            }
        });

        // Geri tuşu: önce açık pencereyi kapat (kamera, alt panel); yoksa iki kez basınca çık
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView w = bridge.getWebView();
                if (w == null) { finish(); return; }
                w.evaluateJavascript("(window.wxBack && window.wxBack()) ? 1 : 0", (r) -> {
                    if ("1".equals(r)) return;
                    long now = System.currentTimeMillis();
                    if (now - lastBack < 2000) { finish(); return; }
                    lastBack = now;
                    boolean tr = "tr".equals(Locale.getDefault().getLanguage());
                    Toast.makeText(MainActivity.this, tr ? "Çıkmak için tekrar basın" : "Press back again to exit", Toast.LENGTH_SHORT).show();
                });
            }
        });
    }
}
