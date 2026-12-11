package com.trustlens.app;

import android.content.Intent;
import android.os.Bundle;
import androidx.annotation.Nullable;

import io.flutter.embedding.android.FlutterActivity;
import io.flutter.embedding.engine.FlutterEngine;
import io.flutter.plugin.common.MethodChannel;

public class MainActivity extends FlutterActivity {
    private static final String SHARE_CHANNEL = "com.trustlens.app/share";

    @Override
    public void configureFlutterEngine(FlutterEngine flutterEngine) {
        super.configureFlutterEngine(flutterEngine);

        MethodChannel channel = new MethodChannel(
                flutterEngine.getDartExecutor().getBinaryMessenger(), SHARE_CHANNEL);

        channel.setMethodCallHandler((call, result) -> {
            if (call.method.equals("getShareIntent")) {
                handleGetShareIntent(result);
            } else {
                result.notImplemented();
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        // Notify Flutter of the new intent
        notifyFlutterOfNewIntent(intent);
    }

    private void handleGetShareIntent(MethodChannel.Result result) {
        Intent intent = getIntent();
        if (intent != null && Intent.ACTION_SEND.equals(intent.getAction())) {
            String data = intent.getStringExtra(Intent.EXTRA_TEXT);
            if (data != null && !data.isEmpty()) {
                result.success(data);
            } else {
                result.error("NO_DATA", "No share data found", null);
            }
        } else {
            result.success((String) null);
        }
    }

    private void notifyFlutterOfNewIntent(Intent intent) {
        FlutterEngine engine = getFlutterEngine();
        if (engine != null && engine.getDartExecutor().getBinaryMessenger() != null) {
            MethodChannel channel = new MethodChannel(
                    engine.getDartExecutor().getBinaryMessenger(), SHARE_CHANNEL);
            String data = null;
            if (intent != null && Intent.ACTION_SEND.equals(intent.getAction())) {
                data = intent.getStringExtra(Intent.EXTRA_TEXT);
            }
            channel.invokeMethod("onShareIntent", data, new MethodChannel.Result() {
                @Override
                public void success(Object result) {}
                @Override
                public void error(String errorCode, @Nullable String errorMessage, Object errorDetails) {}
                @Override
                public void notImplemented() {}
            });
        }
    }
}
