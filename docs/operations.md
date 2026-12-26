# Running Placement Prep

The Render Blueprint reads [render.yaml](../render.yaml) from main. Express serves the client and API on the same origin. GitHub Actions runs the server suite, builds the client and runs browser tests before automatic deployment. The health endpoint is `GET /healthz`. It checks the web process only.

## Request limits

Roadmap, interview and resume generation routes share a 15-minute allowance of 12 requests per user, 30 per IP and 100 per service process. The API returns HTTP 429 with Retry-After when a limit is reached. A request may make up to three model attempts. Counters are in memory and reset on restart. Use a shared store before scaling horizontally.

Each demo session has its own account and a one-hour token. MongoDB TTL indexes clean up its private data asynchronously. The shared question bank is read-only for demos. Demo creation is limited to eight sessions per IP every 15 minutes.

## Timing the dashboard query

Run `npm run benchmark --prefix server` with local MongoDB. The script creates an isolated database with 100 synthetic owners and 100 problems each. It verifies totals for each authenticated GET /api/dsa/stats request. It warms up with 10 requests and measures 200 per concurrency level. The change adds an owner/date index and retrieves only topic and status without constructing full Mongoose documents.

| Concurrent requests | Before p95 | After p95 | Before requests/s | After requests/s |
| --- | ---: | ---: | ---: | ---: |
| 1 | 25.98 ms | 17.15 ms | 60 | 70 |
| 8 | 25.25 ms | 9.33 ms | 472 | 1,222 |

Single local runs on Windows with Node 24.20.0, baseline aff275c. Timings vary by machine and load. These figures exclude Render, Atlas network latency, external APIs and cold starts.

## Counting active accounts

Run `npm run usage --prefix server` with a read-only MONGO_URI supplied privately. This prints aggregate account counts and activity over the last 30 days. An active account has at least one retained new problem, scan or completed interview in the window. Demo and .invalid accounts are excluded. Deleted entries and study-only activity are omitted. Other internal accounts may still count. The report counts accounts. A single person can have several. There is no public reporting endpoint or tracking pixel.

## HTTP and session settings

Serve the production build and API from the same origin over HTTPS. Script and worker policies restrict content sources, framing is disabled and API responses use no-store. Only fingerprinted assets under /assets get a year of immutable caching. Sign-in and signup have separate limits of 30 and 10 requests per IP per 15 minutes. Limits reside in memory on a single instance and reset on restart. Use a shared store before scaling to multiple instances. Client bearer tokens remain in browser storage. Never log them or include them in reports.
