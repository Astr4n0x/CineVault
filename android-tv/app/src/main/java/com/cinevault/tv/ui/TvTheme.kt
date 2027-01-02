package com.cinevault.tv.ui

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.tv.material3.MaterialTheme
import androidx.tv.material3.darkColorScheme

object CineVaultColors {
    val Background = Color(0xFF0C0D14)
    val Card = Color(0xFF151722)
    val Elevated = Color(0xFF1E2130)
    val Primary = Color(0xFFEAB308)
    val PrimaryForeground = Color(0xFF141106)
    val Accent = Color(0xFFE11D48)
    val Text = Color(0xFFF8FAFC)
    val TextSecondary = Color(0xFFCBD5E1)
    val Muted = Color(0xFF94A3B8)
    val Border = Color(0x18FFFFFF)
    val Success = Color(0xFF22C55E)
    val Danger = Color(0xFFEF4444)
}

@Composable
fun CineVaultTvTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = CineVaultColors.Primary,
            onPrimary = CineVaultColors.PrimaryForeground,
            secondary = CineVaultColors.Accent,
            onSecondary = CineVaultColors.Text,
            background = CineVaultColors.Background,
            onBackground = CineVaultColors.Text,
            surface = CineVaultColors.Card,
            onSurface = CineVaultColors.Text,
            surfaceVariant = CineVaultColors.Elevated,
            onSurfaceVariant = CineVaultColors.TextSecondary,
            error = CineVaultColors.Danger,
        ),
        content = content,
    )
}
