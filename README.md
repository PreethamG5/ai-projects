# AI Sales Agent

An n8n system that contacts sales leads by phone and email, judges each talk, writes a follow-up email, and hands the best leads to a person. A person approves every email. "Stop" is always final.

**Status: demo, not ready for real customers.** Calls are simulated, test mode sends nothing, and all data is made up.

## What it does

1. Takes in leads from a web form, or rows pasted from Excel
2. Talks to each lead (a simulated call) and sorts the result
3. Drafts a personal email and checks it for made-up claims
4. Waits for a person to approve it
5. Reads replies, follows up, and tells a salesperson who to call now

## Test results (31 December 2026)

With free AI models it passed 21 of 24 exam cases. Real phone calls and real emails are not tested.

## Read more

- [Full guide: install, the 10 workflows, going live, known limits](ai-sales-calling-agent/README.md)
- [Project files](ai-sales-calling-agent)
