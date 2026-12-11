# Arasaka Construct Interface

A Cyberpunk 2077–themed web app for an archive of Soulkiller constructs, the digital copies of people's minds. Sign in as an Arasaka analyst, netrunner or executive:
you see only the constructs your clearance allows, and you can create, edit or delete them if your role lets you.

**Live demo:** https://arasaka-construct-int.netlify.app

![Signed in as an executive: all 10 constructs, Adam Smasher's profile, and the Create, Edit and Delete record buttons](docs/images/executive.png)

[Run it locally](#run-it-locally) · [Sample accounts](#sample-accounts) · [Features](#features) · [Tech stack](#tech-stack) · [Tests](#tests)
· [Commands](#commands) · [Configuration](#configuration) · [Deploy your own copy](#deploy-your-own-copy) · [API](#api) · [Project structure](#project-structure)
· [Troubleshooting](#troubleshooting)

## Run it locally

### Prerequisites

- **[Node.js 24][node]**, the version in `.nvmrc`. npm comes with it.
- **[Docker Desktop][docker]**, or Docker Engine with the Compose plugin on Linux. It runs MongoDB for you, so start it before the app.
- **[Netlify CLI][netlify-cli]**, which serves the app and its API together: `npm install -g netlify-cli`. Running the app locally needs no Netlify account.
- **[Git][git]**

### Steps

1. **Clone and install.** One `npm install` sets up all three workspaces: `client`, `server` and `shared`.

   ```bash
   git clone https://github.com/ACI-Assignment-Dev/Arasaka-Construct-Interface.git
   cd Arasaka-Construct-Interface
   npm install
   ```

2. **Create `.env`.** Copy the example settings, then generate a session secret and a password for each sample account:

   ```bash
   cp .env.example .env
   node -e "for (const key of ['SESSION_SECRET', 'SEED_ANALYST_PASSWORD', 'SEED_NETRUNNER_PASSWORD', 'SEED_EXECUTIVE_PASSWORD']) console.log(key + '=' + require('crypto').randomBytes(24).toString('base64url'))"
   ```

   Paste the four lines it prints into `.env`, in place of the four empty ones. The other settings already work as they are ([all settings](#configuration)). In
   Windows Command Prompt, use `copy` instead of `cp`.

3. **Start the app.** With Docker running:

   ```bash
   npm run dev
   ```

   This starts MongoDB in Docker, downloading it the first time, and then serves the app and its API at http://localhost:8888.

4. **Load the sample data.** In a second terminal, in the same folder:

   ```bash
   npm run seed
   ```

   This adds 10 sample constructs and the three [sample accounts](#sample-accounts), and ends with `[seed] Done`.

5. **Sign in.** Open http://localhost:8888 and sign in as `executive`, with the `SEED_EXECUTIVE_PASSWORD` from your `.env` as the password.

Run every command from the repo root. Press Ctrl+C to stop the app. MongoDB keeps running until you run `docker compose down`, and keeps its data until
`docker compose down -v`. Stuck? See [Troubleshooting](#troubleshooting).

## Sample accounts

`npm run seed` creates one account for each role, with the passwords in your `.env`:

| Username    | Password                  | Clearance | Sees                          | Can                           |
|-------------|---------------------------|-----------|-------------------------------|-------------------------------|
| `analyst`   | `SEED_ANALYST_PASSWORD`   | 1         | 3 of the 10 sample constructs | Read                          |
| `netrunner` | `SEED_NETRUNNER_PASSWORD` | 2         | 6 of them                     | Read, create and edit         |
| `executive` | `SEED_EXECUTIVE_PASSWORD` | 3         | All 10                        | Read, create, edit and delete |

An account keeps the password it was created with, so changing these lines in `.env` later has no effect ([starting over](#troubleshooting)).

Accounts made on the Register page are analysts. To give one more access, change its `role` in MongoDB. Open a MongoDB shell:

```bash
docker compose exec mongo mongosh aci
```

Run this with the account's username and its new role, `netrunner` or `executive`, then type `exit` and refresh the app:

```js
db.users.updateOne({ username: 'alice' }, { $set: { role: 'executive' } })
```

## Features

- **Browse the archive.** The dashboard lists the constructs from A to Z with their status, integrity and clearance. Select one to read its full profile.
- **Clearance by role.** Each role has a clearance level, and the API leaves out every construct above it. Even a direct link to one answers as if it didn't exist.
- **Create, edit and delete by role.** Netrunners and executives add and edit constructs in a form that points out each missing or invalid field. Executives can
  also delete them, after confirming. The API checks the role on every request, not just the buttons on the page.
- **Secure sign-in.** Passwords are stored as Argon2 hashes, and sessions live in MongoDB behind an HttpOnly cookie. Every change needs a CSRF token, and repeated
  wrong passwords are rate-limited.

| Analyst: 3 constructs, read only | A new construct with missing fields | Deleting asks first |
|:---:|:---:|:---:|
| ![Signed in as an analyst: 3 constructs and no action buttons](docs/images/analyst.png) | ![The New Construct form, with Required under each empty required field](docs/images/create.png) | ![A dialog asking to confirm deleting Adam Smasher](docs/images/delete.png) |

## Tech stack

| Part     | Built with                                                                                    |
|----------|-----------------------------------------------------------------------------------------------|
| Client   | React 19, TypeScript, Vite and React Router                                                   |
| API      | Express 5 and TypeScript, deployed as one Netlify Function                                    |
| Database | MongoDB 8 with Mongoose: Docker locally, MongoDB Atlas when deployed                          |
| Sign-in  | Sessions stored in MongoDB (express-session and connect-mongo), Argon2 hashes and CSRF tokens |
| Tests    | Vitest and Supertest                                                                          |
| Hosting  | Netlify                                                                                       |

## Tests

The automated tests check the API: signing in, clearance and what each role can do. They always use the MongoDB at `localhost:27017`, whatever `MONGO_URI`
says. If `npm run dev` isn't running, start MongoDB first:

```bash
docker compose up -d mongo
npm test
```

Each run creates its own temporary database and deletes it at the end, so your data isn't touched. To test by hand in the browser, follow the checklist in
[docs/testing.md](docs/testing.md).

## Commands

| Command                 | What it does                                                                                                                   |
|-------------------------|--------------------------------------------------------------------------------------------------------------------------------|
| `npm run dev`           | Starts MongoDB in Docker, then the app and its API at http://localhost:8888                                                    |
| `npm run seed`          | Resets the 10 sample constructs, keeping any you made, and adds missing sample accounts, in the database `MONGO_URI` points to |
| `npm test`              | Runs the API tests against the local MongoDB                                                                                   |
| `npm run build`         | Type-checks the client and builds it into `client/dist`                                                                        |
| `npm run lint`          | Lints the client with ESLint                                                                                                   |
| `npm run typecheck`     | Type-checks the server and `shared`                                                                                            |
| `npm run dev -w server` | Runs only the API, at http://localhost:3001, and restarts it when you save a file                                              |
| `docker compose down`   | Stops MongoDB. Add `-v` to delete its data too                                                                                 |

## Configuration

Settings live in `.env` in the repo root, which Git ignores. The API and the seed script read it; the client needs none.

| Variable                  | Needed        | What it's for                                                                                                                               |
|---------------------------|---------------|---------------------------------------------------------------------------------------------------------------------------------------------|
| `MONGO_URI`               | Yes           | The MongoDB connection string, ending in the database name. `.env.example` has the local one                                                |
| `SESSION_SECRET`          | Yes           | Signs the session cookie. At least 32 characters; without it, signing in and registering answer 503                                         |
| `SEED_ANALYST_PASSWORD`   | For seeding   | The `analyst` account's password, 15–128 characters                                                                                         |
| `SEED_NETRUNNER_PASSWORD` | For seeding   | The `netrunner` account's password, 15–128 characters                                                                                       |
| `SEED_EXECUTIVE_PASSWORD` | For seeding   | The `executive` account's password, 15–128 characters                                                                                       |
| `APP_ORIGIN`              | When deployed | The exact address you open the app at, with no slash at the end. Requests from other addresses get 403. Defaults to `http://localhost:8888` |
| `PORT`                    | No            | The port for `npm run dev -w server`. Defaults to 3001                                                                                      |
| `TRUST_PROXY`             | No            | How many proxies to trust for visitors' IP addresses, from 0 to 99. Leave it at 0                                                           |

A deployed copy doesn't read `.env`: set the same variables in Netlify instead ([see below](#2-create-the-site-on-netlify)).

## Deploy your own copy

A deployed copy uses two services that have free plans: Netlify serves the app and runs the API as a function, and MongoDB Atlas holds the data.

### 1. Create the database on MongoDB Atlas

1. **Cluster.** In [MongoDB Atlas][atlas], create a free (M0) cluster. An AWS region in US East keeps it close to Netlify's functions, which run in Ohio by default.
2. **Database user.** Add a user with password authentication and only the `readWrite` role on the `aci` database. Make its password with the command below.
3. **Network access.** Add `0.0.0.0/0` (allow access from anywhere) to the IP access list. Netlify's functions have no fixed IP addresses, so the password is the only
   lock: keep it long and random.
4. **Connection string.** Under **Connect → Drivers**, copy the `mongodb+srv://` string. Fill in the user and password, and add `aci` after the last slash:
   `mongodb+srv://USER:PASSWORD@CLUSTER.xxxxx.mongodb.net/aci`. Without `aci`, MongoDB uses a database called `test`.

This prints a random 32-character password that needs no escaping in a connection string:

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"
```

### 2. Create the site on Netlify

1. **Fork** this repo on GitHub.
2. **Import it.** In Netlify, open **Add new project → Import an existing project** and choose your fork. The build settings come from `netlify.toml`, and the
   Node.js version from `.nvmrc`.
3. **Add environment variables** under **Project configuration → Environment variables**:
   - `MONGO_URI`: the connection string from step 1
   - `SESSION_SECRET`: a new random value from the same command
   - `APP_ORIGIN`: your site's address, like `https://your-site.netlify.app`, with no slash at the end

   Leave **Contains secret values** unticked. Free-plan users have reported secret-flagged values reaching functions empty, and the setting can't be undone.
4. **Deploy again.** Functions only see variables that existed when they were deployed, so use **Deploys → Trigger deploy** after adding them.

### 3. Load the sample data

Run the seed from your computer, pointed at Atlas. A `MONGO_URI` set in your shell wins over the one in `.env`, and the sample accounts get the passwords in your
`.env`. These commands ask for the connection string, which keeps it out of your shell history:

```bash
# macOS, Linux or Git Bash (the string stays hidden while you paste it)
printf 'Atlas MONGO_URI: '; read -rs MONGO_URI; echo; MONGO_URI="$MONGO_URI" npm run seed; unset MONGO_URI
```

```powershell
# Windows PowerShell
$env:MONGO_URI = Read-Host 'Atlas MONGO_URI'; npm run seed; Remove-Item Env:MONGO_URI
```

The first line of output should name a host ending in `mongodb.net` and the database `aci`. To check the site, open `/api/auth/csrf` on it: a `csrfToken` there
means the API reached the database. Then sign in with each sample account.

On Windows, a `mongodb+srv://` string can fail here with `querySrv ECONNREFUSED`, a Node.js problem on Windows. Seed with Atlas's **Legacy URI String** instead,
which starts with `mongodb://` and lists three hosts: put `aci` after the last `:27017/`, before the `?`, and keep `authSource=admin`. Netlify keeps the
`mongodb+srv://` string.

### If the deployed site doesn't work

If signing in says `Request origin is not allowed`, `APP_ORIGIN` doesn't exactly match the address in your browser: fix it and deploy again. Deploy Previews and
branch deploys have addresses of their own, so signing in only works at the address in `APP_ORIGIN`.

If it says `Access service unavailable`, open **Logs & metrics → Functions → api** in Netlify and find the first `[db]` line:

| The `[db]` line says                                             | Fix                                                                                                         |
|------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|
| `MONGO_URI is not set`                                           | Add the variable, then deploy again                                                                         |
| `bad auth`                                                       | The user or password in `MONGO_URI` is wrong                                                                |
| `Could not connect to any servers in your MongoDB Atlas cluster` | Add `0.0.0.0/0` to the cluster's IP access list                                                             |
| `querySrv ENOTFOUND`                                             | The cluster address in `MONGO_URI` has a typo                                                               |
| There's no `[db]` line                                           | `SESSION_SECRET` is missing or shorter than 32 characters, or `APP_ORIGIN` isn't a plain `https://` address |

## API

Every route is under `/api` and answers with JSON. Construct routes need you to be signed in. Requests that change something need an `X-CSRF-Token` header: before
you sign in, use the token from `/api/auth/csrf`, and after, the one that signing in or `/api/auth/me` returns.

| Request                      | Who                  | What it does                                                                       |
|------------------------------|----------------------|------------------------------------------------------------------------------------|
| `GET /api/health`            | Anyone               | Answers `{"status":"ok"}`, without checking the database                           |
| `GET /api/auth/csrf`         | Anyone               | Starts a session and returns a CSRF token                                          |
| `POST /api/auth/register`    | Anyone               | Creates an analyst account from `username`, `name` and `password`, and answers 201 |
| `POST /api/auth/login`       | Anyone               | Signs in with `username` and `password`, and returns the user and a new CSRF token |
| `GET /api/auth/me`           | Signed in            | Returns your user and your CSRF token                                              |
| `POST /api/auth/logout`      | Signed in            | Signs out and answers 204                                                          |
| `GET /api/constructs`        | Every role           | Lists the constructs you're cleared to see, A–Z by name                            |
| `GET /api/constructs/:id`    | Every role           | Returns one construct                                                              |
| `POST /api/constructs`       | Netrunner, executive | Creates a construct and answers 201                                                |
| `PUT /api/constructs/:id`    | Netrunner, executive | Changes the fields you send and returns the construct                              |
| `DELETE /api/constructs/:id` | Executive            | Deletes a construct for good and answers 204                                       |

- **Errors** look like `{"error":"Construct not found"}`. Signed out, construct routes answer 401 `Login required`. A role that can't do something gets 403
  `Permission denied`. An unknown id, or one above your clearance, gets 404 `Construct not found`, and an id that can't be a MongoDB id gets 400 `Invalid id`. 503
  means the database can't be reached.
- **Invalid fields** answer 400 with a message for each one: `{"error":"Check these fields: name","fields":{"name":"Required"}}`.
- **Limits.** Usernames are 3–32 letters, digits, dots, underscores or hyphens, and passwords are 15–128 characters. A session ends after 30 minutes idle or 8
  hours in all. Ten wrong passwords for one username lock it for 15 minutes (429).

**Construct fields.** `POST` and `PUT` take these. The server sets `slug`, `createdBy`, `createdAt` and `updatedAt`, and any other field answers 400.

| Field                                      | Type         | Notes                                                           |
|--------------------------------------------|--------------|-----------------------------------------------------------------|
| `name`, `gender`, `personality`, `history` | Text         | Required. `history` is the bio                                  |
| `birthdate`                                | Date         | Required                                                        |
| `clearanceLevel`                           | 1, 2 or 3    | Required when creating, and no higher than your own clearance   |
| `alias`, `affiliation`, `occupation`       | Text         |                                                                 |
| `skills`                                   | List of text |                                                                 |
| `status`                                   | Text         | `active` (the default), `dormant`, `corrupted` or `quarantined` |
| `integrity`                                | Whole number | 0–100                                                           |
| `scannedAt`                                | Date         | When it was last scanned                                        |

`PUT` changes only the fields you send, with the same checks. A field sent as `null` is cleared, so a required one answers `Required`.
[docs/api.http](docs/api.http) has a request for each route, ready to send with the VS Code REST Client extension.

## Project structure

```text
client/    React app, built with Vite
server/    Express API: routes, Mongoose models, the seed script and the tests
shared/    Types and the table of what each role can do, used by both sides as @aci/shared
netlify/   The Netlify Function that runs the Express app
scripts/   A setup step that npm run dev runs before it starts
docs/      Database schema, test checklist, API requests and design notes
```

On Netlify, requests to `/api/*` go to the function in `netlify/functions/api.ts`, which runs the Express app from `server/src/app.ts`, and every other path gets
the React app. `npm run dev` runs the same setup on your computer through `netlify dev`. More detail:
[docs/project-folder-structure.md](docs/project-folder-structure.md).

## Troubleshooting

| What you see                                                                        | What to do                                                                                                                                                  |
|-------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `npm run dev` stops with a Docker error, like `Cannot connect to the Docker daemon` | Start Docker Desktop, wait until it's running, and try again                                                                                                |
| `netlify` isn't found or isn't recognized                                           | Install the Netlify CLI: `npm install -g netlify-cli`                                                                                                       |
| `port is already allocated` or `address already in use`                             | Another MongoDB is using port 27017. Stop it, then run `npm run dev` again                                                                                  |
| The seed says `Password must be 15–128 characters`                                  | Fill in the three `SEED_…_PASSWORD` lines in `.env`                                                                                                         |
| `Access service unavailable`, `Access service offline` or `Archive offline`         | MongoDB isn't running, or `SESSION_SECRET` is missing or shorter than 32 characters. Fix it and restart `npm run dev`                                       |
| `Invalid username or password` with the password from `.env`                        | The account was created with an earlier password. To start over with an empty database, run `docker compose down -v`, then `npm run dev` and `npm run seed` |
| `Request origin is not allowed`                                                     | Open the app at exactly http://localhost:8888, or set `APP_ORIGIN` to the address you use                                                                   |
| `Too many attempts. Try again later`                                                | Ten wrong passwords locked that username. Wait 15 minutes                                                                                                   |
| `module is not defined in ES module scope` from the API                             | Start the app with `npm run dev`, not `netlify dev`: the npm script runs a setup step first                                                                 |

## More docs

- [docs/database-schema.md](docs/database-schema.md): the collections and indexes, and how sessions and sign-in attempts are stored
- [docs/testing.md](docs/testing.md): a manual test checklist for every role, and the known bugs with their planned fixes
- [docs/api.http](docs/api.http): a request for each route, for the VS Code REST Client extension
- [docs/project-folder-structure.md](docs/project-folder-structure.md): where each kind of code goes, and why
- [docs/ArchitectureDiagram.png](docs/ArchitectureDiagram.png): an architecture diagram. Its AI agent and Neo4j parts aren't built

## Disclaimer

This is an unofficial fan project, not affiliated with or endorsed by CD PROJEKT RED. Cyberpunk 2077, Arasaka and the characters in the sample data belong to their
respective owners.

[node]: https://nodejs.org/en/download
[docker]: https://docs.docker.com/get-docker/desktop/
[netlify-cli]: https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/
[git]: https://git-scm.com/downloads
[atlas]: https://www.mongodb.com/cloud/atlas/register
