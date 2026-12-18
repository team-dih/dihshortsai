This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Install Bun 1.4.4 and Node.js 20.9 or later. Bun manages dependencies and runs the project scripts. Next.js uses Node.js as its runtime.

```bash
bun install --frozen-lockfile
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Environment

Copy `client/.env.example` to `client/.env.local` for local development. The API runs as Next.js route handlers in `src/app/api`, so there is no separate server to start.

- `GROQ_API_KEY`: used by `POST /api/script` to write scripts with GPT-OSS 120B. Server-only. Each script spends 5 credits, so it also needs the billing variables and `bun db:migrate`.
- `SPEECHIFY_KEY`: used by `POST /api/speech` to generate Speechify voiceovers. It is read only on the server; never prefix it with `NEXT_PUBLIC_`. Voiceovers need a signed-in user with a plan and spend credits, so the billing variables must be set too.
- `ELEVENLABS_SESSION_SECRET`: encrypts the user's ElevenLabs key cookie for `POST /api/elevenlabs`. Required on Vercel or with multiple instances.

In Vercel, set both in the project's Environment Variables. `/api/speech` sets `maxDuration` to 120 seconds to allow for slow Speechify responses.

The editor stores each generated audio clip in IndexedDB. A message's optional `audio` field contains its stable `assetId` and `durationSeconds`; `readMessageAudio(assetId)` returns the local blob without requesting synthesis.

## Social posting

When a render finishes, the editor opens a dialog where the video can be downloaded or posted to YouTube (as a Short), TikTok and Instagram (as a Reel) in one step. Accounts are connected under **Connections** in the dashboard. A platform whose credentials are missing shows as "Not set up"; everything else keeps working.

How it works: the browser uploads the MP4 to Vercel Blob with a short-lived token (`/api/social/upload`), each platform gets it from there (Instagram fetches the URL; YouTube and TikTok receive it from `/api/social/[platform]/publish`), and the file is deleted when every platform has it. OAuth tokens are kept in encrypted httpOnly cookies scoped to `/api/social`, like the ElevenLabs key; the browser never sees them.

Setup (all variables are listed in `.env.example`):

1. **Storage**: create a public Vercel Blob store connected to the project, which adds `BLOB_READ_WRITE_TOKEN`. Set `SOCIAL_SESSION_SECRET` (`openssl rand -hex 32`).
2. **Redirect URIs**: register `https://<your-domain>/api/social/<platform>/callback` (`youtube`, `tiktok`, `instagram`) with each platform. Instagram and TikTok require HTTPS, so for local testing use a tunnel and set `APP_URL` to its origin.
3. **YouTube**: in Google Cloud, enable YouTube Data API v3, configure the OAuth consent screen with the `youtube.upload` and `youtube.readonly` scopes, and create a Web OAuth client. While the consent screen is in Testing, only listed test users can connect. Uploads use the default quota of 100 per day per project.
4. **Instagram**: create a Business-type Meta app, add **Instagram API with Instagram Login**, and request `instagram_business_basic` and `instagram_business_content_publish`. People connect professional (business or creator) accounts; without App Review only accounts with a role on the app can connect. Instagram allows 50 API posts per account per 24 hours.
5. **TikTok**: create an app with Login Kit and the Content Posting API (Direct Post), scopes `user.info.basic` and `video.publish`. Until TikTok audits the app, posts can only be private ("Only me") and a limited number of accounts can post. The post dialog follows TikTok's required posting UX: no default audience, interactions off until chosen, commercial-content disclosure, and the consent notice.

## Tests

Run `bun run build`, then `bun run playwright test` with Playwright Chromium installed, or set `PLAYWRIGHT_CHANNEL=msedge` to use an installed Edge browser. `tests/speech-route.spec.ts` calls the speech route handler directly with a mocked Speechify API.

You can start editing the page by modifying `src/app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
