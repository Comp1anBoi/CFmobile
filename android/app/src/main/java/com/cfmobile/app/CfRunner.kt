package com.cfmobile.app

import android.annotation.SuppressLint
import android.app.Dialog
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONObject

/**
 * Loads a codeforces.com page in a real browser window (so Cloudflare's checks and your login cookies work),
 * then runs a piece of JavaScript on it after every page load until it answers {"ok": true}.
 *  - visible: a full-screen window the user can interact with (login, "are you human" checks); stays open until done or closed.
 *  - hidden: a 1-pixel window for quick background reads; gives back whatever the page said after the first load.
 * Cookies are shared by all these windows, so one login is enough.
 */
class CfRunner(
    private val act: MainActivity,
    private val url: String,
    private val body: String,
    private val argsJson: String,
    private val visible: Boolean,
    private val callback: (Boolean, String) -> Unit,
) {
    private val handler = Handler(Looper.getMainLooper())
    private var web: WebView? = null
    private var dialog: Dialog? = null
    private var finished = false

    @SuppressLint("SetJavaScriptEnabled")
    fun start() {
        val w = WebView(act)
        web = w
        w.settings.javaScriptEnabled = true
        w.settings.domStorageEnabled = true
        w.settings.userAgentString = Bridge.browserUa(w.settings.userAgentString)
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(w, true)
        w.addJavascriptInterface(Sink(), "CFSink")
        w.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String) { if (!finished) runScript() }
        }
        if (visible) showDialog(w) else {
            w.alpha = 0.01f
            act.addContentView(w, FrameLayout.LayoutParams(1, 1))
        }
        w.loadUrl(url)
        handler.postDelayed({ if (!finished) finish(false, "timed out") }, if (visible) 15 * 60_000L else 40_000L)
    }

    private fun showDialog(w: WebView) {
        val d = Dialog(act, android.R.style.Theme_Material_NoActionBar)
        val col = LinearLayout(act)
        col.orientation = LinearLayout.VERTICAL
        col.setBackgroundColor(Color.BLACK)
        val bar = LinearLayout(act)
        bar.orientation = LinearLayout.HORIZONTAL
        bar.gravity = Gravity.CENTER_VERTICAL
        bar.setPadding(24, 16, 24, 16)
        val title = TextView(act)
        title.text = "codeforces.com"
        title.setTextColor(Color.WHITE)
        title.textSize = 16f
        val close = Button(act)
        close.text = "Close"
        close.setOnClickListener { d.dismiss() }
        bar.addView(title, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        bar.addView(close)
        col.addView(bar)
        col.addView(w, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        d.setContentView(col)
        d.setOnDismissListener { if (!finished) finish(false, "closed") }
        dialog = d
        d.show()
    }

    private fun valueToJs(v: Any?): String = when (v) {
        null, JSONObject.NULL -> "null"
        is String -> JSONObject.quote(v)
        is Number, is Boolean -> v.toString()
        else -> v.toString()     // nested JSON object / array literal
    }

    private fun runScript() {
        val args = try { JSONObject(argsJson) } catch (e: Exception) { JSONObject() }
        val sb = StringBuilder("(async function(){ try {\n")
        val names = args.keys()
        while (names.hasNext()) {
            val k = names.next()
            if (Regex("^[A-Za-z_][A-Za-z0-9_]*$").matches(k)) sb.append("var ").append(k).append(" = ").append(valueToJs(args.get(k))).append(";\n")
        }
        // the script text is pasted in as source (no eval / Function), so the page's Content-Security-Policy can't block it
        sb.append("var __r = await (async function(){\n").append(body).append("\n})();\n")
        sb.append("CFSink.result(typeof __r === 'string' ? __r : JSON.stringify(__r));\n")
        sb.append("} catch (e) { CFSink.error(String(e)); } })();")
        web?.evaluateJavascript(sb.toString(), null)
    }

    inner class Sink {
        @JavascriptInterface fun result(s: String) { handler.post { onResult(s) } }
        @JavascriptInterface fun error(s: String) { handler.post { if (!finished && !visible) finish(false, s) } }
    }

    private fun onResult(s: String) {
        if (finished) return
        val ok = try { JSONObject(s).optBoolean("ok", false) } catch (e: Exception) { false }
        if (ok || !visible) finish(true, s)
        // visible and not ok yet: keep the window open; the script runs again after the next page load (after a check or a login)
    }

    private fun finish(success: Boolean, payload: String) {
        if (finished) return
        finished = true
        handler.removeCallbacksAndMessages(null)
        dialog?.let { it.setOnDismissListener(null); it.dismiss() }
        web?.let { (it.parent as? ViewGroup)?.removeView(it); it.destroy() }
        web = null
        callback(success, payload)
    }
}
