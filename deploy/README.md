# Running GAAP: containers, Kubernetes, CI/CD

GAAP runs on one VPS as a single-node Kubernetes (**k3s**). GitHub Actions builds, tests, scans and deploys it.

```
                 ┌──────────── k3s on the VPS ─────────────────────────────────────────┐
visitor ─► Traefik (HTTPS) ─► web (Caddy) ─┬─ /site/current ◄── publisher ── builds the site
                 │                         ├─ /media/*  (photos and films in the image)   │
                 │                         └─ /api, /admin, /media/u ─► api ─► postgres ◄─┘
                 └─────────────────────────────────────────────────────── backup (nightly dump)
render agent on the GAAP PC (GPU, Blender) ─► /api/agent over HTTPS
```

| Part | Image | What it does |
|---|---|---|
| **web** | `web` (Caddy, distroless) | Serves the published site and the built-in photos and films. Passes `/api`, `/admin` and uploads to the API. 2 to 4 copies |
| **api** | `app` | The dashboard, visit counter, uploads, render queue. Applies database migrations before it starts |
| **publisher** | `app` | Builds the site from the catalogue when someone presses Publish, and when new code arrives. Switches it live in one step |
| **postgres** | `postgres:18-alpine` | Accounts, catalogue, visit counts, render jobs |
| **backup** | `postgres:18-alpine` | A database dump every night at 02:30 (Tunis), kept 14 days |

```
pull request ─► CI: site + dashboard build and check ─► API tests on PostgreSQL ─► both images built,
                run together locked down, smoke tested, scanned ─► manifests validated

push to main ─► Deploy: the same image checks ─► publish both images to ghcr.io (SBOM, provenance)
                └► roll out on k3s ─► wait until the live version.json names this commit ─► roll back if not
```

## What's where

| Path | Purpose |
|---|---|
| `Dockerfile` | Both images. `--target app`: Node 22 with the site source, the API and the dashboard. `--target web`: Caddy compiled with current security fixes, distroless, user 10001 |
| `compose.yaml`, `.env.example` | The whole stack on one machine, same images and the same lock-down |
| `deploy/caddy/` | Routing, 404 page, caching, compression, security headers, `/healthz`, http→https and www→bare domain |
| `deploy/k8s/base/` | One folder per part (`web`, `api`, `publisher`, `postgres`, `backup`), the volumes (`storage.yaml`), settings (`config.yaml`), and who may talk to whom (`network/`) |
| `deploy/k8s/overlays/production/` | What CI deploys. It swaps in the tested image digests and the domain |
| `deploy/k8s/cluster/` | Let's Encrypt issuer; Traefik setting that keeps visitors' addresses (for the visit map and returning visitors) |
| `deploy/server/setup-server.sh` | One-time VPS setup: hardening, k3s, cert-manager, secrets, a namespace-only deploy account |
| `scripts/stack-test.sh` | Starts the stack from built images with throwaway secrets, waits for the first publish, smoke tests it |
| `scripts/smoke.sh` | Checks a running copy: pages, redirects, 404, headers, dashboard, API |
| `render/` | The render agent for the GAAP PC (see `render/README.md`) |
| `.github/workflows/` | `ci.yml` (pull requests), `deploy.yml` (`main` to production), `pages.yml` (github.io preview, stops once `VPS_HOST` is set) |

## Run it locally

The quick way, on a computer with Docker Desktop:

```bash
npm run dashboard            # sets everything up the first time, then opens the dashboard
npm run dashboard:stop       # stops it; everything is kept
npm run dashboard:password   # a new temporary password for admin@gaap.local
```

Emails the dashboard sends on this computer (replies to requests, new-request alerts) land in a test
mailbox at http://localhost:8025, never in a real inbox. The start message gives its address.

By hand, the same steps:

```bash
cp .env.example .env        # then fill in the two secrets, as the file explains
docker compose up --build   # site: http://localhost:8080   dashboard: http://localhost:8080/admin/
docker compose exec api node src/cli.ts create-user you@example.tn "Your Name" admin
```

The first start builds the site, which takes a minute or two. Set `WEB_PORT` in `.env` if 8080 is taken.
Docker Desktop on Windows: if `compose build` stops at "failed to execute bake", build with
`docker build --target app -t gaap-app:local .` and `docker build --target web -t gaap-web:local .`, then `docker compose up`.

## First-time setup (about 30 minutes)

You need: a VPS with **Ubuntu 24.04** and at least **4 GB of memory** (k3s, the database and the API need about 1.5 GB together; a site build adds about 0.5 GB), 40 GB of disk, your own SSH key added when ordering it, and the domain.

**1. Make a key for GitHub to deploy with** (on your computer, kept out of the repository):

```bash
ssh-keygen -t ed25519 -f gaap-deploy -N "" -C github-actions
```

**2. Set up the server.** OVH's Ubuntu login is `ubuntu`; others use `root`.

```bash
scp -r deploy ubuntu@SERVER_IP:~/
ssh ubuntu@SERVER_IP
sudo SITE_DOMAIN=yourdomain.tn ACME_EMAIL=you@yourdomain.tn \
     DEPLOY_KEY="ssh-ed25519 AAAA... github-actions" \
     bash ~/deploy/server/setup-server.sh
```

For `DEPLOY_KEY`, paste the one line in `gaap-deploy.pub`. The script creates the database password and the
two-factor encryption key as Kubernetes secrets; nobody needs to type or see them. It prints how to read
`APP_KEY` once: **keep a copy with your backups.** Without it, every account has to set up two-factor again.
At the end it prints a line starting with the server IP: keep it for step 4.

**3. DNS.** At the domain registrar, add two **A** records pointing at the server IP: `yourdomain.tn` and `www.yourdomain.tn`.

**4. GitHub.** In the repository, open Settings › Secrets and variables › Actions.

| Kind | Name | Value |
|---|---|---|
| Secret | `VPS_SSH_KEY` | The whole content of the private `gaap-deploy` file |
| Secret | `VPS_KNOWN_HOSTS` | The line the setup script printed at the end |
| Variable | `VPS_HOST` | The server IP (the same one as in that line) |
| Variable | `SITE_URL` | `https://yourdomain.tn/` (with the slash at the end) |
| Variable, optional | `VPS_USER` / `VPS_PORT` | Only if not `deploy` / `22` |

Then delete the local `gaap-deploy` files, or store them in a password manager.

**5. First deploy.** Actions › Deploy › Run workflow. About ten minutes: the images build, then the server builds the site. The certificate follows a minute or two later.

**6. Make the images public.** After the first deploy, open the repository's Packages, and for both **automated_doors/app** and **automated_doors/web** set Package settings › visibility to **Public**, so the server can pull them without a password. (To keep them private, rerun the setup script with `GHCR_PULL_TOKEN=<a token with read:packages>`.)

**7. The first dashboard account:**

```bash
sudo k3s kubectl -n gaap exec deploy/api -- node src/cli.ts create-user you@yourdomain.tn "Your Name" admin
```

It prints a temporary password. Sign in at `https://yourdomain.tn/admin/`, choose a new password and set up two-factor. Add the rest of the staff from the dashboard's People page.

**8. The render agent.** On the GAAP PC with the graphics card: follow `render/README.md`, with a token from the dashboard's Render agents page.

**9. Switch off the github.io copy.** Settings › Pages › Unpublish. Two public copies of the same pages compete in Google.

**10. Google.** In Google Search Console, add the domain and submit `https://yourdomain.tn/sitemap.xml`.

**11. Email for quote requests.** So the dashboard can reply to customers and announce new requests, give it
GAAP's own mailbox. Ask the mail provider for the outgoing server (SMTP) name and port 465, and create an
app password for the mailbox if the provider offers one. Then, on the server, type the values yourself (they
never go through GitHub or a chat):

```bash
sudo k3s kubectl -n gaap patch secret gaap-app --type merge -p "$(cat <<'JSON'
{"stringData": {
  "SMTP_URL": "smtps://devis%40yourdomain.tn:APP-PASSWORD@mail.yourdomain.tn:465",
  "MAIL_FROM": "GAAP <devis@yourdomain.tn>",
  "NOTIFY_TO": "commercial@yourdomain.tn"
}}
JSON
)"
sudo k3s kubectl -n gaap rollout restart deployment/api
```

Write `@` inside the user name as `%40`. Until this is done, requests still arrive in the dashboard: answer
by phone or from your own mailbox, then use **Mark as answered**. Only ports 465 and 587 to the internet are
open to the API.

## Day to day

- **Change products or photos:** in the dashboard, then **Publish**. Live in a minute or two, with no downtime.
- **Change the code:** merge or push to `main`. Live about ten minutes later.
- **Try a change first:** open a pull request. CI builds and checks it; nothing goes live.
- **Put older code back:** Actions › Deploy › Run workflow, and enter the older commit. Or, on the server: `sudo k3s kubectl -n gaap rollout undo deploy/web deploy/api deploy/publisher`.
- **See what's running:** `sudo k3s kubectl -n gaap get pods,ingress,certificate,cronjob`.
- **Logs:** `sudo k3s kubectl -n gaap logs deploy/api --tail=50` (also `deploy/web`, `deploy/publisher`, `postgres-0`).
- **A scan blocks a deploy:** the job lists the package and the fixed version. Base images and packages get updated through Dependabot pull requests. Caddy's libraries are pinned with `--replace` in the `Dockerfile`; Prisma's are pinned under `overrides` in `server/package.json`.
- **Upgrade k3s or cert-manager:** rerun the setup script with `K3S_VERSION=` or `CERT_MANAGER_VERSION=`.

## Backups

The nightly dump lands on the server itself, which does not survive a lost disk. **Copy two things off the server regularly:**

- the dumps: `/var/lib/rancher/k3s/storage/*_gaap_backups/`
- the uploaded photos and renders: `/var/lib/rancher/k3s/storage/*_gaap_media/`

For example with OVH's Backup Storage or any `rsync`/`restic` target. Also keep `APP_KEY` (step 2).

Restore a dump:

```bash
sudo k3s kubectl -n gaap exec -i postgres-0 -- pg_restore --clean --if-exists -U gaap -d gaap < gaap-YYYYMMDD-HHMM.dump
```

Then press Publish in the dashboard.

## Database changes

`prisma migrate deploy` runs in the API's init container before each new API starts. A failed migration stops that release from starting, and the running one keeps serving. A rollback puts the old code back but **not** the old schema. So each migration has to work with the code before it: add a column in one release, and stop using or drop the old one in a later release.

## Security in place

**Server**
- SSH by key only, once your own key works. Root also logs in by key only. 5 failed logins in 10 minutes bans the address for an hour.
- The firewall allows 22, 80 and 443 only. The Kubernetes API and the database are not reachable from the internet.
- Security updates install themselves daily.
- Kubernetes secrets are encrypted at rest. The database password and `APP_KEY` are generated on the server and never pass through GitHub.

**Deploys**
- GitHub verifies the server's identity on every connection.
- The deploy key can't open a terminal or tunnels.
- The deploy account can only manage GAAP's objects in its own namespace. It can't read secrets, delete anything, or exec into pods.

**Pods**
- They run as non-root users with read-only file systems, no Linux capabilities, the default seccomp profile, and no Kubernetes API token.
- The namespace enforces Kubernetes' "restricted" pod security level.
- NetworkPolicies allow only these connections: Traefik → web → api → postgres, publisher → postgres, backup → postgres, api → mail servers on the internet (ports 465 and 587), plus DNS. Nothing else, in or out.

**Images**
- The web image is distroless: no shell or package manager.
- Every build is scanned, and a high or critical flaw with a fix available stops the release.
- Published with an SBOM and build provenance. The server runs the exact digests that were tested.

**Application**
- HTTPS with automatic renewal and HSTS. A content security policy that allows only the site's own files; the dashboard has its own stricter one.
- Dashboard: argon2id passwords, two-factor (required for admins, available to everyone), sessions in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie, a CSRF header on every change, rate-limited sign-in, roles (admin, editor, viewer), and an activity log.
- Visit counting sets no cookie. It stores the country, region, city and network, and a visitor code that changes every day. The visitor's IP address is kept 90 days (`KEEP_IP_DAYS`) so admins can see who comes back, then cleared by the hourly upkeep; only admins can see it, and it is never in the CSV export.

## Why this shape

- **One node.** k3s on a single VPS gives rolling updates, health checks, self-healing and rollbacks without the cost of a multi-node cluster. The volumes are the server's own disk, which is simple and fast but ties every pod to this node. A second node would need shared storage (for example Longhorn) and a managed or replicated PostgreSQL first.
- **The site stays static.** Visitors get prebuilt pages from Caddy. The API is only on the path for the dashboard and the visit counter, so the site stays up even while the API restarts.
- **SSH instead of an open Kubernetes API.** Keeping port 6443 closed removes the most attacked surface of a small cluster.
