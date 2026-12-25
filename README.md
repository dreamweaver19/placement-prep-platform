# 🚀 AI-Powered Placement Prep Platform

[Open the live demo](https://dreamweaver19-placement-prep.onrender.com/) | [Deployment branch](https://github.com/dreamweaver19/placement-prep-platform/tree/deploy/render-free)

## Try the demo

1. Register with a test email and a password of at least eight characters. The free service can take a minute to wake up.
2. Add two coding problems, mark one solved and return to the dashboard to see progress.
3. Filter the question bank by company and reveal an answer. The starter questions are practice examples.
4. Try a mock interview with typed answers or speech in a supported browser. For a resume scan, paste a fictional profile and a target job description.

Gemini processes submitted resume text and interview answers. Use sample data and omit personal details. Scores are model estimates. The app stores practice records and analysis history in MongoDB.

## Architecture

Express serves the Vite build and API on one origin. When the question bank is empty, startup imports 13 practice questions. Repeating the import preserves user contributions and votes. Gemini requests switch models on transient failures, with at most three attempts. Database writes run after generation.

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
