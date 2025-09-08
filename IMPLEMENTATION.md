# 🎮 Practice Credits – Fullstack Implementation & Infrastructure

## 📋 Implementation Summary

End-to-end app with a Minecraft-themed React frontend, a Node/Express + SQLite backend (S3-backed for serverless), and AWS CDK infrastructure (Lambda + API Gateway + S3 + CloudFront + Route 53). Repo-wide linting/formatting and pre-commit hooks are configured.

## 🧭 Monorepo Layout

```
packages/
  backend/           # Express API (TypeScript), SQLite with optional S3 persistence for Lambda
  frontend/          # React (TypeScript), Minecraft-styled UI
  infrastructure/    # AWS CDK v2 (TypeScript) for serverless deployment
```

---

## 🧠 Backend (Node.js + Express + TypeScript)

### Key Features

- Express API with routes for auth, credits, spending, admin, and health.
- Authentication: Google OAuth support (plus demo login), JWT/session handling.
- Persistence: SQLite locally. In Lambda, the DB is mirrored to S3 to persist across cold starts:
  - On startup, the DB downloads from S3 to `/tmp` if `S3_DB_BUCKET` and `S3_DB_KEY` are set.
  - After write-like operations and on close, changes are uploaded back to S3.
- Logging via Winston; structured logs for serverless environments.

### Environment Variables (Backend)

- `S3_DB_BUCKET` – S3 bucket name for database persistence (Lambda).
- `S3_DB_KEY` – Object key in the bucket for the SQLite file (e.g., `db/practice-credits.sqlite`).
- Other typical variables (OAuth secrets, session keys) as per your setup.

### Testing

- Jest + ts-jest for unit/integration tests.
- S3 + SQLite mocked write test using `aws-sdk-client-mock` to avoid real AWS calls.

### Local Development

- Start backend (watch): root script `npm run dev:backend`.
- Build: `npm run build --workspace=packages/backend`.

---

## 🏗️ Infrastructure (AWS CDK v2)

Serverless architecture implemented in `packages/infrastructure`:

- API Backend
  - AWS Lambda (Node.js latest runtime) hosting the Express API.
  - API Gateway REST API fronting the Lambda for `/api/*` routes.
  - S3 DatabaseBucket for SQLite persistence; Lambda has read/write permissions.
  - Lambda gets `S3_DB_BUCKET` and `S3_DB_KEY` as environment variables.

- Frontend Hosting
  - S3 bucket for static React site.
  - CloudFront distribution with:
    - S3StaticWebsiteOrigin for the frontend assets.
    - HttpOrigin that forwards `/api/*` to API Gateway.
  - ACM certificate (us-east-1) for HTTPS on CloudFront.

- DNS
  - Route 53 A-record to point your domain/subdomain at the CloudFront distribution.
  - Domain/subdomain are configurable via CDK context/environment at deploy time.

### CDK Notes

- Deprecations resolved: uses `S3StaticWebsiteOrigin`/`HttpOrigin` instead of deprecated origin classes.
- Certificate created/validated in us-east-1 for CloudFront.

### Deploy (high level)

- Synthesize: (from `packages/infrastructure`)
  - Optional: pass context for domain/subdomain.
  - Deploy to your AWS account.

Example (PowerShell — adjust as needed):

```powershell
# From repo root
cd packages\infrastructure
# Synthesize (optionally pass -c domain=example.com -c subdomain=app)
npm run build ; npx cdk synth
# Deploy (requires AWS credentials)
npx cdk deploy
```

---

## 🏗️ Frontend Architecture (Minecraft-themed)

```
packages/frontend/
├── src/
│   ├── components/
│   │   ├── Navbar/           # Minecraft-styled navigation
│   │   └── ProtectedRoute/   # Authentication guard
│   ├── pages/
│   │   ├── Dashboard/        # Main dashboard with stats
│   │   ├── Activities/       # Activity management
│   │   ├── Login/            # Authentication page
│   │   ├── Leaderboard/      # Rankings & achievements
│   │   ├── Profile/          # User profile & history
│   │   └── Spending/         # Spending flows (books, good games, computer, eBay)
│   ├── contexts/
│   │   ├── AuthContext.tsx   # Authentication state
│   │   └── CreditsContext.tsx# Credit state
│   ├── App.tsx               # Main app component (routes wired)
│   ├── App.css               # Minecraft theme styles
│   └── index.tsx             # App entry point
├── public/                   # Static assets
└── package.json              # Dependencies/scripts
```

### UI Theme Features

- Block-style UI, retro font, pixel-like borders and hover effects.
- Color palette: earth tones to match Minecraft.

### Activity & Spending System

- Activities: household, educational, extracurricular, entrepreneurial (eBay).
- Spending page adds quick spends:
  - Books – 15 pc
  - Good Games – 4 pc
  - Computer – 1500 pc
  - eBay – admin decides; optional client-provided amount supported.
- Categories fetched from backend; requests posted via `apiService.createSpendingRequest`.

### Auth & State

- Demo login flow available; protected routes via `ProtectedRoute`.
- Context API manages auth and credits; toast notifications on actions.

---

## 🧹 Developer Experience

### Linting & Formatting

- ESLint + Prettier at repo root.
- Pre-commit: Husky + lint-staged
  - ESLint --fix on staged JS/TS (excluding `__tests__`).
  - Prettier on staged JSON/MD/CSS/HTML/YAML/etc.

Manual commands (repo root):

```powershell
# Format everything with Prettier
npm run format

# Lint (all workspaces)
npm run lint

# Lint with auto-fix
npm run lint:fix
```

### Local Dev

```powershell
# Install (workspaces)
npm install

# Run both frontend and backend
npm run dev

# Or individually
npm run dev:backend
npm run dev:frontend
```

---

## 🚀 Next Steps

1. Domain + Certificate: Provide Route 53 hosted zone and desired domain/subdomain for CDK; deploy and validate ACM.
2. Backend Secrets: Configure OAuth and session secrets for production.
3. E2E Verification: Exercise auth, activities, credits, and spending against deployed API.
4. Tests: Expand error-path coverage (S3 failures, admin overrides, permission edges).
5. Asset Polish: Add Minecraft-style icons and refine animations.
6. CI: Add CI for lint/build/test and cdk synth.

## 💡 Key Achievements

- Themed UI with protected routes and context-driven state.
- Serverless-ready backend with S3-backed SQLite for Lambda.
- CDK infra for API + static site + CDN + DNS + TLS.
- Repo automation: lint/format on pre-commit to keep code quality high.
