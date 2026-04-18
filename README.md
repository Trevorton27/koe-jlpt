# KoeJLPT — Voice-First JLPT Preparation App

KoeJLPT is a full-stack web application for studying Japanese and preparing for the Japanese Language Proficiency Test (JLPT). It combines level-appropriate vocabulary browsing, AI-powered voice conversation practice, and automated pronunciation grading — all adapted to your target JLPT level (N5 through N1).

> **"Koe" (声)** means "voice" in Japanese.

**Live demo:** *(add your deployed URL here)*

---

## What the App Does

| Feature | Description |
|---|---|
| **Vocabulary Study** | Browse curated JLPT word lists by level. Listen to native-quality Japanese pronunciation. Save words and track your progress (Saved → Studying → Difficult → Mastered). |
| **Voice Conversation** | Have a real-time spoken conversation in Japanese with an AI partner called ふみ (Fumi). Choose a topic (shopping, travel, self-introduction, etc.) and your JLPT level — Fumi adapts her Japanese accordingly. Live transcripts with on-demand English translations. |
| **Pronunciation Practice** | Record yourself saying JLPT vocabulary words. The app uses Google's speech recognition to transcribe your audio, compare it against the correct pronunciation, and give you a score out of 100. |
| **Study History** | Review all past conversations with full transcripts. Track your pronunciation attempts and saved vocabulary over time. |
| **Settings** | Connect your own ElevenLabs API key to unlock text-to-speech features. Set your target JLPT level, daily goal, and voice speed. |

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **Styling:** Tailwind CSS v4
- **Auth:** Clerk
- **Database:** PostgreSQL via Prisma v6 (Neon recommended)
- **Voice AI:** ElevenLabs (Conversational AI + TTS)
- **Speech Recognition:** Google Cloud Speech-to-Text
- **Translation:** MyMemory API (free, no key needed)
- **Vocabulary Data:** JLPT Vocab API (free, no key needed)

---

## Prerequisites

Before you start, you will need accounts with the following services. All have free tiers sufficient for personal use and development.

| Service | Purpose | Free Tier |
|---|---|---|
| [Neon](https://neon.tech) | PostgreSQL database | Yes |
| [Clerk](https://clerk.com) | User authentication | Yes |
| [ElevenLabs](https://elevenlabs.io) | Voice AI + TTS | Yes (limited credits) |
| [Google Cloud](https://cloud.google.com) | Speech-to-Text (pronunciation grading) | $300 credit for new accounts |

---

## Step-by-Step Setup Guide

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd koejlpt
```

### 2. Install dependencies

You need [Node.js](https://nodejs.org) version 18 or higher installed. Then run:

```bash
npm install
```

### 3. Copy the environment file

```bash
cp .env.example .env
```

You will fill in the values in `.env` as you complete the steps below.

---

### 4. Set up your database (Neon)

Neon provides free serverless PostgreSQL — no credit card required for the free tier.

1. Go to [neon.tech](https://neon.tech) and create a free account.
2. Click **New Project**, give it a name (e.g. `koejlpt`), and choose a region close to you.
3. Once created, find the **Connection string** on the project dashboard. It looks like:
   ```
   postgresql://username:password@ep-something.region.aws.neon.tech/neondb?sslmode=require
   ```
4. Copy that string into your `.env` file:
   ```
   DATABASE_URL="postgresql://username:password@ep-something.region.aws.neon.tech/neondb?sslmode=require"
   ```

---

### 5. Set up authentication (Clerk)

Clerk handles user sign-up, sign-in, and session management.

1. Go to [clerk.com](https://clerk.com) and create a free account.
2. Click **Create application**.
3. Give it a name (e.g. `KoeJLPT`) and choose **Email** and/or **Google** as sign-in options.
4. On the next screen, Clerk will show you your API keys. Copy them into `.env`:
   ```
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...
   ```
5. Leave the four `NEXT_PUBLIC_CLERK_*_URL` values as-is — they are already correct:
   ```
   NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
   NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
   NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
   NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/onboarding
   ```

---

### 6. Set up ElevenLabs (Voice AI + TTS)

ElevenLabs powers two things: the real-time voice conversation agent (ふみ / Fumi) and the Japanese text-to-speech used throughout the app.

#### 6a. Get your API key

1. Go to [elevenlabs.io](https://elevenlabs.io) and create an account.
2. Click your profile icon (top right) → **Profile + API key**.
3. Copy your API key. It starts with `sk_`.
4. Add it to `.env`:
   ```
   ELEVENLABS_API_KEY=sk_...
   ```
   > This is the **server-side** key used to authenticate the voice agent WebRTC sessions. Users of your app will separately connect their own ElevenLabs API keys in the app's Settings page to unlock TTS features (vocabulary audio, pronunciation reference, etc.).

#### 6b. Create the conversational AI agent (Fumi)

1. In ElevenLabs, go to **Conversational AI** → **Agents** → **Create agent**.
2. Choose **Blank template**.
3. Configure the agent:
   - **Name:** Fumi (or anything you like — users won't see this name)
   - **First message:** Leave blank — the app sends a dynamic system prompt on each session start
   - **System prompt:** Paste the following:
     ```
     You are a friendly Japanese conversation partner for JLPT study. You are an AI voice agent. Introduce yourself as ふみ (Fumi). Speak ONLY in Japanese. Never use English. Always end your response with a question to keep the conversation going.
     ```
     > Note: The app overrides this with a fully dynamic prompt at runtime, so the exact text here is just a fallback.
   - **Voice:** Choose any voice — Sarah or Rachel work well for natural Japanese pronunciation with ElevenLabs multilingual models.
   - **Language:** Japanese
4. Click **Save**, then find your **Agent ID** at the top of the agent page. It looks like `agent_abc123...`.
5. Add it to `.env`:
   ```
   NEXT_PUBLIC_ELEVENLABS_AGENT_ID=agent_...
   ```

---

### 7. Generate an encryption key

User-supplied ElevenLabs API keys are encrypted before being stored in the database. You need to generate a secret key for this.

Run this command in your terminal (Node.js must be installed):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Copy the output (a long string of random characters) into `.env`:

```
USER_SECRET_ENCRYPTION_KEY=<paste output here>
```

> Keep this value secret and never commit it to git. If you lose it, any API keys stored in the database will no longer be decryptable.

---

### 8. Set up Google Cloud Speech-to-Text (Pronunciation Grading)

This is the most involved step. Google Cloud is used to transcribe users' recorded audio and grade their pronunciation.

#### 8a. Create a Google Cloud project

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and sign in with a Google account.
2. Click the project dropdown at the top → **New Project**.
3. Give it a name (e.g. `koejlpt`) and click **Create**.

#### 8b. Enable the Speech-to-Text API

1. In the left sidebar, go to **APIs & Services** → **Library**.
2. Search for **Cloud Speech-to-Text API**.
3. Click it and press **Enable**.

#### 8c. Create a service account

1. Go to **APIs & Services** → **Credentials**.
2. Click **Create Credentials** → **Service account**.
3. Give it a name (e.g. `koejlpt-stt`) and click **Create and continue**.
4. For the role, select **Basic** → **Editor** (or more narrowly, search for **Cloud Speech Client**).
5. Click **Done**.

#### 8d. Download the JSON key

1. On the Credentials page, find your new service account in the list.
2. Click the pencil (edit) icon next to it.
3. Go to the **Keys** tab → **Add Key** → **Create new key**.
4. Choose **JSON** and click **Create**. A `.json` file will download to your computer.

#### 8e. Encode the JSON as base64

The app expects the service account JSON as a base64-encoded string (so it can be stored as a single environment variable).

**On Mac or Linux:**
```bash
base64 -w 0 ~/Downloads/your-service-account-file.json
```

**On Windows (PowerShell):**
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\path\to\your-service-account-file.json"))
```

Copy the entire output (one long line with no spaces) into `.env`:

```
GOOGLE_APPLICATION_CREDENTIALS_JSON=eyJ0eXBlIjoic2Vydmljz...
```

---

### 9. Initialize the database

Run these two commands to set up your database tables:

```bash
npx prisma generate
npx prisma db push
```

`prisma generate` creates the Prisma client. `prisma db push` syncs the schema to your Neon database and creates all the tables.

---

### 10. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. You should see the KoeJLPT landing page.

---

### 11. Connect your ElevenLabs key in the app

After signing in, go to **Settings** and enter your ElevenLabs API key in the **ElevenLabs** section. This unlocks audio playback throughout the app (vocabulary pronunciation, pronunciation practice reference audio, and English translation TTS in conversations). The voice conversation feature itself is available to all signed-in users.

---

## Deploying to Vercel

Vercel is the easiest way to deploy a Next.js app. It's free for personal projects.

### 1. Push your code to GitHub

Create a new repository on [github.com](https://github.com) and push your code:

```bash
git remote add origin https://github.com/your-username/koejlpt.git
git push -u origin main
```

> **Important:** Make sure your `.env` file is in `.gitignore` (it already is). Never push your `.env` file to GitHub — it contains secrets.

### 2. Import the project on Vercel

1. Go to [vercel.com](https://vercel.com) and sign in (you can use your GitHub account).
2. Click **Add New** → **Project**.
3. Find your `koejlpt` repository and click **Import**.
4. Vercel will detect it as a Next.js project automatically.

### 3. Add environment variables

Before clicking Deploy, expand the **Environment Variables** section and add every variable from your `.env` file:

| Variable | Where to find it |
|---|---|
| `DATABASE_URL` | Neon dashboard → Connection string |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk dashboard → API Keys |
| `CLERK_SECRET_KEY` | Clerk dashboard → API Keys |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-up` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` | `/dashboard` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | `/onboarding` |
| `ELEVENLABS_API_KEY` | ElevenLabs → Profile → API key |
| `NEXT_PUBLIC_ELEVENLABS_AGENT_ID` | ElevenLabs → Conversational AI → your agent |
| `USER_SECRET_ENCRYPTION_KEY` | Generated in step 7 above |
| `GOOGLE_APPLICATION_CREDENTIALS_JSON` | Base64-encoded service account JSON from step 8 |
| `NEXT_PUBLIC_JLPT_API_URL` | `https://jlpt-vocab-api.vercel.app` |

### 4. Configure Clerk for your production domain

After your first Vercel deployment, you'll get a URL like `https://koejlpt.vercel.app`.

1. Go to your Clerk dashboard → **Domains**.
2. Add your Vercel URL as a production domain.
3. Clerk will give you new production API keys (starting with `pk_live_` and `sk_live_`).
4. Update the Clerk keys in your Vercel environment variables with the production keys.
5. Redeploy.

### 5. Deploy

Click **Deploy**. Vercel will build and deploy the app. Subsequent pushes to your `main` branch will automatically redeploy.

---

## Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk public key (safe to expose to browser) |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key (server-side only — keep private) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Yes | Route for sign-in page — set to `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Yes | Route for sign-up page — set to `/sign-up` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` | Yes | Redirect after sign-in — set to `/dashboard` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | Yes | Redirect after sign-up — set to `/onboarding` |
| `ELEVENLABS_API_KEY` | Yes | ElevenLabs server key for voice agent WebRTC sessions |
| `NEXT_PUBLIC_ELEVENLABS_AGENT_ID` | Yes | ElevenLabs Conversational AI agent ID |
| `USER_SECRET_ENCRYPTION_KEY` | Yes | 32-byte base64 key for encrypting stored user API keys |
| `GOOGLE_APPLICATION_CREDENTIALS_JSON` | Yes | Base64-encoded Google Cloud service account JSON |
| `NEXT_PUBLIC_JLPT_API_URL` | Yes | Set to `https://jlpt-vocab-api.vercel.app` |

---

## How the "Bring Your Own Key" Model Works

This app uses a **bring your own key (BYOK)** model for ElevenLabs TTS:

- **Voice conversation** (the Fumi agent) uses your server-side `ELEVENLABS_API_KEY` to open authenticated WebRTC sessions. This is the key you set up in step 6a.
- **Text-to-speech** (vocabulary audio, pronunciation reference, and English translation playback) requires each user to connect their own ElevenLabs API key in the app's Settings page. This key is encrypted with `USER_SECRET_ENCRYPTION_KEY` before being stored in the database.

This design means users need an ElevenLabs account to access audio features, while the core voice conversation feature is available to all authenticated users via your server key.

---

## Project Structure

```
src/
├── app/
│   ├── page.tsx                    # Landing page
│   ├── layout.tsx                  # Root layout (Clerk, fonts)
│   ├── (auth)/                     # Sign-in and sign-up pages
│   ├── (protected)/                # All authenticated pages
│   │   ├── dashboard/              # Stats overview + quick actions
│   │   ├── vocab/                  # Vocabulary browser + save/manage
│   │   ├── pronunciation/          # Pronunciation practice + grading
│   │   ├── conversation/           # Topic selection + voice chat
│   │   ├── history/                # Past sessions + transcripts
│   │   ├── settings/               # User preferences + API key
│   │   └── onboarding/             # First-time JLPT level selection
│   └── api/                        # All API route handlers
├── components/
│   ├── ui/                         # Reusable UI components
│   ├── layout/                     # Sidebar + mobile nav
│   └── conversation/               # Voice agent component
├── lib/
│   ├── db.ts                       # Prisma client
│   ├── user.ts                     # Auth helpers
│   ├── elevenlabs.ts               # ElevenLabs TTS + credential resolution
│   ├── encryption.ts               # AES-256-GCM encryption for user secrets
│   ├── google-stt.ts               # Speech-to-text + pronunciation scoring
│   └── jlpt-api.ts                 # JLPT vocabulary API wrapper
├── types/
│   ├── vocab.ts                    # JlptWord type
│   └── conversation.ts             # 15 conversation topics
└── middleware.ts                   # Clerk route protection
```

---

## API Routes

| Route | Method(s) | Purpose |
|---|---|---|
| `/api/vocab` | GET, POST, PATCH, DELETE | Saved vocabulary CRUD |
| `/api/sessions` | GET, POST, PATCH | Study session management |
| `/api/sessions/stats` | GET | Dashboard statistics |
| `/api/sessions/preferences` | GET, POST | User preferences |
| `/api/pronunciation` | GET, POST, PATCH | Pronunciation attempt records |
| `/api/pronunciation/grade` | POST | Grade recorded audio (Google STT) |
| `/api/conversation` | GET, POST, PATCH | Conversation session management |
| `/api/conversation/message` | POST | Save conversation messages |
| `/api/elevenlabs/tts` | POST | Generate Japanese speech (requires user API key) |
| `/api/elevenlabs/signed-url` | GET | WebRTC signed URL for voice agent (requires user API key) |
| `/api/settings/elevenlabs/connect` | POST | Save user's ElevenLabs key (encrypted) |
| `/api/settings/elevenlabs/disconnect` | POST | Remove user's ElevenLabs key |
| `/api/settings/elevenlabs/status` | GET | Check if user has a connected key |
| `/api/translate` | POST | Japanese → English translation (MyMemory) |

All routes require Clerk authentication.

---

## Troubleshooting

**"No ElevenLabs API key connected"**
Go to Settings and connect your ElevenLabs API key. Audio features require this.

**"ElevenLabs agent not configured"**
Check that `NEXT_PUBLIC_ELEVENLABS_AGENT_ID` is set in your `.env` file and matches the agent ID in your ElevenLabs dashboard.

**Database errors on startup**
Make sure you've run `npx prisma generate` and `npx prisma db push` after setting `DATABASE_URL`.

**Pronunciation grading returns an error**
Double-check that `GOOGLE_APPLICATION_CREDENTIALS_JSON` is the full base64 output of your service account JSON file with no line breaks or extra spaces. Also verify the Speech-to-Text API is enabled in your Google Cloud project.

**Clerk redirect errors after sign-in**
Make sure all four `NEXT_PUBLIC_CLERK_*_URL` variables are set correctly. If deploying to Vercel, ensure your domain is added in the Clerk dashboard.

---

## License

MIT
