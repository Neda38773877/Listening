# Us ♡ — Closer, one question at a time

A small, private web app (installable PWA) for two partners: one shared question a day, answers hidden until
both have answered, a simple heart reaction, and a tiny "Our Memories" shelf. English, فارسی (RTL), Srpski (Latin).

## Run it

```bash
cd us
npm install
npm start            # http://localhost:3000
npm test             # API + scheduler tests (Node's built-in runner)
node test/e2e.cjs http://localhost:3000   # optional browser run (needs Playwright)
```

Requires Node ≥ 22.13 (uses the built-in `node:sqlite`; no native modules). Data lives in `us/data/`
(SQLite database + `photos/`). **Back this folder up.**

| Env var | Purpose |
|---|---|
| `PORT` | default 3000 |
| `DATA_DIR` | where the database and photos live |
| `TRUST_PROXY=1` | set when behind a reverse proxy (HTTPS terminator) so cookies get `Secure` and rate limits see real IPs |
| `COOKIE_SECURE=1` | force `Secure` cookies |
| `VAPID_SUBJECT` | `mailto:you@yourdomain` — push services (Apple especially) want a real contact |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | optional; otherwise generated once and stored in the database |
| `PUSH_DISABLED=1` | log-only, for local development |

**Deploy over HTTPS** (required for service workers and push on anything but localhost). On iPhone, push only
works after "Add to Home Screen".

## How it works

- **Same question for both, always.** A couple has one time zone (the creator's, at creation) that decides
  "today". The question is a deterministic function of (couple, day number), with categories interleaved and
  no repeat until all 40 are used. Devices' clocks and zones never influence which question you get.
- **Mutual reveal is enforced in the database layer of the API**, not the UI: `GET /api/today` only includes the
  partner's text when both rows are real answers. Answers are final once sent. A skip is a row with
  `skipped=1`; it reveals nothing and carries no penalty, and can be replaced by an answer later that day.
- **Notifications** (Web Push, VAPID): daily reminder at each person's own local time; "partner answered"
  (once, only to someone who hasn't answered/skipped); "you have a new moment to share ❤️" to both on reveal.
  Each is claimed through a primary key on `(user, kind, day)` so it can never be sent twice, and a restarted
  server cannot re-send. Nothing is nagged: no repeats, no streaks, no scores. Texts are sent in each
  person's own language. Without push support the app falls back to quiet in-app updates (it re-checks
  while open and shows a toast when answers unlock).
- **Privacy:** scrypt-hashed passwords, httpOnly + SameSite=Strict session cookie, custom-header CSRF check,
  strict CSP, login/join/registration rate limits. An invite code is single-use for a space of exactly two.
  Photos are re-encoded on the device (EXIF stripped), stored outside the web root with random names, and
  served only to the two members through an authenticated route.
- **Offline:** the app shell is cached; API data (private answers) is deliberately never cached. A draft
  answer is kept on the device until sent.

## Layout

```
server/  app.js (routes) · db.js (schema) · questions.js (40 questions × 3 languages) · push.js · scheduler.js
public/  index.html · app.js · i18n.js · style.css · sw.js · manifest · icons · fonts/ (self-hosted)
test/    api.test.js · e2e.cjs
```

Add or edit questions in `server/questions.js` (keep each `id` stable; supply all three translations).
