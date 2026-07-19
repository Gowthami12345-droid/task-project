# Deployment Notes

This folder contains everything needed to run the whole stack (MongoDB +
Task API + Task Board frontend) as containers, either locally with Docker
Compose or on a cloud provider.

## Folder layout this expects

```
your-project-folder/
├── task-api/            <- the backend (already has a Dockerfile)
├── task-frontend/        <- the frontend (already has a Dockerfile)
└── docker-deploy/         <- this folder
    ├── docker-compose.yml
    ├── .env.example
    └── reverse-proxy/
        └── nginx.conf
```

**Important:** `task-api` and `task-frontend` must be named exactly that
(no ` (1)`, no extra folders) and must sit as plain siblings of this
`docker-deploy` folder — `docker-compose.yml` uses relative paths
(`./task-api`, `./task-frontend`) as build contexts. If your folders have
been renamed by Windows (e.g. `task-api (1)`), rename them back to
`task-api` and `task-frontend` before running Compose.

## What gets built

| Container        | What it is                                            | Reachable at            |
|-------------------|--------------------------------------------------------|---------------------------|
| `mongo`           | Official MongoDB image, data persisted in a named volume | internal only            |
| `server`          | Task API (Express + Mongoose), built from `task-api/Dockerfile` | internal only (via proxy) |
| `client`          | Task Board frontend, built (`vite build`) then served by Nginx | internal only (via proxy) |
| `reverse-proxy`   | Nginx, routes `/api/*` to `server` and everything else to `client` | **http://localhost** (port 80) |

Only `reverse-proxy` is published to your machine, on port 80. Because the
browser only ever talks to that one origin, **there's no CORS to configure
and cookies work without any cross-origin cookie complications** — a
deliberate simplification versus running frontend and backend dev servers
on two different ports.

## Running it locally

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running (includes `docker compose`)

### Steps

```bash
cd docker-deploy
cp .env.example .env
```

Edit `.env` and set:
- `MONGO_ROOT_PASSWORD` — any real password (this is only used inside Docker's private network, but don't leave the placeholder)
- `JWT_SECRET` — a long random string

Then build and start everything:

```bash
docker compose up --build
```

First run takes a few minutes (downloading base images, installing
dependencies, building the frontend). Once you see the `reverse-proxy`
container running, open:

```
http://localhost
```

You should land on the Task Board login page. Sign up, and you're using
the full stack — frontend, API, and a MongoDB container — all talking to
each other inside Docker.

To stop everything:
```bash
docker compose down
```
Add `-v` (`docker compose down -v`) if you also want to wipe the MongoDB
data volume and start fresh next time.

### Useful commands while it's running

```bash
docker compose ps                 # see all containers and their status
docker compose logs -f server     # tail the API's logs
docker compose logs -f mongo      # tail MongoDB's logs
docker compose exec mongo mongosh -u <user> -p   # open a Mongo shell inside the container
```

## Rebuilding after code changes

Compose caches image layers, so a plain `docker compose up --build` after
editing source files only re-runs the steps affected by what changed
(usually fast). If you change `.env` values, restart with:

```bash
docker compose up -d --force-recreate
```

## Deploying to a cloud provider

You have two realistic paths. Which one fits depends on whether you want
to keep using MongoDB Atlas (recommended, since you already have data
there) or run Mongo as a container in the cloud too.

### Recommended: keep MongoDB Atlas, deploy client + server as separate services

Running a stateful database as a plain container on most platforms (Render,
Railway, a bare EC2 instance) means you're responsible for backups, disk
persistence, and scaling it yourself. Atlas already handles all of that for
free at this scale. So in production, most teams do:

- **Database**: MongoDB Atlas (already set up)
- **API**: deployed from `task-api/Dockerfile`
- **Frontend**: deployed from `task-frontend/Dockerfile`, or as static files

This means in the cloud you deploy 2 containers instead of 4 — skip the
`mongo` service entirely, and point `MONGODB_URI` at your existing Atlas
connection string instead.

#### Option A — Render.com (simplest, generous free tier)

1. Push this repo to GitHub (`task-api` and `task-frontend` as their own
   repos, or one monorepo — either works).
2. On [render.com](https://render.com) → **New +** → **Web Service**.
3. For the **API**: connect the `task-api` repo, Render auto-detects the
   `Dockerfile`. Set environment variables in the Render dashboard:
   `MONGODB_URI` (your Atlas string), `JWT_SECRET`, `JWT_EXPIRES_IN`,
   `CORS_ORIGIN` (set this to your frontend's Render URL once you have it),
   `COOKIE_SECURE=true` (Render serves HTTPS by default, so cookies can be
   secure again here — unlike the local Docker/HTTP setup).
4. For the **frontend**: another **New Web Service**, connect
   `task-frontend`, Render detects its `Dockerfile`. Add a build argument
   `VITE_API_BASE_URL` set to your API's Render URL (e.g.
   `https://task-api-xxxx.onrender.com`) — Render's dashboard has a "Build
   Arguments" section for Docker services.
5. Once both are live, update the API's `CORS_ORIGIN` to the frontend's
   final URL and redeploy the API.
6. Render gives you a public URL like `https://task-board-xxxx.onrender.com`
   for the frontend — that's what you'd share/submit.

#### Option B — Railway.app

Very similar flow to Render: connect the repo, Railway detects the
Dockerfile, you set the same environment variables in its dashboard, and
it gives you a public `*.up.railway.app` URL per service. Railway can also
run a `docker-compose.yml`-like multi-service project directly from one
repo if you prefer to keep everything together.

#### Option C — DigitalOcean App Platform

1. Push to GitHub.
2. **Create → Apps** → connect the repo → App Platform detects each
   Dockerfile as a separate component (or point it at this
   `docker-compose.yml` if using their Droplet + Docker Compose path
   instead of App Platform).
3. Same environment variables as above, set in the App Platform UI.
4. You get a `*.ondigitalocean.app` URL.

#### Option D — A plain cloud VM (DigitalOcean Droplet / AWS EC2 / Lightsail) running this exact docker-compose.yml

This is the option that lets you deploy the **whole stack including a
Mongo container**, exactly as it runs locally:

1. Spin up a small Ubuntu VM (DigitalOcean Droplet, AWS EC2 `t3.micro`, or
   AWS Lightsail all work).
2. SSH in, install Docker + the Compose plugin:
   ```bash
   curl -fsSL https://get.docker.com | sh
   ```
3. Copy this whole project to the VM (`git clone` your repo, or `scp`).
4. `cd docker-deploy && cp .env.example .env` and fill in real values —
   this time also set `CORS_ORIGIN` to your VM's public IP/domain.
5. Open port 80 in the VM's firewall/security group.
6. `docker compose up -d --build`
7. Visit `http://<your-vm-ip>` — that's your public URL.

For a real domain + HTTPS on this path, put [Caddy](https://caddyserver.com/)
or [Certbot](https://certbot.eff.org/) in front, or swap the `reverse-proxy`
Nginx config to also terminate TLS once you have a domain pointed at the
VM.

#### Heroku

Heroku's container support (`heroku container:push`) can deploy the
`task-api` and `task-frontend` Dockerfiles individually the same way as
Render/Railway above — one container per Heroku app, no native multi-service
`docker-compose.yml` support. Steps are essentially Option A but using
`heroku container:push web` and `heroku container:release web` instead of
a dashboard.

### Environment variable checklist for any cloud option

| Variable | API needs it? | Frontend needs it? | Notes |
|---|---|---|---|
| `MONGODB_URI` | ✅ | | Your Atlas connection string in production |
| `JWT_SECRET` | ✅ | | Long random string, different from your local one |
| `JWT_EXPIRES_IN` | ✅ | | e.g. `7d` |
| `CORS_ORIGIN` | ✅ | | Set to the frontend's real deployed URL |
| `COOKIE_SECURE` | ✅ | | `true` once you're on HTTPS (any real cloud host) |
| `VITE_API_BASE_URL` | | ✅ (build arg) | The API's real deployed URL, or `""` if proxied same-origin |

## Public URL

No live public URL is included with this deliverable — deploying to
Render/Railway/DigitalOcean/AWS requires an account (and in some cases
billing details) that only you can set up. Everything above is written so
you can do that deploy yourself in about 15–20 minutes using whichever
provider you prefer; the local `docker compose up` instructions let you
verify the whole containerized stack works correctly before you deploy it
anywhere.
