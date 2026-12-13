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

// 2026-12-13 (owner "UYGULA" 1): the qibla compass of the İslam page uses the phone's own compass sensor in the app.
// JS: MkCompass.start() / MkCompass.stop(); the app calls window.mkNativeHeading(heading°, accuracy°, pitch°, field µT, inclination°).
// heading = direction of the phone's top edge from MAGNETIC north (like iPhone webkitCompassHeading); the page adds declination.
// 2026-12-14 (owner: "hâlâ yanlış yön"): heading now from accelerometer + magnetometer (standard Android way; the Samsung
// rotation vector reported "heading accuracy -1"), plus field strength and inclination so the page can see a magnet / missing calibration.
class MkCompassBridge(private val context: Context, private val webView: WebView) : SensorEventListener {
    private val sm = context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
    private val main = Handler(Looper.getMainLooper())
    private var acc = 10
    private var last = 0L
    private val rot = FloatArray(9)
    private val inc = FloatArray(9)
    private val ori = FloatArray(3)
    private val grav = FloatArray(3)
    private val mag = FloatArray(3)
    private var hasGrav = false
    private var hasMag = false

    @JavascriptInterface
    fun start(): Boolean {
        val sm = this.sm ?: return false
        val a = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) ?: return false
        val m = sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD) ?: return false
        hasGrav = false; hasMag = false
        main.post { sm.registerListener(this, a, SensorManager.SENSOR_DELAY_UI); sm.registerListener(this, m, SensorManager.SENSOR_DELAY_UI) }
        return true
    }

    @JavascriptInterface
    fun stop() { main.post { sm?.unregisterListener(this) } }

    fun release() { sm?.unregisterListener(this) }

    override fun onSensorChanged(e: SensorEvent) {
        val k = 0.15f // low-pass filter
        when (e.sensor.type) {
            Sensor.TYPE_ACCELEROMETER -> { for (i in 0..2) grav[i] = if (hasGrav) grav[i] + k * (e.values[i] - grav[i]) else e.values[i]; hasGrav = true; return }
            Sensor.TYPE_MAGNETIC_FIELD -> {
                for (i in 0..2) mag[i] = if (hasMag) mag[i] + k * (e.values[i] - mag[i]) else e.values[i]; hasMag = true
                acc = when (e.accuracy) {
                    SensorManager.SENSOR_STATUS_ACCURACY_HIGH -> 10
                    SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM -> 15
                    SensorManager.SENSOR_STATUS_ACCURACY_LOW -> 30
                    else -> -1
                }
            }
            else -> return
        }
        if (!hasGrav || !hasMag) return
        val now = System.currentTimeMillis()
        if (now - last < 80) return
        last = now
        if (!SensorManager.getRotationMatrix(rot, inc, grav, mag)) return
        SensorManager.getOrientation(rot, ori)
        val heading = (Math.toDegrees(ori[0].toDouble()) + 360.0) % 360.0
        val pitch = Math.toDegrees(ori[1].toDouble())
        val field = Math.sqrt((mag[0] * mag[0] + mag[1] * mag[1] + mag[2] * mag[2]).toDouble())
        val incl = Math.toDegrees(SensorManager.getInclination(inc).toDouble())
        val js = "window.mkNativeHeading&&window.mkNativeHeading(" +
            String.format(java.util.Locale.US, "%.1f,%d,%.1f,%.1f,%.1f", heading, acc, pitch, field, incl) + ")"
        main.post { try { webView.evaluateJavascript(js, null) } catch (_: Exception) {} }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
}
