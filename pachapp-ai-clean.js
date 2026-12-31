const path = require('path');
const crypto = require('crypto');
const MYEXPRESS = require('express');
const MYHTTP = require('axios');
const nodemailer = require('nodemailer');
const {calendarPng} = require('./calendar-image');
const VERSION = 'v9.8';
const app = MYEXPRESS();
const PORT = process.env.PORT || 10000;
app.use(MYEXPRESS.json());
// v9: only the pages and pictures are public. The program files are not.
const _static = MYEXPRESS.static(__dirname);
app.use((req,res,next)=>{ return /^\/[\w.-]+\.(html|jpe?g|png|ico)$/i.test(req.path) ? _static(req,res,next) : next(); });
app.use((req,res,next)=>{
  res.header('Access-Control-Allow-Origin','*');
  res.header('Access-Control-Allow-Headers','Content-Type');
  res.header('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  if(req.method==='OPTIONS') return res.sendStatus(200);
  next();
});

// ===== ENV =====
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID || process.env.WHATSAPP_PHONE_ID;
const AIRTABLE_TOKEN = process.env.AIRTABLE_TOKEN || process.env.AIRTABLE_API_KEY;
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID || 'appQrwByIT5af54K3';
const AIRTABLE_TABLE = process.env.AIRTABLE_TABLE || process.env.AIRTABLE_TABLE_NAME || 'Bookings';
const GROQ_API_KEY = process.env.GROQ_API_KEY || process.env.GROQ_KEY;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'pachapp123';
// Optional Google Gemini engine. Nothing changes until you add GEMINI_API_KEY and switch the engines on in Render:
//   STT_PROVIDER=gemini   (voice notes -> text)      CHAT_PROVIDER=gemini   (replies and translations)
// If Gemini fails for any reason, the bot quietly falls back to Groq, exactly as it works today.
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
const STT_PROVIDER = String(process.env.STT_PROVIDER || (GEMINI_API_KEY ? 'gemini' : 'groq')).toLowerCase();
// v7.2: replies use Groq (fast). Set CHAT_PROVIDER=gemini in Render only if you want Gemini to write the replies.
const CHAT_PROVIDER = String(process.env.CHAT_PROVIDER || 'groq').toLowerCase();
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
// v8: translations (other languages <-> English) use Gemini when a key exists. Set TRANSLATE_PROVIDER=groq to use Groq instead.
const TRANSLATE_PROVIDER = String(process.env.TRANSLATE_PROVIDER || 'gemini').toLowerCase();
const GEMINI_STT_MODEL = process.env.GEMINI_STT_MODEL || GEMINI_MODEL;
// v7.2: if the first voice model is busy or slow, the next one is tried (then Groq). Change in Render with GEMINI_STT_FALLBACK.
const GEMINI_STT_FALLBACK = (process.env.GEMINI_STT_FALLBACK || 'gemini-3.8-flash').split(',').map(function(x){ return x.trim(); }).filter(Boolean);

// ===== PACHAPP - CLEAN - GUEST DM ONLY - NO AGENT - NO GROUPS =====
const GITHUB_BASE = 'https://raw.githubusercontent.com/Pachapp/pachapp-ai/main/';
const BOOKING_FORM = 'https://pachapp-ai-1.onrender.com/booking-form.html';
const WEBSITE = 'https://www.pachapp.green';
const HOST_NAMES = 'Uday Hue, Reshma Uday, and Sarwaswa Uday';
const QR_HELP_PHONE = '+91 99619 17169';
const CARETAKER_NAME = 'Sreejith';
const CARETAKER_PHONE = '+91 89436 66911';
const DIRECTIONS_TEXT = 'For precise directions, call caretaker Sreejith at +91 89436 66911. He will guide you step-by-step.';
const QR_HELP_TEXT = 'If international payment stuck with QR code, WhatsApp / Call ' + QR_HELP_PHONE;
const TROUBLE_TEXT = 'Sorry, I could not process that just now. Please try again in a few minutes, or call caretaker ' + CARETAKER_NAME + ' at ' + CARETAKER_PHONE + '.';

const FIRST_PHOTOS = [GITHUB_BASE + 'room1.jpg', GITHUB_BASE + 'outdoor1.jpg', GITHUB_BASE + 'pool1.jpg'];
// v9: fewer photos. "More photos" sends 4 new ones (none repeated), then the website link.
const SECOND_PHOTOS = [GITHUB_BASE + 'room2.jpg', GITHUB_BASE + 'room3.jpg', GITHUB_BASE + 'pool2.jpg', GITHUB_BASE + 'outdoor2.jpg'];
// v9: album link. To use another link, set YOUTUBE_ALBUM_LINK in Render.
const ALBUM_LINK = process.env.YOUTUBE_ALBUM_LINK || 'https://www.youtube.com/watch?v=7hxF0l5uJZM';

const CHECKIN = '2 PM';
const CHECKOUT = '12 PM';
const MAX_GUESTS = 'Max 20 guests for Full Villa';
const ROOMS_INFO = '4 rooms, all King size beds, each room has attached bathroom, total 7 bathrooms. Bed linen, towels, toiletries provided. Extra mattress / extra person charge applies.';
const FACILITIES = 'Wi-Fi, CCTV, TV, Hot water, Filtered water, Free and Paid Breakfast / Dinner, Pet friendly (Rs 1000 pet charge), Free parking for 6 cars, Private Kitchen with stove, fridge, utensils, kettle (kettle in kitchen, not in room), Inverter for power backup, First aid kit, Fire extinguisher, Caretaker on call 24 hours, Housekeeping / Cleaning if asked, Dolby Atmos music system in the hall (only when the host is at the villa), Karaoke system with 1 microphone (free)';
const ACTIVITIES = 'Library (books inside villa), Small Art Gallery inside the villa (photography), Meeting hall inside villa for 20-40 people, Swimming pool, Pool Jacuzzi in pool';
const GAMES = 'Chess, Ludo, Snake and ladder, Carrom board, Badminton, Jumping rope';
const FOOD_INFO = 'Breakfast Free for Full Villa only. Dinner Paid Rs 250. Tea / Coffee Free and Paid options. Kettle in kitchen, not in room.';
const POOL_INFO = 'The pool is a land art. Pool Private, Depth 120 cm, Kids allowed with adult, Pool towels not provided, Pool Jacuzzi in pool, Working Yes. Pool: 7 AM to 10 PM. Please always enquire with the staff in charge.';
const PAID_BARBECUE = 'Barbecue - Free for self use, Rs 250 for staff assistance, Rs 750 per 1 Kg of Chicken Barbecue serving.';
const PAID_CAMPFIRE = 'Campfire - Rs 500.';
const MUSIC_SYSTEM = 'Dolby Atmos music system in the hall (available only when the host, Uday Hue, is at the villa). Karaoke system with 1 microphone, free for guests. Music time: 7 PM to 11 PM.';
const SPECIAL_TEXT = 'What makes Pachapp special? Our host, Uday Hue, is a music composer. When he is at the villa, he plays his own music for you, the albums Gajaayana and Synesthesia, and a new drum composition, Blossom on the Clouds, and talks with you about them. He loves making new friends and chatting about everything under the sun, and above and beyond it.\n\nListen to his music: ' + ALBUM_LINK + '\n\n_Sleep in an art gallery. Swim in a land art._';
const MUSIC_RENT = 'Music instruments on Rent - Keyboard (Thomman 88 keys): Rs 2000, Roland rhythm pad: Rs 1000, Guitar (Washburn electric): Rs 1000, Tabla: Rs 1000.';
const TIMINGS = 'Starting time - Pool: 7 AM, Campfire: 7 PM, Music: 7 PM. Closing time - Pool: 10 PM, Music: 11 PM, Campfire: 11 PM, Grill: 11 PM. Swimming pool - please always enquire with the staff in charge.';
const RULES = 'Smoking allowed, but drinks and smokes not allowed in music rooms. Alcohol allowed. Party / DJ allowed, Music till 11 PM. Early check-in / Late check-out charge applies.';
const PIN_POINTS = '20% Advance mandatory. Advance is not refundable. Balance payments at check-in time. Please show your valid ID at arrival. Diseased are not allowed in the pool. No Outdoor Activities in bad weather.';
const NEARBY = 'All nearby within 2 km. Tea plantation view Yes, Mountain view Yes.';
const AMENITIES_SUMMARY = 'Pachapp Pool Villa - Wayanad\n\nArrival: ' + CHECKIN + '\nDeparture: ' + CHECKOUT + '\n\n' + MAX_GUESTS + '\n' + ROOMS_INFO + '\n\nFacilities: ' + FACILITIES + '\n\nActivities: ' + ACTIVITIES + '\n\nGames: ' + GAMES + '\n\nFood: ' + FOOD_INFO + '\n\nPool: ' + POOL_INFO + '\n\nPaid Activities: ' + PAID_BARBECUE + ' ' + PAID_CAMPFIRE + '\n\n' + MUSIC_SYSTEM + ' ' + MUSIC_RENT + '\n\nTimings: ' + TIMINGS + '\n\nRules: ' + RULES + '\n\nNearby: ' + NEARBY + '\n\nImportant: ' + PIN_POINTS;

// ===== MEMORY - Guest dates remembered in same chat =====
const memory = {};
function getMem(phone){ if(!memory[phone]) memory[phone]={photoCount:0, history:[]}; return memory[phone]; }

// ===== WORD MATCHING (v7) =====
// Short words must match as whole words, so "carpet" is not "pet", "team" is not "tea", "separate" is not "rate".
const STRICT_WORDS = new Set(['pet','tea','dj','qr','utr','rate','free','time','host','help','rule','cost','game','do','go','see','pax','owner']);
const PREFIX_WORDS = new Set(['reach','guide','place','book','charge','person','image','pics','confirm','reserve','pool','photo']);
function has(s, w){
  if(STRICT_WORDS.has(w)) return new RegExp('(?<![a-z])' + w + '(?:s|es)?(?![a-z])').test(s);
  if(PREFIX_WORDS.has(w)) return new RegExp('(?<![a-z])' + w).test(s);
  return s.indexOf(w) !== -1;
}

// ===== CONVERSATION MEMORY (v7) - last messages of each guest, kept 6 hours =====
function rememberTurn(m, role, text){
  if(!m || !text) return;
  const now = Date.now();
  m.history = (m.history || []).filter(function(h){ return now - h.t < 6*3600*1000; });
  m.history.push({role: role, text: String(text).slice(0, 500), t: now});
  if(m.history.length > 10) m.history = m.history.slice(-10);
}
// Turns for the AI: alternating user / model, starting with the guest, current message last.
function buildTurns(prior, current){
  const out = [];
  (prior || []).concat([{role:'user', text: current}]).forEach(function(h){
    if(!out.length && h.role !== 'user') return;
    if(out.length && out[out.length-1].role === h.role) out[out.length-1].text += '\n' + h.text;
    else out.push({role: h.role, text: h.text});
  });
  return out;
}

// ===== ALERTS AND WHATSAPP TEMPLATES (v9) =====
// WhatsApp allows free text only to a person who wrote to this number in the last 24 hours.
// To anyone else, only a message template approved by Meta is delivered. Hearty picks the right one by itself.
// Settings in Render (all explained in SETUP.md):
//   ALERT_PHONE = caretaker, OWNER_PHONE = owner, ALERT_TEMPLATE = alerts, GUEST_TEMPLATE = "we received your booking"
const ALERT_PHONE = String(process.env.ALERT_PHONE || '918943666911').replace(/\D/g, '');
const OWNER_PHONE = String(process.env.OWNER_PHONE || '').replace(/\D/g, '');
const ALERT_TEMPLATE = process.env.ALERT_TEMPLATE || '';
const ALERT_TEMPLATE_LANG = process.env.ALERT_TEMPLATE_LANG || 'en';
const GUEST_TEMPLATE = process.env.GUEST_TEMPLATE || '';
const GUEST_TEMPLATE_LANG = process.env.GUEST_TEMPLATE_LANG || 'en';
const lastInbound = {};
function canSendText(phone){ return !!lastInbound[phone] && Date.now() - lastInbound[phone] < 23.5*3600*1000; }
function oneLine(t, max){ return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, max || 900) || '-'; }
function apiErr(e){
  const d = e && e.response && e.response.data && e.response.data.error;
  return d ? 'code ' + (d.code || d.type) + ' | ' + String(d.message || '').slice(0, 250) : String((e && e.message) || e);
}
async function postWhatsApp(payload){
  return MYHTTP.post('https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/messages', Object.assign({messaging_product:'whatsapp'}, payload), {timeout: 15000, headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
}
// Sends the text if WhatsApp allows it, otherwise the template. If the first way fails, the other is tried.
async function notify(to, body, template, lang, params){
  const text = function(){ return postWhatsApp({to: to, type:'text', text:{body: body}}); };
  const tpl = function(){ return postWhatsApp({to: to, type:'template', template:{name: template, language:{code: lang}, components:[{type:'body', parameters: params.map(function(p){ return {type:'text', text: oneLine(p)}; })}]}}); };
  const ways = !template ? [['text', text]] : canSendText(to) ? [['text', text], ['template', tpl]] : [['template', tpl], ['text', text]];
  for(const w of ways){
    try{ await w[1](); console.log('NOTIFY ' + w[0] + ' accepted for ...' + to.slice(-4) + (w[0] === 'text' && !canSendText(to) ? ' (may not arrive: no message from this number in 24 hours, template needed)' : '')); return w[0]; }
    catch(e){ console.log('NOTIFY ' + w[0] + ' failed for ...' + to.slice(-4) + ': ' + apiErr(e)); }
  }
  return false;
}
async function alertPeople(phones, message){
  for(const p of new Set(phones.filter(Boolean))) await notify(p, 'Hearty alert: ' + message, ALERT_TEMPLATE, ALERT_TEMPLATE_LANG, [message]);
}
// ----- Alerts to the owner by email (v9.2) -----
// Hearty sends the mail from the owner's own Gmail to the same Gmail. Two settings in Render:
//   OWNER_EMAIL = the Gmail address, GMAIL_APP_PASSWORD = an "app password" made in the Google account (not the normal password).
// If OWNER_PHONE is also set, the WhatsApp alert is sent as well.
const OWNER_EMAIL = String(process.env.OWNER_EMAIL || '').trim();
const GMAIL_APP_PASSWORD = String(process.env.GMAIL_APP_PASSWORD || '').replace(/\s/g, '');
const mailer = OWNER_EMAIL && GMAIL_APP_PASSWORD ? nodemailer.createTransport({host:'smtp.gmail.com', port:465, secure:true, auth:{user: OWNER_EMAIL, pass: GMAIL_APP_PASSWORD}, connectionTimeout:15000, greetingTimeout:15000, socketTimeout:20000}) : null;
const MAIL_RETRY_MS = [0, 30000, 5*60000];
async function emailOwner(subject, text){
  if(!mailer) return false;
  for(const wait of MAIL_RETRY_MS){
    if(wait) await new Promise(function(r){ setTimeout(r, wait); });
    try{ await mailer.sendMail({from: {name:'Hearty', address: OWNER_EMAIL}, to: OWNER_EMAIL, subject: oneLine(subject, 150), text: text}); console.log('EMAIL ALERT SENT'); return true; }
    catch(e){ console.log('EMAIL ALERT FAILED: ' + String((e && e.message) || e).slice(0, 200)); }
  }
  return false;
}
async function alertOwner(subject, message, extra){
  await Promise.all([emailOwner(subject, message.split(' | ').join('\n') + (extra ? '\n\n' + extra : '')), alertPeople([OWNER_PHONE], message)]);
}
// Alert to the caretaker: a guest asks for a person, has a payment / QR problem, asks for pickup, or Hearty fails.
const _alertLast = {};
async function sendAlert(guest, reason, text){
  try{
    const key = guest + '|' + reason; const now = Date.now();
    if(_alertLast[key] && now - _alertLast[key] < 30*60000) return;
    _alertLast[key] = now;
    console.log('ALERT NEEDED: ' + reason + ' | guest ' + guest);
    if(!ALERT_PHONE || String(guest) === ALERT_PHONE) return;
    await alertPeople([ALERT_PHONE], reason + ' | Guest: +' + guest + ' | Message: ' + oneLine(text, 250));
  }catch(e){ console.log('ALERT FAILED ' + apiErr(e)); }
}

// ===== DATES =====
// Understands: Dec 20 / 20 Dec / 20th Dec / 20/12 / 20.12.2026 / today / tomorrow / day after tomorrow,
// ranges: 20 to 22 Dec, 20-22 Dec, Dec 20-22, Dec 20 to 22, 20 Dec to 22, Dec 20 to Dec 23,
// "Dec 19 for 3 nights", and a bare "on 21st" or "is 20 available" (this month, or next month if it has passed).
// Malayalam month names work too. "Today" follows Indian time, not the server's clock.
const MONTHS = {jan:0, january:0, feb:1, february:1, mar:2, march:2, apr:3, april:3, may:4, jun:5, june:5, jul:6, july:6, aug:7, august:7, sep:8, sept:8, september:8, oct:9, october:9, nov:10, november:10, dec:11, december:11,
  'ജനുവരി':0, 'ഫെബ്രുവരി':1, 'മാർച്ച്':2, 'മാര്‍‍ച്ച്':2, 'ഏപ്രിൽ':3, 'ഏപ്രില്‍':3, 'മെയ്':4, 'ജൂൺ':5, 'ജൂണ്‍':5, 'ജൂലൈ':6, 'ഓഗസ്റ്റ്':7, 'സെപ്റ്റംബർ':8, 'സെപ്റ്റംബര്‍':8, 'ഒക്ടോബർ':9, 'ഒക്ടോബര്‍':9, 'നവംബർ':10, 'നവംബര്‍':10, 'ഡിസംബർ':11, 'ഡിസംബര്‍':11};
const MONTH_RE = '(?<![a-z])(?:' + Object.keys(MONTHS).sort(function(a,b){ return b.length - a.length; }).join('|') + ')(?![a-z])';
const RANGE_SEP = '(?:-|–|—|to|till|until|through|മുതൽ)';
const PAX_WORDS = '(?:adult|people|person|guest|child|kid|pax|night|room|member|head|of us)';
function todayLocal(){
  try{
    const p = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata'}).format(new Date()).split('-').map(Number);
    return new Date(p[0], p[1]-1, p[2]);
  }catch(e){ const t = new Date(); t.setHours(0,0,0,0); return t; }
}
function mkDate(today, mo, d, y){
  if(!(d >= 1 && d <= 31 && mo >= 0 && mo <= 11)) return null;
  const year = y || today.getFullYear();
  let dt = new Date(year, mo, d);
  if(dt.getMonth() !== mo) return null;
  // No year written: a date that passed within the last 45 days stays in the past (so the bot can say it has passed).
  // A date that passed long ago is taken as next year ("Jan 5" asked in December means next January).
  if(!y && dt < today && Math.round((today - dt) / 86400000) > 45) dt = new Date(year + 1, mo, d);
  return dt;
}
function dayOnly(today, d){
  let dt = new Date(today.getFullYear(), today.getMonth(), d);
  if(dt.getDate() !== d) return null;
  if(dt < today){ dt = new Date(today.getFullYear(), today.getMonth() + 1, d); if(dt.getDate() !== d) return null; }
  return dt;
}
function parseDates(text){
  const today = todayLocal();
  const tomorrow = new Date(today.getTime() + 86400000);
  const lower = String(text).toLowerCase().replace(/(\d)\s*(st|nd|rd|th)\b/g, '$1');
  if(lower.includes('day after tomorrow')){ const x = new Date(today.getTime() + 2*86400000); return [x, new Date(x.getTime() + 86400000)]; }
  if(lower.includes('today') && lower.includes('tomorrow')){ return [today, tomorrow]; }
  if(lower.includes('today')){ return [today, tomorrow]; }
  if(lower.includes('tomorrow')){ return [tomorrow, new Date(tomorrow.getTime() + 86400000)]; }
  const dates = [];
  function add(dt){ if(dt && !dates.find(function(x){ return x.getTime() === dt.getTime(); })) dates.push(dt); }
  const nm = lower.match(/(\d{1,2})\s*nights?\b/);
  const nights = nm ? parseInt(nm[1], 10) : 0;
  let rest = ' ' + lower + ' ';

  // ranges that name the month once: "20 to 22 dec", "dec 20-22", "20 dec to 22"
  const reA = new RegExp('(\\d{1,2})\\s*' + RANGE_SEP + '\\s*(\\d{1,2})\\s*(' + MONTH_RE + ')', 'g');
  rest = rest.replace(reA, function(all, d1, d2, mon){
    const mo = MONTHS[mon]; const x = mkDate(today, mo, parseInt(d1,10)); const y = mkDate(today, mo, parseInt(d2,10));
    add(x); if(x && y && y > x) add(y); return ' ';
  });
  const reB = new RegExp('(' + MONTH_RE + ')\\s*(\\d{1,2})\\s*' + RANGE_SEP + '\\s*(\\d{1,2})(?!\\d|\\s*(?:[\\/.]\\d|:|am\\b|pm\\b))', 'g');
  rest = rest.replace(reB, function(all, mon, d1, d2){
    const mo = MONTHS[mon]; const x = mkDate(today, mo, parseInt(d1,10)); const y = mkDate(today, mo, parseInt(d2,10));
    add(x); if(x && y && y > x) add(y); return ' ';
  });
  const reC = new RegExp('(\\d{1,2})\\s*(' + MONTH_RE + ')\\s*' + RANGE_SEP + '\\s*(\\d{1,2})(?!\\d|\\s*(?:' + MONTH_RE + '|[\\/.]\\d|:|am\\b|pm\\b))', 'g');
  rest = rest.replace(reC, function(all, d1, mon, d2){
    const mo = MONTHS[mon]; const x = mkDate(today, mo, parseInt(d1,10)); const y = mkDate(today, mo, parseInt(d2,10));
    add(x); if(x && y && y > x) add(y); return ' ';
  });

  // numbers only: 20/12, 20-12, 20.12.2026
  rest = rest.replace(/(\d{1,2})\s*[\/\-\.]\s*(\d{1,2})(?:\s*[\/\-\.]\s*(\d{2,4}))?/g, function(all, p, q, r){
    const d = parseInt(p, 10), mo = parseInt(q, 10) - 1;
    if(mo < 0 || mo > 11 || d < 1 || d > 31) return all;
    let y = r ? parseInt(r, 10) : 0; if(y && y < 100) y += 2000;
    add(mkDate(today, mo, d, y || undefined)); return ' ';
  });

  // month word with a day beside it: "dec 20", "20 dec", "dec 20 to dec 23"
  const parts = rest.replace(/[,.?!;:()]/g, ' ').split(/\s+/).filter(Boolean);
  let usedAt = -1;
  for(let i = 0; i < parts.length; i++){
    const mo = MONTHS[parts[i]];
    if(mo === undefined) continue;
    let d = null, yi = -1;
    // v9: a number already used for one month is not used again, so "Dec 31 Jan 1" is not read as Jan 31.
    if(i > 0 && usedAt !== i - 1 && /^\d{1,2}$/.test(parts[i-1])){ d = parseInt(parts[i-1], 10); yi = i + 1; usedAt = i - 1; }
    else if(i + 1 < parts.length && /^\d{1,2}$/.test(parts[i+1])){ d = parseInt(parts[i+1], 10); yi = i + 2; usedAt = i + 1; }
    const yr = (yi >= 0 && yi < parts.length && /^20\d\d$/.test(parts[yi])) ? parseInt(parts[yi], 10) : undefined;
    if(d) add(mkDate(today, mo, d, yr));
  }

  // no month written at all: "is 20 available", "book on 21st", "is 20 to 22 available"
  if(dates.length === 0 && /availab|vacan|free|book|stay|room|date|reserve|ലഭ്യ|ബുക്ക്/.test(lower)){
    const guard = '(?!\\d|\\s*(?:[\\/.]\\d|:|am\\b|pm\\b|' + PAX_WORDS + '))';
    let found = false;
    for(const mm of lower.matchAll(new RegExp('(\\d{1,2})\\s*' + RANGE_SEP + '\\s*(\\d{1,2})' + guard, 'g'))){
      const x = dayOnly(today, parseInt(mm[1], 10)), y = dayOnly(today, parseInt(mm[2], 10));
      if(x){ add(x); if(y && y > x) add(y); found = true; }
    }
    if(!found){
      for(const mm of lower.matchAll(new RegExp('(?:^|[^a-z])(?:on|from|till|until|date|the)\\s+(\\d{1,2})' + guard, 'g'))){ add(dayOnly(today, parseInt(mm[1], 10))); }
      for(const mm of lower.matchAll(/(?:^|[^\d])(\d{1,2})\s+(?:is\s+|are\s+)?(?:available|avail|free|vacant|booked)/g)){ add(dayOnly(today, parseInt(mm[1], 10))); }
    }
  }

  dates.sort(function(a, b){ return a - b; });
  if(dates.length === 1 && nights > 0) return [dates[0], new Date(dates[0].getTime() + nights * 86400000)];
  return dates;
}
function fmt(d){ return d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}); }
function toISO(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function addDays(d, n){ return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
// Reads one date from Airtable or a form: 2026-12-31, 2026-12-31T00:00:00Z, 31/12/2026, 31 Dec 2026. Returns null if it is not a real date.
function parseDay(v){
  const t = String(v == null ? '' : v).trim();
  let y, m, d, k;
  if(/^\d{4}-\d{2}-\d{2}T/.test(t)){
    const x = new Date(t); if(isNaN(x.getTime())) return null;
    k = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata'}).format(x).split('-').map(Number); y = k[0]; m = k[1]; d = k[2];
  } else if((k = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))){ y = +k[1]; m = +k[2]; d = +k[3]; }
  else if((k = t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/))){ d = +k[1]; m = +k[2]; y = +k[3]; if(m > 12 && d <= 12){ const z = d; d = m; m = z; } }
  else { if(!/[a-z]/i.test(t) || !/\d{4}/.test(t)) return null; const x = new Date(t); if(isNaN(x.getTime())) return null; y = x.getFullYear(); m = x.getMonth() + 1; d = x.getDate(); }
  const out = new Date(y, m - 1, d);
  return (out.getFullYear() === y && out.getMonth() === m - 1 && out.getDate() === d) ? out : null;
}

// ===== AVAILABILITY - Check Bookings table =====
// Fix 1: reads ALL bookings (Airtable hands over 100 at a time), not only the first 100.
// Fix 2: remembers the list for about a minute (change with BOOKINGS_CACHE_SECONDS in Render), so Airtable is not called on every message.
// Fix 3: if Airtable cannot be reached, this raises an error. It no longer answers "available".
const BOOKINGS_CACHE_MS = (parseInt(process.env.BOOKINGS_CACHE_SECONDS, 10) >= 0 ? parseInt(process.env.BOOKINGS_CACHE_SECONDS, 10) : 60) * 1000;
let _bookingsCache = {at: 0, records: null};
async function fetchAllBookings(fresh){
  if(!fresh && _bookingsCache.records && (Date.now() - _bookingsCache.at) < BOOKINGS_CACHE_MS) return _bookingsCache.records;
  const url = 'https://api.airtable.com/v0/' + AIRTABLE_BASE_ID + '/' + AIRTABLE_TABLE;
  let records = [];
  let offset = null;
  let pages = 0;
  do{
    const params = {pageSize:100};
    if(offset) params.offset = offset;
    const res = await MYHTTP.get(url, {headers:{Authorization:'Bearer ' + AIRTABLE_TOKEN}, params:params});
    records = records.concat((res.data && res.data.records) || []);
    offset = (res.data && res.data.offset) || null;
    pages++;
  }while(offset && pages < 50);
  records = records.concat(await airbnbRows(fresh));
  _bookingsCache = {at: Date.now(), records: records};
  let _skipped = 0;
  for(const r of records){ if(bookingDates(r.fields || {}) === null) _skipped++; }
  console.log('BOOKINGS LOADED: ' + records.length + ' rows, ' + _skipped + ' without usable dates');
  return records;
}
// Reads one booking row. Column names are matched loosely (Checkin, Check-in, Check In, Arrival ...).
// v9: a row with a readable check-in ALWAYS blocks at least that night, even when the check-out is empty,
// the same day, before the check-in, or unreadable. "problem" then says what is wrong, so the owner can be warned.
// Returns false for cancelled rows, null for rows with no usable check-in.
function pickField(f, names){
  for(const name of names){
    for(const k of Object.keys(f)){
      if(k.toLowerCase().replace(/[^a-z]/g,'') === name && f[k]) return f[k];
    }
  }
  return null;
}
const IN_NAMES = ['checkin','checkindate','arrival','arrivaldate','startdate','from','date'];
const OUT_NAMES = ['checkout','checkoutdate','departure','departuredate','enddate','to'];
function bookingDates(f){
  const status = String(f.Status || '').trim().toLowerCase();
  if(status === 'cancelled' || status === 'canceled') return false;
  const eIn = parseDay(pickField(f, IN_NAMES));
  if(!eIn) return null;
  const n = parseInt(pickField(f, ['nights','night','numberofnights']), 10);
  const byNights = addDays(eIn, n > 0 ? n : 1);
  const outRaw = pickField(f, OUT_NAMES);
  const eOut = outRaw ? parseDay(outRaw) : null;
  if(outRaw && !eOut) return {eIn: eIn, eOut: byNights, problem: 'the check-out date cannot be read'};
  if(eOut && eOut < eIn) return {eIn: eIn, eOut: byNights, problem: 'check-out ' + fmt(eOut) + ' is before check-in ' + fmt(eIn)};
  if(!eOut || eOut.getTime() === eIn.getTime()) return {eIn: eIn, eOut: byNights};
  const stay = Math.round((eOut - eIn) / 86400000);
  if(stay > 30) return {eIn: eIn, eOut: eOut, problem: 'it blocks ' + stay + ' nights (' + fmt(eIn) + ' to ' + fmt(eOut) + '), please check the year'};
  return {eIn: eIn, eOut: eOut};
}
// Rows the owner should correct. Completely blank rows and old bookings are left out.
function badRows(records){
  const today = todayLocal(); const out = [];
  records.forEach(function(r){
    if(r.airbnb) return;
    const f = r.fields || {}; const b = bookingDates(f);
    if(b === false) return;
    const name = String(f.Name || f['Guest Name'] || 'no name').slice(0, 60);
    if(b === null){
      const outDay = parseDay(pickField(f, OUT_NAMES));
      if(outDay && outDay < today) return;
      const inRaw = pickField(f, IN_NAMES);
      if(inRaw) out.push({id: r.id, name: name, problem: 'the check-in date cannot be read (' + String(inRaw).slice(0, 30) + ')'});
      else if(f.Name || f.Phone || outDay) out.push({id: r.id, name: name, problem: 'the check-in date is empty'});
      return;
    }
    if(b.problem && b.eOut >= today) out.push({id: r.id, name: name, problem: b.problem});
  });
  return out;
}
// Bookings with a UTR whose payment nobody has marked as checked yet.
function uncheckedPayments(records){
  const today = todayLocal();
  return records.filter(function(r){
    const f = r.fields || {}; const b = bookingDates(f);
    return b && b.eOut >= today && f.UTR && /^pending/i.test(String(f.Status || '').trim());
  });
}
// ===== AIRBNB CALENDAR (v9) =====
// In (private links, kept in Render only; several links: separate with a comma):
//   AIRBNB_ICAL_URL       = the full villa listing. Its bookings and the dates closed there by hand both count.
//   AIRBNB_ROOMS_ICAL_URL = smaller listings of the same villa (2 BHK, 3 BHK). Only real bookings count, because
//                           the owner closes these on weekends to keep the villa free for full villa guests.
// Out: /pachapp-calendar.ics = the Airtable bookings for Airbnb to import. Only dates, no names or phone numbers.
// Airbnb bookings are never sent back to Airbnb, so a cancelled booking frees itself on both sides.
function linkList(v){ return String(v || '').split(/[\s,]+/).filter(Boolean); }
const AIRBNB_FULL = linkList(process.env.AIRBNB_ICAL_URL);
const AIRBNB_ICAL_URLS = AIRBNB_FULL.concat(linkList(process.env.AIRBNB_ROOMS_ICAL_URL));
const _airbnb = {at: 0, rows: AIRBNB_ICAL_URLS.map(function(){ return []; }), okAt: 0, error: ''};
function parseIcal(text, prefix){
  const out = [];
  if(!/BEGIN:VCALENDAR/.test(String(text))) throw new Error('the Airbnb link did not return a calendar');
  String(text).replace(/\r?\n[ \t]/g, '').split('BEGIN:VEVENT').slice(1).forEach(function(ev, i){
    const get = function(k){ const m = ev.match(new RegExp('^' + k + '(?:;[^:\\r\\n]*)?:(.*)$', 'm')); return m ? m[1].trim() : ''; };
    const iso = function(v){ const m = v.match(/^(\d{4})(\d\d)(\d\d)(T(\d\d)(\d\d)(\d\d)Z)?/); return m ? m[1] + '-' + m[2] + '-' + m[3] + (m[4] ? 'T' + m[5] + ':' + m[6] + ':' + m[7] + 'Z' : '') : ''; };
    const from = parseDay(iso(get('DTSTART'))), to = parseDay(iso(get('DTEND')));
    if(!from || /CANCELLED/i.test(get('STATUS'))) return;
    const blocked = /not available/i.test(get('SUMMARY'));
    const end = to && to > from ? to : addDays(from, 1);
    // Airbnb closes far-away dates by itself with one very long "Not available" entry. That is not a booking.
    if(blocked && end - from > 60*86400000) return;
    out.push({id: prefix + i, airbnb: blocked ? 'blocked' : 'reserved', fields: {Name: blocked ? 'Airbnb (dates closed)' : 'Airbnb booking', Checkin: toISO(from), Checkout: toISO(end), Status: 'From Airbnb'}});
  });
  return out;
}
// If Airbnb does not answer, the last copy is used and the owner is warned. Hearty keeps working.
async function airbnbRows(fresh){
  if(AIRBNB_ICAL_URLS.length && Date.now() - _airbnb.at > (fresh ? 60000 : 15*60000)){
    _airbnb.at = Date.now();
    const errors = [];
    await Promise.all(AIRBNB_ICAL_URLS.map(async function(url, i){
      try{
        const r = await MYHTTP.get(url, {timeout: 8000, responseType: 'text'});
        _airbnb.rows[i] = parseIcal(r.data, 'airbnb' + i + '-').filter(function(x){ return x.airbnb === 'reserved' || i < AIRBNB_FULL.length; });
      }catch(e){ errors.push(String((e && e.message) || e).slice(0, 120)); }
    }));
    _airbnb.error = errors.join(' | ');
    if(errors.length) console.log('AIRBNB CALENDAR ERROR ' + _airbnb.error); else _airbnb.okAt = Date.now();
  }
  return [].concat.apply([], _airbnb.rows);
}
// The same guest stay in Airbnb and Airtable with different dates, or two different guests on one date.
function airbnbClashes(records){
  const today = todayLocal(); const out = [];
  const own = records.filter(function(r){ return !r.airbnb; }).map(function(r){ return {r: r, b: bookingDates(r.fields || {})}; }).filter(function(x){ return x.b && x.b.eOut >= today; });
  records.filter(function(r){ return r.airbnb === 'reserved'; }).forEach(function(a){
    const b = bookingDates(a.fields);
    own.forEach(function(x){
      if(b.eIn < x.b.eOut && b.eOut > x.b.eIn && (+b.eIn !== +x.b.eIn || +b.eOut !== +x.b.eOut)) out.push({id: x.r.id + a.fields.Checkin, name: String(x.r.fields.Name || 'no name').slice(0, 60), problem: 'possible double booking: ' + fmt(x.b.eIn) + ' to ' + fmt(x.b.eOut) + ' here, but Airbnb has ' + fmt(b.eIn) + ' to ' + fmt(b.eOut)});
    });
  });
  return out;
}
app.get('/pachapp-calendar.ics', async (req,res)=>{
  try{
    const today = todayLocal();
    const d = function(x){ return toISO(x).replace(/-/g, ''); };
    const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pachapp//Hearty//EN', 'CALSCALE:GREGORIAN'];
    (await fetchAllBookings()).forEach(function(r){
      const b = !r.airbnb && bookingDates(r.fields || {});
      if(!b || b.eOut < today) return;
      lines.push('BEGIN:VEVENT', 'UID:' + crypto.createHash('sha256').update(r.id).digest('hex').slice(0, 24) + '@pachapp.green', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + d(b.eIn), 'DTEND;VALUE=DATE:' + d(b.eOut), 'SUMMARY:Booked', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    res.header('Cache-Control', 'no-store');
    return res.type('text/calendar').send(lines.join('\r\n') + '\r\n');
  }catch(e){
    // Never send an empty calendar on an error: Airbnb would open all the dates.
    console.log('CALENDAR LINK ERROR ' + apiErr(e)); return res.sendStatus(503);
  }
});

async function checkAvailability(checkin, checkout, fresh){
  const records = await fetchAllBookings(fresh);
  for(const r of records){
    const b = bookingDates(r.fields || {});
    if(!b) continue;
    if(checkin < b.eOut && checkout > b.eIn) return false;
  }
  return true;
}

// ===== CALENDAR - Get booked days for a month =====
async function getBookedDaysForMonth(year, month){
  const records = await fetchAllBookings();
  const booked = new Set();
  for(const r of records){
    const b = bookingDates(r.fields || {});
    if(!b) continue;
    let d = new Date(b.eIn.getTime());
    while(d < b.eOut){
      if(d.getFullYear()===year && d.getMonth()===month) booked.add(d.getDate());
      d = addDays(d, 1);
    }
  }
  return booked;
}

// ===== CALENDAR - Build Week by Week text - Format 3 =====
function buildWeekCalendar(year, month, bookedSet){
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const daysInMonth = new Date(year, month+1, 0).getDate();
  let lines = [];
  let weekNum = 1;
  let weekDays = [];
  for(let day=1; day<=daysInMonth; day++){
    const dt = new Date(year, month, day);
    const dow = dt.getDay();
    const mark = bookedSet.has(day) ? '❌' : '✅';
    weekDays.push(monthNames[month] + ' ' + day + mark);
    if(dow===0 || day===daysInMonth){
      lines.push('Week ' + weekNum + ': ' + weekDays.join(' '));
      weekNum++;
      weekDays = [];
    }
  }
  return lines.join('\n');
}

// Month calendar with an optional first line. The current month follows Indian time.
// It goes as a picture; if the picture cannot be made or sent, the old text calendar goes instead.
async function sendCalendar(to, day, lead){
  const y = day.getFullYear(), m = day.getMonth();
  const booked = await getBookedDaysForMonth(y, m);
  const title = day.toLocaleDateString('en-IN', {month:'long', year:'numeric'});
  try{
    const today = todayLocal();
    const firstFree = y === today.getFullYear() && m === today.getMonth() ? today.getDate() : 1;
    const id = await uploadImage(calendarPng(y, m, booked, firstFree));
    let free = firstFree; while(booked.has(free)) free++;
    const example = new Date(y, m, free).toLocaleDateString('en-US', {month:'short', day:'numeric'});
    const caption = await inGuestLanguage(to, (lead ? lead + '\n\n' : '') + title + '\n✅ Green is free, ❌ red is booked.\n\nReply with a date you want, e.g. ' + example);
    await sendImageById(to, id, caption);
  }catch(e){
    console.log('CALENDAR PICTURE FAILED, sending text: ' + apiErr(e));
    await sendText(to, (lead ? lead + '\n\n' : '') + title + '\n\n' + buildWeekCalendar(y, m, booked) + '\n\n✅ Available, ❌ Booked\n\nReply with a date you want, e.g. Dec 6');
  }
}

// "Need a room", "do you have rooms", "room booking". Not questions about price, photos, facilities or an existing booking.
function isRoomEnquiry(t){
  t = String(t).toLowerCase();
  if(t.length > 80 || /price|rate|rent|cost|charge|how much|how many|photo|pic|video|image|cancel|confirm|my (room )?booking|clean|service|\bac\b|bath/.test(t)) return false;
  return /\b(need|want|looking for|do you have|have you got|any|book)\b[^.?!]{0,30}\brooms?\b|\brooms?\b[^.?!]{0,20}\b(available|availability|booking|needed|required|vacant|free)\b/.test(t)
    || /(റൂം|മുറി)[^.?!]{0,30}(ഉണ്ടോ|വേണം|കിട്ടുമോ|ഒഴിവ|ബുക്ക്)/.test(t);
}

// ===== WAYANAD TIME AND WEATHER (v9) =====
// Forecast from MET Norway (yr.no): free, no key, up to 9 days ahead. They ask for credit in the message and for
// the app to say who it is (User-Agent), and not to ask again before the forecast has expired.
const WEATHER_URL = 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=11.5600&lon=76.1300';
let _weather = {until: 0, days: null};
function wayanadNow(){
  return new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata', weekday:'long', day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit', hour12:true}).format(new Date());
}
function isTimeQuestion(t){
  return /\b(what(?:'?s| is)? (?:the )?(?:current |local )?time (?:is it|now|there|in (?:wayanad|india|kerala))|what(?:'?s| is) the (?:current |local )?time\s*\??$|(?:current|local) time|time now)\b|\bwhat(?:'?s| is) the time\s*\??$|സമയം എത്ര|ഇപ്പോൾ സമയം|ഇപ്പോള്‍ സമയം/i.test(String(t).trim());
}
// A message that also asks to book or about free dates goes to the calendar, not the weather.
function isWeatherQuestion(t){
  return /\b(weather|climate|rain|rains|rainy|raining|temperature|forecast|monsoon)\b|കാലാവസ്ഥ|മഴ/i.test(t) && !/\b(book|booking|available|availability|vacancy|price|rate)\b/i.test(t);
}
function summariseWeather(series){
  const days = {};
  series.forEach(function(x, i){
    const day = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata'}).format(new Date(x.time));
    const temp = x.data && x.data.instant && x.data.instant.details && x.data.instant.details.air_temperature;
    const d = days[day] = days[day] || {min: 99, max: -99, rain: 0};
    if(typeof temp === 'number'){ d.min = Math.min(d.min, temp); d.max = Math.max(d.max, temp); }
    const gap = series[i+1] ? (new Date(series[i+1].time) - new Date(x.time)) / 3600000 : 6;
    const next = gap <= 1 ? x.data.next_1_hours : x.data.next_6_hours;
    d.rain += (next && next.details && next.details.precipitation_amount) || 0;
  });
  return days;
}
async function getWeather(){
  if(_weather.days && Date.now() < _weather.until) return _weather.days;
  const r = await MYHTTP.get(WEATHER_URL, {timeout: 8000, headers:{'User-Agent': 'PachappHearty/9.0 ' + WEBSITE}});
  const exp = new Date((r.headers && r.headers.expires) || 0).getTime() || 0;
  _weather = {until: Math.max(exp, Date.now() + 30*60000), days: summariseWeather(r.data.properties.timeseries)};
  return _weather.days;
}
function weatherLine(day, w){
  const rain = w.rain < 0.5 ? 'no rain expected' : w.rain < 5 ? 'light rain possible' : w.rain < 20 ? 'rain expected' : 'heavy rain expected';
  return day.toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'short'}) + ': ' + Math.round(w.min) + ' to ' + Math.round(w.max) + '°C, ' + rain;
}
async function weatherReply(dates){
  const today = todayLocal();
  let days;
  try{ days = await getWeather(); }
  catch(e){ console.log('WEATHER ERROR ' + apiErr(e)); return 'Sorry, I cannot check the weather just now. For the weather at the villa, please call caretaker ' + CARETAKER_NAME + ' at ' + CARETAKER_PHONE + '.'; }
  const want = [];
  if(dates && dates.length){ const end = dates[1] || dates[0]; for(let d = dates[0]; d <= end && want.length < 9; d = addDays(d, 1)) want.push(d); }
  else for(let i = 0; i < 3; i++) want.push(addDays(today, i));
  const lines = want.filter(function(d){ return days[toISO(d)] && days[toISO(d)].max > -99; }).map(function(d){ return weatherLine(d, days[toISO(d)]); });
  if(!lines.length) return 'The forecast covers only about the next 9 days, so I cannot see ' + fmt(want[0]) + ' yet. Please ask me again closer to the date.';
  return 'Weather in Meppadi, Wayanad:\n\n' + lines.join('\n') + '\n\nForecast: MET Norway (yr.no)';
}

// ===== PAYMENT SAFETY (v9.5) =====
// On 30 Dec 2026 the AI invented a UPI ID and a QR code for a guest. Since then:
// 1. Every payment question gets the fixed text below. The AI never answers it.
// 2. Every AI reply and translation is checked. A UPI ID, email, QR, link, phone or account number that is not on our own list is never sent.
// 3. sendText checks every message once more just before it goes out.
const PAYMENT_TEXT = 'You can pay the advance in our booking form. Turn on "Pay Advance" there to see our QR code and the exact amount:\n' + BOOKING_FORM + '\n\nPlease pay only with the QR code in that form. Do not pay to any other UPI ID or QR code.\n\nThe advance is not refundable. For help with payment, WhatsApp / Call ' + QR_HELP_PHONE + '.';
const PAYMENT_TEXT_ML = 'ഞങ്ങളുടെ ബുക്കിംഗ് ഫോമിൽ അഡ്വാൻസ് അടയ്ക്കാം. അതിൽ "Pay Advance" ഓൺ ചെയ്താൽ ഞങ്ങളുടെ QR കോഡും കൃത്യമായ തുകയും കാണാം:\n' + BOOKING_FORM + '\n\nദയവായി ആ ഫോമിലെ QR കോഡിലേക്ക് മാത്രം പണം അയയ്ക്കുക. മറ്റൊരു UPI ID-യിലേക്കോ QR കോഡിലേക്കോ പണം അയയ്ക്കരുത്.\n\nഅഡ്വാൻസ് തിരികെ ലഭിക്കില്ല. പേയ്മെന്റ് സഹായത്തിന് WhatsApp / Call ' + QR_HELP_PHONE + '.';
const ASK_PERSON_TEXT = 'For this, please call caretaker ' + CARETAKER_NAME + ' at ' + CARETAKER_PHONE + '. He will help you.';
const PAY_WORDS = /(?<![a-z])(?:qr|utr|upi|g ?pay|google ?pay|phone ?pe|pay ?tm|bhim|ifsc|swift code|bank (?:account|details|transfer)|account (?:number|no|details)|payment link|scan (?:and|to|&) pay)(?![a-z])|ക്യു ?ആർ|ക്യൂ ?ആർ|ക്യുആര്‍|യു ?പി ?ഐ|ഗൂഗിൾ ?പേ|ജി ?പേ|ഫോൺ ?പേ|പേ ?ടിഎം|പേടിഎം|അക്കൗണ്ട് നമ്പ|ബാങ്ക് അക്കൗണ്ട്/i;
const PAY_QUESTION = /(?<![a-z])(?:(?:how|where) (?:can|do|should|to|shall)(?: i| we)? (?:pay|send (?:the )?(?:money|advance|payment))|(?:pay|send|transfer) (?:the |an )?(?:advance|money|amount)|payment (?:method|option|details|mode)s?|international payment|payment international)(?![a-z])|പേയ്‌?മെന്റ്|പേയ്‌?മെൻ്റ്|പണം (?:അയ|അട)|അഡ്വാൻസ്|(?<![a-z])(?:paisa|cash|advance) (?:engane|evide|ayakk|adakk)/i;
function isPaymentQuestion(t){ return PAY_WORDS.test(t) || PAY_QUESTION.test(t); }
function paymentText(m){ return m && m.lang === 'ml' ? PAYMENT_TEXT_ML : PAYMENT_TEXT; }

const SAFE_HOSTS = new Set([BOOKING_FORM, WEBSITE, 'https://pachapp.green'].map(function(u){ return new URL(u).host; }));
const SAFE_PHONES = [QR_HELP_PHONE, CARETAKER_PHONE, '+971 52 910 0668'].map(function(p){ return p.replace(/\D/g, ''); });
// Says what is wrong with a text, or '' when it holds only our own links and numbers.
function unsafeContact(text){
  let t = String(text || '').normalize('NFKC').replace(/[\u200B-\u200F\u2060\uFEFF]/g, '')
    .replace(/[\u0966-\u096F\u0D66-\u0D6F\u0BE6-\u0BEF\u0C66-\u0C6F\u0CE6-\u0CEF\u0660-\u0669]/g, function(c){ const n = c.charCodeAt(0); return String(n >= 0x0966 ? (n - 0x0966) % 0x80 : n - 0x0660); });
  t = t.split(ALBUM_LINK).join(' ');
  if(/!\[|\bupi:|\bdata:image/i.test(t)) return 'picture or payment link';
  if(/[^\s@]\s?@\s?[a-z]/i.test(t)) return 'UPI ID or email';
  for(const m of t.matchAll(/([a-z][a-z0-9+.-]*):\/\/([^\s/?#)\]]*)/gi)){ if(m[1].toLowerCase() !== 'https' || !SAFE_HOSTS.has(m[2].toLowerCase())) return 'link'; }
  const rest = t.replace(/https:\/\/\S+/gi, ' ');
  for(const m of rest.matchAll(/(?<![\w.-])((?:[a-z0-9-]+\.)+(?:com|in|org|net|green|me|io|co|app|link|ly|page|shop|site|online|info|gl|ws|ae|uk|us|biz|xyz))(?![a-z0-9-])/gi)){ if(!SAFE_HOSTS.has(m[1].toLowerCase())) return 'link'; }
  const noDates = rest.replace(/\b\d{4}-\d{1,2}-\d{1,2}\b|\b\d{1,2}[-\/.]\d{1,2}[-\/.]\d{2,4}\b/g, ' x ');
  for(const m of noDates.matchAll(/\+?\d(?:[\s().-]{0,2}\d){8,}/g)){
    const d = m[0].replace(/\D/g, '').replace(/^0+/, '');
    if(!SAFE_PHONES.some(function(p){ return d === p || (d.length >= 9 && p.endsWith(d)); })) return 'phone or account number';
  }
  return '';
}
// Checks an answer written by the AI. Anything about paying is replaced by our own text.
function safeAiReply(out, m){
  if(!out) return out;
  if(PAY_WORDS.test(out)){ console.log('AI REPLY REPLACED: payment'); return paymentText(m); }
  const why = unsafeContact(out);
  if(why){ console.log('AI REPLY BLOCKED: ' + why); return ASK_PERSON_TEXT; }
  return out;
}

// ===== GROK - Hearty - Reply in same language as guest =====
let groqReady = false;
if (GROQ_API_KEY || GEMINI_API_KEY) { groqReady = true; console.log('GROQ READY:true'); } else { console.log('GROQ READY:false - GROQ_API_KEY missing'); }
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
console.log('ALERTS: caretaker ' + (ALERT_PHONE ? 'yes' : 'no') + ', owner WhatsApp ' + (OWNER_PHONE ? 'yes' : 'no') + ', owner email ' + (mailer ? 'yes' : 'NOT SET') + ' | alert template: ' + (ALERT_TEMPLATE || 'NOT SET') + ' | guest template: ' + (GUEST_TEMPLATE || 'NOT SET') + ' | Airbnb calendar: ' + (AIRBNB_ICAL_URLS.length ? AIRBNB_ICAL_URLS.length + ' links' : 'NOT SET') + ' | owner page: ' + (String(process.env.OWNER_PASSWORD || '').length >= 8 ? 'on' : 'off'));
console.log('VOICE ENGINE: ' + (STT_PROVIDER === 'gemini' && GEMINI_API_KEY ? 'gemini (' + GEMINI_STT_MODEL + '), Groq as backup' : 'groq whisper') + ' | REPLY ENGINE: ' + (CHAT_PROVIDER === 'gemini' && GEMINI_API_KEY ? 'gemini (' + GEMINI_MODEL + '), Groq as backup' : 'groq (' + GROQ_MODEL + ')'));
const OTHER_SCRIPT = /[\u0400-\u04FF\u0600-\u06FF\u0900-\u0DFF\u0E00-\u0E7F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;
async function grokReply(userText, mem){
  if(!groqReady) return null;
  const guestIsEnglish = !!(mem && mem.lang === 'en');
  const guestIsMalayalam = /[\u0D00-\u0D7F]/.test(userText) || !!(mem && mem.lang === 'ml');
  const guestIsOther = !!(mem && mem.lang === 'other');
  const langRule = guestIsOther
    ? ' LANGUAGE RULE: Reply in simple English. The system translates your reply into the guest language afterwards.'
    : guestIsMalayalam
    ? ' LANGUAGE RULE (very important): The guest wrote in Malayalam. Reply ONLY in Malayalam script. Do NOT reply in Hindi, Tamil, Telugu, Kannada or any other language. Keep names, prices and links exactly as they are.'
    : guestIsEnglish
    ? ' LANGUAGE RULE (very important): The guest wrote in English. Reply ONLY in English, even if earlier messages were in another language.'
    : ' LANGUAGE RULE (very important): Reply in the SAME language and style the guest used. If the guest wrote English, reply in English. If the guest wrote Malayalam using English letters, reply the same way in English letters. If the guest writes in any other language than English or Malayalam, reply in simple English.';
  const systemPrompt = 'You are Hearty, the AI Assist of Pachapp!!! You work for Pachapp Pool Villa, Wayanad. Talk like a warm human, relaxed, friendly. Never invent facilities. Only use these true facts: ' + AMENITIES_SUMMARY + ' Booking form: ' + BOOKING_FORM + ' PAYMENT RULE (very important): Never write a UPI ID, QR code, bank account, payment link, web link, email or phone number. If the guest asks how to pay, say only that the QR code is in the booking form.' + langRule + ' You can see the recent conversation, so understand short follow-ups like "and the next day?" from it.' + (mem && mem.checkin && mem.checkout ? ' The guest has already chosen ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' (the system checked these dates). You may mention them, but never say yourself that any date is available.' : '') + ' The date and time in Wayanad now: ' + wayanadNow() + '. CALENDAR RULE (very important): You cannot see the booking calendar. Never say that any date is available, free, vacant or booked. If the guest asks about dates, ask them to type exact dates like "Dec 20 to Dec 22" so the system can check.';
  async function ask(sys){
    return (await aiChat(sys, userText, (mem && mem.prior) || [])) || null;
  }
  try{
    let out = await ask(systemPrompt);
    // Malayalam guest but the answer is not in Malayalam: ask once more, more firmly
    if(guestIsMalayalam && out && !/[\u0D00-\u0D7F]/.test(out)){
      out = await ask(systemPrompt + ' Your previous answer was NOT in Malayalam. Answer again, ONLY in Malayalam script.');
    }
    // v9: English guest but the answer has another script in it: ask once more
    if(guestIsEnglish && out && OTHER_SCRIPT.test(out)){
      out = await ask(systemPrompt + ' Your previous answer was NOT in English. Answer again, ONLY in English.');
      if(out && OTHER_SCRIPT.test(out)) out = null;
    }
    const _dateish = /\d/.test(userText) || new RegExp(MONTH_RE, 'i').test(userText) || /weekend|tomorrow|today|next week|holiday|festival|christmas|new year|onam|vishu|diwali|eid/i.test(userText);
    if(out && _dateish && /(?:is|are|will be|still|currently|be)\s+(?:available|free|vacant|open)\b|available\s+(?:for|on|from)\b|\bvacant\b/i.test(out)){
      out = 'What dates are you planning? Please type them like: Dec 20 to Dec 22, and I will check the calendar for you.';
    }
    return safeAiReply(out, mem);
  }catch(e){ console.log('GROK ERROR ' + e.message); return null; }
}

// ===== SEND =====
async function sendText(to, body){
  if(!PHONE_NUMBER_ID || !WHATSAPP_TOKEN) console.log('MISSING ENV PHONE_NUMBER_ID or WHATSAPP_TOKEN');
  // v8.4: say clearly in the Logs whether WhatsApp accepted the message, and why not if it did not.
  try{
    const r = await MYHTTP.post('https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/messages', {messaging_product:'whatsapp', to:to, type:'text', text:{body:body}}, {timeout: 15000, headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
    const id = r && r.data && r.data.messages && r.data.messages[0] && r.data.messages[0].id;
    console.log('WHATSAPP ACCEPTED the reply' + (id ? ' (' + String(id).slice(-8) + ')' : ''));
  }catch(e){
    const d = e && e.response && e.response.data && e.response.data.error;
    console.log('WHATSAPP SEND FAILED: ' + (d ? 'code ' + d.code + ' | ' + String(d.message || '').slice(0, 250) : (e && e.message)));
    throw e;
  }
}
async function sendImage(to, link, caption){
  await MYHTTP.post('https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/messages', {messaging_product:'whatsapp', to:to, type:'image', image:{link:link, caption:caption||''}}, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
}

async function uploadImage(png){
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('type', 'image/png');
  form.append('file', new Blob([png], {type: 'image/png'}), 'calendar.png');
  const r = await MYHTTP.post('https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/media', form, {timeout: 15000, headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN}});
  if(!r.data || !r.data.id) throw new Error('WhatsApp did not take the picture');
  return r.data.id;
}
async function sendImageById(to, id, caption){
  await MYHTTP.post('https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/messages', {messaging_product:'whatsapp', to:to, type:'image', image:{id:id, caption:caption}}, {timeout: 15000, headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
}

// ===== VOICE FIX - Malayalam voice notes =====
// Whisper guesses the language by itself. Malayalam is often mistaken for Tamil, Telugu or Kannada.
// Step 1: transcribe normally. Step 2: if the result came out in Tamil / Telugu / Kannada script,
// transcribe the same voice note again, telling Whisper the language is Malayalam (ml).
const HAS_MALAYALAM = /[\u0D00-\u0D7F]/;
// Scripts that mean "the voice note was heard wrongly" at a Kerala resort: Bengali, Punjabi, Gujarati, Odia, Tamil, Telugu, Kannada.
// (Hindi / Devanagari is not on this list: real Hindi-speaking guests are left alone.)
const HAS_NEIGHBOUR_SCRIPT = /[\u0980-\u09FF\u0A00-\u0CFF]/;
// v8.2: Groq Whisper also hears Malayalam as Urdu / Arabic script. Used only for Groq backup results.
const WHISPER_SUSPECT = /[\u0600-\u06FF\u0980-\u09FF\u0A00-\u0CFF]/;
const UNCLEAR_VOICE_TEXT = 'ക്ഷമിക്കണം, ശബ്ദം വ്യക്തമായി കേൾക്കാൻ കഴിഞ്ഞില്ല. ദയവായി ഒന്നുകൂടി പറയുകയോ ടൈപ്പ് ചെയ്യുകയോ ചെയ്യാമോ?\n\nSorry, I could not hear that clearly. Please say it again, or type your message.';

const VOICE_ONLY_ML_EN_TEXT = 'ക്ഷമിക്കണം, വോയിസ് സന്ദേശങ്ങൾക്ക് മലയാളത്തിലും ഇംഗ്ലീഷിലും മാത്രമേ മറുപടി നൽകാൻ കഴിയൂ. നിങ്ങളുടെ ഭാഷയിൽ ടൈപ്പ് ചെയ്താൽ ആ ഭാഷയിൽ തന്നെ മറുപടി നൽകാം.\n\nSorry, I can answer voice messages only in Malayalam and English. Please type your message in your own language and I will reply in the same language.';
async function whisperTranscribe(audioBuffer, forceLang){
  const form = new FormData();
  form.append('file', new Blob([audioBuffer], {type:'audio/ogg'}), 'voice.ogg');
  form.append('model', 'whisper-large-v3');
  if(forceLang) form.append('language', forceLang);
  const tr = await MYHTTP.post('https://api.groq.com/openai/v1/audio/transcriptions', form, {headers:{Authorization:'Bearer ' + GROQ_API_KEY}});
  return ((tr.data && tr.data.text) || '').trim();
}
async function transcribeGuestVoice(audioBuffer, guestUsesMalayalam, langKnown){
  if(STT_PROVIDER === 'gemini' && GEMINI_API_KEY){
    try{
      const g1 = await geminiTranscribe(audioBuffer, guestUsesMalayalam ? 'likely' : '');
      if(g1){
        // v8.3: Malayalam is sometimes written in Hindi / Tamil / Kannada letters mixed with English words ("जनवरील room labikkumo?").
        // In that case only, ask Gemini which language was spoken. If it says Malayalam, transcribe again as Malayalam.
        const _otherIndic = /[\u0900-\u097F\u0980-\u0CFF]/.test(g1) && !/[\u0D00-\u0D7F]/.test(g1);
        const _latinWords = (g1.match(/[A-Za-z]{3,}/g) || []).length;
        if(_otherIndic && (_latinWords > 0 || guestUsesMalayalam)){
          try{
            const lang = await geminiAudioLanguage(audioBuffer);
            console.log('VOICE LANGUAGE CHECK: ' + lang);
            if(/malayalam/i.test(lang)){
              const g2 = await geminiTranscribe(audioBuffer, 'malayalam');
              if(g2 && /[\u0D00-\u0D7F]/.test(g2)) return {text: g2, how: 'gemini, checked as Malayalam'};
            }
          }catch(e){ console.log('VOICE LANGUAGE CHECK ERROR ' + geminiErr(e)); }
        }
        return {text: g1, how: 'gemini'};
      }
      console.log('GEMINI VOICE EMPTY - using Groq');
    }catch(e){ console.log('GEMINI VOICE ERROR ' + geminiErr(e) + ' - using Groq'); }
  }
  // Groq Whisper backup. Whisper often hears Malayalam as Tamil / Telugu / Kannada. A guest we do not know yet,
  // or one who used Malayalam before, gets one retry as Malayalam. A guest known to speak another language is left alone.
  const first = await whisperTranscribe(audioBuffer, null);
  const wrongScript = WHISPER_SUSPECT.test(first) || (guestUsesMalayalam && /[\u0900-\u097F]/.test(first));
  if(wrongScript && (guestUsesMalayalam || !langKnown)){
    try{
      const second = await whisperTranscribe(audioBuffer, 'ml');
      if(second && !WHISPER_SUSPECT.test(second)) return {text: second, how: 'retried as Malayalam'};
    }catch(e){ console.log('VOICE RETRY ERROR ' + e.message); }
    if(guestUsesMalayalam) return {text: first, how: 'auto', uncertain: true};
  }
  return {text: first, how: 'auto'};
}

// ===== LANGUAGE MEMORY - which language is this guest using? =====
// 'ml' = Malayalam script (typed or from a voice note), 'mllatin' = Malayalam in English letters, 'en' = English.
// Short messages such as "ok" or "Dec 20" do not change it, so a Malayalam guest stays a Malayalam guest.
const MANGLISH_WORDS = new Set(['undo','undoo','illa','ethra','ethre','enthu','entha','evide','evideya','venam','venda','cheyyam','cheyyan','ningal','ningalude','njan','njangal','ente','aanu','aano','alle','sheri','pinne','ivide','avide','okke','kittumo','kittum','tharamo','tharumo','parayu','parayamo','vilikku','varunnu','nalla','mathi','ellam','chilavu','kuttikal','thamasam']);
const SCRIPTS = [
  {code:'ml', name:'Malayalam', re:/[\u0D00-\u0D7F]/g}, {code:'ta', name:'Tamil', re:/[\u0B80-\u0BFF]/g}, {code:'te', name:'Telugu', re:/[\u0C00-\u0C7F]/g},
  {code:'kn', name:'Kannada', re:/[\u0C80-\u0CFF]/g}, {code:'hi', name:'Hindi', re:/[\u0900-\u097F]/g}, {code:'bn', name:'Bengali', re:/[\u0980-\u09FF]/g},
  {code:'pa', name:'Punjabi', re:/[\u0A00-\u0A7F]/g}, {code:'gu', name:'Gujarati', re:/[\u0A80-\u0AFF]/g}, {code:'or', name:'Odia', re:/[\u0B00-\u0B7F]/g},
  {code:'ar', name:'Arabic', re:/[\u0600-\u06FF]/g}, {code:'ru', name:'Russian', re:/[\u0400-\u04FF]/g}, {code:'zh', name:'Chinese', re:/[\u4E00-\u9FFF]/g},
  {code:'ja', name:'Japanese', re:/[\u3040-\u30FF]/g}, {code:'ko', name:'Korean', re:/[\uAC00-\uD7AF]/g}, {code:'th', name:'Thai', re:/[\u0E00-\u0E7F]/g}
];
const ENGLISH_COMMON = new Set(['a', 'about', 'additional', 'address', 'adult', 'adults', 'advance', 'after', 'again', 'all', 'already', 'also', 'am', 'an', 'and', 'another', 'any', 'anything', 'are', 'around', 'as', 'ask', 'at', 'availability', 'available', 'back', 'bathroom', 'bathrooms', 'be', 'beautiful', 'bed', 'beds', 'been', 'before', 'best', 'between', 'big', 'book', 'booked', 'booking', 'both', 'breakfast', 'but', 'by', 'can', 'cancel', 'cancellation', 'charge', 'charges', 'check', 'checkin', 'checkout', 'child', 'children', 'clean', 'close', 'closed', 'coffee', 'come', 'cost', 'could', 'date', 'dates', 'day', 'days', 'did', 'different', 'dinner', 'directions', 'distance', 'do', 'does', 'done', 'down', 'during', 'each', 'eight', 'evening', 'event', 'ever', 'every', 'everything', 'extra', 'family', 'far', 'few', 'find', 'first', 'five', 'food', 'for', 'four', 'free', 'friends', 'from', 'full', 'get', 'give', 'go', 'going', 'good', 'got', 'great', 'group', 'guest', 'guests', 'had', 'half', 'has', 'have', 'he', 'hello', 'her', 'here', 'hey', 'hi', 'high', 'his', 'holiday', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'just', 'kid', 'kids', 'kitchen', 'know', 'last', 'left', 'let', 'like', 'little', 'location', 'long', 'look', 'low', 'lunch', 'make', 'many', 'map', 'may', 'me', 'might', 'month', 'more', 'morning', 'most', 'much', 'must', 'my', 'near', 'nearby', 'need', 'never', 'new', 'next', 'nice', 'night', 'nights', 'nine', 'no', 'not', 'nothing', 'of', 'off', 'ok', 'okay', 'old', 'on', 'one', 'only', 'open', 'or', 'other', 'our', 'out', 'over', 'own', 'paid', 'parking', 'party', 'pay', 'payment', 'people', 'per', 'person', 'pet', 'pets', 'photo', 'photos', 'place', 'places', 'please', 'pool', 'price', 'prices', 'private', 'rate', 'rates', 'reach', 'refund', 'right', 'room', 'rooms', 'route', 'same', 'see', 'seven', 'shall', 'she', 'short', 'should', 'six', 'small', 'so', 'some', 'someone', 'something', 'stay', 'still', 'such', 'take', 'tea', 'tell', 'ten', 'than', 'thank', 'thanks', 'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'three', 'time', 'timing', 'timings', 'to', 'today', 'tomorrow', 'tonight', 'too', 'tourist', 'trip', 'two', 'under', 'up', 'us', 'use', 'vacation', 'very', 'vibe', 'view', 'views', 'villa', 'visit', 'visiting', 'want', 'was', 'we', 'week', 'weekend', 'were', 'what', 'when', 'where', 'whether', 'which', 'who', 'whom', 'why', 'wifi', 'will', 'with', 'would', 'yes', 'yet', 'you', 'your', 'yours']);
const ENGLISH_SHORT = new Set(['weather', 'climate', 'calendar', 'music', 'barbecue', 'campfire', 'karaoke', 'games', 'activities', 'amenities', 'facilities', 'rules', 'pickup', 'swimming', 'wayanad', 'caretaker', 'contact', 'help', 'images', 'pictures', 'video', 'videos', 'website', 'discount', 'rain', 'vacancy', 'details']);
const NEUTRAL_WORDS = new Set(['ok', 'okay', 'hi', 'hello', 'hey', 'yes', 'no', 'thanks', 'thank', 'you', 'please', 'good', 'morning', 'evening', 'night', 'to', 'and', 'may', 'on', 'wayanad']);
// Returns {lang:'ml'|'mllatin'|'en'|'other', name, re} for this message, or null when it is too short to tell.
async function detectGuest(text){
  const counts = SCRIPTS.map(function(sc){ const m = String(text).match(sc.re); return {sc: sc, n: m ? m.length : 0}; }).filter(function(x){ return x.n > 0; });
  if(counts.some(function(x){ return x.sc.code === 'ml'; })) return {lang:'ml', name:'Malayalam', re: /[\u0D00-\u0D7F]/};
  if(counts.length){
    counts.sort(function(a, b){ return b.n - a.n; });
    const sc = counts[0].sc; return {lang:'other', name: sc.name, re: new RegExp(sc.re.source)};
  }
  const words = String(text).toLowerCase().match(/[a-z]+/g) || [];
  const known = words.filter(function(w){ return ENGLISH_COMMON.has(w); }).length;
  // "undo" is also an English word: "Can I undo my booking" is English, "room undo" is Malayalam.
  const mostlyEnglish = words.length >= 4 && known / words.length >= 0.6;
  if(!mostlyEnglish && words.some(function(w){ return MANGLISH_WORDS.has(w); })) return {lang:'mllatin'};
  // v9: short English messages ("pool price?", "breakfast") also switch the reply to English.
  // Words every guest uses ("ok", "hi", "thanks") do not change the language.
  if(words.length && words.length < 3 && words.every(function(w){ return ENGLISH_COMMON.has(w) || ENGLISH_SHORT.has(w); }) && words.some(function(w){ return !NEUTRAL_WORDS.has(w); })) return {lang:'en'};
  if(words.length >= 3){
    const eng = words.filter(function(w){ return ENGLISH_COMMON.has(w); }).length;
    if(eng / words.length >= 0.15 || words.length < 4) return {lang:'en'};
    // Looks like another language written in English letters (Spanish, French, Hinglish ...): ask the AI once.
    try{
      const out = await aiChat('Name the language of the guest message. Answer with only the English name of the language, for example: English, Spanish, French, German, Arabic. If it is an Indian language written in English letters, answer for example: Hindi (English letters). If unsure, answer English.', text, [], true);
      const name = String(out || '').replace(/[^A-Za-z() ]/g, '').trim();
      if(!name || /^english/i.test(name)) return {lang:'en'};
      if(/^malayalam/i.test(name)) return {lang:'mllatin'};
      return {lang:'other', name: name, re: null};
    }catch(e){ console.log('LANGUAGE CHECK ERROR ' + e.message); return {lang:'en'}; }
  }
  return null;
}
// Guest message in another language -> English, so dates, prices and quick answers work the same for every language.
async function toEnglish(text, name){
  try{
    const out = await aiChat('Translate the villa guest message below from ' + name + ' into simple English. Write all numbers and dates with normal digits (for example Dec 24, 3 nights). Keep names. Do not answer the message and do not add anything. Output only the English translation.', text, [], true);
    return out ? out.trim() : text;
  }catch(e){ console.log('TO-ENGLISH ERROR ' + e.message); return text; }
}
async function groqChat(sys, user, prior){
  const turns = buildTurns(prior, user).map(function(t){ return {role: t.role === 'user' ? 'user' : 'assistant', content: t.text}; });
  const _t0 = Date.now();
  const r = await MYHTTP.post('https://api.groq.com/openai/v1/chat/completions', {model: GROQ_MODEL, messages: [{role:'system', content: sys}].concat(turns)}, {timeout: 20000, headers:{Authorization:'Bearer ' + GROQ_API_KEY, 'Content-Type':'application/json'}});
  console.log('TIMING groq ' + (Date.now() - _t0) + ' ms');
  const out = r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message && r.data.choices[0].message.content;
  return out ? out.trim() : null;
}
// ===== GEMINI (optional) - voice and replies, with Groq as the backup =====
function geminiText(r){
  const c = r && r.data && r.data.candidates && r.data.candidates[0] && r.data.candidates[0].content;
  const parts = (c && c.parts) || [];
  return parts.map(function(p){ return (p && p.text) || ''; }).join('').trim();
}
function geminiErr(e){
  const d = e && e.response && e.response.data;
  return (d && d.error && d.error.message) ? String(d.error.message).slice(0, 200) : String((e && e.message) || e);
}
// v7.1: Gemini gets a time limit. If it is slow, the bot moves on to Groq instead of making the guest wait.
const GEMINI_TIMEOUT_MS = parseInt(process.env.GEMINI_TIMEOUT_MS || '8000', 10);
async function geminiGenerate(model, body){
  const t0 = Date.now();
  try{
    const r = await MYHTTP.post('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', body, {timeout: GEMINI_TIMEOUT_MS, headers:{'x-goog-api-key': GEMINI_API_KEY, 'Content-Type':'application/json'}});
    console.log('TIMING gemini ' + model + ' ' + (Date.now() - t0) + ' ms');
    return r;
  }catch(e){ console.log('TIMING gemini ' + model + ' FAILED after ' + (Date.now() - t0) + ' ms'); throw e; }
}
async function geminiTranscribe(audioBuffer, hint){
  let prompt = 'Transcribe this WhatsApp voice message exactly as spoken. Write the words in the language and script the speaker used: Malayalam in Malayalam script, Tamil in Tamil script, Telugu in Telugu script, Kannada in Kannada script, Hindi in Devanagari, English in English, and the same for any other language. If the speaker mixes languages, keep the mix. Do not translate and do not add comments. Output only the transcript.';
  if(hint === 'malayalam') prompt += ' The speaker is speaking Malayalam.';
  if(hint === 'likely') prompt += ' This guest has used Malayalam before, so Malayalam is likely, but write whatever language is actually spoken.';
  const body = {contents:[{parts:[{text: prompt}, {inline_data:{mime_type:'audio/ogg', data: Buffer.from(audioBuffer).toString('base64')}}]}]};
  const models = [GEMINI_STT_MODEL].concat(GEMINI_STT_FALLBACK.filter(function(m){ return m !== GEMINI_STT_MODEL; })).slice(0, 2);
  let lastErr = null;
  for(const m of models){
    try{ const out = geminiText(await geminiGenerate(m, body)); if(out) return out; }
    catch(e){ lastErr = e; console.log('GEMINI VOICE MODEL ' + m + ' FAILED: ' + geminiErr(e)); }
  }
  if(lastErr) throw lastErr;
  return '';
}
async function geminiAudioLanguage(audioBuffer){
  const body = {contents:[{parts:[{text: 'Which language is spoken in this voice message? Answer with one word only: Malayalam, Hindi, Tamil, Telugu, Kannada, English, or Other.'}, {inline_data:{mime_type:'audio/ogg', data: Buffer.from(audioBuffer).toString('base64')}}]}]};
  return geminiText(await geminiGenerate(GEMINI_STT_MODEL, body));
}
async function geminiChat(sys, user, prior){
  const contents = buildTurns(prior, user).map(function(t){ return {role: t.role === 'user' ? 'user' : 'model', parts:[{text: t.text}]}; });
  const r = await geminiGenerate(GEMINI_MODEL, {systemInstruction:{parts:[{text: sys}]}, contents: contents});
  return geminiText(r);
}
// Every reply and translation goes through here: Gemini if switched on, otherwise (or if Gemini fails) Groq.
async function aiChat(sys, user, prior, forTranslation){
  if(GEMINI_API_KEY && (CHAT_PROVIDER === 'gemini' || (forTranslation && TRANSLATE_PROVIDER === 'gemini'))){
    try{ const out = await geminiChat(sys, user, prior); if(out) return out; console.log('GEMINI REPLY EMPTY - using Groq'); }
    catch(e){ console.log('GEMINI REPLY ERROR ' + geminiErr(e) + ' - using Groq'); }
  }
  return groqChat(sys, user, prior);
}

// Fixed English replies (dates, prices, calendar ...) are translated for Malayalam guests.
// Safety: if the translation is not Malayalam, or any price, number or link has gone missing,
// the original English is sent instead. A wrong price is never sent.
async function translateForGuest(msg, langName, scriptRe){
  langName = langName || 'Malayalam'; if(scriptRe === undefined) scriptRe = /[\u0D00-\u0D7F]/;
  if(!groqReady) return msg;
  try{
    const keep = [];
    const masked = msg.replace(/^Week \d+:.*$/gm, function(m){ keep.push(m); return '[[W' + (keep.length - 1) + ']]'; });
    const sys = 'You translate messages for a villa guest. Translate the message below into natural, polite, simple ' + langName + (scriptRe ? ' written in its own script' : ', using the same writing style (letters) as the guest') + '. Keep every number, price, date, time, phone number, link, emoji and mark such as the green tick and red cross exactly as written (never convert digits to local numerals). Keep placeholders like [[W0]] exactly as they are. Keep the line breaks. Do not add, remove or explain anything. Output only the translation.';
    let out = await aiChat(sys, masked, [], true);
    if(!out || (scriptRe && !scriptRe.test(out))) return msg;
    for(let i = 0; i < keep.length; i++){
      if(out.indexOf('[[W' + i + ']]') === -1) return msg;
      out = out.replace('[[W' + i + ']]', keep[i]);
    }
    const mustKeep = (masked.replace(/\[\[W\d+\]\]/g, '').match(/https?:\/\/\S+|\d[\d,.]*/g) || []).map(function(t){ return t.replace(/[.,]+$/, ''); });
    for(const t of mustKeep){ if(t && out.indexOf(t) === -1) return msg; }
    const why = unsafeContact(out);
    if(why){ console.log('TRANSLATION BLOCKED: ' + why); return msg; }
    return out;
  }catch(e){ console.log('TRANSLATE ERROR ' + e.message); return msg; }
}

// ===== AMENITIES - Simple answers =====
function getAmenitiesAnswer(text){
  const t = text.toLowerCase();
  if(has(t, 'pool')) return POOL_INFO;
  if(has(t, 'how many') && has(t, 'room')) return ROOMS_INFO;
  if(has(t, 'breakfast') || has(t, 'food') || has(t, 'dinner') || has(t, 'tea') || has(t, 'coffee')) return FOOD_INFO;
 
if(has(t, 'game')) return GAMES;
  if(has(t, 'activit')) return ACTIVITIES;
  if(has(t, 'facility') || has(t, 'facilities') || has(t, 'amenit')) return FACILITIES;
  if(has(t, 'barbecue') || has(t, 'bbq') || has(t, 'barbeque')) return PAID_BARBECUE;
  if(has(t, 'campfire') || has(t, 'camp fire')) return PAID_CAMPFIRE;
  
if(has(t, 'music') || has(t, 'guitar') || has(t, 'keyboard') || has(t, 'karaoke') || has(t, 'dolby') || has(t, 'atmos')) return MUSIC_SYSTEM + ' ' + MUSIC_RENT;
     
  if(has(t, 'timing') || has(t, 'time') || has(t, 'check-in') || has(t, 'checkin') || has(t, 'checkout') || has(t, 'check-out')) return 'Arrival: ' + CHECKIN + '\nDeparture: ' + CHECKOUT + '\n' + TIMINGS;
  if(has(t, 'rule')) return RULES;
  if(has(t, 'waterfall') || has(t, 'soochippara')) return 'Soochippara Waterfalls is nearby in Wayanad. ' + NEARBY;
  if(has(t, 'nearby') || has(t, 'near ') || has(t, 'place')) return NEARBY;
  if(has(t, 'parking')) return FACILITIES;
  if(has(t, 'pet')) return 'Pet friendly (Rs 1000 pet charge). ' + FACILITIES;
  return '';
}

// ===== WEBHOOK - Guest DM only =====
// v8.1: Meta resends a message if we do not answer 200 quickly. Slow replies (photos, AI) caused repeated photos and double answers.
// Now: answer Meta at once, ignore a message id we have already seen, then do the work.
const _seenMsg = new Map();
function seenBefore(id){
  if(!id) return false;
  if(_seenMsg.has(id)) return true;
  _seenMsg.set(id, Date.now());
  if(_seenMsg.size > 3000){ const cut = Date.now() - 3600000; _seenMsg.forEach(function(t, k){ if(t < cut) _seenMsg.delete(k); }); }
  return false;
}
app.post('/webhook', async (req,res)=>{
  let _guest = null;
  try{
    const entry = req.body.entry && req.body.entry[0];
    const changes = entry && entry.changes && entry.changes[0];
    const value = changes && changes.value;
    const msg = value && value.messages && value.messages[0];
    // v8.4: WhatsApp reports later whether a reply was really delivered. Show failures in the Logs.
    const _st = value && value.statuses && value.statuses[0];
    if(_st){
      const _er = _st.errors && _st.errors[0];
      if(_er) console.log('WHATSAPP DELIVERY FAILED: code ' + _er.code + ' | ' + String(_er.title || '') + ' | ' + String(_er.message || (_er.error_data && _er.error_data.details) || '').slice(0, 250));
      else console.log('WHATSAPP STATUS: ' + _st.status);
      return res.sendStatus(200);
    }
    if(!msg) return res.sendStatus(200);
    if(seenBefore(msg.id)){ console.log('DUPLICATE MESSAGE IGNORED ' + msg.id.slice(-8)); return res.sendStatus(200); }
    res.sendStatus(200); res = {sendStatus: function(){}};
    const from = msg.from;
    _guest = from;
    lastInbound[from] = Date.now();
    const mem = getMem(from);
    mem._t0 = Date.now();
    let text = '';
    let _voiceDet = null;
        if(msg.type === 'text'){ text = msg.text.body || '';
    } else if(msg.type === 'audio'){
      try{
        const mediaId = msg.audio && msg.audio.id;
        const mediaRes = await MYHTTP.get('https://graph.facebook.com/v22.0/' + mediaId, {headers:{Authorization:'Bearer '+WHATSAPP_TOKEN}});
        const mediaUrl = mediaRes.data && mediaRes.data.url;
        const audioRes = await MYHTTP.get(mediaUrl, {headers:{Authorization:'Bearer '+WHATSAPP_TOKEN}, responseType:'arraybuffer'});
        const tr = await transcribeGuestVoice(audioRes.data, mem.lang === 'ml', !!mem.lang);
        text = tr.text || '';
        if(!text){ await sendText(from, 'Voice message received - please type your dates, e.g. Dec 9'); return res.sendStatus(200); }
        console.log('VOICE TRANSCRIBED ' + from + ' [' + tr.how + '] : ' + text);
        if(tr.uncertain){ console.log('VOICE UNCLEAR - asked the guest to repeat'); await sendText(from, UNCLEAR_VOICE_TEXT); return res.sendStatus(200); }
        // v8.5: voice notes are answered only in Malayalam and English. Any other spoken language: ask the guest to type (typed text still works in every language).
        _voiceDet = await detectGuest(text);
        if(_voiceDet && _voiceDet.lang === 'other'){
          console.log('VOICE LANGUAGE NOT SUPPORTED (' + (_voiceDet.name || 'other') + ') - asked the guest to type | heard: ' + text.slice(0, 100));
          await sendText(from, VOICE_ONLY_ML_EN_TEXT); return res.sendStatus(200);
        }
      }catch(e){ console.log('VOICE ERROR ' + e.message); await sendText(from, 'Sorry, I could not hear your voice. Please type your message.'); return res.sendStatus(200); }
    } else { return res.sendStatus(200); }
    const _det = _voiceDet || await detectGuest(text);
    if(_det){ mem.lang = _det.lang; mem.langName = _det.name || ''; mem.langRe = _det.re || null; }
    mem.isMalayalam = (mem.lang === 'ml');
    // Another language (Tamil, Hindi, Spanish ...): understand it in English, answer in the guest's language (see the send step).
    if(_det && _det.lang === 'other'){
      const _orig = text; text = await toEnglish(text, mem.langName);
      console.log('LANGUAGE ' + mem.langName + ' | guest said: ' + _orig.slice(0, 120) + ' | understood as: ' + text.slice(0, 120));
    }
    mem.prior = (mem.history || []).filter(function(h){ return Date.now() - h.t < 6*3600*1000; }).slice(-6);
    rememberTurn(mem, 'user', text);
        const lower = text.toLowerCase();
    
        // ===== WHAT IS SPECIAL ABOUT PACHAPP (v8.6) =====
    const _isSpecialQ = /(what('?s| is| makes)?\s+(so\s+)?special(?!\s+(offer|discount|rate|price|package|deal|food|diet|request|occasion))|what makes|speciali?ty|unique|\busp\b|different from|stand out|better than (other|any)|why (pachapp|choose|should i|should we|stay)|prathyeka|\u0D2A\u0D4D\u0D30\u0D24\u0D4D\u0D2F\u0D47\u0D15\u0D24|\u0D35\u0D4D\u0D2F\u0D24\u0D4D\u0D2F\u0D38\u0D4D\u0D24|\u0D0E\u0D28\u0D4D\u0D24\u0D3E?\u0D23?\u0D4D?\s*\u0D35\u0D4D\u0D2F\u0D24\u0D4D\u0D2F\u0D3E\u0D38\u0D02|\u0D2E\u0D31\u0D4D\u0D31\u0D4D?\s*\u0D31\u0D3F\u0D38\u0D4B\u0D7C\u0D1F\u0D4D)/i.test(lower);
    if(_isSpecialQ){
      await sendText(from, SPECIAL_TEXT);
      return res.sendStatus(200);
    }

    // ===== TIME AND WEATHER IN WAYANAD (v9) =====
    if(isTimeQuestion(text)){ await sendText(from, 'The time in Wayanad now is ' + wayanadNow() + '.'); return res.sendStatus(200); }
    if(isWeatherQuestion(text)){ await sendText(from, await weatherReply(parseDates(text))); return res.sendStatus(200); }

        // ===== TOURIST PLACES - ALL QUESTIONS -> ONE ANSWER =====
    const _isTouristQ = has(lower, 'tourist') || has(lower, 'sightseeing') || has(lower, 'places to visit') || has(lower, 'places to see') || has(lower, 'tourist spots') || has(lower, 'attraction') || has(lower, 'best place') || has(lower, 'waterfall') || has(lower, 'tea plantation') || has(lower, 'view point') || has(lower, 'viewpoint') || has(lower, 'day trip') || (has(lower, 'nearby') && (has(lower, 'place') || has(lower, 'visit') || has(lower, 'see') || has(lower, 'do') || has(lower, 'go'))) || (has(lower, 'near by') && has(lower, 'place'));
    if(_isTouristQ){
      await sendText(from, 'Here are all tourist places near our villa:\nhttps://pachapp.green/here-around/\n\nWhat dates are you planning?');
      return res.sendStatus(200);
    }

    // Amenities - full list only for general question
    if(has(lower, 'amenit') || has(lower, 'facilit') || has(lower, 'what is there') || has(lower, 'whats there') || has(lower, 'what facilities')){
      await sendText(from, AMENITIES_SUMMARY + '\n\nWhat dates are you planning?');
      return res.sendStatus(200);
    }
    // Single amenity - short answer only
    if(has(lower, 'wifi') || has(lower, 'wi-fi')){ await sendText(from, 'Yes, Wi-Fi is available, free for all guests.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(has(lower, 'parking')){ await sendText(from, 'Yes, free parking for 6 cars.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(has(lower, 'pet')){ await sendText(from, 'Yes, pet friendly, Rs 1000 pet charge.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(has(lower, 'pool')){ await sendText(from, 'Yes, private pool available - the pool is a land art. Pool timings 7 AM to 10 PM.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(has(lower, 'kitchen')){ await sendText(from, 'Yes, private kitchen with stove, fridge, utensils, kettle.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(has(lower, 'breakfast') || has(lower, 'dinner') || has(lower, 'food')){ await sendText(from, 'Yes, free and paid Breakfast / Dinner available. Please inform in advance.\n\nWhat dates are you planning?'); return res.sendStatus(200); }    
           if(has(lower, 'album') || has(lower, 'which album') || has(lower, 'which music') || has(lower, 'youtube')){ await sendText(from, 'Host Uday Hue is a music composer. If he is there, he will play his own music album as live music.\n\nListen here: ' + ALBUM_LINK + '\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(has(lower, 'music') || has(lower, 'live music') || has(lower, 'dj') || has(lower, 'keyboard') || has(lower, 'guitar') || has(lower, 'instrument') || has(lower, 'karaoke') || has(lower, 'dolby') || has(lower, 'atmos')){ await sendText(from, 'Yes, live music till 11 PM. Host Uday Hue is a music composer - if he is there, he will play his own music album as live music. Dolby Atmos music system in the hall (only when the host is there) and a free Karaoke system with 1 microphone. Music instruments on Rent - Keyboard Rs 2000, Roland rhythm pad Rs 1000, Guitar Rs 1000. Music time: 7 PM to 11 PM. Ask which album for YouTube link.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(has(lower, 'host') || has(lower, 'owner') || has(lower, 'who is') || has(lower, 'whose villa')){ await sendText(from, 'Our hosts are Uday Hue, Reshma Uday, and Sarwaswa Uday. Host Uday Hue is a music composer.\n\nWhat dates are you planning?'); return res.sendStatus(200); }

    // Photos
    const isPickup = has(lower, 'pickup')
    if(!isPickup && (has(lower, 'photo') || has(lower, 'photos') || has(lower, 'image') || has(lower, 'images') || has(lower, 'pics') || has(lower, 'picture') || has(lower, 'pictures'))){
      if(has(lower, 'more')){
        if(mem.photoCount===0){
          mem.photoCount=1;
          for(const p of SECOND_PHOTOS){ try{ await sendImage(from,p); }catch(e){ console.log('SEND IMAGE FAIL ' + p); } }
          await sendText(from, 'Here are 4 more photos - 2 Rooms, 1 Pool, 1 Outdoor.\n\nWant all photos + videos? Type - more photos');
          return res.sendStatus(200);
        } else {
          mem.photoCount=2;
          await sendText(from, 'For all photos + videos, please visit our website:\n' + WEBSITE);
          return res.sendStatus(200);
        }
      } else {
        mem.photoCount=0;
        for(const p of FIRST_PHOTOS){ try{ await sendImage(from,p); }catch(e){ console.log('SEND IMAGE FAIL ' + p); } }
        await sendText(from, 'These are 3 photos - 1 Room, 1 Outdoor, 1 Pool.\n\nWant more photos? Type - more photos');
        return res.sendStatus(200);
      }
    }
    // Pickup
    if(isPickup){
      sendAlert(from, 'pickup or drop request', text);
      await sendText(from, 'For pickup / drop, please WhatsApp / Call ' + QR_HELP_PHONE + ' - Our team will check and confirm.');
      return res.sendStatus(200);
    }
    // Payment / QR
    if(isPaymentQuestion(text)){
      sendAlert(from, 'payment or QR question', text);
      await sendText(from, paymentText(mem));
      return res.sendStatus(200);
    }
       // Price - Full Villa only, form calculates total - if message also has a date, let Dates block handle it
    if((has(lower, 'price') || has(lower, 'rate') || has(lower, 'cost') || has(lower, 'how much') || has(lower, 'charge')) && parseDates(text).length===0){
      if(mem.checkin && mem.checkout){
        await sendText(from, 'For ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - Full Villa\nWeekday Rs 6400 / Weekend Rs 8000 / Festival-Holiday Rs 9600 for 8 people. Extra Rs 800 per head beyond 8.\n\nYou can calculate exact price in booking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
      } else {
        await sendText(from, 'Full Villa - Weekday Rs 6400 / Weekend Rs 8000 / Festival-Holiday Rs 9600 for 8 people. Extra Rs 800 per head beyond 8.\n\nWhat dates are you planning?');
      }
      return res.sendStatus(200);
    }

    // Asking for a room, no date yet: show the calendar picture (v9.8)
    if(!mem.checkin && isRoomEnquiry(text) && parseDates(text).length===0){
      await sendCalendar(from, todayLocal());
      return res.sendStatus(200);
    }
    // Calendar request, no date in the message
    if((has(lower, 'calendar') || has(lower, 'calender') || has(lower, 'availab') || has(lower, 'free')) && parseDates(text).length===0){
      await sendCalendar(from, todayLocal());
      return res.sendStatus(200);
    }
    // Amenities - with booked-date fix
    const amen = getAmenitiesAnswer(text);
    if(amen){
      if(mem.checkin && mem.checkout){
        const avail = await checkAvailability(mem.checkin, mem.checkout);
        if(!avail){
          const _wanted = mem.checkin;
          mem.checkin=null; mem.checkout=null; mem.villaType='';
          await sendCalendar(from, _wanted, 'Sorry, that date is already booked ❌');
          return res.sendStatus(200);
        }
        await sendText(from, 'Yes - Still AVAILABLE for ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - Full Villa.\n\n' + amen + '\n\nBooking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
        return res.sendStatus(200);
      }
      await sendText(from, amen + '\n\nWhat dates are you planning?');
      return res.sendStatus(200);
    }
        // Dates + Availability + Calendar if booked - FIXED: never save booked date
    const dates = parseDates(text);
    if(dates.length>=1){
      const cin = dates[0];
      const cout = dates[1] || addDays(cin, 1);
      const _t0 = todayLocal();
      if(cin < _t0){
        const _mn = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const _ex = new Date(_t0.getTime() + 10*86400000);
        const _exTxt = _mn[_ex.getMonth()] + ' ' + _ex.getDate();
        await sendText(from, 'Sorry, ' + fmt(cin) + ' has already passed.\n\nPlease send a new date, e.g. ' + _exTxt + '. If you meant next year, please include the year, e.g. ' + _exTxt + ' ' + (_ex.getFullYear() + 1) + '.');
        return res.sendStatus(200);
      }
      const avail = await checkAvailability(cin, cout);
      if(!avail){
        mem.checkin=null; mem.checkout=null; mem.villaType='';
        const _span = cout - cin > 86400000 ? fmt(cin) + ' to ' + fmt(cout) + ' is not fully free' : fmt(cin) + ' is already booked';
        await sendCalendar(from, cin, 'Sorry, ' + _span + ' ❌');
        return res.sendStatus(200);
      }
      mem.checkin=cin; mem.checkout=cout; mem.villaType='Full Villa';
      await sendText(from, 'AVAILABLE for ' + fmt(cin) + ' to ' + fmt(cout) + ' - Full Villa.\nWeekday Rs 6400 / Weekend Rs 8000 / Festival-Holiday Rs 9600 for 8 people. Extra Rs 800 per head beyond 8.\n\nYou can calculate exact price in booking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
      return res.sendStatus(200);
    }
    // Other ways of asking for the calendar, no date in the message
    if((has(lower, 'avail') || has(lower, 'vacan') || has(lower, 'vacca') || lower === 'room' || lower === 'room?' || has(lower, 'which dates')) && parseDates(text).length===0){
      await sendCalendar(from, todayLocal());
      return res.sendStatus(200);
    }
        // Vacancy / Pax - e.g. 14 adults 5 childrens - continuity, never ask date again if memory has date
    if(has(lower, 'vacan') || has(lower, 'adult') || has(lower, 'children') || has(lower, 'child') || has(lower, 'guest') || has(lower, 'pax') || has(lower, 'people') || has(lower, 'person')){
      if(mem.checkin && mem.checkout){
        const avail = await checkAvailability(mem.checkin, mem.checkout);
        if(!avail){
          const _wanted = mem.checkin;
          mem.checkin=null; mem.checkout=null; mem.villaType='';
          await sendCalendar(from, _wanted, 'Sorry, that date is already booked ❌');
          return res.sendStatus(200);
        }
        await sendText(from, 'Yes - Still AVAILABLE for ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - Full Villa' + (text.length <= 80 && !unsafeContact(text) ? ' for ' + text : '') + '.\n\nBooking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
        return res.sendStatus(200);
      }
      await sendText(from, 'What dates are you planning?');
      return res.sendStatus(200);
    }
    // Book
    if(has(lower, 'book') || has(lower, 'confirm') || has(lower, 'reserve')){
      if(mem.checkin && mem.checkout){
        await sendText(from, 'Great - Booking form for ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - Full Villa:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
      } else {
        await sendText(from, 'What dates are you planning?');
      }
      return res.sendStatus(200);
    }
    // Hi / Who are you
    if(has(lower, 'who are you') || lower === 'hi' || lower === 'hello' || lower === 'hey' || lower.startsWith('hi ') || lower.startsWith('hello ')){
      await sendText(from, 'Hi, I am Hearty! the AI Assist of Pachapp!!!');
      return res.sendStatus(200);
    }
        // Help / Caretaker / Directions - always Sreejith, never QR number
    if(has(lower, 'help') || has(lower, 'caretaker') || has(lower, 'care taker') || has(lower, 'assistance') || has(lower, 'help line') || has(lower, 'helpline') || has(lower, 'contact') || has(lower, 'call us') || has(lower, 'direction') || has(lower, 'how to reach') || has(lower, 'reach') || has(lower, 'location') || has(lower, 'address') || has(lower, 'guide')){
      if(/(?<![a-z])(help|caretaker|care taker|assistance|helpline|call us|contact)/.test(lower)) sendAlert(from, 'guest asked for help or the caretaker', text);
      await sendText(from, 'For any assistance, please call caretaker Sreejith at +91 89436 66911. He is available 24/7 and will guide you step-by-step.');
      return res.sendStatus(200);
    }
    // Grok fallback - same language
      const reply = await grokReply(text, mem);
    if(reply){ await sendText(from, reply); }
    else { sendAlert(from, 'Hearty could not answer', text); await sendText(from, 'What dates are you planning?'); }
    return res.sendStatus(200);
  }catch(e){
    console.log('WEBHOOK ERROR ' + e.message);
    try{ const _d = e && e.response && e.response.data && e.response.data.error; if(_d) console.log('META/API SAYS: code ' + _d.code + ' | ' + String(_d.message || '').slice(0, 220)); }catch(_x){}
    if(_guest){ sendAlert(_guest, 'Hearty had an error', ''); try{ await sendText(_guest, TROUBLE_TEXT); }catch(_e){ console.log('TROUBLE MESSAGE FAILED ' + _e.message); } }
    return res.sendStatus(200);
  }
});

// Webhook verify
app.get('/webhook', (req,res)=>{
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if(mode === 'subscribe' && token === VERIFY_TOKEN){ return res.status(200).send(challenge); }
  return res.sendStatus(403);
});

app.get('/', (req,res)=>{ res.send('Pachapp AI Live - CLEAN - Guest DM Only - ' + VERSION); });
// ===== BOOKINGS: SAVE, ALERTS, OWNER PAGE (v9) =====
// API - Booking form availability - uses same Airtable check as DM
app.get('/api/check-availability', async (req,res)=>{
  try{
    const checkin = req.query.checkin || '';
    const checkout = req.query.checkout || '';
    if(!checkin || !checkout){ return res.json({available:true}); }
    const cin = parseDay(checkin);
    let cout = parseDay(checkout);
    if(!cin || !cout || cout < cin) return res.json({available:false, error:'Please check the dates.'});
    if(cout.getTime() === cin.getTime()) cout = addDays(cin, 1);
    return res.json({available: await checkAvailability(cin, cout, true)});
  }catch(e){ console.log('FORM CHECK ERROR ' + e.message); return res.json({available:false, error:'Could not verify availability right now. Please try again in a few minutes.'}); }
});

function normalPhone(p){
  let d = String(p || '').replace(/\D/g, '').replace(/^00/, '');
  if(/^0[6-9]\d{9}$/.test(d)) d = d.slice(1);
  if(/^[6-9]\d{9}$/.test(d)) d = '91' + d;
  return d.length >= 11 && d.length <= 15 ? d : '';
}
function money(v){ const n = Math.round(Number(v)); return n > 0 && n < 10000000 ? n : 0; }
function tableUrl(){ return 'https://api.airtable.com/v0/' + AIRTABLE_BASE_ID + '/' + encodeURIComponent(AIRTABLE_TABLE); }
function airtableHeaders(){ return {timeout: 15000, headers:{Authorization:'Bearer ' + AIRTABLE_TOKEN, 'Content-Type':'application/json'}}; }

// Saves one booking. The main columns are always saved. The extra ones (Guests, Total, Advance, Breakfast, Notes, Source)
// are saved when the column exists in Airtable. A missing column never stops a booking; it is listed on the owner page.
const missingColumns = new Set();
async function createBookingRow(core, extra){
  const more = {};
  for(const k of Object.keys(extra)){ if(extra[k] !== '' && extra[k] !== 0 && extra[k] != null) more[k] = extra[k]; }
  while(Object.keys(more).length){
    try{
      const r = await MYHTTP.post(tableUrl(), {records:[{fields: Object.assign({}, core, more)}], typecast: true}, airtableHeaders());
      return r.data.records[0].id;
    }catch(e){
      const status = e && e.response && e.response.status;
      const m = apiErr(e);
      console.log('AIRTABLE SAVE WITH DETAILS FAILED ' + m);
      if(status !== 422) throw e;
      const bad = Object.keys(more).find(function(k){ return m.indexOf('"' + k + '"') !== -1; });
      if(!bad) break;
      delete more[bad]; missingColumns.add(bad);
    }
  }
  const r = await MYHTTP.post(tableUrl(), {records:[{fields: core}], typecast: true}, airtableHeaders());
  return r.data.records[0].id;
}
// One booking at a time, so two guests pressing "Confirm" together cannot both get the same date.
let _bookingQueue = Promise.resolve();
function oneAtATime(job){ const p = _bookingQueue.then(job, job); _bookingQueue = p.catch(function(){}); return p; }

async function saveBooking(b, status){
  const cin = parseDay(b.checkin);
  const n = parseInt(b.nights, 10);
  let cout = b.checkout ? parseDay(b.checkout) : (cin && n > 0 ? addDays(cin, n) : null);
  if(!cin || !cout) return {ok:false, error:'Please check the check-in and check-out dates.'};
  if(cout < cin) return {ok:false, error:'The check-out date is before the check-in date.'};
  if(cout.getTime() === cin.getTime()) cout = addDays(cin, 1);
  if(cin < todayLocal()) return {ok:false, error:'The check-in date has already passed.'};
  const nights = Math.round((cout - cin) / 86400000);
  if(nights > 30) return {ok:false, error:'A booking can be 30 nights at most. Please check the dates.'};
  try{
    if(!(await checkAvailability(cin, cout, true))) return {ok:false, error:'Sorry, these dates are already booked. Please choose other dates.'};
  }catch(e){ console.log('BOOKING CHECK ERROR ' + apiErr(e)); return {ok:false, error:'Could not verify availability right now. Please try again in a few minutes.'}; }
  const d = {name: oneLine(b.name || 'Guest', 80), phone: String(b.phone || '').slice(0, 30), utr: String(b.utr || '').slice(0, 60), guests: String(b.guests || '').slice(0, 300),
    total: money(b.total), advance: money(b.advance), breakfast: String(b.breakfast || '').slice(0, 10), notes: String(b.notes || '').slice(0, 1000), source: String(b.source || '').slice(0, 40), cin: cin, cout: cout, nights: nights};
  d.id = await createBookingRow({Name: d.name, Phone: d.phone, Checkin: toISO(cin), Checkout: toISO(cout), Nights: nights, Status: status, UTR: d.utr},
    {Guests: d.guests, Total: d.total, Advance: d.advance, Breakfast: d.breakfast, Notes: d.notes, Source: d.source});
  _bookingsCache = {at: 0, records: null};
  return {ok:true, d: d};
}
function bookingLine(d){
  return d.name + ' | ' + d.phone + ' | ' + fmt(d.cin) + ' to ' + fmt(d.cout) + ' (' + d.nights + (d.nights === 1 ? ' night)' : ' nights)')
    + (d.guests ? ' | ' + oneLine(d.guests, 250) : '') + (d.total ? ' | Total Rs ' + d.total : '') + (d.advance ? ' | Advance Rs ' + d.advance : '') + (d.utr ? ' | UTR ' + d.utr : '')
    + (d.notes && d.guests.indexOf(d.notes) === -1 ? ' | Notes: ' + oneLine(d.notes, 200) : '');
}
// The booking form is open to everyone, so the number of "we received your booking" messages per day is limited.
let _guestSends = {day: '', total: 0, per: {}};
async function confirmToGuest(d){
  const to = normalPhone(d.phone);
  if(!to){ console.log('GUEST CONFIRMATION SKIPPED: phone number not usable'); return; }
  const day = toISO(todayLocal());
  if(_guestSends.day !== day) _guestSends = {day: day, total: 0, per: {}};
  if(_guestSends.total >= 40 || (_guestSends.per[to] || 0) >= 2){ console.log('GUEST CONFIRMATION SKIPPED: daily limit'); return; }
  _guestSends.total++; _guestSends.per[to] = (_guestSends.per[to] || 0) + 1;
  // Only letters from the name go out, so nobody can send links or adverts through the form.
  const name = (d.name.replace(/[^\p{L}\p{M} ]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 30)) || 'Guest';
  const body = 'Hello ' + name + ', we received your booking request at Pachapp Pool Villa.\n\nCheck-in: ' + fmt(d.cin) + ', ' + CHECKIN + '\nCheck-out: ' + fmt(d.cout) + ', ' + CHECKOUT + '\n\nWe will check the advance payment and then confirm your stay. For help, call caretaker ' + CARETAKER_NAME + ' at ' + CARETAKER_PHONE + '.';
  if(canSendText(to)){ try{ await sendText(to, body); return; }catch(e){ console.log('GUEST CONFIRMATION TEXT FAILED ' + apiErr(e)); } }
  await notify(to, body, GUEST_TEMPLATE, GUEST_TEMPLATE_LANG, [name, fmt(d.cin), fmt(d.cout)]);
}

// API - Booking form save to Airtable, then alert the owner and the caretaker, and tell the guest
app.post('/api/bookings', async (req,res)=>{
  try{
    const b = req.body || {};
    if(!AIRTABLE_TOKEN) return res.json({ok:false, error:'Airtable not configured'});
    if(!(b.checkin || b.date || b.Checkin) || !(b.checkout || b.Checkout)) return res.json({ok:false, error:'Missing checkin/checkout'});
    const guests = b.guests || (b.pax ? b.pax + ' guests' + (b.couples ? ' (couples)' : '') : '');
    const out = await oneAtATime(function(){ return saveBooking({checkin: b.checkin || b.date || b.Checkin, checkout: b.checkout || b.Checkout, name: b.name || b.guestName, phone: b.phone, utr: b.utr, guests: guests, total: b.total, advance: b.advance, breakfast: b.breakfast, notes: b.notes, source: b.source || 'Form'}, 'Pending - Waiting for Verification'); });
    if(!out.ok) return res.json(out);
    res.json({ok:true, id: out.d.id});
    const line = 'New booking request, payment not checked yet | ' + bookingLine(out.d);
    const wa = normalPhone(out.d.phone);
    const todo = 'What to do:\n1. Check the payment in your bank.\n2. Close these dates in Airbnb.\n3. Message the guest' + (wa ? ': https://wa.me/' + wa : '.') + '\n4. In Airtable, change Status to Confirmed.';
    Promise.all([alertOwner('New booking: ' + out.d.name + ', ' + fmt(out.d.cin) + ' to ' + fmt(out.d.cout), line, todo), alertPeople([ALERT_PHONE], line)]).catch(function(e){ console.log('BOOKING ALERT ERROR ' + apiErr(e)); });
    confirmToGuest(out.d).catch(function(e){ console.log('GUEST CONFIRMATION ERROR ' + apiErr(e)); });
  }catch(e){ console.log('AIRTABLE BOOKING ERROR ' + apiErr(e)); if(!res.headersSent) return res.json({ok:false, error:'The booking could not be saved. Please try again in a few minutes.'}); }
});

// ----- Owner page: /owner -----
// Off until OWNER_PASSWORD (8 or more characters) is set in Render. Nothing here can delete a booking.
const OWNER_PASSWORD = process.env.OWNER_PASSWORD || '';
const _tries = {hour: 0, all: 0, per: {}};
function ownerOnly(req, res, next){
  res.header('Cache-Control', 'no-store');
  if(OWNER_PASSWORD.length < 8) return res.status(503).json({ok:false, error:'This page is not switched on yet.'});
  const hour = Math.floor(Date.now() / 3600000);
  if(_tries.hour !== hour){ _tries.hour = hour; _tries.all = 0; _tries.per = {}; }
  const ip = String(req.headers['x-forwarded-for'] || req.ip);
  if(_tries.all >= 100 || (_tries.per[ip] || 0) >= 8) return res.status(429).json({ok:false, error:'Too many wrong tries. Please wait one hour.'});
  let sent = ''; try{ sent = decodeURIComponent(String(req.headers['x-owner-password'] || '')); }catch(e){}
  const h = function(x){ return crypto.createHash('sha256').update(String(x)).digest(); };
  if(!crypto.timingSafeEqual(h(sent), h(OWNER_PASSWORD))){
    _tries.all++; _tries.per[ip] = (_tries.per[ip] || 0) + 1;
    return res.status(401).json({ok:false, error:'Wrong password.'});
  }
  next();
}
app.get('/owner', (req,res)=>{ res.header('X-Robots-Tag', 'noindex'); res.sendFile(path.join(__dirname, 'owner.html')); });
app.post('/api/owner/list', ownerOnly, async (req,res)=>{
  try{
    const records = await fetchAllBookings(true);
    const today = todayLocal();
    const waiting = new Set(uncheckedPayments(records).map(function(r){ return r.id; }));
    // Airbnb repeats dates it took from our own calendar link. Those are not listed twice.
    const own = new Set(records.filter(function(r){ return !r.airbnb; }).map(function(r){ const b = bookingDates(r.fields || {}); return b ? +b.eIn + '|' + +b.eOut : ''; }));
    const bookings = records.filter(function(r){ return !r.airbnb || !own.has(+parseDay(r.fields.Checkin) + '|' + +parseDay(r.fields.Checkout)); }).map(function(r){ return {r: r, b: bookingDates(r.fields || {})}; })
      .filter(function(x){ return x.b && x.b.eOut >= today; }).sort(function(a, b){ return a.b.eIn - b.b.eIn; })
      .map(function(x){ const f = x.r.fields; return {id: x.r.id, name: String(f.Name || 'No name'), phone: String(f.Phone || ''), from: fmt(x.b.eIn), to: fmt(x.b.eOut), nights: Math.round((x.b.eOut - x.b.eIn) / 86400000), guests: String(f.Guests || ''), notes: String(f.Notes || ''), total: money(f.Total), advance: money(f.Advance), utr: String(f.UTR || ''), status: String(f.Status || ''), unchecked: waiting.has(x.r.id)}; });
    return res.json({ok:true, bookings: bookings, problems: badRows(records).concat(airbnbClashes(records)), airbnbError: _airbnb.error ? 'Airbnb calendar did not answer. Hearty is using ' + (_airbnb.okAt ? 'an older copy.' : 'Airtable only.') : '', missingColumns: Array.from(missingColumns), ownerAlerts: !!(OWNER_PHONE || mailer)});
  }catch(e){ console.log('OWNER LIST ERROR ' + apiErr(e)); return res.json({ok:false, error:'Airtable did not answer. Please try again.'}); }
});
app.post('/api/owner/add', ownerOnly, async (req,res)=>{
  try{
    const b = req.body || {};
    const n = parseInt(b.nights, 10);
    if(!String(b.name || '').trim()) return res.json({ok:false, error:'Please enter the guest name.'});
    if(!(n >= 1 && n <= 30)) return res.json({ok:false, error:'Nights must be 1 to 30.'});
    const out = await oneAtATime(function(){ return saveBooking({checkin: b.checkin, nights: n, name: b.name, phone: b.phone, guests: b.guests, total: b.total, advance: b.advance, notes: b.notes, source: 'Owner page'}, 'Confirmed'); });
    if(!out.ok) return res.json(out);
    res.json({ok:true, from: fmt(out.d.cin), to: fmt(out.d.cout)});
    alertPeople([ALERT_PHONE], 'New booking added by the owner | ' + bookingLine(out.d)).catch(function(e){ console.log('BOOKING ALERT ERROR ' + apiErr(e)); });
  }catch(e){ console.log('OWNER ADD ERROR ' + apiErr(e)); if(!res.headersSent) return res.json({ok:false, error:'The booking could not be saved. Please try again.'}); }
});
app.post('/api/owner/paid', ownerOnly, async (req,res)=>{
  try{
    const id = String((req.body || {}).id || '');
    const row = uncheckedPayments(await fetchAllBookings(true)).find(function(r){ return r.id === id; });
    if(!row) return res.json({ok:false, error:'This booking is not waiting for a payment check.'});
    await MYHTTP.patch(tableUrl() + '/' + id, {fields:{Status:'Confirmed'}, typecast: true}, airtableHeaders());
    _bookingsCache = {at: 0, records: null};
    return res.json({ok:true});
  }catch(e){ console.log('OWNER PAID ERROR ' + apiErr(e)); return res.json({ok:false, error:'Could not save. Please try again.'}); }
});

// ===== EXPENSE FORM (v9.3) - page /expenses, for the caretaker =====
// Off until EXPENSE_KEY (12 or more letters and numbers) is set in Render. The link is /expenses#KEY.
// It can only add one row to the Airtable table Expenses. It cannot read, change or delete anything.
const EXPENSE_KEY = String(process.env.EXPENSE_KEY || '').trim();
// These hold several entries (what + amount): the sum goes to the column, the lines to "<column> details".
const EXPENSE_LISTS = ['Grocery', 'Veg', 'Maintenance'];
const EXPENSE_FIELDS = ['KSEB', 'Petrol', 'Pool', 'Grocery', 'Veg', 'OD'];
const _expTries = {hour: 0, n: 0};
const _expDone = new Map();
app.get('/expenses', (req,res)=>{ res.header('X-Robots-Tag', 'noindex'); res.sendFile(path.join(__dirname, 'expenses.html')); });
app.post('/api/expenses', async (req,res)=>{
  res.header('Cache-Control', 'no-store');
  if(EXPENSE_KEY.length < 12) return res.status(503).json({ok:false, error:'This page is not switched on yet.'});
  const hour = Math.floor(Date.now() / 3600000);
  if(_expTries.hour !== hour){ _expTries.hour = hour; _expTries.n = 0; }
  let sent = ''; try{ sent = decodeURIComponent(String(req.headers['x-expense-key'] || '')); }catch(e){}
  const h = function(x){ return crypto.createHash('sha256').update(String(x)).digest(); };
  if(!crypto.timingSafeEqual(h(sent), h(EXPENSE_KEY))){
    if(++_expTries.n > 200) return res.status(429).json({ok:false, error:'Please wait one hour and try again.'});
    return res.status(401).json({ok:false, error:'This link is not correct. Please open the link from the WhatsApp message again.'});
  }
  const b = req.body || {}; const id = String(b.id || '').slice(0, 60);
  try{
    const day = /^\d{4}-\d{2}-\d{2}$/.test(String(b.date || '')) ? parseDay(b.date) : null;
    if(!day || day > todayLocal() || day < addDays(todayLocal(), -60)) return res.json({ok:false, error:'Please check the date.'});
    const fields = {Date: toISO(day)}; let total = 0;
    for(const k of EXPENSE_FIELDS){ const n = money(b[k]); if(n){ fields[k] = n; total += n; } }
    for(const k of EXPENSE_LISTS){
      // b.maintenance is what a page opened before v9.7 still sends.
      const raw = (b.items && b.items[k]) || (k === 'Maintenance' && b.maintenance);
      const items = (Array.isArray(raw) ? raw : []).slice(0, 30).map(function(x){ return {what: x && x.what ? oneLine(x.what, 60) : 'No description', amount: money(x && x.amount)}; }).filter(function(x){ return x.amount; });
      if(!items.length) continue;
      const sum = items.reduce(function(a, x){ return a + x.amount; }, 0);
      total += sum - (fields[k] || 0); fields[k] = sum;
      fields[k + ' details'] = items.map(function(x){ return x.what + ': ' + x.amount; }).join('\n');
    }
    if(!total) return res.json({ok:false, error:'Please type at least one amount.'});
    // The same form sent twice (weak signal, double tap) is saved once.
    if(!id || !_expDone.has(id)){
      const job = saveExpense(fields);
      if(id){ _expDone.set(id, job); if(_expDone.size > 200) _expDone.delete(_expDone.keys().next().value); }
      try{ await job; }catch(e){ if(id) _expDone.delete(id); throw e; }
    }else await _expDone.get(id);
    return res.json({ok:true, total: total});
  }catch(e){ console.log('EXPENSE SAVE ERROR ' + apiErr(e)); return res.json({ok:false, error:'Could not save. Nothing is lost. Please press Save again.'}); }
});
async function saveExpense(fields){
  const url = 'https://api.airtable.com/v0/' + AIRTABLE_BASE_ID + '/Expenses';
  const f = Object.assign({}, fields);
  for(;;){
    try{ await MYHTTP.post(url, {records:[{fields: f}]}, airtableHeaders()); break; }
    catch(e){
      // Without a "... details" text column the amounts are still saved, only the descriptions are not.
      const gone = e && e.response && e.response.status === 422 && EXPENSE_LISTS.map(function(k){ return k + ' details'; }).find(function(k){ return f[k] && apiErr(e).includes(k); });
      if(!gone) throw e;
      console.log('EXPENSES: the column "' + gone + '" is missing in Airtable'); delete f[gone];
    }
  }
  console.log('EXPENSE SAVED for ' + fields.Date);
}

// ----- Every night at 10:30 PM (India): send the caretaker the link of the expense form (v9.6) -----
// Off until EXPENSE_KEY and EXPENSE_TEMPLATE (the approved Meta template) are both set in Render.
const EXPENSE_TEMPLATE = String(process.env.EXPENSE_TEMPLATE || '').trim();
const EXPENSE_TEMPLATE_LANG = process.env.EXPENSE_TEMPLATE_LANG || 'en';
const EXPENSE_PAGE = 'https://pachapp-ai-1.onrender.com/expenses#';
let _expenseSentDay = '';
async function expenseReminder(now){
  if(EXPENSE_KEY.length < 12 || !EXPENSE_TEMPLATE) return false;
  const t = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).formatToParts(now || new Date()).reduce(function(a, x){ a[x.type] = x.value; return a; }, {});
  const day = t.year + '-' + t.month + '-' + t.day;
  // 10:30 to 10:59 PM, so a short restart of the server does not lose the message.
  if(t.hour !== '22' || +t.minute < 30 || _expenseSentDay === day) return false;
  _expenseSentDay = day;
  const link = EXPENSE_PAGE + encodeURIComponent(EXPENSE_KEY);
  const free = canSendText(ALERT_PHONE);
  const way = await notify(ALERT_PHONE, 'Hello ' + CARETAKER_NAME + ', please fill in today\'s expenses for Pachapp Pool Villa here:\n' + link + '\n\nIf there were no expenses today, you can ignore this message.', EXPENSE_TEMPLATE, EXPENSE_TEMPLATE_LANG, [link]);
  console.log('EXPENSE FORM MESSAGE ' + (way || 'FAILED'));
  // Plain text outside the 24 hours does not arrive, so the owner is told.
  if(way !== 'template' && !(way === 'text' && free)) await emailOwner('Expense form not sent to ' + CARETAKER_NAME, 'WhatsApp did not accept tonight\'s expense form message to ' + CARETAKER_NAME + '. Please send the form link by hand today.');
  return way;
}

// ----- Every 30 minutes: warn the owner about wrong dates. Once a day after 9 AM (India): payments not checked yet. -----
const _warned = new Set();
let _lastReminder = '';
let _airbnbWarnedAt = 0;
const _startedAt = Date.now();
async function ownerCheck(now){
  try{
    const records = await fetchAllBookings(true);
    const bad = badRows(records).concat(airbnbClashes(records)).filter(function(x){ return !_warned.has(x.id + '|' + x.problem); });
    if(bad.length){
      bad.forEach(function(x){ _warned.add(x.id + '|' + x.problem); });
      const list = bad.slice(0, 5).map(function(x){ return x.name + ': ' + x.problem; }).join(' | ');
      console.log('BAD BOOKING ROWS: ' + list);
      await alertOwner('Please check a booking date', 'Please check these bookings in Airtable | ' + list);
    }
    if(_airbnb.error && Date.now() - Math.max(_airbnb.okAt, _airbnbWarnedAt, _startedAt) > 6*3600*1000){
      _airbnbWarnedAt = Date.now();
      await alertOwner('Airbnb calendar is not answering', 'The Airbnb calendar has not answered for some hours. Please check Airbnb for new bookings before you confirm a date.');
    }
    const hour = parseInt(new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Kolkata', hour:'2-digit', hour12:false}).format(now || new Date()), 10);
    const day = toISO(todayLocal());
    if(hour === 9 && _lastReminder !== day){
      _lastReminder = day;
      const wait = uncheckedPayments(records);
      if(wait.length){
        const list = wait.slice(0, 8).map(function(r){ return oneLine(r.fields.Name || 'Guest', 40) + ', ' + fmt(bookingDates(r.fields).eIn) + ', UTR ' + oneLine(r.fields.UTR, 40); }).join(' | ');
        console.log('PAYMENTS NOT CHECKED: ' + wait.length);
        await alertOwner('Payments to check: ' + wait.length, wait.length + (wait.length === 1 ? ' payment is' : ' payments are') + ' not checked yet | ' + list);
      }
    }
  }catch(e){ console.log('OWNER CHECK ERROR ' + apiErr(e)); }
}

// ===== SEND GUARD (v8) - tourist link + reply in the guest's language =====
const _oldSendText = sendText;
sendText = async function(to, msg){
  const _lowMsg = msg.toLowerCase();
  // Tourist - Kalpetta / 2 km without link -> link only
  // v8.6: the full facilities list also contains "2 km" - it must be sent as it is, not replaced by the tourist link.
  if( !msg.startsWith('Pachapp Pool Villa - Wayanad') && (_lowMsg.includes('kalpetta') || _lowMsg.includes('2 km') || _lowMsg.includes('2 kilometer') || _lowMsg.includes('tourist place')) && !_lowMsg.includes('here-around') ){
    msg = 'For tourist places nearby, please check here:\nhttps://pachapp.green/here-around/';
    return _oldSendText(to, msg);
  }
  return _oldSendText(to, await inGuestLanguage(to, msg));
};
async function inGuestLanguage(to, msg){
  const _g = memory[to];
  if(_g && _g.lang === 'ml' && !/[\u0D00-\u0D7F]/.test(msg)) return translateForGuest(msg, 'Malayalam', /[\u0D00-\u0D7F]/);
  if(_g && _g.lang === 'other' && _g.langName && !(_g.langRe && _g.langRe.test(msg))) return translateForGuest(msg, _g.langName, _g.langRe || null);
  return msg;
}

// v7: remember what Hearty said, so the next answer can use the conversation
const _guardedSend = sendText;
sendText = async function(to, msg){
  const why = unsafeContact(msg);
  if(why){ console.log('MESSAGE BLOCKED before sending: ' + why); msg = ASK_PERSON_TEXT; }
  rememberTurn(memory[to], 'model', msg);
  if(memory[to] && memory[to]._t0) console.log('TIMING reply ready ' + (Date.now() - memory[to]._t0) + ' ms after the guest message arrived');
  return _guardedSend(to, msg);
};

// ===== START =====
if(require.main === module){
  app.listen(PORT, ()=>{ console.log('Pachapp AI Live on ' + PORT + ' - ' + VERSION + ' - Guest DM Only'); });
  if(mailer) mailer.verify().then(function(){ console.log('EMAIL ALERTS READY'); }, function(e){ console.log('EMAIL ALERTS NOT WORKING: ' + String((e && e.message) || e).slice(0, 200)); });
  setTimeout(ownerCheck, 60000);
  setInterval(ownerCheck, 30*60000);
  setInterval(function(){ expenseReminder().catch(function(e){ console.log('EXPENSE FORM MESSAGE ERROR ' + apiErr(e)); }); }, 60000);
}
module.exports = {app, parseDates, parseDay, toISO, bookingDates, badRows, uncheckedPayments, detectGuest, normalPhone, summariseWeather, isTimeQuestion, isWeatherQuestion, ownerCheck, expenseReminder, todayLocal, addDays, _reset: function(){ _bookingsCache = {at: 0, records: null}; _airbnb.at = 0; }, parseIcal, unsafeContact, safeAiReply, isPaymentQuestion};
