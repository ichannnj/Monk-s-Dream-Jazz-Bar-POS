package bar.monksdream.pos;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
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
            return windowInsets;
        });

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
