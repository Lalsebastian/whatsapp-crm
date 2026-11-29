/*
 * Built-in order message templates for Joboy operations: 31 customer and 19
 * service-partner messages, each in English, Malayalam and Hindi.
 *
 * The copy follows how Joboy runs a job (joboy.in): a verified service expert
 * is assigned, calls before the visit and wears a Joboy ID card; a visit
 * charge applies on the first visit; spare parts and extra work only after the
 * customer approves; quotation-basis services are inspected, quoted and then
 * approved; cancel/reschedule is free up to 30 minutes before the slot;
 * refunds go to the Joboy wallet within 48 hours; workmanship warranty is
 * 30–60 days.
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

const SIGN_OFF = {
  customer: { en: '– Team {{brand}}', ml: '– ടീം {{brand}}', hi: '– टीम {{brand}}' },
  partner: { en: '– {{brand}} Operations', ml: '– {{brand}} ഓപ്പറേഷൻസ്', hi: '– {{brand}} ऑपरेशंस' },
};

const ACTIVE = ['pending', 'confirmed', 'rescheduled', 'in_progress'];
const ALL_STATUSES = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rescheduled'];

function signed(audience, bodies) {
  return Object.fromEntries(Object.entries(bodies).map(([language, text]) => [language, `${text.trim()}\n${SIGN_OFF[audience][language]}`]));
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
  default: { en: `${minutes} minutes`, ml: `${minutes} മിനിറ്റ്`, hi: `${minutes} मिनट` },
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
      en: `Hi {{customer_name}}, your {{brand}} booking is confirmed ✅

*Service:* {{service_name}}
*Date:* {{service_date}}, {{service_time}}
*Address:* {{address}}
*Booking ID:* {{booking_ref}}

We'll share your service expert's details before the visit. A visit charge applies on the first visit; any extra work or spare parts are quoted to you before we start.

Need to change anything? Reply here or call {{support_phone}}.`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{brand}} ബുക്കിംഗ് സ്ഥിരീകരിച്ചു ✅

*സേവനം:* {{service_name}}
*തീയതി:* {{service_date}}, {{service_time}}
*വിലാസം:* {{address}}
*ബുക്കിംഗ് ഐഡി:* {{booking_ref}}

സന്ദർശനത്തിന് മുമ്പ് സർവീസ് എക്സ്പെർട്ടിന്റെ വിവരങ്ങൾ അയക്കും. ആദ്യ സന്ദർശനത്തിന് വിസിറ്റ് ചാർജ് ബാധകമാണ്; അധിക ജോലിക്കോ സ്പെയർ പാർട്സിനോ ഉള്ള തുക ജോലി തുടങ്ങുന്നതിന് മുമ്പ് അറിയിക്കും.

മാറ്റം വേണോ? ഇവിടെ മറുപടി നൽകൂ അല്ലെങ്കിൽ {{support_phone}} ൽ വിളിക്കൂ.`,
      hi: `नमस्ते {{customer_name}}, आपकी {{brand}} बुकिंग कन्फ़र्म हो गई है ✅

*सेवा:* {{service_name}}
*तारीख:* {{service_date}}, {{service_time}}
*पता:* {{address}}
*बुकिंग आईडी:* {{booking_ref}}

विज़िट से पहले हम आपके सर्विस एक्सपर्ट की जानकारी भेजेंगे। पहली विज़िट पर विज़िट चार्ज लगता है; कोई भी अतिरिक्त काम या स्पेयर पार्ट्स का खर्च काम शुरू करने से पहले बताया जाएगा।

कुछ बदलना है? यहाँ जवाब दें या {{support_phone}} पर कॉल करें।`,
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
      en: `Hi {{customer_name}}, your {{brand}} booking is confirmed ✅

*Service:* {{service_name}}
*Inspection visit:* {{service_date}}, {{service_time}}
*Address:* {{address}}
*Booking ID:* {{booking_ref}}

This service is priced on *quotation basis*:
1️⃣ Our expert inspects the work at your place
2️⃣ You receive a detailed quotation here on WhatsApp
3️⃣ Work starts only after you approve it

*Inspection / visit charge:* {{visit_charge?}}
*Rate chart:* {{rate_chart_link?}}
*Terms & conditions:* {{terms_link?}}`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{brand}} ബുക്കിംഗ് സ്ഥിരീകരിച്ചു ✅

*സേവനം:* {{service_name}}
*പരിശോധനാ സന്ദർശനം:* {{service_date}}, {{service_time}}
*വിലാസം:* {{address}}
*ബുക്കിംഗ് ഐഡി:* {{booking_ref}}

ഈ സേവനത്തിന്റെ നിരക്ക് *ക്വട്ടേഷൻ അടിസ്ഥാനത്തിലാണ്*:
1️⃣ ഞങ്ങളുടെ എക്സ്പെർട്ട് നിങ്ങളുടെ സ്ഥലത്തെത്തി ജോലി പരിശോധിക്കും
2️⃣ വിശദമായ ക്വട്ടേഷൻ ഇവിടെ WhatsApp ൽ ലഭിക്കും
3️⃣ നിങ്ങൾ അംഗീകരിച്ചതിന് ശേഷം മാത്രമേ ജോലി തുടങ്ങൂ

*പരിശോധന / വിസിറ്റ് ചാർജ്:* {{visit_charge?}}
*റേറ്റ് ചാർട്ട്:* {{rate_chart_link?}}
*നിബന്ധനകൾ:* {{terms_link?}}`,
      hi: `नमस्ते {{customer_name}}, आपकी {{brand}} बुकिंग कन्फ़र्म हो गई है ✅

*सेवा:* {{service_name}}
*जाँच विज़िट:* {{service_date}}, {{service_time}}
*पता:* {{address}}
*बुकिंग आईडी:* {{booking_ref}}

इस सेवा की कीमत *कोटेशन के आधार पर* तय होती है:
1️⃣ हमारे एक्सपर्ट आपके यहाँ आकर काम की जाँच करेंगे
2️⃣ आपको यहीं WhatsApp पर पूरा कोटेशन मिलेगा
3️⃣ आपकी मंज़ूरी के बाद ही काम शुरू होगा

*जाँच / विज़िट चार्ज:* {{visit_charge?}}
*रेट चार्ट:* {{rate_chart_link?}}
*नियम और शर्तें:* {{terms_link?}}`,
    },
  }),
  customer('details_needed', {
    stage: 'booking',
    title: 'Need more details',
    description: 'Ask for photos, a model number, a landmark or a location pin.',
    statuses: ['pending', 'confirmed'],
    weight: -10,
    inputs: [input('details_needed', 'What do you need?', 'a photo of the appliance and its model number')],
    body: {
      en: `Hi {{customer_name}}, to get your {{service_name}} booking ({{booking_ref}}) right, could you please share {{details_needed}}?

You can reply here with text, photos or your location pin 📍`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{service_name}} ബുക്കിംഗ് ({{booking_ref}}) കൃത്യമാക്കാൻ ദയവായി {{details_needed}} അയച്ചുതരാമോ?

ടെക്സ്റ്റ്, ഫോട്ടോ അല്ലെങ്കിൽ ലൊക്കേഷൻ പിൻ ഇവിടെ മറുപടിയായി അയക്കാം 📍`,
      hi: `नमस्ते {{customer_name}}, आपकी {{service_name}} बुकिंग ({{booking_ref}}) सही से तैयार करने के लिए कृपया {{details_needed}} भेजें।

आप यहीं टेक्स्ट, फ़ोटो या अपनी लोकेशन पिन भेज सकते हैं 📍`,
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
      en: `Hi {{customer_name}}, sorry — the {{service_time}} slot on {{service_date}} for {{service_name}} is fully booked.

We can send an expert at:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

Reply 1 or 2 to confirm, or suggest a time that suits you.`,
      ml: `നമസ്കാരം {{customer_name}}, ക്ഷമിക്കണം — {{service_date}} ന് {{service_time}} ന്റെ {{service_name}} സ്ലോട്ട് ഇതിനകം നിറഞ്ഞു.

ഈ സമയങ്ങളിൽ എക്സ്പെർട്ടിനെ അയക്കാം:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

സ്ഥിരീകരിക്കാൻ 1 അല്ലെങ്കിൽ 2 എന്ന് മറുപടി നൽകൂ, അല്ലെങ്കിൽ നിങ്ങൾക്ക് സൗകര്യമുള്ള സമയം പറയൂ.`,
      hi: `नमस्ते {{customer_name}}, माफ़ कीजिए — {{service_date}} को {{service_time}} का {{service_name}} स्लॉट पूरा भर चुका है।

हम इन समयों पर एक्सपर्ट भेज सकते हैं:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

कन्फ़र्म करने के लिए 1 या 2 लिखकर जवाब दें, या अपनी सुविधा का समय बताएं।`,
    },
  }),
  customer('finding_partner', {
    stage: 'booking',
    title: 'Arranging your expert',
    description: 'Reassure the customer while a partner is being found.',
    statuses: ['pending', 'confirmed'],
    timing: 'unassigned',
    body: {
      en: `Hi {{customer_name}}, we're arranging the best available service expert for your {{service_name}} on {{service_date}} ({{booking_ref}}).

You'll get their name and number as soon as they're confirmed. Thanks for your patience 🙏`,
      ml: `നമസ്കാരം {{customer_name}}, {{service_date}} ലെ നിങ്ങളുടെ {{service_name}} ({{booking_ref}}) നായി ലഭ്യമായ ഏറ്റവും മികച്ച സർവീസ് എക്സ്പെർട്ടിനെ ഞങ്ങൾ ഏർപ്പാടാക്കുകയാണ്.

സ്ഥിരീകരിച്ചാലുടൻ അവരുടെ പേരും നമ്പറും അയക്കും. ക്ഷമയ്ക്ക് നന്ദി 🙏`,
      hi: `नमस्ते {{customer_name}}, {{service_date}} को आपकी {{service_name}} ({{booking_ref}}) के लिए हम सबसे अच्छे उपलब्ध सर्विस एक्सपर्ट की व्यवस्था कर रहे हैं।

कन्फ़र्म होते ही हम उनका नाम और नंबर भेज देंगे। धैर्य के लिए धन्यवाद 🙏`,
    },
  }),
  customer('partner_assigned', {
    stage: 'assignment',
    title: 'Expert assigned',
    description: "Share the assigned expert's name and phone.",
    statuses: ['pending', 'confirmed', 'rescheduled'],
    requiresPartner: true,
    weight: 15,
    body: {
      en: `Hi {{customer_name}}, your service expert is confirmed 👷

*Expert:* {{partner_name}}
*Phone:* {{partner_phone}}
*Visit:* {{service_date}}, {{service_time}}
*Booking ID:* {{booking_ref}}

{{partner_name}} is background-verified and will call you before arriving. Please check for the {{brand}} ID card on arrival.`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ സർവീസ് എക്സ്പെർട്ടിനെ സ്ഥിരീകരിച്ചു 👷

*എക്സ്പെർട്ട്:* {{partner_name}}
*ഫോൺ:* {{partner_phone}}
*സന്ദർശനം:* {{service_date}}, {{service_time}}
*ബുക്കിംഗ് ഐഡി:* {{booking_ref}}

{{partner_name}} പശ്ചാത്തല പരിശോധന പൂർത്തിയാക്കിയ എക്സ്പെർട്ടാണ്; എത്തുന്നതിന് മുമ്പ് നിങ്ങളെ വിളിക്കും. എത്തുമ്പോൾ {{brand}} ഐഡി കാർഡ് ഉറപ്പാക്കുക.`,
      hi: `नमस्ते {{customer_name}}, आपके सर्विस एक्सपर्ट कन्फ़र्म हो गए हैं 👷

*एक्सपर्ट:* {{partner_name}}
*फ़ोन:* {{partner_phone}}
*विज़िट:* {{service_date}}, {{service_time}}
*बुकिंग आईडी:* {{booking_ref}}

{{partner_name}} का बैकग्राउंड वेरिफ़िकेशन हो चुका है और वे आने से पहले आपको कॉल करेंगे। पहुँचने पर कृपया उनका {{brand}} आईडी कार्ड ज़रूर देखें।`,
    },
  }),
  customer('partner_changed', {
    stage: 'assignment',
    title: 'Expert changed',
    description: 'Tell the customer a different expert will handle the visit.',
    statuses: ['pending', 'confirmed', 'rescheduled'],
    requiresPartner: true,
    weight: -15,
    body: {
      en: `Hi {{customer_name}}, a quick update on booking {{booking_ref}}: your visit will now be handled by *{{partner_name}}* ({{partner_phone}}).

Your slot stays the same — {{service_date}}, {{service_time}}. Sorry for any inconvenience.`,
      ml: `നമസ്കാരം {{customer_name}}, ബുക്കിംഗ് {{booking_ref}} സംബന്ധിച്ച ഒരു അപ്ഡേറ്റ്: ഇനി നിങ്ങളുടെ സന്ദർശനം *{{partner_name}}* ({{partner_phone}}) ആണ് കൈകാര്യം ചെയ്യുക.

നിങ്ങളുടെ സമയം മാറ്റമില്ല — {{service_date}}, {{service_time}}. ബുദ്ധിമുട്ടിന് ക്ഷമിക്കണം.`,
      hi: `नमस्ते {{customer_name}}, बुकिंग {{booking_ref}} पर एक अपडेट: अब आपकी विज़िट *{{partner_name}}* ({{partner_phone}}) करेंगे।

आपका समय वही रहेगा — {{service_date}}, {{service_time}}। असुविधा के लिए खेद है।`,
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
      en: `Reminder ⏰ Hi {{customer_name}}, your {{service_name}} visit is on {{service_date}} at {{service_time}}.

*Expert:* {{partner_name}} ({{partner_phone}})
*Address:* {{address}}

Please make sure someone is available at home. Need to reschedule? It's free up to 30 minutes before the visit — just reply here.`,
      ml: `ഓർമ്മപ്പെടുത്തൽ ⏰ നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{service_name}} സന്ദർശനം {{service_date}}, {{service_time}} ന് ആണ്.

*എക്സ്പെർട്ട്:* {{partner_name}} ({{partner_phone}})
*വിലാസം:* {{address}}

ആ സമയത്ത് വീട്ടിൽ ആരെങ്കിലും ഉണ്ടെന്ന് ഉറപ്പാക്കുക. സമയം മാറ്റണോ? സന്ദർശനത്തിന് 30 മിനിറ്റ് മുമ്പ് വരെ സൗജന്യമായി മാറ്റാം — ഇവിടെ മറുപടി നൽകിയാൽ മതി.`,
      hi: `रिमाइंडर ⏰ नमस्ते {{customer_name}}, आपकी {{service_name}} विज़िट {{service_date}}, {{service_time}} पर है।

*एक्सपर्ट:* {{partner_name}} ({{partner_phone}})
*पता:* {{address}}

कृपया सुनिश्चित करें कि उस समय घर पर कोई मौजूद हो। समय बदलना है? विज़िट से 30 मिनट पहले तक यह मुफ़्त है — बस यहाँ जवाब दें।`,
    },
  }),
  customer('partner_on_the_way', {
    stage: 'visit',
    title: 'Expert on the way',
    description: 'Send when the expert has left for the job.',
    statuses: ['confirmed', 'rescheduled'],
    requiresPartner: true,
    timing: 'imminent',
    inputs: [input('eta', 'Expected arrival', 'in 20 minutes / 11:30 am')],
    body: {
      en: `Hi {{customer_name}}, {{partner_name}} is on the way for your {{service_name}} 🚗

*Expected arrival:* {{eta}}
*Expert's phone:* {{partner_phone}}

Booking ID: {{booking_ref}}`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{service_name}} നായി {{partner_name}} പുറപ്പെട്ടു 🚗

*എത്തുന്ന സമയം (ഏകദേശം):* {{eta}}
*എക്സ്പെർട്ടിന്റെ ഫോൺ:* {{partner_phone}}

ബുക്കിംഗ് ഐഡി: {{booking_ref}}`,
      hi: `नमस्ते {{customer_name}}, {{partner_name}} आपकी {{service_name}} के लिए रास्ते में हैं 🚗

*पहुँचने का अनुमानित समय:* {{eta}}
*एक्सपर्ट का फ़ोन:* {{partner_phone}}

बुकिंग आईडी: {{booking_ref}}`,
    },
  }),
  customer('partner_running_late', {
    stage: 'visit',
    title: 'Expert running late',
    description: 'Apologise for a delay and share the new arrival time.',
    statuses: ['confirmed', 'rescheduled'],
    requiresPartner: true,
    timing: 'overdue',
    inputs: [input('new_eta', 'New expected arrival', '11:45 am')],
    body: {
      en: `Hi {{customer_name}}, sorry — {{partner_name}} is running late for your {{service_name}} visit.

*New expected arrival:* {{new_eta}}

If this doesn't work for you, reply here and we'll reschedule or arrange another expert. If the delay is more than 30 minutes, you can cancel without any charge.`,
      ml: `നമസ്കാരം {{customer_name}}, ക്ഷമിക്കണം — നിങ്ങളുടെ {{service_name}} സന്ദർശനത്തിന് {{partner_name}} അൽപം വൈകും.

*പുതിയ എത്തുന്ന സമയം (ഏകദേശം):* {{new_eta}}

ഈ സമയം സൗകര്യമല്ലെങ്കിൽ ഇവിടെ മറുപടി നൽകൂ; സമയം മാറ്റുകയോ മറ്റൊരു എക്സ്പെർട്ടിനെ ഏർപ്പാടാക്കുകയോ ചെയ്യാം. 30 മിനിറ്റിൽ കൂടുതൽ വൈകിയാൽ ചാർജ് ഇല്ലാതെ റദ്ദാക്കാം.`,
      hi: `नमस्ते {{customer_name}}, माफ़ कीजिए — आपकी {{service_name}} विज़िट के लिए {{partner_name}} को थोड़ी देर हो रही है।

*नया अनुमानित समय:* {{new_eta}}

अगर यह समय ठीक नहीं है तो यहाँ जवाब दें, हम समय बदल देंगे या दूसरा एक्सपर्ट भेज देंगे। 30 मिनट से ज़्यादा देरी होने पर आप बिना किसी चार्ज के कैंसल कर सकते हैं।`,
    },
  }),
  customer('customer_unreachable', {
    stage: 'visit',
    title: "Couldn't reach you",
    description: 'The customer did not answer the call.',
    statuses: ['pending', 'confirmed', 'rescheduled'],
    weight: -15,
    body: {
      en: `Hi {{customer_name}}, we tried calling you about your {{service_name}} booking ({{booking_ref}}) on {{service_date}} but couldn't reach you.

Please reply here or call {{support_phone}} so your expert can reach you on time.`,
      ml: `നമസ്കാരം {{customer_name}}, {{service_date}} ലെ നിങ്ങളുടെ {{service_name}} ബുക്കിംഗിനെ ({{booking_ref}}) കുറിച്ച് സംസാരിക്കാൻ ഞങ്ങൾ വിളിച്ചിരുന്നു, പക്ഷേ ലഭിച്ചില്ല.

എക്സ്പെർട്ടിന് കൃത്യസമയത്ത് നിങ്ങളെ ബന്ധപ്പെടാൻ ദയവായി ഇവിടെ മറുപടി നൽകുകയോ {{support_phone}} ൽ വിളിക്കുകയോ ചെയ്യുക.`,
      hi: `नमस्ते {{customer_name}}, हमने {{service_date}} की आपकी {{service_name}} बुकिंग ({{booking_ref}}) के बारे में आपको कॉल किया, लेकिन बात नहीं हो पाई।

कृपया यहाँ जवाब दें या {{support_phone}} पर कॉल करें, ताकि एक्सपर्ट समय पर आपसे संपर्क कर सकें।`,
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
      en: `Hi {{customer_name}}, here is your quotation for {{service_name}} 📝
*Booking ID:* {{booking_ref}} · *Quote v{{quotation_version}}*

{{quotation_items}}

*Total:* {{quotation_total}}
*Valid till:* {{quotation_valid_until}}
*Full quotation:* {{quotation_link?}}

Spare parts are billed at actual market rates; if anything changes, we'll ask you again before going ahead.
Reply *YES* to approve, *NO* to decline, or *CALL* to talk to us.`,
      ml: `നമസ്കാരം {{customer_name}}, {{service_name}} നുള്ള നിങ്ങളുടെ ക്വട്ടേഷൻ ഇതാ 📝
*ബുക്കിംഗ് ഐഡി:* {{booking_ref}} · *ക്വട്ടേഷൻ v{{quotation_version}}*

{{quotation_items}}

*ആകെ തുക:* {{quotation_total}}
*സാധുത:* {{quotation_valid_until}} വരെ
*പൂർണ്ണ ക്വട്ടേഷൻ:* {{quotation_link?}}

സ്പെയർ പാർട്സിന് യഥാർത്ഥ വിപണി നിരക്കാണ് ഈടാക്കുക; എന്തെങ്കിലും മാറ്റമുണ്ടെങ്കിൽ തുടരുന്നതിന് മുമ്പ് വീണ്ടും നിങ്ങളുടെ അനുമതി ചോദിക്കും.
അംഗീകരിക്കാൻ *YES*, വേണ്ടെങ്കിൽ *NO*, സംസാരിക്കാൻ *CALL* എന്ന് മറുപടി നൽകൂ.`,
      hi: `नमस्ते {{customer_name}}, {{service_name}} के लिए आपका कोटेशन यह है 📝
*बुकिंग आईडी:* {{booking_ref}} · *कोटेशन v{{quotation_version}}*

{{quotation_items}}

*कुल राशि:* {{quotation_total}}
*मान्य:* {{quotation_valid_until}} तक
*पूरा कोटेशन:* {{quotation_link?}}

स्पेयर पार्ट्स का बिल असली बाज़ार दर पर बनेगा; कुछ भी बदलने पर हम आगे बढ़ने से पहले आपसे दोबारा पूछेंगे।
मंज़ूरी के लिए *YES*, मना करने के लिए *NO*, या बात करने के लिए *CALL* लिखकर जवाब दें।`,
    },
  }),
  customer('quotation_reminder', {
    stage: 'quotation',
    title: 'Quotation reminder',
    description: 'Follow up on a quotation the customer has not answered.',
    statuses: ACTIVE,
    quotationStatuses: ['sent', 'expired'],
    body: {
      en: `Hi {{customer_name}}, just checking — have you had a chance to review the quotation of {{quotation_total}} for your {{service_name}} (booking {{booking_ref}})?

It's valid till {{quotation_valid_until}}. Reply *YES* to go ahead, *NO* to skip, or *CALL* and we'll explain anything that's unclear.`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{service_name}} (ബുക്കിംഗ് {{booking_ref}}) നുള്ള {{quotation_total}} ന്റെ ക്വട്ടേഷൻ പരിശോധിക്കാൻ സാധിച്ചോ?

ഇത് {{quotation_valid_until}} വരെ സാധുവാണ്. തുടരാൻ *YES*, വേണ്ടെങ്കിൽ *NO*, എന്തെങ്കിലും സംശയമുണ്ടെങ്കിൽ *CALL* എന്ന് മറുപടി നൽകൂ.`,
      hi: `नमस्ते {{customer_name}}, क्या आपने अपनी {{service_name}} (बुकिंग {{booking_ref}}) के लिए {{quotation_total}} का कोटेशन देख लिया?

यह {{quotation_valid_until}} तक मान्य है। आगे बढ़ने के लिए *YES*, नहीं चाहिए तो *NO*, या कुछ समझना हो तो *CALL* लिखकर जवाब दें।`,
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
    inputs: [input('change_reason', 'What changed?', 'the expert found a second leak in the bathroom', { type: 'textarea' })],
    body: {
      en: `Hi {{customer_name}}, we've revised the quotation for booking {{booking_ref}}: {{change_reason}}

{{quotation_items}}

*New total:* {{quotation_total}}
*Previous total:* {{previous_quotation_total?}}
*Valid till:* {{quotation_valid_until}}
*Full quotation:* {{quotation_link?}}

Nothing extra is charged without your approval. Reply *YES* to approve or *NO* to decline.`,
      ml: `നമസ്കാരം {{customer_name}}, ബുക്കിംഗ് {{booking_ref}} ന്റെ ക്വട്ടേഷൻ പുതുക്കി: {{change_reason}}

{{quotation_items}}

*പുതിയ ആകെ തുക:* {{quotation_total}}
*മുമ്പത്തെ തുക:* {{previous_quotation_total?}}
*സാധുത:* {{quotation_valid_until}} വരെ
*പൂർണ്ണ ക്വട്ടേഷൻ:* {{quotation_link?}}

നിങ്ങളുടെ അനുമതിയില്ലാതെ അധിക തുക ഈടാക്കില്ല. അംഗീകരിക്കാൻ *YES*, വേണ്ടെങ്കിൽ *NO* എന്ന് മറുപടി നൽകൂ.`,
      hi: `नमस्ते {{customer_name}}, बुकिंग {{booking_ref}} का कोटेशन बदला गया है: {{change_reason}}

{{quotation_items}}

*नई कुल राशि:* {{quotation_total}}
*पिछली राशि:* {{previous_quotation_total?}}
*मान्य:* {{quotation_valid_until}} तक
*पूरा कोटेशन:* {{quotation_link?}}

आपकी मंज़ूरी के बिना कोई अतिरिक्त चार्ज नहीं लिया जाएगा। मंज़ूरी के लिए *YES* या मना करने के लिए *NO* लिखें।`,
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
      optional('advance_amount', 'Advance to pay', '₹1,000'),
    ],
    body: {
      en: `Thank you, {{customer_name}}! Your quotation of {{quotation_total}} for {{service_name}} (booking {{booking_ref}}) is approved ✅

*Work scheduled:* {{work_schedule?}}
*Advance to pay:* {{advance_amount?}}

{{partner_name|Our expert}} will start as planned, and we'll keep you updated at every step.`,
      ml: `നന്ദി {{customer_name}}! {{service_name}} (ബുക്കിംഗ് {{booking_ref}}) നുള്ള {{quotation_total}} ന്റെ ക്വട്ടേഷൻ അംഗീകരിച്ചു ✅

*ജോലി നിശ്ചയിച്ച സമയം:* {{work_schedule?}}
*അടയ്ക്കേണ്ട അഡ്വാൻസ്:* {{advance_amount?}}

{{partner_name|ഞങ്ങളുടെ എക്സ്പെർട്ട്}} നിശ്ചയിച്ചതുപോലെ ജോലി തുടങ്ങും; ഓരോ ഘട്ടത്തിലും ഞങ്ങൾ നിങ്ങളെ അറിയിക്കും.`,
      hi: `धन्यवाद {{customer_name}}! {{service_name}} (बुकिंग {{booking_ref}}) के लिए {{quotation_total}} का आपका कोटेशन मंज़ूर हो गया है ✅

*काम का समय:* {{work_schedule?}}
*एडवांस राशि:* {{advance_amount?}}

{{partner_name|हमारे एक्सपर्ट}} तय समय पर काम शुरू करेंगे, और हम हर कदम पर आपको अपडेट देते रहेंगे।`,
    },
  }),
  customer('quotation_declined', {
    stage: 'quotation',
    title: 'Quotation declined',
    description: 'Confirm no work will be done and what is payable.',
    statuses: ALL_STATUSES,
    quotationStatuses: ['declined'],
    body: {
      en: `Hi {{customer_name}}, we've noted that you don't want to go ahead with the quotation for booking {{booking_ref}}. No work will be done.

*Inspection / visit charge payable:* {{visit_charge?}}

If you change your mind or would like a revised quote, just reply here — we're happy to help.`,
      ml: `നമസ്കാരം {{customer_name}}, ബുക്കിംഗ് {{booking_ref}} ന്റെ ക്വട്ടേഷനുമായി മുന്നോട്ട് പോകേണ്ടെന്ന് നിങ്ങൾ അറിയിച്ചത് രേഖപ്പെടുത്തി. ജോലി ഒന്നും ചെയ്യില്ല.

*അടയ്ക്കേണ്ട പരിശോധന / വിസിറ്റ് ചാർജ്:* {{visit_charge?}}

മനസ്സ് മാറിയാലോ പുതുക്കിയ ക്വട്ടേഷൻ വേണമെങ്കിലോ ഇവിടെ മറുപടി നൽകൂ — സഹായിക്കാൻ ഞങ്ങൾ സന്തോഷത്തോടെ തയ്യാർ.`,
      hi: `नमस्ते {{customer_name}}, हमने नोट कर लिया है कि आप बुकिंग {{booking_ref}} के कोटेशन के साथ आगे नहीं बढ़ना चाहते। कोई काम नहीं किया जाएगा।

*देय जाँच / विज़िट चार्ज:* {{visit_charge?}}

अगर आपका मन बदले या आप नया कोटेशन चाहें, तो बस यहाँ जवाब दें — हम खुशी से मदद करेंगे।`,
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
      en: `Hi {{customer_name}}, thanks for approving. The spare parts for your {{service_name}} ({{booking_ref}}) have been ordered 📦

Expected next visit: {{expected_date}}. We'll confirm the exact time before {{partner_name|our expert}} comes back.`,
      ml: `നമസ്കാരം {{customer_name}}, അംഗീകരിച്ചതിന് നന്ദി. നിങ്ങളുടെ {{service_name}} ({{booking_ref}}) നുള്ള സ്പെയർ പാർട്സ് ഓർഡർ ചെയ്തു 📦

അടുത്ത സന്ദർശനം പ്രതീക്ഷിക്കുന്നത്: {{expected_date}}. {{partner_name|ഞങ്ങളുടെ എക്സ്പെർട്ട്}} തിരികെ വരുന്നതിന് മുമ്പ് കൃത്യ സമയം അറിയിക്കും.`,
      hi: `नमस्ते {{customer_name}}, मंज़ूरी देने के लिए धन्यवाद। आपकी {{service_name}} ({{booking_ref}}) के स्पेयर पार्ट्स ऑर्डर कर दिए गए हैं 📦

अगली विज़िट की संभावित तारीख: {{expected_date}}। {{partner_name|हमारे एक्सपर्ट}} के दोबारा आने से पहले हम सही समय बता देंगे।`,
    },
  }),
  customer('job_completed_payment', {
    stage: 'completion',
    title: 'Job completed – payment due',
    description: 'Confirm completion and share the amount and payment link.',
    statuses: ['completed'],
    weight: 10,
    inputs: [
      input('amount_due', 'Amount due', '₹1,499', { prefill: 'quotation_total', prefillFallback: 'price' }),
      optional('payment_link', 'Payment link', 'https://pay.joboy.in/…'),
    ],
    body: {
      en: `Hi {{customer_name}}, your {{service_name}} is complete ✅ (booking {{booking_ref}})

*Amount due:* {{amount_due}}
*Pay online:* {{payment_link?}}

You can also pay by UPI or card in the {{brand}} app. Your invoice will be in the app's Order History and in your email.`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{service_name}} പൂർത്തിയായി ✅ (ബുക്കിംഗ് {{booking_ref}})

*അടയ്ക്കേണ്ട തുക:* {{amount_due}}
*ഓൺലൈനായി അടയ്ക്കാൻ:* {{payment_link?}}

{{brand}} ആപ്പിൽ UPI അല്ലെങ്കിൽ കാർഡ് വഴിയും അടയ്ക്കാം. ഇൻവോയ്സ് ആപ്പിലെ Order History യിലും നിങ്ങളുടെ ഇമെയിലിലും ലഭിക്കും.`,
      hi: `नमस्ते {{customer_name}}, आपकी {{service_name}} पूरी हो गई है ✅ (बुकिंग {{booking_ref}})

*देय राशि:* {{amount_due}}
*ऑनलाइन भुगतान:* {{payment_link?}}

आप {{brand}} ऐप में UPI या कार्ड से भी भुगतान कर सकते हैं। आपका इनवॉइस ऐप की Order History और आपके ईमेल में मिलेगा।`,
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
      en: `Hi {{customer_name}}, a gentle reminder that {{amount_due}} is pending for your {{service_name}} on {{service_date}} (booking {{booking_ref}}).

*Pay here:* {{payment_link?}}

Already paid? Please ignore this, or reply with the transaction reference and we'll update it.`,
      ml: `നമസ്കാരം {{customer_name}}, {{service_date}} ലെ നിങ്ങളുടെ {{service_name}} (ബുക്കിംഗ് {{booking_ref}}) നുള്ള {{amount_due}} ഇനിയും അടയ്ക്കാനുണ്ടെന്ന് ഓർമ്മിപ്പിക്കുന്നു.

*ഇവിടെ അടയ്ക്കാം:* {{payment_link?}}

ഇതിനകം അടച്ചെങ്കിൽ ഈ സന്ദേശം അവഗണിക്കുക, അല്ലെങ്കിൽ ട്രാൻസാക്ഷൻ റഫറൻസ് മറുപടിയായി അയക്കൂ; ഞങ്ങൾ അപ്ഡേറ്റ് ചെയ്യാം.`,
      hi: `नमस्ते {{customer_name}}, याद दिला दें कि {{service_date}} की आपकी {{service_name}} (बुकिंग {{booking_ref}}) के {{amount_due}} अभी बाकी हैं।

*यहाँ भुगतान करें:* {{payment_link?}}

अगर भुगतान हो चुका है तो इस संदेश को नज़रअंदाज़ करें, या ट्रांज़ैक्शन रेफ़रेंस भेजें, हम अपडेट कर देंगे।`,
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
      en: `Thank you, {{customer_name}}! We've received {{amount_paid}} for booking {{booking_ref}} 🙏

Your service is covered by {{brand}}'s {{warranty_days}}-day workmanship warranty. Keep your job card or invoice, and reply here if the same issue comes back.`,
      ml: `നന്ദി {{customer_name}}! ബുക്കിംഗ് {{booking_ref}} നുള്ള {{amount_paid}} ലഭിച്ചു 🙏

നിങ്ങളുടെ സേവനത്തിന് {{brand}} ന്റെ {{warranty_days}} ദിവസത്തെ വർക്ക്മാൻഷിപ്പ് വാറന്റി ഉണ്ട്. ജോബ് കാർഡ് അല്ലെങ്കിൽ ഇൻവോയ്സ് സൂക്ഷിക്കുക; അതേ പ്രശ്നം വീണ്ടും വന്നാൽ ഇവിടെ മറുപടി നൽകൂ.`,
      hi: `धन्यवाद {{customer_name}}! बुकिंग {{booking_ref}} के लिए हमें {{amount_paid}} मिल गए हैं 🙏

आपकी सेवा पर {{brand}} की {{warranty_days}} दिन की वर्कमैनशिप वारंटी है। अपना जॉब कार्ड या इनवॉइस संभालकर रखें, और वही समस्या दोबारा आए तो यहाँ जवाब दें।`,
    },
  }),
  customer('feedback_request', {
    stage: 'completion',
    title: 'Feedback request',
    description: 'Ask the customer to rate the service from 1 to 5.',
    statuses: ['completed'],
    body: {
      en: `Hi {{customer_name}}, how was your {{service_name}} experience (booking {{booking_ref}})?

Please rate us from 1 to 5 ⭐ by replying with a number. Your feedback helps us keep {{brand}} reliable for everyone.`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{service_name}} അനുഭവം (ബുക്കിംഗ് {{booking_ref}}) എങ്ങനെയുണ്ടായിരുന്നു?

1 മുതൽ 5 വരെയുള്ള ഒരു നമ്പർ മറുപടിയായി അയച്ച് റേറ്റ് ചെയ്യൂ ⭐ നിങ്ങളുടെ അഭിപ്രായം {{brand}} എല്ലാവർക്കും വിശ്വസനീയമാക്കാൻ സഹായിക്കും.`,
      hi: `नमस्ते {{customer_name}}, आपकी {{service_name}} (बुकिंग {{booking_ref}}) का अनुभव कैसा रहा?

कृपया 1 से 5 तक कोई नंबर लिखकर हमें रेटिंग दें ⭐ आपकी राय से हम {{brand}} को सबके लिए भरोसेमंद बनाए रखते हैं।`,
    },
  }),
  customer('reschedule_confirmed', {
    stage: 'changes',
    title: 'Reschedule confirmed',
    description: 'Confirm the new date and time after rescheduling.',
    statuses: ['rescheduled', 'confirmed'],
    weight: 10,
    body: {
      en: `Hi {{customer_name}}, your {{service_name}} booking ({{booking_ref}}) has been rescheduled 📅

*New date:* {{service_date}}
*New time:* {{service_time}}

We'll remind you before the visit. Reply here if you need any other change.`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{service_name}} ബുക്കിംഗ് ({{booking_ref}}) പുതിയ സമയത്തേക്ക് മാറ്റി 📅

*പുതിയ തീയതി:* {{service_date}}
*പുതിയ സമയം:* {{service_time}}

സന്ദർശനത്തിന് മുമ്പ് ഓർമ്മിപ്പിക്കും. മറ്റെന്തെങ്കിലും മാറ്റം വേണമെങ്കിൽ ഇവിടെ മറുപടി നൽകൂ.`,
      hi: `नमस्ते {{customer_name}}, आपकी {{service_name}} बुकिंग ({{booking_ref}}) का समय बदल दिया गया है 📅

*नई तारीख:* {{service_date}}
*नया समय:* {{service_time}}

विज़िट से पहले हम आपको याद दिलाएंगे। कोई और बदलाव चाहिए तो यहाँ जवाब दें।`,
    },
  }),
  customer('reschedule_needed', {
    stage: 'changes',
    title: 'We need to reschedule',
    description: 'Joboy has to move the visit; offer two other times.',
    statuses: ['pending', 'confirmed', 'rescheduled'],
    weight: -15,
    inputs: [input('reason', 'Reason', 'the expert is unwell'), ...SLOT_INPUTS],
    body: {
      en: `Hi {{customer_name}}, we're sorry — we need to move your {{service_name}} visit on {{service_date}} ({{booking_ref}}) because {{reason}}.

Available slots:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

Reply 1 or 2, or suggest a time that suits you. Sorry for the inconvenience.`,
      ml: `നമസ്കാരം {{customer_name}}, ക്ഷമിക്കണം — {{reason}} കാരണം {{service_date}} ലെ നിങ്ങളുടെ {{service_name}} സന്ദർശനം ({{booking_ref}}) മാറ്റേണ്ടി വന്നിരിക്കുന്നു.

ലഭ്യമായ സമയങ്ങൾ:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

1 അല്ലെങ്കിൽ 2 എന്ന് മറുപടി നൽകൂ, അല്ലെങ്കിൽ സൗകര്യമുള്ള സമയം പറയൂ. ബുദ്ധിമുട്ടിന് ക്ഷമിക്കണം.`,
      hi: `नमस्ते {{customer_name}}, माफ़ कीजिए — {{reason}} की वजह से हमें {{service_date}} की आपकी {{service_name}} विज़िट ({{booking_ref}}) का समय बदलना होगा।

उपलब्ध समय:
1️⃣ {{alt_slot_1}}
2️⃣ {{alt_slot_2}}

1 या 2 लिखकर जवाब दें, या अपनी सुविधा का समय बताएं। असुविधा के लिए खेद है।`,
    },
  }),
  customer('cancellation_confirmed', {
    stage: 'changes',
    title: 'Cancellation confirmed',
    description: "Confirm a customer's cancellation and the refund rule.",
    statuses: ['cancelled'],
    weight: 10,
    body: {
      en: `Hi {{customer_name}}, your {{service_name}} booking ({{booking_ref}}) for {{service_date}} has been cancelled as requested.

If you paid online, any eligible refund will be credited to your {{brand}} wallet within 48 hours (excluding holidays). Whenever you need us again, just message here 👋`,
      ml: `നമസ്കാരം {{customer_name}}, {{service_date}} ലെ നിങ്ങളുടെ {{service_name}} ബുക്കിംഗ് ({{booking_ref}}) ആവശ്യപ്പെട്ടതുപോലെ റദ്ദാക്കി.

ഓൺലൈനായി പണം അടച്ചിട്ടുണ്ടെങ്കിൽ, അർഹമായ റീഫണ്ട് 48 മണിക്കൂറിനുള്ളിൽ (അവധി ദിവസങ്ങൾ ഒഴികെ) നിങ്ങളുടെ {{brand}} വാലറ്റിൽ ക്രെഡിറ്റ് ചെയ്യും. വീണ്ടും ആവശ്യമുള്ളപ്പോൾ ഇവിടെ സന്ദേശം അയച്ചാൽ മതി 👋`,
      hi: `नमस्ते {{customer_name}}, {{service_date}} की आपकी {{service_name}} बुकिंग ({{booking_ref}}) आपके अनुरोध पर कैंसल कर दी गई है।

अगर आपने ऑनलाइन भुगतान किया था, तो लागू रिफ़ंड 48 घंटे में (छुट्टियों को छोड़कर) आपके {{brand}} वॉलेट में आ जाएगा। जब भी ज़रूरत हो, बस यहाँ मैसेज करें 👋`,
    },
  }),
  customer('cancelled_by_us', {
    stage: 'changes',
    title: 'Cancelled by us',
    description: 'Joboy has to cancel (no partner available, overbooking).',
    statuses: ['cancelled'],
    inputs: [input('reason', 'Reason', 'no service expert is available in your area on that day')],
    body: {
      en: `Hi {{customer_name}}, we're really sorry — we have to cancel your {{service_name}} booking ({{booking_ref}}) on {{service_date}} because {{reason}}.

No cancellation charge applies. Reply *REBOOK* and we'll find you the next available slot right away.`,
      ml: `നമസ്കാരം {{customer_name}}, ഞങ്ങൾ ആത്മാർത്ഥമായി ക്ഷമ ചോദിക്കുന്നു — {{reason}} കാരണം {{service_date}} ലെ നിങ്ങളുടെ {{service_name}} ബുക്കിംഗ് ({{booking_ref}}) റദ്ദാക്കേണ്ടി വന്നിരിക്കുന്നു.

റദ്ദാക്കൽ ചാർജ് ഒന്നും ഈടാക്കില്ല. *REBOOK* എന്ന് മറുപടി നൽകിയാൽ അടുത്ത ലഭ്യമായ സമയം ഉടൻ കണ്ടെത്തിത്തരാം.`,
      hi: `नमस्ते {{customer_name}}, हमें बहुत खेद है — {{reason}} की वजह से हमें {{service_date}} की आपकी {{service_name}} बुकिंग ({{booking_ref}}) कैंसल करनी पड़ रही है।

कोई कैंसलेशन चार्ज नहीं लगेगा। *REBOOK* लिखकर जवाब दें, हम तुरंत अगला उपलब्ध समय ढूंढ देंगे।`,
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
      en: `Hi {{customer_name}}, your refund of {{refund_amount}} for booking {{booking_ref}} has been processed to your {{brand}} wallet 💰

It should reflect within 48 hours (excluding holidays). Questions? Write to {{support_email}} or call {{support_phone}}.`,
      ml: `നമസ്കാരം {{customer_name}}, ബുക്കിംഗ് {{booking_ref}} നുള്ള {{refund_amount}} റീഫണ്ട് നിങ്ങളുടെ {{brand}} വാലറ്റിലേക്ക് പ്രോസസ് ചെയ്തു 💰

48 മണിക്കൂറിനുള്ളിൽ (അവധി ദിവസങ്ങൾ ഒഴികെ) ഇത് കാണാം. സംശയങ്ങൾക്ക് {{support_email}} ലേക്ക് എഴുതുകയോ {{support_phone}} ൽ വിളിക്കുകയോ ചെയ്യുക.`,
      hi: `नमस्ते {{customer_name}}, बुकिंग {{booking_ref}} का {{refund_amount}} का रिफ़ंड आपके {{brand}} वॉलेट में प्रोसेस कर दिया गया है 💰

यह 48 घंटे में (छुट्टियों को छोड़कर) दिखने लगेगा। कोई सवाल हो तो {{support_email}} पर लिखें या {{support_phone}} पर कॉल करें।`,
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
      en: `Hi {{customer_name}}, we're sorry about the trouble with your {{service_name}} (booking {{booking_ref}}).

Your complaint is registered as *{{complaint_ref}}*. Our team will get back to you within 24 hours.`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{service_name}} (ബുക്കിംഗ് {{booking_ref}}) ലുണ്ടായ ബുദ്ധിമുട്ടിൽ ഞങ്ങൾ ഖേദിക്കുന്നു.

നിങ്ങളുടെ പരാതി *{{complaint_ref}}* എന്ന നമ്പറിൽ രജിസ്റ്റർ ചെയ്തു. 24 മണിക്കൂറിനുള്ളിൽ ഞങ്ങളുടെ ടീം ബന്ധപ്പെടും.`,
      hi: `नमस्ते {{customer_name}}, आपकी {{service_name}} (बुकिंग {{booking_ref}}) में हुई परेशानी के लिए हमें खेद है।

आपकी शिकायत *{{complaint_ref}}* नंबर से दर्ज कर ली गई है। हमारी टीम 24 घंटे के अंदर आपसे संपर्क करेगी।`,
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
      en: `Hi {{customer_name}}, we've scheduled a free warranty revisit for your {{service_name}} (booking {{booking_ref}}) 🔧

*Date:* {{revisit_date}}
*Time:* {{revisit_time}}
*Expert:* {{partner_name}}

Please keep your job card or invoice handy. The warranty covers the issue fixed in the original job.`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{service_name}} (ബുക്കിംഗ് {{booking_ref}}) നായി സൗജന്യ വാറന്റി റീവിസിറ്റ് നിശ്ചയിച്ചു 🔧

*തീയതി:* {{revisit_date}}
*സമയം:* {{revisit_time}}
*എക്സ്പെർട്ട്:* {{partner_name}}

ജോബ് കാർഡ് അല്ലെങ്കിൽ ഇൻവോയ്സ് കയ്യിൽ കരുതുക. ആദ്യ ജോലിയിൽ പരിഹരിച്ച പ്രശ്നത്തിനാണ് വാറന്റി ബാധകം.`,
      hi: `नमस्ते {{customer_name}}, आपकी {{service_name}} (बुकिंग {{booking_ref}}) के लिए मुफ़्त वारंटी विज़िट तय कर दी गई है 🔧

*तारीख:* {{revisit_date}}
*समय:* {{revisit_time}}
*एक्सपर्ट:* {{partner_name}}

कृपया अपना जॉब कार्ड या इनवॉइस तैयार रखें। वारंटी उसी समस्या पर लागू है जो पिछले काम में ठीक की गई थी।`,
    },
  }),
  customer('complaint_resolved', {
    stage: 'issues',
    title: 'Issue resolved',
    description: 'Check the customer is happy after a fix.',
    statuses: ['completed'],
    weight: -15,
    body: {
      en: `Hi {{customer_name}}, we've marked the issue on booking {{booking_ref}} as resolved.

Is everything working well now? Reply *YES* if you're happy, or tell us what's still wrong and we'll fix it.`,
      ml: `നമസ്കാരം {{customer_name}}, ബുക്കിംഗ് {{booking_ref}} ലെ പ്രശ്നം പരിഹരിച്ചതായി ഞങ്ങൾ രേഖപ്പെടുത്തി.

ഇപ്പോൾ എല്ലാം ശരിയായി പ്രവർത്തിക്കുന്നുണ്ടോ? തൃപ്തിയുണ്ടെങ്കിൽ *YES* എന്ന് മറുപടി നൽകൂ, അല്ലെങ്കിൽ ഇനിയും എന്താണ് പ്രശ്നമെന്ന് പറയൂ — ഞങ്ങൾ പരിഹരിക്കാം.`,
      hi: `नमस्ते {{customer_name}}, हमने बुकिंग {{booking_ref}} की समस्या को हल के रूप में दर्ज कर लिया है।

क्या अब सब ठीक चल रहा है? संतुष्ट हैं तो *YES* लिखें, या बताएं कि अभी भी क्या गड़बड़ है — हम उसे ठीक करेंगे।`,
    },
  }),
  customer('rate_chart', {
    stage: 'info',
    title: 'Rate chart',
    description: "Share the service's rates: a short summary plus the full chart link.",
    statuses: [],
    weight: -20,
    body: {
      en: `Hi {{customer_name}}, here are the rates for {{service_name}} 💰

{{rate_summary?}}

*Full rate chart:* {{rate_chart_link}}

A visit charge applies on the first visit. Spare parts are billed at actual market rates, and custom work is quoted before we start.`,
      ml: `നമസ്കാരം {{customer_name}}, {{service_name}} ന്റെ നിരക്കുകൾ ഇതാ 💰

{{rate_summary?}}

*പൂർണ്ണ റേറ്റ് ചാർട്ട്:* {{rate_chart_link}}

ആദ്യ സന്ദർശനത്തിന് വിസിറ്റ് ചാർജ് ബാധകമാണ്. സ്പെയർ പാർട്സിന് യഥാർത്ഥ വിപണി നിരക്ക് ഈടാക്കും; പ്രത്യേക ജോലികൾക്ക് തുടങ്ങുന്നതിന് മുമ്പ് ക്വട്ടേഷൻ നൽകും.`,
      hi: `नमस्ते {{customer_name}}, {{service_name}} के रेट ये हैं 💰

{{rate_summary?}}

*पूरा रेट चार्ट:* {{rate_chart_link}}

पहली विज़िट पर विज़िट चार्ज लगता है। स्पेयर पार्ट्स असली बाज़ार दर पर लगते हैं, और खास काम के लिए शुरू करने से पहले कोटेशन दिया जाता है।`,
    },
  }),
  customer('terms_and_conditions', {
    stage: 'info',
    title: 'Terms & conditions',
    description: 'Key booking terms with the full T&C and cancellation links.',
    statuses: [],
    weight: -20,
    body: {
      en: `Hi {{customer_name}}, here are the key terms for your {{brand}} booking {{booking_ref}} 📄

• A visit charge applies on the expert's first visit
• Extra work or spare parts only after your approval
• Free cancel / reschedule up to 30 minutes before your slot
• Workmanship warranty of 30–60 days depending on the service (keep your job card / invoice)
• Pay via the {{brand}} app, UPI or card; the invoice comes to your email
• Refunds for online payments go to your {{brand}} wallet within 48 hours

*Terms & conditions:* {{terms_link}}
*Cancellation policy:* {{cancellation_policy_link?}}`,
      ml: `നമസ്കാരം {{customer_name}}, നിങ്ങളുടെ {{brand}} ബുക്കിംഗ് {{booking_ref}} ന്റെ പ്രധാന നിബന്ധനകൾ 📄

• എക്സ്പെർട്ടിന്റെ ആദ്യ സന്ദർശനത്തിന് വിസിറ്റ് ചാർജ് ബാധകമാണ്
• അധിക ജോലിയും സ്പെയർ പാർട്സും നിങ്ങളുടെ അനുമതിക്ക് ശേഷം മാത്രം
• സ്ലോട്ടിന് 30 മിനിറ്റ് മുമ്പ് വരെ സൗജന്യമായി റദ്ദാക്കാം / സമയം മാറ്റാം
• സേവനമനുസരിച്ച് 30–60 ദിവസത്തെ വർക്ക്മാൻഷിപ്പ് വാറന്റി (ജോബ് കാർഡ് / ഇൻവോയ്സ് സൂക്ഷിക്കുക)
• {{brand}} ആപ്പ്, UPI അല്ലെങ്കിൽ കാർഡ് വഴി പണം അടയ്ക്കാം; ഇൻവോയ്സ് ഇമെയിലിൽ ലഭിക്കും
• ഓൺലൈൻ പേയ്മെന്റുകളുടെ റീഫണ്ട് 48 മണിക്കൂറിനുള്ളിൽ {{brand}} വാലറ്റിലേക്ക്

*നിബന്ധനകളും വ്യവസ്ഥകളും:* {{terms_link}}
*റദ്ദാക്കൽ നയം:* {{cancellation_policy_link?}}`,
      hi: `नमस्ते {{customer_name}}, आपकी {{brand}} बुकिंग {{booking_ref}} की मुख्य शर्तें 📄

• एक्सपर्ट की पहली विज़िट पर विज़िट चार्ज लगता है
• अतिरिक्त काम या स्पेयर पार्ट्स सिर्फ़ आपकी मंज़ूरी के बाद
• स्लॉट से 30 मिनट पहले तक मुफ़्त कैंसल / समय बदलाव
• सेवा के अनुसार 30–60 दिन की वर्कमैनशिप वारंटी (जॉब कार्ड / इनवॉइस संभालकर रखें)
• {{brand}} ऐप, UPI या कार्ड से भुगतान करें; इनवॉइस आपके ईमेल पर आएगा
• ऑनलाइन भुगतान का रिफ़ंड 48 घंटे में {{brand}} वॉलेट में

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
      en: `Hi {{partner_name}}, new {{brand}} job available 🛠️

*Service:* {{service_name}}
*Area:* {{area}}
*Date:* {{service_date}}, {{service_time}}
*Est. value:* {{price?}}
*Job ID:* {{booking_ref}}

Are you available? Reply *YES* to accept or *NO* to pass within {{reply_within}}. Customer details are shared once the job is confirmed to you.`,
      ml: `നമസ്കാരം {{partner_name}}, പുതിയ {{brand}} ജോലി ലഭ്യമാണ് 🛠️

*സേവനം:* {{service_name}}
*സ്ഥലം:* {{area}}
*തീയതി:* {{service_date}}, {{service_time}}
*ഏകദേശ തുക:* {{price?}}
*ജോബ് ഐഡി:* {{booking_ref}}

നിങ്ങൾ ലഭ്യമാണോ? {{reply_within}} നുള്ളിൽ സ്വീകരിക്കാൻ *YES*, ഒഴിവാക്കാൻ *NO* എന്ന് മറുപടി നൽകൂ. ജോലി നിങ്ങൾക്ക് സ്ഥിരീകരിച്ചതിന് ശേഷം കസ്റ്റമറുടെ വിവരങ്ങൾ അയക്കും.`,
      hi: `नमस्ते {{partner_name}}, {{brand}} का नया काम उपलब्ध है 🛠️

*सेवा:* {{service_name}}
*इलाका:* {{area}}
*तारीख:* {{service_date}}, {{service_time}}
*अनुमानित राशि:* {{price?}}
*जॉब आईडी:* {{booking_ref}}

क्या आप उपलब्ध हैं? {{reply_within}} के अंदर स्वीकार करने के लिए *YES* या छोड़ने के लिए *NO* लिखें। काम आपको कन्फ़र्म होने के बाद ग्राहक की जानकारी भेजी जाएगी।`,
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
      en: `🚨 Urgent {{brand}} job — {{partner_name}}, can you take this today?

*Service:* {{service_name}}
*Area:* {{area}}
*Needed by:* {{service_time}}, {{service_date}}
*Job ID:* {{booking_ref}}

Reply *YES* within {{reply_within}} if you can reach on time.`,
      ml: `🚨 അടിയന്തര {{brand}} ജോലി — {{partner_name}}, ഇന്ന് ഇത് ഏറ്റെടുക്കാമോ?

*സേവനം:* {{service_name}}
*സ്ഥലം:* {{area}}
*എത്തേണ്ട സമയം:* {{service_time}}, {{service_date}}
*ജോബ് ഐഡി:* {{booking_ref}}

സമയത്ത് എത്താൻ കഴിയുമെങ്കിൽ {{reply_within}} നുള്ളിൽ *YES* എന്ന് മറുപടി നൽകൂ.`,
      hi: `🚨 {{brand}} का अर्जेंट काम — {{partner_name}}, क्या आप आज यह ले सकते हैं?

*सेवा:* {{service_name}}
*इलाका:* {{area}}
*पहुँचना है:* {{service_time}}, {{service_date}}
*जॉब आईडी:* {{booking_ref}}

अगर आप समय पर पहुँच सकते हैं तो {{reply_within}} के अंदर *YES* लिखें।`,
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
      en: `Hi {{partner_name}}, this job is confirmed to you ✅

*Job ID:* {{booking_ref}}
*Service:* {{service_name}}
*Date & time:* {{service_date}}, {{service_time}}
*Customer:* {{customer_name}} – {{customer_phone}}
*Address:* {{address}}
*Location:* {{maps_link?}}
*Issue:* {{issue_notes?}}

Please call the customer before you leave, carry the required tools and materials, and wear your {{brand}} ID card. Update the job status in the {{brand}} partner app.`,
      ml: `നമസ്കാരം {{partner_name}}, ഈ ജോലി നിങ്ങൾക്ക് സ്ഥിരീകരിച്ചു ✅

*ജോബ് ഐഡി:* {{booking_ref}}
*സേവനം:* {{service_name}}
*തീയതിയും സമയവും:* {{service_date}}, {{service_time}}
*കസ്റ്റമർ:* {{customer_name}} – {{customer_phone}}
*വിലാസം:* {{address}}
*ലൊക്കേഷൻ:* {{maps_link?}}
*പ്രശ്നം:* {{issue_notes?}}

പുറപ്പെടുന്നതിന് മുമ്പ് കസ്റ്റമറെ വിളിക്കുക, ആവശ്യമായ ടൂളുകളും സാധനങ്ങളും കരുതുക, {{brand}} ഐഡി കാർഡ് ധരിക്കുക. ജോലിയുടെ സ്റ്റാറ്റസ് {{brand}} പാർട്ണർ ആപ്പിൽ അപ്ഡേറ്റ് ചെയ്യുക.`,
      hi: `नमस्ते {{partner_name}}, यह काम आपको कन्फ़र्म कर दिया गया है ✅

*जॉब आईडी:* {{booking_ref}}
*सेवा:* {{service_name}}
*तारीख और समय:* {{service_date}}, {{service_time}}
*ग्राहक:* {{customer_name}} – {{customer_phone}}
*पता:* {{address}}
*लोकेशन:* {{maps_link?}}
*समस्या:* {{issue_notes?}}

निकलने से पहले ग्राहक को कॉल करें, ज़रूरी टूल और सामान साथ रखें, और अपना {{brand}} आईडी कार्ड पहनें। काम का स्टेटस {{brand}} पार्टनर ऐप में अपडेट करें।`,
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
      en: `Hi {{partner_name}}, reminder: please confirm job {{booking_ref}} ({{service_name}}, {{area}}, {{service_date}} {{service_time}}).

If we don't hear from you within {{reply_within}}, we'll reassign it to another partner.`,
      ml: `നമസ്കാരം {{partner_name}}, ഓർമ്മപ്പെടുത്തൽ: ജോബ് {{booking_ref}} ({{service_name}}, {{area}}, {{service_date}} {{service_time}}) ദയവായി സ്ഥിരീകരിക്കുക.

{{reply_within}} നുള്ളിൽ മറുപടി ലഭിച്ചില്ലെങ്കിൽ ഇത് മറ്റൊരു പാർട്ണർക്ക് നൽകും.`,
      hi: `नमस्ते {{partner_name}}, रिमाइंडर: कृपया जॉब {{booking_ref}} ({{service_name}}, {{area}}, {{service_date}} {{service_time}}) कन्फ़र्म करें।

अगर {{reply_within}} में आपका जवाब नहीं आया, तो यह काम किसी दूसरे पार्टनर को दे दिया जाएगा।`,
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
      en: `Hi {{partner_name}}, thanks for responding to job {{booking_ref}} ({{service_name}}, {{area}}). It has now been assigned to another partner.

We'll send you the next job in your area soon 🙌`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} ({{service_name}}, {{area}}) നോട് പ്രതികരിച്ചതിന് നന്ദി. ഈ ജോലി ഇപ്പോൾ മറ്റൊരു പാർട്ണർക്ക് നൽകി.

നിങ്ങളുടെ പ്രദേശത്തെ അടുത്ത ജോലി ഉടൻ അയക്കാം 🙌`,
      hi: `नमस्ते {{partner_name}}, जॉब {{booking_ref}} ({{service_name}}, {{area}}) पर जवाब देने के लिए धन्यवाद। यह काम अब किसी दूसरे पार्टनर को दे दिया गया है।

आपके इलाके का अगला काम हम जल्द भेजेंगे 🙌`,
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
      en: `Hi {{partner_name}}, reminder for your {{brand}} job ⏰

*Job ID:* {{booking_ref}}
*Time:* {{service_date}}, {{service_time}}
*Customer:* {{customer_name}} – {{customer_phone}}
*Address:* {{address}}
*Location:* {{maps_link?}}

Please call the customer before leaving and reach on time.`,
      ml: `നമസ്കാരം {{partner_name}}, നിങ്ങളുടെ {{brand}} ജോലിയുടെ ഓർമ്മപ്പെടുത്തൽ ⏰

*ജോബ് ഐഡി:* {{booking_ref}}
*സമയം:* {{service_date}}, {{service_time}}
*കസ്റ്റമർ:* {{customer_name}} – {{customer_phone}}
*വിലാസം:* {{address}}
*ലൊക്കേഷൻ:* {{maps_link?}}

പുറപ്പെടുന്നതിന് മുമ്പ് കസ്റ്റമറെ വിളിച്ച് കൃത്യസമയത്ത് എത്തുക.`,
      hi: `नमस्ते {{partner_name}}, आपके {{brand}} काम का रिमाइंडर ⏰

*जॉब आईडी:* {{booking_ref}}
*समय:* {{service_date}}, {{service_time}}
*ग्राहक:* {{customer_name}} – {{customer_phone}}
*पता:* {{address}}
*लोकेशन:* {{maps_link?}}

कृपया निकलने से पहले ग्राहक को कॉल करें और समय पर पहुँचें।`,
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
      en: `Hi {{partner_name}}, can you share a quick update on job {{booking_ref}} ({{service_name}} at {{service_time}})?

Have you started or reached the customer? Please reply with your status and ETA.`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} ({{service_time}} ന്റെ {{service_name}}) ന്റെ ഒരു അപ്ഡേറ്റ് തരാമോ?

പുറപ്പെട്ടോ, കസ്റ്റമറുടെ അടുത്ത് എത്തിയോ? നിലവിലെ സ്റ്റാറ്റസും എത്തുന്ന സമയവും മറുപടിയായി അയക്കൂ.`,
      hi: `नमस्ते {{partner_name}}, क्या आप जॉब {{booking_ref}} ({{service_time}} की {{service_name}}) का जल्दी से अपडेट दे सकते हैं?

क्या आप निकल चुके हैं या ग्राहक के पास पहुँच गए हैं? कृपया अपना स्टेटस और पहुँचने का समय बताएं।`,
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
      en: `Hi {{partner_name}}, the customer {{customer_name}} is waiting for job {{booking_ref}} (scheduled {{service_time}}).

Please call them now on {{customer_phone}} and share your ETA with us. If you can't make it, tell us immediately so we can reassign.`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} നായി (നിശ്ചയിച്ച സമയം {{service_time}}) കസ്റ്റമർ {{customer_name}} കാത്തിരിക്കുകയാണ്.

ദയവായി ഇപ്പോൾ തന്നെ {{customer_phone}} ൽ അവരെ വിളിച്ച്, എത്തുന്ന സമയം ഞങ്ങളെയും അറിയിക്കുക. എത്താൻ കഴിയില്ലെങ്കിൽ ഉടൻ അറിയിക്കുക, മറ്റൊരാൾക്ക് നൽകാം.`,
      hi: `नमस्ते {{partner_name}}, ग्राहक {{customer_name}} जॉब {{booking_ref}} (तय समय {{service_time}}) के लिए इंतज़ार कर रहे हैं।

कृपया अभी {{customer_phone}} पर उन्हें कॉल करें और हमें भी पहुँचने का समय बताएं। अगर आप नहीं आ सकते, तो तुरंत बताएं ताकि हम किसी और को भेज सकें।`,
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
      en: `Hi {{partner_name}}, job {{booking_ref}} ({{service_name}}) has been rescheduled 📅

*New date:* {{service_date}}
*New time:* {{service_time}}
*Address:* {{address}}

Please reply *OK* to confirm you can attend.`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} ({{service_name}}) പുതിയ സമയത്തേക്ക് മാറ്റി 📅

*പുതിയ തീയതി:* {{service_date}}
*പുതിയ സമയം:* {{service_time}}
*വിലാസം:* {{address}}

എത്താൻ കഴിയുമെന്ന് സ്ഥിരീകരിക്കാൻ *OK* എന്ന് മറുപടി നൽകൂ.`,
      hi: `नमस्ते {{partner_name}}, जॉब {{booking_ref}} ({{service_name}}) का समय बदल दिया गया है 📅

*नई तारीख:* {{service_date}}
*नया समय:* {{service_time}}
*पता:* {{address}}

आप आ सकते हैं, यह कन्फ़र्म करने के लिए *OK* लिखें।`,
    },
  }),
  partner('job_cancelled', {
    stage: 'changes',
    title: 'Job cancelled',
    description: 'Tell the partner not to visit.',
    statuses: ['cancelled'],
    requiresPartner: true,
    weight: 10,
    inputs: [optional('reason', 'Reason (optional)', 'customer cancelled')],
    body: {
      en: `Hi {{partner_name}}, job {{booking_ref}} ({{service_name}} on {{service_date}}, {{service_time}}) has been *cancelled*. Please do not visit the customer.

Reason: {{reason?}}`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} ({{service_date}}, {{service_time}} ലെ {{service_name}}) *റദ്ദാക്കി*. ദയവായി കസ്റ്റമറുടെ അടുത്തേക്ക് പോകരുത്.

കാരണം: {{reason?}}`,
      hi: `नमस्ते {{partner_name}}, जॉब {{booking_ref}} ({{service_date}}, {{service_time}} की {{service_name}}) *कैंसल* हो गई है। कृपया ग्राहक के पास न जाएं।

कारण: {{reason?}}`,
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
      en: `Hi {{partner_name}}, job {{booking_ref}} ({{service_name}} on {{service_date}}) has been moved to another partner. No visit is needed from your side.

Thanks for your support — more jobs coming your way.`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} ({{service_date}} ലെ {{service_name}}) മറ്റൊരു പാർട്ണർക്ക് മാറ്റി. നിങ്ങൾ സന്ദർശിക്കേണ്ടതില്ല.

പിന്തുണയ്ക്ക് നന്ദി — കൂടുതൽ ജോലികൾ ഉടൻ ലഭിക്കും.`,
      hi: `नमस्ते {{partner_name}}, जॉब {{booking_ref}} ({{service_date}} की {{service_name}}) किसी दूसरे पार्टनर को दे दी गई है। आपको विज़िट करने की ज़रूरत नहीं है।

सहयोग के लिए धन्यवाद — आपके लिए और काम जल्द आएंगे।`,
    },
  }),
  partner('details_updated', {
    stage: 'changes',
    title: 'Job details updated',
    description: 'Send a change to address, contact or job notes.',
    statuses: ACTIVE,
    requiresPartner: true,
    weight: -20,
    inputs: [input('update_details', 'What changed?', 'Customer moved the visit to their office: 2nd floor, Infopark Phase 1', { type: 'textarea' })],
    body: {
      en: `Hi {{partner_name}}, update for job {{booking_ref}}:

{{update_details}}

*Address:* {{address}}
*Location:* {{maps_link?}}
*Customer:* {{customer_name}} – {{customer_phone}}`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} നുള്ള അപ്ഡേറ്റ്:

{{update_details}}

*വിലാസം:* {{address}}
*ലൊക്കേഷൻ:* {{maps_link?}}
*കസ്റ്റമർ:* {{customer_name}} – {{customer_phone}}`,
      hi: `नमस्ते {{partner_name}}, जॉब {{booking_ref}} के लिए अपडेट:

{{update_details}}

*पता:* {{address}}
*लोकेशन:* {{maps_link?}}
*ग्राहक:* {{customer_name}} – {{customer_phone}}`,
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
      en: `Hi {{partner_name}}, job {{booking_ref}} ({{service_name}}) is on *quotation basis*. After inspection, please send us before starting any work:

• Work needed, item by item
• Spare parts / materials with cost
• Labour charge
• Photos or measurements of the work area

We'll share the quotation with the customer and confirm once they approve. Please don't start work or quote prices directly to the customer.`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} ({{service_name}}) *ക്വട്ടേഷൻ അടിസ്ഥാനത്തിലാണ്*. പരിശോധനയ്ക്ക് ശേഷം, ജോലി തുടങ്ങുന്നതിന് മുമ്പ് ഇവ അയക്കുക:

• ചെയ്യേണ്ട ജോലികൾ, ഓരോന്നായി
• സ്പെയർ പാർട്സ് / സാധനങ്ങളും അവയുടെ വിലയും
• ലേബർ ചാർജ്
• ജോലി ചെയ്യേണ്ട ഭാഗത്തിന്റെ ഫോട്ടോകൾ അല്ലെങ്കിൽ അളവുകൾ

ഞങ്ങൾ കസ്റ്റമർക്ക് ക്വട്ടേഷൻ അയച്ച്, അവർ അംഗീകരിച്ചാൽ നിങ്ങളെ അറിയിക്കും. ദയവായി ജോലി തുടങ്ങുകയോ കസ്റ്റമറോട് നേരിട്ട് വില പറയുകയോ ചെയ്യരുത്.`,
      hi: `नमस्ते {{partner_name}}, जॉब {{booking_ref}} ({{service_name}}) *कोटेशन के आधार पर* है। जाँच के बाद, कोई भी काम शुरू करने से पहले हमें यह भेजें:

• किए जाने वाले काम, एक-एक करके
• स्पेयर पार्ट्स / सामान और उनकी कीमत
• लेबर चार्ज
• काम की जगह की फ़ोटो या माप

हम ग्राहक को कोटेशन भेजेंगे और मंज़ूरी मिलने पर आपको बताएंगे। कृपया काम शुरू न करें और ग्राहक को सीधे कीमत न बताएं।`,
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
      en: `Hi {{partner_name}}, the customer has approved the quotation for job {{booking_ref}} ✅

{{quotation_items}}
*Approved total:* {{quotation_total}}
*Work schedule:* {{work_schedule?}}

Please go ahead. Anything outside this quotation needs fresh approval through {{brand}} before you do it.`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} ന്റെ ക്വട്ടേഷൻ കസ്റ്റമർ അംഗീകരിച്ചു ✅

{{quotation_items}}
*അംഗീകരിച്ച ആകെ തുക:* {{quotation_total}}
*ജോലി സമയം:* {{work_schedule?}}

ജോലിയുമായി മുന്നോട്ട് പോകാം. ഈ ക്വട്ടേഷന് പുറത്തുള്ള ഏത് ജോലിക്കും ചെയ്യുന്നതിന് മുമ്പ് {{brand}} വഴി പുതിയ അനുമതി വേണം.`,
      hi: `नमस्ते {{partner_name}}, ग्राहक ने जॉब {{booking_ref}} का कोटेशन मंज़ूर कर दिया है ✅

{{quotation_items}}
*मंज़ूर कुल राशि:* {{quotation_total}}
*काम का समय:* {{work_schedule?}}

काम शुरू करें। इस कोटेशन के बाहर के किसी भी काम के लिए पहले {{brand}} के ज़रिए नई मंज़ूरी लेनी होगी।`,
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
      en: `Hi {{partner_name}}, the customer has declined the quotation for job {{booking_ref}}. Please do not proceed with the work.

Collect only the visit charge of {{visit_charge}} and close the job in the app.`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} ന്റെ ക്വട്ടേഷൻ കസ്റ്റമർ നിരസിച്ചു. ദയവായി ജോലിയുമായി മുന്നോട്ട് പോകരുത്.

{{visit_charge}} വിസിറ്റ് ചാർജ് മാത്രം വാങ്ങി ആപ്പിൽ ജോലി ക്ലോസ് ചെയ്യുക.`,
      hi: `नमस्ते {{partner_name}}, ग्राहक ने जॉब {{booking_ref}} का कोटेशन मना कर दिया है। कृपया काम आगे न बढ़ाएं।

सिर्फ़ {{visit_charge}} का विज़िट चार्ज लें और ऐप में जॉब बंद करें।`,
    },
  }),
  partner('completion_checklist', {
    stage: 'completion',
    title: 'Completion checklist',
    description: 'Ask for photos, the signed job card and payment mode.',
    statuses: ['in_progress', 'completed'],
    requiresPartner: true,
    body: {
      en: `Hi {{partner_name}}, before closing job {{booking_ref}}, please share:

📸 Before & after photos
✍️ Job card signed by the customer
💳 Payment mode used (UPI / online / cash) and amount

Thank you for completing the job!`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} ക്ലോസ് ചെയ്യുന്നതിന് മുമ്പ് ഇവ അയക്കുക:

📸 ജോലിക്ക് മുമ്പും ശേഷവുമുള്ള ഫോട്ടോകൾ
✍️ കസ്റ്റമർ ഒപ്പിട്ട ജോബ് കാർഡ്
💳 പണം അടച്ച രീതിയും (UPI / ഓൺലൈൻ / ക്യാഷ്) തുകയും

ജോലി പൂർത്തിയാക്കിയതിന് നന്ദി!`,
      hi: `नमस्ते {{partner_name}}, जॉब {{booking_ref}} बंद करने से पहले कृपया यह भेजें:

📸 काम से पहले और बाद की फ़ोटो
✍️ ग्राहक के हस्ताक्षर वाला जॉब कार्ड
💳 भुगतान का तरीका (UPI / ऑनलाइन / कैश) और राशि

काम पूरा करने के लिए धन्यवाद!`,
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
      en: `Hi {{partner_name}}, the customer has paid {{amount_paid}} online for job {{booking_ref}}. Please *do not collect any cash* for this job.`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} നായി കസ്റ്റമർ {{amount_paid}} ഓൺലൈനായി അടച്ചു. ഈ ജോലിക്ക് *ക്യാഷ് ഒന്നും വാങ്ങരുത്*.`,
      hi: `नमस्ते {{partner_name}}, ग्राहक ने जॉब {{booking_ref}} के लिए {{amount_paid}} ऑनलाइन भुगतान कर दिया है। कृपया इस काम के लिए *कोई कैश न लें*।`,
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
      en: `Hi {{partner_name}}, the customer has raised an issue on job {{booking_ref}} ({{service_name}}, {{service_date}}):

"{{complaint_details}}"

Please call {{brand}} Operations on {{support_phone}} within 2 hours with your update.`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} ({{service_name}}, {{service_date}}) സംബന്ധിച്ച് കസ്റ്റമർ ഒരു പരാതി ഉന്നയിച്ചു:

"{{complaint_details}}"

നിങ്ങളുടെ വിശദീകരണവുമായി 2 മണിക്കൂറിനുള്ളിൽ {{support_phone}} ൽ {{brand}} ഓപ്പറേഷൻസിനെ വിളിക്കുക.`,
      hi: `नमस्ते {{partner_name}}, ग्राहक ने जॉब {{booking_ref}} ({{service_name}}, {{service_date}}) पर एक शिकायत की है:

"{{complaint_details}}"

कृपया 2 घंटे के अंदर अपनी बात के साथ {{support_phone}} पर {{brand}} ऑपरेशंस को कॉल करें।`,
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
      en: `Hi {{partner_name}}, a warranty revisit is needed for job {{booking_ref}} ({{service_name}}).

*Customer:* {{customer_name}} – {{customer_phone}}
*Address:* {{address}}
*Revisit:* {{revisit_date}}, {{revisit_time}}

As per the partner terms, warranty work on the original issue is free for the customer. Please confirm with *OK*.`,
      ml: `നമസ്കാരം {{partner_name}}, ജോബ് {{booking_ref}} ({{service_name}}) നായി ഒരു വാറന്റി റീവിസിറ്റ് ആവശ്യമാണ്.

*കസ്റ്റമർ:* {{customer_name}} – {{customer_phone}}
*വിലാസം:* {{address}}
*റീവിസിറ്റ്:* {{revisit_date}}, {{revisit_time}}

പാർട്ണർ നിബന്ധനകൾ പ്രകാരം, ആദ്യ പ്രശ്നത്തിനുള്ള വാറന്റി ജോലി കസ്റ്റമർക്ക് സൗജന്യമാണ്. *OK* എന്ന് മറുപടി നൽകി സ്ഥിരീകരിക്കുക.`,
      hi: `नमस्ते {{partner_name}}, जॉब {{booking_ref}} ({{service_name}}) के लिए वारंटी विज़िट ज़रूरी है।

*ग्राहक:* {{customer_name}} – {{customer_phone}}
*पता:* {{address}}
*विज़िट:* {{revisit_date}}, {{revisit_time}}

पार्टनर शर्तों के अनुसार, मूल समस्या पर वारंटी का काम ग्राहक के लिए मुफ़्त है। कृपया *OK* लिखकर कन्फ़र्म करें।`,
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
