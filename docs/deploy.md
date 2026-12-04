# Deployment guide

Three ways to run Centroid Finder outside your local dev setup:

1. **Local Docker** — single container on your own machine, shareable on a LAN
2. **Cloudflare Quick Tunnel** — expose your local server to the internet in one command, no account required
3. **Hugging Face Spaces** — free permanent hosting with a public URL

---

## Prerequisites

All three options require the Docker image. Build it once:

```bash
# 1. Build the React frontend (in the frontend repo)
cd ../centroid-finder-frontend
npm run build

# 2. Copy the build output into the backend repo
cp -r dist ../centroid-finder/frontend-dist

# 3. Build the Docker image (from the backend repo)
cd ../centroid-finder
docker build -t centroid-finder .
```

> **First build is slow.** Maven downloads ~700 MB of `javacv-platform` native
> binaries. Subsequent builds use the layer cache and finish in under a minute.

---

## Option 1 — Local Docker

Run the container with named volumes so uploaded videos and job results survive restarts:

```bash
docker run -d \
  --name centroid-finder \
  -p 3000:3000 \
  -e NODE_ENV=development \
  -v centroid-videos:/app/videos \
  -v centroid-results:/app/results \
  -v centroid-jobs:/app/jobs \
  centroid-finder
```

Open `http://localhost:3000`.

> **Note on `NODE_ENV`:** The image defaults to `production`, which marks the
> session cookie `Secure` (HTTPS-only). Plain `http://localhost` will not keep a
> session. Pass `-e NODE_ENV=development` when running over HTTP.

To stop and remove the container (volumes are kept):

```bash
docker stop centroid-finder && docker rm centroid-finder
```

### Environment variables

| Variable | Default | Notes |
|---|---|---|
| `PORT` | `3000` | HTTP port the server listens on |
| `VIDEOS_DIR` | `videos` | Path to uploaded videos (use a volume) |
| `RESULTS_DIR` | `results` | Path to output CSVs (use a volume) |
| `JOBS_DIR` | `jobs` | Path to job state files (use a volume) |
| `JAR_PATH` | `processor/target/videoprocessor.jar` | Already baked into the image |
| `FRONTEND_DIST` | `frontend-dist` | Already baked into the image |
| `MAX_UPLOAD_MB` | `200` | Maximum upload size in MB |
| `MAX_CONCURRENT_JOBS` | `2` | Maximum simultaneous processing jobs |
| `NODE_ENV` | `production` | Set to `development` over plain HTTP |
| `FEATURES` | _(none)_ | Comma-separated feature flags, e.g. `modes,depth3d` |

---

## Option 2 — Cloudflare Quick Tunnel

A quick tunnel gives you a public HTTPS URL that proxies to your local server.
No account or sign-up required.

**Step 1:** Start the container (Option 1 above, or plain `node server/index.js`).

**Step 2:** Install `cloudflared` if you don't have it:

```bash
# macOS
brew install cloudflare/cloudflare/cloudflared

# Windows (winget)
winget install --id Cloudflare.cloudflared

# Linux — download from https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
```

**Step 3:** Open the tunnel:

```bash
cloudflared tunnel --url http://localhost:3000
```

`cloudflared` prints a URL like `https://random-words.trycloudflare.com`. Share
that URL — it works from any browser with no port forwarding or firewall changes.

> **Quick tunnels are temporary.** The URL changes every time you run the
> command. For a permanent URL, create a free Cloudflare account and use a
> named tunnel instead.

---

## Option 3 — Hugging Face Spaces (Docker)

Hugging Face Spaces can host any Docker image for free with a public URL and
persistent storage.

**Step 1:** Create a free account at [huggingface.co](https://huggingface.co).

**Step 2:** Create a new Space:
- Click your profile → **New Space**
- SDK: **Docker**
- Hardware: **CPU basic** (free)
- Visibility: **Public** or **Private**

**Step 3:** Push the image. Spaces uses a Git-based workflow — push a repo that
contains a `Dockerfile` and the files it needs:

```bash
# Clone the empty Space repo (replace YOUR_HF_USERNAME and YOUR_SPACE_NAME)
git clone https://huggingface.co/spaces/YOUR_HF_USERNAME/YOUR_SPACE_NAME
cd YOUR_SPACE_NAME

# Copy in the Dockerfile and server source
cp -r /path/to/centroid-finder/{Dockerfile,.dockerignore,server,processor} .
mkdir -p frontend-dist
cp -r /path/to/centroid-finder-frontend/dist/* frontend-dist/

git add .
git commit -m "deploy centroid-finder"
git push
```

Hugging Face builds and runs the image automatically. The Space URL is
`https://huggingface.co/spaces/YOUR_HF_USERNAME/YOUR_SPACE_NAME`.

**Step 4:** Add a `README.md` to the Space repo with the required frontmatter
so the Space page shows a title and description:

```markdown
---
title: Centroid Finder
emoji: 🎯
colorFrom: blue
colorTo: green
sdk: docker
app_port: 3000
pinned: false
---
```

### Persistent storage on Spaces

Hugging Face's free tier has an **ephemeral filesystem** — uploaded videos and
job results are lost when the Space restarts. To keep data between restarts,
mount a [Hugging Face Dataset](https://huggingface.co/docs/hub/spaces-storage)
as a persistent volume:

1. Create a private Dataset repo to store the data.
2. In the Space settings, add a **Persistent storage** mount pointing at the
   Dataset. Set the mount path to `/data`.
3. Pass environment variables to point the app at `/data`:

```
VIDEOS_DIR=/data/videos
RESULTS_DIR=/data/results
JOBS_DIR=/data/jobs
```

> Free persistent storage is limited to 50 GB. Processed CSVs are small;
> uploaded videos are the main storage consumer.

---

## LiDAR depth bundles (future — D-H1)

When the depth3d feature ships, bundle uploads will add a separate size limit
and storage path. The `D-H1` task will extend this guide with the bundle-upload
configuration and the extra environment variables.
