# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

**Friends** is an iOS-first mobile app for coordinating plans between people. Each user keeps a
schedule; schedules can be shared with individuals or groups; a group's calendar is the composite of
its members' schedules, and the app surfaces the windows when everyone is free.

The product spec lives in `README.md`. This file covers how we build it.

- `docs/schema.md` — the data model. Read before touching anything that reads or writes schedule data.
- `docs/schedule-core.md` — the scheduling engine's design. Read before touching recurrence,
  free/busy, or availability logic.
- `docs/schedule-ui.md` — the calendar views' design. Read before touching calendar views, gestures,
  or layout.
- `docs/roadmap.md` — the work tree. Check the current position before starting anything, and update
  it when an action merges.
- `docs/llm-bible-notes.md` — not about Friends. Portable observations about working with LLMs,
  destined for the owner's `jaredyankee/llm-bible` repo. Append an entry when the owner gives guidance
  that generalizes beyond this project, or when you spot a pattern or failure mode worth recording.

## Current state

The Expo scaffold is on `main`: npm workspaces, expo-router with four stubbed tab routes, TypeScript
strict, ESLint/Prettier/Jest, and CI running typecheck, lint, format, tests and an iOS bundle. The
static marketing and legal site is deployed by Netlify.

**What does not exist yet:** any feature code. No `features/`, no `lib/`, no auth, no data. The four
tabs render placeholder text. The identity schema (`profiles`, `friendships`, `groups`,
`group_members`, with RLS) is written and green but sits in an unmerged PR, so there are no tables yet
either.

Nobody has run the app. Not once.

**The target is something the owner can test with friends**, not a public launch. That bar is much
lower: internal TestFlight needs no Beta App Review, and no privacy policy, App Privacy disclosure,
account deletion or screenshots. Those gate *launch* and live after the MVP line in
`docs/roadmap.md` (P4), so don't treat them as blockers now — but don't build in a way that makes
them impossible either, because the App Store is still the destination.

## Development environment

Recorded because its absence sent an earlier session hunting for an iOS simulator that cannot exist
here.

- The owner develops on **Windows** and has **no Mac**, with an **iPhone/iPad** and a **paid Apple
  Developer account**.
- **The iOS Simulator is unavailable.** Never propose `expo run:ios` or simulator verification. iOS
  verification goes through an **EAS development build** installed on the owner's iPhone. SDK 57's
  Expo Go is not on the App Store, so Expo Go is not a route either.
- **Shipping is unaffected by the lack of a Mac.** `eas build` and `eas submit` run from Windows
  against Expo's cloud macOS workers. T8.3 and T8.4 need the Apple Developer account, not a Mac.
  Known caveat to expect at T8.3: iOS builds have been reported failing on Windows with
  *"iTunes service key is empty"*.
- **`supabase start` needs Docker, not macOS.** Docker Desktop on Windows is enough. Until it is
  installed, migrations are verified by CI only, which costs a round-trip per mistake.
- This cloud session cannot run the iOS simulator, `eas build`, or a device. It verifies typecheck,
  lint, format, tests and a Metro bundle, and says plainly what it could not check.

## Communicating with the repo owner

Work arrives as PRs the owner reviews, and the owner is not watching it happen. Write for someone
catching up, not for a log file.

**End every message with a "Next up" block**, and put every ask in it. The plan lives in
`docs/roadmap.md` as a tree: **task → action → requirement**, where one action is one PR. The message
shows only where we are in that tree, never the whole thing.

```
Next up
  T2 · schedule-core                        ← current task
    A2.2 · Zone-correct recurrence          ← current action (this PR)
      1. Wrap rrule, expand in local time
      2. DST policy + fixtures
      3. Exceptions by occurrenceStart
  Then: A2.3 · Free/busy and availability
```

Three to five requirements per action, adjusted to what the work actually needs. Anything requiring
the owner's input goes here too, marked as a decision rather than a step.

**Traversal.** Finish an action's requirements → PR → on merge, mark it done in `docs/roadmap.md` and
move to the *next action in the same task*. Return to the task level only when its actions are all
done. Don't jump branches without saying so and why.

Rules that make the block worth reading:

- **Never scatter asks through the body.** If the owner needs to do something, decide something, or
  answer something, it belongs in "Next up" and nowhere else. A request buried in paragraph three is
  a request that gets missed.
- **Lead with the outcome.** First sentence answers "what happened" or "what did you find". Detail
  and reasoning come after, for whoever wants them.
- **Mark the one-way doors.** Call out explicitly when a choice is expensive to reverse later
  (a stack commitment, a published package API, a shipped migration) versus cheap to change. Those
  deserve the owner's attention; the rest usually doesn't.
- **Don't ask permission for reversible things.** Make the routine call, state which way you went,
  and move on. Save the questions for choices where the answer changes the work.
- **Say what you didn't do.** If part of the task was skipped, blocked, or deliberately deferred,
  name it plainly rather than letting a clean summary imply it's done.
- **Keep the tree honest.** Detail decays with distance — near actions get checkable requirements,
  far ones stay coarse until we reach them. Don't write confident requirements for work behind
  several unknowns; mark it provisional instead.

**Propose amendments to this file when you find a gap.** Standing permission, no need to ask first.
If a conversation reveals that a decision recorded here was based on a misread of the owner's intent,
or that something load-bearing was never written down, amend the file in the same change and say what
you changed and why. Two rules: name the gap plainly rather than quietly editing around it — "I scoped
X as Y, you meant Z" — and don't reverse a decision the owner made explicitly. Surfacing that a
decision now looks wrong is useful; overwriting it is not.

## Stack (decisions of record)

| Layer | Choice | Why |
| --- | --- | --- |
| App | React Native via **Expo** (managed), **TypeScript** strict | iOS-first, Android nearly free later. Shares TS types with the DB. |
| Routing | **expo-router** | File-based routes, typed links, matches the four-mode structure below. |
| Backend | **Supabase** — Postgres, Auth, Realtime, Storage, Edge Functions | Row-level security maps directly onto the visibility rules; Realtime covers chat and live calendar updates. |
| Calendar UI | Custom surfaces built on **react-native-reanimated** + **react-native-gesture-handler**, lists via **@shopify/flash-list** | The week grid, drag-to-create, and the group availability heatmap are custom-drawn. No off-the-shelf calendar component will carry them. |
| Dates | **Luxon** for zone-aware math, **rrule** for RFC 5545 recurrence | See "Time rules" — this is the part most likely to be got wrong. |
| State | **TanStack Query** for server state, React context for session/theme | Don't add Redux/Zustand without a concrete reason. |

Do not swap any of these out as a side effect of another change. If one of them is genuinely the
wrong tool for a task, say so and let the owner decide.

## The modes

Three destinations for the MVP. Chat is the deferred fourth; it returns at P2. Resist adding a fifth.

1. **Calendar** — your schedule and your groups' composite calendars, with the free windows
   highlighted. One view in the MVP (week); month and agenda are polish.
2. **Form** — create and edit schedule items and events. Also where a work-schedule photo gets
   uploaded, once that lands (P5).
3. **Account** — profile, friends, groups, theme, visibility defaults.

**Chat (P2)** is deferred because friends already have group chats better than anything we would
build, and in-app chat wants push notifications to be worth having.

## Architecture: the calendar module

> **Amended.** This was two reusable packages, `schedule-core` and `schedule-ui`, built so the
> owner's other calendar app could consume them. The owner has since cut that for a leaner v1: the
> calendar is now ordinary app code. Nothing consumed the packages yet, so there was no API to break.
> Extraction stays possible later, when a second consumer actually exists.

Calendar logic lives in `features/schedule/`; calendar views live in `components/calendar/`. The
designs in `docs/schedule-core.md` and `docs/schedule-ui.md` still describe what to build — the
interval algebra, the DST policy, overlap packing, the theme contract — read them as the design for
this module rather than for two packages.

The rules that survive de-packaging, because they were never really about packaging:

- **Keep the pure logic pure.** Interval arithmetic, recurrence expansion and availability
  computation are functions over plain data with no I/O, no React and no Supabase imports. They need
  to stay callable from a Supabase Edge Function and the SQL availability path, where React cannot
  go. Put them in `features/schedule/`, not in a component.
- **Nothing calendar-shaped in route files.** Route files wire things together and stay thin.
- **ISO 8601 strings at every boundary, not `Date` objects.** Data crosses HTTP, RPC and process
  boundaries unchanged, and test fixtures stay plain JSON.
- **Theme in, no colors out.** Calendar views take color from theme tokens, never literals, so the
  user's palette and light/dark setting are respected.
- **Test the math properly.** Full unit coverage of the interval, recurrence and availability
  functions is not optional — DST boundaries, cross-zone viewing, and exception-heavy recurring
  items. That is where the subtle bugs live, whether or not it ships as a package.

## Planned layout

```
app/                        # expo-router routes
  (tabs)/
    calendar/               # personal + group calendar views
    form/                   # schedule item create/edit, photo import
    account/                # profile, friends, groups, settings
  (auth)/                   # sign-in / sign-up
components/                 # shared presentational components
  calendar/                 # MonthView, WeekView, DayView, AgendaList, availability views
features/
  schedule/                 # interval algebra, recurrence, free/busy, availability — pure, no I/O
  groups/                   # groups, membership, invites
  events/                   # shared plans and attendees
lib/
  supabase.ts               # typed client
  database.types.ts         # generated — never hand-edit
theme/                      # tokens, light/dark, user-selectable palettes
supabase/
  migrations/               # timestamped SQL, forward-only
  functions/
    parse-schedule-image/   # Edge Function: photo -> structured shifts (post-v1)
web/                        # static marketing + legal site, deployed by Netlify
docs/schema.md              # the data model
```

`web/` is **not** the app. Friends is React Native and does not build for web. That directory is a
plain static site hosting the landing page, privacy policy, and support page — the last two are
required by App Store review (T8.4). `netlify.toml` points Netlify at it; without that config Netlify
tries to build the mobile app and fails every deploy preview.

Feature logic goes in `features/`, not in route files. Route files wire things together and stay thin.

## Commands

```bash
npx expo start                      # dev server; open on device via a dev build
npx tsc --noEmit                    # typecheck
npm run lint                        # eslint
npm test                            # jest (app)

supabase start                      # local Postgres + Auth + Storage
supabase migration new <name>       # create a migration
supabase db reset                   # replay all migrations locally
supabase gen types typescript --local > lib/database.types.ts
```

Regenerate `lib/database.types.ts` after every migration and commit it in the same change.

The `supabase` CLI is pinned to an **exact** version in `devDependencies`, not a range. CI compares
the committed types byte-for-byte against freshly generated ones, and the generator's output changes
between CLI versions — a floating range makes that check fail the next time anyone refreshes the
lockfile, for reasons nothing to do with the schema. Bumping the CLI means regenerating the types in
the same commit.

## Domain model

Use this vocabulary consistently — in code, in schemas, in commit messages, in UI copy.

- **Friend** — a user account. Friendship is mutual and requires acceptance.
- **Group** — a named set of friends with a composite calendar and a message thread.
- **Schedule item** — one block of time on *one* friend's calendar. Items mark the owner
  *unavailable* by default; availability is the absence of items, not a stored value.
- **Event** — a shared plan belonging to a group, with a time and attendees. Distinct from a schedule
  item, which is one person's time. Events are what an availability window gets turned into, and what
  financing will attach to (P1). Not recurring in the MVP — recurrence belongs to schedule items.
- **Occurrence** — a single materialized instance of a schedule item. A non-recurring item has one
  occurrence; a recurring item has many, generated from its rule at query time.
- **Availability window** — a computed span in which a given set of people have no overlapping
  occurrences. Never stored; always derived.

### Authentication

Passwordless: Supabase Auth emails a numeric OTP code, which the user types in. There is no password
and no magic link, and sign-up and sign-in are deliberately the same flow.

- The emailed template must contain `{{ .Token }}`, not a link.
- Code length is configurable (6–10) in the project's email settings, so never hardcode six.
- Phone OTP is deferred, not rejected: US SMS needs A2P 10DLC carrier registration before a single
  message sends. `verifyOtp` takes the same shape for phone, so `features/auth/auth.ts` keeps the
  identifier as a parameter — adding phone is a caller change. Worth revisiting at M3, where friend
  discovery makes phone numbers genuinely useful.
- Sessions live in the device Keychain through `features/auth/secureStorage.ts`, not AsyncStorage: a
  session is a bearer token for the whole account. SecureStore rejects values over 2048 bytes and
  real sessions exceed that, so the adapter chunks — don't replace it with a naive one that passes in
  development and fails on a longer token.

### Visibility

Two orthogonal axes. Keep them separate — conflating them is the most likely source of privacy bugs.

**Audience** — *who* can see the item at all: the owner only, all friends, specific groups, or
specific individuals.

**Detail level** — *what* they see. Three levels, ordered:

| Level | The viewer sees |
| --- | --- |
| `hidden` | Nothing. The owner appears free during this block. |
| `busy` | An opaque block. Time is taken; no title, no location, no notes. This is the README's "ambiguous" mode and the default. |
| `details` | Title, location, and notes. The README's "transparent" mode — "I am at work 9am–5pm". |

An item carries a `default_visibility` that applies to all of the owner's friends, plus zero or more
*share* grants that raise the level for a specific group or individual. Grants only ever raise;
they never lower. A viewer's effective level is the highest level granted to them by any path.

**Rules that must hold everywhere:**

- Effective visibility is enforced in Postgres via RLS, not in the client. The client must never be
  the only thing standing between a viewer and a title they shouldn't see.
- A `hidden` item does not contribute to availability calculations for that viewer. This is
  deliberate: hiding an item means appearing free, and the UI should make that consequence clear
  when a user picks it.
- Never send a field the viewer isn't entitled to and rely on the UI to omit it. Views and RLS
  policies strip `title`, `location`, and `notes` at the `busy` level.

### Availability

Group availability is computed, never stored:

1. Expand every member's items into occurrences over the requested range.
2. Drop occurrences the viewer cannot see (`hidden` for them).
3. Subtract the union of remaining occurrences from the range.
4. What's left is the availability window set. Windows where *every* member is free get the
   all-clear highlight.

Availability is always relative to a viewer. Two members of the same group can legitimately see
different availability for the same third person. Never cache a computed availability set across
viewers.

## Time rules

Read these before writing any date code. They are the invariants most likely to be violated.

- Store instants as `timestamptz` (UTC). Store the item's originating IANA zone alongside it in
  `time_zone`.
- **Expand recurrence in the item's local wall-clock time, then convert to UTC.** A "every weekday
  at 9am" shift stays at 9am local across a DST boundary; expanding in UTC silently shifts it by an
  hour for half the year.
- Recurrence rules are RFC 5545 `RRULE` strings. Do not invent a custom recurrence format.
- Exceptions to a recurring item (a cancelled or moved instance) are rows in
  `schedule_item_exceptions`, keyed by the original occurrence start. Never mutate the parent rule to
  express a one-off change.
- All-day items are stored as local-midnight-to-local-midnight in the item's zone, not as a
  separate date type.
- Render in the *viewer's* current zone, and label the zone whenever it differs from the item's.

## Schedule photo import — post-v1

> **Deferred.** v1 ships without this. The design below is settled and stays here for when it's
> picked up; the `schedule_items.source` and `import_id` columns already anticipate it. Two things
> need resolving before it ships that aren't solved below: per-user rate limiting (every parse is a
> paid API call) and a deletion lifecycle for uploaded images.

The README's headline feature: photograph a work schedule, get shifts on the calendar.

Flow: image → Supabase Storage → Edge Function `parse-schedule-image` → structured shifts → user
confirms in the Form tab → rows inserted.

Implementation notes for that Edge Function:

- Call Claude through the official SDK (`@anthropic-ai/sdk`), model `claude-opus-5`.
- Use structured outputs (`client.messages.parse()` with `output_config.format`) so the returned
  shifts validate against a schema — do not parse free-form text.
- Adaptive thinking is on by default on this model; `max_tokens` caps thinking *plus* output, so
  leave headroom (~16000 for a non-streaming call).
- Never write parsed shifts straight to the calendar. The extraction is a *proposal*; the user
  confirms or edits it in the Form tab first. Photographed schedules are smudged, cropped, and
  ambiguous, and silently inserting a wrong shift is worse than asking.
- The API key lives in Edge Function secrets. It never ships in the app bundle.

## Theming

Per the README: one primary color, a few shades of it, white text on the primary (inverted in dark
mode), light and dark, user-selectable palettes.

- All color goes through theme tokens. No hard-coded hex values in components — a literal color in a
  component is a bug, because it won't follow the user's chosen palette or their light/dark setting.
- Both modes must be legible for every shipped palette. Check contrast on text over the primary.
- Availability states (free / partially free / busy) are among the tokens, and must stay
  distinguishable without relying on hue alone.
- Calendar views read the same theme tokens as everything else. The `CalendarTheme` shape in
  `docs/schedule-ui.md` is still the right model for what those views need; it is now part of the
  app's theme rather than a package's public contract. Adding a palette should never mean editing a
  calendar component.

## Conventions

- TypeScript strict. No `any` in committed code; if a type is genuinely unknown, use `unknown` and
  narrow it.
- Database identifiers are `snake_case`; TypeScript is `camelCase`. Convert at the data-access
  boundary, not scattered through components.
- Migrations are forward-only and never edited after they're pushed. Fix a mistake with a new
  migration.
- Every table with user data gets RLS enabled and explicit policies in the same migration that
  creates it. A table without policies is a leak.
- Tests: full unit coverage of the schedule math in `features/schedule/` is not optional — that's
  where the subtle bugs live. Include DST-boundary, cross-zone, and exception-heavy cases.

## Working in this repo

Development happens through Claude Code, with pull requests reviewed by the repo owner.

- Branch from the default branch; one logical change per PR.
- Describe *what changed and why* in the PR body, and call out anything you were unsure about — the
  owner's review is the design feedback loop, so surface the judgment calls rather than burying them.
- Migrations, generated types, and the code that depends on them belong in the same PR.
- If a change alters visibility semantics, availability math, or time handling, say so explicitly in
  the PR description and update this file or `docs/schema.md` in the same change.

## Reporting to Dev HQ

This repo reports its progress to the owner's Dev HQ dashboard through the `hq` MCP server in
`.mcp.json`. Project id: `friends`. The general rules are in `docs/hq-protocol.md`; this section maps
them onto how this repo already works.

- **`nextSteps`** = the current action's remaining requirements, the same items as the "Next up"
  block. **`waitingOn`** = the decisions marked in that block, or the open PR's number and title.
- **`milestones`** = the roadmap's tasks, T1–T8, by name. Tick one only when every action under it
  has merged and `docs/roadmap.md` marks it done. The roadmap stays the source of truth; HQ mirrors it.
- **`resume`** names the current task and action (e.g. "T2 · A2.1 schedule-core v0"), so the
  dashboard and the roadmap line up.
- The server needs `HQ_TOKEN` in the environment (local shell, or the cloud environment's variables).
  If the `hq` tools are missing or return 401, carry on with the work and mention it once in
  "Next up". Reporting never blocks a PR.

@docs/hq-protocol.md

## Open decisions

Not yet settled. Raise them when the work reaches them rather than picking silently:

- Push notifications (Expo push vs. APNs directly) for group messages and plan invites.
- Whether to sync with the iOS system calendar (EventKit), or stay self-contained.
- Free-tier limits: number of groups, message retention.
- Account deletion cascade — what happens to a deleted user's messages, and to a group whose last
  owner leaves. Needed by T8.1.

- Whether confirming an event also writes a schedule item onto each attendee's calendar, or events
  render alongside items. M4 decides with the calendar in front of us.
- Money representation for event financing — integer minor units or `numeric`, never floats. P1.

Settled, recorded so they aren't relitigated: **no group-level visibility floor** (per-item grants
only — see `docs/schema.md`); **group invite links only**, not public availability links, which would
require an unauthenticated read path around RLS; **groups get an explicit event object** (forced by
event financing — costs attach to a shared plan, not to a personal busy block).
