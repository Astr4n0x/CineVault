package com.cinevault.tv.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.tv.material3.Button
import androidx.tv.material3.ButtonDefaults
import androidx.tv.material3.Text
import com.cinevault.tv.data.GenreOption
import com.cinevault.tv.data.MediaItem
import com.cinevault.tv.data.MediaType
import com.cinevault.tv.ui.BrowseUiState
import com.cinevault.tv.ui.CineVaultColors
import com.cinevault.tv.ui.TvPosterCard

@Composable
fun BrowseScreen(
    title: String,
    mediaType: MediaType,
    state: BrowseUiState,
    genres: List<GenreOption>,
    onLoadPage: (page: Int, genreId: Int) -> Unit,
    onOpenDetail: (MediaItem) -> Unit,
) {
    LaunchedEffect(mediaType) {
        if (state.items.isEmpty() && !state.loading) {
            onLoadPage(1, state.selectedGenreId)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(top = 24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 48.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = title,
                color = CineVaultColors.Text,
                fontSize = 28.sp,
                fontWeight = FontWeight.ExtraBold,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                if (state.page > 1) {
                    Button(onClick = { onLoadPage(state.page - 1, state.selectedGenreId) }) {
                        Text("Prev Page")
                    }
                }
                Text(
                    text = "Page ${state.page}",
                    color = CineVaultColors.Muted,
                    fontSize = 14.sp,
                )
                Button(onClick = { onLoadPage(state.page + 1, state.selectedGenreId) }) {
                    Text("Next Page")
                }
            }
        }

        if (genres.isNotEmpty()) {
            LazyRow(
                contentPadding = PaddingValues(horizontal = 48.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(genres, key = { it.id }) { genre ->
                    val selected = genre.id == state.selectedGenreId
                    Button(
                        onClick = { onLoadPage(1, genre.id) },
                        shape = ButtonDefaults.shape(shape = RoundedCornerShape(20.dp)),
                        colors = ButtonDefaults.colors(
                            containerColor = if (selected) CineVaultColors.Primary else CineVaultColors.Elevated,
                            contentColor = if (selected) CineVaultColors.PrimaryForeground else CineVaultColors.TextSecondary,
                            focusedContainerColor = CineVaultColors.Text,
                            focusedContentColor = CineVaultColors.Background,
                        ),
                    ) {
                        Text(genre.name, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }

        when {
            state.loading -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = CineVaultColors.Primary)
                }
            }
            state.error != null -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Text(text = state.error, color = CineVaultColors.TextSecondary)
                        Button(onClick = { onLoadPage(state.page, state.selectedGenreId) }) {
                            Text("Retry")
                        }
                    }
                }
            }
            else -> {
                LazyVerticalGrid(
                    columns = GridCells.Adaptive(minSize = 156.dp),
                    contentPadding = PaddingValues(horizontal = 48.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.spacedBy(18.dp),
                    verticalArrangement = Arrangement.spacedBy(22.dp),
                    modifier = Modifier.fillMaxSize(),
                ) {
                    items(state.items, key = { "${it.mediaType.wire}-${it.id}" }) { item ->
                        TvPosterCard(item = item, onClick = { onOpenDetail(item) })
                    }
                }
            }
        }
    }
}
