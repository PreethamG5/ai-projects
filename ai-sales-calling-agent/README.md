# AI Sales Agent: calls + email, with a human in control

An n8n system that contacts leads by phone and email, judges each talk, drafts personal follow-ups, waits for a
person's approval, reads replies, follows up by itself and shows what works. "Stop" on any channel stops all of them.

**Status: demo, not ready for real customers.** Calls are simulated and test mode sends nothing. All data in it is made up.

## Test results (31 December 2026)

| Test | Result |
|---|---|
| Exam with a real AI (free OpenRouter models) | 21 of 24. All cases about "stop", made-up claims and posing as a person passed |
| Mistakes in that exam | A "maybe later" customer was marked uninterested. A sarcastic no and an honest Hindi email were sent to a person to check |
| Full run with a real AI, 3 made-up leads | 1 agreed to a demo, 1 was held for checking by mistake, 1 will be tried again after a connection error. It took about 10 minutes |
| Real phone calls and real emails | Not tested. The phone step was only tested with a pretend phone service |

The free AI limit (50 requests a day) is enough for about 10 to 12 leads. The AI also plays the customer in simulated calls, so these results do not show how real people will react.

## Install in one step

1. In n8n open **Settings > n8n API** and create an API key.
2. In this folder run: `N8N_API_KEY=your_key OPENROUTER_KEY=your_key node install.js`

It makes the tables, the secret keys and all 10 workflows, and prints the link of your sales desk. Run it again to update: your leads, settings and AI key stay, so then you only need `N8N_API_KEY`.
On Windows use the Ubuntu (WSL) window. Node 18 or newer is needed.

## The 10 workflows

| # | Workflow | What it does | When it runs |
|---|---|---|---|
| 1 | Outreach | Leads → safety rules → call → judge → email draft and brief → fact check | Web form, every hour from 9:20 to 19:20, or "Contact due leads now" |
| 2 | Send approved emails | Sends only what a person approved, 5 at a time | Every 15 minutes |
| 3 | Reply reader and unsubscribe | Sorts replies (also from another address), stops follow-ups, hosts the unsubscribe page | Keep it published. Replies need a mail trigger |
| 4 | Sales report | All numbers in one result | By hand |
| 5 | **Sales desk** | The web page for daily work | Always on |
| 6 | Real phone calls | Makes real calls and receives the results | Every 5 minutes, only in real mode |
| 7 | Exam for the AI | 24 tricky cases with known answers, to compare AI models | By hand |
| 8 | Weekly coach | Advice from real calls, each with a customer quote as proof | Monday morning |
| 9 | Error catcher | Shows failed runs on the desk | Always on |
| 10 | Hot lead alert | Tells the salesperson who to call now, and repeats it each working morning while a lead waits | Every 10 minutes, in calling hours |

Workflows with a time only run by themselves after you publish them.

## The sales desk

Open `http://localhost:5678/webhook/sales-desk?k=YOUR_KEY` (the key is `deskKey` in the table `sales_settings_v3`).

- **Today**: who to call and what to say first, emails to approve, problems
- **All leads**: search, change any lead, download for Excel
- **Add leads**: paste rows from Excel
- **Numbers**: results, questions the AI could not answer, coach advice, best sources, email style test
- **Settings**: facts, prices, offers, hours and limits
- **Go live**: what is ready and what is missing

Anyone with the link can see your leads. Put a login in front before hosting it online.

## Rules it always follows

- "Stop" by phone, email, link or desk is final.
- At most 3 calls and 3 sales emails per person, one a day. Answers to a customer's question, and a second call the same day, happen only when the customer asked.
- Two runs at the same moment never ring or email one person twice.
- Of two emails written for one person on the same day, only one is sent.
- No contact without consent. No calls outside hours or on holidays. Callbacks happen at the hour the customer asked for, even if the same list is added again, and the daily call limit keeps places free for them. Late leads wait for the next day.
- A person approves every email. Prices, offers and "I am human" claims outside the facts are flagged.
- If the AI or phone service is down, nothing is counted as a call and nobody is lost.
- "Stop" belongs to the phone number and the email address, so a second record of the same person is blocked too. Duplicate records are closed.
- A person's decision on the desk beats a slower AI result.

## Go live

Follow the **Go live** tab. You also need to:

1. **Email out**: in workflow 2 replace "Send email (test mode)" with a Gmail or SMTP node. To `{{ $json.sendTo }}`, Subject `{{ $json.subject }}`, Message `{{ $json.fullBody }}`, type Text, On Error "Continue".
2. **Email in**: in workflow 3 connect a Gmail trigger to "Incoming replies". Turn "Simplify" off to get the full message.
3. **Phone**: see `PHONE-ASSISTANT.md`.
4. **Alerts**: in workflow 10 replace "Send alert (test mode)" with Gmail, SMTP, Telegram or Slack. To `{{ $json.sendTo }}`, Subject `{{ $json.subject }}`, Message `{{ $json.message }}`, On Error "Continue". Fill in who gets alerts in Settings.
5. **Lead forms**: send leads to the webhook `new-lead-v3` with the header `x-lead-key`, from a server and never from page code.

## Known limits

- The word checks catch common wordings in English and Hindi typed in English letters. They can miss clever wording, and other languages rely on the AI. Read emails before approving.
- Phone numbers must be Indian mobile numbers.
- If a customer asks for a call later today after the day's calls are used up, it happens the next working day.
- "Erase" clears our tables. n8n's run history can still hold details, so set n8n to delete old runs.
- The phone step follows Vapi's published format but has only been tested with a pretend phone service.

## For developers

`parts.js` and `build.js` make version 3. `upgrade.js` and `upgrade4.js` to `upgrade19.js` add one version each.
`node build.js` builds the 10 files, `node test.js` runs 237 checks, and `node simulate.js 1` or `node simulate.js 1 real`
plays 60 days with 300 made-up customers. The built files hold
placeholders such as `__CONTACTS__`, so use `install.js` instead of importing them by hand.
