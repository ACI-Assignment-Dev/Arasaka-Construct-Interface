# Manual Test Results

Manual tests of login, clearance, and create, read, edit and delete as each role (cards 21 and 27). Each row holds its latest result. The test cases behind the ids are in
[acceptance-criteria.md](acceptance-criteria.md).

- **Where:** the `dev` branch deploy, https://dev--arasaka-construct-int.netlify.app. The last table runs locally.
- **Accounts:** `analyst`, `netrunner` and `executive`, with the seed passwords from `.env`
- **Time:** about 25 minutes, from top to bottom

## Before you start

The `dev` deploy and the live site share one Atlas database, so a construct made here shows up on both until it's deleted. TC-25-02 cleans up.

1. Log in as the executive. The list should show 10 constructs. If it shows more, delete the extras.
2. Run the [API checks](#api-checks). This first run saves the ids the other accounts need.
3. Click the logo to go to the dashboard, then log out.

## Login

| ID       | Test                                                                                   | Expected                                                                                                                  | Actual | Result | Tester | Date |
|----------|----------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------|--------|--------|--------|------|
| TC-17-04 | **Pages need a login.** Logged out, open `/constructs/123`, `/constructs/new` and `/`  | Each one goes to `/login`                                                                                                 |        |        |        |      |
| TC-17-03 | **The API needs a login.** Logged out, run the API checks                              | Every row says Pass (401)                                                                                                 |        |        |        |      |
| TC-16-01 | **Wrong password.** Log in as `analyst` with a wrong password of 15 or more characters | `Invalid username or password`, and I stay on `/login`                                                                    |        |        |        |      |
| TC-16-03 | **Logging in.** Log in as each account, logging out from the dashboard in between      | The dashboard opens, and the header shows `ANALYST / CLEARANCE 1`, `NETRUNNER / CLEARANCE 2` or `EXECUTIVE / CLEARANCE 3` |        |        |        |      |
| TC-16-05 | **Refreshing.** Logged in, open a construct and refresh                                | Still logged in, on the same construct                                                                                    |        |        |        |      |
| TC-16-04 | **Logging out.** Log out, then open `/`                                                | I'm on `/login` both times                                                                                                |        |        |        |      |
| TC-15-01 | **The login cookie.** Logged in, open DevTools → Application → Cookies                 | `aci.sid` has HttpOnly and Secure ticked                                                                                  |        |        |        |      |

## Analyst: read only

| ID                 | Test                                                                                             | Expected                                                                                                            | Actual | Result | Tester | Date |
|--------------------|--------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------|--------|--------|--------|------|
| TC-20-01           | **Read.** Look at the list, then open a construct                                                | 3 constructs, all clearance 1, and the profile shows its details                                                    |        |        |        |      |
| TC-20-02, TC-22-03 | **Can't read above my clearance.** Run the API checks, then open the clearance-3 link they print | The page says `Construct not found`, and the rows that open clearance 2 and 3 are 404                               |        |        |        |      |
| TC-23-03, TC-26-01 | **Can't create.** Open `/constructs/new`                                                         | No **Create record** button, the page says `Access denied`, and the API checks' create row says `Permission denied` |        |        |        |      |
| TC-24-04, TC-26-01 | **Can't edit.** Open a construct and add `/edit` to its address                                  | No **Edit record** button, the page says `Access denied`, and the edit rows say `Permission denied`                 |        |        |        |      |
| TC-25-03, TC-26-01 | **Can't delete.** Look at the dashboard and the API checks                                       | No **Delete record** button, and the delete row says `Permission denied`                                            |        |        |        |      |

## Netrunner: read, create and edit

| ID                 | Test                                                                                                                                 | Expected                                                                                               | Actual | Result | Tester | Date |
|--------------------|--------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------|--------|--------|--------|------|
| TC-20-01, TC-20-02 | **Read.** Look at the list, then run the API checks                                                                                  | 6 constructs, none above clearance 2, and the rows that open or edit clearance 3 are 404               |        |        |        |      |
| TC-23-01           | **Create.** Click **Create record**, fill in the fields marked `*` plus an alias, with the name `Test One` and clearance 2, and save | Its profile opens, and the list shows 7                                                                |        |        |        |      |
| TC-24-02           | **Edit.** On `Test One`, click **Edit record**, set status to `dormant`, clear the alias, and save. Refresh                          | The profile shows `DORMANT` and no alias, before and after refreshing                                  |        |        |        |      |
| TC-24-03           | **Can't save bad values.** Edit `Test One`: clear the name, set integrity to `150`, and save. Then set integrity to `8-5` and save   | First, an error next to Name and Integrity. Then `Enter a number` next to Integrity. Neither one saves |        |        |        |      |
| TC-25-03, TC-26-01 | **Can't delete.** Look at the dashboard and the API checks                                                                           | No **Delete record** button, and the delete row says `Permission denied`                               |        |        |        |      |

## Executive: everything

| ID       | Test                                                                         | Expected                                                                  | Actual | Result | Tester | Date |
|----------|------------------------------------------------------------------------------|---------------------------------------------------------------------------|--------|--------|--------|------|
| TC-20-01 | **Read.** Look at the list                                                   | 11 constructs: the 10 sample ones and `Test One`                          |        |        |        |      |
| TC-23-01 | **Create.** Add a construct named `Test Two` with clearance 3                | Its profile opens, and the list shows 12                                  |        |        |        |      |
| TC-24-02 | **Edit.** On `Test Two`, set integrity to `60` and save                      | The profile shows 60%                                                     |        |        |        |      |
| TC-25-01 | **Delete, then cancel.** On `Test Two`, click **Delete record**, then cancel | It asks before deleting anything, and `Test Two` is still there           |        |        |        |      |
| TC-25-02 | **Delete.** Delete `Test Two` and confirm. Do the same for `Test One`        | Each time I'm back on the dashboard and it's gone. The list is back to 10 |        |        |        |      |

## MongoDB stopped

Run these at http://localhost:8888, after `docker compose up -d mongo` and `npm run dev`. After starting MongoDB again, give the app about 15 seconds to reconnect.

| ID       | Test                                                                                                                                                      | Expected                                                                                       | Actual | Result | Tester | Date |
|----------|-----------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------|--------|--------|--------|------|
| TC-27-01 | **Saving.** As the netrunner, fill in the create form. Run `docker compose stop mongo`, then save. Run `docker compose start mongo`, wait, and save again | `The archive can't save right now`, with everything I typed still there. The second save works |        |        |        |      |
| TC-11-05 | **Reading.** Run `docker compose stop mongo`, then refresh the dashboard. Run `docker compose start mongo`, wait, and click **Try again**                 | `Access service offline`, with no blank page or crash. Then the dashboard comes back           |        |        |        |      |

## Bugs found

P1 and P2 bugs block the release. P3 and P4 bugs can ship with the plan given here.

| Jira | Priority | Bug                                                                                                                                                                                                                    | Plan                                                                                                           |
|------|----------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------|
|      | P2       | Editing a construct with something unreadable in Integrity or a date, like `8-5`, erased the saved value and showed no error                                                                                           | Fixed in `ConstructForm.tsx`. TC-24-03 checks it                                                               |
|      | P3       | If your login ends or changes while you fill in the form (30 minutes idle, or logging in again in another tab), saving empties the form and doesn't say why                                                            | Keep the form on screen while the login is checked again (`AuthContext.tsx`), and explain it on the login page |
|      | P3       | After someone logs out, the next login opens the page they were on. If it's above the new account's clearance, that's `Construct not found`                                                                            | Forget the page on logout (`AuthLayout.tsx`)                                                                   |
|      | P3       | All visitors share one login limit, so ten wrong passwords for an account lock it for everyone for 15 minutes (seen with `npm run dev`)                                                                                | Tell visitors apart with Netlify's `x-nf-client-connection-ip` header (`authRateLimit.ts`)                     |
|      | P4       | A wrong password shorter than 15 characters shows the password rule instead of `Invalid username or password`                                                                                                          | Skip the length check when logging in (`auth.service.ts`)                                                      |
|      | P4       | A construct's profile has no back link and leaves out gender and birthdate, which card 22 asks for                                                                                                                     | Add them to `ConstructDetails.tsx`                                                                             |
|      | P4       | The form accepts values the pages don't handle well: a bio over 16 KB (`request entity too large`), line breaks in a bio (run together), a very long word (scrolls sideways) and a five-digit year (blank when edited) | Add limits in `ConstructForm.tsx`, and wrap long text in `ConstructArchive.module.css`                         |

## Notes for the demo

- Go to the dashboard before logging out. Otherwise the next account starts on the last account's page.
- Tabs in one browser share one login. To show two roles side by side, open the second one in a private window.

## API checks

This tries every kind of request as the account you're logged in as, or logged out, without changing anything.

1. Open DevTools (F12) and go to **Console**.
2. Paste the code and press Enter. If the browser refuses, type `allow pasting` first.
3. Every row should say **Pass**.

After `npm run seed`, run it as the executive first, because seeding gives the constructs new ids.

```js
(async () => {
    const {user, csrfToken = ''} = await (await fetch('/api/auth/me')).json()
    const role = user?.role ?? 'logged out'
    const column = ['logged out', 'analyst', 'netrunner', 'executive'].indexOf(role)

    async function call(method, id, body) {
        const response = await fetch(id ? `/api/constructs/${id}` : '/api/constructs', {
            method,
            headers: {'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken},
            body,
        })
        return {status: response.status, data: await response.json()}
    }

    // The executive sees every construct, so that run picks one at each clearance for the others to try.
    const list = await call('GET')
    if (role === 'executive') {
        localStorage.smokeIds = [1, 2, 3].map((level) => list.data.find((construct) => construct.clearanceLevel === level)._id)
    }
    if (!localStorage.smokeIds) return console.error('Log in as the executive and run this first.')
    const [c1, c2, c3] = localStorage.smokeIds.split(',')

    // Test case, what it tries, the status expected for [logged out, analyst, netrunner, executive], the answer.
    const rows = [
        ['TC-17-03', 'List the constructs', [401, 200, 200, 200], list],
        ['TC-20-02', 'Open a clearance-1 construct', [401, 200, 200, 200], await call('GET', c1)],
        ['TC-20-02', 'Open a clearance-2 construct', [401, 404, 200, 200], await call('GET', c2)],
        ['TC-20-02', 'Open a clearance-3 construct', [401, 404, 404, 200], await call('GET', c3)],
        // An empty construct: a role that may create gets 400 (missing fields), so nothing is saved.
        ['TC-23-03', 'Create', [401, 403, 400, 400], await call('POST', '', '{}')],
        // An empty edit changes nothing.
        ['TC-24-04', 'Edit a clearance-1 construct', [401, 403, 200, 200], await call('PUT', c1, '{}')],
        ['TC-24-04', 'Edit a clearance-3 construct', [401, 403, 404, 200], await call('PUT', c3, '{}')],
        // No construct has this id, so nothing can be deleted.
        ['TC-25-03', 'Delete a made-up construct', [401, 403, 403, 404], await call('DELETE', '0'.repeat(24))],
    ]
    console.log(`API checks: ${role}`)
    console.table(rows.map(([id, test, expected, {status, data}]) => ({
        id, test, expected: expected[column], got: status, result: status === expected[column] ? 'Pass' : 'FAIL', answer: data.error ?? '',
    })))
    console.log(`A clearance-3 construct: ${location.origin}/constructs/${c3}`)
})()
```
