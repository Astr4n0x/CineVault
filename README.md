<p align="center">
  <img src="./webos/icon.png" alt="CineVault Logo" width="96" />
</p>

<h1 align="center">CineVault</h1>

<p align="center">
  Cross-platform movie, TV series, and anime discovery and streaming across <strong>Web</strong>, <strong>Android Phone</strong>, <strong>Smart Android TV</strong>, and <strong>LG webOS TV</strong>.
</p>

<p align="center">
  <a href="https://cinevalut-ashy.vercel.app/">
    <img src="https://img.shields.io/badge/Official%20Website-cinevalut--ashy.vercel.app-eab308?style=for-the-badge&logo=vercel&logoColor=white" alt="Official Website" />
  </a>
  <a href="https://github.com/Astr4n0x/cinevalut/releases">
    <img src="https://img.shields.io/github/v/release/Astr4n0x/cinevalut?style=for-the-badge&label=Releases&color=2563eb&logo=github" alt="GitHub Releases" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platforms-Web%20%7C%20Android%20%7C%20Android%20TV%20%7C%20LG%20webOS-0f172a?style=flat-square" alt="Supported Platforms" />
  <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TanStack%20Start-Web%20%26%20TV-ff4154?style=flat-square" alt="TanStack Start" />
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/Supabase-Auth%20%26%20Sync-3ecf8e?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
</p>

<p align="center">
  <a href="https://cinevalut-ashy.vercel.app/">Official Website</a> &bull;
  <a href="https://github.com/Astr4n0x/cinevalut/releases">Download Apps</a> &bull;
  <a href="#features">Features</a> &bull;
  <a href="#downloads--device-setup">Device Setup</a> &bull;
  <a href="#architecture">Architecture</a> &bull;
  <a href="#local-development">Local Development</a>
</p>

---

## Official Website & Apps

Visit the official web application directly in any browser at **[cinevalut-ashy.vercel.app](https://cinevalut-ashy.vercel.app/)**.

Native and TV packages for **Android Phone**, **Smart Android TV**, and **LG webOS TV** are published in the **[GitHub Releases](https://github.com/Astr4n0x/cinevalut/releases)** section.

| Platform | Package Format | Where to Get It |
| :--- | :--- | :--- |
| **Web Browser** | Hosted Web App | [cinevalut-ashy.vercel.app](https://cinevalut-ashy.vercel.app/) |
| **Android Phone** | `.apk` | [GitHub Releases](https://github.com/Astr4n0x/cinevalut/releases) |
| **Smart Android TV** | `.apk` | [GitHub Releases](https://github.com/Astr4n0x/cinevalut/releases) |
| **LG webOS TV** | `.ipk` | [GitHub Releases](https://github.com/Astr4n0x/cinevalut/releases) |

---

## Downloads & Device Setup

Expand your device below for step-by-step download and installation instructions.

<details>
<summary><strong>Android Phone — Download &amp; Install (.apk)</strong></summary>

1. Open the **[GitHub Releases](https://github.com/Astr4n0x/cinevalut/releases)** page on your phone's browser.
2. Under **Assets** on the latest release, download the Android `.apk` file.
3. Tap the downloaded `.apk` file from your notification shade or **Files** app.
4. If prompted, allow **Install unknown apps** for your browser or file manager, then tap **Install**.
5. Launch **CineVault** and sign in to sync your watchlist and watch history.

</details>

<details>
<summary><strong>Smart Android TV / Google TV — Download &amp; Sideload (.apk)</strong></summary>

**Option A: Using the Downloader App (Recommended)**
1. Install **Downloader** from the Google Play Store on your Android TV.
2. Open **Settings -> Security & Restrictions -> Unknown Sources** and enable installation for **Downloader**.
3. Open **Downloader** and navigate to `https://github.com/Astr4n0x/cinevalut/releases`.
4. Select the latest release, download the `.apk` under **Assets**, and follow the on-screen prompt to install.

**Option B: Using USB Drive or ADB**
1. Download the `.apk` from **[GitHub Releases](https://github.com/Astr4n0x/cinevalut/releases)** on a computer.
2. Transfer it via USB drive (install with a TV file manager) or via ADB:
   ```sh
   adb connect <TV_IP_ADDRESS>:5555
   adb install cinevault.apk
   ```

</details>

<details>
<summary><strong>LG webOS TV — Download &amp; Install (.ipk)</strong></summary>

1. Download `com.cinevault.tv_1.0.0_all.ipk` from **[GitHub Releases](https://github.com/Astr4n0x/cinevalut/releases)**.
2. Enable **Developer Mode** on your LG TV (via the LG Developer Mode app) or use the **Homebrew Channel**.
3. Install the `.ipk` using either method:
   - **webOS Dev Manager (GUI):** Connect to your TV, click **Install**, and select the downloaded `.ipk` file.
   - **webOS CLI (`ares-cli`):**
     ```sh
     ares-install --device tv com.cinevault.tv_1.0.0_all.ipk
     ares-launch --device tv com.cinevault.tv
     ```

</details>

> [!TIP]
> Sign in with the same account on Web, Android Phone, Android TV, and LG webOS TV to keep your **Watchlist** and **Continue Watching** progress synced automatically.

---

## Features

- **Movies & TV Series Discovery:** Trending hero carousel, genre rows, cast profiles, trailers, watch providers, and paginated browse grids powered by TMDB.
- **Dedicated Anime Catalog:** AniList-powered anime browsing with `SUB` / `DUB` audio switching, episode lists, and multi-mirror playback.
- **Multi-Server Player & Ad-Shield:** Switch between `VidCore`, `VidNest`, `Videasy`, `2Embed`, `ScreenScape`, and `BingeAPI` with a sandboxed Ad-Shield toggle that blocks popups and redirects.
- **Direct Downloads:** External download integration (`vidvault.to`) from movie, series, and player views.
- **Cross-Device Sync:** Email/password and Google OAuth authentication backed by Supabase with Row Level Security.
- **TV-First Navigation:** Dedicated `/tv` interface built for D-pad and LG Magic Remote navigation.

> [!NOTE]
> When Ad-Shield is enabled on third-party embed servers, multiple clicks/taps may occasionally be needed on player controls. If a stream stalls or asks for verification, temporarily toggle Ad-Shield off, start playback, and re-enable it.

---

## Architecture

```mermaid
flowchart LR
    subgraph Clients
        W["Web App (cinevalut-ashy.vercel.app)"]
        M["Android Phone (Expo / React Native)"]
        ATV["Smart Android TV (.apk)"]
        LG["LG webOS TV (.ipk -> /tv)"]
    end

    subgraph Services
        TMDB["TMDB API"]
        ANI["AniList GraphQL"]
        SUPA["Supabase (Auth & PostgreSQL RLS)"]
    end

    W & M & ATV & LG --> TMDB
    W & M & ATV & LG --> ANI
    W & M & ATV & LG --> SUPA
```

---

## Tech Stack

| Surface | Technologies |
| :--- | :--- |
| **Web & LG webOS UI** | TanStack Start, TanStack Router, TanStack Query, React 19, Tailwind CSS v4, Radix UI |
| **Android & Mobile** | Expo (SDK 58), Expo Router, React Native, `react-native-webview`, `expo-auth-session` |
| **Backend & Metadata** | Supabase (Auth + PostgreSQL RLS), TMDB API, AniList GraphQL |

---

## Local Development

<details>
<summary><strong>Project Structure</strong></summary>

```text
cinevalut/
├── src/                # TanStack Start web app & /tv webOS routes
│   ├── components/     # Shared UI & media carousels
│   ├── lib/            # Auth, Supabase, TMDB, Anime, servers, watchlist, history
│   ├── routes/         # File-based routes (web + /tv)
│   └── tv/             # Remote navigation & TV components
├── mobile/             # Expo React Native app (Android & iOS)
│   ├── app/            # Expo Router tabs, detail, and player screens
│   ├── components/     # PosterCard, HeroCarousel, EmbedPlayer, CatalogBrowseScreen
│   └── lib/            # Mobile Supabase auth, TMDB, Anime, servers, storage hooks
├── supabase/           # SQL schema & RLS policies (watch_history, watchlist)
├── webos/              # LG webOS TV manifest, launcher & icons
└── scripts/            # webOS .ipk packaging script
```

</details>

<details>
<summary><strong>Prerequisites &amp; Database Setup (Supabase)</strong></summary>

- Node.js 20+ and npm
- A [TMDB API key](https://www.themoviedb.org/settings/api) (v3 key or v4 bearer token)
- A [Supabase](https://supabase.com/) project

1. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor to create `watch_history` and `watchlist` tables with RLS policies.
2. Under **Authentication -> URL Configuration -> Redirect URLs**, add your web origin (e.g., `http://localhost:3000` and `https://cinevalut-ashy.vercel.app`) plus `cinevault://auth/callback` for mobile OAuth.

</details>

<details>
<summary><strong>Run Web App &amp; Package LG webOS</strong></summary>

1. Copy `.env.example` to `.env` and fill in your credentials:
   ```env
   TMDB_API_KEY=your_tmdb_api_key_here
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
2. Install dependencies and start the dev server:
   ```sh
   npm install
   npm run dev
   ```
3. Build the LG webOS `.ipk` package into `dist-webos/`:
   ```sh
   npm run package:webos
   ```

</details>

<details>
<summary><strong>Run Mobile App (Expo)</strong></summary>

1. Copy `mobile/.env.example` to `mobile/.env` and set your keys:
   ```env
   EXPO_PUBLIC_TMDB_API_KEY=your_tmdb_api_key_here
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
2. Start Expo:
   ```sh
   cd mobile
   npm install
   npx expo start
   ```

</details>

> [!IMPORTANT]
> Never commit `.env`, `mobile/.env`, or generated build artifacts (`dist-webos/`, `mobile/dist/`). All of them are excluded by `.gitignore`.
