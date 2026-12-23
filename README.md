# Vela

A browser-based transfer planning workspace for students and educational consultants comparing UVA, Virginia Tech, William & Mary, George Mason, James Madison, VCU, Old Dominion, Maryland (College Park), Rutgers (New Brunswick) and Penn State (University Park).

## Run locally

Open index.html in a modern browser, or run the following from this folder for consistent local storage.

```sh
python3 -m http.server 8741 --bind 127.0.0.1
```

Open http://127.0.0.1:8741/ and choose the example or start a new plan. No install, API keys or subscriptions are needed.

## Project map

- index.html, schools.html, about.html and dashboard.html provide the public pages and local workspace.
- TransferIQ.html and app.js handle comparisons, pinned plans, assignments and reports.
- profiles.js and site.js manage browser-local profiles and navigation.
- rules.js holds school requirements, official URLs and the review date. Recheck published requirements for the intended entry term.
- pdf.js generates the family PDF locally. Vela-Example.pdf is a fictional example.
- style.css contains shared responsive layouts.

Run the policy suite with Node.js using `node test.cjs`.

## Limits and privacy

Local profiles organize saved cases. They are not authenticated accounts. Anyone using the same browser profile can access all local cases. No backend or cloud sync is included. Use anonymous codes only. Keep real reports, records and transcripts out of version control. Private notes are excluded from family PDFs.

Business is the first supported program. The app cannot determine guaranteed admission, course equivalencies, admission probability or a final graduation date.

Choose a shortlist on the plan page. Download the application calendar to import upcoming dates into your own calendar. Later cycles are projections. Confirm dates and program rules directly with each school. The original planner URL and local storage keys remain compatible with earlier cases.

The example calendar covers nine published fall 2027 application dates. Maryland uses its regular deadline. Penn State is excluded pending a verified program filing date. The previous TransferIQ example is retained for compatibility.
