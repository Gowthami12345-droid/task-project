# Task API

A simple, production-shaped CRUD REST API for managing **Tasks**, built with
Express, Mongoose, and MongoDB.

## Features

- **Authentication**: signup/login with bcrypt-hashed passwords, JWT sessions delivered via an
  httpOnly cookie, and a `protect` middleware guarding every task route
- Full CRUD: list (with filtering/pagination), get one, create, full update (PUT),
  partial update (PATCH), delete
- Mongoose schema validation (required fields, length limits, enums, custom setters)
- Centralized error handling (validation errors, invalid IDs, duplicate keys, 404s, 500s)
- Structured logging with Winston (console + file transports) and HTTP request
  logging via Morgan
- Security headers (Helmet) and configurable CORS
- Graceful shutdown on SIGINT/SIGTERM, plus safety nets for unhandled
  rejections/exceptions

## Tech Stack

| Layer       | Choice              |
|-------------|---------------------|
| Runtime     | Node.js 18+         |
| Framework   | Express 4           |
| Database    | MongoDB             |
| ODM         | Mongoose 8          |
| Logging     | Winston + Morgan    |
| Security    | Helmet, CORS        |

## Project Structure

```
task-api/
├── src/
│   ├── config/
│   │   └── db.js                # MongoDB connection logic
│   ├── controllers/
│   │   ├── auth.controller.js   # signup, login, logout, me
│   │   └── task.controller.js   # Route handler logic (business logic)
│   ├── middleware/
│   │   ├── auth.js              # `protect` -- verifies JWT, attaches req.user
│   │   └── errorHandler.js      # 404 handler + centralized error handling
│   ├── models/
│   │   ├── Task.js              # Mongoose schema & model (now owned by a User)
│   │   └── User.js              # Mongoose schema: name, email, hashed password
│   ├── routes/
│   │   ├── auth.routes.js       # Express router for /api/auth
│   │   └── task.routes.js       # Express router for /api/tasks (all protected)
│   ├── utils/
│   │   ├── ApiError.js          # Custom operational error class
│   │   ├── logger.js            # Winston logger instance
│   │   └── token.js             # JWT sign/verify + cookie helpers
│   ├── app.js                   # Express app assembly (middleware + routes)
│   └── server.js                # Entry point: connects DB, starts HTTP server
├── postman/
│   └── task-api.postman_collection.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Getting Started

> **Running everything in Docker instead?** See `../docker-deploy/DEPLOYMENT.md`
> for a `docker-compose.yml` that builds this API, the frontend, and a
> MongoDB container together behind an Nginx reverse proxy. The steps below
> are for running this API directly with Node/npm.


### Prerequisites

- Node.js 18 or later
- A running MongoDB instance (local install, Docker container, or MongoDB Atlas)

### Installation

```bash
git clone <your-repo-url>
cd task-api
npm install
```

### Configuration

Copy the example environment file and fill in your values:

```bash
cp .env.example .env
```

| Variable       | Description                                              | Example                                    |
|----------------|-----------------------------------------------------------|---------------------------------------------|
| `PORT`         | Port the HTTP server listens on                          | `3000`                                      |
| `NODE_ENV`     | Environment mode                                          | `development` / `production`                |
| `MONGODB_URI`  | MongoDB connection string                                 | `mongodb://127.0.0.1:27017/task_api`        |
| `CORS_ORIGIN`  | Comma-separated frontend origin(s) allowed to make credentialed requests. **Must be a real origin, not `*`**, since auth relies on cookies. | `http://localhost:5173` |
| `LOG_LEVEL`    | Winston log level                                          | `info`                                      |
| `JWT_SECRET`   | Secret used to sign/verify auth tokens. Long & random; keep out of git. | `openssl rand -base64 48` output |
| `JWT_EXPIRES_IN` | How long a login session stays valid                    | `7d`                                        |

### Running MongoDB locally (optional, via Docker)

```bash
docker run -d --name task-mongo -p 27017:27017 mongo:7
```

### Run the server

```bash
# Development (auto-restart on file changes)
npm run dev

# Production
npm start
```

The API will be available at `http://localhost:3000`. A health check is
available at `GET /health`.

## Authentication

All task endpoints (`/api/tasks/*`) now require a logged-in user. Auth uses JWTs delivered as an
**httpOnly cookie** (the browser stores and sends it automatically; client-side JS cannot read
it, which mitigates token theft via XSS). A `Bearer` token in the `Authorization` header also
works, for non-browser clients like Postman or scripts.

Base path: `/api/auth`

| Method | Path      | Auth required | Description                          |
|--------|-----------|----------------|----------------------------------------|
| POST   | `/signup` | No             | Create an account, logs you in (sets cookie) |
| POST   | `/login`  | No             | Log in with email + password, sets cookie |
| POST   | `/logout` | No             | Clears the auth cookie                  |
| GET    | `/me`     | Yes            | Returns the currently authenticated user |

**Signup / Login request body:**
```json
{ "name": "Gowthami Ravuri", "email": "gowthami@example.com", "password": "at-least-8-chars" }
```
(`name` is not required for `/login`.)

**Successful response** (signup or login):
```json
{
  "success": true,
  "data": { "id": "...", "name": "...", "email": "...", "createdAt": "...", "updatedAt": "..." },
  "token": "eyJhbGciOi..."
}
```
The `token` field is also returned in the JSON body (in addition to the cookie) so that non-browser
clients that can't rely on cookies can use it as a `Bearer` token.

Each task document now has an `owner` field pointing at the user who created it, and every task
route is scoped to `req.user` — one user can never see or modify another user's tasks.

### Security notes (where tokens live, and common pitfalls)

- **Token storage**: this API sets the JWT as an **httpOnly, `sameSite` cookie** rather than
  returning it for the frontend to store in `localStorage`/`sessionStorage`. httpOnly cookies
  can't be read by JavaScript, so a successful XSS injection can't simply steal the token the way
  it could if it were sitting in `localStorage`. This is the option recommended by the task brief
  and is the safer default for a browser-based frontend.
- **CSRF trade-off**: cookie-based auth reintroduces CSRF risk (a malicious site could trigger a
  request that includes the cookie automatically). This project mitigates that with
  `sameSite: 'lax'` in development and expects `sameSite: 'none'; secure: true` behind HTTPS in
  production, plus a CORS allow-list (no wildcard) so only your known frontend origin can make
  credentialed requests. For a production system handling sensitive data, add a dedicated CSRF
  token as well.
- **Don't use a wildcard CORS origin with credentials.** Browsers refuse to combine
  `Access-Control-Allow-Origin: *` with `credentials: true`. `CORS_ORIGIN` in `.env` must be your
  actual frontend URL(s), comma-separated if there's more than one.
- **Password storage**: passwords are hashed with **bcrypt** (cost factor 12) before being saved;
  the plaintext password is never stored or logged. The schema also marks `password` as
  `select: false` so a normal `find()`/`findById()` never accidentally returns the hash — it must
  be explicitly requested with `.select('+password')`, which only the login handler does.
- **Generic auth errors**: login returns the same "Invalid email or password" message whether the
  email doesn't exist or the password is wrong — this avoids leaking which emails are registered
  (user enumeration).
- **Token expiry**: tokens expire after `JWT_EXPIRES_IN` (default 7 days). There's no refresh-token
  rotation in this project; for longer-lived sessions or the ability to revoke a single session
  early, add a refresh-token flow backed by a server-side token store/deny-list.
- **Secrets**: `JWT_SECRET` must be a long, random value kept out of version control (see
  `.env.example` — never commit the real `.env`). Rotate it if it's ever exposed; doing so
  invalidates all existing sessions.

## API Reference

Base path: `/api/tasks` (all endpoints below require authentication — see above)

### Task Object

```json
{
  "id": "665f1c2e8b1a4c0012345678",
  "title": "Write documentation",
  "description": "Document all API endpoints",
  "status": "pending",
  "priority": "medium",
  "dueDate": "2026-08-01T00:00:00.000Z",
  "tags": ["docs", "backend"],
  "completed": false,
  "owner": "665f1a1a8b1a4c0012345600",
  "createdAt": "2026-07-16T10:00:00.000Z",
  "updatedAt": "2026-07-16T10:00:00.000Z"
}
```

| Field         | Type      | Required | Notes                                              |
|---------------|-----------|----------|-----------------------------------------------------|
| `title`       | String    | Yes      | 3–120 characters                                    |
| `description` | String    | No       | Up to 1000 characters                               |
| `status`      | String    | No       | One of `pending`, `in-progress`, `completed` (default `pending`) |
| `priority`    | String    | No       | One of `low`, `medium`, `high` (default `medium`)   |
| `dueDate`     | Date      | No       | ISO 8601 date string                                |
| `tags`        | [String]  | No       | Stored lowercase & trimmed                          |
| `completed`   | Boolean   | No       | Default `false`                                     |
| `owner`       | ObjectId  | Set automatically | The authenticated user who created the task; read-only |

### Endpoints

#### List tasks

```
GET /api/tasks
```

Query params (all optional):

- `status` — filter by status
- `priority` — filter by priority
- `completed` — `true` / `false`
- `page` — default `1`
- `limit` — default `20`, max `100`
- `sort` — Mongoose sort string, default `-createdAt`

Response `200`:

```json
{
  "success": true,
  "data": [ /* array of task objects */ ],
  "pagination": { "total": 42, "page": 1, "limit": 20, "totalPages": 3 }
}
```

#### Get a single task

```
GET /api/tasks/:id
```

`200` on success, `404` if not found, `400` if `:id` is not a valid ObjectId.

#### Create a task

```
POST /api/tasks
Content-Type: application/json

{
  "title": "Write documentation",
  "priority": "high"
}
```

`201` on success with the created task. `400` on validation failure.

#### Full update (replace)

```
PUT /api/tasks/:id
Content-Type: application/json

{
  "title": "Write documentation v2",
  "description": "Updated scope",
  "status": "in-progress",
  "priority": "high"
}
```

Runs full schema validation. `200` on success, `404` if not found, `400` on
validation failure.

#### Partial update

```
PATCH /api/tasks/:id
Content-Type: application/json

{
  "status": "completed",
  "completed": true
}
```

Only provided fields are changed. `200` on success, `404` if not found,
`400` if body is empty or fails validation.

#### Delete a task

```
DELETE /api/tasks/:id
```

`200` on success with the deleted task, `404` if not found.

### Error Response Shape

All errors follow the same shape:

```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "details": ["Title must be at least 3 characters long"]
  }
}
```

| Status | Meaning                                    |
|--------|---------------------------------------------|
| 400    | Validation error / invalid ObjectId / empty PATCH body |
| 404    | Resource or route not found                |
| 409    | Duplicate key conflict                     |
| 500    | Unexpected server error                    |

## Testing the API

A ready-to-import Postman collection is included at
`postman/task-api.postman_collection.json`. It uses collection variables
`baseUrl` (default `http://localhost:3000`), `testEmail` / `testPassword`, and
automatically captures the login token into `authToken` and a created task's
`id` into `taskId` for use in subsequent requests.

Import steps:

1. Open Postman → **Import** → select the JSON file (or drag-and-drop).
2. Optionally adjust the `baseUrl` collection variable if your server runs
   elsewhere.
3. Run **Auth → Signup** first (or **Auth → Login** if the account already
   exists) — this populates `authToken`, which every task request sends as an
   `Authorization: Bearer` header.
4. Run **Create Task** so `taskId` is populated, then run the other task
   requests in any order.
5. Try **Error Sample - No Auth Token** to see the 401 you get without a
   token, and **Auth → Error Sample - Wrong Password** to see login's generic
   invalid-credentials message.

You can also use `curl`, e.g.:

```bash
# 1. Sign up (or log in) to get a token
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Gowthami Ravuri","email":"gowthami@example.com","password":"supersecret123"}'

# 2. Use the returned "token" value as a Bearer token for task requests
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <paste-token-here>" \
  -d '{"title":"Write documentation","priority":"high"}'
```

## Notes on Design Decisions

- **PUT vs PATCH**: `PUT` is treated as a full update and runs the same
  validators as creation (minus re-checking immutable fields); `PATCH` uses
  `$set` so only supplied fields are validated/changed.
- **Error handling** is centralized in `middleware/errorHandler.js` via three
  stages: `notFoundHandler` (catches unmatched routes) →
  `errorConverter` (normalizes Mongoose/Mongo errors into a consistent shape)
  → `errorHandler` (final JSON response + logging).
- **Logging**: Winston writes structured logs to console and to
  `logs/combined.log` / `logs/error.log`; Morgan's HTTP access logs are piped
  through the same logger.
- Stack traces are only included in error responses when `NODE_ENV=development`
  and the error was not a known operational error.

## License

MIT
