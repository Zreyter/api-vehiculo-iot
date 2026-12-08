package io.vehiculoiot.usuarios;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public final class MainActivity extends Activity {
    private static final String HOST = "vehiculo-iot.vercel.app";
    private static final String START = "https://" + HOST + "/mis-vehiculos.html";
    private WebView panel;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        panel = new WebView(this);
        panel.setBackgroundColor(Color.rgb(16, 22, 26));
        panel.getSettings().setJavaScriptEnabled(true);
        panel.getSettings().setDomStorageEnabled(true);
        panel.getSettings().setAllowFileAccess(false);
        panel.getSettings().setAllowContentAccess(false);
        panel.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return false;
                Uri url = request.getUrl();
                return !"https".equals(url.getScheme()) || !HOST.equals(url.getHost());
            }
        });
        setContentView(panel);
        panel.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View view, WindowInsets insets) {
                view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
                return insets;
            }
        });
        if (state == null || panel.restoreState(state) == null) panel.loadUrl(START);
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        panel.saveState(state);
        super.onSaveInstanceState(state);
    }

    @Override
    public void onBackPressed() {
        if (panel.canGoBack()) panel.goBack();
        else super.onBackPressed();
    }
}
