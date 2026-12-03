# Joboy order message templates — developer guide

This folder holds Joboy's WhatsApp message templates for keeping customers and
service partners updated on an order, ready to use in another system.

| File | What it is |
|---|---|
| `joboy-message-templates.json` | All 50 templates (31 for customers, 19 for service partners) in English, Malayalam and Hindi, with when each one applies, the fields an agent fills in and a dictionary of the variables. |
| `joboy-message-templates.schema.json` | JSON Schema (draft 2020-12) for the file above. |
| `README.md` | This guide. |

The Malayalam and Hindi copy needs review by a native speaker before it goes
to customers.

A copy downloaded from the Joboy CRM (Control Centre ▸ Templates ▸ Download
templates) has the same format, with `"source": "crm-export"`. It also
includes wording the business has edited and any custom templates.

---

## 1. File structure

```jsonc
{
  "format": "joboy-message-templates",
  "version": 1,
  "source": "built-in",              // or "crm-export" (then "exportedAt" is set)
  "languages": [{ "code": "en", "label": "English" }, { "code": "ml", … }, { "code": "hi", … }],
  "placeholders": { … },            // the syntax in section 2
  "stages": [{ "key": "booking", "label": "Booking" }, …],   // for grouping in a UI
  "variables": [ … ],               // the dictionary in section 3
  "templates": [ … ]
}
```

Each template:

```jsonc
{
  "key": "customer.partner_on_the_way",   // permanent identifier, never renamed
  "title": "Expert on the way",
  "description": "Send when the expert has left for the job.",
  "active": true,
  "recipient": "customer",                // customer | assigned_partner | candidate_partners
  "stage": "visit",
  "partnerSafe": false,                   // true = no customer contact details (section 6)
  "when": {                               // when the message applies (section 5)
    "orderStatuses": ["confirmed", "rescheduled"],
    "timing": "imminent",
    "requiresPartner": true
  },
  "fields": [                             // typed in by the agent before sending
    { "key": "eta", "label": "Expected arrival", "placeholder": "in 20 minutes / 11:30 am", "required": true, "type": "text" }
  ],
  "variables": ["customer_name", "partner_name", "service_name", "eta", "partner_phone", "booking_ref", "brand"],
  "body": {
    "en": "Hi {{customer_name}}, {{partner_name}} is on the way for your {{service_name}} 🚗\n\n*Expected arrival:* {{eta}}\n…\n– Team {{brand}}",
    "ml": "…",
    "hi": "…"
  }
}
```

A field may also have:

- **`default`:** a string, or one string per language, for example `{"en": "15 minutes", "ml": "15 മിനിറ്റ്", "hi": "15 मिनट"}`.
- **`prefill`:** the variables to pre-fill from, in order. For example, `["quotation_total", "price"]` fills the amount from the quotation total, or else from the order value.
- **`type`:** `multiline` for longer text.

`metaTemplateName`, when present, is the name of the matching WhatsApp template approved by Meta.

---

## 2. Placeholders and rendering

| Syntax | Meaning |
|---|---|
| `{{name}}` | Required. Replace with the value. If the value is missing, don't send: ask the agent for it. |
| `{{name?}}` | Optional. If the value is empty, remove the whole line. |
| `{{name\|text}}` | Fallback. If the value is empty, use `text`, for example `{{partner_name\|Our expert}}`. |

A template's values are its variables (section 3) plus its fields. Render the
text line by line:

```js
const PLACEHOLDER = /\{\{\s*([a-z0-9_]+)\s*(\?)?\s*(?:\|([^}]*))?\}\}/gi;

function render(body, values) {
  const missing = [];
  const lines = [];
  for (const line of body.split('\n')) {
    let dropLine = false;
    const text = line.replace(PLACEHOLDER, (whole, name, optional, fallback) => {
      const value = values[name.toLowerCase()];
      if (value != null && String(value).trim() !== '') return String(value);
      if (fallback !== undefined && fallback.trim()) return fallback.trim();
      if (optional) { dropLine = true; return ''; }
      missing.push(name);
      return whole;
    });
    if (!dropLine) lines.push(text.replace(/\s+$/, ''));
  }
  const text = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { text, missing };   // send only when missing is empty
}
```

### Example

`customer.partner_on_the_way` in Malayalam, with `customer_name = "Anu"`,
`service_name = "AC Service & Repair"`, `partner_name = "Ravi K"`,
`eta = "20 മിനിറ്റിൽ"`, `partner_phone = "+919847000001"`,
`booking_ref = "BK-AC1001"`, `brand = "Joboy"` and
`support_phone = "+91 86066 22277"`:

```
*Service Expert On the Way* 🚗

പ്രിയ Anu,
താങ്കളുടെ visit-നായി service expert പുറപ്പെട്ടിരിക്കുന്നു.

*Service expert:* Ravi K
*Service:* AC Service & Repair
*Expected arrival:* 20 മിനിറ്റിൽ
*Contact:* +919847000001
*Booking ID:* BK-AC1001

വഴി ചോദിക്കാൻ service expert call ചെയ്തേക്കാം; ദയവായി phone available ആക്കി വയ്ക്കുക.

സ്നേഹപൂർവ്വം,
Team Joboy
📞 Customer care: +91 86066 22277
```

`customer.quotation_booking_confirmed` has the line
`*Inspection / visit charge:* {{visit_charge?}}`. When the service has no
visit charge, that line is left out.

The text uses WhatsApp formatting (`*bold*`) and emoji. Keep a rendered
message under 4096 characters (the WhatsApp limit for a free-form message).

---

## 3. Variable dictionary

These are filled automatically. The JSON `variables` list has the same keys,
plus a label and a sample value for each.

| Variable | Value | Partner-safe |
|---|---|---|
| `customer_name` | Customer's name. When unknown: "Customer" / "ഉപഭോക്താവേ" / "ग्राहक" after the greeting in customer messages ("Dear Customer"), "Customer" / "Customer" / "ग्राहक" in partner messages. | no |
| `customer_phone` | Customer's WhatsApp number in international format, e.g. `+919847012345`. | no |
| `booking_ref` | Order reference, e.g. `BK-AC1001`. | yes |
| `service_name` | Service name. | yes |
| `service_date` | Visit date as weekday, day and month in the message language (locale `en-IN`, `ml-IN` or `hi-IN`), e.g. "Sat, 30 Nov". | yes |
| `service_time` | Visit time, 12-hour, e.g. "11:00 am". | yes |
| `address` | Full service address: label, address line, area, city, state, PIN code. | no |
| `area` | Area of the address, or the city when no area is known. | yes |
| `maps_link` | Google Maps link to the exact location pin, or an address search. | no |
| `price` | Order value in the business currency, no decimals, e.g. "₹1,499". | yes |
| `issue_notes` | The customer's description of the problem (never internal notes). | no |
| `partner_name` | Service partner's name: the assigned partner in customer messages, the recipient in partner messages ("Partner" when unknown). | yes |
| `partner_phone` | Service partner's phone in international format. | no |
| `brand` | Brand name ("Joboy"). | yes |
| `support_phone` | Support phone, e.g. "+91 86066 22277". | yes |
| `support_email` | Support email, e.g. "help@joboy.in". | yes |
| `visit_charge` | The service's visit / inspection charge. | yes |
| `rate_chart_link` | The service's rate chart link, or the general rate card link. | yes |
| `rate_summary` | The service's short rate summary (3–5 lines). | yes |
| `terms_link` | Terms & conditions link. | yes |
| `cancellation_policy_link` | Cancellation policy link. | yes |
| `quotation_items` | Latest quotation's lines, one per line: `• Gas refill × 2 — ₹5,000`, then `• Discount — −₹100` and `• Tax (18%) — ₹900` when present, so the lines add up to the total. The words "Discount" and "Tax" stay in English in Malayalam messages and are translated in Hindi (छूट / टैक्स). | no |
| `quotation_total` | Latest quotation's total, including tax. | no |
| `previous_quotation_total` | Total of the version before the latest one. | no |
| `quotation_valid_until` | Latest quotation's validity date, formatted like `service_date`. | no |
| `quotation_link` | Link to the quotation PDF/document. | no |
| `quotation_version` | Latest quotation version number. | no |

Every other placeholder in a template is one of its `fields`.

---

## 4. Language

- **Customers:** use the customer's preferred language. `ml` gives Malayalam, `hi` gives Hindi, and anything else gives English, including Manglish, Hinglish or unknown.
- **Partners:** use the partner's preferred language.
- **Missing translations:** if a template's text for the chosen language is empty, send the English text.
- **Dates and times:** English and Malayalam messages use the English format (`Mon, 30 Nov`, `11:00 am`, locale `en-IN`); Hindi messages use Hindi day and month names (`hi-IN`).

---

## 5. When a template applies (`when`)

A template applies to an order when **all** of its conditions hold. The Joboy
CRM shows the applicable ones as "Suggested now". Every template can still be
sent by hand.

| Condition | Meaning |
|---|---|
| `orderStatuses` | The order's status is one of these: `pending`, `confirmed`, `in_progress`, `completed`, `cancelled` or `rescheduled`. When absent, any status applies. |
| `pricing` | `fixed` or `quotation`. The order's pricing type is the order's own setting, or else its service's. Quotation-basis orders are inspected first, then quoted, and work starts only after approval. |
| `quotationStatuses` | The status of the order's latest quotation: `none` (no quotation yet), `draft`, `sent`, `approved`, `declined`, or `expired` (sent and past its valid-until date). |
| `quotationVersion` | `first` = the latest quotation is version 1; `revision` = version 2 or later. |
| `requiresPartner` | A service partner must be assigned. |
| `timing` | See below. |

| `timing` | Applies when |
|---|---|
| `unassigned` | No partner is assigned. |
| `day_before` | The visit starts between now and 36 hours from now. |
| `imminent` | The visit starts between 30 minutes ago and 3 hours from now. |
| `overdue` | The visit started more than 15 minutes ago and the order is still `confirmed`. |
| `same_day` | The visit starts between 1 hour ago and 12 hours from now. |

Templates whose body uses `quotation_items`, `quotation_total`,
`quotation_valid_until` or `quotation_version` need a saved quotation.

---

## 6. Recipients and partner privacy

- **`customer`:** the order's customer.
- **`assigned_partner`:** the service partner assigned to the order.
- **`candidate_partners`:** partners who may take the job. Used for availability requests, urgent requests, "job filled" and "job moved to another partner". Send one message per partner, in that partner's language.

Templates with `"partnerSafe": true` go to partners who haven't accepted the
job, so they may use **only** partner-safe variables (see the table in
section 3) and their own fields. Never put the customer's name, phone,
address or maps link in them. Those details go in `partner.job_assigned`,
after the partner has accepted.

---

## 7. Writing style, signatures and attached links

**House style.** Every message is formal and structured:

- **Subject line:** it starts with a bold subject line, e.g. `*Booking Confirmed* ✅`.
- **Greeting:** `Dear {{customer_name}},` / `പ്രിയ {{customer_name}},` / `प्रिय {{customer_name}},` (partners: `{{partner_name}}`).
- **Body:** a short paragraph, then the facts as `*Label:* value` lines and a clear next step.
- **Malayalam style:** professional Kerala business Malayalam. Sentences are Malayalam and use the respectful "താങ്കൾ", but everyday English words stay in English, as Kerala companies write them: booking, service, service expert, visit, payment, invoice, quotation, approval, warranty, refund, wallet, slot, job, reply. A Malayalam ending is joined with a hyphen, e.g. `booking-ന്`, `app-ൽ`, `service expert-ന്റെ`.
- **Malayalam subject and labels:** the subject line and the `*Label:*` lines use the same English words as the English message (`*Service:*`, `*Date & time:*`, `*Booking ID:*`).
- **Values in Malayalam:** a `{{variable}}` value always sits on a labelled line or in brackets, and a Malayalam ending is never attached directly to it (never `{{service_name}} നായി`).
- **Terminology:** customers are told about their "service expert" (Malayalam keeps the English words; Hindi सर्विस एक्सपर्ट).

**Signatures.** After a blank line, customer messages end with:

| EN | ML | HI |
|---|---|---|
| `Warm regards,`<br>`Team {{brand}}`<br>`📞 Customer care: {{support_phone?}}` | `സ്നേഹപൂർവ്വം,`<br>`Team {{brand}}`<br>`📞 Customer care: {{support_phone?}}` | `सादर,`<br>`टीम {{brand}}`<br>`📞 कस्टमर केयर: {{support_phone?}}` |

Partner messages end with `Regards,` / `{{brand}} Operations` (ML `ആശംസകളോടെ,` / `{{brand}} Operations Team`, HI `धन्यवाद,` / `{{brand}} ऑपरेशंस टीम`).

**Attached links.** Any customer message may carry extra link lines,
inserted just before the signature's first line (`Warm regards,` /
`സ്നേഹപൂർവ്വം,` / `सादर,`) with a blank line on each side. Skip a line when
that link is not configured, or when the text already contains it:

| Link | EN | ML | HI |
|---|---|---|---|
| `rate_chart_link` | `*Rate chart:* …` | `*Rate chart:* …` | `*रेट चार्ट:* …` |
| `terms_link` | `*Terms & conditions:* …` | `*Terms & conditions:* …` | `*नियम और शर्तें:* …` |
| `cancellation_policy_link` | `*Cancellation policy:* …` | `*Cancellation policy:* …` | `*कैंसलेशन पॉलिसी:* …` |

---

## 8. Phone numbers

WhatsApp needs the full international number without `+` or leading zeros,
for example `919847000001`.

- Keep numbers that start with `+` or `00`, or that have 11 or more digits without a leading 0.
- Complete local numbers (e.g. `98470 00001` or `09847000001`) with the business's default country code (`91` for India).
- If there is no country code, don't guess: ask for the full number instead.

---

## 9. Sending through the WhatsApp Business API (Meta)

These texts work as they are for free-form messages, which are allowed within
24 hours of the customer's last message. Outside that window WhatsApp delivers
only templates approved by Meta. To register them:

- **Number the parameters.** Replace each placeholder with `{{1}}`, `{{2}}`, … in order of appearance, and keep the mapping to variable names, e.g. by storing the Meta name in `metaTemplateName`.
- **Handle optional lines.** Meta has no optional lines, so either always send a value, or register a version without that line.
- **Fallbacks:** resolve `{{name|text}}` before sending.
- **Starts and ends:** a template must not start or end with a parameter, so keep a word before the first one and the sign-off after the last.
- **Length:** the template body must be at most 1024 characters.
- **Category:** use **Utility** (order updates).
- **Languages:** use `en`, `ml` and `hi`, one approved template per language.
- **Customer replies:** the texts ask customers to reply *YES* / *NO* / *CALL* / *1* / *2*. Route those replies to the operations team or handle them.

---

## 10. Keys and versions

- Template keys are permanent: `customer.*` and `partner.*` are built in, and owner-created ones start with `custom.`.
- A breaking change to the format increases `version`.
- In the Joboy codebase the templates live in `src/lib/messageTemplates/catalog.js`. This file is generated from them with `npm run export:templates`, and a test fails if it is out of date.
