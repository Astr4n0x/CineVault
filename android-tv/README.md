# CineVault Android TV

Native Kotlin + Jetpack Compose for TV (`androidx.tv:tv-material`) application built for **all modern Smart Android TVs & Google TVs** (Android 8.0 / API 26 through Android 14+), tuned for both **mid-budget (1.5GB–2GB RAM)** and **flagship** TVs.

## Features
- **10-Foot Leanback UI**: Full D-pad remote navigation (`DPAD` + `BACK` + `MENU`), gold focus rings, overscan-safe 48dp margins, and Leanback launcher banner (`LEANBACK_LAUNCHER`).
- **Mid-Budget TV Performance**: Bounded Coil image memory cache (18% heap) + 80MB disk cache, `w342` posters, hardware-accelerated Compose lists.
- **Full Catalog**: TMDB Movies & Series (Trending, Popular, Top Rated, Genre filters, Search, Seasons & Episodes) + AniList/Yenime Anime (`SUB` / `DUB`).
- **TV Player & Ad-Shield**: Fullscreen hardware-accelerated `WebView` with `FLAG_KEEP_SCREEN_ON`, popup/redirect blocking, overlay passthrough, and D-pad server/episode switcher (`VidCore`, `VidNest`, `Videasy`, `2Embed`, `ScreenScape`, `BingeAPI`).
- **Cross-Device Sync**: Supabase Auth + `watch_history` & `watchlist` sync with local offline fallback.

## Building Locally
1. Copy `local.properties.example` to `local.properties` and set `sdk.dir`, `TMDB_API_KEY`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`.
2. Open `android-tv/` in Android Studio or run `gradle assembleRelease`.
3. Sideload onto your Android TV via ADB:
   ```sh
   adb connect <TV_IP>:5555
   adb install -r app/build/outputs/apk/release/app-release.apk
   ```

## GitHub Actions CI
Push to `main` (or trigger **Build Android TV APK** manually in GitHub Actions) with `TMDB_API_KEY`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY` configured in **Repository Secrets** to download the built `.apk` artifact.
