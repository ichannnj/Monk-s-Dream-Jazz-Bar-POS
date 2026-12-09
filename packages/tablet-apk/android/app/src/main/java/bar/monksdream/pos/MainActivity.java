package bar.monksdream.pos;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public class MainActivity extends BridgeActivity {
    private double lastTopDp = 0;
    private double lastRightDp = 0;
    private double lastBottomDp = 0;
    private double lastLeftDp = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(true);
            controller.setAppearanceLightNavigationBars(true);
        }

        if (getBridge() != null) {
            WebView webView = getBridge().getWebView();
            if (webView != null) {
                webView.addJavascriptInterface(new MonksAndroidBridge(), "MonksAndroidBridge");
            }
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public void onPageLoaded(WebView webView) {
                    pushSafeAreaInsetsToWebView();
                }
            });
        }

        View decorView = getWindow().getDecorView();
        ViewCompat.setOnApplyWindowInsetsListener(decorView, (view, windowInsets) -> {
            Insets insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            float density = getResources().getDisplayMetrics().density;
            if (density <= 0f) density = 1f;

            lastTopDp = insets.top / density;
            lastRightDp = insets.right / density;
            lastBottomDp = insets.bottom / density;
            lastLeftDp = insets.left / density;

            pushSafeAreaInsetsToWebView();
            return ViewCompat.onApplyWindowInsets(view, windowInsets);
        });
        ViewCompat.requestApplyInsets(decorView);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                dispatchSystemBackToWebView();
            }
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        pushSafeAreaInsetsToWebView();
    }

    private class MonksAndroidBridge {
        @JavascriptInterface
        public boolean saveAndShareTextFile(String filename, String mimeType, String content) {
            if (filename == null || content == null) return false;
            return writeAndShareBytes(filename, mimeType, content.getBytes(StandardCharsets.UTF_8), "export.txt");
        }

        @JavascriptInterface
        public boolean saveAndShareBase64File(String filename, String mimeType, String base64Data) {
            if (filename == null || base64Data == null) return false;
            try {
                byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                return writeAndShareBytes(filename, mimeType, bytes, "export.xlsx");
            } catch (Exception e) {
                return false;
            }
        }

        private boolean writeAndShareBytes(String filename, String mimeType, byte[] bytes, String fallbackName) {
            try {
                String safeName = filename.replaceAll("[^a-zA-Z0-9._-]", "_");
                if (safeName.isEmpty()) safeName = fallbackName;
                File outDir = new File(getCacheDir(), "exports");
                if (!outDir.exists() && !outDir.mkdirs()) {
                    return false;
                }
                File outFile = new File(outDir, safeName);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                }
                Uri contentUri = FileProvider.getUriForFile(
                    MainActivity.this,
                    getPackageName() + ".fileprovider",
                    outFile
                );
                String safeMime = (mimeType == null || mimeType.trim().isEmpty())
                    ? "application/octet-stream"
                    : mimeType;
                Intent shareIntent = new Intent(Intent.ACTION_SEND);
                shareIntent.setType(safeMime);
                shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                shareIntent.putExtra(Intent.EXTRA_SUBJECT, safeName);
                shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                Intent chooser = Intent.createChooser(shareIntent, "Export " + safeName);
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(chooser);
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }

    private void pushSafeAreaInsetsToWebView() {
        if (getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;

        final String js = String.format(
            Locale.US,
            "(function(){try{" +
            "var r=document.documentElement;" +
            "r.style.setProperty('--safe-area-inset-top','%.2fpx');" +
            "r.style.setProperty('--safe-area-inset-right','%.2fpx');" +
            "r.style.setProperty('--safe-area-inset-bottom','%.2fpx');" +
            "r.style.setProperty('--safe-area-inset-left','%.2fpx');" +
            "window.__MONKS_SAFE_AREA_INSETS__={top:%.2f,right:%.2f,bottom:%.2f,left:%.2f};" +
            "window.dispatchEvent(new CustomEvent('monks:safe-area-change',{detail:window.__MONKS_SAFE_AREA_INSETS__}));" +
            "}catch(e){}})();",
            lastTopDp, lastRightDp, lastBottomDp, lastLeftDp,
            lastTopDp, lastRightDp, lastBottomDp, lastLeftDp
        );

        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private void dispatchSystemBackToWebView() {
        if (getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;

        webView.post(() -> webView.evaluateJavascript(
            "(function(){try{window.dispatchEvent(new CustomEvent('monks:system-back'));}catch(e){}})();",
            null
        ));
    }
}
