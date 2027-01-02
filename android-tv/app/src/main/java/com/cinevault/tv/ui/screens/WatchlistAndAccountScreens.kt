package com.cinevault.tv.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.tv.material3.Button
import androidx.tv.material3.ButtonDefaults
import androidx.tv.material3.OutlinedButton
import androidx.tv.material3.Text
import com.cinevault.tv.data.MediaItem
import com.cinevault.tv.data.MediaType
import com.cinevault.tv.data.Servers
import com.cinevault.tv.data.UserSession
import com.cinevault.tv.data.WatchlistEntry
import com.cinevault.tv.ui.CineVaultColors
import com.cinevault.tv.ui.TvPosterCard

@Composable
fun WatchlistScreen(
    watchlist: List<WatchlistEntry>,
    onOpenDetail: (MediaItem) -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(top = 28.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp),
    ) {
        Text(
            text = "My Watchlist",
            color = CineVaultColors.Text,
            fontSize = 28.sp,
            fontWeight = FontWeight.ExtraBold,
            modifier = Modifier.padding(horizontal = 48.dp),
        )
        if (watchlist.isEmpty()) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(
                    text = "Your watchlist is empty. Add movies, series, or anime from any title page.",
                    color = CineVaultColors.Muted,
                    fontSize = 16.sp,
                )
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Adaptive(minSize = 156.dp),
                contentPadding = PaddingValues(horizontal = 48.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(18.dp),
                verticalArrangement = Arrangement.spacedBy(22.dp),
                modifier = Modifier.fillMaxSize(),
            ) {
                items(watchlist, key = { it.mediaKey }) { entry ->
                    val item = MediaItem(
                        id = entry.mediaId,
                        mediaType = MediaType.fromWire(entry.mediaType),
                        title = entry.title,
                        poster = entry.poster,
                        backdrop = entry.backdrop,
                        rating = entry.rating,
                        year = entry.year,
                    )
                    TvPosterCard(item = item, onClick = { onOpenDetail(item) })
                }
            }
        }
    }
}

@Composable
fun AccountScreen(
    session: UserSession?,
    preferredServerId: String,
    adShieldEnabled: Boolean,
    authBusy: Boolean,
    authMessage: String?,
    onSelectServer: (String) -> Unit,
    onToggleAdShield: (Boolean) -> Unit,
    onSignIn: (String, String) -> Unit,
    onSignUp: (String, String) -> Unit,
    onSignOut: () -> Unit,
) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 48.dp, vertical = 32.dp),
        verticalArrangement = Arrangement.spacedBy(24.dp),
    ) {
        item {
            Text(
                text = "Account & TV Settings",
                color = CineVaultColors.Text,
                fontSize = 28.sp,
                fontWeight = FontWeight.ExtraBold,
            )
        }

        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(CineVaultColors.Card)
                    .padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Text(
                    text = "Cross-Device Sync (Supabase)",
                    color = CineVaultColors.Text,
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold,
                )
                if (session != null) {
                    Text(
                        text = "Signed in as ${session.email}",
                        color = CineVaultColors.Success,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Button(onClick = onSignOut) {
                        Text("Sign Out")
                    }
                } else {
                    Text(
                        text = "Sign in to sync your Watchlist & Continue Watching across Web, Mobile, and Android TV.",
                        color = CineVaultColors.TextSecondary,
                        fontSize = 14.sp,
                    )
                    TvInputBox(value = email, onValueChange = { email = it }, placeholder = "Email address")
                    TvInputBox(value = password, onValueChange = { password = it }, placeholder = "Password", isPassword = true)
                    if (!authMessage.isNullOrBlank()) {
                        Text(authMessage, color = CineVaultColors.Primary, fontSize = 13.sp)
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Button(enabled = !authBusy, onClick = { onSignIn(email, password) }) {
                            Text(if (authBusy) "Please wait..." else "Sign In", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(enabled = !authBusy, onClick = { onSignUp(email, password) }) {
                            Text("Create Account")
                        }
                    }
                }
            }
        }

        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(CineVaultColors.Card)
                    .padding(24.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Text(
                    text = "Default Streaming Server",
                    color = CineVaultColors.Text,
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold,
                )
                LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(Servers.all, key = { it.id }) { srv ->
                        val selected = srv.id == preferredServerId
                        Button(
                            onClick = { onSelectServer(srv.id) },
                            colors = ButtonDefaults.colors(
                                containerColor = if (selected) CineVaultColors.Primary else CineVaultColors.Elevated,
                                contentColor = if (selected) CineVaultColors.PrimaryForeground else CineVaultColors.Text,
                            ),
                        ) {
                            Text(srv.name, fontWeight = FontWeight.Bold)
                        }
                    }
                }
                Spacer(modifier = Modifier.height(6.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(16.dp),
                ) {
                    Text(
                        text = "Ad-Shield Popup & Redirect Blocker",
                        color = CineVaultColors.Text,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Button(
                        onClick = { onToggleAdShield(!adShieldEnabled) },
                        colors = ButtonDefaults.colors(
                            containerColor = if (adShieldEnabled) CineVaultColors.Success else CineVaultColors.Elevated,
                            contentColor = CineVaultColors.Text,
                        ),
                    ) {
                        Text(if (adShieldEnabled) "Enabled" else "Disabled", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
private fun TvInputBox(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    isPassword: Boolean = false,
) {
    Box(
        modifier = Modifier
            .width(420.dp)
            .clip(RoundedCornerShape(10.dp))
            .background(CineVaultColors.Elevated)
            .border(1.dp, CineVaultColors.Border, RoundedCornerShape(10.dp))
            .padding(horizontal = 16.dp, vertical = 12.dp),
    ) {
        if (value.isEmpty()) {
            Text(placeholder, color = CineVaultColors.Muted, fontSize = 14.sp)
        }
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            singleLine = true,
            visualTransformation = if (isPassword) PasswordVisualTransformation() else androidx.compose.ui.text.input.VisualTransformation.None,
            textStyle = TextStyle(color = CineVaultColors.Text, fontSize = 15.sp),
            cursorBrush = SolidColor(CineVaultColors.Primary),
            modifier = Modifier.fillMaxWidth(),
        )
    }
}
