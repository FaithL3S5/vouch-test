# Full Stack Engineer Technical Assessment

Build a reliable night-shift handover service from structured events and free-text hotel logs.
Include a simple browser view to select a morning and inspect the evidence behind each item.

Start with [BRIEF.md](BRIEF.md). Allow about two hours of focused work.

The sample inputs are:

- [data/events.json](data/events.json) — structured front-desk events.
- [data/night-logs.md](data/night-logs.md) — the relief staff's free-text night log.

Send the deliverables listed in the brief to **hr@vouch-technologies.com**.
If you received an invitation, follow any additional instructions in that email.

## Solution

Design notes and known limits are in [DECISIONS.md](DECISIONS.md). Rules for contributors and AI agents are in [AGENTS.md](AGENTS.md).

### Live version

- Browser: https://vouch-test-production-34d99b76.up.railway.app/
- API: `POST https://vouch-test-production-34d99b76.up.railway.app/handover`

This takes the sample feed and sends it back as a handover request:

```
curl -s "https://vouch-test-production-34d99b76.up.railway.app/sample?morningDate=2026-05-30" | curl -s https://vouch-test-production-34d99b76.up.railway.app/handover -H "content-type: application/json" -d @-
```

The first request for a morning can take about a minute on Groq's free tier.

### Run it

Needs Node.js 22.12 or later and a [Groq API key](https://console.groq.com/keys).

1. Copy `.env.example` to `.env` and set `GROQ_API_KEY`.
2. Run `npm ci`, `npm run build`, then `npm start`.
3. Open http://localhost:3000.

Run the tests with `npm test`. They need no API key. The `curl` command above also works with `http://localhost:3000`.
