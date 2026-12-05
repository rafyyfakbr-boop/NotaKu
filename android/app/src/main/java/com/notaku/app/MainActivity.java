package com.notaku.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.notaku.app.bluetooth.NotaKuBluetoothPrinterPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NotaKuBluetoothPrinterPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
