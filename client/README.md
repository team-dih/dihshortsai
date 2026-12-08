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

- `SPEECHIFY_KEY`: used by `POST /api/speech` to generate Speechify voiceovers. It is read only on the server; never prefix it with `NEXT_PUBLIC_`.
- `ELEVENLABS_SESSION_SECRET`: encrypts the user's ElevenLabs key cookie for `POST /api/elevenlabs`. Required on Vercel or with multiple instances.

In Vercel, set both in the project's Environment Variables. `/api/speech` sets `maxDuration` to 120 seconds to allow for slow Speechify responses.

The editor stores each generated audio clip in IndexedDB. A message's optional `audio` field contains its stable `assetId` and `durationSeconds`; `readMessageAudio(assetId)` returns the local blob without requesting synthesis.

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
