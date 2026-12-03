/*
 * Built-in order message templates for Joboy operations: 31 customer and 19
 * service-partner messages, each in English, Malayalam and Hindi.
 *
 * House style (agreed with Joboy operations):
 *   - Formal and structured: a bold subject line, "Dear <name>," / "പ്രിയ" /
 *     "प्रिय", a short body, facts as "*Label:* value" lines and a clear next step.
 *   - Malayalam uses the respectful "താങ്കൾ" and the words Kerala customers use
 *     every day (ബുക്കിംഗ്, സർവീസ്, ക്വട്ടേഷൻ) in Malayalam script. English values
 *     (service names, dates, IDs) sit on labelled lines or in brackets, never
 *     with a Malayalam suffix glued on.
 *   - Customers are told about their "service expert"; partners are "partner".
 *   - Customer messages end with a signature and the customer-care number;
 *     partner messages end with "<brand> Operations".
 *
 * The copy follows how Joboy runs a job (joboy.in): a background-verified
 * service expert is assigned, calls before the visit and wears a Joboy ID
 * card; a visit charge applies on the first visit; spare parts and extra work
 * only after the customer approves; quotation-basis services are inspected,
 * quoted and then approved; cancel/reschedule is free up to 30 minutes before
 * the slot; refunds go to the Joboy wallet within 48 hours; workmanship
 * warranty is 30–60 days.
 *
 * Owners can edit any of these in Control Centre ▸ Templates (stored as an
 * override in crm_message_templates); the code stays the default and
 * "Reset to default" returns to it. Malayalam and Hindi copy must be reviewed
 * by a native speaker before go-live.
 *
 * Template fields used by the suggestion engine (suggest.js):
 *   statuses           order statuses the message applies to
 *   pricing            'fixed' | 'quotation' — only for that pricing type
 *   quotationStatuses  latest quotation status ('none' = no quotation yet)
 *   quotationVersion   'first' | 'revision'
 *   timing             unassigned | day_before | imminent | overdue | same_day
 *   weight             nudges ranking (negative = rarely suggested)
 *   requiresPartner    needs an assigned partner
 *   broadcast          partner message sent to candidates, not the assignee
 *   scope              'partner_safe' = no customer contact or address
 */

export const SIGN_OFF = {
  customer: {
    en: 'Warm regards,\nTeam {{brand}}\n📞 Customer care: {{support_phone?}}',
    ml: 'സ്നേഹപൂർവ്വം,\nTeam {{brand}}\n📞 Customer care: {{support_phone?}}',
    hi: 'सादर,\nटीम {{brand}}\n📞 कस्टमर केयर: {{support_phone?}}',
  },
  partner: {
    en: 'Regards,\n{{brand}} Operations',
    ml: 'ആശംസകളോടെ,\n{{brand}} Operations Team',
    hi: 'धन्यवाद,\n{{brand}} ऑपरेशंस टीम',
  },
};

const ACTIVE = ['pending', 'confirmed', 'rescheduled', 'in_progress'];
const ALL_STATUSES = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rescheduled'];

function signed(audience, bodies) {
  return Object.fromEntries(Object.entries(bodies).map(([language, text]) => [language, `${text.trim()}\n\n${SIGN_OFF[audience][language]}`]));
}

function input(key, label, placeholder, extra = {}) {
  return { key, label, placeholder, required: true, ...extra };
}

function optional(key, label, placeholder, extra = {}) {
  return { key, label, placeholder, required: false, ...extra };
}

function customer(key, definition) {
  const { body, ...rest } = definition;
  return { key: `customer.${key}`, audience: 'customer', scope: 'full', inputs: [], statuses: [], metaTemplateName: null, ...rest, body: signed('customer', body) };
}

function partner(key, definition) {
  const { body, ...rest } = definition;
  return { key: `partner.${key}`, audience: 'partner', scope: 'full', inputs: [], statuses: [], metaTemplateName: null, ...rest, body: signed('partner', body) };
}

const SLOT_INPUTS = [
  input('alt_slot_1', 'First alternative slot', 'Tomorrow, 10:00 am'),
  input('alt_slot_2', 'Second alternative slot', 'Tomorrow, 4:00 pm'),
];

const REPLY_WITHIN = (minutes) => input('reply_within', 'Reply within', `${minutes} minutes`, {
  default: { en: `${minutes} minutes`, ml: `${minutes} minutes`, hi: `${minutes} मिनट` },
});

export const CUSTOMER_TEMPLATES = [
  customer('booking_confirmed', {
    stage: 'booking',
    title: 'Booking confirmed',
    description: 'Confirm a fixed-price booking with date, time and address.',
    statuses: ['pending', 'confirmed'],
    pricing: 'fixed',
    weight: 10,
    body: {
      en: `*Booking Confirmed* ✅

Dear {{customer_name}},
Thank you for choosing {{brand}}. Your booking has been confirmed.

*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Address:* {{address}}
*Booking ID:* {{booking_ref}}

We will share your service expert's details before the visit. Please note that a visit charge applies on the first visit, and any additional work or spare parts will be quoted for your approval before we begin.

To make any changes, simply reply to this message.`,
      ml: `*Booking Confirmed* ✅

പ്രിയ {{customer_name}},
{{brand}} തിരഞ്ഞെടുത്തതിന് നന്ദി. താങ്കളുടെ booking confirm ചെയ്തിരിക്കുന്നു.

*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Address:* {{address}}
*Booking ID:* {{booking_ref}}

Visit-ന് മുമ്പായി service expert-ന്റെ details അറിയിക്കുന്നതാണ്. ആദ്യ visit-ന് visit charge ബാധകമാണ്. Additional work-നോ spare parts-നോ ഉള്ള charges, work ആരംഭിക്കുന്നതിന് മുമ്പ് താങ്കളുടെ approval-നായി അറിയിക്കും.

എന്തെങ്കിലും മാറ്റം ആവശ്യമെങ്കിൽ ഈ message-ന് reply ചെയ്താൽ മതി.`,
      hi: `*बुकिंग कन्फ़र्म* ✅

प्रिय {{customer_name}},
{{brand}} चुनने के लिए धन्यवाद। आपकी बुकिंग कन्फ़र्म हो गई है।

*सर्विस:* {{service_name}}
*तारीख और समय:* {{service_date}}, {{service_time}}
*पता:* {{address}}
*बुकिंग आईडी:* {{booking_ref}}

विज़िट से पहले हम आपको आपके सर्विस एक्सपर्ट की जानकारी भेजेंगे। पहली विज़िट पर विज़िट चार्ज लागू होता है, और किसी भी अतिरिक्त काम या स्पेयर पार्ट्स का खर्च काम शुरू करने से पहले आपकी मंज़ूरी के लिए बताया जाएगा।

किसी भी बदलाव के लिए बस इस मैसेज का जवाब दें।`,
    },
  }),
  customer('quotation_booking_confirmed', {
    stage: 'quotation',
    title: 'Booking confirmed – quotation basis',
    description: 'Confirm an inspection visit and explain inspection → quotation → approval.',
    statuses: ['pending', 'confirmed'],
    pricing: 'quotation',
    weight: 10,
    body: {
      en: `*Inspection Visit Confirmed* ✅

Dear {{customer_name}},
Thank you for choosing {{brand}}. Your inspection visit has been confirmed.

*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Address:* {{address}}
*Booking ID:* {{booking_ref}}

This service is priced on a *quotation basis*:
1️⃣ Our service expert inspects the work at your premises.
2️⃣ You receive a detailed quotation on WhatsApp.
3️⃣ Work begins only after you approve the quotation.

*Inspection / visit charge:* {{visit_charge?}}
*Rate chart:* {{rate_chart_link?}}
*Terms & conditions:* {{terms_link?}}`,
      ml: `*Inspection Visit Confirmed* ✅

പ്രിയ {{customer_name}},
{{brand}} തിരഞ്ഞെടുത്തതിന് നന്ദി. താങ്കളുടെ inspection visit confirm ചെയ്തിരിക്കുന്നു.

*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Address:* {{address}}
*Booking ID:* {{booking_ref}}

ഈ service-ന്റെ charges *quotation basis*-ൽ ആണ് നിശ്ചയിക്കുന്നത്:
1️⃣ ഞങ്ങളുടെ service expert സ്ഥലത്തെത്തി work inspect ചെയ്യും.
2️⃣ വിശദമായ quotation WhatsApp വഴി അയച്ചുതരും.
3️⃣ താങ്കൾ quotation approve ചെയ്ത ശേഷം മാത്രമേ work ആരംഭിക്കുകയുള്ളൂ.

*Inspection / visit charge:* {{visit_charge?}}
*Rate chart:* {{rate_chart_link?}}
*Terms & conditions:* {{terms_link?}}`,
      hi: `*इंस्पेक्शन विज़िट कन्फ़र्म* ✅

प्रिय {{customer_name}},
{{brand}} चुनने के लिए धन्यवाद। आपकी इंस्पेक्शन विज़िट कन्फ़र्म हो गई है।

*सर्विस:* {{service_name}}
*तारीख और समय:* {{service_date}}, {{service_time}}
*पता:* {{address}}
*बुकिंग आईडी:* {{booking_ref}}

इस सर्विस की कीमत *कोटेशन के आधार पर* तय होती है:
1️⃣ हमारे सर्विस एक्सपर्ट आपके यहाँ आकर काम की जाँच करेंगे।
2️⃣ आपको WhatsApp पर विस्तृत कोटेशन भेजा जाएगा।
3️⃣ कोटेशन को आपकी मंज़ूरी मिलने के बाद ही काम शुरू होगा।

*इंस्पेक्शन / विज़िट चार्ज:* {{visit_charge?}}
*रेट चार्ट:* {{rate_chart_link?}}
*नियम और शर्तें:* {{terms_link?}}`,
    },
  }),
  customer('details_needed', {
    stage: 'booking',
    title: 'Additional details required',
    description: 'Ask for photos, a model number, a landmark or a location pin.',
    statuses: ['pending', 'confirmed'],
    weight: -10,
    inputs: [input('details_needed', 'What do you need?', 'A photo of the appliance and its model number')],
    body: {
      en: `*Additional Details Required*

Dear {{customer_name}},
To help us prepare for your service visit, could you please share the following details?

*Details required:* {{details_needed}}
*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}

You may reply to this message with text, photos or your location pin 📍.`,
      ml: `*Additional Details Required*

പ്രിയ {{customer_name}},
താങ്കളുടെ service visit-നായി തയ്യാറെടുക്കുന്നതിന് താഴെ പറയുന്ന details അയച്ചുതരാമോ?

*Details required:* {{details_needed}}
*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}

Text, photos അല്ലെങ്കിൽ location pin 📍 ആയി ഈ message-ന് reply ചെയ്യാവുന്നതാണ്.`,
      hi: `*अतिरिक्त जानकारी आवश्यक*

प्रिय {{customer_name}},
आपकी सर्विस विज़िट की तैयारी के लिए कृपया नीचे दी गई जानकारी भेजें।

*आवश्यक जानकारी:* {{details_needed}}
*सर्विस:* {{service_name}}
*बुकिंग आईडी:* {{booking_ref}}

आप इस मैसेज के जवाब में टेक्स्ट, फ़ोटो या अपनी लोकेशन पिन 📍 भेज सकते हैं।`,
    },
  }),
  customer('slot_unavailable', {
    stage: 'booking',
    title: 'Slot unavailable – offer alternatives',
    description: 'The requested slot is full; offer two other times.',
    statuses: ['pending'],
    weight: -10,
    inputs: SLOT_INPUTS,
    body: {
      en: `*Preferred Slot Unavailable*

Dear {{customer_name}},
We regret that the time you requested is already fully booked.

*Service:* {{service_name}}
*Requested slot:* {{service_date}}, {{service_time}}

We can schedule a service expert at either of the following times:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

Please reply with *1* or *2* to confirm, or let us know a time that suits you better.`,
      ml: `*Preferred Slot Unavailable*

പ്രിയ {{customer_name}},
ക്ഷമിക്കണം, താങ്കൾ ആവശ്യപ്പെട്ട slot ഇതിനകം fully booked ആണ്.

*Service:* {{service_name}}
*Requested slot:* {{service_date}}, {{service_time}}

താഴെ പറയുന്ന slots-ൽ ഏതെങ്കിലും ഒന്നിൽ service expert-നെ അയയ്ക്കാൻ സാധിക്കും:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

Confirm ചെയ്യാൻ *1* അല്ലെങ്കിൽ *2* എന്ന് reply ചെയ്യുക, അല്ലെങ്കിൽ താങ്കൾക്ക് സൗകര്യപ്രദമായ സമയം അറിയിക്കുക.`,
      hi: `*पसंदीदा समय उपलब्ध नहीं*

प्रिय {{customer_name}},
हमें खेद है, आपके द्वारा चुना गया समय पहले से पूरी तरह बुक हो चुका है।

*सर्विस:* {{service_name}}
*चुना गया समय:* {{service_date}}, {{service_time}}

हम इनमें से किसी भी समय पर सर्विस एक्सपर्ट भेज सकते हैं:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

कन्फ़र्म करने के लिए *1* या *2* लिखकर जवाब दें, या अपनी सुविधा का समय बताएं।`,
    },
  }),
  customer('finding_partner', {
    stage: 'booking',
    title: 'Assigning a service expert',
    description: 'Reassure the customer while a partner is being found.',
    statuses: ['pending', 'confirmed'],
    timing: 'unassigned',
    body: {
      en: `*Assigning Your Service Expert*

Dear {{customer_name}},
We are assigning the most suitable service expert for your booking.

*Service:* {{service_name}}
*Date:* {{service_date}}
*Booking ID:* {{booking_ref}}

You will receive the service expert's name and contact number as soon as the assignment is confirmed. Thank you for your patience.`,
      ml: `*Assigning Your Service Expert*

പ്രിയ {{customer_name}},
താങ്കളുടെ booking-നായി ഏറ്റവും അനുയോജ്യമായ service expert-നെ assign ചെയ്തുകൊണ്ടിരിക്കുകയാണ്.

*Service:* {{service_name}}
*Date:* {{service_date}}
*Booking ID:* {{booking_ref}}

Assignment confirm ആയാലുടൻ service expert-ന്റെ പേരും contact number-ഉം അറിയിക്കുന്നതാണ്. താങ്കളുടെ ക്ഷമയ്ക്ക് നന്ദി.`,
      hi: `*सर्विस एक्सपर्ट असाइन किया जा रहा है*

प्रिय {{customer_name}},
हम आपकी बुकिंग के लिए सबसे उपयुक्त सर्विस एक्सपर्ट असाइन कर रहे हैं।

*सर्विस:* {{service_name}}
*तारीख:* {{service_date}}
*बुकिंग आईडी:* {{booking_ref}}

असाइनमेंट कन्फ़र्म होते ही हम सर्विस एक्सपर्ट का नाम और संपर्क नंबर भेज देंगे। आपके धैर्य के लिए धन्यवाद।`,
    },
  }),
  customer('partner_assigned', {
    stage: 'assignment',
    title: 'Service expert assigned',
    description: "Share the assigned service expert's name and phone.",
    statuses: ['pending', 'confirmed', 'rescheduled'],
    requiresPartner: true,
    weight: 15,
    body: {
      en: `*Service Expert Assigned* 👷

Dear {{customer_name}},
A service expert has been assigned for your visit.

*Service expert:* {{partner_name}}
*Contact:* {{partner_phone}}
*Date & time:* {{service_date}}, {{service_time}}
*Booking ID:* {{booking_ref}}

All {{brand}} service experts are background-verified. Your service expert will call you before arriving — please check for the {{brand}} ID card at the time of the visit.`,
      ml: `*Service Expert Assigned* 👷

പ്രിയ {{customer_name}},
താങ്കളുടെ visit-നായി service expert-നെ assign ചെയ്തിരിക്കുന്നു.

*Service expert:* {{partner_name}}
*Contact:* {{partner_phone}}
*Date & time:* {{service_date}}, {{service_time}}
*Booking ID:* {{booking_ref}}

എല്ലാ {{brand}} service experts-ഉം background verification പൂർത്തിയാക്കിയവരാണ്. എത്തുന്നതിന് മുമ്പ് service expert താങ്കളെ call ചെയ്യും. Visit സമയത്ത് {{brand}} ID card ഉറപ്പുവരുത്തുക.`,
      hi: `*सर्विस एक्सपर्ट असाइन* 👷

प्रिय {{customer_name}},
आपकी विज़िट के लिए सर्विस एक्सपर्ट असाइन कर दिए गए हैं।

*सर्विस एक्सपर्ट:* {{partner_name}}
*संपर्क:* {{partner_phone}}
*तारीख और समय:* {{service_date}}, {{service_time}}
*बुकिंग आईडी:* {{booking_ref}}

{{brand}} के सभी सर्विस एक्सपर्ट का बैकग्राउंड वेरिफ़िकेशन किया जाता है। आपके सर्विस एक्सपर्ट आने से पहले आपको कॉल करेंगे। विज़िट के समय कृपया उनका {{brand}} आईडी कार्ड ज़रूर देखें।`,
    },
  }),
  customer('partner_changed', {
    stage: 'assignment',
    title: 'Service expert changed',
    description: 'Tell the customer a different service expert will handle the visit.',
    statuses: ['pending', 'confirmed', 'rescheduled'],
    requiresPartner: true,
    weight: -15,
    body: {
      en: `*Service Expert Updated*

Dear {{customer_name}},
Please note that a different service expert will now attend your visit. Your scheduled time remains unchanged.

*Service expert:* {{partner_name}}
*Contact:* {{partner_phone}}
*Date & time:* {{service_date}}, {{service_time}}
*Booking ID:* {{booking_ref}}

We apologise for any inconvenience caused.`,
      ml: `*Service Expert Updated*

പ്രിയ {{customer_name}},
താങ്കളുടെ visit-ന് ഇനി മറ്റൊരു service expert ആയിരിക്കും എത്തുക. Schedule ചെയ്ത സമയത്തിൽ മാറ്റമില്ല.

*Service expert:* {{partner_name}}
*Contact:* {{partner_phone}}
*Date & time:* {{service_date}}, {{service_time}}
*Booking ID:* {{booking_ref}}

ഉണ്ടായ അസൗകര്യത്തിൽ ഖേദിക്കുന്നു.`,
      hi: `*सर्विस एक्सपर्ट में बदलाव*

प्रिय {{customer_name}},
कृपया ध्यान दें कि अब आपकी विज़िट के लिए दूसरे सर्विस एक्सपर्ट आएंगे। आपका तय समय नहीं बदला है।

*सर्विस एक्सपर्ट:* {{partner_name}}
*संपर्क:* {{partner_phone}}
*तारीख और समय:* {{service_date}}, {{service_time}}
*बुकिंग आईडी:* {{booking_ref}}

हुई असुविधा के लिए हमें खेद है।`,
    },
  }),
  customer('visit_reminder', {
    stage: 'visit',
    title: 'Visit reminder',
    description: 'Remind the customer the day before or the morning of the visit.',
    statuses: ['confirmed', 'rescheduled'],
    requiresPartner: true,
    timing: 'day_before',
    body: {
      en: `*Visit Reminder* ⏰

Dear {{customer_name}},
This is a reminder of your upcoming {{brand}} service visit.

*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Service expert:* {{partner_name}} ({{partner_phone}})
*Address:* {{address}}

Kindly ensure that someone is available at the premises. If you need to reschedule, you may do so free of charge up to 30 minutes before the visit by replying to this message.`,
      ml: `*Visit Reminder* ⏰

പ്രിയ {{customer_name}},
താങ്കളുടെ {{brand}} service visit-നെക്കുറിച്ചുള്ള reminder ആണിത്.

*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Service expert:* {{partner_name}} ({{partner_phone}})
*Address:* {{address}}

Visit സമയത്ത് വീട്ടിൽ ആരെങ്കിലും ഉണ്ടായിരിക്കാൻ ശ്രദ്ധിക്കുക. Reschedule ചെയ്യണമെങ്കിൽ, visit-ന് 30 മിനിറ്റ് മുമ്പ് വരെ ഈ message-ന് reply ചെയ്ത് free ആയി മാറ്റാവുന്നതാണ്.`,
      hi: `*विज़िट रिमाइंडर* ⏰

प्रिय {{customer_name}},
यह आपकी आने वाली {{brand}} सर्विस विज़िट का रिमाइंडर है।

*सर्विस:* {{service_name}}
*तारीख और समय:* {{service_date}}, {{service_time}}
*सर्विस एक्सपर्ट:* {{partner_name}} ({{partner_phone}})
*पता:* {{address}}

कृपया सुनिश्चित करें कि विज़िट के समय घर पर कोई मौजूद रहे। अगर समय बदलना हो, तो विज़िट से 30 मिनट पहले तक इस मैसेज का जवाब देकर बिना किसी शुल्क के बदल सकते हैं।`,
    },
  }),
  customer('partner_on_the_way', {
    stage: 'visit',
    title: 'Service expert on the way',
    description: 'Send when the service expert has left for the job.',
    statuses: ['confirmed', 'rescheduled'],
    requiresPartner: true,
    timing: 'imminent',
    inputs: [input('eta', 'Expected arrival', 'In 20 minutes / 11:30 am')],
    body: {
      en: `*Service Expert On the Way* 🚗

Dear {{customer_name}},
Your service expert has left for your visit.

*Service expert:* {{partner_name}}
*Service:* {{service_name}}
*Expected arrival:* {{eta}}
*Contact:* {{partner_phone}}
*Booking ID:* {{booking_ref}}

Please keep your phone reachable in case the service expert needs directions.`,
      ml: `*Service Expert On the Way* 🚗

പ്രിയ {{customer_name}},
താങ്കളുടെ visit-നായി service expert പുറപ്പെട്ടിരിക്കുന്നു.

*Service expert:* {{partner_name}}
*Service:* {{service_name}}
*Expected arrival:* {{eta}}
*Contact:* {{partner_phone}}
*Booking ID:* {{booking_ref}}

വഴി ചോദിക്കാൻ service expert call ചെയ്തേക്കാം; ദയവായി phone available ആക്കി വയ്ക്കുക.`,
      hi: `*सर्विस एक्सपर्ट रास्ते में हैं* 🚗

प्रिय {{customer_name}},
आपके सर्विस एक्सपर्ट आपकी विज़िट के लिए निकल चुके हैं।

*सर्विस एक्सपर्ट:* {{partner_name}}
*सर्विस:* {{service_name}}
*पहुँचने का अनुमानित समय:* {{eta}}
*संपर्क:* {{partner_phone}}
*बुकिंग आईडी:* {{booking_ref}}

कृपया अपना फ़ोन उपलब्ध रखें, ताकि ज़रूरत पड़ने पर सर्विस एक्सपर्ट आपसे रास्ता पूछ सकें।`,
    },
  }),
  customer('partner_running_late', {
    stage: 'visit',
    title: 'Service expert running late',
    description: 'Apologise for a delay and share the new arrival time.',
    statuses: ['confirmed', 'rescheduled'],
    requiresPartner: true,
    timing: 'overdue',
    inputs: [input('new_eta', 'New expected arrival', '11:45 am')],
    body: {
      en: `*Slight Delay in Arrival*

Dear {{customer_name}},
We apologise — your service expert is running slightly late.

*Service:* {{service_name}}
*Service expert:* {{partner_name}}
*Revised arrival time:* {{new_eta}}
*Booking ID:* {{booking_ref}}

If this time does not suit you, please reply and we will reschedule or arrange another service expert. If the delay exceeds 30 minutes, you may cancel without any charge.`,
      ml: `*Slight Delay in Arrival*

പ്രിയ {{customer_name}},
ക്ഷമിക്കണം, താങ്കളുടെ service expert എത്താൻ അൽപം വൈകുന്നതാണ്.

*Service:* {{service_name}}
*Service expert:* {{partner_name}}
*Revised arrival time:* {{new_eta}}
*Booking ID:* {{booking_ref}}

ഈ സമയം സൗകര്യപ്രദമല്ലെങ്കിൽ reply ചെയ്യുക; reschedule ചെയ്യുകയോ മറ്റൊരു service expert-നെ arrange ചെയ്യുകയോ ചെയ്യാം. 30 മിനിറ്റിൽ കൂടുതൽ വൈകുകയാണെങ്കിൽ cancellation charge ഇല്ലാതെ booking cancel ചെയ്യാവുന്നതാണ്.`,
      hi: `*पहुँचने में थोड़ी देरी*

प्रिय {{customer_name}},
हमें खेद है, आपके सर्विस एक्सपर्ट को पहुँचने में थोड़ी देर हो रही है।

*सर्विस:* {{service_name}}
*सर्विस एक्सपर्ट:* {{partner_name}}
*नया अनुमानित समय:* {{new_eta}}
*बुकिंग आईडी:* {{booking_ref}}

अगर यह समय आपके लिए सुविधाजनक नहीं है, तो कृपया जवाब दें — हम समय बदल देंगे या दूसरे सर्विस एक्सपर्ट की व्यवस्था करेंगे। 30 मिनट से अधिक देरी होने पर आप बिना किसी शुल्क के बुकिंग कैंसल कर सकते हैं।`,
    },
  }),
  customer('customer_unreachable', {
    stage: 'visit',
    title: 'Unable to reach the customer',
    description: 'The customer did not answer the call.',
    statuses: ['pending', 'confirmed', 'rescheduled'],
    weight: -15,
    body: {
      en: `*Unable to Reach You*

Dear {{customer_name}},
We tried to call you regarding your upcoming service but could not get through.

*Service:* {{service_name}}
*Date:* {{service_date}}
*Booking ID:* {{booking_ref}}

Kindly reply to this message or call our customer care so that your service expert can reach you on time.`,
      ml: `*Unable to Reach You*

പ്രിയ {{customer_name}},
താങ്കളുടെ service-നെക്കുറിച്ച് സംസാരിക്കാൻ ഞങ്ങൾ call ചെയ്തിരുന്നു, എന്നാൽ ബന്ധപ്പെടാൻ സാധിച്ചില്ല.

*Service:* {{service_name}}
*Date:* {{service_date}}
*Booking ID:* {{booking_ref}}

Service expert-ന് കൃത്യസമയത്ത് താങ്കളെ ബന്ധപ്പെടാൻ, ദയവായി ഈ message-ന് reply ചെയ്യുകയോ ഞങ്ങളുടെ customer care-ൽ call ചെയ്യുകയോ ചെയ്യുക.`,
      hi: `*आपसे संपर्क नहीं हो सका*

प्रिय {{customer_name}},
हमने आपकी सर्विस के बारे में आपको कॉल किया था, लेकिन संपर्क नहीं हो सका।

*सर्विस:* {{service_name}}
*तारीख:* {{service_date}}
*बुकिंग आईडी:* {{booking_ref}}

कृपया इस मैसेज का जवाब दें या हमारे कस्टमर केयर पर कॉल करें, ताकि सर्विस एक्सपर्ट समय पर आपसे संपर्क कर सकें।`,
    },
  }),
  customer('quotation_shared', {
    stage: 'quotation',
    title: 'Quotation shared',
    description: 'Send the saved quotation with items, total and validity.',
    statuses: ACTIVE,
    quotationStatuses: ['draft'],
    quotationVersion: 'first',
    weight: 5,
    body: {
      en: `*Quotation for Your Approval* 📝

Dear {{customer_name}},
Following the inspection, please find below the quotation for your service.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Quotation:* Version {{quotation_version}}

{{quotation_items}}

*Total amount:* {{quotation_total}}
*Valid until:* {{quotation_valid_until}}
*Detailed quotation:* {{quotation_link?}}

Spare parts are billed at prevailing market rates. If any change is required, we will seek your approval again before proceeding.

Please reply *YES* to approve, *NO* to decline, or *CALL* if you would like us to call you.`,
      ml: `*Quotation for Your Approval* 📝

പ്രിയ {{customer_name}},
Inspection-ന്റെ അടിസ്ഥാനത്തിൽ തയ്യാറാക്കിയ quotation താഴെ നൽകുന്നു.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Quotation:* Version {{quotation_version}}

{{quotation_items}}

*Total amount:* {{quotation_total}}
*Valid until:* {{quotation_valid_until}}
*Detailed quotation:* {{quotation_link?}}

Spare parts-ന് നിലവിലെ market rate ആണ് ഈടാക്കുക. എന്തെങ്കിലും മാറ്റം ആവശ്യമായി വന്നാൽ, തുടരുന്നതിന് മുമ്പ് വീണ്ടും താങ്കളുടെ approval തേടുന്നതാണ്.

Approve ചെയ്യാൻ *YES*, decline ചെയ്യാൻ *NO*, ഞങ്ങൾ call ചെയ്യണമെങ്കിൽ *CALL* എന്ന് reply ചെയ്യുക.`,
      hi: `*कोटेशन – आपकी मंज़ूरी के लिए* 📝

प्रिय {{customer_name}},
इंस्पेक्शन के आधार पर आपकी सर्विस का कोटेशन नीचे दिया गया है।

*सर्विस:* {{service_name}}
*बुकिंग आईडी:* {{booking_ref}}
*कोटेशन:* वर्ज़न {{quotation_version}}

{{quotation_items}}

*कुल राशि:* {{quotation_total}}
*मान्य:* {{quotation_valid_until}} तक
*विस्तृत कोटेशन:* {{quotation_link?}}

स्पेयर पार्ट्स का बिल मौजूदा बाज़ार दर पर बनेगा। किसी भी बदलाव की स्थिति में आगे बढ़ने से पहले हम दोबारा आपकी मंज़ूरी लेंगे।

मंज़ूरी के लिए *YES*, अस्वीकार करने के लिए *NO*, या हमसे बात करने के लिए *CALL* लिखकर जवाब दें।`,
    },
  }),
  customer('quotation_reminder', {
    stage: 'quotation',
    title: 'Quotation reminder',
    description: 'Follow up on a quotation the customer has not answered.',
    statuses: ACTIVE,
    quotationStatuses: ['sent', 'expired'],
    body: {
      en: `*Quotation Awaiting Your Approval*

Dear {{customer_name}},
This is a gentle reminder that the quotation for your service is awaiting your response.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Quotation amount:* {{quotation_total}}
*Valid until:* {{quotation_valid_until}}

Please reply *YES* to proceed, *NO* to decline, or *CALL* if you would like us to explain any item.`,
      ml: `*Quotation Awaiting Your Approval*

പ്രിയ {{customer_name}},
താങ്കളുടെ service-നായി അയച്ച quotation ഇപ്പോഴും താങ്കളുടെ reply കാത്തിരിക്കുകയാണെന്ന് ഓർമ്മിപ്പിക്കുന്നു.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Quotation amount:* {{quotation_total}}
*Valid until:* {{quotation_valid_until}}

തുടരാൻ *YES*, decline ചെയ്യാൻ *NO*, ഏതെങ്കിലും item-നെക്കുറിച്ച് വിശദീകരണം ആവശ്യമെങ്കിൽ *CALL* എന്ന് reply ചെയ്യുക.`,
      hi: `*कोटेशन आपकी मंज़ूरी की प्रतीक्षा में*

प्रिय {{customer_name}},
यह याद दिलाने के लिए है कि आपकी सर्विस का कोटेशन अभी आपके जवाब की प्रतीक्षा में है।

*सर्विस:* {{service_name}}
*बुकिंग आईडी:* {{booking_ref}}
*कोटेशन राशि:* {{quotation_total}}
*मान्य:* {{quotation_valid_until}} तक

आगे बढ़ने के लिए *YES*, अस्वीकार करने के लिए *NO*, या किसी आइटम की जानकारी के लिए *CALL* लिखकर जवाब दें।`,
    },
  }),
  customer('quotation_revised', {
    stage: 'quotation',
    title: 'Quotation revised',
    description: 'Send a revised quotation and what changed.',
    statuses: ACTIVE,
    quotationStatuses: ['draft'],
    quotationVersion: 'revision',
    weight: 5,
    inputs: [input('change_reason', 'Reason for revision', 'An additional leak was found in the bathroom', { type: 'textarea' })],
    body: {
      en: `*Revised Quotation* 📝

Dear {{customer_name}},
We have revised the quotation for your service.

*Reason for revision:* {{change_reason}}
*Booking ID:* {{booking_ref}}

{{quotation_items}}

*Revised total:* {{quotation_total}}
*Previous total:* {{previous_quotation_total?}}
*Valid until:* {{quotation_valid_until}}
*Detailed quotation:* {{quotation_link?}}

No additional charges will be applied without your approval. Please reply *YES* to approve or *NO* to decline.`,
      ml: `*Revised Quotation* 📝

പ്രിയ {{customer_name}},
താങ്കളുടെ service-നുള്ള quotation revise ചെയ്തിരിക്കുന്നു.

*Reason for revision:* {{change_reason}}
*Booking ID:* {{booking_ref}}

{{quotation_items}}

*Revised total:* {{quotation_total}}
*Previous total:* {{previous_quotation_total?}}
*Valid until:* {{quotation_valid_until}}
*Detailed quotation:* {{quotation_link?}}

താങ്കളുടെ approval ഇല്ലാതെ additional charges ഒന്നും ഈടാക്കുന്നതല്ല. Approve ചെയ്യാൻ *YES*, decline ചെയ്യാൻ *NO* എന്ന് reply ചെയ്യുക.`,
      hi: `*संशोधित कोटेशन* 📝

प्रिय {{customer_name}},
आपकी सर्विस का कोटेशन संशोधित किया गया है।

*संशोधन का कारण:* {{change_reason}}
*बुकिंग आईडी:* {{booking_ref}}

{{quotation_items}}

*नई कुल राशि:* {{quotation_total}}
*पिछली राशि:* {{previous_quotation_total?}}
*मान्य:* {{quotation_valid_until}} तक
*विस्तृत कोटेशन:* {{quotation_link?}}

आपकी मंज़ूरी के बिना कोई अतिरिक्त शुल्क नहीं लिया जाएगा। मंज़ूरी के लिए *YES* या अस्वीकार करने के लिए *NO* लिखकर जवाब दें।`,
    },
  }),
  customer('quotation_approved', {
    stage: 'quotation',
    title: 'Quotation approved',
    description: 'Thank the customer and confirm the work schedule.',
    statuses: ACTIVE,
    quotationStatuses: ['approved'],
    inputs: [
      optional('work_schedule', 'Work schedule', 'Mon 2 Dec, 10:00 am – 4:00 pm'),
      optional('advance_amount', 'Advance payable', '₹1,000'),
    ],
    body: {
      en: `*Quotation Approved* ✅

Dear {{customer_name}},
Thank you for approving the quotation. We will proceed with the work as agreed.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Approved amount:* {{quotation_total}}
*Work schedule:* {{work_schedule?}}
*Advance payable:* {{advance_amount?}}
*Service expert:* {{partner_name|To be confirmed}}

We will keep you informed at every stage of the work.`,
      ml: `*Quotation Approved* ✅

പ്രിയ {{customer_name}},
Quotation approve ചെയ്തതിന് നന്ദി. ധാരണ പ്രകാരം work തുടരുന്നതാണ്.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Approved amount:* {{quotation_total}}
*Work schedule:* {{work_schedule?}}
*Advance payable:* {{advance_amount?}}
*Service expert:* {{partner_name|To be confirmed}}

Work-ന്റെ ഓരോ ഘട്ടത്തിലും ഞങ്ങൾ താങ്കളെ update ചെയ്യുന്നതാണ്.`,
      hi: `*कोटेशन मंज़ूर* ✅

प्रिय {{customer_name}},
कोटेशन मंज़ूर करने के लिए धन्यवाद। तय शर्तों के अनुसार काम आगे बढ़ाया जाएगा।

*सर्विस:* {{service_name}}
*बुकिंग आईडी:* {{booking_ref}}
*मंज़ूर राशि:* {{quotation_total}}
*काम का समय:* {{work_schedule?}}
*एडवांस राशि:* {{advance_amount?}}
*सर्विस एक्सपर्ट:* {{partner_name|जल्द बताया जाएगा}}

काम के हर चरण पर हम आपको जानकारी देते रहेंगे।`,
    },
  }),
  customer('quotation_declined', {
    stage: 'quotation',
    title: 'Quotation declined',
    description: 'Confirm no work will be done and what is payable.',
    statuses: ALL_STATUSES,
    quotationStatuses: ['declined'],
    body: {
      en: `*Quotation Declined*

Dear {{customer_name}},
We have noted your decision not to proceed with the quotation. No further work will be carried out.

*Booking ID:* {{booking_ref}}
*Inspection / visit charge payable:* {{visit_charge?}}

Should you wish to reconsider or request a revised quotation, simply reply to this message — we will be glad to assist.`,
      ml: `*Quotation Declined*

പ്രിയ {{customer_name}},
Quotation-മായി മുന്നോട്ട് പോകേണ്ടതില്ലെന്ന താങ്കളുടെ തീരുമാനം രേഖപ്പെടുത്തിയിരിക്കുന്നു. Further work ഒന്നും ചെയ്യുന്നതല്ല.

*Booking ID:* {{booking_ref}}
*Inspection / visit charge payable:* {{visit_charge?}}

തീരുമാനം പുനഃപരിശോധിക്കാനോ revised quotation ലഭിക്കാനോ ആഗ്രഹിക്കുന്നുവെങ്കിൽ ഈ message-ന് reply ചെയ്യുക — സഹായിക്കാൻ ഞങ്ങൾ സന്തോഷത്തോടെ തയ്യാറാണ്.`,
      hi: `*कोटेशन अस्वीकार*

प्रिय {{customer_name}},
हमने कोटेशन के साथ आगे न बढ़ने का आपका निर्णय दर्ज कर लिया है। कोई और काम नहीं किया जाएगा।

*बुकिंग आईडी:* {{booking_ref}}
*देय इंस्पेक्शन / विज़िट चार्ज:* {{visit_charge?}}

अगर आप दोबारा विचार करना चाहें या संशोधित कोटेशन चाहें, तो बस इस मैसेज का जवाब दें — हमें आपकी सहायता करके खुशी होगी।`,
    },
  }),
  customer('spare_parts_ordered', {
    stage: 'quotation',
    title: 'Spare parts ordered',
    description: 'Parts are on order; share the expected next visit.',
    statuses: ['confirmed', 'in_progress', 'rescheduled'],
    quotationStatuses: ['approved'],
    weight: -5,
    inputs: [input('expected_date', 'Expected next visit', 'Wed, 4 Dec')],
    body: {
      en: `*Spare Parts Ordered* 📦

Dear {{customer_name}},
Thank you for your approval. The spare parts required for your service have been ordered.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Expected next visit:* {{expected_date}}
*Service expert:* {{partner_name|To be confirmed}}

We will confirm the exact time before the next visit.`,
      ml: `*Spare Parts Ordered* 📦

പ്രിയ {{customer_name}},
Approval-ന് നന്ദി. താങ്കളുടെ service-ന് ആവശ്യമായ spare parts order ചെയ്തിരിക്കുന്നു.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Expected next visit:* {{expected_date}}
*Service expert:* {{partner_name|To be confirmed}}

അടുത്ത visit-ന് മുമ്പ് കൃത്യമായ സമയം confirm ചെയ്യുന്നതാണ്.`,
      hi: `*स्पेयर पार्ट्स ऑर्डर किए गए* 📦

प्रिय {{customer_name}},
मंज़ूरी के लिए धन्यवाद। आपकी सर्विस के लिए ज़रूरी स्पेयर पार्ट्स ऑर्डर कर दिए गए हैं।

*सर्विस:* {{service_name}}
*बुकिंग आईडी:* {{booking_ref}}
*अगली विज़िट (संभावित):* {{expected_date}}
*सर्विस एक्सपर्ट:* {{partner_name|जल्द बताया जाएगा}}

अगली विज़िट से पहले हम सही समय कन्फ़र्म करेंगे।`,
    },
  }),
  customer('job_completed_payment', {
    stage: 'completion',
    title: 'Service completed – payment due',
    description: 'Confirm completion and share the amount and payment link.',
    statuses: ['completed'],
    weight: 10,
    inputs: [
      input('amount_due', 'Amount due', '₹1,499', { prefill: 'quotation_total', prefillFallback: 'price' }),
      optional('payment_link', 'Payment link', 'https://pay.joboy.in/…'),
    ],
    body: {
      en: `*Service Completed* ✅

Dear {{customer_name}},
We are pleased to inform you that your service has been completed.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Amount payable:* {{amount_due}}
*Pay online:* {{payment_link?}}

You may also pay via UPI or card in the {{brand}} app. Your invoice will be available in the app under Order History and sent to your registered email.`,
      ml: `*Service Completed* ✅

പ്രിയ {{customer_name}},
താങ്കളുടെ service പൂർത്തിയായിരിക്കുന്നു എന്ന് സന്തോഷപൂർവ്വം അറിയിക്കുന്നു.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Amount payable:* {{amount_due}}
*Pay online:* {{payment_link?}}

{{brand}} app-ൽ UPI അല്ലെങ്കിൽ card വഴിയും payment ചെയ്യാം. Invoice app-ലെ Order History-ലും താങ്കളുടെ registered email-ലും ലഭ്യമാകും.`,
      hi: `*सर्विस पूरी हुई* ✅

प्रिय {{customer_name}},
हमें यह बताते हुए खुशी है कि आपकी सर्विस पूरी हो गई है।

*सर्विस:* {{service_name}}
*बुकिंग आईडी:* {{booking_ref}}
*देय राशि:* {{amount_due}}
*ऑनलाइन भुगतान:* {{payment_link?}}

आप {{brand}} ऐप में UPI या कार्ड से भी भुगतान कर सकते हैं। आपका इनवॉइस ऐप की Order History में उपलब्ध होगा और आपके रजिस्टर्ड ईमेल पर भेजा जाएगा।`,
    },
  }),
  customer('payment_reminder', {
    stage: 'completion',
    title: 'Payment reminder',
    description: 'Gently remind the customer of a pending payment.',
    statuses: ['completed'],
    weight: -5,
    inputs: [
      input('amount_due', 'Amount due', '₹1,499', { prefill: 'quotation_total', prefillFallback: 'price' }),
      optional('payment_link', 'Payment link', 'https://pay.joboy.in/…'),
    ],
    body: {
      en: `*Payment Reminder*

Dear {{customer_name}},
This is a gentle reminder that the payment for your recent service is pending.

*Service:* {{service_name}}
*Service date:* {{service_date}}
*Booking ID:* {{booking_ref}}
*Amount due:* {{amount_due}}
*Pay online:* {{payment_link?}}

If you have already made the payment, please disregard this message or share the transaction reference so that we can update our records.`,
      ml: `*Payment Reminder*

പ്രിയ {{customer_name}},
താങ്കളുടെ സമീപകാല service-ന്റെ payment pending ആണെന്ന് ഓർമ്മിപ്പിക്കുന്നു.

*Service:* {{service_name}}
*Service date:* {{service_date}}
*Booking ID:* {{booking_ref}}
*Amount due:* {{amount_due}}
*Pay online:* {{payment_link?}}

ഇതിനകം payment ചെയ്തിട്ടുണ്ടെങ്കിൽ ഈ message അവഗണിക്കുക, അല്ലെങ്കിൽ records update ചെയ്യുന്നതിനായി transaction reference അയച്ചുതരിക.`,
      hi: `*भुगतान रिमाइंडर*

प्रिय {{customer_name}},
यह याद दिलाने के लिए है कि आपकी हाल की सर्विस का भुगतान अभी बाकी है।

*सर्विस:* {{service_name}}
*सर्विस की तारीख:* {{service_date}}
*बुकिंग आईडी:* {{booking_ref}}
*देय राशि:* {{amount_due}}
*ऑनलाइन भुगतान:* {{payment_link?}}

अगर आप भुगतान कर चुके हैं, तो कृपया इस मैसेज को नज़रअंदाज़ करें या ट्रांज़ैक्शन रेफ़रेंस भेजें, ताकि हम अपना रिकॉर्ड अपडेट कर सकें।`,
    },
  }),
  customer('payment_received', {
    stage: 'completion',
    title: 'Payment received',
    description: 'Thank the customer and explain the warranty.',
    statuses: ['completed'],
    inputs: [
      input('amount_paid', 'Amount received', '₹1,499', { prefill: 'quotation_total', prefillFallback: 'price' }),
      input('warranty_days', 'Warranty (days)', '30', { default: '30' }),
    ],
    body: {
      en: `*Payment Received* 🙏

Dear {{customer_name}},
Thank you. We have received your payment.

*Amount received:* {{amount_paid}}
*Booking ID:* {{booking_ref}}
*Workmanship warranty:* {{warranty_days}} days

Please retain your job card or invoice for warranty claims. If the same issue recurs within the warranty period, simply reply to this message.`,
      ml: `*Payment Received* 🙏

പ്രിയ {{customer_name}},
നന്ദി. താങ്കളുടെ payment ലഭിച്ചിരിക്കുന്നു.

*Amount received:* {{amount_paid}}
*Booking ID:* {{booking_ref}}
*Workmanship warranty:* {{warranty_days}} days

Warranty claim-നായി job card അല്ലെങ്കിൽ invoice സൂക്ഷിക്കുക. Warranty period-ൽ അതേ issue വീണ്ടും ഉണ്ടായാൽ ഈ message-ന് reply ചെയ്താൽ മതി.`,
      hi: `*भुगतान प्राप्त हुआ* 🙏

प्रिय {{customer_name}},
धन्यवाद। हमें आपका भुगतान प्राप्त हो गया है।

*प्राप्त राशि:* {{amount_paid}}
*बुकिंग आईडी:* {{booking_ref}}
*वर्कमैनशिप वारंटी:* {{warranty_days}} दिन

वारंटी क्लेम के लिए कृपया अपना जॉब कार्ड या इनवॉइस संभालकर रखें। वारंटी अवधि में वही समस्या दोबारा आने पर बस इस मैसेज का जवाब दें।`,
    },
  }),
  customer('feedback_request', {
    stage: 'completion',
    title: 'Feedback request',
    description: 'Ask the customer to rate the service from 1 to 5.',
    statuses: ['completed'],
    body: {
      en: `*Share Your Feedback* ⭐

Dear {{customer_name}},
Thank you for choosing {{brand}}. We would appreciate your feedback on your recent service.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}

Please rate your experience by replying with a number from *1* (poor) to *5* (excellent). Your feedback helps us serve you better.`,
      ml: `*Share Your Feedback* ⭐

പ്രിയ {{customer_name}},
{{brand}} തിരഞ്ഞെടുത്തതിന് നന്ദി. താങ്കളുടെ സമീപകാല service-നെക്കുറിച്ചുള്ള feedback അറിയാൻ ഞങ്ങൾ ആഗ്രഹിക്കുന്നു.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}

*1* (Poor) മുതൽ *5* (Excellent) വരെയുള്ള ഒരു number reply ചെയ്ത് rating നൽകുക. താങ്കളുടെ feedback ഞങ്ങളുടെ service കൂടുതൽ മെച്ചപ്പെടുത്താൻ സഹായിക്കും.`,
      hi: `*अपनी राय दें* ⭐

प्रिय {{customer_name}},
{{brand}} चुनने के लिए धन्यवाद। हम आपकी हाल की सर्विस के बारे में आपकी राय जानना चाहेंगे।

*सर्विस:* {{service_name}}
*बुकिंग आईडी:* {{booking_ref}}

कृपया *1* (खराब) से *5* (बेहतरीन) तक कोई नंबर लिखकर अपने अनुभव को रेटिंग दें। आपकी राय से हमें अपनी सेवा और बेहतर बनाने में मदद मिलती है।`,
    },
  }),
  customer('reschedule_confirmed', {
    stage: 'changes',
    title: 'Reschedule confirmed',
    description: 'Confirm the new date and time after rescheduling.',
    statuses: ['rescheduled', 'confirmed'],
    weight: 10,
    body: {
      en: `*Booking Rescheduled* 📅

Dear {{customer_name}},
Your booking has been rescheduled.

*Service:* {{service_name}}
*New date:* {{service_date}}
*New time:* {{service_time}}
*Booking ID:* {{booking_ref}}

We will send you a reminder before the visit. For any further changes, please reply to this message.`,
      ml: `*Booking Rescheduled* 📅

പ്രിയ {{customer_name}},
താങ്കളുടെ booking reschedule ചെയ്തിരിക്കുന്നു.

*Service:* {{service_name}}
*New date:* {{service_date}}
*New time:* {{service_time}}
*Booking ID:* {{booking_ref}}

Visit-ന് മുമ്പ് reminder അയക്കുന്നതാണ്. മറ്റെന്തെങ്കിലും മാറ്റം ആവശ്യമെങ്കിൽ ഈ message-ന് reply ചെയ്യുക.`,
      hi: `*बुकिंग का समय बदला गया* 📅

प्रिय {{customer_name}},
आपकी बुकिंग का समय बदल दिया गया है।

*सर्विस:* {{service_name}}
*नई तारीख:* {{service_date}}
*नया समय:* {{service_time}}
*बुकिंग आईडी:* {{booking_ref}}

विज़िट से पहले हम आपको रिमाइंडर भेजेंगे। किसी और बदलाव के लिए कृपया इस मैसेज का जवाब दें।`,
    },
  }),
  customer('reschedule_needed', {
    stage: 'changes',
    title: 'Request to reschedule',
    description: 'Joboy has to move the visit; offer two other times.',
    statuses: ['pending', 'confirmed', 'rescheduled'],
    weight: -15,
    inputs: [input('reason', 'Reason', 'Service expert unavailable due to illness'), ...SLOT_INPUTS],
    body: {
      en: `*Request to Reschedule*

Dear {{customer_name}},
We regret to inform you that we need to reschedule your upcoming visit.

*Service:* {{service_name}}
*Scheduled date:* {{service_date}}
*Booking ID:* {{booking_ref}}
*Reason:* {{reason}}

We can offer the following alternative slots:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

Please reply with *1* or *2*, or suggest a time convenient for you. We sincerely apologise for the inconvenience.`,
      ml: `*Request to Reschedule*

പ്രിയ {{customer_name}},
താങ്കളുടെ visit reschedule ചെയ്യേണ്ടി വന്നിരിക്കുന്നു എന്ന് ഖേദപൂർവ്വം അറിയിക്കുന്നു.

*Service:* {{service_name}}
*Scheduled date:* {{service_date}}
*Booking ID:* {{booking_ref}}
*Reason:* {{reason}}

താഴെ പറയുന്ന slots ലഭ്യമാണ്:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

*1* അല്ലെങ്കിൽ *2* എന്ന് reply ചെയ്യുക, അല്ലെങ്കിൽ സൗകര്യപ്രദമായ സമയം അറിയിക്കുക. ഉണ്ടായ അസൗകര്യത്തിൽ ആത്മാർത്ഥമായി ഖേദിക്കുന്നു.`,
      hi: `*समय बदलने का अनुरोध*

प्रिय {{customer_name}},
हमें खेद के साथ बताना पड़ रहा है कि आपकी आने वाली विज़िट का समय बदलना होगा।

*सर्विस:* {{service_name}}
*तय तारीख:* {{service_date}}
*बुकिंग आईडी:* {{booking_ref}}
*कारण:* {{reason}}

हम ये वैकल्पिक समय दे सकते हैं:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

कृपया *1* या *2* लिखकर जवाब दें, या अपनी सुविधा का समय बताएं। असुविधा के लिए हमें हार्दिक खेद है।`,
    },
  }),
  customer('cancellation_confirmed', {
    stage: 'changes',
    title: 'Cancellation confirmed',
    description: "Confirm a customer's cancellation and the refund rule.",
    statuses: ['cancelled'],
    weight: 10,
    body: {
      en: `*Booking Cancelled*

Dear {{customer_name}},
As requested, your booking has been cancelled.

*Service:* {{service_name}}
*Date:* {{service_date}}
*Booking ID:* {{booking_ref}}

If you paid online, any eligible refund will be credited to your {{brand}} wallet within 48 hours (excluding holidays). We look forward to serving you again — simply message us whenever you need assistance.`,
      ml: `*Booking Cancelled*

പ്രിയ {{customer_name}},
താങ്കളുടെ request പ്രകാരം booking cancel ചെയ്തിരിക്കുന്നു.

*Service:* {{service_name}}
*Date:* {{service_date}}
*Booking ID:* {{booking_ref}}

Online payment ചെയ്തിട്ടുണ്ടെങ്കിൽ, eligible refund 48 മണിക്കൂറിനുള്ളിൽ (holidays ഒഴികെ) താങ്കളുടെ {{brand}} wallet-ൽ credit ചെയ്യുന്നതാണ്. വീണ്ടും service ആവശ്യമുള്ളപ്പോൾ ഞങ്ങൾക്ക് message അയച്ചാൽ മതി.`,
      hi: `*बुकिंग कैंसल*

प्रिय {{customer_name}},
आपके अनुरोध पर आपकी बुकिंग कैंसल कर दी गई है।

*सर्विस:* {{service_name}}
*तारीख:* {{service_date}}
*बुकिंग आईडी:* {{booking_ref}}

अगर आपने ऑनलाइन भुगतान किया था, तो लागू रिफ़ंड 48 घंटों के भीतर (छुट्टियों को छोड़कर) आपके {{brand}} वॉलेट में जमा कर दिया जाएगा। जब भी आपको सहायता चाहिए, बस हमें मैसेज करें।`,
    },
  }),
  customer('cancelled_by_us', {
    stage: 'changes',
    title: 'Cancelled by us',
    description: 'Joboy has to cancel (no partner available, overbooking).',
    statuses: ['cancelled'],
    inputs: [input('reason', 'Reason', 'No service expert available in your area on this date')],
    body: {
      en: `*Booking Cancelled – Our Apologies*

Dear {{customer_name}},
We sincerely regret to inform you that we have had to cancel your booking.

*Service:* {{service_name}}
*Date:* {{service_date}}
*Booking ID:* {{booking_ref}}
*Reason:* {{reason}}

No cancellation charges apply. Please reply *REBOOK* and we will arrange the next available slot for you at the earliest.`,
      ml: `*Booking Cancelled – Our Apologies*

പ്രിയ {{customer_name}},
താങ്കളുടെ booking cancel ചെയ്യേണ്ടി വന്നിരിക്കുന്നു എന്ന് ആത്മാർത്ഥമായ ഖേദത്തോടെ അറിയിക്കുന്നു.

*Service:* {{service_name}}
*Date:* {{service_date}}
*Booking ID:* {{booking_ref}}
*Reason:* {{reason}}

Cancellation charges ഒന്നും ബാധകമല്ല. *REBOOK* എന്ന് reply ചെയ്താൽ അടുത്ത available slot എത്രയും വേഗം arrange ചെയ്യുന്നതാണ്.`,
      hi: `*बुकिंग कैंसल – हमें खेद है*

प्रिय {{customer_name}},
हमें अत्यंत खेद के साथ बताना पड़ रहा है कि आपकी बुकिंग कैंसल करनी पड़ी है।

*सर्विस:* {{service_name}}
*तारीख:* {{service_date}}
*बुकिंग आईडी:* {{booking_ref}}
*कारण:* {{reason}}

कोई कैंसलेशन शुल्क नहीं लगेगा। *REBOOK* लिखकर जवाब दें, हम जल्द से जल्द अगला उपलब्ध समय तय कर देंगे।`,
    },
  }),
  customer('refund_processed', {
    stage: 'changes',
    title: 'Refund processed',
    description: 'Confirm a refund to the Joboy wallet.',
    statuses: ['cancelled', 'completed'],
    weight: -10,
    inputs: [input('refund_amount', 'Refund amount', '₹499', { prefill: 'price' })],
    body: {
      en: `*Refund Processed* 💰

Dear {{customer_name}},
Your refund has been processed to your {{brand}} wallet.

*Refund amount:* {{refund_amount}}
*Booking ID:* {{booking_ref}}

The amount should reflect within 48 hours (excluding holidays). For any queries, please write to {{support_email}} or contact our customer care.`,
      ml: `*Refund Processed* 💰

പ്രിയ {{customer_name}},
താങ്കളുടെ refund {{brand}} wallet-ലേക്ക് process ചെയ്തിരിക്കുന്നു.

*Refund amount:* {{refund_amount}}
*Booking ID:* {{booking_ref}}

48 മണിക്കൂറിനുള്ളിൽ (holidays ഒഴികെ) amount wallet-ൽ കാണാവുന്നതാണ്. സംശയങ്ങൾക്ക് {{support_email}} എന്ന email-ൽ എഴുതുകയോ customer care-ൽ ബന്ധപ്പെടുകയോ ചെയ്യുക.`,
      hi: `*रिफ़ंड प्रोसेस हो गया* 💰

प्रिय {{customer_name}},
आपका रिफ़ंड आपके {{brand}} वॉलेट में प्रोसेस कर दिया गया है।

*रिफ़ंड राशि:* {{refund_amount}}
*बुकिंग आईडी:* {{booking_ref}}

यह राशि 48 घंटों के भीतर (छुट्टियों को छोड़कर) दिखने लगेगी। किसी भी प्रश्न के लिए कृपया {{support_email}} पर लिखें या हमारे कस्टमर केयर से संपर्क करें।`,
    },
  }),
  customer('complaint_acknowledged', {
    stage: 'issues',
    title: 'Complaint registered',
    description: 'Acknowledge a complaint with its reference.',
    statuses: ['completed', 'in_progress'],
    weight: -10,
    inputs: [input('complaint_ref', 'Complaint reference', 'CM-LEAK01')],
    body: {
      en: `*Complaint Registered*

Dear {{customer_name}},
We are sorry for the inconvenience you have experienced. Your complaint has been registered and is being looked into.

*Complaint ID:* {{complaint_ref}}
*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}

Our team will contact you within 24 hours. Thank you for your patience.`,
      ml: `*Complaint Registered*

പ്രിയ {{customer_name}},
താങ്കൾക്ക് ഉണ്ടായ ബുദ്ധിമുട്ടിൽ ഞങ്ങൾ ആത്മാർത്ഥമായി ഖേദിക്കുന്നു. താങ്കളുടെ complaint register ചെയ്തിട്ടുണ്ട്; ഇത് പരിശോധിച്ചുവരികയാണ്.

*Complaint ID:* {{complaint_ref}}
*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}

24 മണിക്കൂറിനുള്ളിൽ ഞങ്ങളുടെ team താങ്കളെ ബന്ധപ്പെടുന്നതാണ്. ക്ഷമയ്ക്ക് നന്ദി.`,
      hi: `*शिकायत दर्ज*

प्रिय {{customer_name}},
आपको हुई असुविधा के लिए हमें खेद है। आपकी शिकायत दर्ज कर ली गई है और इसकी जाँच की जा रही है।

*शिकायत आईडी:* {{complaint_ref}}
*सर्विस:* {{service_name}}
*बुकिंग आईडी:* {{booking_ref}}

हमारी टीम 24 घंटों के भीतर आपसे संपर्क करेगी। आपके धैर्य के लिए धन्यवाद।`,
    },
  }),
  customer('warranty_revisit', {
    stage: 'issues',
    title: 'Free warranty revisit',
    description: 'Schedule a free revisit within the warranty period.',
    statuses: ['completed'],
    requiresPartner: true,
    weight: -15,
    inputs: [input('revisit_date', 'Revisit date', 'Thu, 5 Dec'), input('revisit_time', 'Revisit time', '10:00 am')],
    body: {
      en: `*Warranty Revisit Scheduled* 🔧

Dear {{customer_name}},
A free warranty revisit has been scheduled for your service.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Date:* {{revisit_date}}
*Time:* {{revisit_time}}
*Service expert:* {{partner_name}}

Kindly keep your job card or invoice ready. The warranty covers the issue attended to during the original service.`,
      ml: `*Warranty Revisit Scheduled* 🔧

പ്രിയ {{customer_name}},
താങ്കളുടെ service-നായി ഒരു free warranty revisit schedule ചെയ്തിരിക്കുന്നു.

*Service:* {{service_name}}
*Booking ID:* {{booking_ref}}
*Date:* {{revisit_date}}
*Time:* {{revisit_time}}
*Service expert:* {{partner_name}}

ദയവായി job card അല്ലെങ്കിൽ invoice തയ്യാറാക്കി വയ്ക്കുക. ആദ്യ service-ൽ പരിഹരിച്ച issue-നാണ് warranty ബാധകം.`,
      hi: `*वारंटी विज़िट तय* 🔧

प्रिय {{customer_name}},
आपकी सर्विस के लिए मुफ़्त वारंटी विज़िट तय कर दी गई है।

*सर्विस:* {{service_name}}
*बुकिंग आईडी:* {{booking_ref}}
*तारीख:* {{revisit_date}}
*समय:* {{revisit_time}}
*सर्विस एक्सपर्ट:* {{partner_name}}

कृपया अपना जॉब कार्ड या इनवॉइस तैयार रखें। वारंटी उसी समस्या पर लागू है जिसका समाधान पिछली सर्विस में किया गया था।`,
    },
  }),
  customer('complaint_resolved', {
    stage: 'issues',
    title: 'Issue resolved',
    description: 'Check the customer is happy after a fix.',
    statuses: ['completed'],
    weight: -15,
    body: {
      en: `*Issue Resolved*

Dear {{customer_name}},
We are glad to inform you that the issue related to your booking has been resolved.

*Booking ID:* {{booking_ref}}

Could you please confirm that everything is working well? Reply *YES* if you are satisfied, or let us know if anything still needs attention and we will act on it promptly.`,
      ml: `*Issue Resolved*

പ്രിയ {{customer_name}},
താങ്കളുടെ booking-മായി ബന്ധപ്പെട്ട issue resolve ചെയ്തിരിക്കുന്നു എന്ന് സന്തോഷപൂർവ്വം അറിയിക്കുന്നു.

*Booking ID:* {{booking_ref}}

ഇപ്പോൾ എല്ലാം ശരിയായി work ചെയ്യുന്നുണ്ടെന്ന് ദയവായി confirm ചെയ്യാമോ? Satisfied ആണെങ്കിൽ *YES* എന്ന് reply ചെയ്യുക; ഇനിയും എന്തെങ്കിലും ശ്രദ്ധിക്കേണ്ടതുണ്ടെങ്കിൽ അറിയിക്കുക, ഉടൻ നടപടി സ്വീകരിക്കുന്നതാണ്.`,
      hi: `*समस्या का समाधान*

प्रिय {{customer_name}},
हमें यह बताते हुए खुशी है कि आपकी बुकिंग से जुड़ी समस्या का समाधान हो गया है।

*बुकिंग आईडी:* {{booking_ref}}

क्या आप पुष्टि कर सकते हैं कि अब सब ठीक काम कर रहा है? संतुष्ट हों तो *YES* लिखें, या बताएं कि क्या अभी भी ध्यान देने की ज़रूरत है — हम तुरंत कार्रवाई करेंगे।`,
    },
  }),
  customer('rate_chart', {
    stage: 'info',
    title: 'Rate chart',
    description: "Share the service's rates: a short summary plus the full chart link.",
    statuses: [],
    weight: -20,
    body: {
      en: `*Service Rates* 💰

Dear {{customer_name}},
Please find the rate details for your service below.

*Service:* {{service_name}}

{{rate_summary?}}

*Complete rate chart:* {{rate_chart_link}}

Please note: a visit charge applies on the first visit, spare parts are billed at prevailing market rates, and any custom work is quoted for your approval before it begins.`,
      ml: `*Service Rates* 💰

പ്രിയ {{customer_name}},
താങ്കളുടെ service-ന്റെ rate details താഴെ നൽകുന്നു.

*Service:* {{service_name}}

{{rate_summary?}}

*Complete rate chart:* {{rate_chart_link}}

ശ്രദ്ധിക്കുക: ആദ്യ visit-ന് visit charge ബാധകമാണ്. Spare parts-ന് നിലവിലെ market rate ഈടാക്കും. Custom work-ന്, ആരംഭിക്കുന്നതിന് മുമ്പ് quotation നൽകി താങ്കളുടെ approval വാങ്ങുന്നതാണ്.`,
      hi: `*सर्विस रेट* 💰

प्रिय {{customer_name}},
आपकी सर्विस के रेट की जानकारी नीचे दी गई है।

*सर्विस:* {{service_name}}

{{rate_summary?}}

*पूरा रेट चार्ट:* {{rate_chart_link}}

कृपया ध्यान दें: पहली विज़िट पर विज़िट चार्ज लागू होता है, स्पेयर पार्ट्स मौजूदा बाज़ार दर पर लिए जाते हैं, और किसी भी विशेष काम के लिए शुरू करने से पहले कोटेशन देकर आपकी मंज़ूरी ली जाती है।`,
    },
  }),
  customer('terms_and_conditions', {
    stage: 'info',
    title: 'Terms & conditions',
    description: 'Key booking terms with the full T&C and cancellation links.',
    statuses: [],
    weight: -20,
    body: {
      en: `*Key Terms & Conditions* 📄

Dear {{customer_name}},
Please find below the key terms applicable to your booking (Booking ID: {{booking_ref}}).

• A visit charge applies on the service expert's first visit.
• Additional work or spare parts are taken up only after your approval.
• Bookings can be cancelled or rescheduled free of charge up to 30 minutes before the scheduled slot.
• Workmanship is covered by a 30–60 day warranty, depending on the service. Please retain your job card or invoice.
• Payments can be made through the {{brand}} app, UPI or card; the invoice is sent to your registered email.
• Refunds for online payments are credited to your {{brand}} wallet within 48 hours.

*Terms & conditions:* {{terms_link}}
*Cancellation policy:* {{cancellation_policy_link?}}`,
      ml: `*Key Terms & Conditions* 📄

പ്രിയ {{customer_name}},
താങ്കളുടെ booking-ന് (Booking ID: {{booking_ref}}) ബാധകമായ പ്രധാന terms താഴെ നൽകുന്നു.

• Service expert-ന്റെ ആദ്യ visit-ന് visit charge ബാധകമാണ്.
• Additional work-ഉം spare parts-ഉം താങ്കളുടെ approval-ന് ശേഷം മാത്രം.
• Scheduled slot-ന് 30 മിനിറ്റ് മുമ്പ് വരെ booking free ആയി cancel അല്ലെങ്കിൽ reschedule ചെയ്യാം.
• Service അനുസരിച്ച് 30–60 days workmanship warranty ലഭിക്കും. Job card അല്ലെങ്കിൽ invoice സൂക്ഷിക്കുക.
• {{brand}} app, UPI അല്ലെങ്കിൽ card വഴി payment ചെയ്യാം; invoice താങ്കളുടെ registered email-ലേക്ക് അയക്കും.
• Online payments-ന്റെ refund 48 മണിക്കൂറിനുള്ളിൽ {{brand}} wallet-ൽ credit ചെയ്യും.

*Terms & conditions:* {{terms_link}}
*Cancellation policy:* {{cancellation_policy_link?}}`,
      hi: `*मुख्य नियम और शर्तें* 📄

प्रिय {{customer_name}},
आपकी बुकिंग (बुकिंग आईडी: {{booking_ref}}) पर लागू मुख्य शर्तें नीचे दी गई हैं।

• सर्विस एक्सपर्ट की पहली विज़िट पर विज़िट चार्ज लागू होता है।
• अतिरिक्त काम या स्पेयर पार्ट्स केवल आपकी मंज़ूरी के बाद।
• तय समय से 30 मिनट पहले तक बुकिंग मुफ़्त में कैंसल या रीशेड्यूल की जा सकती है।
• सर्विस के अनुसार 30–60 दिनों की वर्कमैनशिप वारंटी। कृपया अपना जॉब कार्ड या इनवॉइस संभालकर रखें।
• भुगतान {{brand}} ऐप, UPI या कार्ड से किया जा सकता है; इनवॉइस आपके रजिस्टर्ड ईमेल पर भेजा जाता है।
• ऑनलाइन भुगतान का रिफ़ंड 48 घंटों के भीतर आपके {{brand}} वॉलेट में जमा किया जाता है।

*नियम और शर्तें:* {{terms_link}}
*कैंसलेशन पॉलिसी:* {{cancellation_policy_link?}}`,
    },
  }),
];

export const PARTNER_TEMPLATES = [
  partner('availability_request', {
    stage: 'dispatch',
    title: 'Availability request',
    description: 'Ask candidate partners if they can take the job (area only, no customer details).',
    statuses: ['pending', 'confirmed', 'rescheduled'],
    timing: 'unassigned',
    broadcast: true,
    scope: 'partner_safe',
    weight: 10,
    inputs: [REPLY_WITHIN(15)],
    body: {
      en: `*New Job Available* 🛠️

Dear {{partner_name}},
A new {{brand}} job is available in your area. Please let us know if you can take it up.

*Service:* {{service_name}}
*Area:* {{area}}
*Date & time:* {{service_date}}, {{service_time}}
*Estimated value:* {{price?}}
*Job ID:* {{booking_ref}}
*Reply within:* {{reply_within}}

Please reply *YES* to accept or *NO* to decline. Customer details will be shared once the job is confirmed to you.`,
      ml: `*New Job Available* 🛠️

പ്രിയ {{partner_name}},
താങ്കളുടെ area-യിൽ ഒരു പുതിയ {{brand}} job available ആണ്. ഇത് ഏറ്റെടുക്കാൻ കഴിയുമോ എന്ന് അറിയിക്കുക.

*Service:* {{service_name}}
*Area:* {{area}}
*Date & time:* {{service_date}}, {{service_time}}
*Estimated value:* {{price?}}
*Job ID:* {{booking_ref}}
*Reply within:* {{reply_within}}

Accept ചെയ്യാൻ *YES*, decline ചെയ്യാൻ *NO* എന്ന് reply ചെയ്യുക. Job താങ്കൾക്ക് confirm ചെയ്ത ശേഷം customer details അറിയിക്കുന്നതാണ്.`,
      hi: `*नया काम उपलब्ध* 🛠️

प्रिय {{partner_name}},
आपके क्षेत्र में {{brand}} का एक नया काम उपलब्ध है। कृपया बताएं कि क्या आप इसे ले सकते हैं।

*सर्विस:* {{service_name}}
*क्षेत्र:* {{area}}
*तारीख और समय:* {{service_date}}, {{service_time}}
*अनुमानित राशि:* {{price?}}
*जॉब आईडी:* {{booking_ref}}
*जवाब देने की समय-सीमा:* {{reply_within}}

स्वीकार करने के लिए *YES* या अस्वीकार करने के लिए *NO* लिखें। काम आपको कन्फ़र्म होने के बाद ग्राहक की जानकारी भेजी जाएगी।`,
    },
  }),
  partner('urgent_job_request', {
    stage: 'dispatch',
    title: 'Urgent job request',
    description: 'Same-day job that needs a partner fast.',
    statuses: ['pending', 'confirmed', 'rescheduled'],
    timing: 'unassigned',
    broadcast: true,
    scope: 'partner_safe',
    inputs: [REPLY_WITHIN(5)],
    body: {
      en: `*Urgent Job – Same Day* 🚨

Dear {{partner_name}},
An urgent {{brand}} job requires a service partner today. Please confirm if you can reach on time.

*Service:* {{service_name}}
*Area:* {{area}}
*Required by:* {{service_time}}, {{service_date}}
*Job ID:* {{booking_ref}}
*Reply within:* {{reply_within}}

Please reply *YES* if you can take up this job.`,
      ml: `*Urgent Job – Same Day* 🚨

പ്രിയ {{partner_name}},
ഇന്ന് തന്നെ ഒരു service partner ആവശ്യമുള്ള urgent {{brand}} job ആണിത്. സമയത്ത് എത്താൻ കഴിയുമോ എന്ന് confirm ചെയ്യുക.

*Service:* {{service_name}}
*Area:* {{area}}
*Required by:* {{service_time}}, {{service_date}}
*Job ID:* {{booking_ref}}
*Reply within:* {{reply_within}}

ഈ job ഏറ്റെടുക്കാൻ കഴിയുമെങ്കിൽ *YES* എന്ന് reply ചെയ്യുക.`,
      hi: `*अर्जेंट काम – आज ही* 🚨

प्रिय {{partner_name}},
{{brand}} के एक अर्जेंट काम के लिए आज ही सर्विस पार्टनर की ज़रूरत है। कृपया पुष्टि करें कि क्या आप समय पर पहुँच सकते हैं।

*सर्विस:* {{service_name}}
*क्षेत्र:* {{area}}
*पहुँचने का समय:* {{service_time}}, {{service_date}}
*जॉब आईडी:* {{booking_ref}}
*जवाब देने की समय-सीमा:* {{reply_within}}

अगर आप यह काम ले सकते हैं, तो *YES* लिखकर जवाब दें।`,
    },
  }),
  partner('job_assigned', {
    stage: 'dispatch',
    title: 'Job confirmed to you',
    description: 'Full job details for the assigned partner.',
    statuses: ['pending', 'confirmed', 'rescheduled'],
    requiresPartner: true,
    weight: 15,
    body: {
      en: `*Job Confirmed* ✅

Dear {{partner_name}},
The following job has been confirmed to you.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Customer:* {{customer_name}}
*Contact:* {{customer_phone}}
*Address:* {{address}}
*Location:* {{maps_link?}}
*Issue reported:* {{issue_notes?}}

Please call the customer before leaving, carry the required tools and materials, and wear your {{brand}} ID card. Kindly update the job status in the {{brand}} partner app.`,
      ml: `*Job Confirmed* ✅

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job താങ്കൾക്ക് confirm ചെയ്തിരിക്കുന്നു.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Customer:* {{customer_name}}
*Contact:* {{customer_phone}}
*Address:* {{address}}
*Location:* {{maps_link?}}
*Issue reported:* {{issue_notes?}}

പുറപ്പെടുന്നതിന് മുമ്പ് customer-നെ call ചെയ്യുക, ആവശ്യമായ tools-ഉം materials-ഉം കരുതുക, {{brand}} ID card ധരിക്കുക. Job status {{brand}} Partner App-ൽ update ചെയ്യുക.`,
      hi: `*काम कन्फ़र्म* ✅

प्रिय {{partner_name}},
नीचे दिया गया काम आपको कन्फ़र्म कर दिया गया है।

*जॉब आईडी:* {{booking_ref}}
*सर्विस:* {{service_name}}
*तारीख और समय:* {{service_date}}, {{service_time}}
*ग्राहक:* {{customer_name}}
*संपर्क:* {{customer_phone}}
*पता:* {{address}}
*लोकेशन:* {{maps_link?}}
*बताई गई समस्या:* {{issue_notes?}}

निकलने से पहले ग्राहक को कॉल करें, ज़रूरी टूल और सामान साथ रखें, और अपना {{brand}} आईडी कार्ड पहनें। कृपया काम का स्टेटस {{brand}} पार्टनर ऐप में अपडेट करें।`,
    },
  }),
  partner('acceptance_reminder', {
    stage: 'dispatch',
    title: 'Please confirm the job',
    description: 'Chase an assigned partner who has not confirmed.',
    statuses: ['pending', 'confirmed', 'rescheduled'],
    requiresPartner: true,
    scope: 'partner_safe',
    weight: -5,
    inputs: [REPLY_WITHIN(30)],
    body: {
      en: `*Job Confirmation Pending*

Dear {{partner_name}},
We are awaiting your confirmation for the following job.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Area:* {{area}}
*Date & time:* {{service_date}}, {{service_time}}
*Confirm within:* {{reply_within}}

If we do not hear from you within this time, the job will be reassigned to another partner.`,
      ml: `*Job Confirmation Pending*

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job-ന് താങ്കളുടെ confirmation കാത്തിരിക്കുന്നു.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Area:* {{area}}
*Date & time:* {{service_date}}, {{service_time}}
*Confirm within:* {{reply_within}}

ഈ സമയത്തിനുള്ളിൽ reply ലഭിച്ചില്ലെങ്കിൽ job മറ്റൊരു partner-ന് reassign ചെയ്യുന്നതാണ്.`,
      hi: `*काम की पुष्टि बाकी*

प्रिय {{partner_name}},
नीचे दिए गए काम के लिए हमें आपकी पुष्टि का इंतज़ार है।

*जॉब आईडी:* {{booking_ref}}
*सर्विस:* {{service_name}}
*क्षेत्र:* {{area}}
*तारीख और समय:* {{service_date}}, {{service_time}}
*पुष्टि की समय-सीमा:* {{reply_within}}

इस समय में जवाब न मिलने पर यह काम किसी दूसरे पार्टनर को दे दिया जाएगा।`,
    },
  }),
  partner('job_filled', {
    stage: 'dispatch',
    title: 'Job filled – thanks',
    description: 'Tell candidates who replied that the job has gone to someone else.',
    statuses: ACTIVE,
    broadcast: true,
    scope: 'partner_safe',
    weight: -20,
    body: {
      en: `*Job Update*

Dear {{partner_name}},
Thank you for your response. The following job has now been assigned to another partner.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Area:* {{area}}

We will share the next suitable job in your area soon.`,
      ml: `*Job Update*

പ്രിയ {{partner_name}},
താങ്കളുടെ response-ന് നന്ദി. താഴെ പറയുന്ന job ഇപ്പോൾ മറ്റൊരു partner-ന് assign ചെയ്തിരിക്കുന്നു.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Area:* {{area}}

താങ്കളുടെ area-യിലെ അടുത്ത suitable job ഉടൻ അറിയിക്കുന്നതാണ്.`,
      hi: `*काम अपडेट*

प्रिय {{partner_name}},
आपके जवाब के लिए धन्यवाद। नीचे दिया गया काम अब किसी दूसरे पार्टनर को दे दिया गया है।

*जॉब आईडी:* {{booking_ref}}
*सर्विस:* {{service_name}}
*क्षेत्र:* {{area}}

आपके क्षेत्र का अगला उपयुक्त काम हम जल्द भेजेंगे।`,
    },
  }),
  partner('visit_reminder', {
    stage: 'visit',
    title: 'Visit reminder',
    description: "Remind the partner of the job's time and address.",
    statuses: ['confirmed', 'rescheduled'],
    requiresPartner: true,
    timing: 'day_before',
    body: {
      en: `*Job Reminder* ⏰

Dear {{partner_name}},
This is a reminder for your upcoming {{brand}} job.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Customer:* {{customer_name}}
*Contact:* {{customer_phone}}
*Address:* {{address}}
*Location:* {{maps_link?}}

Please call the customer before leaving and ensure that you reach on time.`,
      ml: `*Job Reminder* ⏰

പ്രിയ {{partner_name}},
താങ്കളുടെ upcoming {{brand}} job-നെക്കുറിച്ചുള്ള reminder ആണിത്.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Customer:* {{customer_name}}
*Contact:* {{customer_phone}}
*Address:* {{address}}
*Location:* {{maps_link?}}

പുറപ്പെടുന്നതിന് മുമ്പ് customer-നെ call ചെയ്യുകയും കൃത്യസമയത്ത് എത്തുകയും ചെയ്യുക.`,
      hi: `*काम का रिमाइंडर* ⏰

प्रिय {{partner_name}},
यह आपके आने वाले {{brand}} काम का रिमाइंडर है।

*जॉब आईडी:* {{booking_ref}}
*सर्विस:* {{service_name}}
*तारीख और समय:* {{service_date}}, {{service_time}}
*ग्राहक:* {{customer_name}}
*संपर्क:* {{customer_phone}}
*पता:* {{address}}
*लोकेशन:* {{maps_link?}}

कृपया निकलने से पहले ग्राहक को कॉल करें और समय पर पहुँचना सुनिश्चित करें।`,
    },
  }),
  partner('status_check', {
    stage: 'visit',
    title: 'Status check',
    description: 'Ask the partner for a quick status and ETA.',
    statuses: ['confirmed', 'rescheduled'],
    requiresPartner: true,
    timing: 'overdue',
    body: {
      en: `*Status Update Required*

Dear {{partner_name}},
Please share a quick update on the following job.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Scheduled time:* {{service_time}}

Have you started for or reached the customer's location? Please reply with your current status and expected arrival time.`,
      ml: `*Status Update Required*

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job-ന്റെ ഒരു quick update അറിയിക്കുക.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Scheduled time:* {{service_time}}

താങ്കൾ പുറപ്പെട്ടോ, അതോ customer location-ൽ എത്തിയോ? Current status-ഉം expected arrival time-ഉം reply ചെയ്യുക.`,
      hi: `*स्टेटस अपडेट आवश्यक*

प्रिय {{partner_name}},
कृपया नीचे दिए गए काम का अपडेट दें।

*जॉब आईडी:* {{booking_ref}}
*सर्विस:* {{service_name}}
*तय समय:* {{service_time}}

क्या आप निकल चुके हैं या ग्राहक के स्थान पर पहुँच गए हैं? कृपया अपना मौजूदा स्टेटस और पहुँचने का अनुमानित समय बताएं।`,
    },
  }),
  partner('customer_waiting', {
    stage: 'visit',
    title: 'Customer is waiting',
    description: 'The slot has passed and the customer is waiting.',
    statuses: ['confirmed', 'rescheduled'],
    requiresPartner: true,
    timing: 'overdue',
    weight: -5,
    body: {
      en: `*Customer Waiting – Urgent*

Dear {{partner_name}},
The customer is waiting for the following job.

*Job ID:* {{booking_ref}}
*Scheduled time:* {{service_time}}
*Customer:* {{customer_name}}
*Contact:* {{customer_phone}}

Please call the customer immediately and share your expected arrival time with us. If you are unable to attend, inform us right away so that we can reassign the job.`,
      ml: `*Customer Waiting – Urgent*

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job-നായി customer കാത്തിരിക്കുകയാണ്.

*Job ID:* {{booking_ref}}
*Scheduled time:* {{service_time}}
*Customer:* {{customer_name}}
*Contact:* {{customer_phone}}

ഉടൻ തന്നെ customer-നെ call ചെയ്ത്, expected arrival time ഞങ്ങളെയും അറിയിക്കുക. എത്താൻ കഴിയില്ലെങ്കിൽ ഉടൻ അറിയിക്കുക; job മറ്റൊരു partner-ന് reassign ചെയ്യാം.`,
      hi: `*ग्राहक इंतज़ार कर रहे हैं – अर्जेंट*

प्रिय {{partner_name}},
नीचे दिए गए काम के लिए ग्राहक इंतज़ार कर रहे हैं।

*जॉब आईडी:* {{booking_ref}}
*तय समय:* {{service_time}}
*ग्राहक:* {{customer_name}}
*संपर्क:* {{customer_phone}}

कृपया तुरंत ग्राहक को कॉल करें और हमें भी पहुँचने का अनुमानित समय बताएं। अगर आप नहीं आ सकते, तो तुरंत सूचित करें ताकि हम काम किसी और को दे सकें।`,
    },
  }),
  partner('job_rescheduled', {
    stage: 'changes',
    title: 'Job rescheduled',
    description: 'Share the new date and time with the partner.',
    statuses: ['rescheduled', 'confirmed'],
    requiresPartner: true,
    weight: 10,
    body: {
      en: `*Job Rescheduled* 📅

Dear {{partner_name}},
The following job has been rescheduled.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*New date:* {{service_date}}
*New time:* {{service_time}}
*Address:* {{address}}

Please reply *OK* to confirm your availability.`,
      ml: `*Job Rescheduled* 📅

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job reschedule ചെയ്തിരിക്കുന്നു.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*New date:* {{service_date}}
*New time:* {{service_time}}
*Address:* {{address}}

Availability confirm ചെയ്യാൻ *OK* എന്ന് reply ചെയ്യുക.`,
      hi: `*काम का समय बदला गया* 📅

प्रिय {{partner_name}},
नीचे दिए गए काम का समय बदल दिया गया है।

*जॉब आईडी:* {{booking_ref}}
*सर्विस:* {{service_name}}
*नई तारीख:* {{service_date}}
*नया समय:* {{service_time}}
*पता:* {{address}}

अपनी उपलब्धता कन्फ़र्म करने के लिए *OK* लिखकर जवाब दें।`,
    },
  }),
  partner('job_cancelled', {
    stage: 'changes',
    title: 'Job cancelled',
    description: 'Tell the partner not to visit.',
    statuses: ['cancelled'],
    requiresPartner: true,
    weight: 10,
    inputs: [optional('reason', 'Reason (optional)', 'Customer cancelled')],
    body: {
      en: `*Job Cancelled*

Dear {{partner_name}},
Please note that the following job has been *cancelled*. Kindly do not visit the customer.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Reason:* {{reason?}}`,
      ml: `*Job Cancelled*

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job *cancel* ചെയ്തിരിക്കുന്നു. ദയവായി customer location-ലേക്ക് പോകരുത്.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Reason:* {{reason?}}`,
      hi: `*काम कैंसल*

प्रिय {{partner_name}},
कृपया ध्यान दें कि नीचे दिया गया काम *कैंसल* कर दिया गया है। कृपया ग्राहक के पास न जाएं।

*जॉब आईडी:* {{booking_ref}}
*सर्विस:* {{service_name}}
*तारीख और समय:* {{service_date}}, {{service_time}}
*कारण:* {{reason?}}`,
    },
  }),
  partner('job_reassigned_away', {
    stage: 'changes',
    title: 'Job moved to another partner',
    description: 'Tell the previous partner they are no longer needed.',
    statuses: ACTIVE,
    broadcast: true,
    scope: 'partner_safe',
    weight: -20,
    body: {
      en: `*Job Reassigned*

Dear {{partner_name}},
Please note that the following job has been reassigned to another partner. No visit is required from your side.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Date:* {{service_date}}

Thank you for your support. We will share new jobs with you soon.`,
      ml: `*Job Reassigned*

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job മറ്റൊരു partner-ന് reassign ചെയ്തിരിക്കുന്നു. താങ്കൾ visit ചെയ്യേണ്ടതില്ല.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Date:* {{service_date}}

Support-ന് നന്ദി. പുതിയ jobs ഉടൻ അറിയിക്കുന്നതാണ്.`,
      hi: `*काम दूसरे पार्टनर को दिया गया*

प्रिय {{partner_name}},
कृपया ध्यान दें कि नीचे दिया गया काम दूसरे पार्टनर को दे दिया गया है। आपको विज़िट करने की ज़रूरत नहीं है।

*जॉब आईडी:* {{booking_ref}}
*सर्विस:* {{service_name}}
*तारीख:* {{service_date}}

सहयोग के लिए धन्यवाद। नए काम हम जल्द भेजेंगे।`,
    },
  }),
  partner('details_updated', {
    stage: 'changes',
    title: 'Job details updated',
    description: 'Send a change to address, contact or job notes.',
    statuses: ACTIVE,
    requiresPartner: true,
    weight: -20,
    inputs: [input('update_details', 'What changed?', 'The customer has moved the visit to their office: 2nd floor, Infopark Phase 1', { type: 'textarea' })],
    body: {
      en: `*Job Details Updated*

Dear {{partner_name}},
Please note the following update to your job.

*Job ID:* {{booking_ref}}
*Update:* {{update_details}}
*Address:* {{address}}
*Location:* {{maps_link?}}
*Customer:* {{customer_name}}
*Contact:* {{customer_phone}}`,
      ml: `*Job Details Updated*

പ്രിയ {{partner_name}},
താങ്കളുടെ job-ൽ താഴെ പറയുന്ന update ശ്രദ്ധിക്കുക.

*Job ID:* {{booking_ref}}
*Update:* {{update_details}}
*Address:* {{address}}
*Location:* {{maps_link?}}
*Customer:* {{customer_name}}
*Contact:* {{customer_phone}}`,
      hi: `*काम की जानकारी अपडेट*

प्रिय {{partner_name}},
कृपया अपने काम में हुए इस बदलाव पर ध्यान दें।

*जॉब आईडी:* {{booking_ref}}
*बदलाव:* {{update_details}}
*पता:* {{address}}
*लोकेशन:* {{maps_link?}}
*ग्राहक:* {{customer_name}}
*संपर्क:* {{customer_phone}}`,
    },
  }),
  partner('quotation_needed', {
    stage: 'quotation',
    title: 'Send quotation details first',
    description: 'Quotation-basis job: ask for itemised work, parts and photos before any work.',
    statuses: ['confirmed', 'in_progress', 'rescheduled'],
    pricing: 'quotation',
    quotationStatuses: ['none'],
    requiresPartner: true,
    body: {
      en: `*Quotation Required Before Work*

Dear {{partner_name}},
The following job is on a *quotation basis*.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}

After the inspection, please send us the following before starting any work:
• Work required, item by item
• Spare parts / materials with cost
• Labour charges
• Photos or measurements of the work area

We will share the quotation with the customer and confirm once it is approved. Please do not begin work or quote prices directly to the customer.`,
      ml: `*Quotation Required Before Work*

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job *quotation basis*-ൽ ആണ്.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}

Inspection-ന് ശേഷം, ഏതെങ്കിലും work ആരംഭിക്കുന്നതിന് മുമ്പ് താഴെ പറയുന്നവ അയച്ചുതരിക:
• ചെയ്യേണ്ട work, item by item
• Spare parts / materials-ഉം അവയുടെ cost-ഉം
• Labour charges
• Work area-യുടെ photos അല്ലെങ്കിൽ measurements

ഞങ്ങൾ customer-ന് quotation അയച്ച്, approval ലഭിച്ചാലുടൻ അറിയിക്കുന്നതാണ്. ദയവായി work ആരംഭിക്കുകയോ customer-നോട് നേരിട്ട് rate പറയുകയോ ചെയ്യരുത്.`,
      hi: `*काम से पहले कोटेशन आवश्यक*

प्रिय {{partner_name}},
नीचे दिया गया काम *कोटेशन के आधार पर* है।

*जॉब आईडी:* {{booking_ref}}
*सर्विस:* {{service_name}}

इंस्पेक्शन के बाद, कोई भी काम शुरू करने से पहले हमें यह जानकारी भेजें:
• किए जाने वाले काम, एक-एक करके
• स्पेयर पार्ट्स / सामान और उनकी कीमत
• लेबर चार्ज
• काम की जगह की फ़ोटो या माप

हम ग्राहक को कोटेशन भेजेंगे और मंज़ूरी मिलते ही आपको बताएंगे। कृपया काम शुरू न करें और ग्राहक को सीधे कीमत न बताएं।`,
    },
  }),
  partner('quotation_approved', {
    stage: 'quotation',
    title: 'Quotation approved',
    description: 'Tell the partner to proceed with the approved items.',
    statuses: ACTIVE,
    quotationStatuses: ['approved'],
    requiresPartner: true,
    weight: 10,
    inputs: [optional('work_schedule', 'Work schedule', 'Mon 2 Dec, 10:00 am – 4:00 pm')],
    body: {
      en: `*Quotation Approved – Please Proceed* ✅

Dear {{partner_name}},
The customer has approved the quotation for the following job. You may proceed with the work.

*Job ID:* {{booking_ref}}

{{quotation_items}}

*Approved amount:* {{quotation_total}}
*Work schedule:* {{work_schedule?}}

Any work outside this quotation requires fresh approval through {{brand}} before it is carried out.`,
      ml: `*Quotation Approved – Please Proceed* ✅

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job-ന്റെ quotation customer approve ചെയ്തിരിക്കുന്നു. Work തുടരാവുന്നതാണ്.

*Job ID:* {{booking_ref}}

{{quotation_items}}

*Approved amount:* {{quotation_total}}
*Work schedule:* {{work_schedule?}}

ഈ quotation-ന് പുറത്തുള്ള ഏത് work-നും, ചെയ്യുന്നതിന് മുമ്പ് {{brand}} വഴി fresh approval വാങ്ങേണ്ടതാണ്.`,
      hi: `*कोटेशन मंज़ूर – काम शुरू करें* ✅

प्रिय {{partner_name}},
ग्राहक ने नीचे दिए गए काम का कोटेशन मंज़ूर कर दिया है। आप काम शुरू कर सकते हैं।

*जॉब आईडी:* {{booking_ref}}

{{quotation_items}}

*मंज़ूर राशि:* {{quotation_total}}
*काम का समय:* {{work_schedule?}}

इस कोटेशन के बाहर के किसी भी काम के लिए, करने से पहले {{brand}} के ज़रिए नई मंज़ूरी लेना ज़रूरी है।`,
    },
  }),
  partner('quotation_declined', {
    stage: 'quotation',
    title: 'Quotation declined',
    description: 'Stop the work and collect only the visit charge.',
    statuses: ALL_STATUSES,
    quotationStatuses: ['declined'],
    requiresPartner: true,
    weight: 10,
    body: {
      en: `*Quotation Declined – Do Not Proceed*

Dear {{partner_name}},
The customer has declined the quotation for the following job. Please do not proceed with the work.

*Job ID:* {{booking_ref}}
*Visit charge to collect:* {{visit_charge}}

Kindly collect only the visit charge and close the job in the app.`,
      ml: `*Quotation Declined – Do Not Proceed*

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job-ന്റെ quotation customer decline ചെയ്തിരിക്കുന്നു. ദയവായി work തുടരരുത്.

*Job ID:* {{booking_ref}}
*Visit charge to collect:* {{visit_charge}}

Visit charge മാത്രം collect ചെയ്ത് app-ൽ job close ചെയ്യുക.`,
      hi: `*कोटेशन अस्वीकार – काम न करें*

प्रिय {{partner_name}},
ग्राहक ने नीचे दिए गए काम का कोटेशन अस्वीकार कर दिया है। कृपया काम आगे न बढ़ाएं।

*जॉब आईडी:* {{booking_ref}}
*लिया जाने वाला विज़िट चार्ज:* {{visit_charge}}

केवल विज़िट चार्ज लें और ऐप में जॉब बंद करें।`,
    },
  }),
  partner('completion_checklist', {
    stage: 'completion',
    title: 'Completion checklist',
    description: 'Ask for photos, the signed job card and payment mode.',
    statuses: ['in_progress', 'completed'],
    requiresPartner: true,
    body: {
      en: `*Job Closure Checklist*

Dear {{partner_name}},
Before closing the following job, please share:

*Job ID:* {{booking_ref}}

📸 Before and after photos of the work
✍️ Job card signed by the customer
💳 Payment mode (UPI / online / cash) and amount collected

Thank you for completing the job.`,
      ml: `*Job Closure Checklist*

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job close ചെയ്യുന്നതിന് മുമ്പ് ഇവ അയച്ചുതരിക:

*Job ID:* {{booking_ref}}

📸 Work-ന് മുമ്പും ശേഷവുമുള്ള photos
✍️ Customer sign ചെയ്ത job card
💳 Payment mode (UPI / Online / Cash), collect ചെയ്ത amount

Job പൂർത്തിയാക്കിയതിന് നന്ദി.`,
      hi: `*जॉब बंद करने से पहले*

प्रिय {{partner_name}},
नीचे दिया गया काम बंद करने से पहले कृपया यह भेजें:

*जॉब आईडी:* {{booking_ref}}

📸 काम से पहले और बाद की फ़ोटो
✍️ ग्राहक के हस्ताक्षर वाला जॉब कार्ड
💳 भुगतान का तरीका (UPI / ऑनलाइन / कैश) और प्राप्त राशि

काम पूरा करने के लिए धन्यवाद।`,
    },
  }),
  partner('paid_online', {
    stage: 'completion',
    title: 'Customer paid online',
    description: 'Tell the partner not to collect cash.',
    statuses: ['in_progress', 'completed'],
    requiresPartner: true,
    weight: -5,
    inputs: [input('amount_paid', 'Amount paid online', '₹1,499', { prefill: 'quotation_total', prefillFallback: 'price' })],
    body: {
      en: `*Payment Received Online*

Dear {{partner_name}},
The customer has paid online for the following job.

*Job ID:* {{booking_ref}}
*Amount paid:* {{amount_paid}}

Please *do not collect any cash* for this job.`,
      ml: `*Payment Received Online*

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job-ന്റെ payment customer online ആയി ചെയ്തിരിക്കുന്നു.

*Job ID:* {{booking_ref}}
*Amount paid:* {{amount_paid}}

ഈ job-ന് *cash ഒന്നും collect ചെയ്യരുത്*.`,
      hi: `*ऑनलाइन भुगतान प्राप्त*

प्रिय {{partner_name}},
ग्राहक ने नीचे दिए गए काम का भुगतान ऑनलाइन कर दिया है।

*जॉब आईडी:* {{booking_ref}}
*भुगतान की गई राशि:* {{amount_paid}}

कृपया इस काम के लिए *कोई कैश न लें*।`,
    },
  }),
  partner('complaint_alert', {
    stage: 'quality',
    title: 'Customer raised an issue',
    description: "Share a customer's complaint and ask for the partner's update.",
    statuses: ['completed', 'in_progress'],
    requiresPartner: true,
    weight: -10,
    inputs: [input('complaint_details', 'Complaint', 'The tap is leaking again after yesterday’s repair', { type: 'textarea' })],
    body: {
      en: `*Customer Complaint – Action Required*

Dear {{partner_name}},
The customer has raised a complaint regarding the following job.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Service date:* {{service_date}}
*Complaint:* {{complaint_details}}

Please call {{brand}} Operations on {{support_phone}} within 2 hours with your response.`,
      ml: `*Customer Complaint – Action Required*

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job-നെക്കുറിച്ച് customer ഒരു complaint ഉന്നയിച്ചിരിക്കുന്നു.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Service date:* {{service_date}}
*Complaint:* {{complaint_details}}

2 മണിക്കൂറിനുള്ളിൽ താങ്കളുടെ response-ഉമായി {{brand}} Operations-നെ {{support_phone}} എന്ന number-ൽ ബന്ധപ്പെടുക.`,
      hi: `*ग्राहक शिकायत – कार्रवाई आवश्यक*

प्रिय {{partner_name}},
ग्राहक ने नीचे दिए गए काम के बारे में शिकायत दर्ज की है।

*जॉब आईडी:* {{booking_ref}}
*सर्विस:* {{service_name}}
*सर्विस की तारीख:* {{service_date}}
*शिकायत:* {{complaint_details}}

कृपया 2 घंटे के भीतर अपने जवाब के साथ {{support_phone}} पर {{brand}} ऑपरेशंस से संपर्क करें।`,
    },
  }),
  partner('warranty_revisit', {
    stage: 'quality',
    title: 'Warranty revisit',
    description: 'Ask the original partner to do a free warranty revisit.',
    statuses: ['completed'],
    requiresPartner: true,
    weight: -15,
    inputs: [input('revisit_date', 'Revisit date', 'Thu, 5 Dec'), input('revisit_time', 'Revisit time', '10:00 am')],
    body: {
      en: `*Warranty Revisit Required* 🔧

Dear {{partner_name}},
A warranty revisit is required for the following job.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Customer:* {{customer_name}}
*Contact:* {{customer_phone}}
*Address:* {{address}}
*Revisit:* {{revisit_date}}, {{revisit_time}}

As per the partner terms, warranty work on the original issue is free of charge for the customer. Please reply *OK* to confirm.`,
      ml: `*Warranty Revisit Required* 🔧

പ്രിയ {{partner_name}},
താഴെ പറയുന്ന job-ന് ഒരു warranty revisit ആവശ്യമാണ്.

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Customer:* {{customer_name}}
*Contact:* {{customer_phone}}
*Address:* {{address}}
*Revisit:* {{revisit_date}}, {{revisit_time}}

Partner terms പ്രകാരം, original issue-നുള്ള warranty work customer-ന് free ആണ്. Confirm ചെയ്യാൻ *OK* എന്ന് reply ചെയ്യുക.`,
      hi: `*वारंटी विज़िट आवश्यक* 🔧

प्रिय {{partner_name}},
नीचे दिए गए काम के लिए वारंटी विज़िट ज़रूरी है।

*जॉब आईडी:* {{booking_ref}}
*सर्विस:* {{service_name}}
*ग्राहक:* {{customer_name}}
*संपर्क:* {{customer_phone}}
*पता:* {{address}}
*विज़िट:* {{revisit_date}}, {{revisit_time}}

पार्टनर शर्तों के अनुसार, मूल समस्या पर वारंटी का काम ग्राहक के लिए मुफ़्त है। कन्फ़र्म करने के लिए *OK* लिखकर जवाब दें।`,
    },
  }),
];

export const SYSTEM_TEMPLATES = [...CUSTOMER_TEMPLATES, ...PARTNER_TEMPLATES].map((template, index) => ({ ...template, sortOrder: index }));

/** A realistic order for previews in the Control Centre editor. */
export const SAMPLE_BOOKING = {
  id: 'sample',
  reference: 'BK-AC1001',
  status: 'confirmed',
  scheduled_date: '2026-11-30',
  scheduled_time: '11:00:00',
  price: 1499,
  notes: 'AC not cooling, water dripping from the indoor unit',
  pricing_type: null,
  service: { name: 'AC Service & Repair', category: 'ac', pricing_type: 'fixed', visit_charge: 199, rate_chart_url: 'https://joboy.in/rates/ac', rate_summary: 'General service: ₹599\nGas refill: from ₹2,500\nPCB repair: on inspection' },
  customer: { name: 'Anu Thomas', phone: '919847012345', preferred_language: 'en' },
  property: { label: 'Home', address_line: 'Flat 4B, Olive Courtyard', area: 'Kakkanad', city: 'Kochi', postal_code: '682030', latitude: 10.0159, longitude: 76.3419 },
};

export const SAMPLE_PARTNER = { id: 'sample-partner', name: 'Ravi K', phone: '919847000001', preferred_language: 'en' };

export const SAMPLE_QUOTATIONS = [
  { id: 'sample-q1', version: 1, status: 'sent', items: [{ description: 'Gas refill', qty: 1, unit_price: 2500 }, { description: 'Labour', qty: 1, unit_price: 500 }], total: 3000, valid_until: '2026-12-06' },
];
