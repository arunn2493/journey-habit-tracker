# Product brief — Journey v1

## Purpose

Help individuals show up for daily habits and see their progress at a glance on a phone. This project is also a place to practice explicit product decisions and iteration with real users.

## Accepted decisions

| Area | V1 decision |
| --- | --- |
| Platform | Installable web app for iPhone and Android |
| Accounts | Google-only sign-in; editable display name; each person's data is private. Existing password accounts may need manual recovery. |
| Habits | Done/not done on chosen weekdays; first planned day is today or the next selected weekday; emoji for each habit |
| Interaction | Swipe right to fill and complete; swipe left to undo today. Fill follows the finger, then settles on release. |
| Habit order | Drag the handle on Today; surrounding rows slide aside to preview the destination. Order saves privately and follows the user across devices. |
| History | Day Details allows check-in edits for today and the previous two calendar days in the user's selected time zone; older dates are view only |
| Progress | Today list; Sunday-first week, month, year calendars; star only when all planned habits were completed; partial day uses a half-filled circle |
| Personalization | Today greets people with their saved display name and gives a short message suited to their progress that day |
| Celebration | Completing the final planned habit today, from Today or Day Details, shows a short party-popper message; undoing and re-completing can show it again; reduced-motion users see the message without confetti movement |
| Day detail | Shows completed and missed habits; boxes can be checked or unchecked through two days ago; older dates are view only; one date heading sits above the title; removed habits and schedule changes effective on that date have dated notes |
| Navigation | Journey wordmark opens Today; a rightward swipe from the left edge goes back on nested views and returns to the prior tab |
| Habit changes | No date picker. Schedule edits apply from today onward; the next planned day is shown before saving. Past plans stay as they were. A saved check-in for today remains recorded but does not count if the habit is no longer due today. A dated activity log records creation, name, emoji, schedule, and removal changes. |
| Empty day | No star when there were no planned habits |
| Time zone | Follow device by default; manual override; existing recorded dates stay put |
| Visual direction | Design A's warm sage, orange and green; Design B's simple path toward a goal logo |
| Repository | Public source code; private user data |
| Launch | Vercel Hobby at habits.utopiaa.net; GoDaddy `habits` CNAME; apex website unchanged |
| Island | Defer the growing island reward system |

## V1 journey

Sign in with Google → add a habit with weekday schedule and emoji → swipe to complete it today → inspect week/month/year stars → tap a date for detail → edit or remove a habit in Habits → manage account settings.

## Decisions to revisit with users

- Final public name; “Journey” is already used by another habit product.
- More flexible schedules beyond chosen weekdays.
- Whether the half-filled partial-day mark is clear to users.
- Whether a growing island adds value after the core loop is useful.
- Whether to add reminders, export, or an offline mode.

## Learning loop

Before adding features, observe a small group using v1. Ask whether they can add a habit, complete one, understand the star and partial marks, and recover from a missed day. Record what they actually do and what they expected; use that evidence to prioritize the next release.
