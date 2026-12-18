# Deploying the backend (3.21)

The exercise 3.21 asks for the **backend** to be deployed to production, with
the database in the cloud. The frontend is not deployed in this part: the
backend serves the API, and the frontend build if it is copied into the image.

## What is already in the repository

| File | What it is |
|---|---|
| `Dockerfile.backend` | The production image with the backend only, running as a non root user with a health check on `/healthz` |
| `railway.json` | The configuration of Railway |
| `fly.toml` | The configuration of Fly.io |
| `scripts/verify-production.mjs` | The proof that the production image really works: it starts it, with a MongoDB, and probes the endpoints |
| `.env.example` | The variables the deployment needs |

## The variables

| Variable | What it is |
|---|---|
| `MONGODB_URI` | The connection string of the MongoDB in the cloud, for instance `mongodb+srv://...` of a MongoDB Atlas cluster |
| `SECRET` | The secret that signs the tokens. It must be long and it must not be in the repository |
| `TOKEN_TIME` | How long a token lasts, `1h` by default |
| `PORT` | The port of the server, `3001` by default |

## The steps

### 1. The database in the cloud

Create a MongoDB Atlas cluster (the free tier is enough for this exercise),
create a database user and allow the network of the deployment. Take the
connection string and keep it: that is the `MONGODB_URI`.

### 2. The deployment

**Railway**

```bash
railway login
railway init
railway add --database mongo
railway variables set MONGODB_URI="mongodb+srv://..." SECRET="a-long-secret" TOKEN_TIME=1h
railway up
```

The `railway.json` of the repository builds the image `Dockerfile.backend`.

**Fly.io**

```bash
fly launch --copy-config --no-deploy
fly secrets set MONGODB_URI="mongodb+srv://..." SECRET="a-long-secret" TOKEN_TIME=1h
fly deploy
fly apps open --port 3001
```

### 3. The proof

```bash
node scripts/verify-production.mjs
```

The script starts the production image with a MongoDB, waits for it to be
healthy and probes `/healthz`, `/info` and `/api/persons`. It is the same check
that the local verifier of the delivery does, but against the image that goes
to production.

After the deployment the same probes can be run against the public URL:

```bash
curl -sSf https://<your-app>.up.railway.app/healthz
curl -sSf https://<your-app>.up.railway.app/info
curl -sSf https://<your-app>.up.railway.app/api/persons
```


## The deployment of this delivery

The backend of this delivery is deployed and verified. The public URL is:

- <https://fso-part3-tvacdju5na-uc.a.run.app>

What is deployed is the image built from `Dockerfile.backend` (the backend and
the production build of the frontend, a single process), running on **Google
Cloud Run** in the project `proyecto-de-prueba-412015`, with a **MongoDB Atlas**
cluster as the database.

### How it differs from the exercise, and why

- **The provider is not Fly.io or Render.** The exercise names those two, and
  the configuration of both (`fly.toml`, `railway.json`) is in the repository.
  This delivery was deployed to Cloud Run because that is the Google
  infrastructure the owner authorised. The substance of the exercise (the
  backend in production, the database in the cloud, verified there) is the
  same.
- **The database is MongoDB Atlas, and the access list is open.** The cluster
  is the free tier of exercise 3.12 and the data is durable. Cloud Run leaves
  with variable addresses, so the IP access list of the cluster has to allow
  `0.0.0.0/0`, which is what the course itself indicates for fly.io. That is
  the price of a deployment whose address is not fixed.
- **`/healthz` is answered by the platform.** The edge of Cloud Run answers
  that path itself, before the request reaches the application, so the public
  health check of this deployment is `/health`. The container keeps probing
  `/healthz` from inside, where it does arrive.

### The proof of the deployment

```bash
node scripts/verify-deployment.mjs https://fso-part3-tvacdju5na-uc.a.run.app
```

It probes `/health`, `/info` (which counts the entries of the database),
`/api/persons`, the served frontend and its bundle, and it runs a write cycle:
it creates a person, reads it back and deletes it. It exits 0 only if every
probe passes.

### Redeploying, and switching to a cloud database

The deployment is one command, and the same command switches the database:

```bash
node scripts/deploy-cloudrun.mjs --project proyecto-de-prueba-412015 --env-file <path>
```

The env file holds `MONGODB_URI` and `SECRET` and is read from disk: its values
never reach the output (the manifest is always shown redacted) and the
temporary manifest is deleted when the command ends. With `--dry-run` nothing
is sent, the manifest is only printed for review.

- With a `mongodb+srv://...` URI the service is deployed **without** the
  MongoDB sidecar and uses the cloud database, which is what a MongoDB Atlas
  cluster gives (exercise 3.12).
- With a `mongodb://localhost:27017/...` URI the MongoDB sidecar of the same
  revision is deployed, and the data is ephemeral.

After deploying, the same proof is run against the public URL:

```bash
node scripts/verify-deployment.mjs https://fso-part3-tvacdju5na-uc.a.run.app
```
