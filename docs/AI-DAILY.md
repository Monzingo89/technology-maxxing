# AI Daily

The dashboard is served at `https://tech.robertjmonzingo.com/ai-daily/`.
The desktop and mobile menus link to it. It uses the existing Vercel static
deployment and does not change Firebase rules, authentication, or learning data.

## Daily publishing

The intended scheduler is the existing ChatGPT daily briefing task. Publication
is staged and must not be enabled until the user approves the production change.
After approval, its job is to research primary sources, add a dated briefing to
`public/ai-daily/briefings.json` through the connected GitHub tool, and preserve
previous entries. It should add at most seven updates and one to three concrete
experiments. An uneventful day can have zero new experiments. The source JSON is
public; do not include email addresses, private project data, secrets or notes.

The page fetches this public file from the repository's `main` branch, so daily
content does not depend on a new frontend deployment. It also loads the bundled
copy, preferring the newest successfully validated feed. GitHub's raw-content
cache may delay new entries. If the live source fails, the page identifies its
fallback. Refresh checks again. Both failures leave completion data intact.

The feed has `schemaVersion: 1`, an ISO `updatedAt`, and a `briefings` array.
Each briefing has a unique `date` (`YYYY-MM-DD`), a `summary`, and `updates`.
Each update has a stable `id`, `title`, `action` (`TRY`, `WATCH`, `ACT NOW`),
`whatChanged`, `whyItMatters`, `availability`, `cost`, and a nonempty `sources`
array of `{label, url}` with HTTPS URLs. An optional `experiment` has a stable
`id`, a `title`, integer `minutes`, and a nonempty array of `steps`.

Read the latest file and its blob SHA before each write. Merge a new date,
or replace that date on a same-day retry. Preserve earlier briefings and IDs;
do not duplicate an experiment for the same release. Use the current blob SHA
for the update; on a conflict reread and merge. Never force-push or overwrite
unrelated files. Confirm the write before reporting successful publication.

## Progress

Completion and notes are saved to `localStorage` under the dedicated
`techmaxxing:ai-daily-progress:v1` key. They are device/browser-local, not synced
to a Firebase account. Feed updates never write this key. Export and import move
progress between devices; imports merge entries by the latest edit timestamp.
Browser storage errors are visible and an export remains available.

Email delivery is not implemented by the public page. The Gmail connection
required reauthentication at setup; the email part of the workflow must remain
disabled until the connection is restored and a delivery test succeeds. The
requested recipient and schedule belong in the private task, not public JSON.

The existing ChatGPT task is unchanged while production publication is pending.
`docs/AI-DAILY-AUTOMATION.md` contains the prepared content-update instructions.

## Verification

Run `node --test scripts/ai-daily.test.mjs`, `npm test`, and `npm run build`.
Browser checks should cover completing a task, reloading, notes, filters, mobile
navigation, a fresh feed preserving completed tasks, import/export, and feed
failure. Seed content is the December 16 briefing and explicitly labels the
publication-time uncertainty; a tutorial or older release is not a new launch.
