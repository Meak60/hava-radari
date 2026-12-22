package io.github.meak60.havaradari;

import android.content.Context;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Uygulamadan widget'a: kayıtlı konum, yer adı, veri adresi ve dildeki yazılar (yalnız bu cihazda saklanır). */
@CapacitorPlugin(name = "BoranWidget")
public class WidgetBridge extends Plugin {
    @PluginMethod
    public void update(PluginCall call) {
        String cfg = call.getString("cfg", "");
        getContext().getSharedPreferences(BoranWidget.PREFS, Context.MODE_PRIVATE).edit().putString("cfg", cfg).apply();
        BoranWidget.refreshAll(getContext());
        call.resolve();
    }
}
