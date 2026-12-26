# Placement Prep

[Try the live demo](https://dreamweaver19-placement-prep.onrender.com/login) · [Build and tests](https://github.com/dreamweaver19/placement-prep-platform/actions/workflows/verify.yml)

Placement Prep keeps a coding practice log, mock interview feedback and a weekly study plan in one place. The dashboard flags up to three topics where you’ve solved fewer than 70% of the problems you logged.

## A quick walkthrough

Choose **Try live demo** to open a private workspace with sample data. It expires after an hour. The free server may take a minute to wake up.

1. In **DSA Tracker**, mark *Number of Islands* as solved. Return to the dashboard to see how the list of topics changes.
2. In **Study Plans**, pick a company, a role and a daily time budget. Generate a week of practice, check off a task and reload. Each company keeps its own checklist.
3. Open the company’s questions or start a five-question mock interview. The dashboard plots your last seven interview scores.

The eight company tracks use original practice exercises. They don’t represent official hiring processes. Optional LeetCode sync reads a public username and keeps its counts separate from your manual log.

## What the app sends to Gemini

Interview questions and answers, resume text and job details are processed for feedback. Study plans use practice statistics, recent scores and missing skills. Match scores are estimates. Use fictional details in the demo.

PDF text extraction runs in your browser. You can edit the text before submitting it. Scans and interview results are saved in MongoDB.

## Run locally

Use Node.js 24 and a running MongoDB instance. From the repository root, install the React client and Express server.

```sh
npm ci --prefix client
npm ci --prefix server
```

Create `server/.env` with the following settings. Generate a private random value for `JWT_SECRET`. Only the Gemini features require an API key.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/placementprep
JWT_SECRET=
GEMINI_API_KEY=
PORT=5000
```

Run `npm run dev --prefix server` and `npm run dev --prefix client` in separate terminals. Open the local URL printed by Vite. The server seeds the question bank on first use.

## Tests

The tests use temporary databases on local MongoDB at port 27017. Gemini responses are simulated. Run `npm test --prefix server` for the API suite.

For browser tests, set `VITE_API_URL=/api` in `client/.env.local` before building, then run these commands from the repository root.

```sh
cd client
npm run build
npx playwright install chromium
npm run e2e
```

[Operations notes](docs/operations.md) cover deployment from `main`, rate limits, activity reporting and the local dashboard benchmark.
