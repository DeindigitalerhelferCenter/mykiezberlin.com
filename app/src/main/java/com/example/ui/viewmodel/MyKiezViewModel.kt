package com.example.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.model.*
import com.example.data.repository.KiezStorageManager
import com.example.data.repository.LiveAlert
import com.example.data.repository.LiveAlertsRepository
import com.example.data.repository.LiveBerlinFeedRepository
import com.example.data.repository.SampleData
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class AppScreen {
    HOME,
    KIEZE,
    KIEZ_DETAIL,
    KIEZ_MAP,
    QUIZ,
    FOOD,
    EVENTS,
    BUSINESSES,
    DEALS,
    KNOWLEDGE,
    FAVORITES,
    PROFILE,
    BUSINESS_PORTAL,
    JOBS,
    NOTRUF,
    REPORTER,
    ADMIN,
    LIVE_BULLETIN,
    BERLIN_TIPS,
    SPORTS_AND_MARKETS,
    KIEZ_MATCH,
    COMMUNITY,
    WERBEN,
    // 2026-11-17 (owner): the web admin panel inside the app (sponsor media, statistics, ended sponsors …)
    WEB_ADMIN,
    KIEZ_BETRIEBE,
    TELEFONBUCH, // 2026-11-14: own page for the Berlin phone book (before only at the end of "Notruf")
    WEB_PAGE // 2026-12-02 (owner "UYGULA"): any mykiezberlin.com page inside the app (/radyo/, /islam/ …) – url in WebPageTarget
}

data class UiState(
    val currentScreen: AppScreen = AppScreen.HOME,
    val language: AppLanguage = AppLanguage.GERMAN,
    val isDarkMode: Boolean = false,
    val locationPermissionGranted: Boolean = true,
    val selectedKiezId: String = "kreuzberg",
    val searchQuery: String = "",
    val activeFoodCuisine: String = "Alle",
    val activeEventFilter: String = "Alle",
    val activeBusinessCategory: String = "Alle",
    val activeKiezFilter: String = "Alle",
    val activeKnowledgeCategory: String = "Alle",
    val isBusinessMapView: Boolean = false,
    val businessViewMode: String = "card", // "card", "list", "map"
    // Quiz state
    val quizCurrentIndex: Int = 0,
    val quizSelectedOption: Int? = null,
    val quizIsAnswerChecked: Boolean = false,
    val quizScore: Int = 0,
    val quizFinished: Boolean = false,
    // Favorites
    val favoriteIds: Set<String> = setOf("mustafas", "kreuzberg", "lange_nacht", "deal_anna_blume", "kiez_friseur"),
    val activeFavoritesTypeFilter: String = "Alle",
    // Deals modal
    val activeRedeemDeal: Deal? = null,
    // Business Booking
    val selectedPricingPackage: PricingPackage? = null,
    val isBillingYearly: Boolean = false,
    val bookingSuccessMessage: String? = null,
    // Selected Business for Detail Sheet
    val selectedBusiness: LocalBusiness? = null,
    val showAddBusinessDialog: Boolean = false,
    // Event Submission Modal
    val showEventSubmitDialog: Boolean = false,
    val eventSubmitSuccessMessage: String? = null,
    // User added items
    val customEvents: List<KiezEvent> = emptyList(),
    val customBusinesses: List<LocalBusiness> = emptyList(),
    val customJobs: List<KiezJob> = emptyList(),
    val customStories: List<KiezStory> = emptyList(),
    val allStories: List<KiezStory> = SampleData.stories,
    val customReports: List<KiezReporterPost> = emptyList(),
    // Stories
    val activeStory: KiezStory? = null,
    val activeStoriesList: List<KiezStory> = emptyList(),
    val activeStoryIndex: Int = 0,
    val showAddStoryDialog: Boolean = false,
    val storySubmissionFeedback: String? = null,
    // Admin & Moderation
    val isAdminAuthenticated: Boolean = false,
    val adminStoriesTab: String = "pending", // "pending", "approved", "rejected", "sponsors", "jobs", "requests", "posts"
    // Map selection
    val selectedMapSpot: FoodSpot? = SampleData.foodSpots.first(),
    // Berlin Live Bulletins (Hourly & 24h Auto-Expiry)
    val liveBulletins: List<BerlinLiveBulletin> = emptyList(),
    val activeBulletinFolder: BulletinFolder = BulletinFolder.ALL,
    val bulletinSearchQuery: String = "",
    val lastBulletinUpdateMillis: Long = System.currentTimeMillis(),
    val isNotificationsEnabled: Boolean = true,
    val isLiveAlertsAvailable: Boolean = false,
    val activeAlertBanner: LiveAlert? = null,
    val kieze: List<Kiez> = SampleData.kieze,
    val appUpdateInfo: AppUpdateInfo? = null
)

class MyKiezViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application

    private val _uiState: MutableStateFlow<UiState>
    private var remoteStoriesCache: List<KiezStory> = emptyList()

    // Replaces the previous server stories so removed ones disappear too.
    // Stories the admin loaded from /api/admin (incl. pending), replaced on every refresh.
    private var adminStoriesCache: List<KiezStory> = emptyList()

    private fun applyAdminStories(server: List<KiezStory>) {
        val previous = adminStoriesCache
        adminStoriesCache = server
        _uiState.update { state ->
            val kept = state.allStories.filter { story ->
                previous.none { it.id == story.id } && server.none { it.id == story.id } &&
                    // local-only copy of a story the server already has
                    !(story.id.startsWith("story_") && server.any { it.headline.trim() == story.headline.trim() })
            }
            state.copy(allStories = server + kept)
        }
    }

    /** Loads all server stories (incl. pending) into the admin screen. */
    fun refreshAdminStories(showError: Boolean = false) {
        if (!_uiState.value.isAdminAuthenticated) return
        viewModelScope.launch {
            val server = LiveAlertsRepository.fetchAdminStories(KiezStorageManager.getAdminToken(app))
            if (server != null) {
                applyAdminStories(server)
            } else if (showError) {
                android.widget.Toast.makeText(app, "Server-Admin nicht erreichbar oder Token falsch", android.widget.Toast.LENGTH_LONG).show()
            }
        }
    }

    // Web link typed in the admin "+ Story" form, used by the next addAdminStory call.
    private var nextAdminStoryLink: String = ""

    fun setAdminStoryLink(link: String) {
        nextAdminStoryLink = link
    }

    /** Free category, place and web link of an approved server story (server only knows a fixed list for users). */
    private suspend fun applyStoryMeta(serverId: String, kind: String, kiez: String, link: String, author: String = "") {
        val extra = mutableMapOf<String, Any>("kind" to kind, "kiez" to kiez, "byAdmin" to true)
        if (link.isNotBlank()) extra["link"] = link
        if (author.isNotBlank()) extra["author"] = author
        LiveAlertsRepository.adminStoryAction(KiezStorageManager.getAdminToken(app), serverId, "storyMeta", extra)
    }

    /** Text / picture shared from another app (e.g. WhatsApp) that prefills "Story teilen". */
    data class ShareDraft(
        val headline: String,
        val subtext: String,
        val link: String,
        val mediaUri: String?,
        val isVideo: Boolean,
        val kiez: String = "" // 2026-11-14: story given back after a refusal keeps its Kiez
    )

    private val _shareDraft = MutableStateFlow<ShareDraft?>(null)
    val shareDraft: StateFlow<ShareDraft?> = _shareDraft

    fun startSharedStory(text: String?, mediaUri: String?, isVideo: Boolean) {
        val clean = text.orEmpty().trim()
        val link = Regex("""https?://\S+""").find(clean)?.value.orEmpty()
        val withoutLink = if (link.isNotBlank()) clean.replace(link, "").trim() else clean
        val lines = withoutLink.lines().map { it.trim() }.filter { it.isNotBlank() }
        // 2026-11-14 (owner): admin texts are (almost) not limited
        val adminShare = _uiState.value.isAdminAuthenticated
        val headline = lines.firstOrNull().orEmpty().take(if (adminShare) 300 else 120)
        val subtext = lines.drop(1).joinToString("\n").take(if (adminShare) 10000 else 1500)
        val localMedia = mediaUri?.let { KiezStorageManager.copyMediaToInternalStorage(app, it, isVideo) ?: it }
        _shareDraft.value = ShareDraft(headline, subtext, link, localMedia, isVideo)
        _uiState.update { it.copy(showAddStoryDialog = true, currentScreen = AppScreen.HOME) }
        refreshStoryQuota()
    }

    fun clearShareDraft() {
        _shareDraft.value = null
    }

    /** URL of the advertising page (mykiezberlin.com/werben) shown inside the app. */
    var werbenUrl: String = "https://mykiezberlin.com/werben"
        private set

    fun openWerben(size: String = "", claim: String = "") {
        val lang = when (_uiState.value.language) {
            AppLanguage.TURKISH -> "tr"
            AppLanguage.ENGLISH -> "en"
            else -> "de"
        }
        val query = StringBuilder("?lang=$lang")
        if (com.example.ui.components.BlackFridayRepo.state.value?.active == true) query.append("&bf=1") // 2026-11-22: Black Friday box ticked
        if (size.isNotBlank()) query.append("&size=").append(android.net.Uri.encode(size))
        if (claim.isNotBlank()) query.append("&claim=").append(android.net.Uri.encode(claim))
        werbenUrl = "https://mykiezberlin.com/werben$query"
        navigateTo(AppScreen.WERBEN)
    }

    fun setAdminToken(token: String) {
        KiezStorageManager.setAdminToken(app, token)
    }

    private fun isServerStory(storyId: String): Boolean =
        adminStoriesCache.any { it.id == storyId } || remoteStoriesCache.any { it.id == storyId }

    /** Sends one moderation action to /api/admin so every user sees the result. */
    private fun syncStoryActionToServer(storyId: String, action: String, extra: Map<String, Any> = emptyMap()) {
        if (!isServerStory(storyId)) return
        viewModelScope.launch {
            val ok = LiveAlertsRepository.adminStoryAction(KiezStorageManager.getAdminToken(app), storyId, action, extra)
            if (!ok) {
                android.widget.Toast.makeText(app, "Server hat \"$action\" nicht übernommen", android.widget.Toast.LENGTH_LONG).show()
            }
            val remote = LiveAlertsRepository.fetchRemoteStories()
            if (remote.isNotEmpty()) applyRemoteStories(remote)
            refreshAdminStories()
        }
    }

    private fun applyRemoteStories(remote: List<KiezStory>) {
        val previous = remoteStoriesCache
        remoteStoriesCache = remote
        _uiState.update { state ->
            val kept = state.allStories.filter { story -> previous.none { it.id == story.id } }
                // local-only copy (story_…) of a story the server already has: show the server copy only
                .filterNot { story -> story.id.startsWith("story_") && remote.any { it.headline.trim() == story.headline.trim() } }
            state.copy(allStories = (remote + kept).distinctBy { it.id })
        }
    }

    init {
        // 2026-11-13: anonymous visitor counter (/api/visit) – once per app start
        com.example.data.repository.AdsRepository.trackAppVisit()
        val initialLang = KiezStorageManager.loadLanguage(application)
        val userStories = KiezStorageManager.loadStories(application).map { st ->
            if (st.status == "approved" && st.modNote == "KI: Geprüft & Freigegeben")
                st.copy(status = "pending", modNote = "⏳ Wartet auf Freigabe / Onay bekliyor")
            else st
        }
        val initialAlerts = LiveAlertsRepository.liveAlerts.value
        val instStories = LiveAlertsRepository.generateInstitutionStories(initialAlerts, initialLang)
        val mergedStories = instStories + userStories.filter { u -> instStories.none { it.id == u.id } }
        val savedReports = KiezStorageManager.loadCustomReports(application)
        val initialBulletins = LiveAlertsRepository.toBulletins(initialAlerts)

        _uiState = MutableStateFlow(
            UiState(
                language = initialLang,
                isNotificationsEnabled = KiezStorageManager.isNotificationsEnabled(application),
                allStories = mergedStories,
                isAdminAuthenticated = KiezStorageManager.isAdminAuthenticated(application),
                liveBulletins = initialBulletins,
                customReports = savedReports,
                isLiveAlertsAvailable = LiveAlertsRepository.isLiveAvailable.value,
                activeAlertBanner = LiveAlertsRepository.activeAlertBanner.value
            )
        )

        // Real-time OkHttp live alerts collection from https://mykiezberlin.com/api/live
        viewModelScope.launch {
            LiveAlertsRepository.liveAlerts.collect { alerts ->
                val lang = _uiState.value.language
                val uStories = KiezStorageManager.loadStories(app)
                val iStories = LiveAlertsRepository.generateInstitutionStories(alerts, lang)
                val mStories = (remoteStoriesCache + iStories + uStories).distinctBy { it.id }
                val bulletins = LiveAlertsRepository.toBulletins(alerts)
                _uiState.update {
                    it.copy(
                        liveBulletins = bulletins,
                        allStories = mStories,
                        isLiveAlertsAvailable = LiveAlertsRepository.isLiveAvailable.value,
                        activeAlertBanner = LiveAlertsRepository.activeAlertBanner.value,
                        lastBulletinUpdateMillis = System.currentTimeMillis()
                    )
                }
            }
        }

        // Availability and banner change independently of the alert list.
        viewModelScope.launch {
            LiveAlertsRepository.isLiveAvailable.collect { available ->
                _uiState.update { it.copy(isLiveAlertsAvailable = available) }
            }
        }
        viewModelScope.launch {
            LiveAlertsRepository.activeAlertBanner.collect { banner ->
                _uiState.update { it.copy(activeAlertBanner = banner) }
            }
        }

        // Fetch stories and reporter posts from https://mykiezberlin.com/api/stories & /api/reporter
        viewModelScope.launch {
            try {
                val remoteStories = LiveAlertsRepository.fetchRemoteStories()
                if (remoteStories.isNotEmpty()) applyRemoteStories(remoteStories)
                refreshAdminStories()
                val remoteReports = LiveAlertsRepository.fetchRemoteReporterPosts()
                if (remoteReports.isNotEmpty()) {
                    val currentRep = _uiState.value.customReports
                    val combinedRep = (remoteReports + currentRep).distinctBy { it.id }
                    _uiState.update { it.copy(customReports = combinedRep) }
                }
            } catch (e: Exception) {
                // Graceful fallback to local
            }
        }

        // Live jobs (Bundesagentur) and events (berlin.de) – refreshed every 30 min
        viewModelScope.launch {
            while (isActive) {
                try {
                    val jobs = LiveAlertsRepository.fetchLiveJobs()
                    val events = LiveAlertsRepository.fetchLiveEvents()
                    _uiState.update { state ->
                        state.copy(
                            customJobs = (state.customJobs.filterNot { it.id.startsWith("ba-") } + jobs).distinctBy { j -> j.id },
                            customEvents = (state.customEvents.filterNot { it.id.startsWith("fest-") || it.id.startsWith("xmas-") } + events).distinctBy { ev -> ev.id }
                        )
                    }
                } catch (_: Exception) {}
                delay(30 * 60_000L)
            }
        }

        // Fetch live 24 kieze from https://mykiezberlin.com/api/kieze
        viewModelScope.launch {
            try {
                val remoteKieze = LiveAlertsRepository.fetchKieze()
                if (remoteKieze.isNotEmpty()) {
                    _uiState.update { it.copy(kieze = remoteKieze) }
                }
            } catch (e: Exception) {
                // Keep SampleData.kieze fallback
            }
        }

        // Fetch approved submissions from https://mykiezberlin.com/api/submissions
        viewModelScope.launch {
            try {
                val approvedItems = LiveAlertsRepository.fetchSubmissions()
                if (approvedItems.isNotEmpty()) {
                    val newBiz = mutableListOf<LocalBusiness>()
                    val newEvents = mutableListOf<KiezEvent>()
                    val newJobs = mutableListOf<KiezJob>()
                    for (item in approvedItems) {
                        when (item.optString("type")) {
                            "business" -> {
                                newBiz.add(
                                    LocalBusiness(
                                        id = item.optString("id", "biz_${System.currentTimeMillis()}"),
                                        name = item.optString("name", "Neues Unternehmen"),
                                        category = item.optString("category", "Handel"),
                                        rating = 0.0,
                                        reviewsCount = 0,
                                        verified = true, // submitted by the business itself and approved by the admin
                                        kiezName = item.optString("kiezName", item.optString("kiez", "Berlin")),
                                        distance = "0.5 km",
                                        address = item.optString("address", "Berlin"),
                                        imageUrl = item.optString("imageUrl", ""),
                                        phone = item.optString("phone", item.optString("contact", "")),
                                        whatsapp = item.optString("whatsapp", "+4917640556109"),
                                        website = item.optString("website", "https://mykiezberlin.com"),
                                        description = item.optString("description", "")
                                    )
                                )
                            }
                            "event" -> {
                                newEvents.add(
                                    KiezEvent(
                                        id = item.optString("id", "event_${System.currentTimeMillis()}"),
                                        title = item.optString("title", "Kiez Event"),
                                        dayLabel = item.optString("dateText", item.optString("date", "")),
                                        dateNum = "",
                                        monthLabel = "",
                                        time = item.optString("time", ""),
                                        kiezName = item.optString("kiezName", item.optString("kiez", "Berlin")),
                                        price = item.optString("price", "Kostenlos"),
                                        isFree = item.optString("price", "").contains("frei", ignoreCase = true) || item.optString("price", "").contains("kostenlos", ignoreCase = true),
                                        category = item.optString("category", "Kultur"),
                                        description = item.optString("description", "")
                                    )
                                )
                            }
                            "job" -> {
                                newJobs.add(
                                    KiezJob(
                                        id = item.optString("id", "job_${System.currentTimeMillis()}"),
                                        title = item.optString("title", "Kiez Job"),
                                        company = item.optString("company", "Unternehmen"),
                                        kiez = item.optString("kiez", "Berlin"),
                                        jobType = item.optString("jobType", "Vollzeit"),
                                        salary = item.optString("salary", "Nach Vereinbarung"),
                                        description = item.optString("description", ""),
                                        contactWa = item.optString("contact", ""),
                                        contactPhone = item.optString("contactPhone", ""),
                                        contactEmail = item.optString("contactEmail", "")
                                    )
                                )
                            }
                        }
                    }
                    _uiState.update {
                        it.copy(
                            customBusinesses = (newBiz + it.customBusinesses).distinctBy { b -> b.id },
                            customEvents = (newEvents + it.customEvents).distinctBy { ev -> ev.id },
                            customJobs = (newJobs + it.customJobs).distinctBy { j -> j.id }
                        )
                    }
                }
            } catch (e: Exception) {
                // Graceful
            }
        }

        // Version Check on startup
        viewModelScope.launch {
            try {
                val remoteVer = LiveAlertsRepository.fetchAppVersion()
                if (remoteVer != null && remoteVer.versionCode > com.example.BuildConfig.VERSION_CODE) {
                    _uiState.update { it.copy(appUpdateInfo = remoteVer) }
                } else if (KiezStorageManager.isAdminAuthenticated(app)) {
                    // 2026-11-13: test channel only for the admin phone (version.json "beta")
                    val beta = LiveAlertsRepository.fetchBetaVersion()
                    if (beta != null && beta.versionCode > com.example.BuildConfig.VERSION_CODE) {
                        _uiState.update { it.copy(appUpdateInfo = beta) }
                    }
                }
            } catch (_: Exception) {}
        }

        // Periodic 60s background refresh for live, stories, reporter, and submissions
        viewModelScope.launch {
            while (isActive) {
                delay(120_000L) // 2026-11-25 (owner): was 60 s – D1 read limit
                if (!com.example.util.AppVisible.on) continue // app in the background: no requests
                try {
                    LiveAlertsRepository.fetchLiveAlerts()
                    LiveBerlinFeedRepository.fetchLiveApi()

                    val remoteStories = LiveAlertsRepository.fetchRemoteStories()
                    if (remoteStories.isNotEmpty()) applyRemoteStories(remoteStories)
                    refreshAdminStories()

                    val remoteReports = LiveAlertsRepository.fetchRemoteReporterPosts()
                    if (remoteReports.isNotEmpty()) {
                        val currentRep = _uiState.value.customReports
                        val combinedRep = (remoteReports + currentRep).distinctBy { it.id }
                        _uiState.update { it.copy(customReports = combinedRep) }
                    }

                    val approvedItems = LiveAlertsRepository.fetchSubmissions()
                    if (approvedItems.isNotEmpty()) {
                        val newBiz = mutableListOf<LocalBusiness>()
                        val newEvents = mutableListOf<KiezEvent>()
                        val newJobs = mutableListOf<KiezJob>()
                        for (item in approvedItems) {
                            when (item.optString("type")) {
                                "business" -> newBiz.add(
                                    LocalBusiness(
                                        id = item.optString("id", "biz_${System.currentTimeMillis()}"),
                                        name = item.optString("name", "Unternehmen"),
                                        category = item.optString("category", "Handel"),
                                        rating = 0.0,
                                        reviewsCount = 0,
                                        verified = true, // submitted by the business itself and approved by the admin
                                        kiezName = item.optString("kiezName", item.optString("kiez", "Berlin")),
                                        distance = "0.5 km",
                                        address = item.optString("address", "Berlin"),
                                        imageUrl = item.optString("imageUrl", ""),
                                        phone = item.optString("phone", item.optString("contact", "")),
                                        whatsapp = item.optString("whatsapp", "+4917640556109"),
                                        website = item.optString("website", "https://mykiezberlin.com"),
                                        description = item.optString("description", "")
                                    )
                                )
                                "event" -> newEvents.add(
                                    KiezEvent(
                                        id = item.optString("id", "event_${System.currentTimeMillis()}"),
                                        title = item.optString("title", "Kiez Event"),
                                        dayLabel = item.optString("dateText", item.optString("date", "")),
                                        dateNum = "",
                                        monthLabel = "",
                                        time = item.optString("time", ""),
                                        kiezName = item.optString("kiezName", item.optString("kiez", "Berlin")),
                                        price = item.optString("price", "Kostenlos"),
                                        isFree = true,
                                        category = item.optString("category", "Kultur"),
                                        description = item.optString("description", "")
                                    )
                                )
                                "job" -> newJobs.add(
                                    KiezJob(
                                        id = item.optString("id", "job_${System.currentTimeMillis()}"),
                                        title = item.optString("title", "Kiez Job"),
                                        company = item.optString("company", "Unternehmen"),
                                        kiez = item.optString("kiez", "Berlin"),
                                        jobType = item.optString("jobType", "Vollzeit"),
                                        salary = item.optString("salary", "Nach Vereinbarung"),
                                        description = item.optString("description", ""),
                                        contactWa = item.optString("contact", ""),
                                        contactPhone = item.optString("contactPhone", ""),
                                        contactEmail = item.optString("contactEmail", "")
                                    )
                                )
                            }
                        }
                        _uiState.update {
                            it.copy(
                                customBusinesses = (newBiz + it.customBusinesses).distinctBy { b -> b.id },
                                customEvents = (newEvents + it.customEvents).distinctBy { ev -> ev.id },
                                customJobs = (newJobs + it.customJobs).distinctBy { j -> j.id }
                            )
                        }
                    }
                } catch (_: Exception) {}
            }
        }

        // Periodic 15 min (900s) background refresh for sport data
        viewModelScope.launch {
            while (isActive) {
                delay(900_000L)
                try {
                    LiveBerlinFeedRepository.fetchSportApi()
                } catch (_: Exception) {}
            }
        }
    }

    val uiState: StateFlow<UiState> = _uiState.asStateFlow()

    // 2026-11-27 (owner "UYGULA yenileme 1-4"): pull to refresh / 🔄 button / back after 5 min in the background –
    // loads everything again without closing the app (same steps as the 2-min loop). refreshTick tells boxes that
    // load by themselves (e.g. ClassifiedsBox) to load again.
    private val _isRefreshing = MutableStateFlow(false)
    val isRefreshing: StateFlow<Boolean> = _isRefreshing.asStateFlow()
    private val _refreshTick = MutableStateFlow(0)
    val refreshTick: StateFlow<Int> = _refreshTick.asStateFlow()
    fun refreshAll(showToast: Boolean = false) {
        if (_isRefreshing.value) return
        _isRefreshing.value = true
        viewModelScope.launch {
            try {
                LiveAlertsRepository.fetchLiveAlerts()
                LiveBerlinFeedRepository.fetchLiveApi()
                val remoteStories = LiveAlertsRepository.fetchRemoteStories()
                if (remoteStories.isNotEmpty()) applyRemoteStories(remoteStories)
                refreshAdminStories()
                val remoteReports = LiveAlertsRepository.fetchRemoteReporterPosts()
                if (remoteReports.isNotEmpty()) {
                    val currentRep = _uiState.value.customReports
                    _uiState.update { it.copy(customReports = (remoteReports + currentRep).distinctBy { r -> r.id }) }
                }
                com.example.data.repository.AdsRepository.refresh()
                com.example.data.repository.AdsRepository.refreshPageAds()
            } catch (_: Exception) {
            } finally {
                _refreshTick.value = _refreshTick.value + 1
                com.example.ui.components.RefreshBus.tick.value = com.example.ui.components.RefreshBus.tick.value + 1
                _isRefreshing.value = false
                if (showToast) android.widget.Toast.makeText(getApplication(), if (_uiState.value.language == AppLanguage.TURKISH) "✓ Güncellendi" else "✓ Aktualisiert", android.widget.Toast.LENGTH_SHORT).show()
            }
        }
    }

    fun refreshLiveBulletins() {
        viewModelScope.launch {
            LiveAlertsRepository.fetchLiveAlerts()
        }
    }

    fun selectBulletinFolder(folder: BulletinFolder) {
        _uiState.update { it.copy(activeBulletinFolder = folder) }
    }

    fun setBulletinSearchQuery(query: String) {
        _uiState.update { it.copy(bulletinSearchQuery = query) }
    }

    fun navigateTo(screen: AppScreen) {
        _uiState.update { it.copy(currentScreen = screen) }
    }

    fun setLanguage(language: AppLanguage) {
        KiezStorageManager.saveLanguage(app, language)
        val currentAlerts = LiveAlertsRepository.liveAlerts.value
        val uStories = KiezStorageManager.loadStories(app)
        val iStories = LiveAlertsRepository.generateInstitutionStories(currentAlerts, language)
        val mStories = (remoteStoriesCache + iStories + uStories).distinctBy { it.id }
        _uiState.update { it.copy(language = language, allStories = mStories) }
    }

    fun toggleNotifications(enabled: Boolean) {
        KiezStorageManager.setNotificationsEnabled(app, enabled)
        _uiState.update { it.copy(isNotificationsEnabled = enabled) }
    }

    fun triggerTestNotification() {
        LiveAlertsRepository.cycleNextAlert()
        _uiState.update {
            it.copy(
                activeAlertBanner = LiveAlertsRepository.activeAlertBanner.value,
                isLiveAlertsAvailable = LiveAlertsRepository.isLiveAvailable.value
            )
        }
    }

    fun dismissAlertBanner() {
        LiveAlertsRepository.dismissBanner()
        _uiState.update { it.copy(activeAlertBanner = null) }
    }

    fun toggleDarkMode() {
        _uiState.update { it.copy(isDarkMode = !it.isDarkMode) }
    }

    fun toggleLocationPermission() {
        _uiState.update { it.copy(locationPermissionGranted = !it.locationPermissionGranted) }
    }

    fun openKiezDetail(kiezId: String) {
        _uiState.update { it.copy(selectedKiezId = kiezId, currentScreen = AppScreen.KIEZ_DETAIL) }
    }

    fun setSearchQuery(query: String) {
        _uiState.update { it.copy(searchQuery = query) }
    }

    fun setFoodCuisine(cuisine: String) {
        _uiState.update { it.copy(activeFoodCuisine = cuisine) }
    }

    fun setEventFilter(filter: String) {
        _uiState.update { it.copy(activeEventFilter = filter) }
    }

    fun setBusinessCategory(category: String) {
        _uiState.update { it.copy(activeBusinessCategory = category) }
    }

    fun setBusinessViewMode(mode: String) {
        _uiState.update { it.copy(businessViewMode = mode, isBusinessMapView = (mode == "map")) }
    }

    fun resetFilters() {
        _uiState.update { it.copy(activeBusinessCategory = "Alle", activeKiezFilter = "Alle", searchQuery = "") }
    }

    fun setBusinessMapView(isMap: Boolean) {
        _uiState.update { it.copy(isBusinessMapView = isMap, businessViewMode = if (isMap) "map" else "card") }
    }

    fun setKiezFilter(kiez: String) {
        _uiState.update { it.copy(activeKiezFilter = kiez) }
    }

    fun setKnowledgeCategory(cat: String) {
        _uiState.update { it.copy(activeKnowledgeCategory = cat) }
    }

    fun toggleFavorite(id: String) {
        _uiState.update { state ->
            val newFavorites = state.favoriteIds.toMutableSet()
            if (newFavorites.contains(id)) {
                newFavorites.remove(id)
            } else {
                newFavorites.add(id)
            }
            state.copy(favoriteIds = newFavorites)
        }
    }

    fun setFavoritesTypeFilter(filter: String) {
        _uiState.update { it.copy(activeFavoritesTypeFilter = filter) }
    }

    fun openRedeemDeal(deal: Deal) {
        _uiState.update { it.copy(activeRedeemDeal = deal) }
    }

    fun closeRedeemDeal() {
        _uiState.update { it.copy(activeRedeemDeal = null) }
    }

    // Business Portal
    fun selectPricingPackage(pkg: PricingPackage) {
        _uiState.update { it.copy(selectedPricingPackage = pkg) }
    }

    fun closeBookingDialog() {
        _uiState.update { it.copy(selectedPricingPackage = null, bookingSuccessMessage = null) }
    }

    fun toggleBillingPeriod(isYearly: Boolean) {
        _uiState.update { it.copy(isBillingYearly = isYearly) }
    }

    fun submitBooking(companyName: String, email: String, kiez: String) {
        val selectedPkg = _uiState.value.selectedPricingPackage?.name ?: "B2B Paket"
        _uiState.update {
            it.copy(
                bookingSuccessMessage = "Wird vor der Veröffentlichung geprüft"
            )
        }
        viewModelScope.launch {
            val json = org.json.JSONObject().apply {
                put("company", companyName)
                put("email", email)
                put("phone", "+4917640556109")
                put("packageName", selectedPkg)
                put("kiez", kiez)
                put("notes", "B2B Buchung aus App")
                put("name", companyName)
            }
            LiveAlertsRepository.postSubmission("booking", json)
        }
    }

    // Business Details
    fun openBusinessDetail(business: LocalBusiness) {
        _uiState.update { it.copy(selectedBusiness = business) }
    }

    fun closeBusinessDetail() {
        _uiState.update { it.copy(selectedBusiness = null) }
    }

    fun addCustomBusiness(business: LocalBusiness) {
        _uiState.update { it.copy(customBusinesses = listOf(business) + it.customBusinesses, showAddBusinessDialog = false) }
        viewModelScope.launch {
            val json = org.json.JSONObject().apply {
                put("name", business.name)
                put("kiez", business.kiezName)
                put("category", business.category)
                put("contact", business.phone.ifBlank { business.whatsapp })
                put("description", business.description)
                put("address", business.address)
                put("website", business.website)
            }
            LiveAlertsRepository.postSubmission("business", json)
        }
        android.widget.Toast.makeText(app, "Wird vor der Veröffentlichung geprüft", android.widget.Toast.LENGTH_LONG).show()
    }

    fun openAddBusinessDialog() {
        _uiState.update { it.copy(showAddBusinessDialog = true) }
    }

    fun closeAddBusinessDialog() {
        _uiState.update { it.copy(showAddBusinessDialog = false) }
    }

    // Event submission
    fun openEventSubmitDialog() {
        _uiState.update { it.copy(showEventSubmitDialog = true, eventSubmitSuccessMessage = null) }
    }

    fun closeEventSubmitDialog() {
        _uiState.update { it.copy(showEventSubmitDialog = false, eventSubmitSuccessMessage = null) }
    }

    fun submitNewEvent(
        title: String,
        kiezName: String,
        dayLabel: String,
        time: String,
        price: String,
        category: String,
        desc: String
    ) {
        val newEvent = KiezEvent(
            id = "custom_event_${System.currentTimeMillis()}",
            title = title,
            dayLabel = dayLabel,
            dateNum = "28",
            monthLabel = "OKT",
            time = time,
            kiezName = kiezName,
            price = price.ifBlank { "Kostenlos" },
            isFree = price.contains("kostenlos", ignoreCase = true) || price.contains("frei", ignoreCase = true) || price.isBlank(),
            category = category,
            description = desc,
            imageUrl = "" /* 2026-11-14: no stock photo */,
            locationAddress = "$kiezName, Berlin",
            organizer = "Kiez Community"
        )
        _uiState.update {
            it.copy(
                customEvents = listOf(newEvent) + it.customEvents,
                showEventSubmitDialog = false,
                eventSubmitSuccessMessage = "Wird vor der Veröffentlichung geprüft"
            )
        }
        viewModelScope.launch {
            val json = org.json.JSONObject().apply {
                put("title", title)
                put("kiez", kiezName)
                put("date", "$dayLabel $time")
                put("category", category)
                put("description", desc)
                put("price", price)
            }
            LiveAlertsRepository.postSubmission("event", json)
        }
    }

    // Stories
    /** Opens one story by its server id (admin notification "Story online – teilen"); loads the list first if needed. */
    fun openStoryById(id: String) {
        val found = _uiState.value.allStories.firstOrNull { it.id == id }
        if (found != null) {
            openStory(found)
            return
        }
        viewModelScope.launch {
            val remote = LiveAlertsRepository.fetchRemoteStories()
            if (remote.isNotEmpty()) applyRemoteStories(remote)
            _uiState.value.allStories.firstOrNull { it.id == id }?.let { openStory(it) }
        }
    }

    fun openStory(story: KiezStory, list: List<KiezStory> = emptyList(), index: Int = 0) {
        // If it's an institution story (BVG, S-Bahn, Feuerwehr, Polizei, Bürgeramt, Senat, Kultur),
        // load all 10 authentic reports for this specific institution so user can browse all official incident reports
        if (story.id.startsWith("inst_story_")) {
            val matchingFolder = BulletinFolder.values().firstOrNull { folder ->
                story.id.contains(folder.key, ignoreCase = true) || story.author.contains(folder.key, ignoreCase = true)
            }
            if (matchingFolder != null) {
                val folderStories = LiveAlertsRepository.getFolderStories(matchingFolder, LiveAlertsRepository.liveAlerts.value, _uiState.value.language)
                if (folderStories.isNotEmpty()) {
                    val validIdx = folderStories.indexOfFirst { it.headline == story.headline }.takeIf { it >= 0 } ?: 0
                    _uiState.update {
                        it.copy(
                            activeStory = folderStories[validIdx],
                            activeStoriesList = folderStories,
                            activeStoryIndex = validIdx
                        )
                    }
                    return
                }
            }
        }

        val fullList = if (list.isNotEmpty()) list else listOf(story)
        val validIndex = if (index in fullList.indices) index else fullList.indexOf(story).coerceAtLeast(0)
        _uiState.update {
            it.copy(
                activeStory = story,
                activeStoriesList = fullList,
                activeStoryIndex = validIndex
            )
        }
    }

    fun closeStory() {
        _uiState.update {
            it.copy(
                activeStory = null,
                activeStoriesList = emptyList(),
                activeStoryIndex = 0
            )
        }
    }

    fun openAddStoryDialog() {
        _uiState.update { it.copy(showAddStoryDialog = true) }
        refreshStoryQuota()
    }

    // 2026-11-14 (owner: warn BEFORE the server refuses): stories left today (null = unknown / admin)
    private val _storyQuotaLeft = MutableStateFlow<Int?>(null)
    val storyQuotaLeft: StateFlow<Int?> = _storyQuotaLeft
    fun refreshStoryQuota() {
        if (_uiState.value.isAdminAuthenticated) { _storyQuotaLeft.value = null; return }
        viewModelScope.launch {
            _storyQuotaLeft.value = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
                runCatching {
                    val url = "https://mykiezberlin.com/api/stories?quota=1&device=" + android.net.Uri.encode(storyDeviceId())
                    java.net.URL(url).openConnection().run { connectTimeout = 8000; readTimeout = 8000
                        if (com.example.ui.components.StoryKeyStore.valid()) setRequestProperty("x-story-key", com.example.ui.components.StoryKeyStore.key) // 2026-11-21
                        getInputStream().bufferedReader().use { it.readText() } }
                        .let { org.json.JSONObject(it).optInt("left", -1) }.takeIf { it >= 0 }
                }.getOrNull()
            }
        }
    }

    /** 2026-11-14: the server refused the story – it comes back into the form (nothing typed is lost) with the reason. */
    private fun giveStoryBack(story: KiezStory, feedback: String) {
        _shareDraft.value = ShareDraft(story.headline, story.subtext, story.link, story.mediaUri, story.isVideo, story.kiez)
        _uiState.update { state ->
            val newAll = state.allStories.filterNot { it.id == story.id }
            KiezStorageManager.saveStories(app, newAll)
            state.copy(allStories = newAll, customStories = state.customStories.filterNot { it.id == story.id }, showAddStoryDialog = true, storySubmissionFeedback = feedback)
        }
        refreshStoryQuota()
    }

    fun closeAddStoryDialog() {
        _uiState.update { it.copy(showAddStoryDialog = false) }
    }

    fun clearStoryFeedback() {
        _uiState.update { it.copy(storySubmissionFeedback = null) }
    }

    fun submitStory(
        headline: String,
        subtext: String,
        kiez: String,
        kind: String,
        color: String,
        author: String,
        mediaUri: String? = null,
        isVideo: Boolean = false,
        isCommercial: Boolean = false,
        durationHours: Int = 24,
        pricePaid: Double = 0.0,
        link: String = ""
    ) {
        // 2026-11-13: name/nickname required, and the same text cannot be shared twice.
        val adminNow = _uiState.value.isAdminAuthenticated
        if (!adminNow && !com.example.ui.components.isValidStoryAuthor(author)) {
            _uiState.update { it.copy(storySubmissionFeedback = "AUTHOR") }
            return
        }
        if (!adminNow && _storyQuotaLeft.value == 0) {
            _uiState.update { it.copy(storySubmissionFeedback = "LIMIT") }
            return
        }
        if (!adminNow) {
            val key = storyTextKey(headline, subtext)
            val already = _uiState.value.allStories.any { !it.id.startsWith("story_") && it.status != "rejected" && storyTextKey(it.headline, it.subtext) == key }
            if (already) {
                _uiState.update { it.copy(storySubmissionFeedback = "DUPLICATE") }
                return
            }
        }
        val lowerText = "$headline $subtext $author".lowercase()
        // Moderation filter: Politic, bad words / swearing, 18+ adult content prohibited
        val prohibitedWords = listOf(
            "porno", "sex", "18+", "nackt", "xxx", "erotik",
            "hurensohn", "arschloch", "bastard", "wichser", "scheisse", "fick", "küfür", "piç", "orospu",
            "nazi", "hitler", "afd", "faschist", "terror", "krieg", "propaganda"
        )
        val hasProhibitedContent = prohibitedWords.any { lowerText.contains(it) }

        val persistentMediaUri = mediaUri?.takeIf { it.isNotBlank() }?.let {
            KiezStorageManager.copyMediaToInternalStorage(app, it, isVideo)
        }

        if (hasProhibitedContent) {
            // 2026-11-14 (owner): warn instead of rejecting – the form stays open with the text, the user can correct it
            _uiState.update { it.copy(storySubmissionFeedback = "REJECTED") }
            return
        }
        if (false) {
            val rejectedStory = KiezStory(
                id = "story_${System.currentTimeMillis()}",
                headline = headline,
                subtext = subtext,
                kind = kind,
                headlineColor = color,
                kiez = kiez,
                author = author,
                timeAgo = "gerade eben",
                mediaUri = persistentMediaUri,
                isVideo = isVideo,
                isCommercial = isCommercial,
                durationHours = durationHours,
                pricePaid = pricePaid,
                link = link,
                status = "rejected",
                modNote = "Automatisch abgelehnt: Verstoß gegen Inhaltsregeln (18+/Politik/Beleidigung)"
            )
            _uiState.update {
                val updatedStories = listOf(rejectedStory) + it.allStories
                KiezStorageManager.saveStories(app, updatedStories)
                it.copy(
                    allStories = updatedStories,
                    customStories = listOf(rejectedStory) + it.customStories,
                    showAddStoryDialog = false,
                    storySubmissionFeedback = "REJECTED"
                )
            }
            return
        }

        val validDuration = if (durationHours == 48) 48 else 24
        val isAdminPost = _uiState.value.isAdminAuthenticated
        val newStory = KiezStory(
            id = "story_${System.currentTimeMillis()}",
            headline = headline,
            subtext = subtext,
            kind = kind,
            headlineColor = color,
            kiez = kiez,
            author = author.ifBlank { "Kiez-User" },
            timeAgo = "gerade eben",
            mediaUri = persistentMediaUri,
            isVideo = isVideo,
            isCommercial = isCommercial,
            durationHours = validDuration,
            pricePaid = pricePaid,
            link = link,
            status = if (isAdminPost) "approved" else "pending",
            modNote = if (isAdminPost) "KI: Admin Direktfreigabe" else "⏳ Wartet auf Freigabe / Onay bekliyor",
            createdAtMillis = System.currentTimeMillis()
        )
        _uiState.update {
            val updatedStories = listOf(newStory) + it.allStories
            KiezStorageManager.saveStories(app, updatedStories)
            it.copy(
                allStories = updatedStories,
                customStories = listOf(newStory) + it.customStories,
                showAddStoryDialog = false,
                storySubmissionFeedback = if (isAdminPost) "Veröffentlicht" else null // users: shown when the server answered
            )
        }
        viewModelScope.launch {
            var fileBytes: ByteArray? = null
            var fileName: String? = null
            var mimeType: String? = null
            if (mediaUri != null && mediaUri.isNotBlank()) {
                try {
                    val uri = android.net.Uri.parse(mediaUri)
                    val cr = app.contentResolver
                    mimeType = cr.getType(uri) ?: "image/jpeg"
                    if (mimeType.startsWith("video/")) {
                        // 2026-11-17 (owner): videos are made smaller (720p) before upload, max. 3 minutes
                        val v = com.example.util.VideoShrink.prepare(app, uri)
                        if (v.error != null) { giveStoryBack(newStory, v.error); return@launch }
                        fileBytes = v.bytes
                        mimeType = v.mimeType
                        fileName = "story_${System.currentTimeMillis()}.mp4"
                    } else {
                    val inputStream = cr.openInputStream(uri)
                    fileBytes = inputStream?.readBytes()
                    inputStream?.close()
                    fileName = "story_${System.currentTimeMillis()}.${if (mimeType.contains("png")) "png" else "jpg"}"
                    // 2026-11-14 (storage for thousands of stories): pictures are made smaller before the upload
                    val small = if (mimeType.startsWith("image/")) fileBytes?.let { b -> shrinkStoryImage(b) } else null
                    if (small != null) {
                        fileBytes = small
                        mimeType = "image/jpeg"
                        fileName = "story_${System.currentTimeMillis()}.jpg"
                    }
                    }
                } catch (_: Exception) {}
            }
            val upload = LiveAlertsRepository.postStoryMultipartResult(
                headline = headline,
                subtext = subtext,
                kiez = kiez.ifBlank { "Ganz Berlin" },
                kind = kind,
                durationHours = validDuration,
                fileBytes = fileBytes,
                fileName = fileName,
                mimeType = mimeType,
                author = author.ifBlank { "Kiez-User" },
                device = storyDeviceId(),
                adminToken = if (isAdminPost) KiezStorageManager.getAdminToken(app) else ""
            )
            val serverId = upload.id
            if (serverId != null) com.example.ui.components.StoryExtraDraft.clear() // 2026-11-21: extra pictures were sent
            val tr = _uiState.value.language == com.example.data.model.AppLanguage.TURKISH
            if (upload.code == 429) {
                // 2026-11-14: daily limit (5 per day) or too many in one hour – the story goes back into the form
                giveStoryBack(newStory, if (upload.error == "daily_limit") "LIMIT" else "TOO_MANY")
                return@launch
            }
            if (!isAdminPost && serverId != null) {
                _uiState.update { it.copy(storySubmissionFeedback = if (upload.status == "approved") "Veröffentlicht" else "Wird vor der Veröffentlichung geprüft") }
                refreshStoryQuota()
            }
            if (upload.code == 422) {
                // 2026-11-17 (owner): 18+, insults, hate or gore – refused at once, never published
                giveStoryBack(newStory, "BLOCKED")
                return@launch
            }
            if (upload.code == 409 || upload.code == 400) {
                // Server refused: same picture/text already uploaded (409) or name missing (400) – back into the form
                giveStoryBack(newStory, if (upload.code == 409) "DUPLICATE" else "AUTHOR")
                return@launch
            }
            if (upload.code == 413 || upload.code == 415) {
                giveStoryBack(newStory, "FILE")
                return@launch
            }
            if (serverId == null) {
                // no connection / server error: nothing is lost, the story goes back into the form
                giveStoryBack(newStory, "NETWORK")
                return@launch
            }
            if (isAdminPost) {
                // Admin: approve on the server right away, so every user sees it.
                val ok = LiveAlertsRepository.adminStoryAction(KiezStorageManager.getAdminToken(app), serverId, "approve")
                if (ok) applyStoryMeta(serverId, kind, kiez.ifBlank { "Ganz Berlin" }, link, author)
                if (ok) {
                    _uiState.update { state ->
                        val newAll = state.allStories.filterNot { it.id == newStory.id }
                        KiezStorageManager.saveStories(app, newAll)
                        state.copy(allStories = newAll, customStories = state.customStories.filterNot { it.id == newStory.id })
                    }
                    val remote = LiveAlertsRepository.fetchRemoteStories()
                    if (remote.isNotEmpty()) applyRemoteStories(remote)
                    refreshAdminStories()
                    android.widget.Toast.makeText(app, "Story veröffentlicht – alle sehen sie", android.widget.Toast.LENGTH_LONG).show()
                } else {
                    android.widget.Toast.makeText(app, "Hochgeladen, aber Freigabe fehlgeschlagen – bitte im Admin-Bereich freigeben", android.widget.Toast.LENGTH_LONG).show()
                    refreshAdminStories()
                }
            }
        }
    }

    /** 2026-11-14: random id of this phone (no personal data) – server: daily limit and trusted devices. */
    private fun storyDeviceId(): String {
        val prefs = app.getSharedPreferences("mk_story", android.content.Context.MODE_PRIVATE)
        return prefs.getString("device", null) ?: java.util.UUID.randomUUID().toString().also { prefs.edit().putString("device", it).apply() }
    }

    /** 2026-11-14: max 1280 px, JPEG 82 % (a phone photo of 4–8 MB becomes about 200–400 KB). */
    private fun shrinkStoryImage(bytes: ByteArray): ByteArray? = try {
        val bounds = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
        android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= 1280) sample *= 2
        val raw = android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size, android.graphics.BitmapFactory.Options().apply { inSampleSize = sample })
        if (raw == null) null else {
            val scale = minOf(1f, 1280f / maxOf(raw.width, raw.height))
            val scaled = if (scale < 1f) android.graphics.Bitmap.createScaledBitmap(raw, (raw.width * scale).toInt(), (raw.height * scale).toInt(), true) else raw
            // keep the photo upright (phones store the rotation only in EXIF, which is lost when re-encoding)
            val degrees = runCatching {
                when (android.media.ExifInterface(java.io.ByteArrayInputStream(bytes)).getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION, 1)) {
                    6 -> 90f; 3 -> 180f; 8 -> 270f; else -> 0f
                }
            }.getOrDefault(0f)
            val bmp = if (degrees != 0f) android.graphics.Bitmap.createBitmap(scaled, 0, 0, scaled.width, scaled.height, android.graphics.Matrix().apply { postRotate(degrees) }, true) else scaled
            val out = java.io.ByteArrayOutputStream()
            bmp.compress(android.graphics.Bitmap.CompressFormat.JPEG, 82, out)
            out.toByteArray().takeIf { it.size < bytes.size || mimeTypeIsNotJpeg(bytes) }
        }
    } catch (_: Throwable) { null }

    private fun mimeTypeIsNotJpeg(bytes: ByteArray) = !(bytes.size > 2 && bytes[0] == 0xFF.toByte() && bytes[1] == 0xD8.toByte())

    fun dismissUpdateDialog() {
        _uiState.update { it.copy(appUpdateInfo = null) }
    }

    // Admin Actions (Freigeben, Ablehnen, Löschen, Verlängern, Bearbeiten)
    fun setAdminAuthenticated(auth: Boolean) {
        KiezStorageManager.setAdminAuthenticated(app, auth)
        if (!auth) {
            // End the server session and forget the token on this phone.
            val old = KiezStorageManager.getAdminToken(app)
            if (old.length >= 32) viewModelScope.launch { com.example.data.repository.AdminAuthClient.call("logout", old) }
            KiezStorageManager.setAdminToken(app, "")
        }
        _uiState.update { it.copy(isAdminAuthenticated = auth) }
        if (auth) refreshAdminStories(showError = true)
        com.example.data.repository.AdminStoryWatchService.sync(app)
    }

    /** On start: an old test password or an ended session no longer opens the admin area (since v1.15). */
    fun verifyAdminSession() {
        if (!_uiState.value.isAdminAuthenticated) return
        viewModelScope.launch {
            val r = com.example.data.repository.AdminAuthClient.call("me", KiezStorageManager.getAdminToken(app))
            if (!r.ok && r.error != "offline") {
                KiezStorageManager.setAdminAuthenticated(app, false)
                KiezStorageManager.setAdminToken(app, "")
                _uiState.update { it.copy(isAdminAuthenticated = false) }
            }
            com.example.data.repository.AdminStoryWatchService.sync(app)
        }
    }

    fun setAdminStoriesTab(tab: String) {
        _uiState.update { it.copy(adminStoriesTab = tab) }
    }

    fun approveStory(storyId: String, durationHours: Int? = null) {
        val oldHours = _uiState.value.allStories.firstOrNull { it.id == storyId }?.durationHours
        if (isServerStory(storyId)) {
            viewModelScope.launch {
                val token = KiezStorageManager.getAdminToken(app)
                val ok = LiveAlertsRepository.adminStoryAction(token, storyId, "approve")
                val diff = (durationHours ?: 0) - (oldHours ?: 0)
                if (ok && durationHours != null && oldHours != null && diff > 0) {
                    LiveAlertsRepository.adminStoryAction(token, storyId, "extend", mapOf("hours" to diff))
                }
                if (!ok) {
                    android.widget.Toast.makeText(app, "Server hat die Freigabe nicht übernommen", android.widget.Toast.LENGTH_LONG).show()
                }
                val remote = LiveAlertsRepository.fetchRemoteStories()
                if (remote.isNotEmpty()) applyRemoteStories(remote)
                refreshAdminStories()
            }
        }
        _uiState.update { state ->
            val updateFn = { story: KiezStory ->
                if (story.id == storyId) {
                    story.copy(
                        status = "approved",
                        durationHours = durationHours ?: story.durationHours,
                        modNote = "Admin: Freigegeben"
                    )
                } else story
            }
            val newAll = state.allStories.map(updateFn)
            KiezStorageManager.saveStories(app, newAll)
            state.copy(
                allStories = newAll,
                customStories = state.customStories.map(updateFn)
            )
        }
    }

    fun rejectStory(storyId: String, reason: String = "Von Admin abgelehnt") {
        syncStoryActionToServer(storyId, "reject")
        _uiState.update { state ->
            val updateFn = { story: KiezStory ->
                if (story.id == storyId) {
                    story.copy(status = "rejected", modNote = reason)
                } else story
            }
            val newAll = state.allStories.map(updateFn)
            KiezStorageManager.saveStories(app, newAll)
            state.copy(
                allStories = newAll,
                customStories = state.customStories.map(updateFn)
            )
        }
    }

    fun extendStory(storyId: String, additionalHours: Int) {
        syncStoryActionToServer(storyId, "extend", mapOf("hours" to additionalHours))
        _uiState.update { state ->
            val updateFn = { story: KiezStory ->
                if (story.id == storyId) {
                    story.copy(
                        durationHours = story.durationHours + additionalHours,
                        modNote = "Admin: +$additionalHours Std. verlängert"
                    )
                } else story
            }
            val newAll = state.allStories.map(updateFn)
            KiezStorageManager.saveStories(app, newAll)
            state.copy(
                allStories = newAll,
                customStories = state.customStories.map(updateFn)
            )
        }
    }

    fun deleteStory(storyId: String) {
        syncStoryActionToServer(storyId, "delete")
        _uiState.update { state ->
            val newAll = state.allStories.filterNot { it.id == storyId }
            KiezStorageManager.saveStories(app, newAll)
            state.copy(
                allStories = newAll,
                customStories = state.customStories.filterNot { it.id == storyId }
            )
        }
    }

    fun updateStoryHeadline(storyId: String, newHeadline: String, newSubtext: String) {
        syncStoryActionToServer(storyId, "edit", mapOf("headline" to newHeadline, "subtext" to newSubtext))
        _uiState.update { state ->
            val updateFn = { story: KiezStory ->
                if (story.id == storyId) {
                    story.copy(headline = newHeadline, subtext = newSubtext)
                } else story
            }
            val newAll = state.allStories.map(updateFn)
            KiezStorageManager.saveStories(app, newAll)
            state.copy(
                allStories = newAll,
                customStories = state.customStories.map(updateFn)
            )
        }
    }

    fun addAdminStory(
        headline: String,
        subtext: String,
        kiez: String,
        kind: String,
        color: String,
        author: String,
        mediaUri: String? = null,
        isVideo: Boolean = false,
        durationHours: Int = 48
    ) {
        val persistentMediaUri = mediaUri?.takeIf { it.isNotBlank() }?.let {
            KiezStorageManager.copyMediaToInternalStorage(app, it, isVideo)
        }

        val adminStory = KiezStory(
            id = "story_admin_${System.currentTimeMillis()}",
            headline = headline,
            subtext = subtext,
            kind = kind,
            headlineColor = color,
            kiez = kiez,
            author = author.ifBlank { "Admin" },
            timeAgo = "gerade eben",
            mediaUri = persistentMediaUri,
            isVideo = isVideo,
            durationHours = durationHours,
            status = "approved",
            modNote = "KI: Admin Direktfreigabe",
            createdAtMillis = System.currentTimeMillis()
        )
        _uiState.update {
            val newAll = listOf(adminStory) + it.allStories
            KiezStorageManager.saveStories(app, newAll)
            it.copy(
                allStories = newAll,
                customStories = listOf(adminStory) + it.customStories
            )
        }
        viewModelScope.launch {
            LiveAlertsRepository.postRemoteStory(adminStory)
        }
        // Upload to the server and approve right away, so every user sees the admin story.
        viewModelScope.launch {
            var fileBytes: ByteArray? = null
            var fileName: String? = null
            var mimeType: String? = null
            if (!mediaUri.isNullOrBlank()) {
                try {
                    val uri = android.net.Uri.parse(mediaUri)
                    mimeType = app.contentResolver.getType(uri) ?: if (isVideo) "video/mp4" else "image/jpeg"
                    fileBytes = if (mimeType.startsWith("video/")) {
                        // 2026-11-17 (owner): admin videos are made smaller (720p) too
                        val v = com.example.util.VideoShrink.prepare(app, uri)
                        if (v.error != null) _uiState.update { it.copy(storySubmissionFeedback = v.error) }
                        v.bytes
                    } else app.contentResolver.openInputStream(uri)?.use { it.readBytes() }
                    val ext = when {
                        mimeType.contains("png") -> "png"
                        mimeType.contains("webp") -> "webp"
                        mimeType.startsWith("video") -> "mp4"
                        else -> "jpg"
                    }
                    fileName = "story_${System.currentTimeMillis()}.$ext"
                } catch (_: Exception) {}
            }
            val serverId = LiveAlertsRepository.postStoryMultipartForId(
                headline = headline,
                subtext = subtext,
                kiez = kiez.ifBlank { "Ganz Berlin" },
                kind = kind,
                durationHours = if (durationHours >= 48) 48 else 24,
                fileBytes = fileBytes,
                fileName = fileName,
                mimeType = mimeType,
                author = author.ifBlank { "Admin" }
            )
            val token = KiezStorageManager.getAdminToken(app)
            val ok = serverId != null && LiveAlertsRepository.adminStoryAction(token, serverId, "approve")
            if (ok && serverId != null && durationHours > 48) {
                LiveAlertsRepository.adminStoryAction(token, serverId, "extend", mapOf("hours" to durationHours - 48))
            }
            val adminLink = nextAdminStoryLink
            nextAdminStoryLink = ""
            if (ok && serverId != null) applyStoryMeta(serverId, kind, kiez.ifBlank { "Ganz Berlin" }, adminLink, author.ifBlank { "Admin" })
            if (ok && serverId != null) {
                // Server copy replaces the local-only copy.
                _uiState.update { state ->
                    val newAll = state.allStories.filterNot { it.id == adminStory.id }
                    KiezStorageManager.saveStories(app, newAll)
                    state.copy(allStories = newAll, customStories = state.customStories.filterNot { it.id == adminStory.id })
                }
                val remote = LiveAlertsRepository.fetchRemoteStories()
                if (remote.isNotEmpty()) applyRemoteStories(remote)
                refreshAdminStories()
            } else {
                android.widget.Toast.makeText(app, "Story nur lokal gespeichert – Server-Upload fehlgeschlagen", android.widget.Toast.LENGTH_LONG).show()
            }
        }
    }

    // Jobs
    fun addJob(
        title: String,
        company: String,
        kiez: String,
        type: String,
        salary: String,
        contactWa: String,
        desc: String
    ) {
        val newJob = KiezJob(
            id = "job_${System.currentTimeMillis()}",
            title = title,
            company = company,
            kiez = kiez,
            jobType = type,
            salary = salary.ifBlank { "Nach Vereinbarung" },
            description = desc,
            contactWa = contactWa.ifBlank { "+4917640556109" },
            contactPhone = "+49 30 123456"
        )
        _uiState.update {
            it.copy(customJobs = listOf(newJob) + it.customJobs)
        }
        viewModelScope.launch {
            val json = org.json.JSONObject().apply {
                put("title", title)
                put("company", company)
                put("kiez", kiez)
                put("contact", contactWa.ifBlank { "+4917640556109" })
                put("description", desc)
                put("salary", salary)
                put("jobType", type)
            }
            LiveAlertsRepository.postSubmission("job", json)
        }
        android.widget.Toast.makeText(app, "Wird vor der Veröffentlichung geprüft", android.widget.Toast.LENGTH_LONG).show()
    }

    // Reporter
    fun submitReporterPost(
        title: String,
        kiez: String,
        category: String,
        desc: String,
        author: String
    ) {
        val post = KiezReporterPost(
            id = "rep_${System.currentTimeMillis()}",
            title = title,
            description = desc,
            kiez = kiez,
            category = category,
            author = author.ifBlank { "Berliner Nachbar" },
            timeAgo = "Gerade eben",
            upvotes = 1,
            comments = emptyList()
        )
        val updated = listOf(post) + _uiState.value.customReports
        _uiState.update {
            it.copy(customReports = updated)
        }
        KiezStorageManager.saveCustomReports(app, updated)
        viewModelScope.launch {
            LiveAlertsRepository.postRemoteReporterPost(post)
        }
    }

    fun addReporterComment(postId: String, author: String, text: String) {
        if (text.isBlank()) return
        val comment = KiezReporterComment(
            id = "comm_${System.currentTimeMillis()}",
            author = if (author.isBlank()) "Berliner Nachbar" else author.trim(),
            text = text.trim()
        )
        // The reporter screen already stored this comment; only read the list (storing again made duplicates).
        val updatedComments = KiezStorageManager.loadCommentsForPost(app, postId).ifEmpty { listOf(comment) }

        val updatedCustom = _uiState.value.customReports.map { post ->
            if (post.id == postId) {
                post.copy(comments = updatedComments)
            } else {
                post
            }
        }
        _uiState.update {
            it.copy(customReports = updatedCustom)
        }
        KiezStorageManager.saveCustomReports(app, updatedCustom)
        viewModelScope.launch {
            LiveAlertsRepository.postReporterComment(postId, text.trim(), author.ifBlank { "Berliner Nachbar" })
        }
    }

    // Quiz Functions
    fun answerQuizOption(optionIndex: Int) {
        if (_uiState.value.quizIsAnswerChecked) return
        val currentQ = SampleData.quizQuestions.getOrNull(_uiState.value.quizCurrentIndex) ?: return
        val isCorrect = optionIndex == currentQ.correctIndex
        _uiState.update {
            it.copy(
                quizSelectedOption = optionIndex,
                quizIsAnswerChecked = true,
                quizScore = if (isCorrect) it.quizScore + 1 else it.quizScore
            )
        }
    }

    fun nextQuizQuestion() {
        val nextIdx = _uiState.value.quizCurrentIndex + 1
        if (nextIdx < SampleData.quizQuestions.size) {
            _uiState.update {
                it.copy(
                    quizCurrentIndex = nextIdx,
                    quizSelectedOption = null,
                    quizIsAnswerChecked = false
                )
            }
        } else {
            _uiState.update { it.copy(quizFinished = true) }
        }
    }

    fun restartQuiz() {
        _uiState.update {
            it.copy(
                quizCurrentIndex = 0,
                quizSelectedOption = null,
                quizIsAnswerChecked = false,
                quizScore = 0,
                quizFinished = false
            )
        }
    }
}

/** 2026-11-13: same rule as storyTextKey on the server (case, spaces and punctuation ignored). */
fun storyTextKey(headline: String, subtext: String): String =
    "$headline|$subtext".lowercase().filter { it.isLetterOrDigit() || it == '|' }
