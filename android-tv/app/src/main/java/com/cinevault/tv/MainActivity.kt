package com.cinevault.tv

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import com.cinevault.tv.data.AnimeAudio
import com.cinevault.tv.data.MediaItem
import com.cinevault.tv.data.MediaType
import com.cinevault.tv.player.TvPlayerActivity
import com.cinevault.tv.ui.CineVaultColors
import com.cinevault.tv.ui.CineVaultTvTheme
import com.cinevault.tv.ui.CineVaultViewModel
import com.cinevault.tv.ui.TvDestination
import com.cinevault.tv.ui.TvNavRail
import com.cinevault.tv.ui.screens.AccountScreen
import com.cinevault.tv.ui.screens.BrowseScreen
import com.cinevault.tv.ui.screens.DetailScreen
import com.cinevault.tv.ui.screens.HomeScreen
import com.cinevault.tv.ui.screens.SearchScreen
import com.cinevault.tv.ui.screens.WatchlistScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            CineVaultTvTheme {
                val vm: CineVaultViewModel = viewModel()
                var destination by remember { mutableStateOf(TvDestination.HOME) }
                var selectedDetail by remember { mutableStateOf<MediaItem?>(null) }

                BackHandler(enabled = selectedDetail != null) {
                    selectedDetail = null
                }

                fun openDetail(item: MediaItem) {
                    selectedDetail = item
                    vm.loadDetail(item)
                }

                fun launchPlayer(
                    item: MediaItem,
                    season: Int = 1,
                    episode: Int = 1,
                    audio: AnimeAudio = AnimeAudio.SUB,
                ) {
                    vm.recordPlayback(
                        item = item,
                        season = if (item.mediaType == MediaType.MOVIE) null else season,
                        episode = if (item.mediaType == MediaType.MOVIE) null else episode,
                        audio = if (item.mediaType == MediaType.ANIME) audio else null,
                    )
                    val intent = Intent(this, TvPlayerActivity::class.java).apply {
                        putExtra(TvPlayerActivity.EXTRA_MEDIA_ID, item.id)
                        putExtra(TvPlayerActivity.EXTRA_MEDIA_TYPE, item.mediaType.wire)
                        putExtra(TvPlayerActivity.EXTRA_TITLE, item.title)
                        putExtra(TvPlayerActivity.EXTRA_SEASON, season)
                        putExtra(TvPlayerActivity.EXTRA_EPISODE, episode)
                        putExtra(TvPlayerActivity.EXTRA_AUDIO, audio.wire)
                        putExtra(TvPlayerActivity.EXTRA_ANI_ID, vm.detailState.animeDetail?.item?.aniId ?: item.id)
                        putExtra(TvPlayerActivity.EXTRA_MAL_ID, vm.detailState.animeDetail?.item?.malId ?: -1L)
                    }
                    startActivity(intent)
                }

                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(CineVaultColors.Background),
                ) {
                    val activeDetail = selectedDetail
                    if (activeDetail != null) {
                        DetailScreen(
                            item = activeDetail,
                            state = vm.detailState,
                            onBack = { selectedDetail = null },
                            onToggleWatchlist = { vm.toggleWatchlist(activeDetail) },
                            onSelectSeason = { season -> vm.selectSeason(activeDetail.id, season) },
                            onPlay = { season, episode, audio ->
                                launchPlayer(activeDetail, season, episode, audio)
                            },
                            onOpenRelated = ::openDetail,
                        )
                    } else {
                        Row(modifier = Modifier.fillMaxSize()) {
                            TvNavRail(
                                selected = destination,
                                onSelect = { destination = it },
                            )
                            Box(modifier = Modifier.weight(1f).fillMaxSize()) {
                                when (destination) {
                                    TvDestination.HOME -> HomeScreen(
                                        state = vm.homeState,
                                        onRetry = vm::loadHome,
                                        onOpenDetail = ::openDetail,
                                        onPlayItem = { launchPlayer(it) },
                                    )
                                    TvDestination.MOVIES -> BrowseScreen(
                                        title = "Movies",
                                        mediaType = MediaType.MOVIE,
                                        state = vm.moviesBrowse,
                                        genres = vm.genresFor(MediaType.MOVIE),
                                        onLoadPage = { page, genre -> vm.loadBrowse(MediaType.MOVIE, page, genre) },
                                        onOpenDetail = ::openDetail,
                                    )
                                    TvDestination.SERIES -> BrowseScreen(
                                        title = "TV Series",
                                        mediaType = MediaType.TV,
                                        state = vm.seriesBrowse,
                                        genres = vm.genresFor(MediaType.TV),
                                        onLoadPage = { page, genre -> vm.loadBrowse(MediaType.TV, page, genre) },
                                        onOpenDetail = ::openDetail,
                                    )
                                    TvDestination.ANIME -> BrowseScreen(
                                        title = "Anime",
                                        mediaType = MediaType.ANIME,
                                        state = vm.animeBrowse,
                                        genres = emptyList(),
                                        onLoadPage = { page, _ -> vm.loadBrowse(MediaType.ANIME, page, 0) },
                                        onOpenDetail = ::openDetail,
                                    )
                                    TvDestination.SEARCH -> SearchScreen(
                                        query = vm.searchQuery,
                                        loading = vm.searchLoading,
                                        results = vm.searchResults,
                                        onQueryChange = { vm.searchQuery = it },
                                        onSearch = vm::runSearch,
                                        onOpenDetail = ::openDetail,
                                    )
                                    TvDestination.WATCHLIST -> WatchlistScreen(
                                        watchlist = vm.homeState.watchlist,
                                        onOpenDetail = ::openDetail,
                                    )
                                    TvDestination.ACCOUNT -> AccountScreen(
                                        session = vm.session,
                                        preferredServerId = vm.preferredServerId,
                                        adShieldEnabled = vm.adShieldEnabled,
                                        authBusy = vm.authBusy,
                                        authMessage = vm.authMessage,
                                        onSelectServer = vm::setPreferredServer,
                                        onToggleAdShield = vm::setAdShield,
                                        onSignIn = vm::signIn,
                                        onSignUp = vm::signUp,
                                        onSignOut = vm::signOut,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
