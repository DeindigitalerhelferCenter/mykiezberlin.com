package com.example.ui.components

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.compose.runtime.mutableStateOf

// 2026-12-13 (owner "UYGULA" 2): web pages (/islam/, /radyo/ …) report their scroll position –
// the top part (sponsor, "Hemen reklam ver") hides while the page is scrolled and comes back only at the very top.
object WebHeaderBus {
    val hidden = mutableStateOf(false)
}

// 2026-12-13 (owner "UYGULA" 1): the qibla compass of the İslam page uses the phone's own compass sensor in the app
// (WebView often gives no absolute direction -> the arrow did not follow the phone = "wrong direction").
// JS: MkCompass.start() / MkCompass.stop(); the app calls window.mkNativeHeading(heading°, accuracy°, pitch°).
// heading = direction of the phone's top edge from MAGNETIC north (like iPhone webkitCompassHeading); the page adds declination.
class MkCompassBridge(private val context: Context, private val webView: WebView) : SensorEventListener {
    private val sm = context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
    private val main = Handler(Looper.getMainLooper())
    private var acc = 10
    private var last = 0L
    private val rot = FloatArray(9)
    private val ori = FloatArray(3)

    @JavascriptInterface
    fun start(): Boolean {
        val sm = this.sm ?: return false
        val s = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) ?: return false
        // the magnetometer only for its accuracy (= "needs calibration" hint)
        val m = sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)
        main.post { sm.registerListener(this, s, SensorManager.SENSOR_DELAY_UI); if (m != null) sm.registerListener(this, m, SensorManager.SENSOR_DELAY_NORMAL) }
        return true
    }

    @JavascriptInterface
    fun stop() { main.post { sm?.unregisterListener(this) } }

    fun release() { sm?.unregisterListener(this) }

    override fun onSensorChanged(e: SensorEvent) {
        if (e.sensor.type != Sensor.TYPE_ROTATION_VECTOR) return
        val now = System.currentTimeMillis()
        if (now - last < 80) return
        last = now
        SensorManager.getRotationMatrixFromVector(rot, e.values)
        SensorManager.getOrientation(rot, ori)
        val heading = (Math.toDegrees(ori[0].toDouble()) + 360.0) % 360.0
        val pitch = Math.toDegrees(ori[1].toDouble())
        val js = "window.mkNativeHeading&&window.mkNativeHeading(" + String.format(java.util.Locale.US, "%.1f,%d,%.1f", heading, acc, pitch) + ")"
        main.post { try { webView.evaluateJavascript(js, null) } catch (_: Exception) {} }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
        if (sensor?.type != Sensor.TYPE_MAGNETIC_FIELD) return
        acc = when (accuracy) {
            SensorManager.SENSOR_STATUS_ACCURACY_HIGH -> 10
            SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM -> 15
            SensorManager.SENSOR_STATUS_ACCURACY_LOW -> 30
            else -> -1
        }
    }
}
