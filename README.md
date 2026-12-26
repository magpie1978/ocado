# ShiftLedger — Ocado shift tracker

A static web dashboard for recording shifts and estimating gross earnings. This site uses Supabase Auth and owner-scoped Row Level Security. No real shift records, earnings records, passwords, or privileged API keys are included in this repository.

## Hosting
GitHub Pages: publish from the `main` branch and root folder. No build step and no application server are required.

## Data
The frontend uses a browser-safe Supabase publishable key. Actual data is fetched only after authentication. The dashboard initially shows clearly labelled synthetic demo data. Pay calculations are gross estimates and do not include tax, National Insurance, or deductions.

## Development
Serve the repository directory with a local static HTTP server. Update the pay engine in `pay.js`, application UI in `app.js`, and styling in `style.css`. Do not commit any personal data, secret API keys or credentials.

For this shared Supabase project, keep the RLS policies on the Ocado tables and security-invoker API views enabled.
