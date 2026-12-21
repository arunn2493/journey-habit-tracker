# Product brief — Journey v1

## Purpose

Help individuals show up for daily habits and see their progress at a glance on a phone. This project is also a place to practice explicit product decisions and iteration with real users.

## Accepted decisions

| Area | V1 decision |
| --- | --- |
| Platform | Installable web app for iPhone and Android |
| Accounts | Open email and password sign-up; each person's data is private |
| Habits | Daily, done/not done; start today or in the future |
| Interaction | Press and hold to fill; completion can be undone today |
| History | No backfilling or past-day edits |
| Progress | Today list; week, month, year calendars; cross only when all planned habits were completed |
| Day detail | Shows completed and missed habits; removed habits are marked with a dated note |
| Habit changes | Rename updates names in history; removal leaves prior dates as they were |
| Empty day | No cross when there were no planned habits |
| Time zone | Follow device by default; manual override; existing recorded dates stay put |
| Visual direction | Modern, sleek, vibrant interpretation of the supplied Dribbble reference |
| Repository | Public source code; private user data |
| Island | Defer the growing island reward system |

## V1 journey

Sign up → verify email → add a habit → hold to complete it today → inspect week/month/year crosses → tap a date for detail → rename or remove a habit in Habits → manage account settings.

## Decisions to revisit with users

- Final public name; “Journey” is already used by another habit product.
- Scheduling beyond daily habits.
- Whether partial progress needs richer visual treatment.
- Whether a growing island adds value after the core loop is useful.
- Whether to add reminders, export, or an offline mode.

## Learning loop

Before adding features, observe a small group using v1. Ask whether they can add a habit, complete one, understand the cross marks, and recover from a missed day. Record what they actually do and what they expected; use that evidence to prioritize the next release.
