package com.cinevault.tv.data

import android.content.Context
import com.cinevault.tv.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.time.Instant

class SupabaseRepository(
    context: Context,
    private val client: OkHttpClient,
    private val supabaseUrl: String = BuildConfig.SUPABASE_URL.trimEnd('/'),
    private val supabaseAnonKey: String = BuildConfig.SUPABASE_ANON_KEY,
) {
    private val prefs = context.getSharedPreferences("cinevault_tv_prefs", Context.MODE_PRIVATE)
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    val isConfigured: Boolean
        get() = supabaseUrl.startsWith("http") && supabaseAnonKey.isNotBlank()

    fun getPreferredServerId(): String =
        prefs.getString("preferred_server", Servers.DEFAULT_SERVER_ID) ?: Servers.DEFAULT_SERVER_ID

    fun setPreferredServerId(serverId: String) {
        prefs.edit().putString("preferred_server", serverId).apply()
    }

    fun isAdShieldEnabled(): Boolean = prefs.getBoolean("ad_shield_enabled", true)

    fun setAdShieldEnabled(enabled: Boolean) {
        prefs.edit().putBoolean("ad_shield_enabled", enabled).apply()
    }

    fun getSavedSession(): UserSession? {
        val raw = prefs.getString("user_session", null) ?: return null
        return runCatching { json.decodeFromString<UserSession>(raw) }.getOrNull()
    }

    fun signOut() {
        prefs.edit().remove("user_session").apply()
    }

    suspend fun signIn(email: String, password: String): UserSession = withContext(Dispatchers.IO) {
        check(isConfigured) { "Supabase is not configured in BuildConfig." }
        val payload = json.encodeToString(AuthCredentials(email.trim(), password))
        val request = Request.Builder()
            .url("$supabaseUrl/auth/v1/token?grant_type=password")
            .header("apikey", supabaseAnonKey)
            .header("Content-Type", "application/json")
            .post(payload.toRequestBody(jsonMediaType))
            .build()
        client.newCall(request).execute().use { res ->
            val body = res.body?.string().orEmpty()
            if (!res.isSuccessful) {
                val err = runCatching { json.decodeFromString<SupabaseError>(body).msg }.getOrNull()
                throw IllegalStateException(err ?: "Sign in failed (${res.code})")
            }
            val auth = json.decodeFromString<AuthResponse>(body)
            val session = UserSession(
                accessToken = auth.accessToken,
                refreshToken = auth.refreshToken,
                userId = auth.user?.id ?: "",
                email = auth.user?.email ?: email.trim(),
            )
            prefs.edit().putString("user_session", json.encodeToString(session)).apply()
            session
        }
    }

    suspend fun signUp(email: String, password: String): UserSession? = withContext(Dispatchers.IO) {
        check(isConfigured) { "Supabase is not configured in BuildConfig." }
        val payload = json.encodeToString(AuthCredentials(email.trim(), password))
        val request = Request.Builder()
            .url("$supabaseUrl/auth/v1/signup")
            .header("apikey", supabaseAnonKey)
            .header("Content-Type", "application/json")
            .post(payload.toRequestBody(jsonMediaType))
            .build()
        client.newCall(request).execute().use { res ->
            val body = res.body?.string().orEmpty()
            if (!res.isSuccessful) {
                val err = runCatching { json.decodeFromString<SupabaseError>(body).msg }.getOrNull()
                throw IllegalStateException(err ?: "Sign up failed (${res.code})")
            }
            val auth = runCatching { json.decodeFromString<AuthResponse>(body) }.getOrNull()
            if (auth?.accessToken?.isNotBlank() == true) {
                val session = UserSession(
                    accessToken = auth.accessToken,
                    refreshToken = auth.refreshToken,
                    userId = auth.user?.id ?: "",
                    email = auth.user?.email ?: email.trim(),
                )
                prefs.edit().putString("user_session", json.encodeToString(session)).apply()
                session
            } else {
                null
            }
        }
    }

    suspend fun fetchWatchHistory(): List<WatchHistoryEntry> = withContext(Dispatchers.IO) {
        val local = loadLocalHistory()
        val session = getSavedSession()
        if (session == null || !isConfigured) return@withContext local
        runCatching {
            val req = Request.Builder()
                .url("$supabaseUrl/rest/v1/watch_history?select=*&order=watched_at.desc&limit=30")
                .header("apikey", supabaseAnonKey)
                .header("Authorization", "Bearer ${session.accessToken}")
                .build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@runCatching local
                val remote = json.decodeFromString<List<WatchHistoryEntry>>(res.body?.string().orEmpty())
                saveLocalHistory(remote)
                remote
            }
        }.getOrDefault(local)
    }

    suspend fun recordWatchHistory(entry: WatchHistoryEntry) = withContext(Dispatchers.IO) {
        val nowEntry = entry.copy(watchedAt = Instant.now().toString())
        val updated = (listOf(nowEntry) + loadLocalHistory().filterNot { it.mediaKey == nowEntry.mediaKey }).take(40)
        saveLocalHistory(updated)

        val session = getSavedSession() ?: return@withContext
        if (!isConfigured) return@withContext
        runCatching {
            val row = RemoteHistoryUpsert(
                userId = session.userId,
                mediaKey = nowEntry.mediaKey,
                mediaId = nowEntry.mediaId,
                mediaType = nowEntry.mediaType,
                title = nowEntry.title,
                poster = nowEntry.poster,
                backdrop = nowEntry.backdrop,
                rating = nowEntry.rating,
                year = nowEntry.year,
                season = nowEntry.season,
                episode = nowEntry.episode,
                audio = nowEntry.audio,
                watchedAt = nowEntry.watchedAt,
            )
            val req = Request.Builder()
                .url("$supabaseUrl/rest/v1/watch_history?on_conflict=user_id,media_key")
                .header("apikey", supabaseAnonKey)
                .header("Authorization", "Bearer ${session.accessToken}")
                .header("Prefer", "resolution=merge-duplicates")
                .post(json.encodeToString(row).toRequestBody(jsonMediaType))
                .build()
            client.newCall(req).execute().close()
        }
    }

    suspend fun fetchWatchlist(): List<WatchlistEntry> = withContext(Dispatchers.IO) {
        val local = loadLocalWatchlist()
        val session = getSavedSession()
        if (session == null || !isConfigured) return@withContext local
        runCatching {
            val req = Request.Builder()
                .url("$supabaseUrl/rest/v1/watchlist?select=*&order=added_at.desc&limit=50")
                .header("apikey", supabaseAnonKey)
                .header("Authorization", "Bearer ${session.accessToken}")
                .build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@runCatching local
                val remote = json.decodeFromString<List<WatchlistEntry>>(res.body?.string().orEmpty())
                saveLocalWatchlist(remote)
                remote
            }
        }.getOrDefault(local)
    }

    suspend fun toggleWatchlist(entry: WatchlistEntry): Boolean = withContext(Dispatchers.IO) {
        val current = loadLocalWatchlist()
        val exists = current.any { it.mediaKey == entry.mediaKey }
        val updated = if (exists) {
            current.filterNot { it.mediaKey == entry.mediaKey }
        } else {
            listOf(entry.copy(addedAt = Instant.now().toString())) + current
        }
        saveLocalWatchlist(updated)

        val session = getSavedSession()
        if (session != null && isConfigured) {
            runCatching {
                if (exists) {
                    val req = Request.Builder()
                        .url("$supabaseUrl/rest/v1/watchlist?user_id=eq.${session.userId}&media_key=eq.${entry.mediaKey}")
                        .header("apikey", supabaseAnonKey)
                        .header("Authorization", "Bearer ${session.accessToken}")
                        .delete()
                        .build()
                    client.newCall(req).execute().close()
                } else {
                    val row = RemoteWatchlistUpsert(
                        userId = session.userId,
                        mediaKey = entry.mediaKey,
                        mediaId = entry.mediaId,
                        mediaType = entry.mediaType,
                        title = entry.title,
                        poster = entry.poster,
                        backdrop = entry.backdrop,
                        rating = entry.rating,
                        year = entry.year,
                    )
                    val req = Request.Builder()
                        .url("$supabaseUrl/rest/v1/watchlist?on_conflict=user_id,media_key")
                        .header("apikey", supabaseAnonKey)
                        .header("Authorization", "Bearer ${session.accessToken}")
                        .header("Prefer", "resolution=merge-duplicates")
                        .post(json.encodeToString(row).toRequestBody(jsonMediaType))
                        .build()
                    client.newCall(req).execute().close()
                }
            }
        }
        !exists
    }

    private fun loadLocalHistory(): List<WatchHistoryEntry> {
        val raw = prefs.getString("local_history", null) ?: return emptyList()
        return runCatching { json.decodeFromString<List<WatchHistoryEntry>>(raw) }.getOrDefault(emptyList())
    }

    private fun saveLocalHistory(items: List<WatchHistoryEntry>) {
        prefs.edit().putString("local_history", json.encodeToString(items)).apply()
    }

    private fun loadLocalWatchlist(): List<WatchlistEntry> {
        val raw = prefs.getString("local_watchlist", null) ?: return emptyList()
        return runCatching { json.decodeFromString<List<WatchlistEntry>>(raw) }.getOrDefault(emptyList())
    }

    private fun saveLocalWatchlist(items: List<WatchlistEntry>) {
        prefs.edit().putString("local_watchlist", json.encodeToString(items)).apply()
    }

    @Serializable
    private data class AuthCredentials(val email: String, val password: String)

    @Serializable
    private data class AuthResponse(
        @SerialName("access_token") val accessToken: String = "",
        @SerialName("refresh_token") val refreshToken: String = "",
        val user: AuthUser? = null,
    )

    @Serializable
    private data class AuthUser(val id: String = "", val email: String = "")

    @Serializable
    private data class SupabaseError(val msg: String? = null, val message: String? = null)

    @Serializable
    private data class RemoteHistoryUpsert(
        @SerialName("user_id") val userId: String,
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
        @SerialName("watched_at") val watchedAt: String,
    )

    @Serializable
    private data class RemoteWatchlistUpsert(
        @SerialName("user_id") val userId: String,
        @SerialName("media_key") val mediaKey: String,
        @SerialName("media_id") val mediaId: Long,
        @SerialName("media_type") val mediaType: String,
        val title: String,
        val poster: String? = null,
        val backdrop: String? = null,
        val rating: Double = 0.0,
        val year: String = "",
    )
}
