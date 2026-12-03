const MYEXPRESS = require('ex' + 'press');
const MYHTTP = require('ax' + 'ios');
const app = MYEXPRESS();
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
const QR_HELP_PHONE = '+91 99619 17169';
const QR_HELP_TEXT = 'If international payment stuck with QR code, WhatsApp / Call ' + QR_HELP_PHONE;

const FIRST_PHOTOS = [GITHUB_BASE + 'room1.jpg', 【entity-GITHUB¦canonical_name=GitHub】_BASE + 'outdoor1.jpg', GITHUB_BASE + 'pool1.jpg'];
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
async function checkAvailability(checkin, checkout){
  try{
    const url = 'https://api.airtable.com/v0/' + AIRTABLE_BASE_ID + '/' + AIRTABLE_TABLE;
    const res = await MYHTTP.get(url, {headers:{Authorization:'Bearer ' + AIRTABLE_TOKEN}, params:{pageSize:100}});
    const records = res.data.records || [];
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
  }catch(e){ console.log('AVAIL ERROR ' + e.message); return true; }
}

// ===== CALENDAR - Get booked days for a month =====
async function getBookedDaysForMonth(year, month){
  try{
    const url = 'https://api.airtable.com/v0/' + AIRTABLE_BASE_ID + '/' + AIRTABLE_TABLE;
    const res = await MYHTTP.get(url, {headers:{Authorization:'Bearer ' + AIRTABLE_TOKEN}, params:{pageSize:100}});
    const records = res.data.records || [];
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
  }catch(e){ console.log('CALENDAR ERROR ' + e.message); return new Set(); }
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
  try{
    const systemPrompt = 'You are Hearty, the AI Assist of Pachapp!!! Your name is Hearty. When asked your name, always say: I am Hearty! the AI Assist of Pachapp!!! You work for Pachapp Pool Villa, Wayanad. Aim: Talking and convincing the guest and tactfully doing the business with the guest. Talk like a warm human, relaxed, friendly. Never invent facilities. Only use these true facts: ' + AMENITIES_SUMMARY + ' Booking form: ' + BOOKING_FORM + ' Payment help: ' + QR_HELP_TEXT + ' If guest asks for photos, say you will send photos. If guest asks for availability, ask dates. Keep replies short, human, warm. Do not mention you are AI unless asked. IMPORTANT - LANGUAGE RULE: Reply in the SAME language as the guest. If guest speaks Malayalam, reply in Malayalam. If Hindi, reply in Hindi. If Tamil, reply in Tamil. If Telugu, reply in Telugu. If Kannada, reply in Kannada. If English, reply in English.';
    const r = await MYHTTP.post('https://api.groq.com/openai/v1/chat/completions', {model: GROQ_MODEL, messages: [{role:'system', content: systemPrompt}, {role:'user', content: userText}]}, {headers:{Authorization:'Bearer ' + GROQ_API_KEY, 'Content-Type':'application/json'}});
    const out = r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message && r.data.choices[0].message.content;
    return out ? out.trim() : null;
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

// ===== GROK - Hearty - Reply in same language as guest =====
let groqReady = false;
if (GROQ_API_KEY) { groqReady = true; console.log('GROQ READY:true'); } else { console.log('GROQ READY:false - GROQ_API_KEY missing'); }
const GROQ_MODEL = 'openai/gpt-oss-20b';
async function grokReply(userText, mem){
  if(!groqReady) return null;
  try{
    const systemPrompt = 'You are Hearty, the AI Assist of Pachapp!!! Your name is Hearty. When asked your name, always say: I am Hearty! the AI Assist of Pachapp!!! You work for Pachapp Pool Villa, Wayanad. Aim: Talking and convincing the guest and tactfully doing the business with the guest. Talk like a warm human, relaxed, friendly. Never invent facilities. Only use these true facts: ' + AMENITIES_SUMMARY + ' Booking form: ' + BOOKING_FORM + ' Payment help: ' + QR_HELP_TEXT + ' If guest asks for photos, say you will send photos. If guest asks for availability, ask dates. Keep replies short, human, warm. Do not mention you are AI unless asked. IMPORTANT - LANGUAGE RULE: Reply in the SAME language as the guest. If guest speaks Malayalam, reply in Malayalam. If Hindi, reply in Hindi. If Tamil, reply in Tamil. If Telugu, reply in Telugu. If Kannada, reply in Kannada. If English, reply in English.';
    const r = await MYHTTP.post('https://api.groq.com/openai/v1/chat/completions', {model: GROQ_MODEL, messages: [{role:'system', content: systemPrompt}, {role:'user', content: userText}]}, {headers:{Authorization:'Bearer ' + GROQ_API_KEY, 'Content-Type':'application/json'}});
    const out = r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message && r.data.choices[0].message.content;
    return out ? out.trim() : null;
  }catch(e){ console.log('GROK ERROR ' + e.message); return null; }
}

// STEP 4 DONE - Next: Amenities + Webhook - Final
