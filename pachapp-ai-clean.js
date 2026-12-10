const MYEXPRESS = require('ex' + 'press');
const MYHTTP = require('ax' + 'ios');
const app = MYEXPRESS();
const PORT = process.env.PORT || 10000;
app.use(MYEXPRESS.json());
app.use(MYEXPRESS.static(__dirname));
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
const SECOND_PHOTOS = [GITHUB_BASE + 'room1.jpg', GITHUB_BASE + 'room2.jpg', GITHUB_BASE + 'room3.jpg', GITHUB_BASE + 'room4.jpg', GITHUB_BASE + 'pool1.jpg', GITHUB_BASE + 'pool2.jpg', GITHUB_BASE + 'pool3.jpg', GITHUB_BASE + 'outdoor1.jpg', GITHUB_BASE + 'outdoor2.jpg', GITHUB_BASE + 'outdoor3.jpg'];

const CHECKIN = '2 PM';
const CHECKOUT = '12 PM';
const MAX_GUESTS = 'Max 20 guests for Full Villa';
const ROOMS_INFO = '4 rooms, all King size beds, each room has attached bathroom, total 7 bathrooms. Bed linen, towels, toiletries provided. Extra mattress / extra person charge applies.';
const FACILITIES = 'Wi-Fi, CCTV, TV, Hot water, Filtered water, Free and Paid Breakfast / Dinner, Pet friendly (Rs 1000 pet charge), Free parking for 6 cars, Private Kitchen with stove, fridge, utensils, kettle (kettle in kitchen, not in room), Inverter for power backup, First aid kit, Fire extinguisher, Caretaker on call 24 hours, Housekeeping / Cleaning if asked';
const ACTIVITIES = 'Library (books inside villa), Art Gallery (Photography inside villa), Meeting hall inside villa for 20-40 people, Swimming pool, Pool Jacuzzi in pool';
const GAMES = 'Chess, Ludo, Snake and ladder, Carrom board, Badminton, Jumping rope';
const FOOD_INFO = 'Breakfast Free for Full Villa only. Dinner Paid Rs 250. Tea / Coffee Free and Paid options. Kettle in kitchen, not in room.';
const POOL_INFO = 'Pool Private, Depth 120 cm, Kids allowed with adult, Pool towels not provided, Pool Jacuzzi in pool, Working Yes. Pool: 8 AM to 11 PM. Please always enquire with the staff in charge.';
const PAID_BARBECUE = 'Barbecue - Free for self use, Rs 250 for staff assistance, Rs 750 per 1 Kg of Chicken Barbecue serving.';
const PAID_CAMPFIRE = 'Campfire - Rs 500.';
const MUSIC_RENT = 'Music instruments on Rent - Keyboard (Thomman 88 keys): Rs 2000, Roland rhythm pad: Rs 1000, Guitar (Washburn electric): Rs 1000, Tabla: Rs 1000.';
const TIMINGS = 'Starting time - Pool: 8 AM, Campfire: 7 PM, Music: 7 PM. Closing time - Pool: 11 PM, Music: 11 PM, Campfire: 11 PM, Grill: 11 PM. Swimming pool - please always enquire with the staff in charge.';
const RULES = 'Smoking allowed, but drinks and smokes not allowed in music rooms. Alcohol allowed. Party / DJ allowed, Music till 11 PM. Early check-in / Late check-out charge applies.';
const PIN_POINTS = '20% Advance mandatory. Advance is not refundable. Balance payments at check-in time. Please show your valid ID at arrival. Diseased are not allowed in the pool. No Outdoor Activities in bad weather.';
const NEARBY = 'All nearby within 2 km. Tea plantation view Yes, Mountain view Yes.';
const AMENITIES_SUMMARY = 'Pachapp Pool Villa - Wayanad\n\nArrival: ' + CHECKIN + '\nDeparture: ' + CHECKOUT + '\n\n' + MAX_GUESTS + '\n' + ROOMS_INFO + '\n\nFacilities: ' + FACILITIES + '\n\nActivities: ' + ACTIVITIES + '\n\nGames: ' + GAMES + '\n\nFood: ' + FOOD_INFO + '\n\nPool: ' + POOL_INFO + '\n\nPaid Activities: ' + PAID_BARBECUE + ' ' + PAID_CAMPFIRE + '\n\n' + MUSIC_RENT + '\n\nTimings: ' + TIMINGS + '\n\nRules: ' + RULES + '\n\nNearby: ' + NEARBY + '\n\nImportant: ' + PIN_POINTS;

// STEP 1 DONE - Next: Memory + Dates
// ===== MEMORY - Guest dates remembered in same chat =====
const memory = {};
function getMem(phone){ if(!memory[phone]) memory[phone]={photoCount:0}; return memory[phone]; }

// ===== DATES =====
function parseDates(text){
  const lower = text.toLowerCase();
  const today = new Date(); today.setHours(0,0,0,0);
  const tomorrow = new Date(today.getTime()+86400000);
  if(lower.includes('today') && lower.includes('tomorrow')){ return [today, tomorrow]; }
  if(lower.includes('today')){ return [today, tomorrow]; }
  if(lower.includes('tomorrow')){ return [tomorrow, new Date(tomorrow.getTime()+86400000)]; }
  const months = {jan:0, january:0, feb:1, february:1, mar:2, march:2, apr:3, april:3, may:4, jun:5, june:5, jul:6, july:6, aug:7, august:7, sep:8, sept:8, september:8, oct:9, october:9, nov:10, november:10, dec:11, december:11};
  const dates = [];
  const re1 = /(\d{1,2})\s*[\/\-\.]\s*(\d{1,2})/g;
  let m;
  while((m=re1.exec(lower))!==null){
    let d=parseInt(m[1],10), mo=parseInt(m[2],10)-1;
    if(mo>=0 && mo<12 && d>=1 && d<=31){
      let y=new Date().getFullYear();
      let dt=new Date(y,mo,d);
      if(dt < new Date(new Date().setHours(0,0,0,0))) dt.setFullYear(y+1);
      dates.push(dt);
    }
  }
  const parts = lower.replace(/,/g,' ').split(/\s+/);
  for(let i=0;i<parts.length;i++){
    if(months[parts[i]]!==undefined){
      let mo=months[parts[i]];
      let d=null;
      if(i>0 && /^\d{1,2}$/.test(parts[i-1])) d=parseInt(parts[i-1],10);
      else if(i+1<parts.length && /^\d{1,2}$/.test(parts[i+1])) d=parseInt(parts[i+1],10);
      if(d){ let y=new Date().getFullYear(); let dt=new Date(y,mo,d); if(dt < new Date(new Date().setHours(0,0,0,0))) dt.setFullYear(y+1); if(!dates.find(x=>x.getTime()===dt.getTime())) dates.push(dt); }
    }
  }
  return dates.sort((a,b)=>a-b);
}
function fmt(d){ return d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}); }
function toISO(d){ return d.toISOString().slice(0,10); }

// STEP 2 DONE - Next: Availability + Calendar
// ===== AVAILABILITY - Check Bookings table =====
// Fix 1: reads ALL bookings (Airtable hands over 100 at a time), not only the first 100.
// Fix 2: remembers the list for a few minutes, so Airtable is not called on every message.
// Fix 3: if Airtable cannot be reached, this raises an error. It no longer answers "available".
const BOOKINGS_CACHE_MS = 5 * 60 * 1000;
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
  _bookingsCache = {at: Date.now(), records: records};
  return records;
}
async function checkAvailability(checkin, checkout, fresh){
  const records = await fetchAllBookings(fresh);
  for(const r of records){
    const f = r.fields || {};
    if(f.Status === 'Cancelled') continue;
    const exIn = f.Checkin || f['Check-in'] || f.CheckIn || f.Date;
    const exOut = f.Checkout || f['Check-out'] || f.CheckOut;
    if(!exIn || !exOut) continue;
    const eIn = new Date(exIn), eOut = new Date(exOut);
    if(checkin < eOut && checkout > eIn) return false;
  }
  return true;
}

// ===== CALENDAR - Get booked days for a month =====
async function getBookedDaysForMonth(year, month){
  const records = await fetchAllBookings();
  const booked = new Set();
  for(const r of records){
    const f = r.fields || {};
    if(f.Status === 'Cancelled') continue;
    const exIn = f.Checkin || f['Check-in'] || f.CheckIn || f.Date;
    const exOut = f.Checkout || f['Check-out'] || f.CheckOut;
    if(!exIn || !exOut) continue;
    let d = new Date(exIn);
    const out = new Date(exOut);
    while(d < out){
      if(d.getFullYear()===year && d.getMonth()===month){
        booked.add(d.getDate());
      }
      d = new Date(d.getTime()+86400000);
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

// STEP 3 DONE - Next: Send + Voice + Grok
// ===== SEND =====
async function sendText(to, body){
  if(!PHONE_NUMBER_ID || !WHATSAPP_TOKEN) console.log('MISSING ENV PHONE_NUMBER_ID or WHATSAPP_TOKEN');
  await MYHTTP.post('https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/messages', {messaging_product:'whatsapp', to:to, type:'text', text:{body:body}}, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
}
async function sendImage(to, link, caption){
  await MYHTTP.post('https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/messages', {messaging_product:'whatsapp', to:to, type:'image', image:{link:link, caption:caption||''}}, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
}

// ===== VOICE - Transcribe voice to text - all languages auto-detect =====
async function transcribeVoice(mediaId){
  try{
    const metaRes = await MYHTTP.get('https://graph.facebook.com/v22.0/' + mediaId, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN}});
    const mediaUrl = metaRes.data.url;
    const audioRes = await MYHTTP.get(mediaUrl, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN}, responseType:'arraybuffer'});
    const form = new FormData();
    form.append('file', new Blob([audioRes.data], {type:'audio/ogg'}), 'voice.ogg');
    form.append('model', 'whisper-large-v3');
    const r = await MYHTTP.post('https://api.groq.com/openai/v1/audio/transcriptions', form, {headers:{Authorization:'Bearer ' + GROQ_API_KEY, ...form.getHeaders ? form.getHeaders() : {}}});
    return r.data && r.data.text ? r.data.text.trim() : '';
  }catch(e){ console.log('VOICE ERROR ' + e.message); return ''; }
}

// ===== GROK - Hearty - Reply in same language as guest =====
let groqReady = false;
if (GROQ_API_KEY) { groqReady = true; console.log('GROQ READY:true'); } else { console.log('GROQ READY:false - GROQ_API_KEY missing'); }
const GROQ_MODEL = 'openai/gpt-oss-20b';
async function grokReply(userText, mem){
  if(!groqReady) return null;
  const guestIsMalayalam = /[\u0D00-\u0D7F]/.test(userText);
  const langRule = guestIsMalayalam
    ? ' LANGUAGE RULE (very important): The guest wrote in Malayalam. Reply ONLY in Malayalam script. Do NOT reply in Hindi, Tamil, Telugu, Kannada or any other language. Keep names, prices and links exactly as they are.'
    : ' LANGUAGE RULE (very important): Reply in the SAME language and style the guest used. If the guest wrote English, reply in English. If the guest wrote Malayalam using English letters, reply the same way in English letters. Never switch to Hindi, Tamil or any other language unless the guest used it first.';
  const systemPrompt = 'You are Hearty, the AI Assist of Pachapp!!! You work for Pachapp Pool Villa, Wayanad. Talk like a warm human, relaxed, friendly. Never invent facilities. Only use these true facts: ' + AMENITIES_SUMMARY + ' Booking form: ' + BOOKING_FORM + ' Payment help: ' + QR_HELP_TEXT + langRule;
  async function ask(sys){
    const r = await MYHTTP.post('https://api.groq.com/openai/v1/chat/completions', {model: GROQ_MODEL, messages: [{role:'system', content: sys}, {role:'user', content: userText}]}, {headers:{Authorization:'Bearer ' + GROQ_API_KEY, 'Content-Type':'application/json'}});
    const out = r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message && r.data.choices[0].message.content;
    return out ? out.trim() : null;
  }
  try{
    let out = await ask(systemPrompt);
    // Malayalam guest but the answer is not in Malayalam: ask once more, more firmly
    if(guestIsMalayalam && out && !/[\u0D00-\u0D7F]/.test(out)){
      out = await ask(systemPrompt + ' Your previous answer was NOT in Malayalam. Answer again, ONLY in Malayalam script.');
    }
    return out;
  }catch(e){ console.log('GROK ERROR ' + e.message); return null; }
}

// STEP 4 DONE - Next: Amenities + Webhook - Final
// ===== SEND =====
async function sendText(to, body){
  if(!PHONE_NUMBER_ID || !WHATSAPP_TOKEN) console.log('MISSING ENV PHONE_NUMBER_ID or WHATSAPP_TOKEN');
  await MYHTTP.post('https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/messages', {messaging_product:'whatsapp', to:to, type:'text', text:{body:body}}, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
}
async function sendImage(to, link, caption){
  await MYHTTP.post('https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/messages', {messaging_product:'whatsapp', to:to, type:'image', image:{link:link, caption:caption||''}}, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
}

// ===== VOICE - Transcribe voice to text - all languages auto-detect =====
async function transcribeVoice(mediaId){
  try{
    const metaRes = await MYHTTP.get('https://graph.facebook.com/v22.0/' + mediaId, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN}});
    const mediaUrl = metaRes.data.url;
    const audioRes = await MYHTTP.get(mediaUrl, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN}, responseType:'arraybuffer'});
    const form = new FormData();
    form.append('file', new Blob([audioRes.data], {type:'audio/ogg'}), 'voice.ogg');
    form.append('model', 'whisper-large-v3');
    const r = await MYHTTP.post('https://api.groq.com/openai/v1/audio/transcriptions', form, {headers:{Authorization:'Bearer ' + GROQ_API_KEY, ...form.getHeaders ? form.getHeaders() : {}}});
    return r.data && r.data.text ? r.data.text.trim() : '';
  }catch(e){ console.log('VOICE ERROR ' + e.message); return ''; }
}



// STEP 4 DONE - Next: Amenities + Webhook - Final
// ===== VOICE FIX - Malayalam voice notes =====
// Whisper guesses the language by itself. Malayalam is often mistaken for Tamil, Telugu or Kannada.
// Step 1: transcribe normally. Step 2: if the result came out in Tamil / Telugu / Kannada script,
// transcribe the same voice note again, telling Whisper the language is Malayalam (ml).
const HAS_MALAYALAM = /[\u0D00-\u0D7F]/;
const HAS_NEIGHBOUR_SCRIPT = /[\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF]/;
async function whisperTranscribe(audioBuffer, forceLang){
  const form = new FormData();
  form.append('file', new Blob([audioBuffer], {type:'audio/ogg'}), 'voice.ogg');
  form.append('model', 'whisper-large-v3');
  if(forceLang) form.append('language', forceLang);
  const tr = await MYHTTP.post('https://api.groq.com/openai/v1/audio/transcriptions', form, {headers:{Authorization:'Bearer ' + GROQ_API_KEY}});
  return ((tr.data && tr.data.text) || '').trim();
}
async function transcribeGuestVoice(audioBuffer){
  const first = await whisperTranscribe(audioBuffer, null);
  if(HAS_NEIGHBOUR_SCRIPT.test(first)){
    try{
      const second = await whisperTranscribe(audioBuffer, 'ml');
      if(second) return {text: second, how: 'retried as Malayalam'};
    }catch(e){ console.log('VOICE RETRY ERROR ' + e.message); }
  }
  return {text: first, how: 'auto'};
}

// ===== AMENITIES - Simple answers =====
function getAmenitiesAnswer(text){
  const t = text.toLowerCase();
  if(t.includes('pool')) return POOL_INFO;
  if(t.includes('how many') && t.includes('room')) return ROOMS_INFO;
  if(t.includes('breakfast') || t.includes('food') || t.includes('dinner') || t.includes('tea') || t.includes('coffee')) return FOOD_INFO;
 
if(t.includes('game')) return GAMES;
  if(t.includes('activit')) return ACTIVITIES;
  if(t.includes('facility') || t.includes('facilities') || t.includes('amenit')) return FACILITIES;
  if(t.includes('barbecue') || t.includes('bbq') || t.includes('barbeque')) return PAID_BARBECUE;
  if(t.includes('campfire') || t.includes('camp fire')) return PAID_CAMPFIRE;
  
if(t.includes('music') || t.includes('guitar') || t.includes('keyboard')) return MUSIC_RENT;
     
  if(t.includes('timing') || t.includes('time') || t.includes('check-in') || t.includes('checkin') || t.includes('checkout') || t.includes('check-out')) return 'Arrival: ' + CHECKIN + '\nDeparture: ' + CHECKOUT + '\n' + TIMINGS;
  if(t.includes('rule')) return RULES;
  if(t.includes('waterfall') || t.includes('soochippara')) return 'Soochippara Waterfalls is nearby in Wayanad. ' + NEARBY;
  if(t.includes('nearby') || t.includes('near ') || t.includes('place')) return NEARBY;
  if(t.includes('parking')) return FACILITIES;
  if(t.includes('pet')) return 'Pet friendly (Rs 1000 pet charge). ' + FACILITIES;
  return '';
}

// ===== WEBHOOK - Guest DM only =====
app.post('/webhook', async (req,res)=>{
  let _guest = null;
  try{
    const entry = req.body.entry && req.body.entry[0];
    const changes = entry && entry.changes && entry.changes[0];
    const value = changes && changes.value;
    const msg = value && value.messages && value.messages[0];
    if(!msg) return res.sendStatus(200);
    const from = msg.from;
    _guest = from;
    const mem = getMem(from);
    let text = '';
        if(msg.type === 'text'){ text = msg.text.body || '';
    } else if(msg.type === 'audio'){
      try{
        const mediaId = msg.audio && msg.audio.id;
        const mediaRes = await MYHTTP.get('https://graph.facebook.com/v22.0/' + mediaId, {headers:{Authorization:'Bearer '+WHATSAPP_TOKEN}});
        const mediaUrl = mediaRes.data && mediaRes.data.url;
        const audioRes = await MYHTTP.get(mediaUrl, {headers:{Authorization:'Bearer '+WHATSAPP_TOKEN}, responseType:'arraybuffer'});
        const tr = await transcribeGuestVoice(audioRes.data);
        text = tr.text || '';
        if(!text){ await sendText(from, 'Voice message received - please type your dates, e.g. Dec 9'); return res.sendStatus(200); }
        console.log('VOICE TRANSCRIBED ' + from + ' [' + tr.how + '] : ' + text);
      }catch(e){ console.log('VOICE ERROR ' + e.message); await sendText(from, 'Sorry, I could not hear your voice. Please type your message.'); return res.sendStatus(200); }
    } else { return res.sendStatus(200); }
    mem.isMalayalam = /[\u0D00-\u0D7F]/.test(text);
        const lower = text.toLowerCase();
    
        // ===== CONFUSION CHECK - Malayalam mixed with other Indian language -> English =====
    const _hasMalayalam = /[\u0D00-\u0D7F]/.test(text);
    const _hasOtherIndian = /[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0980-\u09FF]/.test(text);
    if(_hasMalayalam && _hasOtherIndian){
      await sendText(from, 'I am confused between Malayalam and another Indian language.\n\nPlease Type in English.');
      return res.sendStatus(200);
    }    // ===== TOURIST PLACES - ALL QUESTIONS -> ONE ANSWER =====
    const _isTouristQ = lower.includes('tourist') || lower.includes('sightseeing') || lower.includes('places to visit') || lower.includes('places to see') || lower.includes('tourist spots') || lower.includes('attraction') || lower.includes('best place') || lower.includes('waterfall') || lower.includes('tea plantation') || lower.includes('view point') || lower.includes('viewpoint') || lower.includes('day trip') || (lower.includes('nearby') && (lower.includes('place') || lower.includes('visit') || lower.includes('see') || lower.includes('do') || lower.includes('go'))) || (lower.includes('near by') && lower.includes('place'));
    if(_isTouristQ){
      await sendText(from, 'Here are all tourist places near our villa:\nhttps://pachapp.green/here-around/\n\nWhat dates are you planning?');
      return res.sendStatus(200);
    }

    // Amenities - full list only for general question
    // Amenities - full list only for general question
    if(lower.includes('amenit') || lower.includes('facilit') || lower.includes('what is there') || lower.includes('whats there') || lower.includes('what facilities')){
      await sendText(from, AMENITIES_SUMMARY + '\n\nWhat dates are you planning?');
      return res.sendStatus(200);
    }
    // Single amenity - short answer only
    if(lower.includes('wifi') || lower.includes('wi-fi')){ await sendText(from, 'Yes, Wi-Fi is available, free for all guests.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(lower.includes('parking')){ await sendText(from, 'Yes, free parking for 6 cars.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(lower.includes('pet')){ await sendText(from, 'Yes, pet friendly, Rs 1000 pet charge.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(lower.includes('pool')){ await sendText(from, 'Yes, private pool available. Pool timings 7 AM to 7 PM.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(lower.includes('kitchen')){ await sendText(from, 'Yes, private kitchen with stove, fridge, utensils, kettle.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(lower.includes('breakfast') || lower.includes('dinner') || lower.includes('food')){ await sendText(from, 'Yes, free and paid Breakfast / Dinner available. Please inform in advance.\n\nWhat dates are you planning?'); return res.sendStatus(200); }    
           if(lower.includes('album') || lower.includes('which album') || lower.includes('which music') || lower.includes('youtube')){ await sendText(from, 'Host Uday Hue is a music composer. If he is there, he will play his own music album as live music.\n\nListen here: https://www.youtube.com/watch?v=7hxF0l5uJZM&list=RD7hxF0l5uJZM&start_radio=1\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(lower.includes('music') || lower.includes('live music') || lower.includes('dj') || lower.includes('keyboard') || lower.includes('guitar') || lower.includes('instrument')){ await sendText(from, 'Yes, live music till 11 PM. Host Uday Hue is a music composer - if he is there, he will play his own music album as live music. Music instruments on Rent - Keyboard Rs 2000, Roland rhythm pad Rs 1000, Guitar Rs 1000. Music time: 7 PM to 11 PM. Ask which album for YouTube link.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    if(lower.includes('host') || lower.includes('owner') || lower.includes('who is') || lower.includes('whose villa')){ await sendText(from, 'Our hosts are Uday Hue, Reshma Uday, and Sarwaswa Uday. Host Uday Hue is a music composer.\n\nWhat dates are you planning?'); return res.sendStatus(200); }

    // Photos
    const isPickup = lower.includes('pickup')
    if(!isPickup && (lower.includes('photo') || lower.includes('photos') || lower.includes('image') || lower.includes('images') || lower.includes('pics') || lower.includes('picture') || lower.includes('pictures'))){
      if(lower.includes('more')){
        if(mem.photoCount===0){
          mem.photoCount=1;
          for(const p of SECOND_PHOTOS){ try{ await sendImage(from,p); }catch(e){ console.log('SEND IMAGE FAIL ' + p); } }
          await sendText(from, 'These are 10 photos - 4 Rooms, 3 Pool, 3 Outdoor.\n\nWant all photos + videos? Type - more photos');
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
      await sendText(from, 'For pickup / drop, please WhatsApp / Call ' + QR_HELP_PHONE + ' - Our team will check and confirm.');
      return res.sendStatus(200);
    }
    // Payment / QR
    if(lower.includes('qr') || lower.includes('utr') || (lower.includes('payment') && lower.includes('international'))){
      await sendText(from, QR_HELP_TEXT + '\n\n' + PIN_POINTS);
      return res.sendStatus(200);
    }
       // Price - Full Villa only, form calculates total - if message also has a date, let Dates block handle it
    if((lower.includes('price') || lower.includes('rate') || lower.includes('cost') || lower.includes('how much') || lower.includes('charge')) && parseDates(text).length===0){
      if(mem.checkin && mem.checkout){
        await sendText(from, 'For ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - Full Villa\nWeekday Rs 6400 / Weekend Rs 8000 / Festival-Holiday Rs 9600 for 8 people. Extra Rs 800 per head beyond 8.\n\nYou can calculate exact price in booking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
      } else {
        await sendText(from, 'Full Villa - Weekday Rs 6400 / Weekend Rs 8000 / Festival-Holiday Rs 9600 for 8 people. Extra Rs 800 per head beyond 8.\n\nWhat dates are you planning?');
      }
      return res.sendStatus(200);
    }

// STEP 5A DONE - Next: 5B
        // Calendar request
    if(lower.includes('calendar') || lower.includes('calender') || lower.includes('availab') || lower.includes('free')){
      const now = new Date();
      const booked = await getBookedDaysForMonth(now.getFullYear(), now.getMonth());
      const cal = buildWeekCalendar(now.getFullYear(), now.getMonth(), booked);
      const monthTitle = now.toLocaleDateString('en-IN', {month:'long', year:'numeric'});
                  let topLine = '';
      const reqDates = parseDates(text);
      if(reqDates && reqDates.length > 0){
        const req = reqDates[0];
        const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const dateShort = monthNames[req.getMonth()] + ' ' + req.getDate();
        const today = new Date(); today.setHours(0,0,0,0);
        const reqDay = new Date(req.getFullYear(), req.getMonth(), req.getDate());
        if(reqDay < today){
          topLine = 'Sorry, ' + dateShort + ' is NOT available - date has passed.\n\n';
        } else if(req.getFullYear() === now.getFullYear() && req.getMonth() === now.getMonth()){
          if(booked.has(req.getDate())){ topLine = 'Sorry, ' + dateShort + ' is NOT available - already booked.\n\n'; } else { topLine = 'Yes, ' + dateShort + ' is available.\n\n'; }
        }
      }
      await sendText(from, monthTitle + '\n\n' + topLine + cal + '\n\n✅ Available, ❌ Booked\n\nReply with a date you want, e.g. Dec 6');
      return res.sendStatus(200);
    }
    // Amenities - with booked-date fix
    const amen = getAmenitiesAnswer(text);
    if(amen){
      if(mem.checkin && mem.checkout){
        const avail = await checkAvailability(mem.checkin, mem.checkout);
        if(!avail){
          mem.checkin=null; mem.checkout=null; mem.villaType='';
          const booked = await getBookedDaysForMonth(new Date().getFullYear(), new Date().getMonth());
          const cal = buildWeekCalendar(new Date().getFullYear(), new Date().getMonth(), booked);
          const monthTitle = new Date().toLocaleDateString('en-IN', {month:'long', year:'numeric'});
          await sendText(from, 'Sorry, that date is already booked ❌\n\n' + monthTitle + '\n\n' + cal + '\n\n✅ Available, ❌ Booked\n\nReply with a date you want, e.g. Dec 6');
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
      const cout = dates[1] || new Date(cin.getTime()+86400000);
      const avail = await checkAvailability(cin, cout);
      if(!avail){
        mem.checkin=null; mem.checkout=null; mem.villaType='';
        const booked = await getBookedDaysForMonth(cin.getFullYear(), cin.getMonth());
        const cal = buildWeekCalendar(cin.getFullYear(), cin.getMonth(), booked);
        const monthTitle = cin.toLocaleDateString('en-IN', {month:'long', year:'numeric'});
        await sendText(from, 'Sorry, ' + fmt(cin) + ' is already booked ❌\n\n' + monthTitle + '\n\n' + cal + '\n\n✅ Available, ❌ Booked\n\nReply with a date you want, e.g. Dec 6');
        return res.sendStatus(200);
      }
      mem.checkin=cin; mem.checkout=cout; mem.villaType='Full Villa';
      await sendText(from, 'AVAILABLE for ' + fmt(cin) + ' to ' + fmt(cout) + ' - Full Villa.\nWeekday Rs 6400 / Weekend Rs 8000 / Festival-Holiday Rs 9600 for 8 people. Extra Rs 800 per head beyond 8.\n\nYou can calculate exact price in booking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
      return res.sendStatus(200);
    }
// STEP 5B DONE - Next: 5C
        // Calendar request
            // Calendar request - only when NO date in message, let Dates handle date + available
    if((lower.includes('calendar') || lower.includes('calender') || lower.includes('avail') || lower.includes('vacan') || lower.includes('vacca') || lower.includes('free') || lower === 'room' || lower === 'room?' || lower.includes('which dates') || lower.includes('when is it free') || lower.includes('next available')) && parseDates(text).length===0){
      const now = new Date();
      const booked = await getBookedDaysForMonth(now.getFullYear(), now.getMonth());
      const cal = buildWeekCalendar(now.getFullYear(), now.getMonth(), booked);
      const monthTitle = now.toLocaleDateString('en-IN', {month:'long', year:'numeric'});
      await sendText(from, monthTitle + '\n\n' + cal + '\n\n✅ Available, ❌ Booked\n\nReply with a date you want, e.g. Dec 6');
      return res.sendStatus(200);
    }
   
   

// STEP 5B DONE - Next: 5C
        // Vacancy / Pax - e.g. 14 adults 5 childrens - continuity, never ask date again if memory has date
    if(lower.includes('vacan') || lower.includes('adult') || lower.includes('children') || lower.includes('child') || lower.includes('guest') || lower.includes('pax') || lower.includes('people') || lower.includes('person')){
      if(mem.checkin && mem.checkout){
        const avail = await checkAvailability(mem.checkin, mem.checkout);
        if(!avail){
          mem.checkin=null; mem.checkout=null; mem.villaType='';
          const booked = await getBookedDaysForMonth(new Date().getFullYear(), new Date().getMonth());
          const cal = buildWeekCalendar(new Date().getFullYear(), new Date().getMonth(), booked);
          const monthTitle = new Date().toLocaleDateString('en-IN', {month:'long', year:'numeric'});
          await sendText(from, 'Sorry, that date is already booked ❌\n\n' + monthTitle + '\n\n' + cal + '\n\n✅ Available, ❌ Booked\n\nReply with a date you want, e.g. Dec 6');
          return res.sendStatus(200);
        }
        await sendText(from, 'Yes - Still AVAILABLE for ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - Full Villa for ' + text + '.\n\nBooking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
        return res.sendStatus(200);
      }
      await sendText(from, 'What dates are you planning?');
      return res.sendStatus(200);
    }
    // Book
    if(lower.includes('book') || lower.includes('confirm') || lower.includes('reserve')){
      if(mem.checkin && mem.checkout){
        await sendText(from, 'Great - Booking form for ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - Full Villa:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
      } else {
        await sendText(from, 'What dates are you planning?');
      }
      return res.sendStatus(200);
    }
    // Hi / Who are you
    if(lower.includes('who are you') || lower === 'hi' || lower === 'hello' || lower === 'hey' || lower.startsWith('hi ') || lower.startsWith('hello ')){
      await sendText(from, 'Hi, I am Hearty! the AI Assist of Pachapp!!!');
      return res.sendStatus(200);
    }
        // Help / Caretaker / Directions - always Sreejith, never QR number
    if(lower.includes('help') || lower.includes('caretaker') || lower.includes('care taker') || lower.includes('assistance') || lower.includes('help line') || lower.includes('helpline') || lower.includes('contact') || lower.includes('call us') || lower.includes('direction') || lower.includes('how to reach') || lower.includes('reach') || lower.includes('location') || lower.includes('address') || lower.includes('guide')){
      await sendText(from, 'For any assistance, please call caretaker Sreejith at +91 89436 66911. He is available 24/7 and will guide you step-by-step.');
      return res.sendStatus(200);
    }
    // Grok fallback - same language
      const reply = await grokReply(text, mem);
    if(reply){ await sendText(from, reply); }
    else { await sendText(from, 'What dates are you planning?'); }
    return res.sendStatus(200);
  }catch(e){
    console.log('WEBHOOK ERROR ' + e.message);
    if(_guest){ try{ await sendText(_guest, TROUBLE_TEXT); }catch(_e){ console.log('TROUBLE MESSAGE FAILED ' + _e.message); } }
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

app.get('/', (req,res)=>{ res.send('Pachapp AI Live - CLEAN - Guest DM Only'); });
// API - Booking form availability - uses same Airtable check as DM
app.get('/api/check-availability', async (req,res)=>{
  try{
    const checkin = req.query.checkin || '';
    const checkout = req.query.checkout || '';
    if(!checkin || !checkout){ return res.json({available:true}); }
    const cin = new Date(checkin);
    const cout = new Date(checkout);
    const avail = await checkAvailability(cin, cout, true);
    return res.json({available: avail});
  }catch(e){ console.log('FORM CHECK ERROR ' + e.message); return res.json({available:false, error:'Could not verify availability right now. Please try again in a few minutes.'}); }
});
// API - Booking form save to Airtable - Bookings table: Checkin, Checkout, Nights
app.post('/api/bookings', async (req,res)=>{
  try{
    const b = req.body || {};
    const checkin = b.checkin || b.date || b.Checkin || '';
    const checkout = b.checkout || b.Checkout || '';
    const name = b.name || b.guestName || 'Guest';
    const phone = b.phone || '';
    const utr = b.utr || '';
    if(!checkin || !checkout){ return res.json({ok:false, error:'Missing checkin/checkout'}); }
    const cin = new Date(checkin);
    const cout = new Date(checkout);
    const nights = Math.round((cout - cin)/86400000) || 1;
    const token = process.env.AIRTABLE_TOKEN || process.env.AIRTABLE_API_KEY;
    const baseId = process.env.AIRTABLE_BASE_ID;
    const table = process.env.AIRTABLE_TABLE || process.env.AIRTABLE_TABLE_NAME || 'Bookings';
    if(!token || !baseId){ return res.json({ok:false, error:'Airtable not configured'}); }
    try{
      const stillFree = await checkAvailability(cin, cout, true);
      if(!stillFree){ return res.json({ok:false, error:'Sorry, these dates have just been booked. Please choose other dates.'}); }
    }catch(e){ console.log('BOOKING CHECK ERROR ' + e.message); return res.json({ok:false, error:'Could not verify availability right now. Please try again in a few minutes.'}); }
    const r = await MYHTTP.post('https://api.airtable.com/v0/' + baseId + '/' + table, {records:[{fields:{Name: name, Phone: phone, Checkin: String(checkin).slice(0,10), Checkout: String(checkout).slice(0,10), Nights: nights, Status: 'Pending - Waiting for Verification', UTR: utr}}]}, {headers:{Authorization:'Bearer '+token, 'Content-Type':'application/json'}});
    _bookingsCache = {at: 0, records: null};
    return res.json({ok:true, id: r.data.id});
  }catch(e){ console.log('AIRTABLE BOOKING ERROR ' + e.message); return res.json({ok:false, error: e.message}); }
});
app.listen(PORT, ()=>{ console.log('Pachapp AI Live on ' + PORT + ' - CLEAN - Guest DM Only'); });

// STEP 5C DONE - CLEAN FILE COMPLETE

// ===== NEW LANGUAGE + TOURIST GUARD - Only this block =====
const _oldSendText = sendText;
sendText = async function(to, msg){
  const _lowMsg = msg.toLowerCase();
  // Punjabi - Block always
  const _hasPunjabi = /[\u0A00-\u0A7F]/.test(msg);
  if(_hasPunjabi){
    msg = 'I did not understand your message.\n\nPlease Type in English.';
    return _oldSendText(to, msg);
  }
  // Tamil - Block always
  const _hasTamil = /[\u0B80-\u0BFF]/.test(msg);
  if(_hasTamil){
    msg = 'I did not understand your message.\n\nPlease Type in English.';
    return _oldSendText(to, msg);
  }
  // Telugu - Block always
  const _hasTelugu = /[\u0C00-\u0C7F]/.test(msg);
  if(_hasTelugu){
    msg = 'I did not understand your message.\n\nPlease Type in English.';
    return _oldSendText(to, msg);
  }
  // Tourist - Kalpetta / 2 km without link -> link only
  if( (_lowMsg.includes('kalpetta') || _lowMsg.includes('2 km') || _lowMsg.includes('2 kilometer') || _lowMsg.includes('tourist place')) && !_lowMsg.includes('here-around') ){
    msg = 'For tourist places nearby, please check here:\nhttps://pachapp.green/here-around/';
    return _oldSendText(to, msg);
  }
  // Malayalam question not recognized -> English only, never Hindi
  const _gm = memory[to];
  if(_gm && _gm.isMalayalam){
    const _hasOtherIndian = /[\u0900-\u0CFF]/.test(msg);
    const _hasMalayalam = /[\u0D00-\u0D7F]/.test(msg);
    if(_hasOtherIndian && !_hasMalayalam){
      msg = 'I did not understand your Malayalam question.\n\nPlease Type in English.';
      return _oldSendText(to, msg);
    }
  }
  // Foreign - Italian / Indonesian only
  const _hasAccentedLatin = /[\u00C0-\u00FF]/.test(msg);
  const _nonEnglishWords = ['ciao','mi dispiace','non sono','grazie','prego','scusa','per favore','vuoi sapere','potresti','gentilmente','buongiorno','buonasera','hola','gracias','por favor','lo siento','bonjour','merci','bitte','danke','hallo','obrigado','olá','boa','halo','saya rasa','tidak terdaftar','tidak','daftar layanan','tersedia','namun','membantu anda','terima kasih'];
  const _hasNonEnglishWord = _nonEnglishWords.some(w => _lowMsg.includes(w));
  if(_hasAccentedLatin || _hasNonEnglishWord){
    msg = 'I did not understand your message.\n\nPlease Type in English.';
  }
  return _oldSendText(to, msg);
};
