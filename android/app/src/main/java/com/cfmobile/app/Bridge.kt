package com.cfmobile.app

import android.Manifest
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.HapticFeedbackConstants
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/** Functions the web page can call (window.AndroidBridge.*). Results come back through shellNative.onResult(id, ok, payload). */
class Bridge(private val act: MainActivity, private val web: WebView) {
    private val main = Handler(Looper.getMainLooper())

    private fun resolve(id: String, ok: Boolean, payload: String) {
        main.post { web.evaluateJavascript("shellNative.onResult(${JSONObject.quote(id)}, $ok, ${JSONObject.quote(payload)})", null) }
    }

    private fun isCodeforces(url: String): Boolean = try {
        val u = URL(url)
        u.protocol == "https" && (u.host == "codeforces.com" || u.host == "www.codeforces.com")
    } catch (e: Exception) { false }

    /** GET a Codeforces API URL (done natively because the API sends no CORS headers). Any HTTP status with a body is returned. */
    @JavascriptInterface
    fun http(id: String, url: String) {
        if (!isCodeforces(url)) { resolve(id, false, "Blocked: not a Codeforces address"); return }
        Thread {
            try {
                val c = URL(url).openConnection() as HttpURLConnection
                c.connectTimeout = 20000
                c.readTimeout = 30000
                c.setRequestProperty("User-Agent", UA)
                c.setRequestProperty("Accept", "application/json")
                val code = c.responseCode
                val stream = if (code in 200..399) c.inputStream else c.errorStream
                val body = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: ""
                resolve(id, true, body)
            } catch (e: Exception) {
                resolve(id, false, e.message ?: "Network error")
            }
        }.start()
    }

    /** Opens a Codeforces page in a browser window inside the app and runs `body` on it (see CfRunner). */
    @JavascriptInterface
    fun webRun(id: String, url: String, body: String, argsJson: String, visible: Boolean) {
        if (!isCodeforces(url)) { resolve(id, false, "Blocked: not a Codeforces address"); return }
        main.post { CfRunner(act, url, body, argsJson, visible) { ok, payload -> resolve(id, ok, payload) }.start() }
    }

    @JavascriptInterface
    fun open(url: String, browser: String) { main.post { openExternal(act, url, browser) } }

    @JavascriptInterface
    fun copy(text: String) {
        main.post {
            val cm = act.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            cm.setPrimaryClip(ClipData.newPlainText("code", text))
        }
    }

    @JavascriptInterface
    fun haptic() { main.post { web.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY) } }

    @JavascriptInterface
    fun share(text: String) {
        main.post {
            val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
            act.startActivity(Intent.createChooser(i, null))
        }
    }

    @JavascriptInterface
    fun schedule(json: String) {
        main.post {
            if (Build.VERSION.SDK_INT >= 33 &&
                ContextCompat.checkSelfPermission(act, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) ActivityCompat.requestPermissions(act, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
            Reminders.schedule(act, json)
        }
    }

    companion object {
        const val UA = "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"

        /** The stock WebView user agent contains "; wv", which makes some sites treat it as an unsupported embedded browser. */
        fun browserUa(default: String): String = default.replace("; wv", "").replace(" Version/4.0", "")

        private fun packageFor(browser: String): String? = when (browser) {
            "brave" -> "com.brave.browser"
            "chrome" -> "com.android.chrome"
            "firefox" -> "org.mozilla.firefox"
            "edge" -> "com.microsoft.emmx"
            else -> null
        }

        /** Opens https links in the chosen browser app, falling back to whatever the phone's default browser is. */
        fun openExternal(ctx: Context, url: String, browser: String) {
            if (!url.startsWith("https://")) return
            val i = Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            val pkg = packageFor(browser)
            if (pkg != null) {
                try { ctx.startActivity(Intent(i).setPackage(pkg)); return } catch (e: ActivityNotFoundException) { /* not installed: fall through */ }
            }
            try { ctx.startActivity(i) } catch (e: ActivityNotFoundException) { /* no browser at all */ }
        }
    }
}
