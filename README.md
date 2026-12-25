# Journey Habit Tracker

Journey is a mobile-first web app for daily habits. The name is a working title.

## What v1 does

- Google sign-in, with an editable display name and no app password
- Private, account-owned habits and progress that sync across devices
- Add a habit with chosen weekdays and an emoji; its first planned day is today or the next selected day
- Change a schedule from today forward without choosing an effective date; review changes in the Habits activity log
- Swipe a habit row right to complete it or left to undo; the fill follows your finger and settles on release
- Drag the handle beside a Today habit to reorder it; other rows slide aside and the order syncs across devices
- Sunday-first week, month, and year calendars with a star when every planned habit was completed
- Day Details can check or uncheck planned habits for today and the previous two calendar days; older dates are view only, with dated notes for removed habits and schedule changes
- Left-edge swipe to return from day detail or habit editing, and a Journey logo that opens Today
- Device time zone by default, with a manual override

The growing island and rest days are outside v1. Backfilling is limited to the previous two calendar days.

## Run locally

1. Create a Firebase project and web app. Enable Google in Authentication, authorize the app's domain, and create a Firestore database.
2. Deploy `firestore.rules` to that project. Keep all data locked until these rules are active.
3. Copy `.env.example` to `.env` and fill in the Firebase web configuration values. These values identify the client app; Firestore rules protect private data.
4. Run `npm install` and `npm run dev`.

`npm run build` checks TypeScript and builds the static site in `dist/`.

For visual review only, a local development build supports `/?preview=1` with invented sample data. That route is excluded from production behavior.

## Data model

The profile's optional `habit_order` list stores the order chosen on Today.

Each account owns a profile document at `users/{uid}`, habits at `users/{uid}/habits/{habitId}`, and check-ins at `users/{uid}/checkins/{habitId}_{YYYY-MM-DD}`. A habit's `cadence_history` preserves weekday plans for earlier dates. New habits begin on the next selected weekday, including today. Schedule edits apply from today and replace any future scheduled revision; past dates keep their original plans. The `change_log` records the date and details of habit edits. Removed habits retain their documents, so earlier calendar dates remain explainable. A rename or emoji edit updates names and emoji across historical views. If a schedule edit removes today from the plan, an existing check-in remains stored but no longer counts toward today's completion.

The browser allows check-in edits for today and the previous two calendar days in the selected time zone. Firestore rules enforce account ownership and email verification. Direct API access by a signed-in user can still alter their own historical records; a server-enforced date lock is a candidate for a later release. Existing password accounts are retained in Firebase, but the app now requires Google sign-in. If Google creates a different user ID or reports an account collision, the old habits require manual recovery.

## Deployment

The public app is deployed on Vercel Hobby at [habits.utopiaa.net](https://habits.utopiaa.net). Vercel builds the `main` branch automatically. The four `VITE_FIREBASE_*` settings are configured for Production and Preview. GoDaddy has a `habits` CNAME pointing to Vercel; the apex site and its DNS records are untouched. `habits.utopiaa.net` is in Firebase Authentication's authorized domains.

To deploy a copy, set the four `VITE_FIREBASE_*` variables from `.env.example` in Vercel and publish the matching `firestore.rules` to your Firebase project before inviting users.
