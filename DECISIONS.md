# Decisions

Worked on 2026-12-29 from 11:51 to 13:51 (UTC+7). Three things came after that: the deployment, the live checks, and one fix they led to. The model read room 226's damage charge as a repair, so the "not approved" warning dropped out of its action. Code now detects missing approval from the text itself.

Live at https://vouch-test-production-34d99b76.up.railway.app/

## What I built

One NestJS service that exposes `POST /handover` and serves a one-page React view from the same address. The view loads the supplied sample, lets the manager pick a morning, and opens the original entry behind every item.

The work is split between a model and code:

| Step | Done by |
|---|---|
| Read both formats, cut off at 07:00 hotel time | Code |
| Label each entry: rooms, topic, status, issue name, quote, translation | Model (Groq, `openai/gpt-oss-120b`) |
| Check every label against its source | Code |
| Track issues across nights and set the state | Code |
| Set priority, proposed action, and flags | Code |

I chose a model because the brief promises unseen text in any language. Rules written for this sample would not survive that.

## What I skipped

- **Accounts and a database.** The request carries the full history, so nothing needs storing yet. Labels are cached in memory and are lost on restart.
- **A form for custom feeds.** The view uses the sample. Other feeds go through the API.
- **Visual polish.** The page is plain on purpose.
- **A second model provider.** I started with Gemini and moved to Groq when Gemini timed out or returned `503`. If Groq is down, the service returns `502`.

## Reconciliation across nights

- Each night is labeled once, in order. The model sees the issues already known from earlier nights so it can reuse their names.
- Code splits every issue by room. Fixing one room never closes another.
- Code joins open reporting and deposit matters for the same room, even when the model named them differently.
- An update that names no room cannot close a room's issue. It stays open with a flag.
- The state comes from the timeline: when the issue first opened, and whether the latest update closed it. "Tonight" means after 07:00 on the previous morning.
- A settled issue that opens again is marked as reopened. Room 312 is the example: charged, recorded as settled, then disputed.

## Grounding

- **English entries are shown in their original words.** The model does not rewrite them, so it cannot change their meaning.
- **Only other languages get model-written text.** The page labels it as machine-translated. If a number in the translation is not in the source, the original text is shown instead. Unknown names are flagged.
- **Quotes and rooms are checked.** An invented quote falls back to the full entry. A room that the source does not mention is removed.
- **The model never sets priority, state, or proposed actions.** Actions are fixed sentences chosen by topic.
- **The system record wins over the model.** An event recorded as open stays open even if the model reads it as resolved.
- **Nothing is dropped.** An entry the model skips is still shown with its original text and a flag.
- **Logged instructions are data.** An entry with instructions aimed at the tool is isolated from every other issue and shown for review. The sample note, two harsher ones in English and Chinese, and one in Indonesian were all contained.

Contradictions and gaps are flagged on the item: conflicting records, unclear dates, missing approval or evidence, and issues with no recent update.

## Where AI helped most

I used Claude Code for the plan, the code, and the tests. It helped most with speed on the many small checks between the model and the page.

**One AI claim I verified:** the first version assumed the model would link the same issue across nights by itself. I ran both sample mornings against the live model and read the result. On 30 May, room 204's passport appeared twice, as an old open item and as a new one. The fix is `merge-room-threads.ts`, which joins them in code. A rerun showed one item for rooms 204, 207, 210, and 211 with all four sources. The mistake was found before the code was committed, so the corrected version is in `9764e06`. `npm test` covers it in `threads.test.ts`.

## Main weakness: the model is not fully consistent

The same input can be labeled differently on different runs, even with temperature 0 and a fixed seed. Labels are reused while the service is running, so repeated requests agree. A restart or a redeploy labels everything again and some items may change.

What I saw on the supplied data:

| Entry | What changed between runs | Status |
|---|---|---|
| Room 312 no-show | The room number was left out once | Fixed: code recovers it from the text |
| Room 226 damage charge | Read as a repair instead of a charge | Fixed: code detects the missing approval |
| Room 208 safe | Moved from urgent to pending after a prompt change | Reduced: the model now answers separately whether a guest is blocked |
| Coffee machine | Listed as an open repair on some runs and as a remark on others | **Not fixed** |

When the coffee machine is read as a remark, it appears under "Earlier nights, nothing left to do". The entry and its source are still there, under the wrong heading.

Code checks limit the damage: an event recorded as open cannot be closed by the model, and every entry stays visible. They do not make the labels themselves consistent. The written log is the most exposed part because it has no recorded status to check against.

To fix it properly, I would:

1. Store the labels for each hotel and night, so a restart cannot change a handover that a manager has already read.
2. Label each new night several times and flag any entry where the answers disagree, instead of trusting one answer.
3. Measure how often labels change on a test set, so a prompt change is judged by numbers.

## Known limits

- **First request is slow on the free Groq tier.** It allows 8,000 tokens a minute, so an uncached morning took 50 to 65 seconds in the last runs. Later requests reuse the cached nights. The daily limit is 200,000 tokens.
- **A translation can be wrong in ways code cannot see.** Numbers and names are checked. Meaning is not, which is why the original is one click away.
- **A written log has no recorded status.** If the model misreads one as resolved, no system record can overrule it.
- **Highlights use a fixed English word list.** Amounts, times, dates, and rooms are marked in any new entry. Problem phrases are marked only if they are on the list. The text itself is always shown in full.
- **Undated written logs** are kept and flagged, and treated as the oldest entries.
- **Real guest data** needs a data agreement with the model provider first.

## Hours 3 to 6

1. Build a labeled set of messy logs in several languages and measure missed issues on every prompt change.
2. Store labels and compare repeated answers, as described under the main weakness.
3. Let the morning manager mark an item as wrong or done, and feed that into the next night.
4. Let the model pick the phrases to highlight, and keep only those that appear word for word in the text shown.
5. Add a second model provider and alerts for failed or flagged handovers.

## What surprised me

The coffee machine. The relief staff mentioned it in a goodbye line, the model filed that line as small talk, and my code hid small talk. A real fault vanished without any error. Every entry is now shown, yet the model still files this one as a remark on some runs. One casual sentence turned out to be harder than the Chinese entries.
