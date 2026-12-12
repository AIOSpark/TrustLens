# Deploy TrustLens on Render

This page describes the steps to host the API and the web app on Render. The
blueprint file `render.yaml` in the repo root describes both services.

The mobile app is not hosted on Render. It only calls the API URL.

## What gets deployed

| Service | Folder | Type | Health check |
| --- | --- | --- | --- |
| `trustlens-api` | `services/api` | Docker (`services/api/Dockerfile`) | `/api/v1/health` |
| `trustlens-web` | `apps/web` | Node (Next.js) | `/` |

## Steps

1. Push this repo to GitHub. The blueprint reads the `main` branch.
2. Open the Render dashboard and choose **New → Blueprint**.
3. Select the TrustLens repo. Render finds `render.yaml` and shows the two
   services.
4. Fill in the secret values (listed below). They are not in git.
5. Click **Apply**. Render builds and starts both services.
6. Wait for the API to show "live". Open
   `https://trustlens-api.onrender.com/api/v1/health` in a browser. You must
   see JSON with `"status":"ok"`.
7. Open the web URL and check that the pages load.

If you change a value later, edit it in the Render dashboard and redeploy.

## Environment variables

Secrets are entered in the Render dashboard under the service's
**Environment** tab. Never commit them to the repo.

### API (`trustlens-api`)

| Name | Value | Secret |
| --- | --- | --- |
| `NODE_ENV` | `production` | no |
| `LOG_LEVEL` | `info` | no |
| `CORS_ORIGINS` | `https://trustlens-web.onrender.com` | no |
| `MONGODB_URI` | your MongoDB Atlas connection string | **yes** |
| `JWT_ACCESS_SECRET` | random text, at least 32 characters | **yes** |
| `JWT_REFRESH_SECRET` | different random text, at least 32 characters | **yes** |
| `AI_PROVIDER_KEY` | key for the AI explanation provider | **yes** |
| `PORT` | set by Render, do not change | no |

`MONGODB_URI` must be set. Without it the API uses an in-memory database and
loses all data when the service restarts.

If the web app uses a custom domain, add that domain to `CORS_ORIGINS`, separated
by commas. The mobile app sends no `Origin` header, so it is not affected by CORS.

Optional API values (defaults are fine): `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`,
`BODY_SIZE_LIMIT`, `MAX_FILE_SIZE_BYTES`, `JWT_ACCESS_TTL_SECONDS`,
`JWT_REFRESH_TTL_DAYS`, `QUOTA_*`.

### Web (`trustlens-web`)

| Name | Value | Secret |
| --- | --- | --- |
| `NODE_ENV` | `production` | no |
| `NEXT_PUBLIC_API_BASE_URL` | `https://trustlens-api.onrender.com/api/v1` | no |
| `NEXT_PUBLIC_PLAY_STORE_URL` | Play Store listing URL | no |
| `NEXT_SUPPORT_EMAIL` | `support@aiospark.in` | no |
| `NEXT_PRIVACY_EMAIL` | `privacy@aiospark.in` | no |

`NEXT_PUBLIC_*` values are baked in at build time. Change them, then redeploy.

## Point the mobile app at the new API

Build the release app with the Render API URL:

```sh
flutter build apk --release \
  --dart-define=API_BASE_URL=https://trustlens-api.onrender.com/api/v1
```

Use the same flag for other targets, for example
`flutter build appbundle --release --dart-define=API_BASE_URL=...`.

The path must end in `/api/v1`. The app stops with a clear error if the value is
missing in a release build.

## Check the deployment

```sh
curl https://trustlens-api.onrender.com/api/v1/health
```

A healthy API returns status code 200 and JSON with `"status":"ok"`.
