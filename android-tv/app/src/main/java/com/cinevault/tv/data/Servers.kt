package com.cinevault.tv.data

data class EmbedParams(
    val mediaType: MediaType,
    val id: Long,
    val season: Int = 1,
    val episode: Int = 1,
)

data class EmbedServer(
    val id: String,
    val name: String,
    val host: String,
    val description: String,
    val buildUrl: (EmbedParams) -> String,
)

object Servers {
    private val primary = EmbedServer(
        id = "vidcore",
        name = "VidCore",
        host = "vidcore.org",
        description = "Fast adaptive streaming",
        buildUrl = { p ->
            if (p.mediaType == MediaType.TV) {
                "https://vidcore.org/embed/tv/${p.id}/${p.season}/${p.episode}"
            } else {
                "https://vidcore.org/embed/movie/${p.id}"
            }
        },
    )

    val all: List<EmbedServer> = listOf(
        primary,
        EmbedServer(
            id = "vidnest",
            name = "VidNest",
            host = "vidnest.fun",
            description = "Multi-source aggregator",
            buildUrl = { p ->
                if (p.mediaType == MediaType.TV) {
                    "https://vidnest.fun/tv/${p.id}/${p.season}/${p.episode}"
                } else {
                    "https://vidnest.fun/movie/${p.id}"
                }
            },
        ),
        EmbedServer(
            id = "videasy",
            name = "Videasy",
            host = "videasy.xyz",
            description = "4K & subtitle support",
            buildUrl = { p ->
                if (p.mediaType == MediaType.TV) {
                    "https://videasy.xyz/embed/tv/${p.id}/${p.season}/${p.episode}"
                } else {
                    "https://videasy.xyz/embed/movie/${p.id}"
                }
            },
        ),
        EmbedServer(
            id = "2embed",
            name = "2Embed",
            host = "2embed.cc",
            description = "Mirror backup server",
            buildUrl = { p ->
                if (p.mediaType == MediaType.TV) {
                    "https://www.2embed.cc/embedtv/${p.id}&s=${p.season}&e=${p.episode}"
                } else {
                    "https://www.2embed.cc/embed/${p.id}"
                }
            },
        ),
        EmbedServer(
            id = "screenscape",
            name = "ScreenScape",
            host = "web.screenscape.fun",
            description = "Multi-provider ad-free embed",
            buildUrl = { p ->
                if (p.mediaType == MediaType.TV) {
                    "https://web.screenscape.fun/embed?tmdb=${p.id}&type=tv&season=${p.season}&episode=${p.episode}"
                } else {
                    "https://web.screenscape.fun/embed?tmdb=${p.id}&type=movie"
                }
            },
        ),
        EmbedServer(
            id = "bingeapi",
            name = "BingeAPI",
            host = "bingeapi.st",
            description = "Auto-failover 4K embed",
            buildUrl = { p ->
                if (p.mediaType == MediaType.TV) {
                    "https://bingeapi.st/embed/tv/${p.id}/${p.season}/${p.episode}"
                } else {
                    "https://bingeapi.st/embed/movie/${p.id}"
                }
            },
        ),
    )

    const val DEFAULT_SERVER_ID = "vidcore"

    fun getById(serverId: String?): EmbedServer =
        all.firstOrNull { it.id == serverId } ?: primary

    fun withAutoplayParam(url: String): String {
        if (url.isBlank()) return url
        if (Regex("[?&]autoplay=", RegexOption.IGNORE_CASE).containsMatchIn(url)) return url
        val sep = if ('?' in url) "&" else "?"
        return "$url${sep}autoplay=1"
    }
}
