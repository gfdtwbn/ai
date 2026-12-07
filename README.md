# Heart AI

A Claude-inspired AI workspace and multi-model chat application built with React, TypeScript, Tailwind CSS, Framer Motion, and an Express Node.js API proxy.

## Features

- **Claude-Inspired Editorial UI**: Warm off-white (`#FAF9F6`) light theme, dark charcoal (`#1E1D1B`) dark mode, system theme sync, adjustable font size, and chat density.
- **Auto (Smart Router) & Multi-Model Selector**:
  - **12 Chat Models** (`Asyntai`, `Claude Sonnet 4.5`, `Claude Haiku 5.5`, `GPT-5`, `DeepSeek V3.2`, `DeepSeek V4 Flash`, `Gemini`, `Kaylleno`, `Llama 4 Scout`, `Unlimited Reasoning`, `FeelBetter AI`, `Gita AI`)
  - **6 Image Generation Models** (`Pollinations Flux Unlimited`, `Flux 2 Klein 4B`, `AIArt` models with custom aspect ratios)
  - **20 Utility, Search & Media Tools** (Mail.tm temporary email with live auto-OTP detection, Google Translate + TTS audio, Open-Meteo Weather, Free Dictionary + audio, CoinGecko Crypto Prices, Hacker News, Google News, Wikipedia, Website Screenshot, URL Shortener, GitHub Lookup, Deezer/SoundCloud, QR Code Generator, Password/UUID/SHA-256 Generator, Indian Calendar 2026, Quotes)
- **Local Memory & Profile Preferences**: Claude-style Profile (`name`, `work role`, `personal preferences`) and persistent local Memory with auto-detection and one-click save.
- **Code Artifacts & Live Preview**: Automatic single-file downloads, multi-file `.zip` bundling (`jszip`), and a sandboxed live HTML/CSS/JS/SVG previewer.
- **Secure Backend Proxy**: Node.js/Express server (`server/index.mjs`) keeps upstream endpoints and credentials off the client and serves the built `dist/` bundle in production.

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

- Frontend dev server: `http://localhost:5173`
- Backend API proxy: `http://localhost:3001`

## Production Build & Start

```bash
npm run build
npm run start
```

## Environment Variables

See `.env.example`:

- `ASYNTAI_API_BASE_URL`
- `ASYNTAI_API_ENDPOINT`
- `ASYNTAI_HTTP_METHOD`
- `ASYNTAI_API_AUTH_TOKEN`
- `ASYNTAI_TIMEOUT_MS`
- `PORT`
