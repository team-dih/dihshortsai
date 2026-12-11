# Production performance audit

The editor was the largest startup bundle. Its route shell imported all four editor implementations and their preview dependencies before it knew which of the five project templates to display. The initial production build attributed 2,246,096 uncompressed JavaScript bytes to that route. Loading the selected implementation after project hydration reduced the entry to 959,502 bytes (57%). Once the selected editor has loaded, the browser savings are smaller because the active preview still needs its media libraries.

## Measurements

Three fresh desktop Chrome contexts per route and build, on localhost, with default CPU and network speed. Each editor used a seeded project created by its template factory. Values are medians. JavaScript is the sum of encoded response bodies for script resources seen through the observation window, including prefetches. The window ended 700 ms after page load or the first visible Generate Video control for seeded projects. Heap is a point sample in decimal MB. Paint entries missing at the end of the window were excluded. CLS is the maximum observed on the final build.

| Route or seeded project | JS kB | TTFB ms | FCP ms | LCP ms | Heap MB | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| / | 393 to 394 | 8 to 5 | 170 to 196 | 170 to 196 | 7.7 to 7.8 | 0.0014 |
| /pricing | 392 to 393 | 5 to 4 | 111 to 139 | 111 to 139 | 7.2 to 7.2 | 0.0008 |
| /dashboard | 358 to 360 | 5 to 4 | 117 to 175 | 117 to 175 | 8.8 to 9.8 | 0.0110 |
| /projects | 358 to 360 | 5 to 5 | 100 to 89 | 100 to 89 | 7.8 to 8.1 | 0.0000 |
| /templates | 358 to 360 | 4 to 3 | 159 to 89 | 169 to 99 | 7.6 to 7.7 | 0.0000 |
| /settings | 358 to 360 | 6 to 6 | 92 to 100 | 92 to 100 | 8.0 to 8.0 | 0.0000 |
| /billing | 393 to 395 | 3 to 4 | 99 to 90 | 99 to 90 | 7.9 to 8.0 | 0.0000 |
| /connections | 358 to 360 | 4 to 4 | 119 to 81 | 119 to 81 | 7.7 to 8.1 | 0.0006 |
| /editor/perf-missing | 712 to 343 | 7 to 5 | 118 to 98 | 308 to 208 | 9.3 to 8.0 | 0.0000 |
| /editor/fake-text | 712 to 704 | 6 to 4 | 118 to 96 | 328 to 306 | 13.9 to 12.8 | 0.0000 |
| /editor/would-you-rather | 712 to 665 | 4 to 4 | 112 to 90 | 392 to 424 | 14.8 to 16.0 | 0.0000 |
| /editor/auto-captions | 712 to 653 | 5 to 5 | 138 to 101 | 328 to 346 | 11.8 to 11.5 | 0.0000 |
| /editor/story | 712 to 691 | 6 to 4 | 128 to 94 | 380 to 358 | 15.3 to 16.6 | 0.0000 |
| /editor/reddit-stories | 712 to 691 | 5 to 4 | 100 to 102 | 454 to 406 | 16.1 to 17.5 | 0.0000 |

The navigation timer started at the real See pricing click and ended when Playwright observed the pricing heading. Median time was 91 ms before and 86 ms after. These short local runs support a transfer-size improvement for every editor. Timing variation, including higher LCP on some routes, prevents a site-wide speed claim. Shared non-editor routes used about 1.3 kB more encoded JavaScript on the final build.

## Accepted changes

- Moved the editor navigation definitions into a lightweight shared module. Each project loads its matching editor, with Story and Reddit Story sharing one implementation. A missing project loads the existing unavailable view without initializing a video editor. An initial React.lazy/Suspense implementation repeatedly delayed the editor paint in Chrome. The measured revision renders the selected editor when its module resolves and uses the existing loading UI in the meantime.
- Enabled conditional requests for the two allowlisted Whisper runtime assets. Repeat requests previously transferred 486,560 and 5,618 bytes in Chrome. Each now transfers about 300 bytes of headers, with a 304 and zero response-body bytes on the wire. The first requests delivered the same SHA-256 digests before and after. Unknown paths still return 404.
- Added production readiness tests for direct Pricing visits and each of the two Home links. All three passed with the Next.js navigation lock active. The full set of plan headings and navigation were available. Cache Components and Partial Prefetching were already enabled. The build prerendered the marketing and dashboard routes and produced a partial shell for the editor. The current pricing policy satisfied the contract without a cache change.

## Rendering, memory and request paths

Home, Pricing and the seeded editors made zero application API requests during the startup observation window. Connections issued one accounts request. Its same-origin read returned 200 with no-store. Projects use browser storage and IndexedDB. The inspected startup routes contained no database queries to parallelize. Social posting already fans out per-platform uploads after its shared upload prerequisite. Speech generation, provider pagination, publishing and polling depend on user input or upstream responses. Live authenticated provider latency and deployment-region TTFB were outside these measurements.

In seven Home to Pricing to Home cycles, Chrome retained one document. With explicit garbage collection, DOM nodes measured 2,065, 2,060 and 2,060 after cycles 1, 4 and 7. Listener counts stayed at 566. Heap grew from 7.64 to 8.78 MB over that window. This short sample does not establish a leak or steady-state memory usage. During a project rename, the largest sampled interaction per template ranged from 16 to 48 ms. Production-user INP, long-session media memory and field Core Web Vitals remain unmeasured.

## Verification and coverage

Production builds and TypeScript checks passed. Chrome opened, renamed, reloaded and verified persistence for all five editor templates without page errors. The background-picker test passed. The image-reel export test passed after updating it to click the current finished-video dialog's Download MP4 action. The downloaded MP4 contained an audio track. One existing sidebar test still expects a floating 16 px radius, while the application uses an inset sidebar.

The bundle analyzer covered the whole application. Baseline snapshot 2026-12-11T15-02-00-867Z and final release snapshot 2026-12-11T15-15-22-129Z were exported separately. Source inspection traced the synchronous editor imports to the template implementations. The large MP3 and FLAC encoders also appear in the graph of the asynchronous export feature. Counting their graph sizes as startup transfer would overstate the savings. A baseline scan of application client module paths found no server API, provider, session or private-module candidates, and source contained no Server Actions. One generated Turbopack runtime output lacked exact module attribution. The installed bundle skill omitted its referenced graph-method files, so the audit used direct importer tracing and browser transfer measurements. No exhaustive leak or community/min-cut result is claimed.

For the navigation regression suite, set EXPOSE_TESTING_API=1 for both the production build and Playwright run, then run tests/pricing-navigation.spec.ts. The ordinary release build disables the testing API.
