# ARIA — Installing on Android

This package gives you two real paths to an installable Android app. Read
"Which one do I want" first.

## Which one do I want?

- **PWA (Progressive Web App)** — works today, no Android Studio, no build
  tools. Chrome on Android installs it as a real app icon with its own
  window (no browser bar), splash screen, and offline shell. This is what
  most "install my AI assistant on my phone" requests actually need.
- **Native APK (via Capacitor)** — a real `.apk`/`.aab` you could sideload
  or publish to the Play Store. Requires Android Studio and the Android SDK
  installed on *your* computer — that toolchain can't run inside this chat,
  so the steps below are commands you run yourself, once, locally.

Start with the PWA. Move to Capacitor only if you specifically need Play
Store distribution, native device APIs beyond the browser (e.g. background
services), or higher-quality always-on voice.

---

## 1. Deploy the app shell (frontend)

The `index.html`, `manifest.json`, `service-worker.js`, and `icons/` folder
are a static site — deploy them exactly like your other single-file builds:

- Vercel / Netlify: drag the folder in, or `git push` and connect the repo.
- Any static host works (GitHub Pages, Cloudflare Pages, S3, etc.)

Once it's live at a URL, open that URL in **Chrome on your Android phone**.

## 2. Install it on the phone

- Chrome will usually show an **"Install ARIA"** banner automatically
  (the app also shows its own install button top-center once Chrome allows
  it).
- If not: tap the **⋮ menu → Add to Home screen / Install app**.
- It now behaves like a native app: its own icon, launches full-screen, no
  browser chrome, and the shell (UI, fonts, icons) works offline.

## 3. Connect the AI brain (backend)

The app can't call Anthropic's API directly once it's deployed on your own
domain — that requires a secret key, and a key embedded in client-side code
is visible to anyone who opens dev tools. `server/` is a tiny proxy that
keeps the key server-side:

```bash
cd server
npm install
ANTHROPIC_API_KEY=sk-ant-your-key-here npm start
```

Deploy `server/` to any Node host (Render, Railway, Fly.io, a Vercel
serverless function) and set `ANTHROPIC_API_KEY` as an environment
variable there — never in the code.

Then in `index.html`, update this line to point at your deployed backend:

```js
const BRAIN_ENDPOINT = "/api/aria-chat"; // change to your deployed backend URL
```

e.g. `https://your-backend.onrender.com/api/aria-chat`.

Voice input/output (Web Speech API) and the timeline/HUD animation work
with no backend at all — only the "brain" replies need it.

---

## 4. Optional: turn this into a real native APK

Once the PWA works, wrapping it as a native app is mechanical. On your own
machine, with [Node.js](https://nodejs.org) and
[Android Studio](https://developer.android.com/studio) installed:

```bash
npm install -g @capacitor/cli
cd jarvis-pwa
npm init -y
npm install @capacitor/core @capacitor/android
npx cap init "ARIA" "com.yourname.aria" --web-dir="."
npx cap add android
npx cap open android
```

That last command opens the project in Android Studio. From there:
**Build → Build Bundle(s)/APK(s) → Build APK(s)** gives you an installable
`.apk` file, or **Build → Generate Signed Bundle** if you're publishing to
the Play Store.

Native voice quality (e.g. wiring in ElevenLabs' SDK directly, or
background/always-listening wake-word detection) is easiest to add at this
stage, since Capacitor gives you a real native shell around the web app.

---

## What's included

```
jarvis-pwa/
├── index.html          the app (HUD, voice, timeline, brain client)
├── manifest.json        PWA install metadata
├── service-worker.js    offline app-shell caching
├── icons/                app icons (192, 512, maskable 512)
├── server/               backend proxy for the AI brain (holds your API key)
│   ├── server.js
│   └── package.json
└── README.md             this file
```
