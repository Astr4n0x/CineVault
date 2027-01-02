package com.cinevault.tv.player

import android.annotation.SuppressLint
import android.os.Bundle
import android.view.KeyEvent
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.tv.material3.Button
import androidx.tv.material3.ButtonDefaults
import androidx.tv.material3.OutlinedButton
import androidx.tv.material3.Text
import com.cinevault.tv.CineVaultApp
import com.cinevault.tv.data.AnimeAudio
import com.cinevault.tv.data.AnimeRepository
import com.cinevault.tv.data.AnimeStreamServer
import com.cinevault.tv.data.EmbedParams
import com.cinevault.tv.data.MediaType
import com.cinevault.tv.data.Servers
import com.cinevault.tv.data.SupabaseRepository
import com.cinevault.tv.ui.CineVaultColors
import com.cinevault.tv.ui.CineVaultTvTheme

class TvPlayerActivity : ComponentActivity() {

    companion object {
        const val EXTRA_MEDIA_ID = "media_id"
        const val EXTRA_MEDIA_TYPE = "media_type"
        const val EXTRA_TITLE = "title"
        const val EXTRA_SEASON = "season"
        const val EXTRA_EPISODE = "episode"
        const val EXTRA_AUDIO = "audio"
        const val EXTRA_ANI_ID = "ani_id"
        const val EXTRA_MAL_ID = "mal_id"

        private val OVERLAY_PASSTHROUGH_JS = """
            (function() {
              function isTransparentOverlay(el) {
                if (!el || !el.tagName) return false;
                var tag = el.tagName.toUpperCase();
                if (tag === 'VIDEO' || tag === 'BUTTON' || tag === 'INPUT' || tag === 'SVG' || tag === 'PATH' || tag === 'CANVAS') return false;
                var rect = el.getBoundingClientRect();
                var vw = window.innerWidth || 1;
                var vh = window.innerHeight || 1;
                if (rect.width < vw * 0.65 || rect.height < vh * 0.65) return false;
                if (tag === 'A' && (el.getAttribute('target') || '').toLowerCase() === '_blank') return true;
                if (el.children && el.children.length === 0) {
                  var style = window.getComputedStyle(el);
                  var bg = style.backgroundColor || '';
                  if ((bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)' || style.opacity === '0') &&
                      (style.position === 'fixed' || style.position === 'absolute') &&
                      style.backgroundImage === 'none') {
                    return true;
                  }
                }
                return false;
              }
              function passThrough(e) {
                if (isTransparentOverlay(e.target)) {
                  e.target.style.pointerEvents = 'none';
                  if (e.cancelable) e.preventDefault();
                  e.stopPropagation();
                }
              }
              document.addEventListener('pointerdown', passThrough, true);
              document.addEventListener('click', passThrough, true);
            })();
        """.trimIndent()
    }

    private var showControlsState = mutableStateOf(false)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val mediaId = intent.getLongExtra(EXTRA_MEDIA_ID, 0L)
        val mediaType = MediaType.fromWire(intent.getStringExtra(EXTRA_MEDIA_TYPE))
        val title = intent.getStringExtra(EXTRA_TITLE) ?: "CineVault Player"
        val initialSeason = intent.getIntExtra(EXTRA_SEASON, 1)
        val initialEpisode = intent.getIntExtra(EXTRA_EPISODE, 1)
        val initialAudio = if (intent.getStringExtra(EXTRA_AUDIO) == "dub") AnimeAudio.DUB else AnimeAudio.SUB
        val aniId = intent.getLongExtra(EXTRA_ANI_ID, mediaId).takeIf { it > 0 }
        val malId = intent.getLongExtra(EXTRA_MAL_ID, -1L).takeIf { it > 0 }

        val app = application as CineVaultApp
        val supabase = SupabaseRepository(this, app.httpClient)
        val animeRepo = AnimeRepository(app.httpClient)

        setContent {
            CineVaultTvTheme {
                var currentEpisode by remember { mutableIntStateOf(initialEpisode) }
                var currentAudio by remember { mutableStateOf(initialAudio) }
                var selectedServerId by remember { mutableStateOf(supabase.getPreferredServerId()) }
                var adShield by remember { mutableStateOf(supabase.isAdShieldEnabled()) }
                var animeServers by remember { mutableStateOf<List<AnimeStreamServer>>(emptyList()) }
                var activeAnimeUrl by remember { mutableStateOf<String?>(null) }
                var loadingStream by remember { mutableStateOf(mediaType == MediaType.ANIME) }
                val showControls by showControlsState

                LaunchedEffect(mediaType, currentEpisode, currentAudio) {
                    if (mediaType == MediaType.ANIME) {
                        loadingStream = true
                        val resolved = runCatching {
                            animeRepo.fetchEpisodeServers(aniId, malId, currentEpisode, currentAudio)
                        }.getOrDefault(emptyList())
                        animeServers = resolved
                        activeAnimeUrl = resolved.firstOrNull()?.embedUrl
                        loadingStream = false
                    }
                }

                val targetUrl = remember(mediaType, mediaId, initialSeason, currentEpisode, selectedServerId, activeAnimeUrl) {
                    if (mediaType == MediaType.ANIME) {
                        activeAnimeUrl
                    } else {
                        val srv = Servers.getById(selectedServerId)
                        Servers.withAutoplayParam(
                            srv.buildUrl(EmbedParams(mediaType, mediaId, initialSeason, currentEpisode)),
                        )
                    }
                }

                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Color.Black),
                ) {
                    if (loadingStream || targetUrl.isNullOrBlank()) {
                        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            if (loadingStream) {
                                CircularProgressIndicator(color = CineVaultColors.Primary)
                            } else {
                                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                    Text("No stream available for this episode.", color = CineVaultColors.TextSecondary)
                                    Button(onClick = { finish() }) { Text("Exit Player") }
                                }
                            }
                        }
                    } else {
                        TvEmbedWebView(
                            url = targetUrl,
                            adShieldEnabled = adShield,
                            modifier = Modifier.fillMaxSize(),
                        )
                    }

                    if (!showControls) {
                        Box(
                            modifier = Modifier
                                .align(Alignment.TopEnd)
                                .padding(20.dp)
                                .background(Color.Black.copy(alpha = 0.55f), RoundedCornerShape(8.dp))
                                .padding(horizontal = 12.dp, vertical = 6.dp),
                        ) {
                            Text(
                                text = "Press MENU or BACK for Servers & Controls",
                                color = CineVaultColors.TextSecondary,
                                fontSize = 12.sp,
                            )
                        }
                    }

                    AnimatedVisibility(
                        visible = showControls,
                        enter = fadeIn(),
                        exit = fadeOut(),
                        modifier = Modifier.align(Alignment.BottomCenter),
                    ) {
                        PlayerControlsOverlay(
                            title = title,
                            mediaType = mediaType,
                            season = initialSeason,
                            episode = currentEpisode,
                            audio = currentAudio,
                            selectedServerId = selectedServerId,
                            animeServers = animeServers,
                            activeAnimeUrl = activeAnimeUrl,
                            adShield = adShield,
                            onSelectServer = { id ->
                                selectedServerId = id
                                supabase.setPreferredServerId(id)
                            },
                            onSelectAnimeServer = { activeAnimeUrl = it.embedUrl },
                            onPrevEpisode = { if (currentEpisode > 1) currentEpisode -= 1 },
                            onNextEpisode = { currentEpisode += 1 },
                            onToggleAudio = {
                                currentAudio = if (currentAudio == AnimeAudio.SUB) AnimeAudio.DUB else AnimeAudio.SUB
                            },
                            onToggleAdShield = {
                                adShield = !adShield
                                supabase.setAdShieldEnabled(adShield)
                            },
                            onHideControls = { showControlsState.value = false },
                            onExit = { finish() },
                        )
                    }
                }
            }
        }
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_MENU, KeyEvent.KEYCODE_INFO -> {
                showControlsState.value = !showControlsState.value
                return true
            }
            KeyEvent.KEYCODE_BACK -> {
                if (!showControlsState.value) {
                    showControlsState.value = true
                    return true
                }
            }
        }
        return super.onKeyDown(keyCode, event)
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Composable
    private fun TvEmbedWebView(
        url: String,
        adShieldEnabled: Boolean,
        modifier: Modifier = Modifier,
    ) {
        val allowedHost = remember(url) { runCatching { android.net.Uri.parse(url).host.orEmpty() }.getOrDefault("") }

        AndroidView(
            modifier = modifier,
            factory = { ctx ->
                WebView(ctx).apply {
                    layoutParams = ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT,
                    )
                    setBackgroundColor(android.graphics.Color.BLACK)
                    settings.apply {
                        javaScriptEnabled = true
                        domStorageEnabled = true
                        mediaPlaybackRequiresUserGesture = false
                        setSupportMultipleWindows(false)
                        javaScriptCanOpenWindowsAutomatically = false
                        mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
                        userAgentString = settings.userAgentString.replace("; wv", "")
                    }
                    webChromeClient = WebChromeClient()
                }
            },
            update = { webView ->
                webView.webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                        if (!adShieldEnabled) return false
                        val targetHost = request?.url?.host.orEmpty()
                        if (allowedHost.isNotBlank() && targetHost.endsWith(allowedHost)) {
                            return false
                        }
                        return request?.isForMainFrame == true
                    }

                    override fun onPageFinished(view: WebView?, loadedUrl: String?) {
                        super.onPageFinished(view, loadedUrl)
                        if (adShieldEnabled) {
                            view?.evaluateJavascript(OVERLAY_PASSTHROUGH_JS, null)
                        }
                    }
                }
                if (webView.url != url) {
                    webView.loadUrl(url)
                }
            },
        )
    }

    @Composable
    private fun PlayerControlsOverlay(
        title: String,
        mediaType: MediaType,
        season: Int,
        episode: Int,
        audio: AnimeAudio,
        selectedServerId: String,
        animeServers: List<AnimeStreamServer>,
        activeAnimeUrl: String?,
        adShield: Boolean,
        onSelectServer: (String) -> Unit,
        onSelectAnimeServer: (AnimeStreamServer) -> Unit,
        onPrevEpisode: () -> Unit,
        onNextEpisode: () -> Unit,
        onToggleAudio: () -> Unit,
        onToggleAdShield: () -> Unit,
        onHideControls: () -> Unit,
        onExit: () -> Unit,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(
                    Brush.verticalGradient(
                        listOf(Color.Transparent, Color.Black.copy(alpha = 0.92f)),
                    ),
                )
                .padding(horizontal = 48.dp, vertical = 28.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(title, color = CineVaultColors.Text, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                    if (mediaType != MediaType.MOVIE) {
                        Text(
                            text = if (mediaType == MediaType.TV) "Season $season • Episode $episode" else "Episode $episode • ${audio.label}",
                            color = CineVaultColors.Primary,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    if (mediaType != MediaType.MOVIE) {
                        OutlinedButton(onClick = onPrevEpisode) { Text("Prev Ep") }
                        OutlinedButton(onClick = onNextEpisode) { Text("Next Ep") }
                    }
                    if (mediaType == MediaType.ANIME) {
                        OutlinedButton(onClick = onToggleAudio) { Text("Audio: ${audio.label}") }
                    }
                    Button(
                        onClick = onToggleAdShield,
                        colors = ButtonDefaults.colors(
                            containerColor = if (adShield) CineVaultColors.Success else CineVaultColors.Elevated,
                            contentColor = CineVaultColors.Text,
                        ),
                    ) {
                        Text(if (adShield) "Ad-Shield: ON" else "Ad-Shield: OFF")
                    }
                    OutlinedButton(onClick = onHideControls) { Text("Resume") }
                    Button(
                        onClick = onExit,
                        colors = ButtonDefaults.colors(
                            containerColor = CineVaultColors.Danger,
                            contentColor = Color.White,
                        ),
                    ) {
                        Text("Exit")
                    }
                }
            }

            LazyRow(
                contentPadding = PaddingValues(vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                if (mediaType == MediaType.ANIME) {
                    items(animeServers, key = { it.id }) { srv ->
                        val active = srv.embedUrl == activeAnimeUrl
                        Button(
                            onClick = { onSelectAnimeServer(srv) },
                            colors = ButtonDefaults.colors(
                                containerColor = if (active) CineVaultColors.Primary else CineVaultColors.Elevated,
                                contentColor = if (active) CineVaultColors.PrimaryForeground else CineVaultColors.Text,
                            ),
                        ) {
                            Text(srv.name, fontWeight = FontWeight.Bold)
                        }
                    }
                } else {
                    items(Servers.all, key = { it.id }) { srv ->
                        val active = srv.id == selectedServerId
                        Button(
                            onClick = { onSelectServer(srv.id) },
                            colors = ButtonDefaults.colors(
                                containerColor = if (active) CineVaultColors.Primary else CineVaultColors.Elevated,
                                contentColor = if (active) CineVaultColors.PrimaryForeground else CineVaultColors.Text,
                            ),
                        ) {
                            Text(srv.name, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}
