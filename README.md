# PaperTrail order tracker

A small app for an operations team to track document orders, plus a status page for customers.
Next.js, TypeScript, Prisma and SQLite.

> **TODO before submitting:** complete every section marked TODO, then delete this note.

## Run it

You need Node 22.12 or newer.

```sh
npm install
npm test
npm run dev
```

Open http://localhost:3000. `npm run dev` creates the database and loads the sample data the first time. It never overwrites changes you've made; `npm run db:reset` goes back to the original sample data.

| Page | What it's for |
| --- | --- |
| `/` | Order list, with filters for stage and late or at risk |
| `/orders/PT-1001` | One order: move it, hold it, see its history |
| `/today` | Part 2: which orders to work on first |
| `/track` | Customer status page. Try `PT-1004` with `lucas.pereira@example.com` |

**Changing today's date:** edit `APP_TODAY` in `src/config.ts`. Set it to `"real"` to use the actual date.

## Where things are

- `src/domain`: the rules, as plain functions with no database or web code. Start with `transitions.ts` and `timing.ts`.
- `src/server`: database access, the data import, and saving a change with its history entry.
- `src/app`: pages and two API routes.

## Choices I made where things were unclear

**Dates and holds**

- **A hold doesn't pause the clock.** The brief defines late without an exception for holds, and the customer is still waiting. The list shows how long each order has been on hold.
- **An order received at a weekend** starts counting on Monday, as day 1. PT-1006 is the example.
- **`stageSince` resets when a hold ends**, because the order enters that stage again that day. The history keeps the full record.
- **Late and at risk use our due date only**, as the brief says. If the customer needs it sooner (PT-1007, PT-1008, PT-1011), the list says so separately.
- **History times** use the actual time of day on the app's "today", so they agree with the other dates.

**Moving orders**

- **A move request names the stage it's moving to.** If someone double-clicks, the second request is rejected instead of skipping a stage.
- **There is no moving backwards**, and delivered orders can't be changed.

**Untidy data**

- **PT-1003** has capitals and a trailing space in the email. Emails are cleaned on import, and what the customer types is cleaned the same way.
- **PT-1007 and PT-1008** look like the same order entered twice. Both are flagged, and neither is removed: a person should ask the customer.
- **PT-1009** is on hold with no reason. It's imported and flagged. New holds always need a reason.
- **PT-1005** was delivered 4 working days late. It isn't counted as late now, but there is a note on it.
- **Imported orders start with an empty history**, because I didn't want to invent events nobody recorded.

**What customers see**

- **Customers don't see** hold reasons, staff names, history or internal flags. Hold reasons are free text written for colleagues, so they may not be suitable to show.
- **If an order is late, the page says so** and apologises, instead of showing a date that has passed.
- **A wrong email and an unknown reference get the same message**, so nobody can use the page to find out which orders exist.

## Part 2: which 10 orders?

**How it picks.** `/today` ranks orders by spare time: working days until the deadline, minus the steps left, counting one day per step. The deadline is our due date or the customer's needed-by date, whichever is sooner. Sorting by due date alone would treat an order that only needs delivering the same as one nobody has started. Each pick shows its reason, so she can overrule it. Orders on hold are listed separately, because they can't move and shouldn't use up her 10.

**Where it picks badly.** An order at Submitted may be waiting on an outside authority. If it's very late, it stays at the top every day even when she can do nothing, and pushes out an order she could finish. PT-1001, ranked first today, could be one.

**What I'd ask her first**

- Which stages can you move yourself, and which wait on someone else?
- How long does each step really take, for each service?
- Is it worse to miss our target or the customer's date?
- Would you rather finish one very late order or stop two from becoming late?

## The tool that was new to me

TODO: name the tool (for example Prisma), how you learned it, and one thing that confused you.

## How I used AI

I used Claude. It wrote the first version of the code, the tests and this README from the brief, including the first draft of the choices above.

TODO, in your own words:

- what you checked, and how
- one thing it got wrong or that you changed
- anything you rewrote yourself

## Unfinished, and what I'd do next

- **No login.** Anyone who can open the site can see the team pages. The brief didn't ask for one, but it must exist before real use, and `/track` should be the only public page.
- **No limit on attempts at `/track`.** References are easy to guess, so the email is the only protection. I'd add rate limiting before launch.
- **A hold message for customers.** A second, optional field written for the customer would answer "what do you need from me?" without exposing internal notes.
- **Adding a missing hold reason.** Today you take the order off hold and put it back on with a reason.
- **Public holidays** are ignored, as the brief asks.
- **No browser tests.** The automated tests cover the rules, import, database and customer view, not the pages.

**Time spent:** TODO
