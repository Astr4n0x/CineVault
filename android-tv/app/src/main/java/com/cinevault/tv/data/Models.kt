package com.cinevault.tv.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

enum class MediaType(val wire: String) {
    MOVIE("movie"),
    TV("tv"),
    ANIME("anime");

    companion object {
        fun fromWire(value: String?): MediaType =
            entries.firstOrNull { it.wire.equals(value, ignoreCase = true) } ?: MOVIE
    }
}

@Serializable
data class MediaItem(
    val id: Long,
    val mediaType: MediaType,
    val title: String,
    val overview: String = "",
    val poster: String? = null,
    val backdrop: String? = null,
    val rating: Double = 0.0,
    val year: String = "",
)

data class CastMember(
    val id: Long,
    val name: String,
    val character: String,
    val profileUrl: String?,
)

data class SeasonSummary(
    val seasonNumber: Int,
    val name: String,
    val episodeCount: Int,
)

data class EpisodeInfo(
    val episodeNumber: Int,
    val name: String,
    val overview: String,
    val stillUrl: String?,
    val runtime: Int?,
)

data class MediaDetail(
    val item: MediaItem,
    val genres: List<String>,
    val runtimeMinutes: Int?,
    val status: String,
    val tagline: String,
    val numberOfSeasons: Int,
    val seasons: List<SeasonSummary>,
    val cast: List<CastMember>,
    val recommendations: List<MediaItem>,
)

data class GenreOption(
    val id: Int,
    val name: String,
)

data class AnimeItem(
    val id: Long,
    val malId: Long?,
    val aniId: Long?,
    val title: String,
    val japaneseTitle: String?,
    val overview: String,
    val poster: String?,
    val banner: String?,
    val rating: Double?,
    val episodes: Int?,
    val status: String,
    val format: String,
    val year: String,
)

data class AnimeDetail(
    val item: AnimeItem,
    val genres: List<String>,
    val durationMinutes: Int?,
    val studio: String?,
    val episodeTitles: List<String>,
    val characters: List<CastMember>,
)

enum class AnimeAudio(val wire: String, val label: String) {
    SUB("sub", "SUB"),
    DUB("dub", "DUB"),
}

data class AnimeStreamServer(
    val id: String,
    val name: String,
    val embedUrl: String,
)

@Serializable
data class WatchHistoryEntry(
    @SerialName("media_key") val mediaKey: String,
    @SerialName("media_id") val mediaId: Long,
    @SerialName("media_type") val mediaType: String,
    val title: String,
    val poster: String? = null,
    val backdrop: String? = null,
    val rating: Double = 0.0,
    val year: String = "",
    val season: Int? = null,
    val episode: Int? = null,
    val audio: String? = null,
    @SerialName("watched_at") val watchedAt: String = "",
)

@Serializable
data class WatchlistEntry(
    @SerialName("media_key") val mediaKey: String,
    @SerialName("media_id") val mediaId: Long,
    @SerialName("media_type") val mediaType: String,
    val title: String,
    val poster: String? = null,
    val backdrop: String? = null,
    val rating: Double = 0.0,
    val year: String = "",
    @SerialName("added_at") val addedAt: String = "",
)

@Serializable
data class UserSession(
    val accessToken: String,
    val refreshToken: String,
    val userId: String,
    val email: String,
)
