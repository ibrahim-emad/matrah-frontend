# MATRAH frontend · OpenShift

The MATRAH venue-booking demo (customer marketplace, Venue OS, admin and investor views, Arabic and English), packaged to run on **OpenShift**.

- **App:** Next.js 16 static export (no server code), see [PRODUCT.md](PRODUCT.md) for what is in the demo.
- **Container:** two-stage [Dockerfile](Dockerfile): Node 22 builds the site, then unprivileged nginx serves it on port **8080**. It runs as any user ID, as OpenShift requires.
- **OpenShift:** [openshift/](openshift/) holds an ImageStream, a BuildConfig (builds the image in the cluster from this repo), a Deployment, a Service and an HTTPS Route.

```text
GitHub (this repo) ──► BuildConfig (Docker build in OpenShift) ──► ImageStream matrah-frontend:latest
                                                                          │ image trigger
                                                     Route (HTTPS) ◄── Service ◄── Deployment (2 pods, nginx :8080)
```

## Run locally

```bash
npm install
npm run dev                       # http://localhost:3000/ar
```

Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (static site in `out/`).

## Run the container locally

```bash
docker build -t matrah-frontend .
docker run --rm -p 8080:8080 --user 1000650000:0 matrah-frontend
# open http://localhost:8080/ar/   ·   health check: http://localhost:8080/healthz
```

`--user 1000650000:0` imitates OpenShift's random user ID.

## Deploy to OpenShift

In the web console it takes one form: **+Add → Import from Git**, paste `https://github.com/ibrahim-emad/matrah-frontend`, choose **Deployment** and port **8080**, then **Create**. The steps below do the same from the command line with the files in `openshift/`.


You need the `oc` CLI and a login to your cluster (`oc login --token=... --server=...`, copied from the web console: your name → **Copy login command**).

**1. Create a project**

```bash
oc new-project matrah-demo
```

**2. (Private repo only.)** This repo is public, so skip this step. If you make it private, create a read-only GitHub token and run `oc create secret generic github-source --type=kubernetes.io/basic-auth --from-literal=username=ibrahim-emad --from-literal=password=<GITHUB_TOKEN>`, then uncomment `sourceSecret` in `openshift/buildconfig.yaml`.

**3. Secret for the GitHub webhook** (lets a push to `main` start a new build):

```bash
oc create secret generic github-webhook --from-literal=WebHookSecretKey=$(openssl rand -hex 20)
```

**4. Apply everything**

```bash
oc apply -k openshift/
oc logs -f bc/matrah-frontend        # follow the first build (about 3–5 minutes)
oc rollout status deploy/matrah-frontend
```

**5. Open it**

```bash
oc get route matrah-frontend -o jsonpath='https://{.spec.host}/ar/{"\n"}'
```

### Redeploy after a change

Push to `main` and start a build; the Deployment rolls out the new image on its own:

```bash
oc start-build matrah-frontend --follow
```

To build on every push automatically, add the webhook in GitHub → **Settings → Webhooks**. Get its URL with `oc describe bc/matrah-frontend` (the *GitHub* webhook line, with your secret from step 3 in place of `<secret>`), content type `application/json`.

### Options

| Want | Change |
| --- | --- |
| A fixed host name | Set `spec.host` in `openshift/route.yaml` |
| Serve under a sub-path, e.g. `/matrah` | Uncomment `buildArgs` `BASE_PATH` in `openshift/buildconfig.yaml` |
| More or fewer pods | `oc scale deploy/matrah-frontend --replicas=3` |
| Make the repo private | Create the `github-source` secret (step 2) and uncomment `sourceSecret` in `openshift/buildconfig.yaml` |
| Cluster blocks Docker Hub images | Point the two `FROM` lines in the Dockerfile at your internal registry mirror |

### Troubleshooting

| Symptom | Check |
| --- | --- |
| Build fails at `git clone` | Secret `github-source` exists and the token can read the repo |
| Build fails pulling `node` or `nginx` images | Docker Hub rate limit or blocked egress: use a registry mirror |
| Pods `ImagePullBackOff` right after apply | Normal until the first build finishes; they start when the image arrives |
| Route shows "Application is not available" | `oc get pods`; `oc logs deploy/matrah-frontend` |

## What runs where

| Path | Purpose |
| --- | --- |
| `src/`, `messages/`, `public/` | The demo app (English and Arabic) |
| `nginx/default.conf` | Static file serving, caching, `/healthz`, security headers |
| `openshift/*.yaml` | Cluster objects, applied together with `oc apply -k openshift/` |
| `.github/workflows/ci.yml` | Typecheck, lint, unit and end-to-end tests, then builds the image and smoke-tests it as a random user ID |

All bookings, prices and payments in the demo are simulated. Hall photos are freely licensed images from Wikimedia Commons (`public/img/credits.json`, also shown at `/credits`).
