# Production performance comparison

## Measurement status

| Scope | Before | After |
| --- | --- | --- |
| Mobile Lighthouse, all routes | Blocked | Blocked |
| Desktop Lighthouse, all routes | Blocked | Blocked |
| Production build with TypeScript | Passed | Passed |
| Successful page requests | 25/25 | 25/25 |
| Linked static assets fetched successfully | 54/54 | 54/54 |

The sandbox had no cached Lighthouse CLI, refused npm registry access, and denied Chrome's attempt to create its Windows communication channel. No Lighthouse performance score, LCP, FCP, CLS, TBT or Speed Index was obtained. No browser interactions or visual comparisons ran. The 95+ target remains unverified. Navigation audits alone cannot establish field INP. Measure real-user interaction latency at p75 and separately trace project renames, palette opening, switching templates and editor interactions with representative saved data.

## Reproduce with Lighthouse

Run `./client/scripts/lighthouse.ps1` from the repository root in a normal PowerShell session with Chrome, Node and npm registry access. For a shorter comparison use `./client/scripts/lighthouse.ps1 -Routes "/", "/dashboard"`. The script installs Lighthouse in a separate ignored tooling directory. It serves the two saved builds on loopback ports 4781 and 4782, verifies their build IDs, alternates order and uses the standard mobile and desktop performance profiles. The default performs 300 navigations across 25 paths, three per build and device. Raw JSON, runs.csv and medians.csv go under client/.next-profiles/audit/reports-*. Check valid run counts and warnings for failed or redirected navigations. The installer was blocked here, so the end-to-end Lighthouse runner remains unverified.

Both snapshots are local to this workspace under client/.next-profiles/audit/{before,after}. They depend on this checkout's public files and node_modules. Keep these ignored build artifacts private. The build used Next 16.4.6 with temporary worker-thread and in-process TypeScript settings to avoid blocked child-process pipes. Both used the same locally cached next/font CSS faces, weights and WOFF2 files for all seven Google families via a temporary local font response map. The application config retains the original compiler and font settings. Existing workspace edits are part of both snapshots.

## Verified results

| Resource | Before | After |
| --- | ---: | ---: |
| Navbar logo, 1x | 54,302 B | 1,526 B |
| Navbar logo, 2x | 54,302 B | 3,192 B |
| Brand grain freshness | 0 seconds | 86,400 seconds |
| Dashboard preview preload | Browser default | none |

The Next Image endpoint returned these WebP body sizes at 128 and 256 pixels for the original 2,608-pixel PNG displayed at 110 pixels. The logo uses eager discovery. Brand assets use the existing one-day media cache with seven days of stale-while-revalidate. Version paths when replacing assets that must update immediately. The 22,752,277-byte dashboard MP4 keeps its poster and existing in-view playback logic. The preload hint can avoid early fetching, especially offscreen or under reduced motion. It does not establish how many bytes Chrome actually saves.

First-load JavaScript below sums separately gzipped chunks from Next's production route bundle stats. These are build estimates in bytes. Browser caching, prefetches, later dynamic imports, HTML and media are excluded.

| Route | Before | After |
| --- | ---: | ---: |
| / | 296638 | 296661 |
| /pricing | 258082 | 258105 |
| /dashboard | 401228 | 401284 |
| /projects | 346044 | 346148 |
| /templates | 340875 | 340894 |
| /settings | 343593 | 343612 |
| /connections | 342207 | 342226 |
| /billing | 344889 | 344908 |
| /tools/[tool], nine paths | 366548 | 366567 |
| /editor/[projectId] | 401778 | 401778 |
| /login and /signup | 202153 | 202153 |
| /checkout | 194868 | 194868 |
| /auth/callback | 167450 | 167450 |
| /privacy-policy, /refund-policy and /terms | 246866 | 246889 |

HTTP checks covered all nine tools and the routes above. The editor used an unavailable project ID, the callback lacked an OAuth code, and checkout had no authenticated transaction. These checks cover the public shells. They do not verify populated editors, live providers or signed-in workflows.

## Rendering and remaining work

- Project rename input state now lives in the dialog form. Typing no longer updates parent list state. Filter counts use one memoized pass instead of one scan per template. The closed search palette no longer subscribes to every project change or builds search entries.
- The footer reads all letter positions before applying variable font weights to avoid repeated forced layout in the pointer handler. Browser testing should verify the motion, palette focus, rename transitions and preview start.
- JavaScript increased by 0–104 gzip bytes per route. Dashboard and editor remain the largest initial bundles. Shared chunks containing Motion and Supabase Auth weigh about 146 KB and 105 KB uncompressed respectively on home and dashboard. Both support startup behavior. Splitting them without timing evidence could delay animations or signed-in navigation. Inspect Lighthouse unused JavaScript, long tasks, dependency trees, render-blocking CSS and LCP element reports before changing those boundaries.
- Static marketing and dashboard pages, partial editor rendering, self-hosted next/font and existing on-demand media imports remain in place. No analytics or new runtime packages were added. Actual hydration time, request waterfalls, layout shifts and changes to paint timing require browser traces. The prior performance-audit.md covers a different baseline.
