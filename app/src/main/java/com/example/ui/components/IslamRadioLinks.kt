package com.example.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.AppLanguage

/**
 * 2026-12-02 (owner "UYGULA" step 7 / 9): web pages that open INSIDE the app (KiezWebScreen, AppScreen.WEB_PAGE):
 * /radyo/, /islam/ … and the death-notice share from WhatsApp ("Paylaş › My Kiez Berlin" → İslam page form, filled).
 */
object WebPageTarget {
    var url: String = "https://mykiezberlin.com/islam/"
}

/** Home page: two tiles under the stories – "📻 Radyo dinle" and "🕌 İslam" (same as the website). */
@Composable
fun IslamRadioQuickLinks(language: AppLanguage, onOpen: (String) -> Unit) {
    val tr = language == AppLanguage.TURKISH
    Column {
    Row(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Tile(
            Modifier.weight(1f), "📻", if (tr) "Radyo dinle" else "Radio hören", "Metropol FM, TRT, RTL …",
            Brush.linearGradient(listOf(Color(0xFF1F3B73), Color(0xFFC0392B)))
        ) { onOpen("https://mykiezberlin.com/radyo/") }
        Tile(
            Modifier.weight(1f), "🕌", if (tr) "İslam" else "Islam", if (tr) "Namaz, Kıble, Esma" else "Gebetszeiten, Qibla",
            Brush.linearGradient(listOf(Color(0xFF0B3D2E), Color(0xFFD4AF37)))
        ) { onOpen("https://mykiezberlin.com/islam/") }
    }
    // 2026-12-03 (owner "UYGULA"): "🎁 Fırsatlar & Bedava" – free things, openings, codes, deals, compare & save (page inside the app)
    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 2.dp)) {
        Tile(
            Modifier.weight(1f), "🎁", if (tr) "Fırsatlar & Bedava" else "Deals & Gratis", if (tr) "Kupon, indirim, yeni açılış, tasarruf" else "Gutscheine, Rabatte, Neueröffnungen",
            Brush.linearGradient(listOf(Color(0xFFFF3D6E), Color(0xFFFF8A00)))
        ) { onOpen("https://mykiezberlin.com/firsatlar/") }
    }
    // 2026-12-03 (owner): small, quiet link to the death notices (no pop-up anywhere)
    Text(
        if (tr) "🕊 Vefat ilanları" else "🕊 Traueranzeigen (Vefat ilanları)",
        fontSize = 11.5.sp, color = androidx.compose.material3.MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f),
        modifier = Modifier.padding(start = 20.dp, bottom = 2.dp).clickable { onOpen("https://mykiezberlin.com/islam/#vefat") }
    )
    }
}

@Composable
private fun Tile(modifier: Modifier, emoji: String, title: String, sub: String, bg: Brush, onClick: () -> Unit) {
    Row(
        modifier = modifier.clip(RoundedCornerShape(14.dp)).background(bg).clickable(onClick = onClick).padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Text(emoji, fontSize = 22.sp)
        Column {
            Text(title, color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, maxLines = 1)
            Text(sub, color = Color.White.copy(alpha = 0.85f), fontSize = 11.sp, maxLines = 1)
        }
    }
}

/** Picture of the share (content:// uri) -> small JPEG (max 1600 px) as base64, for the web form. null on error. */
fun sharedImageBase64(context: android.content.Context, uri: String): String? = try {
    val u = android.net.Uri.parse(uri)
    val opts = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
    context.contentResolver.openInputStream(u)?.use { android.graphics.BitmapFactory.decodeStream(it, null, opts) }
    var sample = 1
    while (maxOf(opts.outWidth, opts.outHeight) / sample > 3200) sample *= 2
    val bmp = context.contentResolver.openInputStream(u)?.use {
        android.graphics.BitmapFactory.decodeStream(it, null, android.graphics.BitmapFactory.Options().apply { inSampleSize = sample })
    }
    if (bmp == null) null else {
        val scale = minOf(1f, 1600f / maxOf(bmp.width, bmp.height))
        val out = if (scale < 1f) android.graphics.Bitmap.createScaledBitmap(bmp, (bmp.width * scale).toInt(), (bmp.height * scale).toInt(), true) else bmp
        val bos = java.io.ByteArrayOutputStream()
        out.compress(android.graphics.Bitmap.CompressFormat.JPEG, 85, bos)
        android.util.Base64.encodeToString(bos.toByteArray(), android.util.Base64.NO_WRAP)
    }
} catch (_: Exception) { null }

/**
 * JavaScript for the İslam page: opens the death-notice form, pastes the WhatsApp text and fills the fields
 * (the page's own "Metinden doldur"), puts the picture into the photo field. Tries for 10 s while the page loads.
 */
fun vefatFillScript(text: String?, imageB64: String?): String {
    val t = org.json.JSONObject.quote(text ?: "")
    val b = org.json.JSONObject.quote(imageB64 ?: "")
    return "(function(){var n=0,t=$t,b=$b;function go(){var f=document.getElementById('vefat-form');if(!f){if(n++<40)return setTimeout(go,250);return;}" +
        "f.hidden=false;var wa=document.getElementById('vefat-wa');if(wa&&t){wa.value=t;var bt=document.getElementById('vefat-wa-btn');if(bt)bt.click();}" +
        "if(b){try{var bin=atob(b),a=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);" +
        "var file=new File([a],'whatsapp-foto.jpg',{type:'image/jpeg'}),dt=new DataTransfer();dt.items.add(file);f.elements.photo.files=dt.files;}catch(e){}}" +
        "var s=f.closest('.sec');if(s&&!s.classList.contains('open'))s.classList.add('open');f.scrollIntoView({behavior:'smooth',block:'start'});}go();})()"
}
