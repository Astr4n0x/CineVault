package com.cinevault.tv.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.tv.material3.Button
import androidx.tv.material3.Text
import com.cinevault.tv.data.MediaItem
import com.cinevault.tv.data.MediaType
import com.cinevault.tv.ui.CineVaultColors
import com.cinevault.tv.ui.HomeUiState
import com.cinevault.tv.ui.TvHeroBanner
import com.cinevault.tv.ui.TvMediaRow

@Composable
fun HomeScreen(
    state: HomeUiState,
    onRetry: () -> Unit,
    onOpenDetail: (MediaItem) -> Unit,
    onPlayItem: (MediaItem) -> Unit,
) {
    if (state.loading && state.trending.isEmpty()) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = CineVaultColors.Primary)
        }
        return
    }

    if (state.error != null && state.trending.isEmpty()) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Text(
                    text = state.error,
                    color = CineVaultColors.TextSecondary,
                    fontSize = 16.sp,
                )
                Button(onClick = onRetry) {
                    Text("Retry", fontWeight = FontWeight.Bold)
                }
            }
        }
        return
    }

    val hero = state.trending.firstOrNull() ?: state.popularMovies.firstOrNull()
    val continueWatching = state.history.map { h ->
        MediaItem(
            id = h.mediaId,
            mediaType = MediaType.fromWire(h.mediaType),
            title = h.title,
            poster = h.poster,
            backdrop = h.backdrop,
            rating = h.rating,
            year = h.year,
        )
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(top = 16.dp, bottom = 40.dp),
        verticalArrangement = Arrangement.spacedBy(26.dp),
    ) {
        if (hero != null) {
            item(key = "hero") {
                TvHeroBanner(
                    item = hero,
                    onPlay = { onPlayItem(hero) },
                    onDetails = { onOpenDetail(hero) },
                )
            }
        }

        if (continueWatching.isNotEmpty()) {
            item(key = "continue") {
                TvMediaRow(
                    title = "Continue Watching",
                    items = continueWatching,
                    onItemClick = onOpenDetail,
                )
            }
        }

        item(key = "trending") {
            TvMediaRow(
                title = "Trending Now",
                items = state.trending.drop(1),
                onItemClick = onOpenDetail,
            )
        }

        item(key = "movies") {
            TvMediaRow(
                title = "Popular Movies",
                items = state.popularMovies,
                onItemClick = onOpenDetail,
            )
        }

        item(key = "series") {
            TvMediaRow(
                title = "Top Rated Series",
                items = state.topSeries,
                onItemClick = onOpenDetail,
            )
        }

        if (state.trendingAnime.isNotEmpty()) {
            item(key = "anime") {
                TvMediaRow(
                    title = "Trending Anime",
                    items = state.trendingAnime,
                    onItemClick = onOpenDetail,
                )
            }
        }
    }
}
