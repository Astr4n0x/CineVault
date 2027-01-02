package com.cinevault.tv.ui

import android.app.Application
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.cinevault.tv.CineVaultApp
import com.cinevault.tv.data.AnimeAudio
import com.cinevault.tv.data.AnimeDetail
import com.cinevault.tv.data.AnimeItem
import com.cinevault.tv.data.AnimeRepository
import com.cinevault.tv.data.EpisodeInfo
import com.cinevault.tv.data.GenreOption
import com.cinevault.tv.data.MediaDetail
import com.cinevault.tv.data.MediaItem
import com.cinevault.tv.data.MediaType
import com.cinevault.tv.data.Servers
import com.cinevault.tv.data.SupabaseRepository
import com.cinevault.tv.data.TmdbRepository
import com.cinevault.tv.data.UserSession
import com.cinevault.tv.data.WatchHistoryEntry
import com.cinevault.tv.data.WatchlistEntry
import kotlinx.coroutines.async
import kotlinx.coroutines.launch

data class HomeUiState(
    val loading: Boolean = true,
    val error: String? = null,
    val trending: List<MediaItem> = emptyList(),
    val popularMovies: List<MediaItem> = emptyList(),
    val topSeries: List<MediaItem> = emptyList(),
    val trendingAnime: List<MediaItem> = emptyList(),
    val history: List<WatchHistoryEntry> = emptyList(),
    val watchlist: List<WatchlistEntry> = emptyList(),
)

data class BrowseUiState(
    val loading: Boolean = false,
    val error: String? = null,
    val items: List<MediaItem> = emptyList(),
    val page: Int = 1,
    val selectedGenreId: Int = 0,
)

data class DetailUiState(
    val loading: Boolean = true,
    val error: String? = null,
    val mediaDetail: MediaDetail? = null,
    val animeDetail: AnimeDetail? = null,
    val episodes: List<EpisodeInfo> = emptyList(),
    val selectedSeason: Int = 1,
    val isInWatchlist: Boolean = false,
)

class CineVaultViewModel(application: Application) : AndroidViewModel(application) {
    private val httpClient = (application as CineVaultApp).httpClient
    val tmdb = TmdbRepository(httpClient)
    val anime = AnimeRepository(httpClient)
    val supabase = SupabaseRepository(application, httpClient)

    var homeState by mutableStateOf(HomeUiState())
        private set

    var moviesBrowse by mutableStateOf(BrowseUiState())
        private set

    var seriesBrowse by mutableStateOf(BrowseUiState())
        private set

    var animeBrowse by mutableStateOf(BrowseUiState())
        private set

    var searchQuery by mutableStateOf("")
    var searchResults by mutableStateOf<List<MediaItem>>(emptyList())
        private set
    var searchLoading by mutableStateOf(false)
        private set

    var detailState by mutableStateOf(DetailUiState())
        private set

    var session by mutableStateOf(supabase.getSavedSession())
        private set
    var preferredServerId by mutableStateOf(supabase.getPreferredServerId())
        private set
    var adShieldEnabled by mutableStateOf(supabase.isAdShieldEnabled())
        private set
    var authBusy by mutableStateOf(false)
        private set
    var authMessage by mutableStateOf<String?>(null)
        private set

    init {
        loadHome()
    }

    fun loadHome() {
        viewModelScope.launch {
            homeState = homeState.copy(loading = true, error = null)
            runCatching {
                val trendingDef = async { tmdb.fetchTrending(1) }
                val moviesDef = async { tmdb.fetchPopular(MediaType.MOVIE, 1) }
                val seriesDef = async { tmdb.fetchTopRated(MediaType.TV, 1) }
                val animeDef = async { runCatching { anime.fetchTrending(1).map { it.toMediaItem() } }.getOrDefault(emptyList()) }
                val historyDef = async { supabase.fetchWatchHistory() }
                val watchlistDef = async { supabase.fetchWatchlist() }
                HomeUiState(
                    loading = false,
                    trending = trendingDef.await(),
                    popularMovies = moviesDef.await(),
                    topSeries = seriesDef.await(),
                    trendingAnime = animeDef.await(),
                    history = historyDef.await(),
                    watchlist = watchlistDef.await(),
                )
            }.onSuccess {
                homeState = it
            }.onFailure { err ->
                homeState = homeState.copy(loading = false, error = err.message ?: "Failed to load catalog")
            }
        }
    }

    fun refreshUserLists() {
        viewModelScope.launch {
            val h = supabase.fetchWatchHistory()
            val w = supabase.fetchWatchlist()
            homeState = homeState.copy(history = h, watchlist = w)
        }
    }

    fun loadBrowse(type: MediaType, page: Int = 1, genreId: Int = 0) {
        viewModelScope.launch {
            when (type) {
                MediaType.MOVIE -> moviesBrowse = moviesBrowse.copy(loading = true, error = null, page = page, selectedGenreId = genreId)
                MediaType.TV -> seriesBrowse = seriesBrowse.copy(loading = true, error = null, page = page, selectedGenreId = genreId)
                MediaType.ANIME -> animeBrowse = animeBrowse.copy(loading = true, error = null, page = page)
            }
            runCatching {
                when (type) {
                    MediaType.MOVIE -> tmdb.fetchPopular(MediaType.MOVIE, page, genreId)
                    MediaType.TV -> tmdb.fetchPopular(MediaType.TV, page, genreId)
                    MediaType.ANIME -> anime.fetchPopular(page).map { it.toMediaItem() }
                }
            }.onSuccess { list ->
                when (type) {
                    MediaType.MOVIE -> moviesBrowse = moviesBrowse.copy(loading = false, items = list)
                    MediaType.TV -> seriesBrowse = seriesBrowse.copy(loading = false, items = list)
                    MediaType.ANIME -> animeBrowse = animeBrowse.copy(loading = false, items = list)
                }
            }.onFailure { err ->
                val msg = err.message ?: "Load failed"
                when (type) {
                    MediaType.MOVIE -> moviesBrowse = moviesBrowse.copy(loading = false, error = msg)
                    MediaType.TV -> seriesBrowse = seriesBrowse.copy(loading = false, error = msg)
                    MediaType.ANIME -> animeBrowse = animeBrowse.copy(loading = false, error = msg)
                }
            }
        }
    }

    fun genresFor(type: MediaType): List<GenreOption> = when (type) {
        MediaType.MOVIE -> tmdb.movieGenres
        MediaType.TV -> tmdb.tvGenres
        MediaType.ANIME -> emptyList()
    }

    fun runSearch(query: String) {
        searchQuery = query
        if (query.isBlank()) {
            searchResults = emptyList()
            return
        }
        viewModelScope.launch {
            searchLoading = true
            runCatching {
                val tmdbDef = async { runCatching { tmdb.search(query, 1) }.getOrDefault(emptyList()) }
                val animeDef = async { runCatching { anime.search(query, 1).map { it.toMediaItem() } }.getOrDefault(emptyList()) }
                tmdbDef.await() + animeDef.await()
            }.onSuccess {
                searchResults = it
                searchLoading = false
            }.onFailure {
                searchLoading = false
            }
        }
    }

    fun loadDetail(item: MediaItem) {
        val key = "${item.mediaType.wire}:${item.id}"
        val inList = homeState.watchlist.any { it.mediaKey == key }
        detailState = DetailUiState(loading = true, isInWatchlist = inList)

        viewModelScope.launch {
            runCatching {
                if (item.mediaType == MediaType.ANIME) {
                    val ad = anime.fetchDetail(item.id)
                    DetailUiState(loading = false, animeDetail = ad, isInWatchlist = inList)
                } else {
                    val md = tmdb.fetchDetail(item.mediaType, item.id)
                    val firstSeason = md.seasons.firstOrNull()?.seasonNumber ?: 1
                    val eps = if (item.mediaType == MediaType.TV) {
                        runCatching { tmdb.fetchSeasonEpisodes(item.id, firstSeason) }.getOrDefault(emptyList())
                    } else {
                        emptyList()
                    }
                    DetailUiState(
                        loading = false,
                        mediaDetail = md,
                        episodes = eps,
                        selectedSeason = firstSeason,
                        isInWatchlist = inList,
                    )
                }
            }.onSuccess {
                detailState = it
            }.onFailure { err ->
                detailState = DetailUiState(loading = false, error = err.message ?: "Failed to load details", isInWatchlist = inList)
            }
        }
    }

    fun selectSeason(tvId: Long, seasonNumber: Int) {
        detailState = detailState.copy(selectedSeason = seasonNumber)
        viewModelScope.launch {
            val eps = runCatching { tmdb.fetchSeasonEpisodes(tvId, seasonNumber) }.getOrDefault(emptyList())
            detailState = detailState.copy(episodes = eps)
        }
    }

    fun toggleWatchlist(item: MediaItem) {
        viewModelScope.launch {
            val entry = WatchlistEntry(
                mediaKey = "${item.mediaType.wire}:${item.id}",
                mediaId = item.id,
                mediaType = item.mediaType.wire,
                title = item.title,
                poster = item.poster,
                backdrop = item.backdrop,
                rating = item.rating,
                year = item.year,
            )
            val added = supabase.toggleWatchlist(entry)
            detailState = detailState.copy(isInWatchlist = added)
            refreshUserLists()
        }
    }

    fun recordPlayback(
        item: MediaItem,
        season: Int? = null,
        episode: Int? = null,
        audio: AnimeAudio? = null,
    ) {
        viewModelScope.launch {
            supabase.recordWatchHistory(
                WatchHistoryEntry(
                    mediaKey = "${item.mediaType.wire}:${item.id}",
                    mediaId = item.id,
                    mediaType = item.mediaType.wire,
                    title = item.title,
                    poster = item.poster,
                    backdrop = item.backdrop,
                    rating = item.rating,
                    year = item.year,
                    season = season,
                    episode = episode,
                    audio = audio?.wire,
                ),
            )
            refreshUserLists()
        }
    }

    fun setPreferredServer(serverId: String) {
        if (Servers.all.any { it.id == serverId }) {
            preferredServerId = serverId
            supabase.setPreferredServerId(serverId)
        }
    }

    fun setAdShield(enabled: Boolean) {
        adShieldEnabled = enabled
        supabase.setAdShieldEnabled(enabled)
    }

    fun signIn(email: String, password: String) {
        viewModelScope.launch {
            authBusy = true
            authMessage = null
            runCatching { supabase.signIn(email, password) }
                .onSuccess {
                    session = it
                    authBusy = false
                    authMessage = "Signed in as ${it.email}"
                    refreshUserLists()
                }
                .onFailure {
                    authBusy = false
                    authMessage = it.message ?: "Sign in failed"
                }
        }
    }

    fun signUp(email: String, password: String) {
        viewModelScope.launch {
            authBusy = true
            authMessage = null
            runCatching { supabase.signUp(email, password) }
                .onSuccess { created ->
                    authBusy = false
                    if (created != null) {
                        session = created
                        authMessage = "Account created and signed in"
                        refreshUserLists()
                    } else {
                        authMessage = "Check your email to confirm your account."
                    }
                }
                .onFailure {
                    authBusy = false
                    authMessage = it.message ?: "Sign up failed"
                }
        }
    }

    fun signOut() {
        supabase.signOut()
        session = null
        authMessage = "Signed out"
        refreshUserLists()
    }

    private fun AnimeItem.toMediaItem(): MediaItem = MediaItem(
        id = id,
        mediaType = MediaType.ANIME,
        title = title,
        overview = overview,
        poster = poster,
        backdrop = banner,
        rating = rating ?: 0.0,
        year = year,
    )
}
