# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Build route-level React views in `octofit-tracker/frontend/src` and use `src/api/client.ts` for every request. Each view must expose accessible loading, success, empty, and error states.
- Logic tier decision: Keep `/api/*` HTTP handling in Express routes and put data lookup, aggregation, and recommendation behavior in explicit TypeScript services. Validate references and malformed IDs before model operations and return deliberate 4xx responses.
- Data tier decision: Define and validate `User`, `Team`, `Activity`, and `Workout` in Mongoose, keep MongoDB connection behavior shared, and seed stable demo records with upserts that preserve unrelated data.
- Activity tracking approach: Accept `userId`, `teamId`, `type`, and `minutes`; verify both IDs and referenced records exist; create an activity with computed points and an `occurredAt` timestamp.
- Team management approach: Validate the team name and mascot, default members to an empty array, support submitted member IDs, and expose created and listed teams from Mongoose.
- Leaderboard approach: Aggregate `Activity.points` by team, sum each team's points, sort descending, and assign a 1-based rank.
- Workout suggestions approach: Resolve a workout request by seeded user email, derive the user's goal or recent activity focus, choose matching workouts, and explain the first match with an activity or goal-based reason.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — verifies Mongoose validation, representative seed records, and idempotent seed behavior; failures indicate missing schemas or unsafe seed reconciliation.
- API command: `npm run test:api --prefix octofit-tracker/backend` — verifies activity, team, leaderboard, and workout API contracts plus deliberate 4xx handling; failures indicate route or service defects.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — verifies route rendering, shared API usage, loading/empty/error states, and accessible content; failures indicate presentation or fetch integration defects.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — verifies Express and Mongoose TypeScript correctness; failures indicate type or module issues in the backend.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — verifies React TypeScript and Vite production compilation; failures indicate frontend type or bundling issues.

### Manual integration smoke check

Start MongoDB on port `27017`, seed the demo records with `npm run seed --prefix octofit-tracker/backend`, then run `npm run dev --prefix octofit-tracker/backend` and `npm run dev --prefix octofit-tracker/frontend -- --host 0.0.0.0` in separate terminals. Open the Vite app on port `5173` and verify activities, teams, leaderboard rankings, and workout suggestions load from the seeded API. Stop the API and reload a capability to verify the UI displays its accessible error state, then restart the API and confirm requests recover. Keep the API on port `8000` private; the browser should use Vite's `/api` proxy.
