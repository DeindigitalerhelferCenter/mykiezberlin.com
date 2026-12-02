/**
 * Admin moderation for shared content.
 * Adds a server-backed section to the existing panel.
 */

const ADMIN_TOKEN_KEY = "mykiez_admin_token_v1";
let moderationTab = "pending";

function adminEsc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const baseAttemptLogin = attemptLogin;
attemptLogin = function () {
  const input = document.getElementById("admin-pwd-input");
  if (input) sessionStorage.setItem(ADMIN_TOKEN_KEY, input.value.trim());
  baseAttemptLogin();
};

const baseRenderAdminDashboard = renderAdminDashboard;
renderAdminDashboard = function () {
  baseRenderAdminDashboard();
  loadModerationQueue();
};

async function adminRequest(method, body) {
  return fetch("/api/admin", {
    method,
    headers: { "content-type": "application/json", "x-admin-token": sessionStorage.getItem(ADMIN_TOKEN_KEY) || "" },
    body: body ? JSON.stringify(body) : undefined,
  });
}

function moderationCard(type, item) {
  const payload = item.payload || {};
  const title = item.headline || item.title || payload.name || payload.title || payload.packageName || item.text;
  const text = item.subtext || item.description || payload.description || payload.email || "";
  // Preview (2026-11-11): bigger picture, real video player; a tap opens it full size (mkAdminMedia)
  const mediaUrl = item.media_key ? `/media/${adminEsc(item.media_key)}` : "";
  const isVideo = item.media_type === "video" || /\.(mp4|webm|mov|m4v)$/i.test(item.media_key || "");
  const image = mediaUrl
    ? (isVideo
      ? `<div style="position: relative; width: 96px; height: 128px; flex: none; cursor: pointer;" onclick="mkAdminMedia('${mediaUrl}', true)"><video src="${mediaUrl}#t=0.5" preload="metadata" muted playsinline style="width: 96px; height: 128px; object-fit: cover; border-radius: 8px; background: #000;"></video><span style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 30px;">▶️</span></div>`
      : `<img src="${mediaUrl}" alt="" onclick="mkAdminMedia('${mediaUrl}', false)" style="width: 96px; height: 128px; flex: none; object-fit: cover; border-radius: 8px; cursor: zoom-in;">`)
    : "";
  const id = adminEsc(item.id);
  return `
    <div style="padding: 12px; margin-bottom: 10px; border: 1px solid #30363d; border-radius: 10px; background: #161b22; color: #fff;">
      <div style="display: flex; gap: 10px;">
        ${image}
        <div>
          <div style="font-weight: 800;">${adminEsc(title)}</div>
          <div style="font-size: 12px; color: #8b949e;">${adminEsc(text)}</div>
          <div style="font-size: 11px; color: #8b949e; margin-top: 4px;">${adminEsc(item.type || type)} · ${adminEsc(item.kiez || payload.kiezName || payload.kiez || "")} · ${adminEsc(item.status)}</div>
          ${item.ai_check === "ok" ? `<div style="font-size: 11px; color: #3fb950; margin-top: 3px;">✅ KI-Prüfung ok · Yapay zeka kontrolü tamam</div>` : ""}
          ${String(item.ai_check || "").startsWith("flag") ? `<div style="font-size: 11.5px; color: #f85149; font-weight: 700; margin-top: 3px;">⚠️ KI: ${adminEsc(String(item.ai_check).slice(5) || "bitte prüfen · kontrol et")}</div>` : ""}
        </div>
      </div>
      <div style="display: flex; gap: 8px; margin-top: 10px;">
        ${item.status !== "approved" ? `<button class="chip-btn active" onclick="moderate('${type}', '${id}', 'approve')">Onayla</button>` : ""}
        ${item.status === "pending" ? `<button class="chip-btn" onclick="moderate('${type}', '${id}', 'reject')">Reddet</button>` : ""}
        ${type === "story" ? `<button class="chip-btn" onclick="moderate('story', '${id}', 'extend')">+48 Saat</button><button class="chip-btn" onclick="editStory('${id}')">Düzenle</button>` : ""}
        ${type === "story" || type === "post" ? `<button class="chip-btn" onclick="editorialComment('${type}', '${id}')">Redaktion yorumu</button>` : ""}
        ${item.user_id ? `<button class="chip-btn" onclick="trustUser('${adminEsc(item.user_id)}', true)">Güvenilir yap</button>` : ""}
        <button class="chip-btn" onclick="moderate('${type}', '${id}', 'delete')">Sil</button>
      </div>
    </div>`;
}

async function loadModerationQueue() {
  const host = document.querySelector("main") || document.body;
  document.getElementById("admin-moderation")?.remove();
  const box = document.createElement("section");
  box.id = "admin-moderation";
  box.style.marginTop = "22px";
  host.appendChild(box);

  try {
    const res = await adminRequest("GET");
    if (res.status === 503) {
      box.innerHTML = `<p style="font-size: 12px; color: #8b949e;">Sunucu moderasyonu kapalı: D1 bağlantısı (DB) henüz ayarlanmamış.</p>`;
      return;
    }
    if (res.status === 401) {
      box.innerHTML = `<p style="font-size: 12px; color: #8b949e;">Sunucu moderasyonu için çıkış yapıp tekrar giriş yapın.</p>`;
      return;
    }
    if (!res.ok) throw new Error(String(res.status));
    const { stories, posts, comments, submissions, users = [] } = await res.json();
    const all = [
      ...stories.map((i) => ["story", i]), ...posts.map((i) => ["post", i]),
      ...comments.map((i) => ["comment", i]), ...submissions.map((i) => ["submission", i]),
    ];
    const tabs = ["pending", "scheduled", "approved", "expired", "rejected"];
    const labels = { pending: "Bekleyen", scheduled: "Planlı", approved: "Yayında", expired: "Süresi doldu", rejected: "Reddedilen" };
    const shown = all.filter(([, i]) => i.status === moderationTab);
    box.innerHTML = `
      <h2 style="font-size: 17px; font-weight: 800; color: #fff; margin-bottom: 12px;">Kullanıcı Gönderileri (Sunucu)</h2>
      <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px;">
        ${tabs.map((t) => `<button class="chip-btn ${t === moderationTab ? "active" : ""}" onclick="setModerationTab('${t}')">${labels[t]} (${all.filter(([, i]) => i.status === t).length})</button>`).join("")}
        <button class="chip-btn" onclick="createServerStory()">+ Admin Story</button>
        <button class="chip-btn" onclick="createInstagramStory()">+ Instagram Video</button>
      </div>
      ${shown.map(([type, item]) => moderationCard(type, item)).join("")}
      ${shown.length ? "" : `<p style="font-size: 12px; color: #8b949e;">Burada gönderi yok.</p>`}
      <h2 style="font-size: 17px; font-weight: 800; color: #fff; margin: 18px 0 12px;">Üyeler (${users.length})</h2>
      ${users.map((u) => `<div style="display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; color: #fff; font-size: 12px;"><span>${adminEsc(u.display_name)} · ${adminEsc(u.email)}${u.trusted ? " · güvenilir" : ""}</span><button class="chip-btn" onclick="trustUser('${adminEsc(u.id)}', ${u.trusted ? "false" : "true"})">${u.trusted ? "Güveni kaldır" : "Güvenilir yap"}</button></div>`).join("")}`;
  } catch (e) {
    box.innerHTML = `<p style="font-size: 12px; color: #8b949e;">Sunucu moderasyonuna ulaşılamıyor.</p>`;
  }
}

async function moderate(type, id, action) {
  await adminRequest("POST", { type, id, action });
  loadModerationQueue();
}

async function editorialComment(target, targetId) {
  const text = prompt('"Kiez-Redaktion" etiketiyle yayınlanacak yorum:');
  if (!text) return;
  await adminRequest("POST", { action: "editorialComment", target, targetId, text });
  loadModerationQueue();
}

async function trustUser(userId, trusted) {
  await adminRequest("POST", { action: "trustUser", userId, trusted });
  loadModerationQueue();
}

function setModerationTab(tab) {
  moderationTab = tab;
  loadModerationQueue();
}

async function editStory(id) {
  const headline = prompt("Yeni başlık:");
  if (!headline) return;
  const subtext = prompt("Yeni açıklama:") || "";
  // 2026-12-02 (owner "UYGULA"): the picture is drawn again with the corrected text (our background) – Cancel = keep the picture
  const redraw = confirm("🖼 Resim yeni metinle yeniden çizilsin mi? (Yazılı kartlar için TAMAM – gerçek fotoğrafı korumak için İPTAL.)");
  const res = await adminRequest("POST", { type: "story", id, action: "edit", headline, subtext, redraw });
  // 2026-11-23 (owner "UYGULA 10"): news picture drawn again with the new text -> say what happened
  try {
    const j = await res.json();
    const r = j && j.redraw;
    if (r && r.redrawn) alert("✅ Resim yeni metinle yeniden çizildi · Bild neu gezeichnet.\nFacebook/Telegram: düzeltilmiş hali tekrar gönderilir." + (r.igManual ? "\n⚠ Instagram'daki eski gönderiyi uygulamadan elle sil (Instagram API silmeye izin vermiyor)." : ""));
    else if (r && r.error) alert("⚠ Metin kaydedildi ama resim çizilemedi: " + r.error);
  } catch (e) { /* plain answer */ }
  loadModerationQueue();
}

// Partner accounts whose newest videos are shown as stories (at least 48 hours).
const INSTAGRAM_PARTNERS = ["terraverdegetraenke", "thevisitcoffeeroastery"];

async function createInstagramStory() {
  const link = prompt("Instagram video linki (instagram.com/reel/... veya /p/...):");
  if (!link) return;
  const choice = prompt(`Hesap:
1 = @${INSTAGRAM_PARTNERS[0]}
2 = @${INSTAGRAM_PARTNERS[1]}
veya hesap adını yaz`, "1");
  if (choice === null) return;
  const account = INSTAGRAM_PARTNERS[Number(choice) - 1] || choice.trim();
  const headline = prompt("Başlık (boş bırakılabilir):", "") || "";
  const kiez = prompt("Kiez:", "Ganz Berlin") || "Ganz Berlin";
  const durationHours = Math.max(Number(prompt("Süre (saat, en az 48):", "48")) || 48, 48);
  const res = await adminRequest("POST", { action: "createInstagramStory", link, account, headline, kiez, durationHours });
  const data = await res.json().catch(() => ({}));
  if (!res.ok && data.error === "bad_instagram_link") alert("Link geçersiz. Bir video/gönderi linki olmalı (…/reel/… veya …/p/…).");
  loadModerationQueue();
}

async function createServerStory() {
  const headline = prompt("Story başlığı:");
  if (!headline) return;
  const subtext = prompt("Açıklama:") || "";
  const kiez = prompt("Kiez / yer (serbest: örn. Neukölln, Deutschland, Polen):", "Ganz Berlin") || "Ganz Berlin";
  const kind = prompt("Kategori (serbest: örn. news, event, Verkehr, Politik, Sport):", "news") || "news";
  const link = prompt("Web sayfası (https://…) – boş bırakılabilir:", "") || "";
  const durationHours = Number(prompt("Süre (saat):", "48")) || 48;
  await adminRequest("POST", { action: "createStory", headline, subtext, kiez, kind, link, durationHours });
  loadModerationQueue();
}


/* Full-size preview for pictures and videos of stories (2026-11-11). Tap outside or ✕ to close. */
function mkAdminMedia(url, isVideo) {
  document.getElementById("mk-admin-media")?.remove();
  const box = document.createElement("div");
  box.id = "mk-admin-media";
  box.style.cssText = "position:fixed;inset:0;z-index:10080;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:16px";
  box.innerHTML = (isVideo
    ? `<video src="${url}" controls autoplay playsinline style="max-width:100%;max-height:100%;border-radius:10px;background:#000"></video>`
    : `<img src="${url}" alt="" style="max-width:100%;max-height:100%;border-radius:10px">`) +
    `<button style="position:absolute;top:14px;right:14px;width:40px;height:40px;border-radius:50%;border:0;background:#fff;font-size:18px;cursor:pointer">✕</button>`;
  box.addEventListener("click", (e) => { if (e.target === box || e.target.tagName === "BUTTON") box.remove(); });
  document.body.appendChild(box);
}
