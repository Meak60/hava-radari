package io.github.meak60.havaradari;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetBridge.class);   // ana ekran widget'ı için köprü
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
