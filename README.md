# Full Stack Open — Part 11, Exercise 21: Your own pipeline

This repository is the delivery of **Exercise 21 of Part 11 (Continuous
integration)** of the Full Stack Open course: it starts from the phonebook
application built in parts 2 and 3 (Express + MongoDB backend, React/Vite
frontend, both in this single repository) and builds a CI/CD pipeline for it
with GitHub Actions (`.github/workflows/pipeline.yml`), running on `ubuntu-24.04`
with least-privilege permissions (`contents: read` by default, `contents: write`
scoped exclusively to `tag_release`) and explicit job timeouts:

- `lint` — ESLint (`--max-warnings=0`) over every workspace
- `test` — Vitest suites with a real MongoDB service (`mongo:7`)
- `build` — production build of the frontend plus the Docker image (`fs-own-pipeline:ci`)
- `tag_release` — bumps and pushes a version tag on every push to `main`
  (skipped when the commits contain `#skip`, requires `needs: [lint, test, build]`)

The original description of the part 3 application follows.

Delivery of the exercises **3.1 - 3.22** of the Full Stack Open course
(<https://fullstackopen.com/en/>), University of Helsinki / MOOC.fi.

Each part of the course is delivered in **its own repository**, with the
complete code, the tests that verify it, and a way to run it.

---

## Who did what

This work was produced by a human owner working together with an AI engineer
agent. The split is deliberate and is part of the deliverable, because the
course asks for it to be explained.

**Randolf Joan — course owner and supervisor.**
Owns the architecture. Supervises and evaluates every design decision,
approves the ones that change the shape of the solution, and manages the
agentic loop: what the agent may build on its own, what needs a decision, and
what gets checked before it leaves the machine. Also owns the course
enrolment, the cloud accounts needed for the deployment, and the final
submission to the exercise system.

**ATLAS — AI engineer (implementation and verification).**
Acts as the engineer who builds the thing, not as a typist. Concretely, for
this part:

- reads the course material and extracts the **literal** statement of every
  exercise, so the work is based on the official text and not on memory;
- designs and implements the backend, the model and the frontend, following
  the exercise requirements one by one and the conventions of the repository;
- writes the automated test suite and the verification tooling, and runs them
  against a **real** MongoDB;
- packages the delivery (Docker, CI workflow, local verifier) and keeps the
  documentation honest about what was verified and what was not;
- prepares the submission to the course platform and reports the result,
  including its limits.

The human keeps the final decision on anything that matters and remains
responsible for what is delivered and published.

---

## What is in this repository

| Path | Exercises | What it is |
|---|---|---|
| `server/` | 3.1 – 3.22 | The Express backend: the phonebook API over MongoDB with Mongoose, `/info`, request logging with morgan, validation of the name and the phone number, an error-handling middleware, the `mongo.js` command line tool, and ESLint. |
| `apps/phonebook/` | 3.9 – 3.20 | The phonebook frontend, talking to the backend and showing the validation errors it returns. |
| `scripts/` | — | `with-test-db.mjs`, which starts a real MongoDB for the test suite and removes it afterwards. |

## Running it

With Docker (recommended):

```bash
docker compose up --build
# http://localhost:3012/          the phonebook
# http://localhost:3012/info      request time and number of entries
# http://localhost:3012/api/persons
```

> Port 3012 is the one used for the verification of this delivery. If it is
> taken on your machine, change it in `docker-compose.yml`.

Without Docker (or using `scripts/with-test-db.mjs` for MongoDB in tests):

```bash
npm ci --workspaces --include-workspace-root
npm test        # starts a MongoDB container when MONGODB_URI is unset, runs the suite, removes it
npm run lint    # ESLint with --max-warnings=0 across all workspaces
npm run build   # production Vite build in apps/phonebook/dist
npm start       # needs MONGODB_URI (see .env.example); serves /health, /healthz, /info, /api/persons and static frontend
```

### Full local verification

```bash
npm run verify
```

Runs, in order and stopping at the first failure: `npm test` (with a real
MongoDB), `npm run lint`, `npm run build`, `docker build`, `docker compose up`
(with MongoDB), and HTTP probes against `/info`, `/api/persons` and the
frontend. It exits with code 0 only if everything passes. This is exactly the
check the CI performs, but **locally**, with no dependency on any remote
service.

> **Remote CI:** this repository is the part 11 (exercise 21) pipeline
> delivery. Its workflow lives in `.github/workflows/pipeline.yml` and runs
> `lint`, `test`, `build` (frontend + Docker image) and `tag_release`.

## Technical decisions

- **One repository per course part**, following the course convention of one
  directory per part, so the submission stays valid.
- **A real MongoDB, not a mock.** Exercises 3.13 to 3.20 are about Mongoose
  and about what happens when a request fails against a real database. The
  test suite therefore starts a real `mongod` container, and the production
  configuration only needs `MONGODB_URI`.
- **All the Mongoose code in its own modules** (3.13, 3.14, 3.16): the model,
  the routes, the error-handling middleware and the database connection are
  separate files, and `mongo.js` reuses the model instead of duplicating it.
- **The backend serves the production build of the frontend** (3.11, 3.21), so
  a deployment is a single process and the frontend and the API can never
  drift apart.
- **MongoDB is a service, not part of the image** (3.21): the image contains
  only the application, and `docker-compose.yml` provides the database, which
  is how the deployment works in the cloud too.
- **The password never reaches the repository** (3.12): `mongo.js` takes it
  from the command line and builds the connection string in memory.
- **Validation lives in the model** (3.19, 3.20), including the custom
  validator for the phone number, so every route that writes gets it for
  free.
- **ESLint with no warnings** (3.22), configured flat, and `npm run lint` is
  part of the verification.

## How AI agents were used

The course allows the use of AI assistants; what it asks for is an explanation
of the approach. This is the simple version of how this part was produced:

1. **Measure before writing.** An agent read the official course material and
   extracted the literal statement of every exercise, so the work is based on
   the official text and not on memory.
2. **Write the code with an agent.** An agent produced the backend, the model
   and the frontend from that literal statement.
3. **Verify with an independent pass.** A separate verification step ran the
   tests, the linter and the build, and checked the behaviour against what the
   exercise asks for (for example: that a missing name answers 400, that an
   unknown id answers 404, and that a name of two characters is refused).
4. **Fix by evidence, not by opinion.** When a test failed, the code was
   corrected and the suite re-run until everything was green.
5. **Human review before publishing.** The owner reviews the diff, decides
   what is published, and submits it to the exercise system.

In short: AI accelerates the writing and the automated verification; the
responsibility for what is delivered stays with the person who delivers it.

## How this part is submitted

The course is migrating to a new platform, and the two systems handle the
parts differently. This part is a **part 0-5** part, so it goes through the
**old** exercise system:

- **Parts 0-5** (this one): the old system at
  <https://studies.cs.helsinki.fi/stats/courses/fullstackopen>. You upload the
  solution to GitHub and paste the link into that system.
- **Parts 6 onwards**: the new platform at <https://courses.mooc.fi>. One
  repository per part, with the required structure and the necessary automated
  tests. Passing the tests is mandatory, and in the last exercise of each part
  you submit the repository URL for review.

So for this part:

1. The code lives in this repository, on `main`, with the full test suite
   green and the local verifier returning exit 0.
2. In the old exercise system, part 3 is marked as completed and the link to
   this repository is pasted.

### What still needs a human account

Two exercises of this part are about deploying to the internet (3.10, 3.11 and
3.21) and one is about creating a MongoDB Atlas cluster (3.12).

- **3.10 / 3.11 / 3.21**: the backend **is deployed** and verified at
  <https://fso-part3-tvacdju5na-uc.a.run.app> (Google Cloud Run, with a
  MongoDB Atlas cluster as the database). The repository also ships a
  `Dockerfile`, a `docker-compose.yml`, `railway.json` and `fly.toml` that run
  the backend with a database, which is what the same deployment looks like on
  the providers the exercise names. `docs/DEPLOYMENT.md` says exactly how the
  published one differs from the literal statement of the exercise.
- **3.12**: **done**. The MongoDB Atlas cluster exists and `server/mongo.js`
  was run against it: it added an entry and listed it back. With
  `MONGODB_URI` the password argument is not needed, so the tool can be
  pointed at the cluster without writing the password in the shell.

### A note on the platform's own guidance on AI

The course material has a section titled "Using LLMs". It does not forbid AI
assistants; it asks for them to be used in moderation, so that the learning
stays with the student: try on your own first, pinpoint the exact problem,
and use AI for explanations, debugging, peer review and design support rather
than as a substitute for thinking and practice.

This delivery follows that shape: the exercises were implemented from the
literal exercise statements, every claim is backed by an automated test that
runs locally, and the human owner reviews the diff and decides what is
submitted.

## Design system

All the applications of parts 1, 2 and 3 share **one stylesheet**,
`src/styles.css`, copied byte for byte into every app. That file is the whole
system: plain CSS, because the course does not introduce a CSS framework.

- **Tokens, not magic numbers.** One accent, one danger and one success
  colour; a fluid type scale (`clamp`) and a spacing scale.
- **Light and dark** come from the same tokens through `prefers-color-scheme`.
- **Responsive by construction.** The container is fluid and capped at `60rem`,
  rows wrap instead of overflowing, and every interactive target is at least
  `44px` tall. Measured at 375, 768, 1024 and 1440 px: no horizontal overflow.
- **Three building blocks.** `.card` (a raised group), `.row` (a label/value
  line) and `.alert` (one shape, two colours) are the only components, so the
  three parts look like one product.
- **Accessible by default.** Visible focus rings, labels bound to their inputs
  and `prefers-reduced-motion` support.

## Deploying the backend (3.21)

The backend is deployed to production with the database in the cloud. The
frontend is not deployed in this part.

- `Dockerfile.backend` - the production image with the backend only.
- `railway.json` and `fly.toml` - the configuration of the providers.
- `scripts/verify-production.mjs` - the proof that the production image really
  answers: it starts it with a MongoDB and probes the endpoints.
- `docs/DEPLOYMENT.md` - the steps, variable by variable.

The deployment itself needs the account of the provider and the connection
string of the cloud database, so it is not part of the local verification: what
the repository certifies locally is that the image that goes to production is
built, runs as a non root user and answers. The published deployment is
verified separately by `scripts/verify-deployment.mjs`, against the public
URL.

## License and credits

Course material: Full Stack Open, University of Helsinki (Creative Commons
licensed). The solution code in this repository is original work.
