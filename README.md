# Arasaka Construct Interface

A Cyberpunk 2077–themed web app for viewing and managing Soulkiller personality constructs. Built for PRO150 by a team of two.

**Stack:** Vite + React + TypeScript (client) · Express + TypeScript (API) · MongoDB · Netlify

## Prerequisites

- [Node.js](https://nodejs.org/) 22.12 or newer (24 LTS recommended)
- Git

Needed to run the local database and full app, not the client alone:

- Docker Desktop, for the local MongoDB
- Netlify CLI (`npm install -g netlify-cli`), to run the client and API together

## Demo Site

https://arasaka-construct-interface.netlify.app/

## Getting started

```bash
git clone https://github.com/BiscuitBoi227/Arasaka-Construct-Interface.git
cd Arasaka-Construct-Interface
npm install
cp .env.example .env
# Fill SESSION_SECRET and the three seed passwords before continuing.
docker compose up -d mongo
npm run db:init
npm run seed
npm run dev
```

Then open http://localhost:8888. The seed and the API read MONGO_URI from the .env file described in Environment variables.

Log in to open the archive. Public registration creates an analyst and returns you to login. The dashboard retrieves constructs allowed by your current database role: analyst sees level 1, netrunner levels 1–2, and executive levels 1–3. Select a construct to see its details. Errors offer a retry; logout removes archive content from the interface. Role-allowed Create, Edit, and Delete buttons remain disabled placeholders until CRUD is implemented.

Always run `npm install` from the repo root, not inside `client/` or `server/`. One install sets up all three workspaces: `client`, `server` and `shared`.

## Local MongoDB

From the repo root, run `docker compose up -d mongo`. Compose creates the `mongo_data` named volume if it does not already exist and mounts it at `/data/db`. The database is
available to local tools at `localhost:27017`, matching the `MONGO_URI` below.

Run `docker compose down` to stop MongoDB. The named volume and its data remain in place for the next `docker compose up -d mongo`. Avoid `docker compose down -v` unless you
intend to delete the local database.

## Live database (MongoDB Atlas)

The live site, the `dev` branch deploy and Deploy Previews read a free MongoDB Atlas cluster. Netlify passes its connection string to the API as `MONGO_URI`, so the string
never goes in the repo. Local development keeps using Docker.

To set it up (one teammate, once):

1. **Cluster.** In Atlas, select **Create** and choose the **Free** tier (M0) on AWS, in a US East region near Netlify's functions in Ohio.
2. **App user.** Under **Security → Database & Network Access → Database Users**, add a user with **Password** authentication, the username `aci_app` and a password made with
   the command below. Under **Specific Privileges**, give it `readWrite` on the `aci` database, then delete its built-in role. Also delete any user Atlas made during setup,
   because that one has the Atlas admin role.
3. **Network access.** Under **IP Access List**, select **Add IP Address → Allow Access from Anywhere** (`0.0.0.0/0`). Netlify Functions have no fixed IP addresses, so the
   password is the only lock.
4. **Connection string.** **Clusters → Connect → Drivers and Client Libraries** shows `mongodb+srv://<db_username>:<db_password>@CLUSTER.xxxxx.mongodb.net/`. Fill in the user
   and password, and add the database name after the last slash: `mongodb+srv://aci_app:PASSWORD@CLUSTER.xxxxx.mongodb.net/aci`. Without `/aci`, MongoDB uses a database called
   `test`, which `aci_app` isn't allowed to write to.
5. **Netlify.** Under **Project configuration → Environment variables**, select **Add a variable → Add a single variable**. Use the key `MONGO_URI` and the string from step 4
   as the value, the same for all deploy contexts. Leave **Contains secret values** unticked: on the free plan, secret-flagged variables have been reported to reach functions
   empty or masked, and the flag can't be removed once set. Netlify stores every variable encrypted either way.
6. **Deploy.** Functions only see a new or changed variable after the next deploy. A merge into `dev` redeploys the branch deploy; for production, use **Deploys → Trigger
   deploy** or wait for the next merge into `main`.
7. **Seed.** Fill Atlas with the sample data, as shown in [Sample data](#sample-data).
8. **Check.** On the deploy, `/api/health` answers `"database":"connected"` and the dashboard lists the sample constructs.

Make the password on your own computer, and keep it in a password manager:

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"
```

It prints 32 random letters, digits, `-` and `_`, none of which need escaping in a connection string.

If `/api/health` says `"database":"disconnected"`, open **Logs & metrics → Functions → api** in Netlify (choose the branch) and read the first `[db]` line:

| The `[db]` line says                                             | Fix                                           |
|------------------------------------------------------------------|-----------------------------------------------|
| `MONGO_URI is not set`                                           | Add the variable, then deploy again           |
| `bad auth`                                                       | The user or password in `MONGO_URI` is wrong  |
| `Could not connect to any servers in your MongoDB Atlas cluster` | Add `0.0.0.0/0` to the IP Access List         |
| `querySrv ENOTFOUND`                                             | The cluster address in `MONGO_URI` has a typo |

## Sample data

`npm run seed` fills the database with 10 sample constructs covering clearance levels 1–3 and all four statuses. The records live in
`server/src/scripts/seedConstructs.ts`. Run it again whenever you want a fresh set: it removes the old copies of the seeds (matched by `slug`)
before inserting new ones, so it never creates duplicates. Constructs you created in the app are left alone.

The script also creates `analyst`, `netrunner`, and `executive` accounts using the three seed password variables. Passwords must contain 15–128 characters. Repeat runs preserve existing seeded passwords and refuse ordinary accounts that conflict with seed usernames or IDs. Construct replacement changes seeded construct IDs. Existing seeds contain three level-1, three level-2, and four level-3 records: the visible counts are **3 / 6 / 10**.

**Local database.** Start MongoDB, then seed it. The script reads `MONGO_URI` from the root `.env`:

```bash
docker compose up -d mongo
npm run seed
```

**MongoDB Atlas.** Give the seed the Atlas connection string from [Live database](#live-database-mongodb-atlas) for one run. A `MONGO_URI` set this way wins over the one in
`.env`. These commands ask for the string instead of taking it on the command line, so the password stays out of your shell history. Paste it when asked and press Enter:

```powershell
# Windows PowerShell
$env:MONGO_URI = Read-Host 'Atlas MONGO_URI'; npm run seed; Remove-Item Env:MONGO_URI
```

```bash
# macOS, Linux, Git Bash (the string stays hidden while you paste it)
printf 'Atlas MONGO_URI: '; read -rs MONGO_URI; echo; MONGO_URI="$MONGO_URI" npm run seed; unset MONGO_URI
```

The first log line names the host and database it connected to, with the password hidden. For Atlas, check that it names a host ending in `mongodb.net` and the database `aci`,
not `localhost/aci`. A successful run ends with `[seed] Done`. Seed Atlas again whenever the sample data changes, so the live site has it too.

## API

The API answers under `/api`. [docs/api.http](docs/api.http) has these requests ready to send from VS Code with the REST Client extension.

| Request | Returns |
| --- | --- |
| `GET /api/health` | Public `{ "status": "ok" }` liveness |
| `GET /api/auth/csrf` | CSRF token and anonymous session cookie |
| `POST /api/auth/register` | Analyst public identity; does not log in |
| `POST /api/auth/login` | Public identity, replacement CSRF token, renewed session cookie |
| `GET /api/auth/me` | Current identity and CSRF token |
| `POST /api/auth/logout` | 204 after destroying the session |
| `GET /api/constructs` | Authorized constructs, sorted A–Z |
| `GET /api/constructs/:id` | Authorized construct; hidden and missing IDs both return 404 |

Mutating auth requests require `X-CSRF-Token` and the session cookie. A supplied Origin must match `APP_ORIGIN`. Anonymous archive requests return 401; forbidden actions return 403; malformed IDs return 400 after authentication. Storage failures return a sanitized 503. Auth limits return 429 with `Retry-After`. API responses use `Cache-Control: no-store`.

## Environment variables

Copy `.env.example` to `.env` in the repo root. It is ignored by Git; never put server credentials in `VITE_*` variables.

| Variable | Value |
| --- | --- |
| `PORT` | Local API port, default `3001` |
| `MONGO_URI` | Local `mongodb://localhost:27017/aci`, or Atlas URI including database name |
| `SESSION_SECRET` | Stable secret generated from at least 32 random bytes, shared by all API instances |
| `APP_ORIGIN` | Exact browser origin without trailing slash; local `http://localhost:8888` |
| `TRUST_PROXY` | Trusted proxy hop count; default `0` |
| `SEED_ANALYST_PASSWORD`, `SEED_NETRUNNER_PASSWORD`, `SEED_EXECUTIVE_PASSWORD` | Required only for seeding; no default passwords |

Generate `SESSION_SECRET` with:

The live site doesn't use a `.env` file: Netlify passes `MONGO_URI` to the API from the project's environment variables (see [Live database](#live-database-mongodb-atlas)).

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Authentication uses MongoDB sessions, not JWTs. The `aci.sid` cookie is HttpOnly, SameSite=Lax, and Secure in production or hosted Netlify functions. Local development permits HTTP. Sessions expire after 30 idle minutes or eight hours total; anonymous CSRF sessions last ten minutes. `npm run db:init` provisions user uniqueness and session/rate-limit TTL indexes; it does not seed records. The seed script also provisions these indexes.

For Netlify, configure `MONGO_URI`, `SESSION_SECRET`, and the exact HTTPS `APP_ORIGIN` for each deployment context, then provision indexes against that database using `db:init`. Keep the secret stable across instances. The existing `serverless-http` adapter supplies encrypted transport and client IP; keep `TRUST_PROXY=0` unless your verified deployment topology requires otherwise. Argon2 is externalized in `netlify.toml` for native binary packaging. Hosted cookie round trips and Argon2 runtime performance still require an actual HTTPS preview check; see [testing notes](docs/testing.md).

## Common commands

Run these from the repo root.

| Command                           | What it does                                                                                                                                     |
|-----------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------|
| `npm install`                     | Installs everything for all workspaces                                                                                                           |
| `npm run dev -w client`           | Starts the client alone at http://localhost:5173. The dashboard needs the API, so use npm run dev to see constructs                              |
| `npm run dev -w server`           | Starts the API on the `PORT` in `.env` (3001 if unset) and restarts it when you save a server file. Check it at http://localhost:3001/api/health |
| `npm run dev`                     | Starts the client and API together at http://localhost:8888 (needs the Netlify CLI and the API)                                                  |
| `npm run db:init` | Provisions authentication indexes in the configured database |
| `npm test` | Runs auth integration tests against disposable databases on local MongoDB |
| `npm run seed`                    | Replaces the sample constructs in the database `MONGO_URI` points at (see [Sample data](#sample-data))                                           |
| `npm run build`                   | Builds the client into `client/dist`                                                                                                             |
| `npm run lint`                    | Lints every workspace                                                                                                                            |
| `npm run typecheck`               | Type-checks the API and the shared package (`npm run build` checks the client)                                                                   |
| `npm install <package> -w client` | Adds a package to the client (use `-w server` for the API)                                                                                       |

## Project layout

```text
client/     React app (Vite)
server/     Express API
shared/     Types and rules both sides use, imported as @aci/shared
netlify/    Netlify Function that wraps the API
docs/       Decisions, test notes and the full folder guide
```

See [docs/project-folder-structure.md](docs/project-folder-structure.md) for where everything goes.

## Git workflow

- Branch from `dev` and put the Jira key in the branch name: `ACI-11-dashboard-list`
- Start commit messages with the key: `ACI-11 feat(client): add construct list`
- Open a pull request into `dev`, and have your teammate review it before merging
- Merge `dev` into `main` only for sprint demos
