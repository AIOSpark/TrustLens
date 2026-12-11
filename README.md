# AIOSpark TrustLens

Personal digital safety platform. Pause. Check. Understand. Then act.

## Quick start

### Install dependencies (from repo root)

```bash
npm install
```

### Run the backend (services/api)

```bash
cd services/api
npm install
npm run setup:dev    # generates .env with random JWT secrets; uses in-memory DB by default
npm run dev
```

`npm run setup:dev` writes `services/api/.env` with random JWT secrets and sets `MONGODB_URI` to the in-memory default. No external accounts needed. The server starts on the port from `.env` (default 3000) and logs `database: in-memory` when no real MongoDB URI is configured.

To use a real MongoDB instance, set `MONGODB_URI` in `services/api/.env` to your Atlas connection string and restart.

### Run the web app (apps/web)

```bash
cd apps/web
npm install
cp .env.example .env
npm run dev
```

### Build the Flutter app (apps/mobile)

```bash
cd apps/mobile
flutter pub get
flutter build apk --debug   # debug APK for Android
```

The debug APK is at `build/app/outputs/flutter-apk/app-debug.apk`. The app connects to the backend at `http://10.0.2.2:3000/api/v1` (Android emulator gateway to the host). For a physical device, change the base URL in `lib/features/message_check/api_client.dart` to your machine's IP.

The app has Message Check, Link Check, and Results screens wired to the real backend, with loading, error, offline, and empty states.

### Run tests

Backend and risk-engine tests use Vitest.

```bash
cd services/api
npm test          # API + risk engine tests (22 API + 12 risk-engine)

cd ../../packages/risk-engine
npm test          # risk engine tests only (12)
```

### Environment variables

See `.env.example` at the repo root and in `services/api`. Do not commit real secrets. The backend reads its environment from `services/api/.env`.

### Project structure

```
trustlens/
├── apps/
│   ├── mobile/   Flutter Android app
│   └── web/      Next.js + TypeScript
├── services/
│   └── api/      Node + TypeScript + Fastify
├── packages/
│   ├── contracts/   Zod schemas for API requests/responses
│   ├── risk-engine/ Deterministic risk engine (pure TS, no AI)
│   ├── shared-types/ Shared TS types
│   └── prompt-library/ AI prompt templates
├── docs/          Implementation-ready M0 + M1 spec
├── scripts/
├── .env.example
└── README.md
```

### Hard rules

- The risk engine is deterministic. It does not call an AI model.
- AI only explains evidence; it does not invent the risk result.
- Four result classes only: high risk, suspicious, uncertain, no known warning found.
- Never show "100% safe".

### License

Internal product development.
