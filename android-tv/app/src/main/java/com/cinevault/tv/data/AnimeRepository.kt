package com.cinevault.tv.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import kotlin.math.roundToInt

class AnimeRepository(private val client: OkHttpClient) {
    private val json = Json { ignoreUnknownKeys = true }
    private val anilistUrl = "https://graphql.anilist.co"
    private val yenimeBase = "https://api.yenime.net"
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    suspend fun fetchTrending(page: Int = 1): List<AnimeItem> =
        queryAnimePage(sort = "TRENDING_DESC", page = page)

    suspend fun fetchPopular(page: Int = 1): List<AnimeItem> =
        queryAnimePage(sort = "POPULARITY_DESC", page = page)

    suspend fun search(query: String, page: Int = 1): List<AnimeItem> =
        queryAnimePage(sort = "POPULARITY_DESC", search = query.takeIf { it.isNotBlank() }, page = page)

    suspend fun fetchDetail(id: Long): AnimeDetail = withContext(Dispatchers.IO) {
        val gql = """
            query (${'$'}id: Int) {
              Media(id: ${'$'}id, type: ANIME) {
                id
                idMal
                title { english romaji native }
                description(asHtml: false)
                coverImage { extraLarge large }
                bannerImage
                averageScore
                episodes
                status
                format
                seasonYear
                startDate { year }
                genres
                duration
                studios(isMain: true) { nodes { name } }
                streamingEpisodes { title }
                characters(sort: ROLE, perPage: 12) {
                  edges {
                    role
                    node {
                      id
                      name { full }
                      image { large }
                    }
                  }
                }
              }
            }
        """.trimIndent()
        val payload = json.encodeToString(GraphQlRequest(gql, mapOf("id" to id.toString())))
        val body = postJson(anilistUrl, payload)
        val parsed = json.decodeFromString<AniListDetailResponse>(body)
        val media = parsed.data?.media ?: throw IllegalStateException("Anime not found")
        AnimeDetail(
            item = media.toAnimeItem(),
            genres = media.genres,
            durationMinutes = media.duration,
            studio = media.studios?.nodes?.firstOrNull()?.name,
            episodeTitles = media.streamingEpisodes.mapNotNull { it.title },
            characters = media.characters?.edges.orEmpty().mapNotNull { edge ->
                val node = edge.node ?: return@mapNotNull null
                CastMember(
                    id = node.id,
                    name = node.name?.full ?: "Unknown",
                    character = edge.role ?: "",
                    profileUrl = node.image?.large,
                )
            },
        )
    }

    suspend fun fetchEpisodeServers(
        aniId: Long?,
        malId: Long?,
        episode: Int = 1,
        audio: AnimeAudio = AnimeAudio.SUB,
    ): List<AnimeStreamServer> = withContext(Dispatchers.IO) {
        if (aniId == null && malId == null) return@withContext emptyList()
        val query = if (aniId != null) {
            "ani=$aniId&ep=$episode&type=${audio.wire}&server=luffy"
        } else {
            "mal=$malId&ep=$episode&type=${audio.wire}&server=luffy"
        }

        val mpDeferred = async {
            runCatching {
                val res = get("$yenimeBase/megaplay?$query")
                json.decodeFromString<MegaplayRes>(res)
            }.getOrNull()
        }
        val animeDeferred = async {
            if (malId == null) null
            else runCatching {
                val res = get("$yenimeBase/anime?mal=$malId&ep=$episode")
                json.decodeFromString<YenimeAnimeRes>(res)
            }.getOrNull()
        }

        val mp = mpDeferred.await()
        val ar = animeDeferred.await()
        val servers = mutableListOf<AnimeStreamServer>()
        val seen = mutableSetOf<String>()

        fun push(id: String, name: String, url: String?) {
            if (!url.isNullOrBlank() && seen.add(url)) {
                servers.add(AnimeStreamServer(id, name, url))
            }
        }

        mp?.servers.orEmpty().forEach { s ->
            push("megaplay-${s.id ?: "luffy"}", "MegaPlay (${s.name ?: "Luffy"})", s.embedUrl)
        }
        push("megaplay-primary", "MegaPlay", mp?.embedUrl)

        ar?.firstEpisodeSources?.types.orEmpty()
            .firstOrNull { it.type == audio.wire }
            ?.servers.orEmpty()
            .forEachIndexed { idx, s ->
                push("yenime-${s.serverId ?: idx}", s.name ?: "Mirror ${idx + 1}", s.embedUrl)
            }

        servers
    }

    private suspend fun queryAnimePage(
        sort: String,
        page: Int,
        search: String? = null,
    ): List<AnimeItem> = withContext(Dispatchers.IO) {
        val gql = if (search != null) {
            """
            query (${'$'}page: Int, ${'$'}search: String) {
              Page(page: ${'$'}page, perPage: 20) {
                media(type: ANIME, search: ${'$'}search, sort: $sort, isAdult: false) {
                  id idMal
                  title { english romaji native }
                  description(asHtml: false)
                  coverImage { extraLarge large }
                  bannerImage
                  averageScore episodes status format seasonYear
                  startDate { year }
                }
              }
            }
            """.trimIndent()
        } else {
            """
            query (${'$'}page: Int) {
              Page(page: ${'$'}page, perPage: 20) {
                media(type: ANIME, sort: $sort, isAdult: false) {
                  id idMal
                  title { english romaji native }
                  description(asHtml: false)
                  coverImage { extraLarge large }
                  bannerImage
                  averageScore episodes status format seasonYear
                  startDate { year }
                }
              }
            }
            """.trimIndent()
        }
        val vars = buildMap {
            put("page", page.toString())
            if (search != null) put("search", search)
        }
        val body = postJson(anilistUrl, json.encodeToString(GraphQlRequest(gql, vars)))
        val parsed = json.decodeFromString<AniListPageResponse>(body)
        parsed.data?.page?.media.orEmpty().map { it.toAnimeItem() }
    }

    private fun postJson(url: String, payload: String): String {
        val request = Request.Builder()
            .url(url)
            .header("Accept", "application/json")
            .post(payload.toRequestBody(jsonMediaType))
            .build()
        client.newCall(request).execute().use { response ->
            val body = response.body?.string().orEmpty()
            if (!response.isSuccessful) throw IllegalStateException("AniList HTTP ${response.code}")
            return body
        }
    }

    private fun get(url: String): String {
        val request = Request.Builder().url(url).header("Accept", "application/json").build()
        client.newCall(request).execute().use { response ->
            val body = response.body?.string().orEmpty()
            if (!response.isSuccessful) throw IllegalStateException("Yenime HTTP ${response.code}")
            return body
        }
    }

    private fun AniListMedia.toAnimeItem(): AnimeItem {
        val displayTitle = title?.english?.takeIf { it.isNotBlank() }
            ?: title?.romaji?.takeIf { it.isNotBlank() }
            ?: title?.native
            ?: "Untitled"
        val cleanDesc = (description ?: "")
            .replace(Regex("<br\\s*/?>", RegexOption.IGNORE_CASE), "\n")
            .replace(Regex("<[^>]+>"), "")
            .trim()
        val yearVal = seasonYear ?: startDate?.year
        return AnimeItem(
            id = id,
            malId = idMal,
            aniId = id,
            title = displayTitle,
            japaneseTitle = title?.native ?: title?.romaji,
            overview = cleanDesc,
            poster = coverImage?.large ?: coverImage?.extraLarge,
            banner = bannerImage ?: coverImage?.extraLarge,
            rating = averageScore?.let { ((it / 10.0) * 10.0).roundToInt() / 10.0 },
            episodes = episodes,
            status = formatStatus(status),
            format = format ?: "TV",
            year = yearVal?.toString().orEmpty(),
        )
    }

    private fun formatStatus(status: String?): String = when (status) {
        "FINISHED" -> "Finished"
        "RELEASING" -> "Airing"
        "NOT_YET_RELEASED" -> "Upcoming"
        "CANCELLED" -> "Cancelled"
        "HIATUS" -> "Hiatus"
        else -> status.orEmpty()
    }

    @Serializable
    private data class GraphQlRequest(val query: String, val variables: Map<String, String>)

    @Serializable
    private data class AniListPageResponse(val data: AniListPageData? = null)

    @Serializable
    private data class AniListPageData(@kotlinx.serialization.SerialName("Page") val page: AniListMediaPage? = null)

    @Serializable
    private data class AniListMediaPage(val media: List<AniListMedia> = emptyList())

    @Serializable
    private data class AniListDetailResponse(val data: AniListDetailData? = null)

    @Serializable
    private data class AniListDetailData(@kotlinx.serialization.SerialName("Media") val media: AniListMedia? = null)

    @Serializable
    private data class AniListMedia(
        val id: Long,
        val idMal: Long? = null,
        val title: AniListTitle? = null,
        val description: String? = null,
        val coverImage: AniListCover? = null,
        val bannerImage: String? = null,
        val averageScore: Int? = null,
        val episodes: Int? = null,
        val status: String? = null,
        val format: String? = null,
        val seasonYear: Int? = null,
        val startDate: AniListDate? = null,
        val genres: List<String> = emptyList(),
        val duration: Int? = null,
        val studios: AniListStudios? = null,
        val streamingEpisodes: List<AniListStreamEp> = emptyList(),
        val characters: AniListCharacters? = null,
    )

    @Serializable
    private data class AniListTitle(val english: String? = null, val romaji: String? = null, val native: String? = null)

    @Serializable
    private data class AniListCover(val extraLarge: String? = null, val large: String? = null)

    @Serializable
    private data class AniListDate(val year: Int? = null)

    @Serializable
    private data class AniListStudios(val nodes: List<AniListStudioNode> = emptyList())

    @Serializable
    private data class AniListStudioNode(val name: String)

    @Serializable
    private data class AniListStreamEp(val title: String? = null)

    @Serializable
    private data class AniListCharacters(val edges: List<AniListCharEdge> = emptyList())

    @Serializable
    private data class AniListCharEdge(val role: String? = null, val node: AniListCharNode? = null)

    @Serializable
    private data class AniListCharNode(val id: Long, val name: AniListCharName? = null, val image: AniListCharImage? = null)

    @Serializable
    private data class AniListCharName(val full: String? = null)

    @Serializable
    private data class AniListCharImage(val large: String? = null)

    @Serializable
    private data class MegaplayRes(
        val embedUrl: String? = null,
        val servers: List<MegaplayServer> = emptyList(),
    )

    @Serializable
    private data class MegaplayServer(val id: String? = null, val name: String? = null, val embedUrl: String? = null)

    @Serializable
    private data class YenimeAnimeRes(val firstEpisodeSources: YenimeSources? = null)

    @Serializable
    private data class YenimeSources(val types: List<YenimeType> = emptyList())

    @Serializable
    private data class YenimeType(val type: String, val servers: List<YenimeServer> = emptyList())

    @Serializable
    private data class YenimeServer(val name: String? = null, val serverId: String? = null, val embedUrl: String? = null)
}
