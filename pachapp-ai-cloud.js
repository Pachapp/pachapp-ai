const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());
app.use(express.static(__dirname));

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID || process.env.WHATSAPP_PHONE_ID;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'pachapp123';

const AGENT_FORM = 'https://pachapp-ai-1.onrender.com/booking-form-agent.html';
const GUEST_FORM = 'https://pachapp-ai-1.onrender.com/booking-form.html';

const GROQ_API_KEY = process.env.GROQ_API_KEY || process.env.GROQ_KEY;
let groqReady = false;
if (GROQ_API_KEY) { groqReady = true; console.log('GROQ READY:true'); } else { console.log('GROQ READY:false - GROQ_API_KEY missing'); }
const GROQ_MODEL = 'openai/gpt-oss-20b';
const AMENITIES_SUMMARY = 'Pachapp Pool Villa - Wayanad. Arrival 2 PM, Departure 12 PM. Max 20 guests Full Villa. 4 rooms King beds, attached bathroom, 7 bathrooms. Facilities: WiFi, CCTV, TV, Hot water, Filtered water, Free and Paid Breakfast/Dinner, Pet friendly Rs 1000, Free parking 6 cars, Private Kitchen, Inverter, First aid, Caretaker 24h. Pool Private Depth 120cm 8 AM to 11 PM. Barbecue Free self use, Campfire Rs 500. Rules: Smoking allowed, Alcohol allowed, Party/DJ allowed Music till 11 PM. 20% Advance mandatory non-refundable. Booking form: ' + GUEST_FORM;

async function grokReply(userText) {
  if (!groqReady) return null;
  try {
    const r = await axios.post('https://api.groq.com/openai/v1/chat/completions',
      { model: GROQ_MODEL, messages: [{ role: 'system', content: 'You are Pachapp AI Agent for Pachapp Pool Villa, Wayanad. Talk like warm human, relaxed, friendly. Never invent facilities. Only use true facts: ' + AMENITIES_SUMMARY + ' Keep replies short, human, warm. Do not mention you are AI unless asked.' }, { role: 'user', content: userText }] },
      { headers: { Authorization: 'Bearer ' + GROQ_API_KEY, 'Content-Type': 'application/json' } });
    const out = r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message && r.data.choices[0].message.content;
    return out ? out.trim() : null;
  } catch (e) { console.log('GROK ERROR ' + e.message); return null; }
}


function fmt(d) {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function parseDates(text) {
  const lower = text.toLowerCase();
  const months = { jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11 };
  const dates = [];
  const parts = lower.replace(/,/g, ' ').split(/\s+/);
  for (let i = 0; i < parts.length; i++) {
    if (months[parts[i]] !== undefined) {
      let mo = months[parts[i]];
      let d = null;
      if (i > 0 && /^\d{1,2}$/.test(parts[i - 1])) d = parseInt(parts[i - 1], 10);
      else if (i + 1 < parts.length && /^\d{1,2}$/.test(parts[i + 1])) d = parseInt(parts[i + 1], 10);
      if (d) {
        let y = new Date().getFullYear();
        let dt = new Date(y, mo, d);
        if (dt < new Date(new Date().setHours(0, 0, 0, 0))) dt.setFullYear(y + 1);
        if (!dates.find(x => x.getTime() === dt.getTime())) dates.push(dt);
      }
    }
  }
  return dates.sort((a, b) => a - b);
}

function numAfter(parts, word) {
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].includes(word)) {
      if (i + 1 < parts.length && /^\d+$/.test(parts[i + 1])) return parseInt(parts[i + 1], 10);
      if (i - 1 >= 0 && /^\d+$/.test(parts[i - 1])) return parseInt(parts[i - 1], 10);
    }
  }
  return null;
}

function parsePax(text) {
  const lower = text.toLowerCase();
  const parts = lower.replace(/,/g, ' ').replace(/:/g, ' ').split(/\s+/);
  let adults = numAfter(parts, 'adult');
  let couples = numAfter(parts, 'couple');
  let members = numAfter(parts, 'member');
  let pax = numAfter(parts, 'pax');
  let bachelors = numAfter(parts, 'bachelor');
  if (bachelors === null) bachelors = numAfter(parts, 'bach');
  let total = null;
  if (adults !== null) total = adults;
  else if (couples !== null) total = couples * 2;
  else if (members !== null) total = members;
  else if (pax !== null) total = pax;
  else if (bachelors !== null) total = bachelors;
  return { adults, couples, total };
}

function isAgent(text) {
  const t = text.toLowerCase();
  if (t.includes('member')) return true;
  if (t.includes('pax')) return true;
  if (t.includes('adult')) return true;
  if (t.includes('couple')) return true;
  if (t.includes('bachelor')) return true;
  if (t.includes('private property')) return true;
  if (t.includes('private pool')) return true;
  if (t.includes('pls dm')) return true;
  return false;
}

async function sendText(to, body) {
  if (!PHONE_NUMBER_ID || !WHATSAPP_TOKEN) {
    console.log('MISSING ENV PHONE_NUMBER_ID or WHATSAPP_TOKEN');
    return;
  }
  await axios.post(
    'https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/messages',
    { messaging_product: 'whatsapp', to: to, type: 'text', text: { body: body } },
    { headers: { Authorization: 'Bearer ' + WHATSAPP_TOKEN, 'Content-Type': 'application/json' } }
  );
}

app.post('/webhook', async (req, res) => {
  try {
    const entry = req.body.entry && req.body.entry[0] && req.body.entry[0].changes && req.body.entry[0].changes[0] && req.body.entry[0].changes[0].value;
    const msg = entry && entry.messages && entry.messages[0];
    if (!msg || msg.type !== 'text') return res.sendStatus(200);
    const from = msg.from;
    const text = msg.text.body.trim();
    const lower = text.toLowerCase();
    console.log('INCOMING ' + from + ' : ' + text);

    if (isAgent(text)) {
      const dates = parseDates(text);
      if (dates.length < 1) {
        await sendText(from, 'Pachapp Wayanad - Date? Pax? Full Villa / Rooms? - DM');
        return res.sendStatus(200);
      }
      const cin = dates[0];
      const cout = dates[1] || new Date(cin.getTime() + 86400000);
      const p = parsePax(text);
      console.log('AGENT PAX adults=' + p.adults + ' couples=' + p.couples + ' total=' + p.total);
      const adultsCount = p.adults !== null ? p.adults : (p.total !== null ? p.total : 0);
      const couplesCount = p.couples !== null ? p.couples : 0;
      if (adultsCount < 8 && couplesCount < 3) {
        console.log('SILENT RULE - adults ' + adultsCount + ' couples ' + couplesCount + ' < 8 / < 3 - NO REPLY');
        return res.sendStatus(200);
      }
      const paxLabel = p.total !== null ? p.total + ' Pax' : '';
      const reply = 'DM - CHECK IN ' + fmt(cin) + '\nCHECK OUT ' + fmt(cout) + '\n4 bedroom private pool property available per head 800 with breakfast - ' + paxLabel + '\nBooking form: ' + AGENT_FORM;
      await sendText(from, reply);
      return res.sendStatus(200);
    }

    if (lower.includes('hi') || lower.includes('hello') || lower.includes('hey')) {
      await sendText(from, 'Hi, Welcome to Pachapp Pool Villa, Wayanad.\n\nWhat dates are you planning?');
      return res.sendStatus(200);
    }
    const dates2 = parseDates(text);
    if (dates2.length >= 1) {
      const cin = dates2[0];
      const cout = dates2[1] || new Date(cin.getTime() + 86400000);
      await sendText(from, 'AVAILABLE for ' + fmt(cin) + ' to ' + fmt(cout) + '.\n\nDo you want Full Villa or Rooms?\n\nBooking form:\n' + GUEST_FORM);
      return res.sendStatus(200);
    }
    const grokOut = await grokReply(text);
    if (grokOut) { await sendText(from, grokOut); return res.sendStatus(200); }
    await sendText(from, 'Welcome to Pachapp Pool Villa, Wayanad.\n\nWhat dates are you planning?');
    return res.sendStatus(200);
  } catch (e) {
    console.log('WEBHOOK ERROR ' + e.message);
    return res.sendStatus(200);
  }
});

app.get('/webhook', (req, res) => {
  if (req.query['hub.verify_token'] === VERIFY_TOKEN) return res.send(req.query['hub.challenge']);
  return res.sendStatus(403);
});

app.get('/', (req, res) => res.send('Pachapp AI Live - V47 FIXED - Grok + Member + 8 Pax Rule'));
const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log('Live on ' + PORT));
