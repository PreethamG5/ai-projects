# AI sales calling agent (demo)
An n8n workflow that takes sales leads, checks consent, holds a **simulated** AI sales call, and sorts each lead:
Converted, Human follow-up (high value), Nurture, Uninterested, Do not call, or Check by hand.

**No phone calls are made.** All sample leads are made up.

## Run
1. In n8n, create a workflow and import `workflow.json`.
2. Open "Free AI model" and pick your OpenRouter credential.
3. Click Execute workflow from "Run demo", then open "Report".

## Lead sources
The "New lead (webhook)" step accepts JSON with: name, source, consent, doNotCall, budget, daysToBuy, decisionMaker.
Website forms or ad platforms can post to it. It has no password, so add authentication before putting it online.

## High value
40 points for budget of 1,00,000 or more, 30 for buying within 30 days, 30 for being the decision maker. 70 or more goes to a human if not converted.

## Before real calls
Replace the simulated call with a voice calling service. In India, check current TRAI rules first (telemarketer registration,
140-series numbers, consent, Do Not Disturb). The agent should say it is an AI.

## Limits
The simulated customer is written by AI, so results do not show real conversion rates. A "Do not call" result is not yet saved between runs. The free AI model can misjudge a call, so unclear cases go to "Check by hand".

## Test
`node test.js` checks the sorting rules.
