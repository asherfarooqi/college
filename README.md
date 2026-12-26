# Vela

A browser-based transfer planner. It shows how many semesters each school would really take you to finish, and what stands in the way. It covers UVA, Virginia Tech, William & Mary, George Mason, James Madison, VCU, Old Dominion, Maryland (College Park), Rutgers (New Brunswick) and Penn State (University Park).

It's for students and families comparing schools, and for educational consultants working through several students' plans.

## Run locally

Open index.html in a modern browser, or run the following from this folder for consistent local storage.

```sh
python3 -m http.server 8741 --bind 127.0.0.1
```

Then open http://127.0.0.1:8741/. No install, API keys or subscriptions are needed.

## Project map

- index.html, schools.html, about.html and dashboard.html are the public pages and My plans. site.js runs them.
- planner.html and app.js are the planner: details, results, to-do list and report.
- rules.js holds school requirements, deadlines, official URLs, the review date and the graduation estimate.
- pdf.js generates the family report. ui.js holds shared helpers, the semester bar and the calendar file.
- profiles.js manages workspaces in browser storage.
- style.css is the one stylesheet.
- TransferIQ.html redirects old links to planner.html. Storage keys keep their original names, so earlier saved plans still open.
- Vela-Example.pdf and Vela-Fall-2027.ics are samples exported from the planner.

Run the tests with `node test.cjs`. When you change a CSS or JS file, raise the `?v=` number in the HTML pages so browsers fetch the new one.

## How the graduation estimate works

For each school, `estimate` in rules.js takes the longest of:

1. Credits left (120, or the Virginia Tech degree total) divided by the planned course load.
2. Credits or semesters the school says must be completed there.
3. A fixed program length, such as McIntire's three years.

It is a best case. It assumes every credit brought in counts, uses fall and spring terms only, and ignores course sequencing.

## Keeping the rules current

Recheck every published requirement before each cycle and update `date` in rules.js. Dates for 2028 and later are projected from the 2027 cycle and labeled that way. Penn State has no calendar date because its priority dates vary by major.

## Limits and privacy

Workspaces organize saved plans. They are not accounts, and anyone using the same browser can open them. There is no backend or cloud sync. My plans can download and restore a backup file, which includes private notes. Private notes are left out of family reports. Use codes instead of names, and keep real reports, backups and transcripts out of version control.

Business is the only program reviewed in detail. Vela can't determine guaranteed admission, course equivalencies, admission probability or a final graduation date.
