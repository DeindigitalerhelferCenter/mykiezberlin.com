package com.example.ui.screens

import android.net.Uri
import android.view.ViewGroup
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView

// Shows a page of the website, so the website and the app always stay identical.
@Composable
fun KiezWebScreen(url: String, onBack: () -> Unit, adminToken: String = "", pageScript: String = "") {
    var webView by remember { mutableStateOf<WebView?>(null) }
    // 2026-12-13 (owner "UYGULA" 1): phone compass for the qibla page
    val compassRef = remember { arrayOfNulls<com.example.ui.components.MkCompassBridge>(1) }
    // 2026-12-02 (owner "UYGULA" 5): JavaScript run once after the page loaded (WhatsApp death notice -> İslam page form)
    var loaded by remember { mutableStateOf(false) }
    var scriptDone by remember { mutableStateOf(false) }
    androidx.compose.runtime.LaunchedEffect(pageScript, loaded) {
        val v = webView
        if (pageScript.isNotBlank() && loaded && !scriptDone && v != null) { scriptDone = true; v.evaluateJavascript(pageScript, null) }
    }
    var pendingUpload by remember { mutableStateOf<ValueCallback<Array<Uri>>?>(null) }

    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        pendingUpload?.onReceiveValue(uri?.let { arrayOf(it) })
        pendingUpload = null
    }
    // 2026-11-17: the web admin also uploads videos and several files at once (story planner, sponsor media)
    val multiPicker = rememberLauncherForActivityResult(ActivityResultContracts.GetMultipleContents()) { uris ->
        pendingUpload?.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
        pendingUpload = null
    }

    // 2026-12-02 (owner "UYGULA"): the page asks for the location (prayer times, qibla, mosques near me) -> Android permission once
    var geoPending by remember { mutableStateOf<Pair<String, android.webkit.GeolocationPermissions.Callback>?>(null) }
    val geoLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { res ->
        val ok = res.values.any { it }
        geoPending?.let { (origin, cb) -> cb.invoke(origin, ok, false) }
        geoPending = null
    }

    // 2026-12-03 (owner: "uygulamayı tam kapatınca radyo direkt kapanmalı"): when the page leaves the screen or the app is closed
    // (back, swiped away), the WebView is emptied and destroyed -> a playing radio stops at once
    androidx.compose.runtime.DisposableEffect(Unit) {
        onDispose {
            compassRef[0]?.release(); com.example.ui.components.WebHeaderBus.hidden.value = false
            webView?.let { v ->
                try { v.evaluateJavascript("try{var a=document.getElementById('player');if(a){a.pause();a.removeAttribute('src');a.load();}}catch(e){}", null) } catch (_: Exception) {}
                try { v.stopLoading(); v.loadUrl("about:blank"); v.onPause(); v.removeAllViews(); v.destroy() } catch (_: Exception) {}
            }
        }
    }

    BackHandler {
        val view = webView
        if (view != null && view.canGoBack()) view.goBack() else onBack()
    }

    // 2026-11-27 (owner "UYGULA yenileme 2"): pull down = reload the page (without closing the app)
    val swipeRef = remember { arrayOfNulls<androidx.swiperefreshlayout.widget.SwipeRefreshLayout>(1) }
    AndroidView(
        modifier = Modifier.fillMaxSize(),
        factory = { context ->
            val wv = WebView(context).apply {
                // Without a fixed size the page sees no viewport height and its dialogs collapse.
                layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                // 2026-12-14 (owner "UYGULA"): the ezan on the İslam page may start by itself when a prayer time comes in
                settings.mediaPlaybackRequiresUserGesture = false
                webViewClient = object : WebViewClient() {
                    // 2026-11-17 (owner): web admin in the app – the app's admin session is written into the page
                    // (same keys as admin-auth-ui.js) and the page loads once more, so no second login is needed.
                    override fun onPageFinished(view: WebView, pageUrl: String?) {
                        super.onPageFinished(view, pageUrl)
                        swipeRef[0]?.isRefreshing = false // 2026-11-27: end of "pull to refresh"
                        loaded = true
                        if (adminToken.isBlank() || pageUrl?.contains("mykiezberlin.com/admin") != true) return
                        val t = org.json.JSONObject.quote(adminToken)
                        view.evaluateJavascript(
                            "(function(){try{var t=$t;if(localStorage.getItem('mykiez_admin_session_v1')===t&&sessionStorage.getItem('mykiez_admin_token_v1')===t)return;" +
                                "sessionStorage.setItem('mykiez_admin_token_v1',t);localStorage.setItem('mykiez_admin_session_v1',t);localStorage.setItem('mykiez_admin_auth_v1','true');location.reload();}catch(e){}})()",
                            null
                        )
                    }
                    // Card payment (Stripe), phone, mail and WhatsApp open outside the in-app page.
                    override fun shouldOverrideUrlLoading(view: WebView, request: android.webkit.WebResourceRequest): Boolean {
                        val target = request.url
                        val scheme = target.scheme.orEmpty()
                        val host = target.host.orEmpty()
                        val external = scheme in listOf("tel", "mailto", "whatsapp", "intent") ||
                            host.endsWith("stripe.com") || host == "wa.me" || host.endsWith("instagram.com") ||
                            // 2026-11-19: own social channels open in their apps, not inside the page
                            host.endsWith("tiktok.com") || host.endsWith("facebook.com") || host == "t.me" || host.endsWith("whatsapp.com") ||
                            host.endsWith("youtube.com") || host == "youtu.be" ||
                            host.endsWith("withgoogle.com") // 2026-12-14: Google Qibla Finder (camera/map) in the browser
                        if (!external) return false
                        return try {
                            view.context.startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, target))
                            true
                        } catch (_: Exception) {
                            false
                        }
                    }
                }
                settings.setGeolocationEnabled(true)
                webChromeClient = object : WebChromeClient() {
                    override fun onGeolocationPermissionsShowPrompt(origin: String, callback: android.webkit.GeolocationPermissions.Callback) {
                        if (!origin.contains("mykiezberlin.com")) { callback.invoke(origin, false, false); return }
                        val granted = androidx.core.content.ContextCompat.checkSelfPermission(context, android.Manifest.permission.ACCESS_COARSE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED
                        if (granted) callback.invoke(origin, true, false)
                        else { geoPending = origin to callback; geoLauncher.launch(arrayOf(android.Manifest.permission.ACCESS_FINE_LOCATION, android.Manifest.permission.ACCESS_COARSE_LOCATION)) }
                    }
                    override fun onShowFileChooser(
                        view: WebView,
                        callback: ValueCallback<Array<Uri>>,
                        params: FileChooserParams
                    ): Boolean {
                        pendingUpload?.onReceiveValue(null)
                        pendingUpload = callback
                        val accept = params.acceptTypes.joinToString(",").lowercase()
                        val type = when {
                            accept.contains("video") && accept.contains("image") -> "*/*"
                            accept.contains("video") -> "video/*"
                            else -> "image/*"
                        }
                        if (params.mode == FileChooserParams.MODE_OPEN_MULTIPLE) multiPicker.launch(type) else imagePicker.launch(type)
                        return true
                    }
                }
                // 2026-12-13 (owner "UYGULA" 1 + 2): compass bridge only for our own pages; scroll position -> hide the top part
                if (url.contains("mykiezberlin.com")) {
                    val bridge = com.example.ui.components.MkCompassBridge(context, this)
                    compassRef[0] = bridge
                    addJavascriptInterface(bridge, "MkCompass")
                }
                com.example.ui.components.WebHeaderBus.hidden.value = false
                setOnScrollChangeListener { _, _, y, _, _ ->
                    val bus = com.example.ui.components.WebHeaderBus.hidden
                    if (y > 60 && !bus.value) bus.value = true else if (y <= 5 && bus.value) bus.value = false
                }
                loadUrl(url)
                webView = this
            }
            androidx.swiperefreshlayout.widget.SwipeRefreshLayout(context).apply {
                layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                setColorSchemeColors(0xFFD62828.toInt())
                addView(wv)
                // only when the page itself is scrolled to the top (dialogs / inner lists keep working)
                setOnChildScrollUpCallback { _, _ -> wv.scrollY > 0 }
                setOnRefreshListener { wv.reload() }
                swipeRef[0] = this
            }
        }
    )
}
