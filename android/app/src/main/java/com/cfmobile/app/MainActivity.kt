package com.cfmobile.app

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.util.Log
import android.webkit.ConsoleMessage
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import java.io.IOException

/** Hosts the whole app: a WebView that loads shell.html from the APK's assets (the same editor / reader / compiler as the iPhone app). */
class MainActivity : AppCompatActivity() {
    lateinit var web: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    private val fileLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val data = result.data
        val uris = if (data != null) WebChromeClient.FileChooserParams.parseResult(result.resultCode, data) else null
        fileCallback?.onReceiveValue(uris)
        fileCallback = null
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = FrameLayout(this)
        root.setBackgroundColor(Color.BLACK)
        web = WebView(this)
        root.addView(web, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        setContentView(root)

        WebView.setWebContentsDebuggingEnabled(false)
        val s = web.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.allowFileAccess = false
        s.allowContentAccess = false
        s.mediaPlaybackRequiresUserGesture = false
        s.userAgentString = Bridge.browserUa(s.userAgentString)
        web.setBackgroundColor(Color.BLACK)

        val loader = WebViewAssetLoader.Builder()
            .setDomain(HOST)
            .addPathHandler("/app/", AppAssetsHandler(applicationContext))
            .build()

        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                loader.shouldInterceptRequest(request.url)

            // links inside the app pages open in the browser, never inside this WebView
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (request.url.host == HOST) return false
                Bridge.openExternal(this@MainActivity, request.url.toString(), "system")
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                return try { fileLauncher.launch(params.createIntent()); true } catch (e: Exception) { fileCallback = null; false }
            }

            override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                Log.d("CFMobile", "${m.message()} (${m.sourceId()}:${m.lineNumber()})")
                return true
            }
        }
        web.addJavascriptInterface(Bridge(this, web), "AndroidBridge")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // let the page close a sheet / go back a tab first; quit only when it says it has nothing to close
                web.evaluateJavascript("(window.shellNative && shellNative.back && shellNative.back()) === true") { handled ->
                    if (handled != "true") { isEnabled = false; onBackPressedDispatcher.onBackPressed() }
                }
            }
        })

        if (savedInstanceState == null) web.loadUrl("https://$HOST/app/shell.html")
    }

    override fun onResume() {
        super.onResume()
        web.evaluateJavascript("window.shellNative && shellNative.onResume && shellNative.onResume()", null)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    companion object { const val HOST = "appassets.androidplatform.net" }
}

/** Serves /app/<file> from the APK's assets/web folder with the right MIME types (WebAssembly needs application/wasm). */
class AppAssetsHandler(private val ctx: Context) : WebViewAssetLoader.PathHandler {
    override fun handle(path: String): WebResourceResponse? {
        val clean = path.trimStart('/').ifEmpty { "shell.html" }
        if (clean.contains("..")) return null
        return try {
            val stream = ctx.assets.open("web/$clean")
            val mime = mimeOf(clean)
            val text = mime.startsWith("text/") || mime.endsWith("json")
            WebResourceResponse(
                mime, if (text) "utf-8" else null, 200, "OK",
                mapOf("Access-Control-Allow-Origin" to "*", "Cache-Control" to "no-cache"),
                stream,
            )
        } catch (e: IOException) {
            null
        }
    }

    private fun mimeOf(name: String): String = when (name.substringAfterLast('.', "").lowercase()) {
        "html" -> "text/html"
        "js", "mjs" -> "text/javascript"
        "css" -> "text/css"
        "json" -> "application/json"
        "wasm" -> "application/wasm"
        "tar" -> "application/x-tar"
        "woff2" -> "font/woff2"
        "woff" -> "font/woff"
        "svg" -> "image/svg+xml"
        "png" -> "image/png"
        else -> "application/octet-stream"
    }
}
