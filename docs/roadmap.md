# Roadmap — MVP

The work tree. Three levels:

```
MILESTONE     a phase. Done when all its actions are done.
  ACTION      one pull request. Done when its requirements are met and it's merged.
    REQUIREMENT   a checkable condition. Done or not done.
```

**Traversal.** Finish an action's requirements → open the PR → on merge, mark the action done here and
move to the *next action in the same milestone*. Return to the milestone level only when its actions
are all done. Don't jump branches without saying so and why.

**Detail decays with distance.** Near actions get checkable requirements; far ones stay coarse and
marked provisional until we reach them. Don't write confident requirements for work behind several
unknowns.

**Status key:** `[ ]` not started · `[~]` in progress · `[x]` done

---

## The finish line

**Something the owner can test with friends.** Not a public launch.

That bar is much lower than the App Store, and the difference is worth stating because it reorders
everything: internal TestFlight takes up to 100 testers with **no Beta App Review**, and builds reach
them as soon as they finish processing. External testing reaches 10,000 by public link but needs Beta
App Review plus a beta description and feedback email. **Neither** requires full App Store review, a
privacy policy, App Privacy disclosures, in-app account deletion, or screenshots.

So the compliance work that used to sit in the middle of the plan gates *launch*, not *testing*, and
now lives after the MVP line.

**MVP = M1 through M5.** Everything in P1–P5 is deliberately after it.

---

## M1 — Foundation `[~]`

### A1.1 — Monorepo, Expo scaffold, CI `[x]`

- [x] npm workspaces with `packages/*`, app at root — *superseded: packages removed, see M-note below*
- [x] Expo (managed) + TypeScript strict; `npx tsc --noEmit` clean
- [x] expo-router with tab routes stubbed
- [x] Metro resolves the project
- [x] ESLint + Prettier + Jest; `npm test` and `npm run lint` pass
- [x] GitHub Actions runs typecheck, lint, and tests on every PR
- [x] `.env` handling for local vs. production Supabase, with no secrets committed
- [ ] **App runs on a physical iPhone via an EAS development build, and tabs navigate** —
      *amended from "boots in the iOS simulator": the owner has no Mac, so the simulator cannot be
      the check. Still unverified; nobody has run the app.* Closed by M5.

### A1.2 — Identity schema `[x]`

- [x] Migration creates `profiles`, `friendships`, `groups`, `group_members`
- [x] RLS enabled with policies on all four, enforced by an executable test suite
- [x] Trigger creates a `profiles` row on `auth.users` insert
- [x] Seed script produces a usable dev dataset
- [x] `lib/database.types.ts` generated and committed
- [x] Policy tests cover the negative cases: a stranger cannot read a profile or enumerate the table,
      cannot forge a friendship, cannot self-accept, cannot add group members
- [ ] `supabase start` runs on the owner's machine — needs Docker Desktop; CI covers the equivalent

### A1.3 — Auth, session, onboarding `[x]`

- [x] `lib/supabase.ts`: typed client over `lib/database.types.ts`, reading `EXPO_PUBLIC_SUPABASE_URL`
      and `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- [x] Passwordless sign-in, sign-up and sign-out against Supabase Auth — an emailed OTP code, not a
      magic link and not a password. See "Auth method" below.
- [x] `(auth)` route group; signed-out users cannot reach `(tabs)`
- [x] Session context provider; TanStack Query configured with the authed client
- [x] Onboarding captures handle, display name, and time zone into the `profiles` row the trigger
      already created
- [x] Session persisted in the Keychain via a chunked SecureStore adapter, covered by unit tests
- [ ] **Verified working against a live project** — written and bundling, but no code path has run
      against real Supabase and no email has been sent. Closed by M5, with the dashboard setup below.

**Auth method: emailed OTP code.** Chosen over the alternatives for concrete reasons, recorded so it
is not relitigated. A magic *link* must deep-link back into the app, which can only be verified on a
device build — M5 — so sign-in would be untestable until the last milestone of the MVP. Phone OTP
needs A2P 10DLC carrier registration for US numbers (~$20 up front, campaign approval estimated
under a week and the most common failure point) before one friend could sign in. The emailed code
needs neither. `verifyOtp` takes the same shape for phone, so adding it later is a caller change,
not a rewrite.

**Dashboard setup the owner must do before anyone can sign in:** a custom SMTP sender (Supabase's
built-in one allows only a handful of messages an hour, which a group signing up the same evening
would exhaust), and `{{ .Token }}` added to the Magic Link email template, or the email carries a
link instead of a code.

---

## M2 — Schedule and calendar `[ ]`

Where the app starts doing something. **One calendar view, not four** — month, agenda and
drag-to-create are polish (P3) and would delay the first test for no gain.

### A2.1 — Schedule item schema `[ ]`
Migration for `schedule_items`, `schedule_item_exceptions`, `schedule_item_shares`; the
`effective_visibility` function; RLS plus the redacting view that strips `title`, `location` and
`notes` at the `busy` level. Policy tests are the merge gate. Regenerated types in the same PR.

### A2.2 — Schedule math `[ ]`
`features/schedule/`: interval algebra, then zone-correct recurrence expansion — expand in the item's
local wall-clock time, then convert to UTC. DST policy, exceptions keyed by original occurrence start,
golden fixtures as plain JSON. Pure functions, no I/O, no React, no Supabase imports.

### A2.3 — One calendar view `[ ]`
A week view in `components/calendar/`, rendering real occurrences from Supabase in the viewer's zone.
Overlap packing lives in a tested pure function, not in the component.

### A2.4 — Create and edit items `[ ]`
The Form tab: create and edit a schedule item, set recurrence, choose visibility. The visibility
picker must make the "hidden means you appear free" consequence visible at the point of choosing it.

---

## M3 — Social `[ ]`

*Provisional — requirements firm up when M2 lands.*

### A3.1 — Friends `[ ]`
Discovery by handle through a narrow `security definer` function returning only public columns — the
`profiles` table is deliberately closed to strangers, so a blanket read policy is not an option.
Requests, acceptance, removal. Empty states.

### A3.2 — Groups and invite links `[ ]`
Group creation, membership, roles. A `group_invites` table (token, group, creator, expiry, max uses,
revocation) and the deep link that redeems one through a `security definer` function.

---

## M4 — The loop `[ ]`

*Provisional.* The reason the app exists: find a time that works, then make the plan.

### A4.1 — Group composite calendar `[ ]`
A group's combined calendar, respecting each viewer's effective visibility. Two members can
legitimately see different availability for the same third person.

### A4.2 — Free-window highlighting `[ ]`
Availability computed, never stored: expand, drop what the viewer cannot see, subtract from the range.
Highlight windows where everyone is free; tap one to see who is available.

### A4.3 — Events `[ ]`
`events` and `event_attendees` (see `docs/schema.md`). An event is a shared plan with attendees,
distinct from a schedule item, which is one person's time. Created from a chosen availability window.
This is what makes the loop close instead of ending in a group chat elsewhere.

---

## M5 — On their phones `[ ]`

*Provisional.* The first point anyone has actually used the app.

### A5.1 — EAS development build `[ ]`
Build profiles and signing; a dev build installed on the owner's iPhone. Closes A1.1's last
requirement. Expect the reported Windows failure mode: *"iTunes service key is empty"*.

### A5.2 — TestFlight `[ ]`
Internal testing is fastest for a handful of people — no Beta App Review, but each tester needs App
Store Connect access. External testing is a public link but waits on Beta App Review and needs a beta
description and feedback email. Decide here.

---

# ——— MVP line: friends can use it ———

## P1 — Event financing `[ ]`

The owner's addition, deliberately after the MVP. Schedule a dinner; record who paid, the total, and
a photo of the receipt; attendees claim their share and are marked paid or unpaid.

Hangs off `events` by design, which is why the event object went into the schema at M4 rather than
being retrofitted. Receipt photos bring Storage, an upload path and an image deletion lifecycle — the
same problems photo import has, and the reason this is its own milestone rather than a tail on M4.

## P2 — Chat `[ ]`

Per-group threads over Realtime, and the push notifications they need to be worth having. Deferred
because friends already have group chats better than anything we would build. Returns as the fourth
tab; until then the tab bar has three.

## P3 — Polish `[ ]`

Month and agenda views, drag to create/move/resize, user-selectable palettes with contrast checked in
both modes, an accessibility pass (screen reader labels, Dynamic Type, hit targets, and a non-gesture
path for every drag), and timezone-change handling when the owner travels.

## P4 — App Store launch `[ ]`

In-app account deletion (**required** by App Store guidelines for any app with signup), a real privacy
policy written against what the app stores, App Privacy disclosures, a monitored support contact,
screenshots, and review. The drafts in `web/` are the starting point and are explicitly not
launch-ready.

Also needs the account deletion cascade decided: what happens to a departed user's content, and to a
group whose last owner leaves.

## P5 — Schedule photo import `[ ]`

The README's headline feature: photograph a work schedule, get shifts on the calendar. Design is
settled in `CLAUDE.md`. Needs per-user rate limiting (every parse is a paid API call) and an image
deletion lifecycle before it ships.

---

## Note on the removed packages

A1.1 built the calendar as two publishable packages, `schedule-core` and `schedule-ui`, so another
project could consume them. That split is gone: the calendar is ordinary app code in
`features/schedule/` and `components/calendar/`. Nothing consumed the packages, so there was no API to
break. `docs/schedule-core.md` and `docs/schedule-ui.md` still describe what to build.

## Deferred, not scheduled

- Push notifications — Expo push vs. APNs directly
- iOS system calendar sync via EventKit
- Public availability links (Calendly-shaped) — would need a safe unauthenticated read path
- Web support
- Free-tier limits: group count, message retention
