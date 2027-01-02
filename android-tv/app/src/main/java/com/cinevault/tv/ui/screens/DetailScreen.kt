package com.cinevault.tv.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Bookmark
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.tv.material3.Border
import androidx.tv.material3.Button
import androidx.tv.material3.ButtonDefaults
import androidx.tv.material3.Card
import androidx.tv.material3.CardDefaults
import androidx.tv.material3.Icon
import androidx.tv.material3.OutlinedButton
import androidx.tv.material3.Text
import coil.compose.AsyncImage
import com.cinevault.tv.data.AnimeAudio
import com.cinevault.tv.data.MediaItem
import com.cinevault.tv.data.MediaType
import com.cinevault.tv.ui.BadgePill
import com.cinevault.tv.ui.CineVaultColors
import com.cinevault.tv.ui.DetailUiState
import com.cinevault.tv.ui.TvMediaRow

@Composable
fun DetailScreen(
    item: MediaItem,
    state: DetailUiState,
    onBack: () -> Unit,
    onToggleWatchlist: () -> Unit,
    onSelectSeason: (Int) -> Unit,
    onPlay: (season: Int, episode: Int, audio: AnimeAudio) -> Unit,
    onOpenRelated: (MediaItem) -> Unit,
) {
    var selectedAudio by remember { mutableStateOf(AnimeAudio.SUB) }

    if (state.loading) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = CineVaultColors.Primary)
        }
        return
    }

    if (state.error != null && state.mediaDetail == null && state.animeDetail == null) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(state.error, color = CineVaultColors.TextSecondary)
                Button(onClick = onBack) { Text("Go Back") }
            }
        }
        return
    }

    val mediaDetail = state.mediaDetail
    val animeDetail = state.animeDetail
    val title = mediaDetail?.item?.title ?: animeDetail?.item?.title ?: item.title
    val overview = mediaDetail?.item?.overview ?: animeDetail?.item?.overview ?: item.overview
    val backdrop = mediaDetail?.item?.backdrop ?: animeDetail?.item?.banner ?: item.backdrop ?: item.poster
    val poster = mediaDetail?.item?.poster ?: animeDetail?.item?.poster ?: item.poster
    val rating = mediaDetail?.item?.rating ?: animeDetail?.item?.rating ?: item.rating
    val year = mediaDetail?.item?.year ?: animeDetail?.item?.year ?: item.year
    val genres = mediaDetail?.genres ?: animeDetail?.genres.orEmpty()

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(bottom = 44.dp),
        verticalArrangement = Arrangement.spacedBy(24.dp),
    ) {
        item(key = "header") {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(420.dp),
            ) {
                AsyncImage(
                    model = backdrop,
                    contentDescription = title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.horizontalGradient(
                                listOf(
                                    CineVaultColors.Background.copy(alpha = 0.96f),
                                    CineVaultColors.Background.copy(alpha = 0.72f),
                                    Color.Transparent,
                                ),
                            ),
                        ),
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                listOf(Color.Transparent, CineVaultColors.Background),
                            ),
                        ),
                )

                Row(
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .fillMaxWidth()
                        .padding(horizontal = 48.dp, vertical = 24.dp),
                    horizontalArrangement = Arrangement.spacedBy(28.dp),
                    verticalAlignment = Alignment.Bottom,
                ) {
                    AsyncImage(
                        model = poster,
                        contentDescription = title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .width(170.dp)
                            .aspectRatio(2f / 3f)
                            .clip(RoundedCornerShape(14.dp)),
                    )

                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (year.isNotBlank()) BadgePill(year)
                            if (rating > 0.0) BadgePill("★ $rating", CineVaultColors.Primary, CineVaultColors.PrimaryForeground)
                            genres.take(3).forEach { BadgePill(it) }
                        }

                        Text(
                            text = title,
                            color = CineVaultColors.Text,
                            fontSize = 34.sp,
                            fontWeight = FontWeight.ExtraBold,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                        )

                        if (overview.isNotBlank()) {
                            Text(
                                text = overview,
                                color = CineVaultColors.TextSecondary,
                                fontSize = 14.sp,
                                lineHeight = 20.sp,
                                maxLines = 4,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }

                        Spacer(modifier = Modifier.height(6.dp))

                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Button(
                                onClick = {
                                    onPlay(state.selectedSeason, 1, selectedAudio)
                                },
                                colors = ButtonDefaults.colors(
                                    containerColor = CineVaultColors.Primary,
                                    contentColor = CineVaultColors.PrimaryForeground,
                                    focusedContainerColor = Color.White,
                                    focusedContentColor = CineVaultColors.PrimaryForeground,
                                ),
                            ) {
                                Icon(Icons.Default.PlayArrow, contentDescription = null)
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    if (item.mediaType == MediaType.MOVIE) "Play Movie" else "Play S${state.selectedSeason} E1",
                                    fontWeight = FontWeight.Bold,
                                )
                            }

                            if (item.mediaType == MediaType.ANIME) {
                                AnimeAudio.entries.forEach { audioOpt ->
                                    val active = selectedAudio == audioOpt
                                    OutlinedButton(onClick = { selectedAudio = audioOpt }) {
                                        Text(
                                            text = audioOpt.label,
                                            color = if (active) CineVaultColors.Primary else CineVaultColors.Text,
                                            fontWeight = FontWeight.Bold,
                                        )
                                    }
                                }
                            }

                            OutlinedButton(onClick = onToggleWatchlist) {
                                Icon(
                                    if (state.isInWatchlist) Icons.Default.Bookmark else Icons.Default.BookmarkBorder,
                                    contentDescription = null,
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(if (state.isInWatchlist) "In Watchlist" else "Add Watchlist")
                            }

                            OutlinedButton(onClick = onBack) {
                                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null)
                                Spacer(modifier = Modifier.width(6.dp))
                                Text("Back")
                            }
                        }
                    }
                }
            }
        }

        // TV Series Season & Episode picker
        if (item.mediaType == MediaType.TV && mediaDetail != null && mediaDetail.seasons.isNotEmpty()) {
            item(key = "seasons") {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(
                        text = "Seasons",
                        color = CineVaultColors.Text,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 48.dp),
                    )
                    LazyRow(
                        contentPadding = PaddingValues(horizontal = 48.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        items(mediaDetail.seasons, key = { it.seasonNumber }) { s ->
                            val selected = s.seasonNumber == state.selectedSeason
                            Button(
                                onClick = { onSelectSeason(s.seasonNumber) },
                                colors = ButtonDefaults.colors(
                                    containerColor = if (selected) CineVaultColors.Primary else CineVaultColors.Elevated,
                                    contentColor = if (selected) CineVaultColors.PrimaryForeground else CineVaultColors.Text,
                                ),
                            ) {
                                Text("Season ${s.seasonNumber} (${s.episodeCount})")
                            }
                        }
                    }
                }
            }

            if (state.episodes.isNotEmpty()) {
                item(key = "episodes") {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(
                            text = "Episodes",
                            color = CineVaultColors.Text,
                            fontSize = 20.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 48.dp),
                        )
                        LazyRow(
                            contentPadding = PaddingValues(horizontal = 48.dp),
                            horizontalArrangement = Arrangement.spacedBy(16.dp),
                        ) {
                            items(state.episodes, key = { it.episodeNumber }) { ep ->
                                Card(
                                    onClick = { onPlay(state.selectedSeason, ep.episodeNumber, selectedAudio) },
                                    modifier = Modifier.width(240.dp),
                                    shape = CardDefaults.shape(RoundedCornerShape(12.dp)),
                                    border = CardDefaults.border(
                                        focusedBorder = Border(
                                            border = BorderStroke(2.5.dp, CineVaultColors.Primary),
                                            shape = RoundedCornerShape(12.dp),
                                        ),
                                    ),
                                    colors = CardDefaults.colors(containerColor = CineVaultColors.Card),
                                ) {
                                    Column {
                                        AsyncImage(
                                            model = ep.stillUrl ?: backdrop,
                                            contentDescription = ep.name,
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .height(135.dp),
                                        )
                                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                            Text(
                                                text = "E${ep.episodeNumber} • ${ep.name}",
                                                color = CineVaultColors.Text,
                                                fontSize = 14.sp,
                                                fontWeight = FontWeight.Bold,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                            )
                                            if (ep.overview.isNotBlank()) {
                                                Text(
                                                    text = ep.overview,
                                                    color = CineVaultColors.Muted,
                                                    fontSize = 12.sp,
                                                    maxLines = 2,
                                                    overflow = TextOverflow.Ellipsis,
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
        }

        // Anime Episode Picker
        if (item.mediaType == MediaType.ANIME && animeDetail != null) {
            val totalEps = (animeDetail.item.episodes ?: animeDetail.episodeTitles.size).coerceAtLeast(1)
            val epNumbers = (1..totalEps.coerceAtMost(200)).toList()
            item(key = "anime_episodes") {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(
                        text = "Episodes (${selectedAudio.label})",
                        color = CineVaultColors.Text,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 48.dp),
                    )
                    LazyRow(
                        contentPadding = PaddingValues(horizontal = 48.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        items(epNumbers, key = { it }) { epNum ->
                            Button(
                                onClick = { onPlay(1, epNum, selectedAudio) },
                                colors = ButtonDefaults.colors(
                                    containerColor = CineVaultColors.Elevated,
                                    contentColor = CineVaultColors.Text,
                                    focusedContainerColor = CineVaultColors.Primary,
                                    focusedContentColor = CineVaultColors.PrimaryForeground,
                                ),
                            ) {
                                Text("Ep $epNum", fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }
        }

        if (mediaDetail != null && mediaDetail.recommendations.isNotEmpty()) {
            item(key = "recommendations") {
                TvMediaRow(
                    title = "More Like This",
                    items = mediaDetail.recommendations,
                    onItemClick = onOpenRelated,
                )
            }
        }
    }
}
