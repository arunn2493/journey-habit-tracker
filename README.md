# Journey Habit Tracker

Journey is a mobile-first web app for daily habits. The name is a working title.

## What v1 does

- Email and password accounts with verified email and password reset
- Private, account-owned habits and progress that sync across devices
- Add a habit starting today or on a future date, choose weekdays and an emoji, then edit or remove it
- Swipe a habit row right to complete it; swipe left to undo on the same day
- Sunday-first week, month, and year calendars with a star when every planned habit was completed
- Read-only day detail for past dates, including dated notes for removed habits and schedule changes
- Device time zone by default, with a manual override

The growing island, rest days, and backfilling are outside v1.

## Run locally

1. Create a Firebase project and web app. Enable Email/Password in Authentication and create a Firestore database.
2. Deploy `firestore.rules` to that project. Keep all data locked until these rules are active.
3. Copy `.env.example` to `.env` and fill in the Firebase web configuration values. These values identify the client app; Firestore rules protect private data.
4. Run `npm install` and `npm run dev`.

`npm run build` checks TypeScript and builds the static site in `dist/`.

For visual review only, a local development build supports `/?preview=1` with invented sample data. That route is excluded from production behavior.

## Data model

Each account owns a profile document at `users/{uid}`, habits at `users/{uid}/habits/{habitId}`, and check-ins at `users/{uid}/checkins/{habitId}_{YYYY-MM-DD}`. A habit's `cadence_history` records weekday revisions with an effective date. Schedule edits take effect tomorrow, and removed habits retain their documents, so earlier calendar dates remain explainable. A rename or emoji edit updates all historical views.

The browser blocks edits to past dates and validates that a check-in uses the current date in the selected time zone. Firestore rules enforce account ownership and email verification. Direct API access by a signed-in user can still alter their own historical records; a server-enforced date lock is a candidate for a later release.

## Deployment

The app is a static Vite build suitable for Vercel Hobby. Set the four `VITE_FIREBASE_*` variables from `.env.example` in Vercel, then add `habits.utopiaa.net` as a custom domain. Create only the `habits` CNAME record in GoDaddy using the target Vercel provides. Add `habits.utopiaa.net` to Firebase Authentication's authorized domains before inviting users.
