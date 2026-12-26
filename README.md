# 🚀 AI-Powered Placement Prep Platform

[Open the live demo](https://dreamweaver19-placement-prep.onrender.com/) | [Deployment branch](https://github.com/dreamweaver19/placement-prep-platform/tree/deploy/render-free)

## Appearance

Use the moon or sun in the header to switch themes anywhere in the app. The first visit uses the device preference. A manual choice is saved in this browser, including across sign-outs.

## Try the demo

1. Click **Try live demo** for a private, one-hour workspace with sample data, or register with a password of at least eight characters. The free service can take a minute to wake up.
2. Add two coding problems, mark one solved and return to the dashboard to see progress.
3. Filter the question bank by company and reveal an answer. The starter questions are practice examples.
4. Try a mock interview with typed answers or speech in a supported browser. For a resume scan, upload a text-based PDF (5 MB, 10 pages and 20,000 characters maximum) or paste fictional text. Review the extracted text before scanning. Scanned images require OCR outside the app.

Gemini processes submitted resume text and interview answers. Use sample data and omit personal details. Scores are model estimates. The app stores practice records and analysis history in MongoDB.

## Plan your practice

- Open **DSA Tracker** and enter a public LeetCode username. The server reads solved counts and the last ten publicly available accepted submissions. No password or session cookie is required. Totals stay separate from manual entries. Opening the tracker refreshes data older than six hours. Manual refresh uses a one-minute cache. Disconnect removes the saved profile. LeetCode can restrict access or change its public API.
- Open **Study Plans** to choose TCS, Infosys, Wipro, Amazon, Microsoft, Google, Accenture or Cognizant. Each has four practice exercises, a question filter and a mock interview shortcut. Exercises are illustrative and do not claim to reflect official hiring criteria.
- Choose a role and 30, 60, 90 or 120 minutes per day. Gemini builds a seven-day checklist using unfinished topics, recent interview scores, missing skills and optional LeetCode totals. Regenerating replaces the roadmap for that company. Completed practice exercises stay saved separately.

## Architecture

Express serves the Vite build and API on one origin. When the question bank is empty, startup imports 13 practice questions. Repeating the import preserves user contributions and votes. Gemini requests switch models on transient failures, with at most three attempts. Database writes run after generation.

## Delivery and limits

GitHub Actions runs the API integration suite against MongoDB 8 and builds the React client on pushes to main and deploy/render-free, and on pull requests. Render follows deploy/render-free with the checksPass trigger. Set MONGO_URI, JWT_SECRET and GEMINI_API_KEY on the server only.

Roadmap, interview and resume generation routes share a 15-minute allowance of 12 requests per user, 30 per IP and 100 per service process. The API returns HTTP 429 with Retry-After when a limit is reached. A request may make up to three model attempts. Counters are in memory and reset on restart. Use a shared store before scaling horizontally.

Each demo session has its own account and a one-hour token. MongoDB TTL indexes clean up its private data asynchronously. The shared question bank is read-only for demos. Demo creation is limited to eight sessions per IP every 15 minutes.

## Quality and operations

GitHub Actions runs the production build against a local Express server and temporary MongoDB database. Five Playwright flows run at 1280 and 360 pixels in Chromium. They exercise navigation, theme persistence, sign-out, practice entries, study plans, question filters and PDF extraction. Roadmap responses use a fixture. No production account or AI key is required.

After installing both packages and starting local MongoDB, set VITE_API_URL to /api, run `npm run build --prefix client`, then run `npx playwright install chromium` inside client and `npm run e2e` there.

### Dashboard benchmark

Run `npm run benchmark --prefix server` with local MongoDB. The script creates an isolated database with 100 synthetic owners and 100 problems each. It verifies totals for each authenticated GET /api/dsa/stats request. It warms up with 10 requests and measures 200 per concurrency level. The change adds an owner/date index and retrieves only topic and status without constructing full Mongoose documents.

| Concurrent requests | Before p95 | After p95 | Before requests/s | After requests/s |
| --- | ---: | ---: | ---: | ---: |
| 1 | 25.98 ms | 17.15 ms | 60 | 70 |
| 8 | 25.25 ms | 9.33 ms | 472 | 1,222 |

Single local runs on Windows with Node 24.20.0, baseline aff275c. Timings vary by machine and load. These figures exclude Render, Atlas network latency, external APIs and cold starts.

### Private adoption report

Run `npm run usage --prefix server` with a read-only MONGO_URI supplied privately. This prints aggregate account counts and activity over the last 30 days. An active account has at least one retained new problem, scan or completed interview in the window. Demo and .invalid accounts are excluded. Deleted entries and study-only activity are omitted. Other internal accounts may still count. These are account counts, not verified people. There is no public reporting endpoint or tracking pixel.

### Defensive controls

Serve the production build and API from the same origin over HTTPS. Script and worker policies restrict content sources, framing is disabled and API responses use no-store. Only fingerprinted assets under /assets get a year of immutable caching. Sign-in and signup have separate limits of 30 and 10 requests per IP per 15 minutes. Limits reside in memory on a single instance and reset on restart. Use a shared store before scaling to multiple instances. Client bearer tokens remain in browser storage. Never log them or include them in reports.

## Integration tests

Start MongoDB on localhost port 27017 and install server dependencies. Run `npm test --prefix server` from the repository root. The suite creates a uniquely named local database and removes it after testing. Model responses are simulated, so tests need no Gemini key.

## 🛠️ Tech Stack

- **Frontend:** React.js, Tailwind CSS (Custom Glassmorphism UI), Context API, Web Speech API
- **Backend:** Node.js, Express.js, RESTful APIs
- **Database:** MongoDB (Mongoose ORM)
- **AI Integration:** Google Gemini API (`gemini-3.5-flash-lite and gemini-3.1-flash-lite`)

## 🚀 Getting Started

### Prerequisites
- Node.js 24
- MongoDB Database (Local or MongoDB Atlas)
- Google Gemini API Key

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/dreamweaver19/placement-prep-platform.git
   cd placement-prep-platform
   ```

2. **Install Server Dependencies:**
   ```bash
   cd server
   npm install
   ```

3. **Install Client Dependencies:**
   ```bash
   cd ../client
   npm install
   ```

4. **Environment Variables:**
   Create a `.env` file in the `server` directory with the following variables:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   GEMINI_API_KEY=your_gemini_api_key
   ```

5. **Run the Application:**
   Open two terminals.
   
   *Terminal 1 (Backend):*
   ```bash
   cd server
   npm run dev
   ```
   
   *Terminal 2 (Frontend):*
   ```bash
   cd client
   npm run dev
   ```

## 🤝 Contributing
Contributions, issues, and feature requests are welcome!

## 📝 License
This project is open-source and available under the MIT License.
