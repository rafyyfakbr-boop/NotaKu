package com.notaku.app.bluetooth;

import android.Manifest;
import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothSocket;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.IOException;
import java.io.OutputStream;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(
    name = "NotaKuBluetoothPrinter",
    permissions = {
        @Permission(
            alias = "bluetoothConnect",
            strings = { Manifest.permission.BLUETOOTH_CONNECT }
        ),
        @Permission(
            alias = "bluetoothScan",
            strings = { Manifest.permission.BLUETOOTH_SCAN }
        )
    }
)
public class NotaKuBluetoothPrinterPlugin extends Plugin {

    private static final UUID SPP_UUID =
        UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private static final int CHUNK_SIZE_BYTES = 512;
    private static final long CHUNK_DELAY_MS = 25L;
    private static final int MAX_PAYLOAD_BYTES = 256 * 1024;
    private static final long DISCOVERY_TIMEOUT_MS = 8000L;

    private final ExecutorService ioExecutor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private BluetoothSocket activeSocket = null;
    private OutputStream activeOutputStream = null;
    private BluetoothDevice connectedDevice = null;

    private BroadcastReceiver discoveryReceiver = null;
    private PluginCall pendingDiscoveryCall = null;
    private Runnable discoveryTimeoutRunnable = null;
    private final Map<String, JSObject> discoveredDevices = new LinkedHashMap<>();

    private BluetoothAdapter getBluetoothAdapter() {
        Context context = getContext();
        if (context == null) {
            return null;
        }
        BluetoothManager manager =
            (BluetoothManager) context.getSystemService(Context.BLUETOOTH_SERVICE);
        if (manager != null) {
            return manager.getAdapter();
        }
        return BluetoothAdapter.getDefaultAdapter();
    }

    private boolean hasConnectPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            return true;
        }
        Context context = getContext();
        return (
            context != null &&
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.BLUETOOTH_CONNECT
            ) == PackageManager.PERMISSION_GRANTED
        );
    }

    private boolean hasScanPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            return true;
        }
        Context context = getContext();
        return (
            context != null &&
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.BLUETOOTH_SCAN
            ) == PackageManager.PERMISSION_GRANTED
        );
    }

    private JSObject buildPermissionResult() {
        BluetoothAdapter adapter = getBluetoothAdapter();
        boolean enabled = adapter != null && adapter.isEnabled();
        JSObject result = new JSObject();
        result.put("granted", hasConnectPermission());
        result.put("canScan", hasScanPermission());
        result.put("bluetoothEnabled", enabled);
        return result;
    }

    @PluginMethod
    public void isBluetoothEnabled(PluginCall call) {
        BluetoothAdapter adapter = getBluetoothAdapter();
        JSObject result = new JSObject();
        result.put("enabled", adapter != null && adapter.isEnabled());
        call.resolve(result);
    }

    @PluginMethod
    public void checkBluetoothPermissions(PluginCall call) {
        call.resolve(buildPermissionResult());
    }

    @PluginMethod
    public void requestBluetoothPermissions(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            call.resolve(buildPermissionResult());
            return;
        }

        if (hasConnectPermission() && hasScanPermission()) {
            call.resolve(buildPermissionResult());
            return;
        }

        requestPermissionForAliases(
            new String[] { "bluetoothConnect", "bluetoothScan" },
            call,
            "bluetoothPermissionsCallback"
        );
    }

    @PermissionCallback
    private void bluetoothPermissionsCallback(PluginCall call) {
        // Baca ulang status langsung dari ContextCompat agar akurat di seluruh versi Android
        if (getPermissionState("bluetoothConnect") == PermissionState.GRANTED || hasConnectPermission()) {
            call.resolve(buildPermissionResult());
        } else {
            call.resolve(buildPermissionResult());
        }
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    public void getBondedDevices(PluginCall call) {
        if (!hasConnectPermission()) {
            call.reject("Izin BLUETOOTH_CONNECT belum diberikan.");
            return;
        }

        BluetoothAdapter adapter = getBluetoothAdapter();
        if (adapter == null) {
            call.reject("Perangkat ini tidak mendukung Bluetooth.");
            return;
        }
        if (!adapter.isEnabled()) {
            call.reject("Bluetooth sedang nonaktif. Aktifkan Bluetooth terlebih dahulu.");
            return;
        }

        JSArray devicesArray = new JSArray();
        Set<BluetoothDevice> bondedDevices = adapter.getBondedDevices();
        if (bondedDevices != null) {
            for (BluetoothDevice device : bondedDevices) {
                if (device.getAddress() == null) continue;
                JSObject item = new JSObject();
                item.put("name", device.getName() != null ? device.getName() : "Printer Bluetooth");
                item.put("address", device.getAddress());
                item.put("bonded", true);
                devicesArray.put(item);
            }
        }

        JSObject result = new JSObject();
        result.put("devices", devicesArray);
        call.resolve(result);
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    public void startDiscovery(PluginCall call) {
        if (!hasConnectPermission() || !hasScanPermission()) {
            call.reject("Izin Bluetooth (CONNECT & SCAN) diperlukan untuk memindai perangkat.");
            return;
        }

        BluetoothAdapter adapter = getBluetoothAdapter();
        if (adapter == null) {
            call.reject("Perangkat ini tidak mendukung Bluetooth.");
            return;
        }
        if (!adapter.isEnabled()) {
            call.reject("Bluetooth sedang nonaktif. Aktifkan Bluetooth terlebih dahulu.");
            return;
        }

        cleanupDiscovery(adapter, false);
        discoveredDevices.clear();

        // Sertakan terlebih dahulu perangkat yang sudah dipasangkan
        Set<BluetoothDevice> bondedDevices = adapter.getBondedDevices();
        if (bondedDevices != null) {
            for (BluetoothDevice device : bondedDevices) {
                putDiscoveredDevice(device, true);
            }
        }

        pendingDiscoveryCall = call;

        discoveryReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                String action = intent.getAction();
                if (BluetoothDevice.ACTION_FOUND.equals(action)) {
                    BluetoothDevice device = getDeviceFromIntent(intent);
                    if (device != null) {
                        boolean isBonded = device.getBondState() == BluetoothDevice.BOND_BONDED;
                        putDiscoveredDevice(device, isBonded);
                    }
                } else if (BluetoothAdapter.ACTION_DISCOVERY_FINISHED.equals(action)) {
                    finishDiscovery(adapter);
                }
            }
        };

        IntentFilter filter = new IntentFilter();
        filter.addAction(BluetoothDevice.ACTION_FOUND);
        filter.addAction(BluetoothAdapter.ACTION_DISCOVERY_FINISHED);
        Context context = getContext();
        if (context == null) {
            call.reject("Konteks Android tidak tersedia.");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.registerReceiver(discoveryReceiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            context.registerReceiver(discoveryReceiver, filter);
        }

        if (adapter.isDiscovering()) {
            adapter.cancelDiscovery();
        }
        adapter.startDiscovery();

        discoveryTimeoutRunnable = () -> finishDiscovery(adapter);
        mainHandler.postDelayed(discoveryTimeoutRunnable, DISCOVERY_TIMEOUT_MS);
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    public void stopDiscovery(PluginCall call) {
        BluetoothAdapter adapter = getBluetoothAdapter();
        cleanupDiscovery(adapter, true);
        call.resolve();
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    public void connect(PluginCall call) {
        if (!hasConnectPermission()) {
            call.reject("Izin BLUETOOTH_CONNECT belum diberikan.");
            return;
        }

        String rawAddress = call.getString("address");
        if (rawAddress == null) {
            call.reject("Alamat perangkat Bluetooth wajib diisi.");
            return;
        }

        final String address = rawAddress.trim().toUpperCase();
        if (!BluetoothAdapter.checkBluetoothAddress(address)) {
            call.reject("Format alamat Bluetooth tidak valid.");
            return;
        }

        BluetoothAdapter adapter = getBluetoothAdapter();
        if (adapter == null) {
            call.reject("Perangkat ini tidak mendukung Bluetooth.");
            return;
        }
        if (!adapter.isEnabled()) {
            call.reject("Bluetooth sedang nonaktif. Aktifkan Bluetooth terlebih dahulu.");
            return;
        }

        ioExecutor.execute(() -> {
            try {
                if (hasScanPermission() && adapter.isDiscovering()) {
                    adapter.cancelDiscovery();
                }

                closeSocketQuietly();

                BluetoothDevice device = adapter.getRemoteDevice(address);
                BluetoothSocket socket = null;
                IOException lastException = null;

                // 1. Coba koneksi SPP standar (secure)
                try {
                    socket = device.createRfcommSocketToServiceRecord(SPP_UUID);
                    socket.connect();
                } catch (IOException secureEx) {
                    lastException = secureEx;
                    closeSpecificSocket(socket);
                    socket = null;
                }

                // 2. Fallback insecure RFCOMM untuk beberapa firmware printer thermal
                if (socket == null) {
                    try {
                        socket = device.createInsecureRfcommSocketToServiceRecord(SPP_UUID);
                        socket.connect();
                    } catch (IOException insecureEx) {
                        closeSpecificSocket(socket);
                        throw lastException != null ? lastException : insecureEx;
                    }
                }

                activeSocket = socket;
                activeOutputStream = socket.getOutputStream();
                connectedDevice = device;

                JSObject result = new JSObject();
                result.put("connected", true);
                result.put("name", device.getName() != null ? device.getName() : "Printer Bluetooth");
                result.put("address", device.getAddress());
                call.resolve(result);
            } catch (Exception ex) {
                closeSocketQuietly();
                call.reject(
                    "Gagal terhubung ke printer Bluetooth. Pastikan printer menyala dan dalam jangkauan.",
                    ex
                );
            }
        });
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        ioExecutor.execute(() -> {
            closeSocketQuietly();
            call.resolve();
        });
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    public void isConnected(PluginCall call) {
        JSObject result = new JSObject();
        boolean connected = activeSocket != null && activeSocket.isConnected() && connectedDevice != null;
        result.put("connected", connected);
        if (connected && connectedDevice != null) {
            result.put("address", connectedDevice.getAddress());
            if (hasConnectPermission() && connectedDevice.getName() != null) {
                result.put("name", connectedDevice.getName());
            } else {
                result.put("name", "Printer Bluetooth");
            }
        }
        call.resolve(result);
    }

    @PluginMethod
    public void writeBase64(PluginCall call) {
        String base64Data = call.getString("data");
        if (base64Data == null || base64Data.isEmpty()) {
            call.reject("Data cetak ESC/POS kosong.");
            return;
        }

        final byte[] payload;
        try {
            payload = Base64.decode(base64Data, Base64.DEFAULT);
        } catch (IllegalArgumentException ex) {
            call.reject("Format payload Base64 tidak valid.", ex);
            return;
        }

        if (payload.length == 0) {
            call.reject("Data cetak ESC/POS kosong.");
            return;
        }

        if (payload.length > MAX_PAYLOAD_BYTES) {
            call.reject("Ukuran data cetak melebihi batas maksimum.");
            return;
        }

        ioExecutor.execute(() -> {
            if (activeSocket == null || !activeSocket.isConnected() || activeOutputStream == null) {
                call.reject("Printer Bluetooth belum terhubung.");
                return;
            }

            try {
                int offset = 0;
                while (offset < payload.length) {
                    int length = Math.min(CHUNK_SIZE_BYTES, payload.length - offset);
                    activeOutputStream.write(payload, offset, length);
                    activeOutputStream.flush();
                    offset += length;

                    if (offset < payload.length) {
                        Thread.sleep(CHUNK_DELAY_MS);
                    }
                }

                // Tunggu singkat agar buffer printer selesai menerima blok terakhir
                Thread.sleep(100L);
                call.resolve();
            } catch (Exception ex) {
                closeSocketQuietly();
                call.reject("Gagal mengirim data ke printer Bluetooth.", ex);
            }
        });
    }

    @SuppressLint("MissingPermission")
    private void putDiscoveredDevice(BluetoothDevice device, boolean bonded) {
        String address = device.getAddress();
        if (address == null || address.isEmpty()) {
            return;
        }
        JSObject item = new JSObject();
        item.put("name", device.getName() != null ? device.getName() : "Perangkat Bluetooth");
        item.put("address", address);
        item.put("bonded", bonded);
        discoveredDevices.put(address, item);
    }

    @SuppressWarnings("deprecation")
    private BluetoothDevice getDeviceFromIntent(Intent intent) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice.class);
        }
        return intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
    }

    private void finishDiscovery(BluetoothAdapter adapter) {
        PluginCall call = pendingDiscoveryCall;
        pendingDiscoveryCall = null;
        cleanupDiscovery(adapter, false);

        if (call != null) {
            JSArray devicesArray = new JSArray();
            for (JSObject item : discoveredDevices.values()) {
                devicesArray.put(item);
            }
            JSObject result = new JSObject();
            result.put("devices", devicesArray);
            call.resolve(result);
        }
    }

    @SuppressLint("MissingPermission")
    private void cleanupDiscovery(BluetoothAdapter adapter, boolean resolvePending) {
        if (discoveryTimeoutRunnable != null) {
            mainHandler.removeCallbacks(discoveryTimeoutRunnable);
            discoveryTimeoutRunnable = null;
        }

        if (discoveryReceiver != null) {
            Context context = getContext();
            if (context != null) {
                try {
                    context.unregisterReceiver(discoveryReceiver);
                } catch (IllegalArgumentException ignored) {
                    // Receiver sudah dilepas sebelumnya
                }
            }
            discoveryReceiver = null;
        }

        if (adapter != null && hasScanPermission()) {
            try {
                if (adapter.isDiscovering()) {
                    adapter.cancelDiscovery();
                }
            } catch (Exception ignored) {
                // Abaikan bila Bluetooth baru saja dimatikan
            }
        }

        if (resolvePending && pendingDiscoveryCall != null) {
            PluginCall call = pendingDiscoveryCall;
            pendingDiscoveryCall = null;
            JSArray devicesArray = new JSArray();
            for (JSObject item : discoveredDevices.values()) {
                devicesArray.put(item);
            }
            JSObject result = new JSObject();
            result.put("devices", devicesArray);
            call.resolve(result);
        }
    }

    private void closeSpecificSocket(BluetoothSocket socket) {
        if (socket != null) {
            try {
                socket.close();
            } catch (IOException ignored) {
                // Abaikan error saat menutup socket
            }
        }
    }

    private void closeSocketQuietly() {
        if (activeOutputStream != null) {
            try {
                activeOutputStream.close();
            } catch (IOException ignored) {
                // Abaikan
            }
            activeOutputStream = null;
        }

        closeSpecificSocket(activeSocket);
        activeSocket = null;
        connectedDevice = null;
    }

    @Override
    protected void handleOnDestroy() {
        cleanupDiscovery(getBluetoothAdapter(), false);
        closeSocketQuietly();
        ioExecutor.shutdownNow();
        super.handleOnDestroy();
    }
}

