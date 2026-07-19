# Task Board — Frontend (React SPA)

A single-page React app that consumes the [Task API](../task-api) (Express + Mongoose +
MongoDB) and provides a full UI to create, view, update, and delete tasks.

## Features

- **Authentication**: signup and login forms, session persisted via an httpOnly cookie (the
  browser handles it automatically — the app never touches the raw token), and protected routes
  that redirect to `/login` when logged out
- **React functional components + hooks** (`useState`, `useEffect`, `useContext`, and custom
  `useTasks` / `useAuth` hooks for data fetching, mutations, and session state)
- **React Router** for navigation between login, signup, list, detail, create, and edit views,
  with a `ProtectedRoute` wrapper guarding everything except `/login` and `/signup`
- **`fetch`-based API client** with centralized error handling, loading states, and a live
  connection indicator that pings the API's `/health` endpoint
- Board view grouped by status (Pending / In progress / Completed), with inline "advance status"
  and delete actions
- Full task detail page and an edit form reusing the same component as task creation
- Friendly empty states and a clear error banner when the API is unreachable, a request fails, or
  a session has expired (with a link back to login)

## Tech Stack

| Layer      | Choice                    |
|------------|---------------------------|
| Build tool | Vite                      |
| Framework  | React 19 (functional + hooks) |
| Routing    | React Router 6            |
| Data       | Native `fetch`             |
| Auth       | JWT via httpOnly cookie, session managed with React Context |
| Styling    | Plain CSS with design tokens (no framework) |

## Project Structure

```
task-frontend/
├── src/
│   ├── api/
│   │   ├── authApi.js          # fetch wrapper for signup/login/logout/me
│   │   └── tasksApi.js         # fetch wrapper for all Task API calls
│   ├── context/
│   │   └── AuthContext.jsx     # session state: user, loading, login/signup/logout
│   ├── hooks/
│   │   └── useTasks.js         # list state, filters, create/update/delete helpers
│   ├── components/
│   │   ├── Layout.jsx          # sidebar (nav + user card) + outlet shell
│   │   ├── ProtectedRoute.jsx  # redirects to /login when logged out
│   │   ├── ConnectionStatus.jsx # pings /health, shows online/offline
│   │   ├── TaskCard.jsx
│   │   ├── TaskForm.jsx        # shared by create + edit pages
│   │   ├── Badges.jsx          # StatusBadge, PriorityTag
│   │   ├── Loader.jsx
│   │   ├── ErrorBanner.jsx
│   │   └── ConfirmDialog.jsx
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── SignupPage.jsx
│   │   ├── TaskListPage.jsx
│   │   ├── TaskDetailPage.jsx
│   │   ├── TaskCreatePage.jsx
│   │   ├── TaskEditPage.jsx
│   │   └── NotFoundPage.jsx
│   ├── styles/
│   │   ├── tokens.css          # colors, type, layout variables
│   │   └── app.css
│   ├── App.jsx                  # route definitions + AuthProvider
│   └── main.jsx                  # entry point, mounts BrowserRouter
├── .env.example
├── index.html
├── package.json
└── vite.config.js
```

## Getting Started

> **Running everything in Docker instead?** See `../docker-deploy/DEPLOYMENT.md`
> for a `docker-compose.yml` that builds this app, the API, and a MongoDB
> container together behind an Nginx reverse proxy. The steps below are for
> running this app directly with Vite's dev server.


### Prerequisites

- Node.js 18+
- The [Task API](../task-api) backend running (locally or deployed) — this app is a client for
  that API, not a replacement for it.

### Installation

```bash
npm install
```

### Configuration

Copy the example environment file:

```bash
cp .env.example .env
```

| Variable              | Description                              | Default                  |
|------------------------|-------------------------------------------|---------------------------|
| `VITE_API_BASE_URL`   | Base URL of the Task API this app talks to | `http://localhost:3000`  |

If your backend runs on a different port or is deployed remotely, update this value accordingly.

### Run in development

Make sure the backend (`task-api`) is running first (`npm start` in that project, listening on
port 3000 by default), then:

```bash
npm run dev
```

Vite will print a local URL (typically `http://localhost:5173`). Open it in your browser.

### Build for production

```bash
npm run build
npm run preview   # serve the production build locally to test it
```

## How It Talks to the API

All requests go through `src/api/tasksApi.js`, a small wrapper around `fetch` that:

- Reads the base URL from `VITE_API_BASE_URL`
- Automatically parses JSON responses
- Throws a typed `ApiError` (with `status` and `details`) on non-2xx responses or network
  failures, so components can display specific validation messages or a "can't reach the API"
  hint

The `useTasks` hook builds on top of this to manage the task list's loading/error state and keeps
local state in sync after create, update, and delete — no full page reload needed.

## Authentication Flow

- On load, `AuthProvider` calls `GET /api/auth/me`. If it succeeds, the user's session is
  restored (e.g. after a page refresh); if it 401s, they're treated as logged out.
- `ProtectedRoute` wraps every route except `/login` and `/signup`. While the initial session
  check is in flight it shows a loader; once resolved, it either renders the page or redirects to
  `/login` (remembering the page they were headed to, so they land back there after logging in).
- **The app never stores the JWT itself.** Login/signup set an **httpOnly cookie** on the backend
  response; every subsequent `fetch` call includes `credentials: "include"` so the browser
  attaches that cookie automatically. There's no `localStorage`/`sessionStorage` token handling
  in this codebase by design — see the backend's README for why.
- **This requires the backend's `CORS_ORIGIN`** to be set to this app's exact origin (e.g.
  `http://localhost:5173`), not `*` — browsers won't send/accept cookies on wildcard-origin CORS
  responses.

## Notes on Design Decisions

- **Shared `TaskForm`**: create and edit use the exact same form component, just with different
  initial values and submit handlers, to avoid duplicating validation and layout logic.
- **Optimistic-ish updates**: after a successful create/update/delete, local state is patched
  directly from the API's response rather than re-fetching the whole list, so the UI feels
  immediate.
- **Connection status**: a small indicator in the sidebar polls `/health` every 15 seconds so
  it's obvious at a glance whether the backend is reachable — useful when developing both
  projects side by side.
- **Session expiry mid-use**: if a task request comes back `401` (e.g. the token expired while
  the tab was open), the error banner shown on that page includes a "Log in again" link rather
  than silently failing.
- **No CSS framework**: styles are hand-written with CSS custom properties for the color/type
  system, kept in `src/styles/tokens.css` and `src/styles/app.css`.

## Demo Screenshots

_Add screenshots or a short screen recording (GIF) here once you've run the app locally against
your Task API — e.g. the board view, the create form, and the detail page._

## License

MIT
