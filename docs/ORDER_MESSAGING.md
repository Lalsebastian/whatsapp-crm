# Order messages, quotations and rate charts

Ready-made WhatsApp updates that operations staff send from any order to the
customer or to service partners, in English, Malayalam or Hindi.

## For operations staff

1. Open an order (Owner ▸ Bookings, Owner ▸ Calendar or Agent ▸ Bookings) and click **Send update**.
2. Choose who to message:
   - **Customer**: booking, visit, quotation, payment, reschedule/cancel, complaint and warranty updates.
   - **Assigned partner**: job details, reminders, status checks, changes, quotation decisions, completion checklist.
   - **Find partners**: ask several partners if they can take the job. Partners are ranked by workload, shift, leave, service area and skills. Each gets the message in their own language, one WhatsApp chat per click, or you can copy one message for a partner WhatsApp group. These messages share the **area only**; the customer's name, phone and address go to a partner only after they accept.
3. **Suggested now** lists the messages that fit the order's state, such as a reminder the day before, "on the way" close to the visit, "running late" once the slot has passed, or the next step in the quotation. Every template is still listed below by group.
4. The language is pre-selected from the customer's (or partner's) preferred language. Switch it with EN / മലയാളം / हिंदी.
5. Fill in any blanks (ETA, amount, alternative slots…), optionally tick **Attach links** (rate chart, terms & conditions, cancellation policy) and check the text. You can edit it freely.
6. **Open in WhatsApp** opens the chat with the message ready; press send in WhatsApp. **Copy** puts it on the clipboard. Either way the message is recorded under **Messages sent** on the order. This records that the message was opened or copied, not that it was delivered.

### Quotation-basis orders

- A service is either **Fixed price** or **Quotation basis** (Control Centre ▸ Services). A single order can be switched with **Pricing** in the order drawer.
- For quotation-basis orders the customer gets "Booking confirmed – quotation basis" (inspection → quotation → work after approval).
- After inspection, click **Create quotation**, add the line items (qty × unit price, optional discount and tax) and a validity date, then **Send to customer**. Sending marks the quotation as *Sent*.
- When the customer replies, click **Mark approved** (optionally updating the order value to the quotation total) or **Mark declined**. The suggested messages then move on to confirming with the customer and telling the partner to proceed or stop.
- **Revise** creates version 2, 3… and keeps earlier versions. A sent quotation past its validity date shows as *Expired*.
- Fixed-price orders can still get a quotation for extra work found on site (**Add quotation**).

### Rate charts and terms

- Control Centre ▸ Services ▸ edit a service: **Rate chart link** (joboy.in page, a public PDF…) plus an optional **Rate summary** of 3–5 lines that goes inside the message.
- Control Centre ▸ Templates ▸ **Links & contact**: the general rate card link (used when a service has none), the terms & conditions and cancellation policy links, support phone and email, and the default country code.

## For owners: editing templates

Control Centre ▸ **Templates** lists all 50 built-in templates (31 customer, 19 partner). For each you can:

- Edit the wording per language, with a live preview against a sample or real order. Variables are inserted with the chips: `{{name}}` is required, `{{name?}}` drops the whole line when empty, and `{{name|fallback}}` uses a default.
- Turn a template off, or **Reset to default**.
- **Add template** for your own scenarios (choose the recipient, group, order statuses and the fields the agent fills in).
- Record the **Meta template name** of the matching WhatsApp-approved template, so direct sending can be added later.

Built-in copy lives in `src/lib/messageTemplates/catalog.js`. Edits are stored as overrides in `crm_message_templates`, so the code remains the default.

### Sharing the templates with another developer

Share the folder [`docs/message-templates/`](message-templates/): it holds the portable JSON of all templates, its JSON Schema and a developer guide covering placeholders, variables, languages and when each message applies. To include wording the business has edited, use **Control Centre ▸ Templates ▸ Download templates** instead; it produces a file in the same format. After changing the built-in copy, run `npm run export:templates` to update the folder.

## Setup

1. Run `supabase/migrations/202611290001_crm_message_templates.sql`. Without it, orders still offer every built-in template, but editing, history and quotations are unavailable.
2. Set the frontend variables (see `.env.example`). For joboy.in use `VITE_CURRENCY=INR`, `VITE_CURRENCY_LOCALE=en-IN` and `VITE_DEFAULT_COUNTRY_CODE=91`.
3. Store partner phones with the country code, and set each partner's **Message language** (Control Centre ▸ Technicians).
4. If staff send partner messages from the bot's WhatsApp number, set `PARTNER_REPLY_GUARD=true` on the API. Partner replies are then logged for the Inbox instead of being answered by the bot.

## Before go-live

- **Have native speakers review the Malayalam and Hindi copy.**
- Customers who reply "YES" or "1" to a message sent from the bot's number reach the chatbot, which may answer them. Staff follow up from the Inbox or WhatsApp Business. Pausing the bot after an agent's message is a planned follow-up.
- If an external CRM posts lifecycle events to `/api/crm/events`, the bot already sends "assigned", "on the way" and "feedback" messages. Skip those templates to avoid duplicates.
- Until CRM login exists, anyone with the dashboard key can edit templates. Check links highlighted in the message preview before sending.
