# Arasaka Construct Interface

A Cyberpunk 2077–themed web app for viewing and managing Soulkiller personality constructs. Built for PRO150 by a team of two. So far, it lists the construct archive from
MongoDB and shows each construct's details. [More info ↓](#what-works-so-far)

**Live site:** https://arasaka-construct-int.netlify.app/

**Stack:** React + Vite + TypeScript · Express API as a Netlify Function · MongoDB with Mongoose (Docker locally, Atlas live)

[Quick start](#quick-start) · [Commands](#commands) · [API](#api) · [Project layout](#project-layout) · [Git workflow](#git-workflow) · [Deploys](#deploys) · [More info](#more-info)

## Quick start

You need [Node.js 24][node-install] (which comes with [npm][npm-install]), [Docker Desktop][docker-install] and the [Netlify CLI][netlify-cli-install]
(`npm install -g netlify-cli`). [More info ↓](#prerequisites)

1. **Install.** Clone the repo and install all three workspaces (`client`, `server`, `shared`) at once:

   ```bash
   git clone https://github.com/ACI-Assignment-Dev/Arasaka-Construct-Interface.git
   cd Arasaka-Construct-Interface
   npm install
   ```

2. **Configure.** Create a file named `.env` in the repo root with these two lines. [More info ↓](#environment-variables)

   ```ini
   PORT=3001
   MONGO_URI=mongodb://localhost:27017/aci
   ```

3. **Database.** With Docker Desktop running, start MongoDB and load the 10 sample constructs. [More info ↓](#local-database-and-sample-data)

   ```bash
   docker compose up -d mongo
   npm run seed
   ```

4. **Run.** Start the client and API together, then open http://localhost:8888. [More info ↓](#commands-in-detail)

   ```bash
   npm run dev
   ```

Run every command from the repo root, not inside `client/` or `server/`.

## Commands

| Command                           | What it does                                                                   |
|-----------------------------------|--------------------------------------------------------------------------------|
| `npm run dev`                     | Runs the client and API together at http://localhost:8888                      |
| `npm run dev -w client`           | Runs only the client, at http://localhost:5173 (it can't load data on its own) |
| `npm run dev -w server`           | Runs only the API, at http://localhost:3001 (try `/api/health`)                |
| `npm run seed`                    | Resets the sample constructs in the database `MONGO_URI` points to             |
| `npm run build`                   | Builds the client into `client/dist`                                           |
| `npm run lint`                    | Lints the client                                                               |
| `npm run typecheck`               | Type-checks the API and `shared`                                               |
| `npm install <package> -w client` | Adds a package to the client (`-w server` for the API)                         |
| `docker compose down`             | Stops the local MongoDB and keeps its data                                     |

[More info ↓](#commands-in-detail)

## API

Every route is under `/api` and answers with JSON. [More info ↓](#api-details)

| Request                      | Returns                                                                   |
|------------------------------|---------------------------------------------------------------------------|
| `GET /api/health`            | `"status":"ok"`, and whether the database is connected                    |
| `GET /api/constructs`        | Every construct, A–Z by name                                              |
| `GET /api/constructs/:id`    | One construct ([its fields ↓](#construct-fields))                         |
| `POST /api/constructs`       | Saves a new construct (netrunners and executives) and returns it with 201 |
| `PUT /api/constructs/:id`    | Changes a construct (netrunners and executives) and returns it            |
| `DELETE /api/constructs/:id` | Deletes a construct for good (executives only) and answers 204            |

## Project layout

```text
client/     React app (Vite)
server/     Express API
shared/     Types and rules both sides import as @aci/shared
netlify/    Netlify Function that wraps the API
scripts/    Setup step that npm run dev runs first
docs/       Design docs, diagrams and saved API requests
```

Where new code goes: [docs/project-folder-structure.md](docs/project-folder-structure.md). [All docs ↓](#docs-and-design-files)

## Git workflow

- Branch from `dev` and put the Jira key in the branch name: `ACI-11-dashboard-list`
- Start commit messages with the key: `ACI-11 feat(client): add construct list`
- Open a pull request into `dev`, and have your teammate review it before merging
- Merge `dev` into `main` only for sprint demos, since every merge into `main` redeploys the live site

## Deploys

Netlify builds the live site from `main` with the settings in `netlify.toml`: the client as static files, and the API as one Netlify Function that answers `/api/*`. The live
API reads a MongoDB Atlas database instead of
Docker. [Atlas setup ↓](#live-database-mongodb-atlas) · [Seeding Atlas ↓](#seeding-atlas) · [Troubleshooting ↓](#fixing-a-disconnected-live-database)

---

## More info

The details behind the links above.

### What works so far

- The dashboard at `/` lists every construct from `GET /api/constructs` and opens the first one.
- Selecting a construct shows its details at `/constructs/<id>`.
- If the API or the database is down, the dashboard shows "Archive offline" with a **Try again** button.
- Unknown pages, like `/missing`, and unknown construct ids get a themed 404 page.
- Netrunners and executives can add a construct: **Create record** opens a form at `/constructs/new`, shows a message next to each missing or invalid field, and opens the new
  construct after saving.
- **Edit record** opens the same form at `/constructs/<id>/edit`, filled in with the construct's current values, and goes back to its profile
  after saving.
- Executives can delete a construct: **Delete record** asks for confirmation, then goes back to the dashboard.

### Prerequisites

- **[Node.js 24][node-install]**, the version in `.nvmrc`, which Netlify builds with too. Pick v24 in the download page's version menu. Node.js comes with npm, and
  npm's [install guide][npm-install] also covers version managers like nvm.
- **[Docker Desktop][docker-install]** runs the local MongoDB and includes Docker Compose. Without it the app still starts, but has no data.
- **[Netlify CLI][netlify-cli-install]** runs `npm run dev`. Install it with `npm install -g netlify-cli`. It doesn't need a Netlify account, `netlify login` or
  `netlify link`.

### Environment variables

The API and the seed script read `.env` from the repo root; the client needs none. Git ignores `.env`, so it's never committed.

| Key         | What it's for                                        |
|-------------|------------------------------------------------------|
| `MONGO_URI` | The database the API and `npm run seed` use          |
| `PORT`      | The port for `npm run dev -w server` (3001 if unset) |

`npm run dev -w server` won't start without the file. The live site doesn't use one: Netlify passes `MONGO_URI` to the API from its own environment variables
([Atlas setup](#live-database-mongodb-atlas)).

### Local database and sample data

`docker compose up -d mongo` runs MongoDB 8 at `localhost:27017`, reachable only from your computer. Its data lives in the `mongo_data` Docker volume, so `docker compose down`
keeps it. `docker compose down -v` deletes the local database.

`npm run seed` loads the 10 constructs in `server/src/scripts/seedConstructs.ts`, covering clearance levels 1–3 and all four statuses. Rerun it any time for a fresh set: it
replaces earlier copies of the seeds (matched by `slug`) instead of duplicating them, and leaves constructs made in the app alone. A successful run ends with `[seed] Done`.

### Commands in detail

- **`npm run dev`** runs `netlify dev` on port 8888. Behind it, Vite serves the client on port 5173, and the API runs as the Netlify Function, with the live site's redirects
  from `netlify.toml` and the variables from `.env`.
- **Use `npm run dev`, not `netlify dev`.** The npm script adds `--filter @aci/client` and first runs `scripts/prepare-netlify-dev.mjs`, which the function needs to load
  locally.
- **`npm run dev -w client`** calls the API at relative `/api/...` URLs, which only `npm run dev` and Netlify answer, so on its own the dashboard shows "Archive offline".
- **`npm run dev -w server`** restarts the API when you save a server file. To send [docs/api.http](docs/api.http)'s requests to it, change `@baseUrl` to
  `http://localhost:3001/api`.
- **`npm run lint`** runs ESLint in the client, the only workspace set up for it. **`npm run typecheck`** checks the server and the `shared` code it imports, and
  **`npm run build`** type-checks the client.
- **Packages** that `netlify/functions/api.ts` imports directly, like `serverless-http`, go in the root `package.json`: `npm install <package>`, with no `-w`.

### API details

- `GET /api/constructs/:id` answers 400 `Invalid id` when the id can't be a MongoDB id, and 404 `Construct not found` when no construct has it.
- When MongoDB can't be reached, the construct routes answer 503 `Database unavailable`, and `/api/health` reports `"database":"disconnected"`.
- Errors look like `{"error":"Construct not found"}`. Unknown `/api` paths get a JSON 404.
- `POST /api/constructs` takes the [construct fields](#construct-fields) except `slug`, `createdBy` and the timestamps, which the server sets; sending them returns 400. It
  needs the `X-CSRF-Token` from `/api/auth/me`. `clearanceLevel` is required and can't be above your own. Analysts get 403. A missing or invalid field returns 400 with a
  message for each one: `{"error":"Check these fields: name","fields":{"name":"Required"}}`.
- `PUT /api/constructs/:id` changes only the fields you send, checks them by the same rules as `POST`, with the same 400 errors, and returns the construct. A field sent as
  `null` is cleared: `skills` becomes an empty list, and a required field answers `Required`. It needs the `X-CSRF-Token` too. Analysts get 403, and an unknown id or one
  above your clearance gets 404.
- `DELETE /api/constructs/:id` deletes a construct for good and answers 204 with no body. It needs the `X-CSRF-Token` too. Analysts and netrunners get 403, and an unknown id
  gets 404.
- [docs/api.http](docs/api.http) has these requests ready to send from VS Code with the REST Client extension.

### Construct fields

The model is in `server/src/modules/constructs/construct.model.ts`, and the matching `Construct` type in `shared/src/construct.ts`. Required: `name`, `gender`, `birthdate`,
`personality` and `history`. `status` defaults to `active`, `clearanceLevel` to 3 and `skills` to an empty list.

| Field                       | Type         | Notes                                                                          |
|-----------------------------|--------------|--------------------------------------------------------------------------------|
| `slug`                      | Text         | Unique readable id, like `johnny-silverhand`. The seed finds its records by it |
| `name`, `alias`             | Text         |                                                                                |
| `gender`                    | Text         |                                                                                |
| `birthdate`                 | Date         |                                                                                |
| `affiliation`, `occupation` | Text         |                                                                                |
| `personality`               | Text         |                                                                                |
| `history`                   | Text         | The construct's bio                                                            |
| `skills`                    | List of text |                                                                                |
| `status`                    | Text         | `active`, `dormant`, `corrupted` or `quarantined`                              |
| `integrity`                 | Whole number | 0–100                                                                          |
| `clearanceLevel`            | Whole number | 1–3, the lowest clearance that can see it: analyst 1, netrunner 2, executive 3 |
| `scannedAt`                 | Date         | The last scan                                                                  |
| `createdBy`                 | User id      | Who created it. Empty for seeded constructs                                    |
| `createdAt`, `updatedAt`    | Date         | Set automatically                                                              |

### Docs and design files

| File                                                                 | What's in it                                                                                                    |
|----------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------|
| [docs/project-folder-structure.md](docs/project-folder-structure.md) | Where new code goes, and why. Its tree also shows files planned for later cards                                 |
| [docs/database-schema.md](docs/database-schema.md)                   | The MongoDB collections and the optional Neo4j graph                                                            |
| [docs/Database_Schema_Diagram.pdf](docs/Database_Schema_Diagram.pdf) | The database diagram, drawn with a tool for relational databases ([note](docs/DATABASE_DIAGRAM_DISCLAIMER.txt)) |
| [docs/acceptance-criteria.md](docs/acceptance-criteria.md)           | Acceptance criteria and test cases for Sprints 1–3                                                              |
| [docs/testing.md](docs/testing.md)                                   | Manual test results, and the bugs they found                                                                    |
| [docs/ArchitectureDiagram.png](docs/ArchitectureDiagram.png)         | The architecture diagram                                                                                        |
| [docs/ACI_GUI_Wireframe.png](docs/ACI_GUI_Wireframe.png)             | Wireframes of the login, dashboard and contact screens                                                          |
| [docs/api.http](docs/api.http)                                       | Saved API requests                                                                                              |

### Live database (MongoDB Atlas)

Every Netlify deploy, including the live site, reads one free MongoDB Atlas cluster. Netlify passes its connection string to the API as `MONGO_URI`, so the string never goes
in the repo. Local development keeps using Docker.

One teammate sets it up once:

1. **Cluster.** In Atlas, select **Create** and choose the **Free** tier (M0) on AWS, in a US East region near Netlify's functions in Ohio.
2. **App user.** Under **Security → Database & Network Access → Database Users**, add a user named `aci_app` with **Password** authentication and a password made with the
   command below. Under **Specific Privileges**, give it `readWrite` on the `aci` database, then delete its built-in role. Also delete any user Atlas made during setup,
   because that one has the Atlas admin role.
3. **Network access.** Under **IP Access List**, select **Add IP Address → Allow Access from Anywhere** (`0.0.0.0/0`). Netlify Functions have no fixed IP addresses, so the
   password is the only lock.
4. **Connection string.** **Clusters → Connect → Drivers and Client Libraries** shows `mongodb+srv://<db_username>:<db_password>@CLUSTER.xxxxx.mongodb.net/`. Fill in the user
   and password, and add `aci` after the last slash: `mongodb+srv://aci_app:PASSWORD@CLUSTER.xxxxx.mongodb.net/aci`. Without it, MongoDB uses a database called `test`, which
   `aci_app` can't write to.
5. **Netlify.** Under **Project configuration → Environment variables**, select **Add a variable → Add a single variable**. Use the key `MONGO_URI` and the string from step 4,
   the same for every deploy context. Leave **Contains secret values** unticked: on the free plan, secret-flagged variables have been reported to reach functions empty or
   masked, and the flag can't be removed once set. Netlify encrypts every variable either way.
6. **Deploy.** Functions only see a new or changed variable after the next deploy. For the live site, use **Deploys → Trigger deploy** or wait for the next merge into `main`.
7. **Seed.** Fill Atlas with the sample data, as in [Seeding Atlas](#seeding-atlas).
8. **Check.** On the deploy, `/api/health` answers `"database":"connected"`, and the dashboard lists the sample constructs.

Make the password on your own computer, and keep it in a password manager. This prints 32 random letters, digits, `-` and `_`, none of which need escaping in a connection
string:

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"
```

### Seeding Atlas

Give the seed the Atlas connection string for one run; a `MONGO_URI` set this way wins over the one in `.env`. These commands ask for the string instead of taking it on the
command line, so the password stays out of your shell history. Paste it when asked and press Enter:

```powershell
# Windows PowerShell
$env:MONGO_URI = Read-Host 'Atlas MONGO_URI'; npm run seed; Remove-Item Env:MONGO_URI
```

```bash
# macOS, Linux, Git Bash (the string stays hidden while you paste it)
printf 'Atlas MONGO_URI: '; read -rs MONGO_URI; echo; MONGO_URI="$MONGO_URI" npm run seed; unset MONGO_URI
```

The first line, `[db] MongoDB connected (…)`, should name a host ending in `mongodb.net` and the database `aci`, not `localhost/aci`. Seed Atlas again whenever the sample data
changes, so the live site has it too.

On Windows, a `mongodb+srv://` string can fail here with `querySrv ECONNREFUSED`. That's a Node.js bug on Windows, not an Atlas problem. Seed with Atlas's **Legacy URI
String** (`mongodb://…`, with three hosts) instead: put `aci` between the last `:27017/` and the `?`, and keep `authSource=admin`. Netlify keeps the `mongodb+srv://` string.

### Fixing a disconnected live database

If `/api/health` says `"database":"disconnected"`, open **Logs & metrics → Functions → api** in Netlify (choose the branch) and read the first `[db]` line:

| The `[db]` line says                                             | Fix                                           |
|------------------------------------------------------------------|-----------------------------------------------|
| `MONGO_URI is not set`                                           | Add the variable, then deploy again           |
| `bad auth`                                                       | The user or password in `MONGO_URI` is wrong  |
| `Could not connect to any servers in your MongoDB Atlas cluster` | Add `0.0.0.0/0` to the IP Access List         |
| `querySrv ENOTFOUND`                                             | The cluster address in `MONGO_URI` has a typo |

[node-install]: https://nodejs.org/en/download
[npm-install]: https://docs.npmjs.com/downloading-and-installing-node-js-and-npm/
[docker-install]: https://docs.docker.com/get-docker/desktop/
[netlify-cli-install]: https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/
