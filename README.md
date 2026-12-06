# 🎓 LearnMate AI

**Learn Smarter. Grow Faster. Your Learning, Your Way.**

![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![SQLite via libSQL](https://img.shields.io/badge/SQLite-libSQL%20%2F%20Turso-003b57?logo=sqlite&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-22c55e)

An adaptive, AI-powered personal tutor built for **Hackathon Track C — LLM Applications, Problem C3: "A Tutor for Every Learner."**

LearnMate AI discovers what a student actually knows through real assessments, identifies gaps from stored performance data, and continuously reshapes the tutor, roadmap, quizzes and recommendations around that evidence. Every score you see is computed on the backend — never invented by a language model.

---

## 🖼️ A quick look

![LearnMate AI landing page](./public/screenshots/landing.png)

| Dashboard | AI Tutor |
| --- | --- |
| ![Dashboard](./public/screenshots/dashboard.png) | ![AI Tutor](./public/screenshots/tutor.png) |

![My Subjects — open a subject to see coverage, per-topic performance and quick actions](./public/screenshots/my-subjects.png)

| Assessments | Adaptive roadmap |
| --- | --- |
| ![Assessments](./public/screenshots/assessments.png) | ![Roadmap](./public/screenshots/roadmap.png) |

| Analytics | Profile & settings |
| --- | --- |
| ![Analytics](./public/screenshots/analytics.png) | ![Profile](./public/screenshots/profile.png) |

| Dashboard on mobile | Roadmap on mobile |
| --- | --- |
| ![Dashboard mobile](./public/screenshots/dashboard-mobile.png) | ![Roadmap mobile](./public/screenshots/roadmap-mobile.png) |

| Landing — dark theme | Dashboard — dark theme |
| --- | --- |
| ![Landing dark](./public/screenshots/landing-dark.png) | ![Dashboard dark](./public/screenshots/dashboard-dark.png) |

> Screenshots were captured from the running app with a seeded demo account.

---

## ✨ What it does

### 🧑‍🎓 For the student

- **Onboarding that sets the tone** — name, education level, branch, goals, knowledge level and preferred explanation style are stored and used everywhere. What you *study* is chosen afterwards, in My Subjects.
- **My Subjects is the source of truth** — add any subject from an AI-assisted search box (a catalog of ~230 subjects plus live suggestions; press Enter to create one that isn't listed). Each subject appears as a bar with live progress and a red ✕ to remove it. Click a bar to drill in: coverage badges, top-level stats, per-topic performance and Study / Quiz / Assess actions, then step back with *Back to subjects*. Everything else in LearnMate — tutor, assessments, quizzes and roadmap — is gated to this list, both in the UI and on the server.
- **A dashboard built from real records** — learning time, topics completed, average score, streak, weak topics, recent activity and a subject-agnostic "Continue with your learning journey" card with overall progress. New accounts get an honest calibration guide, never fake stats.
- **An AI tutor that remembers** — subject/topic-aware conversations with a persisted history, plus one-click styles: *Explain simply, Give an example, Explain mathematically, Show practical code, Test my understanding*.
- **Smart assessments** — choose subject, topic (or mixed), difficulty, question count and format (MCQ / true-false / short answer). Answers stay hidden until submission; objective scores are computed deterministically on the server, and short answers get qualitative AI feedback.
- **Quizzes tuned to history** — the generator recommends difficulty and topic from your actual past performance, so practice lands where it matters.
- **A living visual roadmap** — pick any subject from the progress bars at the top of the Roadmap tab to see its full path. Every topic moves between *Upcoming → In progress → Completed → Needs practice* as you study and score, with per-topic averages, trends and last-studied dates.
- **Analytics that are computed, not decorated** — score history, study time, subject coverage, strongest/weakest concepts and a searchable, sortable topic table.
- **Learn almost anything** — type any subject (from *Astronomy* to *Art History*) into My Subjects. A new subject's topic list is prepared for you: AI if configured, otherwise live web research via Olostep, otherwise the curated catalog. The roadmap, tutor, assessments and quizzes all follow that prepared list, with sources cited in tutor answers.
- **Full profile control** — edit preferences, goals and password at any time, from the Profile tab. Subjects are managed in My Subjects, not buried in profile settings.
- **Light & dark themes** — a persistent, system-aware theme toggle (landing, auth, onboarding and the app shell). The choice is saved in `localStorage`, applied before first paint so there is no flash, and respected across every page and reload.
- **One obvious next step** — the sidebar's **Start learning** button always takes you to My Subjects, and the app ships with a custom graduation-cap favicon.

### 🧠 Adaptive learning engine (the core)

Every submitted assessment updates `topic_performance` using weighted averages, attempt counts, latest/best scores and a directional trend. The roadmap and recommendation engine then react to the learner's current knowledge level:

| Score band | Knowledge level | What happens |
| --- | --- | --- |
| **85 – 100** | Strong | Advance — harder questions, next topics unlocked |
| **65 – 84** | Proficient | Hold the difficulty, keep building depth |
| **40 – 64** | Developing | Simpler explanations, more examples, extra practice |
| **Below 40** | Foundational | Re-teach from the basics with beginner exercises |

Thresholds are configurable (`ADAPTIVE_STRONG_MIN`, `ADAPTIVE_PROFICIENT_MIN`, `ADAPTIVE_DEVELOPING_MIN`, plus trend deltas) so a school or cohort can tune the pace. AI never decides a numeric grade — it only explains and teaches.

---

## 🧩 AI architecture

Four modular engines, each with validated structured output:

1. **Tutor Engine** — persona/style-aware explanations grounded in the learner profile, topic history and weak areas.
2. **Assessment Engine** — generates validated question sets and evaluates short answers qualitatively.
3. **Learning Analyst** — turns deterministic performance data into strengths, gaps and next steps.
4. **Recommendation Engine** — produces targeted study actions from current weak topics and trends.

Prompts are modular, all AI responses are schema-validated with Zod, and every interactive flow has a graceful fallback for malformed output, provider failures and rate limits.

### 🌐 Web-grounded mode (learn any subject)

With an `OLOSTEP_API_KEY` configured, topics outside the curated curriculum are researched live from the web instead of falling back to generic templates:

- **Dynamic catalog** — a subject added in My Subjects gets a researched topic list on first use (8–12 topics with descriptions) and a seeded roadmap, so it works everywhere: tutor, assessments, quizzes, roadmap, analytics and performance history.
- **Tutor answers** — the Olostep Answers API returns a grounded explanation that keeps your explanation-style preferences, and the reply lists up to four cited source URLs.
- **Assessments & quizzes** — questions are web-researched in the requested format (MCQ / true-false / short answer) and difficulty, then validated. Grading still happens deterministically on the server.
- **Caching** — responses are cached in SQLite (`web_research`) per subject/topic/difficulty/format for `WEB_RESEARCH_TTL_DAYS`, so repeats are instant and don't spend credits.
- **Selection order** — AI key first → web research → offline engine. Which engine actually produced an answer is stored on the record (`source: ai | web | offline`) for auditing, without cluttering the learning UI.

### 🔌 Offline engine (no API key? everything still works)

If neither an AI key nor an Olostep key is configured, LearnMate AI automatically switches to a deterministic offline engine built on the curriculum:

- question generation from concept cards,
- coverage-based grading for short answers,
- styled tutor replies with knowledge checks,
- banded qualitative feedback that follows the same adaptation thresholds.

The fallback is seamless — no banners, no dead ends — and stored records keep the engine that produced each result.

---

## 🛠️ Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, React 19, TypeScript strict) |
| Styling | Tailwind CSS 3.4, custom design system, hand-built SVG/CSS charts, class-based light/dark themes |
| Database | SQLite through [`@libsql/client`](https://github.com/tursodatabase/libsql-client-ts) — local `file:` for development, [Turso](https://turso.tech) for serverless hosting |
| Auth | Cookie sessions (`httpOnly`), bcrypt password hashing, per-user authorization |
| Validation | Zod for request bodies and AI outputs |
| AI | Any OpenAI-compatible chat-completions endpoint (OpenAI, Groq, Together, OpenRouter, local) |
| Web research | Olostep Answers API (optional) |

---

## 🚀 Getting started

**Requirements:** Node.js 20+ (tested on Node 24), npm.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
#    → add your AI key (optional — offline mode works without one)
#    → add your Olostep key (optional — enables web-grounded learning for any subject)

# 3. Run the app
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), create an account, and complete onboarding.

### Production build

```bash
npm run build
npm start
```

The database is created automatically and the curriculum is seeded on first run. With no `TURSO_DATABASE_URL` set, it uses a local libSQL `file:` database at `./data/learnmate.db`. To reset all local data, stop the server and delete the `data/` folder (it is git-ignored).

### Deploying to Vercel (Turso)

Vercel's filesystem is read-only and ephemeral, so a local database file cannot persist there. The app talks to libSQL, so point it at a [Turso](https://turso.tech) database:

```bash
# 1. Install the Turso CLI and sign in (https://docs.turso.tech/cli)
turso auth signup

# 2. Create a database
turso db create learnmate

# 3. Copy the connection URL and create a token
turso db show learnmate --url        # → TURSO_DATABASE_URL
turso db tokens create learnmate     # → TURSO_AUTH_TOKEN

# 4. Add both as Vercel environment variables, then redeploy
```

Set `TURSO_DATABASE_URL` (e.g. `libsql://learnmate-<org>.turso.io`) and `TURSO_AUTH_TOKEN` in the Vercel project settings for Production, Preview and Development. The schema and curriculum seed themselves on the first request. Tokens never leave the server — they are only read by `src/lib/db.ts`.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check with no emit |

---

## 🔐 Environment variables

Copy `.env.example` to `.env.local`. Only server-side code reads these values.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `AI_API_KEY` | No | — | Server-side key for an OpenAI-compatible provider. Without it the app runs in offline mode. `OPENAI_API_KEY` is also accepted. |
| `AI_BASE_URL` | No | `https://api.openai.com/v1` | Chat-completions base URL (e.g. Groq, Together, OpenRouter, local server). |
| `AI_MODEL` | No | `gpt-4o-mini` | Model name understood by the provider. |
| `AI_TIMEOUT_MS` | No | `30000` | Request timeout for AI calls. |
| `AI_MAX_RETRIES` | No | `1` | Retries for transient provider failures. |
| `TURSO_DATABASE_URL` | No | — | libSQL/Turso connection URL used in production. When empty, the app falls back to a local file database. |
| `TURSO_AUTH_TOKEN` | No | — | Turso auth token (server-side only; required when `TURSO_DATABASE_URL` points at Turso). |
| `DATABASE_PATH` | No | `./data/learnmate.db` | Path of the local libSQL `file:` database used when `TURSO_DATABASE_URL` is unset (relative to the project root or absolute). |
| `APP_URL` | No | `http://localhost:3000` | Public base URL used for metadata. |
| `OLOSTEP_API_KEY` | No | — | Server-side [Olostep](https://olostep.com) key enabling web-grounded lessons and questions for any subject. Without it, unknown topics use the offline engine. |
| `OLOSTEP_TIMEOUT_MS` | No | `90000` | Timeout for Olostep Answers requests (web research typically takes ~20s). |
| `WEB_RESEARCH_TTL_DAYS` | No | `14` | How long web-research results are cached in SQLite before re-fetching. |
| `ADAPTIVE_STRONG_MIN` | No | `85` | Advance threshold. |
| `ADAPTIVE_PROFICIENT_MIN` | No | `65` | On-track threshold. |
| `ADAPTIVE_DEVELOPING_MIN` | No | `40` | Practice threshold (below = foundational). |
| `ADAPTIVE_IMPROVING_DELTA` | No | `5` | Score delta that marks a trend as improving. |
| `ADAPTIVE_DECLINING_DELTA` | No | `-5` | Score delta that marks a trend as declining. |

`.env.local`, `.env.*`, and all database files are excluded from version control via `.gitignore`.

---

## 🗂️ Project structure

```
src/
  app/
    (app)/                 # Authenticated area: dashboard, My Subjects, tutor,
                           # assessments, quizzes, roadmap, analytics, profile
    api/                   # Auth, onboarding, My Subjects, tutor, assessments,
                           # quizzes, roadmap, profile, dashboard, suggestions
    login/ register/ onboarding/ page.tsx
  components/              # App shell, workspaces, charts, forms, UI primitives
  lib/
    ai/                    # Provider client, prompts, structured outputs, offline engine
    web/                   # Olostep client + web research cache, questions, tutor answers
    adaptive.ts            # Thresholds, guidance, roadmap sync
    analytics.ts           # Dashboard and analytics aggregation (SQL + DTOs)
    assessment-service.ts  # Question generation, grading, evaluation
    subject-registry.ts    # Dynamic subject/topic creation for "learn anything"
    user-subjects.ts       # Enrollment: add, remove, list, gate features by subject
    subject-catalog.ts     # ~230-subject suggestion index (AI-assisted autocomplete)
    subject-topics.ts      # Prepares a subject's topic list (AI → Olostep → curated)
    tutor-service.ts       # Conversation orchestration and persistence
    auth.ts                # Sessions, password hashing, profile access
    db.ts                  # Schema, seed, SQLite lifecycle
    dto.ts                 # Client-safe data contracts
public/screenshots/        # Real product captures used in this README
```

---

## ✅ Verification highlights

The complete loop was exercised against the running app with real accounts and SQLite data:

- Registration → onboarding (two steps, no subject picking) → redirected to My Subjects → add a subject → personalized dashboard.
- My Subjects verified end-to-end in a real browser: typed "Astronomy" and added it (11 Olostep-researched topics), added "Marine Biology" even without a catalog match (10 researched topics), opened each subject's detail (Back to subjects, stats, coverage badges, per-topic Study/Quiz/Assess links), removed one via the red ✕ confirmation — the bar and its roadmap disappeared, and dashboard/aggregates dropped the subject (topics completed went back to 0/8, no stray completed topic).
- AI tutor conversation with persisted history and every explanation style.
- 10-question mixed assessment: deterministic scoring (30%), banded feedback, per-topic performance updates, roadmap auto-sync (completed / needs practice), recommendations refreshed.
- Quiz with history-based recommended difficulty and topic, plus corrected 65–84% feedback band.
- Roadmap actions (start, mark complete, reopen) update status optimistically and persist; header actions stay flush right at narrow desktop widths.
- Dashboard "Continue with your learning journey" card shows overall progress across all enrolled subjects, not a single subject or topic.
- Analytics charts, topic table filters/sorts and profile edits persisted across reloads; password change, logout, re-login and session-backed route protection all verified.
- Theme toggle verified in a real browser: light → dark, reload and cross-route navigation keep the choice, toggling back to light persists too; no flash of the wrong theme on first paint. Custom favicon served at `/icon.svg` with `200`.
- Web-grounded mode verified end-to-end with a custom subject ("World History"): the subject/topic was created dynamically, a 3-question MCQ assessment was generated from Olostep research (`source: "web"`, real dated facts), graded deterministically at 100%, and the same topic then appeared in the dashboard, roadmap and analytics with a working recommendation link.
- Tutor web mode verified: an unknown topic returned a sourced explanation with cited domains (history.com, britannica.com); repeat requests hit the SQLite cache instead of spending credits.
- Authorization checks: unauthenticated API calls return `401`; users cannot read another user's assessment or conversation; users who haven't onboarded are redirected to onboarding.
- Enrollment gating on the server: creating a tutor conversation or assessment and PATCHing a roadmap for a subject that is not in My Subjects returns `403`; the tutor, assessment, quiz and roadmap pages only offer enrolled subjects and show an add-a-subject empty state otherwise.
- Assessment and quiz pages carry no provider banners — the AI → web → offline fallback stays invisible unless you inspect stored `source` fields.

---

## 📌 Notes & limitations

- This is a hackathon build: cookie sessions plus a single libSQL/Turso database are appropriate for self-hosted or small-team use, not a multi-tenant production deployment.
- Live LLM quality depends on the configured provider/model; without a key the deterministic offline engine is used silently.
- Web research quality depends on Olostep; results are cached for two weeks and invalid fields (`NOT_FOUND`) are filtered out. Each uncached research call takes ~20s and consumes Olostep credits, so the first request for a brand-new topic is noticeably slower.
- Even with web research, grading of objective questions stays deterministic on the server; AI/Olostep content is used for teaching and question generation only.
- Short-answer grading in offline mode uses coverage heuristics; with an AI key it includes qualitative feedback while the numeric score remains deterministic where possible.
- Screenshots in this README were captured from the running app with a seeded demo account.

---

## 📄 License

Released under the [MIT License](./LICENSE). © 2026 Mohit Raj.

---

<p align="center">Built for <strong>Hackathon Track C — LLM Applications</strong> · Problem C3: A Tutor for Every Learner</p>
