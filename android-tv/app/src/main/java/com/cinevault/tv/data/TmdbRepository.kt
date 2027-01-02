package com.cinevault.tv.data

import com.cinevault.tv.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.OkHttpClient
import okhttp3.Request
import kotlin.math.roundToInt

class TmdbRepository(
    private val client: OkHttpClient,
    private val apiKey: String = BuildConfig.TMDB_API_KEY,
) {
    private val json = Json { ignoreUnknownKeys = true }
    private val baseUrl = "https://api.themoviedb.org/3"

    val movieGenres = listOf(
        GenreOption(0, "All"),
        GenreOption(28, "Action"),
        GenreOption(12, "Adventure"),
        GenreOption(16, "Animation"),
        GenreOption(35, "Comedy"),
        GenreOption(80, "Crime"),
        GenreOption(18, "Drama"),
        GenreOption(14, "Fantasy"),
        GenreOption(27, "Horror"),
        GenreOption(9648, "Mystery"),
        GenreOption(878, "Sci-Fi"),
        GenreOption(53, "Thriller"),
    )

    val tvGenres = listOf(
        GenreOption(0, "All"),
        GenreOption(10759, "Action & Adventure"),
        GenreOption(16, "Animation"),
        GenreOption(35, "Comedy"),
        GenreOption(80, "Crime"),
        GenreOption(18, "Drama"),
        GenreOption(9648, "Mystery"),
        GenreOption(10765, "Sci-Fi & Fantasy"),
    )

    suspend fun fetchTrending(page: Int = 1): List<MediaItem> =
        fetchList("/trending/all/week", MediaType.MOVIE, page)

    suspend fun fetchPopular(mediaType: MediaType, page: Int = 1, genreId: Int? = null): List<MediaItem> {
        val path = if (genreId != null && genreId > 0) {
            "/discover/${mediaType.wire}"
        } else {
            "/${mediaType.wire}/popular"
        }
        val params = buildMap<String, String> {
            put("page", page.toString())
            if (genreId != null && genreId > 0) {
                put("with_genres", genreId.toString())
                put("sort_by", "popularity.desc")
            }
        }
        return fetchList(path, mediaType, page, params)
    }

    suspend fun fetchTopRated(mediaType: MediaType, page: Int = 1): List<MediaItem> =
        fetchList("/${mediaType.wire}/top_rated", mediaType, page)

    suspend fun search(query: String, page: Int = 1): List<MediaItem> {
        if (query.isBlank()) return emptyList()
        return fetchList("/search/multi", MediaType.MOVIE, page, mapOf("query" to query))
            .filter { it.poster != null || it.backdrop != null }
    }

    suspend fun fetchDetail(mediaType: MediaType, id: Long): MediaDetail = withContext(Dispatchers.IO) {
        val body = get("/${mediaType.wire}/$id", mapOf("append_to_response" to "credits,recommendations"))
        val dto = json.decodeFromString<TmdbDetailDto>(body)
        val date = dto.releaseDate ?: dto.firstAirDate ?: ""
        val item = MediaItem(
            id = dto.id,
            mediaType = mediaType,
            title = dto.title ?: dto.name ?: "Untitled",
            overview = dto.overview.orEmpty(),
            poster = img(dto.posterPath, "w342"),
            backdrop = img(dto.backdropPath, "w1280"),
            rating = ((dto.voteAverage ?: 0.0) * 10.0).roundToInt() / 10.0,
            year = date.take(4),
        )
        MediaDetail(
            item = item,
            genres = dto.genres.map { it.name },
            runtimeMinutes = dto.runtime ?: dto.episodeRunTime.firstOrNull(),
            status = dto.status.orEmpty(),
            tagline = dto.tagline.orEmpty(),
            numberOfSeasons = dto.numberOfSeasons ?: 1,
            seasons = dto.seasons
                .filter { it.seasonNumber > 0 }
                .map { SeasonSummary(it.seasonNumber, it.name ?: "Season ${it.seasonNumber}", it.episodeCount ?: 0) },
            cast = dto.credits?.cast.orEmpty().take(12).map {
                CastMember(
                    id = it.id,
                    name = it.name,
                    character = it.character.orEmpty(),
                    profileUrl = img(it.profilePath, "w185"),
                )
            },
            recommendations = dto.recommendations?.results.orEmpty().take(14).map { it.toMediaItem(mediaType) },
        )
    }

    suspend fun fetchSeasonEpisodes(tvId: Long, seasonNumber: Int): List<EpisodeInfo> =
        withContext(Dispatchers.IO) {
            val body = get("/tv/$tvId/season/$seasonNumber")
            val dto = json.decodeFromString<TmdbSeasonDto>(body)
            dto.episodes.map {
                EpisodeInfo(
                    episodeNumber = it.episodeNumber,
                    name = it.name ?: "Episode ${it.episodeNumber}",
                    overview = it.overview.orEmpty(),
                    stillUrl = img(it.stillPath, "w500"),
                    runtime = it.runtime,
                )
            }
        }

    private suspend fun fetchList(
        path: String,
        fallback: MediaType,
        page: Int,
        extraParams: Map<String, String> = emptyMap(),
    ): List<MediaItem> = withContext(Dispatchers.IO) {
        val params = buildMap {
            put("page", page.toString())
            putAll(extraParams)
        }
        val body = get(path, params)
        val res = json.decodeFromString<TmdbListResponse>(body)
        res.results
            .filter { it.mediaType == null || it.mediaType == "movie" || it.mediaType == "tv" }
            .map { it.toMediaItem(fallback) }
    }

    private fun get(path: String, params: Map<String, String> = emptyMap()): String {
        check(apiKey.isNotBlank()) { "TMDB_API_KEY is not configured. Set it in android-tv/local.properties or GitHub Secrets." }
        val urlBuilder = "$baseUrl$path".toHttpUrl().newBuilder()
        params.forEach { (k, v) ->
            if (v.isNotBlank()) urlBuilder.addQueryParameter(k, v)
        }
        val reqBuilder = Request.Builder().header("Accept", "application/json")
        if (apiKey.startsWith("ey")) {
            reqBuilder.header("Authorization", "Bearer $apiKey")
        } else {
            urlBuilder.addQueryParameter("api_key", apiKey)
        }
        val request = reqBuilder.url(urlBuilder.build()).build()
        client.newCall(request).execute().use { response ->
            val body = response.body?.string().orEmpty()
            if (!response.isSuccessful) {
                throw IllegalStateException("TMDB error ${response.code}: ${body.take(120)}")
            }
            return body
        }
    }

    private fun img(path: String?, size: String): String? =
        path?.takeIf { it.isNotBlank() }?.let { "https://image.tmdb.org/t/p/$size$it" }

    private fun TmdbRawItem.toMediaItem(fallback: MediaType): MediaItem {
        val resolvedType = when (mediaType) {
            "tv" -> MediaType.TV
            "movie" -> MediaType.MOVIE
            else -> fallback
        }
        val date = releaseDate ?: firstAirDate ?: ""
        return MediaItem(
            id = id,
            mediaType = resolvedType,
            title = title ?: name ?: "Untitled",
            overview = overview.orEmpty(),
            poster = img(posterPath, "w342"),
            backdrop = img(backdropPath, "w1280"),
            rating = ((voteAverage ?: 0.0) * 10.0).roundToInt() / 10.0,
            year = date.take(4),
        )
    }

    @Serializable
    private data class TmdbListResponse(
        val results: List<TmdbRawItem> = emptyList(),
    )

    @Serializable
    private data class TmdbRawItem(
        val id: Long,
        val title: String? = null,
        val name: String? = null,
        val overview: String? = null,
        @SerialName("poster_path") val posterPath: String? = null,
        @SerialName("backdrop_path") val backdropPath: String? = null,
        @SerialName("vote_average") val voteAverage: Double? = null,
        @SerialName("release_date") val releaseDate: String? = null,
        @SerialName("first_air_date") val firstAirDate: String? = null,
        @SerialName("media_type") val mediaType: String? = null,
    )

    @Serializable
    private data class TmdbDetailDto(
        val id: Long,
        val title: String? = null,
        val name: String? = null,
        val overview: String? = null,
        @SerialName("poster_path") val posterPath: String? = null,
        @SerialName("backdrop_path") val backdropPath: String? = null,
        @SerialName("vote_average") val voteAverage: Double? = null,
        @SerialName("release_date") val releaseDate: String? = null,
        @SerialName("first_air_date") val firstAirDate: String? = null,
        val genres: List<TmdbGenreDto> = emptyList(),
        val runtime: Int? = null,
        @SerialName("episode_run_time") val episodeRunTime: List<Int> = emptyList(),
        val status: String? = null,
        val tagline: String? = null,
        @SerialName("number_of_seasons") val numberOfSeasons: Int? = null,
        val seasons: List<TmdbSeasonSummaryDto> = emptyList(),
        val credits: TmdbCreditsDto? = null,
        val recommendations: TmdbListResponse? = null,
    )

    @Serializable
    private data class TmdbGenreDto(val id: Int, val name: String)

    @Serializable
    private data class TmdbSeasonSummaryDto(
        @SerialName("season_number") val seasonNumber: Int,
        val name: String? = null,
        @SerialName("episode_count") val episodeCount: Int? = null,
    )

    @Serializable
    private data class TmdbCreditsDto(val cast: List<TmdbCastDto> = emptyList())

    @Serializable
    private data class TmdbCastDto(
        val id: Long,
        val name: String,
        val character: String? = null,
        @SerialName("profile_path") val profilePath: String? = null,
    )

    @Serializable
    private data class TmdbSeasonDto(val episodes: List<TmdbEpisodeDto> = emptyList())

    @Serializable
    private data class TmdbEpisodeDto(
        @SerialName("episode_number") val episodeNumber: Int,
        val name: String? = null,
        val overview: String? = null,
        @SerialName("still_path") val stillPath: String? = null,
        val runtime: Int? = null,
    )
}
