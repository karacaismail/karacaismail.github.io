// oyun-kabugu/capacitor/MainActivity.java.in şablonundan üretilir. Elle düzenlemeyin.
// WebView yoksa, eskiyse ya da içerik çökerse boş ekran yerine yerel bilgi ekranı ve yeniden deneme düğmesi gösterir.
package io.github.karacaismail.kenardan;

import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.Bundle;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceError;
import com.getcapacitor.BridgeWebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    private static final int MIN_WEBVIEW = 105;
    private static final int PAPER = Color.parseColor("#f3ebdd");
    private static final int INK = Color.parseColor("#111111");
    private static final int ACTION = Color.parseColor("#111111");
    private boolean recovering;
    private boolean keyboard;
    private Button retry;

    @Override
    protected void onCreate(Bundle state) {
        bridgeBuilder.addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                recover("Oyun beklenmedik şekilde kapandı.", "The game closed unexpectedly.");
                return true;
            }

        });
        super.onCreate(state);
        // BridgeActivity must apply NoActionBar before EdgeToEdge creates the window decor.
        EdgeToEdge.enable(this);
        if (bridge == null || !supportedWebView()) {
            recover(
                "Oyunu açmak için Android System WebView bileşenini etkinleştirin veya güncelleyin.",
                "Enable or update Android System WebView to open the game."
            );
            return;
        }
        // A missing optional subresource must not discard the running game.
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request.isForMainFrame()) {
                    recover("Oyun dosyaları yüklenemedi.", "The game files could not be loaded.");
                }
            }
        });
    }

    private boolean supportedWebView() {
        PackageInfo provider = WebView.getCurrentWebViewPackage();
        if (provider == null || provider.versionName == null) return false;
        try {
            return Integer.parseInt(provider.versionName.split("\\.", 2)[0]) >= MIN_WEBVIEW;
        } catch (NumberFormatException unknownVersion) {
            return false;
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void recover(String tr, String en) {
        if (recovering || isFinishing() || isDestroyed()) return;
        recovering = true;
        boolean turkish = "tr".equals(getResources().getConfiguration().getLocales().get(0).getLanguage());
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(PAPER);
        ViewCompat.setOnApplyWindowInsetsListener(scroll, (v, insets) -> {
            Insets safe = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            return insets;
        });
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        int gap = dp(24);
        panel.setPadding(gap, gap, gap, gap);
        scroll.addView(panel, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);

        TextView message = new TextView(this);
        message.setText(turkish ? tr : en);
        Typeface outfit = getResources().getFont(R.font.outfit);
        message.setTypeface(outfit);
        message.setTextSize(18);
        message.setTextColor(INK);
        message.setMaxWidth(dp(480));
        message.setGravity(Gravity.CENTER);
        message.setPadding(0, 0, 0, gap);
        panel.addView(message);
        retry = new Button(this);
        retry.setAllCaps(false);
        retry.setText(turkish ? "Yeniden deneyin" : "Try again");
        retry.setTextSize(16);
        retry.setTypeface(outfit, Typeface.BOLD);
        retry.setBackgroundColor(ACTION);
        retry.setTextColor(Color.parseColor("#f3ebdd"));
        retry.setMinHeight(dp(48));
        retry.setPadding(gap, dp(12), gap, dp(12));
        retry.setOnFocusChangeListener((v, focused) -> updateIndicator());
        retry.setOnClickListener(v -> {
            v.setEnabled(false);
            recreate();
        });
        panel.addView(retry);
        setContentView(scroll);
        ViewCompat.requestApplyInsets(scroll);

        // The detached WebView must never receive lifecycle calls after renderer loss.
        Bridge previous = bridge;
        bridge = null;
        if (previous != null) previous.onDestroy();
    }

    private void updateIndicator() {
        if (retry == null) return;
        int flags = retry.getPaintFlags() & ~Paint.UNDERLINE_TEXT_FLAG;
        retry.setPaintFlags(keyboard && retry.hasFocus() ? flags | Paint.UNDERLINE_TEXT_FLAG : flags);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (retry != null && event.getKeyCode() == KeyEvent.KEYCODE_TAB && event.getAction() == KeyEvent.ACTION_DOWN) {
            keyboard = true;
            updateIndicator();
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent event) {
        if (retry != null && event.getActionMasked() == MotionEvent.ACTION_DOWN) {
            keyboard = false;
            updateIndicator();
        }
        return super.dispatchTouchEvent(event);
    }
}
