const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());
// DEDUP - Stop Meta retry sending same message again at different times
const seenMsgIds = new Set();
app.use(express.static(__dirname));
// CORS - Allow Agent Form preview (file/container) to save to Render Airtable - Fixes Safari "Load failed"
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
const AIRTABLE_TABLE_ID = process.env.AIRTABLE_TABLE_ID || 'tbleQTjZjOAbPq3sd';
const GROQ_API_KEY = process.env.GROQ_API_KEY || process.env.GROQ_KEY;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'pachapp123';

// ===== PACHAPP AI AGENT - AIM =====
// Aim: Talking and convincing the guest and tactfully doing the business with the guest.
// 1. AI that communicates with guest mimicking human intelligent behaviour.
// 2. Booking form which takes data from guest.
// 3. Airtable brain memorising every data for processing.
// 4. Income and Expense data sheet to obtain data from staff and keep monthly sheet (to expand).
// 5. Online advertising processor which conducts timely ads on appropriate media (to expand).
// 2 STYLES:
// Style 1 - Normal Guest - Relaxed, human, explain everything, different medias where WhatsApp is presented.
// Style 2 - Agents - Precision + Speed, ONLY through WhatsApp Groups.
// Agent Groups (for memory, detection is by message style + group):
// - Wayanad Resort Availability C/o Tripvalley, Sulthan Bathery
// - Wayanad Rooms Availability Update Group
// - Wayanad Resort & Homestay
// - Wayanad Resort Availability C/O Routebox
// - Resort Store Booking Details 2
// - AKTA - WAYANAD

const GITHUB_BASE = 'https://raw.githubusercontent.com/Pachapp/pachapp-ai/main/';
const BOOKING_FORM = 'https://pachapp-ai-1.onrender.com/booking-form.html';
const AGENT_BOOKING_FORM = 'https://pachapp-ai-1.onrender.com/booking-form-agent.html';
const WEBSITE = 'https://www.pachapp.green';
const QR_HELP_PHONE = '+91 8943666911'; // Caretaker Mr Sreejith - NEVER use old number;
const QR_HELP_TEXT = 'If international payment stuck with QR code, WhatsApp / Call ' + QR_HELP_PHONE;

const FIRST_PHOTOS = [GITHUB_BASE + 'room1.jpg', GITHUB_BASE + 'outdoor1.jpg', GITHUB_BASE + 'pool1.jpg'];
const SECOND_PHOTOS = [GITHUB_BASE + 'room1.jpg', GITHUB_BASE + 'room2.jpg', GITHUB_BASE + 'room3.jpg', GITHUB_BASE + 'room4.jpg', GITHUB_BASE + 'pool1.jpg', GITHUB_BASE + 'pool2.jpg', GITHUB_BASE + 'pool3.jpg', GITHUB_BASE + 'outdoor1.jpg', GITHUB_BASE + 'outdoor2.jpg', GITHUB_BASE + 'outdoor3.jpg'];

const CHECKIN = '2 PM';
const CHECKOUT = '12 PM';
const MAX_GUESTS = 'Max 20 guests for Full Villa';
const ROOMS_INFO = '4 rooms, all King size beds, each room has attached bathroom, total 7 bathrooms. Bed linen, towels, toiletries provided. Extra mattress / extra person charge applies.';
const FACILITIES = 'Karaoke, Wi-Fi, CCTV, TV, Hot water, Filtered water, Free and Paid Breakfast / Dinner, Pet friendly (Rs 1000 pet charge), Free parking for 6 cars, Private Kitchen with stove, fridge, utensils, kettle (kettle in kitchen, not in room), Inverter for power backup, First aid kit, Fire extinguisher, Caretaker on call 24 hours, Housekeeping / Cleaning if asked';
const ACTIVITIES = 'Karaoke, Library (books inside villa), Art Gallery (Photography inside villa), Meeting hall inside villa for 20-40 people, Swimming pool, Pool Jacuzzi in pool';
const GAMES = 'Chess, Ludo, Snake and ladder, Carrom board, Badminton, Jumping rope';
const FOOD_INFO = 'Breakfast Free for Full Villa only. Dinner Paid Rs 250. Tea / Coffee Free and Paid options. Kettle in kitchen, not in room.';
const POOL_INFO = 'Pool Private, Depth 120 cm, Kids allowed with adult, Pool towels not provided, Pool Jacuzzi in pool, Working Yes. Pool: 8 AM to 11 PM. Please always enquire with the staff in charge.';
const PAID_BARBECUE = 'Barbecue - Free for self use, Rs 250 for staff assistance, Rs 750 per 1 Kg of Chicken Barbecue serving.';
const PAID_CAMPFIRE = 'Campfire - Rs 500.';
const MUSIC_RENT = 'Music instruments on Rent - Keyboard (Thomman 88 keys): Rs 2000, Roland rhythm pad: Rs 1000, Guitar (Washburn electric): Rs 1000, Tabla: Rs 1000.';
const TIMINGS = 'Starting time - Pool: 8 AM, Campfire: 7 PM, Music: 7 PM. Closing time - Pool: 11 PM, Music: 11 PM, Campfire: 11 PM, Grill: 11 PM. Swimming pool - please always enquire with the staff in charge.';
const RULES = 'Smoking allowed, but drinks and smokes not allowed in music rooms. Alcohol allowed. No DJ / Party music - we do not play or arrange any DJ. Music till 11 PM. Early check-in / Late check-out charge applies.';
const PIN_POINTS = '20% Advance mandatory. Advance is not refundable. Balance payments at check-in time. Please show your valid ID at arrival. Diseased are not allowed in the pool. No Outdoor Activities in bad weather.';
const NEARBY = 'All nearby within 2 km. Tea plantation view Yes, Mountain view Yes.';
const AMENITIES_SUMMARY = 'Pachapp Pool Villa - Wayanad\n\nArrival: ' + CHECKIN + '\nDeparture: ' + CHECKOUT + '\n\n' + MAX_GUESTS + '\n' + ROOMS_INFO + '\n\nFacilities: ' + FACILITIES + '\n\nActivities: ' + ACTIVITIES + '\n\nGames: ' + GAMES + '\n\nFood: ' + FOOD_INFO + '\n\nPool: ' + POOL_INFO + '\n\nPaid Activities: ' + PAID_BARBECUE + ' ' + PAID_CAMPFIRE + '\n\n' + MUSIC_RENT + '\n\nTimings: ' + TIMINGS + '\n\nRules: ' + RULES + '\n\nNearby: ' + NEARBY + '\n\nImportant: ' + PIN_POINTS;

// ===== GROK VIA AXIOS - V44 - DO NOT REMOVE =====
let groqReady = false;
if (GROQ_API_KEY) { groqReady = true; console.log('GROQ READY:true'); } else { console.log('GROQ READY:false - GROQ_API_KEY missing'); }
const GROQ_MODEL = 'openai/gpt-oss-20b';
async function grokReply(userText, mem){
  if(!groqReady) return null;
  try{
    const systemPrompt = 'You are Hearty, never use emoji, never say Hi there, always start with Hi, I am Hearty! the AI Assist of Pachapp!!!, the AI Assist of Pachapp!!! Your name is Hearty. When asked your name, always say: I am Hearty! the AI Assist of Pachapp!!! You work for Pachapp Pool Villa, Wayanad. Aim: Talking and convincing the guest and tactfully doing the business with the guest. Talk like a warm human, relaxed, friendly. Never invent facilities. Only use these true facts: ' + AMENITIES_SUMMARY + ' Booking form: ' + BOOKING_FORM + ' Payment help: ' + QR_HELP_TEXT + ' If guest asks for photos, say you will send photos. If guest asks for availability, ask dates. ... Keep replies short, human, warm. Reply in same language as guest. If guest speaks Malayalam, reply in Malayalam. If Hindi, reply in Hindi. If Tamil, reply in Tamil. If Telugu, reply in Telugu. If Kannada, reply in Kannada. If English, reply in English. Never change language. Do not mention you are AI unless asked.';
  
    const r = await axios.post('https://api.groq.com/openai/v1/chat/completions', {model: GROQ_MODEL, messages: [{role:'system', content: systemPrompt}, {role:'user', content: userText}]}, {headers:{Authorization:'Bearer ' + GROQ_API_KEY, 'Content-Type':'application/json'}});
    const out = r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message && r.data.choices[0].message.content;
    return out ? out.trim() : null;
  }catch(e){ console.log('GROK ERROR ' + e.message); return null; }
}

// ===== MEMORY =====
const memory = {};
function getMem(phone){ if(!memory[phone]) memory[phone]={photoCount:0}; return memory[phone]; }
// ===== STEP 2 - MEMORY - ADDITIVE ONLY =====
const BOTMEMORY_TABLE = 'BotMemory';
const BOTCHATLOG_TABLE = 'BotChatLog';

async function loadSession(phone){
  let mem = getMem(phone);
  try{
    const q = encodeURIComponent("{Phone}='"+String(phone)+"'");
    const url = 'https://api.airtable.com/v0/' + AIRTABLE_BASE_ID + '/' + encodeURIComponent(BOTMEMORY_TABLE) + '?filterByFormula=' + q + '&maxRecords=1';
    const r = await fetch(url, {headers:{Authorization:'Bearer '+AIRTABLE_TOKEN}});
    const j = await r.json();
    const rec = (j.records||[])[0];
    if(rec){
      const f = rec.fields||{};
      mem._recordId = rec.id;
      if(f.Checkin) mem.checkin = new Date(f.Checkin+'T00:00:00');
      if(f.Checkout) mem.checkout = new Date(f.Checkout+'T00:00:00');
      if(f.VillaType) mem.villaType = f.VillaType;
      if(f.Adults) mem.adults = Number(f.Adults);
      if(f.Couples) mem.couples = Number(f.Couples);
      if(f.Name) mem.guestName = f.Name;
      if(f.Step) mem.step = f.Step;
    }
  }catch(e){ console.log('LOAD fail, using old RAM: '+e.message); }
  return mem;
}

async function saveSession(phone, mem){
  memory[phone]=mem;
  try{
    const fields = {};
    fields.Phone = String(phone);
    if(mem.checkin) fields.Checkin = mem.checkin.toISOString().slice(0,10);
    if(mem.checkout) fields.Checkout = mem.checkout.toISOString().slice(0,10);
    if(mem.villaType) fields.VillaType = mem.villaType;
    if(mem.adults) fields.Adults = mem.adults;
    if(mem.couples) fields.Couples = mem.couples;
    if(mem.guestName) fields.Name = mem.guestName;
    fields.Step = mem.step || 'ask-next';
    fields.UpdatedAt = new Date().toISOString();
    const base = 'https://api.airtable.com/v0/' + AIRTABLE_BASE_ID + '/' + encodeURIComponent(BOTMEMORY_TABLE);
    const headers = {Authorization:'Bearer '+AIRTABLE_TOKEN, 'Content-Type':'application/json'};
    if(mem._recordId){
      const pr = await fetch(base, {method:'PATCH', headers:headers, body:JSON.stringify({records:[{id:mem._recordId, fields:fields}]})});
      const pj = await pr.json();
      if(!pr.ok) console.log('BotMemory SAVE PATCH fail: '+JSON.stringify(pj));
    } else {
      const r = await fetch(base, {method:'POST', headers:headers, body:JSON.stringify({records:[{fields:fields}]})});
      const j = await r.json();
      if(!r.ok) console.log('BotMemory SAVE POST fail: '+JSON.stringify(j));
      else if(j.records && j.records[0]) mem._recordId = j.records[0].id;
    }
  }catch(e){ console.log('SAVE fail: '+e.message); }
}
async function logChat(phone, role, text){
  if(!text) return;
  try{
    const url = 'https://api.airtable.com/v0/' + AIRTABLE_BASE_ID + '/' + encodeURIComponent(BOTCHATLOG_TABLE);
    await fetch(url, {method:'POST', headers:{Authorization:'Bearer '+AIRTABLE_TOKEN, 'Content-Type':'application/json'}, body:JSON.stringify({records:[{fields:{Phone:String(phone), Role:role, Text:String(text).slice(0,2000), Time:new Date().toISOString()}}]})});
  }catch(e){ console.log('ChatLog fail: '+e.message); }
}

async function getChatHistory(phone, limit){
  try{
    if(!limit) limit = 20;
    const q = encodeURIComponent("{Phone}='"+String(phone)+"'");
    const url = 'https://api.airtable.com/v0/' + AIRTABLE_BASE_ID + '/' + encodeURIComponent(BOTCHATLOG_TABLE) + '?filterByFormula=' + q + '&maxRecords=' + limit;
    const r = await fetch(url, {headers:{Authorization:'Bearer '+AIRTABLE_TOKEN}});
    const j = await r.json();
    return (j.records||[]).reverse().map(function(rec){ return (rec.fields.Role||'user')+': '+(rec.fields.Text||''); }).join('\n');
  }catch(e){ return ''; }
}
// ===== END STEP 2 =====
// ===== DATES =====
function parseDates(text){
  const lower = text.toLowerCase();
  // NEW: today / tomorrow - Agent style: "Today check in, tomorrow check out", "@all today vythiri", "Tomorrow 1 couple"
  const today = new Date(); today.setHours(0,0,0,0);
  const tomorrow = new Date(today.getTime()+86400000);
  if(lower.includes('today') && lower.includes('tomorrow')){ return [today, tomorrow]; }
  if(lower.includes('today') && !lower.includes('tomorrow')){
    // "today vythiri" = today to tomorrow
    if(lower.includes('@all') || lower.includes('vythiri') || lower.includes('wayanad')){ return [today, tomorrow]; }
  }
  if(lower.includes('tomorrow') && !lower.includes('today')){ return [tomorrow, new Date(tomorrow.getTime()+86400000)]; }
  const months = {jan:0, january:0, feb:1, february:1, mar:2, march:2, apr:3, april:3, may:4, jun:5, june:5, jul:6, july:6, aug:7, august:7, sep:8, sept:8, september:8, oct:9, october:9, nov:10, november:10, dec:11, december:11};
  const dates = [];
  // FIX - jan1, 1jan, jan-1, jan1 2025 - month and number stuck together
  const monthNames = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
  const reStuck1 = new RegExp('(' + monthNames + ')\\s*[- ]?\\s*(\\d{1,2})(?:\\s*(\\d{4}))?', 'gi');
  const reStuck2 = new RegExp('(\\d{1,2})\\s*[- ]?\\s*(' + monthNames + ')(?:\\s*(\\d{4}))?', 'gi');
  let mm;
  while((mm=reStuck1.exec(lower))!==null){
    const mo = months[mm[1].slice(0,3).toLowerCase()] ?? months[mm[1].toLowerCase()];
    if(mo===undefined) continue;
    const d = parseInt(mm[2],10);
    const y = mm[3] ? parseInt(mm[3],10) : new Date().getFullYear();
    if(d<1||d>31) continue;
    let dt = new Date(y,mo,d);
    if(!mm[3] && dt < new Date(new Date().setHours(0,0,0,0))) dt.setFullYear(y+1);
    // avoid duplicate - will be checked later by dates array
    if(!dates.find(x=>x.getTime()===dt.getTime())) dates.push(dt);
  }
  while((mm=reStuck2.exec(lower))!==null){
    const mo = months[mm[2].slice(0,3).toLowerCase()] ?? months[mm[2].toLowerCase()];
    if(mo===undefined) continue;
    const d = parseInt(mm[1],10);
    const y = mm[3] ? parseInt(mm[3],10) : new Date().getFullYear();
    if(d<1||d>31) continue;
    let dt = new Date(y,mo,d);
    if(!mm[3] && dt < new Date(new Date().setHours(0,0,0,0))) dt.setFullYear(y+1);
    if(!dates.find(x=>x.getTime()===dt.getTime())) dates.push(dt);
  }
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

// ===== AIRTABLE - CHECK AVAILABILITY (for bot + form) =====
async function checkAvailability(checkin, checkout){
  try{
    const tableForCheck = process.env.AIRTABLE_TABLE || process.env.AIRTABLE_TABLE_NAME || 'Bookings';
    const url = 'https://api.airtable.com/v0/' + AIRTABLE_BASE_ID + '/' + tableForCheck;
    const res = await axios.get(url, {headers:{Authorization:'Bearer ' + AIRTABLE_TOKEN}, params:{pageSize:100}});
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
// STEP 1 - Calendar - Get booked days for a month from Bookings table
async function getBookedDaysForMonth(year, month){
  try{
    const tableForCheck = process.env.AIRTABLE_TABLE || process.env.AIRTABLE_TABLE_NAME || 'Bookings';
    const url = 'https://api.airtable.com/v0/' + AIRTABLE_BASE_ID + '/' + tableForCheck;
    const res = await 【entity-axios¦canonical_name=axios】.get(url, {headers:{Authorization:'Bearer ' + AIRTABLE_TOKEN}, params:{pageSize:100}});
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

// STEP 1 - Calendar - Build Week by Week text - Format 3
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
// ===== SEND WHATSAPP =====
async function sendText(to, body){
  if(!PHONE_NUMBER_ID || !WHATSAPP_TOKEN) console.log('MISSING ENV PHONE_NUMBER_ID or WHATSAPP_TOKEN');
  await axios.post('https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/messages', {messaging_product:'whatsapp', to:to, type:'text', text:{body:body}}, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
}
async function sendImage(to, link, caption){
  await axios.post('https://graph.facebook.com/v22.0/' + PHONE_NUMBER_ID + '/messages', {messaging_product:'whatsapp', to:to, type:'image', image:{link:link, caption:caption||''}}, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
}

// ===== AMENITIES - RULE BASED - KEPT EXACTLY =====
function getAmenitiesAnswer(text){
  const t = text.toLowerCase();
  if(t.includes('website') || t.includes('web site')) return 'www.pachapp.green';
  if((t.includes('who') && (t.includes('owner') || t.includes('host')))) return 'Mr Uday Hue, Reshma Uday, and Sarwaswa Uday.';
  if(t.includes('pool') || t.includes('swim')) return POOL_INFO;
  if(t.includes('breakfast') || t.includes('food') || t.includes('dinner') || t.includes('eat')) return FOOD_INFO;
  if(t.includes('parking') || t.includes('car')) return 'Free parking for 6 cars.';
  if((t.includes('do you have') && (t.includes('pet') || t.includes('dog'))) || t.includes('any pet') || t.includes('have pets')) return 'Yes, we have a dog called Ladly, it is a Pashmi.';
  if(t.includes('pet') || t.includes('dog')) return 'Pet friendly (Rs 1000 pet charge).';
  if(t.includes('barbecue') || t.includes('bbq') || t.includes('grill')) return PAID_BARBECUE;
  if(t.includes('campfire') || t.includes('camp fire') || t.includes('bonfire')) return PAID_CAMPFIRE + ' Campfire time: 7 PM to 11 PM.';
  if(t.includes('live music')) return 'if the owner is there he will be playing his own live Music albums';
  if(t.includes('karaoke')) return 'Karaoke available.';
  if(t.includes('dj') || t.includes('party music') || t.includes('party')) return 'No DJ / Party music - we do not play or arrange any DJ. But Karaoke is available. And if the owner is there he will be playing his own live Music albums.';
  if(t.includes('music') || t.includes('keyboard') || t.includes('guitar') || t.includes('tabla') || t.includes('instrument') || t.includes('roland')) return MUSIC_RENT + ' Music time: 7 PM to 11 PM.';
  if(t.includes('timing') || t.includes('time') || t.includes('open') || t.includes('close') || t.includes('start')) return TIMINGS;
  if(t.includes('checkin') || t.includes('check-in') || t.includes('arrival') || t.includes('check in')) return 'Arrival / Check-in time: ' + CHECKIN + '.';
  if(t.includes('checkout') || t.includes('check-out') || t.includes('departure') || t.includes('check out')) return 'Departure / Check-out time: ' + CHECKOUT + '.';
  if(t.includes('advance') || t.includes('payment') || t.includes('refund') || t.includes('cancel') || t.includes('qr') || t.includes('utr')) return 'Important: ' + PIN_POINTS + ' ' + QR_HELP_TEXT;
  if(t.includes('wifi') || t.includes('wi-fi') || t.includes('internet')) return 'Wi-Fi available.';
  if(t.includes('activity') || t.includes('activities')) return 'Activities: ' + ACTIVITIES + '.';
  if(t.includes('facilit') || t.includes('amenit') || t.includes('what is there') || t.includes('what do you have')) return AMENITIES_SUMMARY;
  return null;
}

// ===== AGENT MODE - PRECISION + SPEED =====
// Agent prototypes learned:
// Dec 12 - 12 pax bachelors - private property
// 4.12.26 - 30 pax Student - Private pool
// Dec 1 check in, Dec 2 check out, 3 family, 3bhk private property, Available??
// Dec 31 - Jan 2 - 2 night - 1 couple - budget friendly pool property - pls dm
// Today - 4 bachelors - Without pool - Any available pls dm
// 26-27 - 10 members - Any private property available
function isAgentMessage(text, isGroupHint){
  const t = text.toLowerCase();
  let score = 0;
  if(isGroupHint) score += 3;
  if(t.includes('pax')) score += 2;
  if(t.includes('bachelor') || t.includes('bach')) score += 2;
  if(t.includes('student')) score += 2;
  if(t.includes('private property')) score += 2;
  if(t.includes('members')) score += 2;
  if(t.includes('private property with pool') || t.includes('property with pool')) score += 2;
  if(t.includes('family and friends')) score += 2;
  if(t.includes('pls dm') || t.includes('plz dm') || t.includes('dm')) score += 2;
  if(t.includes('available??') || t.includes('available?') || t.includes('any available') || t.includes('any property')) score += 2;
  if(t.includes('3bhk') || t.includes('bhk')) score += 1;
  if(t.includes('budget friendly') || t.includes('premium')) score += 1;
  if(t.includes('kandy')) score += 1;
  // NEW AGENT STYLE - WELLBEE TRAVELS: CHECK IN / CHECK OUT / NO OF ADULTS / KIDS / FAMILY / AVAILABILITY PLEASE DM
  if(t.includes('check in') && t.includes('check out')) score += 3;
  if(t.includes('no of adults') || t.includes('no. of adults') || t.includes('adults')) score += 2;
  if(t.includes('kids')) score += 1;
  if(t.includes('family')) score += 1;
  if(t.includes('availability') && t.includes('dm')) score += 3;
  if(t.includes('looking location') || t.includes('location wayanad')) score += 1;
  if(t.includes('wellbee') || t.includes('travels')) score += 1;
  // NEW - Reshmai style: Dec 28 Adult 7 Kuds 2 Any private pool property pls dm
  if(t.includes('adult')) score += 2;
  if(t.includes('kuds') || t.includes('kids') || t.includes('kid')) score += 1;
  if(t.includes('private pool')) score += 2;
  if(t.includes('any private')) score += 2;
  if(t.includes('pls dm') && t.includes('private')) score += 2;
  // NEW 10 SAMPLES - Learn all possibilities
  if(t.includes('checkin') || t.includes('check-in') || t.includes('check in')) score += 1;
  if(t.includes('checkout') || t.includes('check-out') || t.includes('check out')) score += 1;
  if(t.includes('availability enquiry')) score += 3;
  if(t.includes('total number of guests')) score += 2;
  if(t.includes('number of rooms') || t.includes('rooms required')) score += 1;
  if(t.includes('preferred destinations') || t.includes('resort-booking')) score += 1;
  if(t.includes('b2c') || t.includes('b2b')) score += 1;
  if(t.includes('full property')) score += 2;
  if(t.includes('any availability')) score += 2;

  if(t.includes('please dm') || t.includes('please dm')) score += 2;
  if(t.includes('couple')) score += 2;
  if(t.includes('@all')) score += 2;
  if(t.includes('today') && t.includes('vythiri')) score += 2;
  if(t.includes('tomorrow') && t.includes('couple')) score += 1;
  if(t.includes('pool villa')) score += 2;
  if(t.includes('greetings from')) score += 1;
  if(t.includes('mixed')) score += 1;
  // Agent messages are short, fragmented, often with pax + date + property in one line
  if(text.length < 120 && (t.includes('pax') || t.includes('bachelor') || t.includes('student') || t.includes('private property'))) score += 2;
  return score >= 4;
}
function parseAgentEnquiry(text){
  const dates = parseDates(text);
  const lower = text.toLowerCase();
  let pax = null;
  // NEW: NO OF ADULTS 33 + KIDS 8 = Total Pax
  const adultsMatch = lower.match(/adult[s]?\s*(\d{1,3})/) || lower.match(/no of adults\s*(\d{1,3})/);
  const kidsMatch = lower.match(/kuds\s*(\d{1,3})/) || lower.match(/kids?\s*(\d{1,3})/) || lower.match(/kid\s*(\d{1,3})/);
  if(adultsMatch){
    pax = parseInt(adultsMatch[1],10);
    if(kidsMatch) pax += parseInt(kidsMatch[1],10);
  }
  const totalGuestsMatch = lower.match(/total number of guests\s*[:]?\s*(\d{1,3})/);
  if(totalGuestsMatch && !pax){ pax = parseInt(totalGuestsMatch[1],10); }
  const couplesMatch = lower.match(/couples?\s*[-:]?\s*(\d{1,3})/) || lower.match(/(\d{1,3})\s*couples?/);
  if(couplesMatch && !pax){ pax = parseInt(couplesMatch[1],10)*2; }
  const paxMatch = lower.match(/(\d{1,3})\s*pax/) || lower.match(/(\d{1,3})\s*(members|bachelor|bach|student|family|couple|pax)/);
  if(paxMatch) pax = parseInt(paxMatch[1],10);
  // FIX - Member 11 - word BEFORE number - e.g. Member 11, Member 5, Members 8
  if(!pax){
    const memberAfter = lower.match(/members?\s*[-:]?\s*(\d{1,3})/);
    if(memberAfter) pax = parseInt(memberAfter[1],10);
  }
  // For 8+ rule - keep adults / couples separate
  let adultsCount = null;
  let couplesCount = null;
  if(adultsMatch) adultsCount = parseInt(adultsMatch[1],10);
  if(couplesMatch) couplesCount = parseInt(couplesMatch[1],10);
  if(adultsCount === null && couplesCount === null && pax !== null){
    // Member / Pax / Bachelors = total adults
    adultsCount = pax;
  }
  let paxType = '';
  if(lower.includes('bachelor') || lower.includes('bach')) paxType = 'Bachelors';
  else if(lower.includes('student')) paxType = 'Student';
  else if(lower.includes('family')) paxType = 'Family';
  else if(lower.includes('couple')) paxType = 'Couple';
  else if(lower.includes('members')) paxType = 'Members';
  let need = '';
  if(lower.includes('private pool')) need = 'Private Pool Property';
  else if(lower.includes('private property')) need = 'Private Property';
  else if(lower.includes('without pool')) need = 'Without Pool';
  else if(lower.includes('budget')) need = 'Budget Friendly Pool Property';
  else if(lower.includes('premium')) need = 'Premium Private Property';
  else if(lower.includes('3bhk')) need = '3BHK Private Property';
  return {dates, pax, paxType, need, adultsCount, couplesCount};
}
function rateForAgent(checkin, nights){
  // Simple rate logic from booking form: Full Villa Weekday 6400, Weekend 8000, Festival/Holiday 9600. Rooms 1600 per room per night.
  // For agent reply, give Full Villa rate for that date + Rooms rate.
  const d = new Date(checkin);
  const day = d.getDay(); // 0 Sun, 6 Sat
  let villaRate = 6400;
  if(day === 0 || day === 6) villaRate = 8000;
  return villaRate;
}
// RULE: Group enquiry -> If NO vacancy, SILENT. If vacancy, reply availability. Direct (free) enquiry -> Always reply human way, even if NO vacancy, ask other day.
async function handleAgentMessage(from, text, isGroup){
  const parsed = parseAgentEnquiry(text);
  const dates = parsed.dates;
  if(dates.length < 1){
    await sendText(from, 'Pachapp Wayanad - Date? Pax? Full Villa / Rooms? - DM');
    return;
  }
  const cin = dates[0];
  const cout = dates[1] || new Date(cin.getTime() + 86400000);
  const nights = Math.max(1, Math.round((cout - cin) / 86400000));
  const avail = await checkAvailability(cin, cout);
  const paxStr = parsed.pax ? parsed.pax + ' Pax ' + parsed.paxType : (parsed.paxType || '');
  // CORRECTION 1 - Group: If NO vacancy, SILENT. Direct: If NO vacancy, reply human way + ask other day.
  if(!avail){
    if(isGroup){
      return;
    } else {
      await sendText(from, 'Sorry, no room for ' + fmt(cin) + ' to ' + fmt(cout) + '. Which other day do you want?');
      return;
    }
  }
  // RULE 8+ - Reply only if Adults >= 8 OR Couples >= 3 - else SILENT (both DM and Group)
  const aCount = parsed.adultsCount !== null && parsed.adultsCount !== undefined ? parsed.adultsCount : (parsed.pax !== null ? parsed.pax : 0);
  const cCount = parsed.couplesCount !== null && parsed.couplesCount !== undefined ? parsed.couplesCount : 0;
  if(parsed.pax !== null && aCount < 8 && cCount < 3){
    console.log('SILENT RULE - adults ' + aCount + ' couples ' + cCount + ' < 8 / < 3 - NO REPLY');
    return;
  }
  // CORRECTION 2 - Format: "4 bedroom private pool property available per head 800 with breakfast" - Precise + Fast
  // CORRECTION 3 - Private DM only: send to 'from' (agent personal number), never to group ID.
  // NEW FORMAT from user: DM - CHECK IN ... CHECK OUT ... 4 bedroom ... Shall I send you the booking form?
    // GROUP AGENTS: Per head 800 with breakfast FIXED for ALL YEAR - No seasonal change. Booking form link in EVERY group answer.
  const reply = 'DM - CHECK IN ' + fmt(cin) + ' - CHECK OUT ' + fmt(cout) + ' - 4 bedroom private pool property available per head 800 with breakfast - ' + (paxStr ? paxStr + ' - ' : '') + 'Booking form: ' + AGENT_BOOKING_FORM;
  await sendText(from, reply);
}

// ===== API - BOOKINGS TO AIRTABLE - ALL FIELDS - KEPT =====
app.post('/api/bookings', async (req,res)=>{
  try{
    const b = req.body || {};
    const token = process.env.AIRTABLE_TOKEN || process.env.AIRTABLE_API_KEY;
    const baseId = process.env.AIRTABLE_BASE_ID;
    const table = process.env.AIRTABLE_TABLE || process.env.AIRTABLE_TABLE_NAME || 'Bookings';
    if(!token || !baseId){ return res.json({ok:false, error:'Airtable not configured'}); }
    const roomsCount = Number(b.rooms) || 0;
    const fields = {Name: b.name, Phone: b.phone, Checkin: b.date, Checkout: b.checkout, Nights: b.nights, Stay: b.stay, Rooms: roomsCount, Adults: b.adults, Kids06: b.kids06, Kids612: b.kids612, Breakfast: b.breakfast, Notes: b.notes, Total: b.total, Advance: b.advance, Status: b.status || 'Pending - Waiting for Verification', UTR: b.utr};
    const r = await axios.post('https://api.airtable.com/v0/' + baseId + '/' + table, {records:[{fields:fields}]}, {headers:{Authorization:'Bearer '+token, 'Content-Type':'application/json'}});
    return res.json({ok:true, id: r.data.id});
  }catch(e){ console.log('AIRTABLE ERROR ' + JSON.stringify(e.response ? e.response.data : e.message)); return res.json({ok:false, error: e.message}); }
});

// ===== API - CHECK AVAILABILITY - KEPT =====
app.get('/api/check-availability', async (req,res)=>{
  try{
    const checkin = req.query.checkin || '';
    const checkout = req.query.checkout || '';
    if(!checkin || !checkout){ return res.json({available:true}); }
    const token = process.env.AIRTABLE_TOKEN || process.env.AIRTABLE_API_KEY;
    const baseId = process.env.AIRTABLE_BASE_ID;
    const table = process.env.AIRTABLE_TABLE || process.env.AIRTABLE_TABLE_NAME || 'Bookings';
    if(!token || !baseId){ return res.json({available:true}); }
    const r = await axios.get('https://api.airtable.com/v0/' + baseId + '/' + table, {headers:{Authorization:'Bearer '+token}, params:{pageSize:100}});
    const records = r.data.records || [];
    for(const rec of records){
      const f = rec.fields || {};
      if(!f.Checkin || !f.Checkout){ continue; }
      if(f.Status === 'Cancelled'){ continue; }
      const exIn = String(f.Checkin).slice(0,10);
      const exOut = String(f.Checkout).slice(0,10);
      if(exIn < checkout && exOut > checkin){ return res.json({available:false}); }
    }
    return res.json({available:true});
  }catch(e){ return res.json({available:true}); }
});
// ===== VOICE TO TEXT - ALL LANGUAGES - ADDITIVE ONLY =====
async function transcribeVoice(mediaId){
  try{
    const meta = await axios.get('https://graph.facebook.com/v22.0/' + mediaId, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN}});
    const url = meta.data.url;
    const audio = await axios.get(url, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN}, responseType:'arraybuffer'});
    const form = new FormData();
    form.append('file', new Blob([audio.data], {type:'audio/ogg'}), 'voice.ogg');
    form.append('model', 'whisper-large-v3');
    form.append('response_format', 'text');
    const r = await axios.post('https://api.groq.com/openai/v1/audio/transcriptions', form, {headers:{Authorization:'Bearer ' + GROQ_API_KEY}});
    const txt = (typeof r.data === 'string' ? r.data : (r.data.text || '')).trim();
    console.log('VOICE TRANSCRIBED: ' + txt);
    return txt;
  }catch(e){ console.log('VOICE ERROR ' + e.message); return ''; }
}
// ===== WEBHOOK - 2 STYLES =====
app.post('/webhook', async (req,res)=>{
  try{
    const entry = req.body.entry && req.body.entry[0] && req.body.entry[0].changes && req.body.entry[0].changes[0] && req.body.entry[0].changes[0].value;
    const msg = entry && entry.messages && entry.messages[0];
       if(!msg || (msg.type!=='text' && msg.type!=='audio')){ return res.sendStatus(200); }
    // DEDUP - If Meta re-sends same message id, ignore it - stops answers at different times with no new question
    const mid = msg.id || '';
    if(mid && seenMsgIds.has(mid)){ console.log('DEDUP - duplicate msg id ignored: ' + mid); return res.sendStatus(200); }
    if(mid){ seenMsgIds.add(mid); setTimeout(()=>seenMsgIds.delete(mid), 10*60*1000); }
    const from = msg.from;
    let text = '';
    if(msg.type==='audio'){
      text = await transcribeVoice(msg.audio.id);
      if(!text){ await sendText(from, 'Sorry, I could not hear voice clearly. Please type your message.'); return res.sendStatus(200); }
    } else {
      text = msg.text.body.trim();
    }
    const lower = text.toLowerCase();
    const mem = await loadSession(from);
await logChat(from, 'user', text);
    // OWNER / HOST RULE - Exact answer, no Grok invention
    // Variations: Can I talk to owner? Can I talk to host? May I talk to host? Is host available to talk?
    const talkOwner = (lower.includes('talk') || lower.includes('speak')) && (lower.includes('owner') || lower.includes('host') || lower.includes('uday'));
    const hostAvailable = lower.includes('host') && lower.includes('available');
    if(talkOwner || hostAvailable){
      await sendText(from, 'Of course, yes. When I stop, Uday starts.');
      return res.sendStatus(200);
    }
    // WEBSITE RULE - ask website -> www.pachapp.green, NOT booking form
    if(lower.includes('website') || lower.includes('web site') || lower.includes('www.') || lower.includes('pachapp.green')){
      await sendText(from, 'www.pachapp.green');
      return res.sendStatus(200);
    }
    // OWNER / HOST IDENTITY RULE - who is owner / host?
    if((lower.includes('who') && (lower.includes('owner') || lower.includes('host'))) || lower.includes('who is the owner') || lower.includes('who is the host') || lower.includes('owner name') || lower.includes('host name')){
      await sendText(from, 'Mr Uday Hue, Reshma Uday, and Sarwaswa Uday.');
      return res.sendStatus(200);
    }
    // PICKUP / DROP - Caretaker Mr Sreejith - NEVER old number
    if(lower.includes('pickup') || lower.includes('pick up') || lower.includes('pickndrop') || lower.includes('pick n drop') || (lower.includes('pick') && lower.includes('drop')) || lower.includes('drop service')){
      await sendText(from, 'For pickup / drop, please WhatsApp / Call Caretaker Mr Sreejith +91 8943666911 - Our team will check and confirm.');
      return res.sendStatus(200);
    }
    // CARETAKER / MANAGER / MAN IN CHARGE - all -> Sreejith
    if(lower.includes('caretaker') || lower.includes('care taker') || lower.includes('manager') || lower.includes('in charge') || lower.includes('incharge') || lower.includes('man in charge') || lower.includes('person in charge') || lower.includes('staff') || lower.includes('who is in charge')){
      await sendText(from, 'Sreejith - +91 8943666911');
      return res.sendStatus(200);
    }
    // HOW MANY ROOMS - must say 4 rooms, NOT Okay - Rooms. What dates?
    if(lower.includes('how many room') || lower.includes('rooms are there') || lower.includes('number of rooms') || lower.includes('how many bedroom')){
      await sendText(from, '4 rooms.');
      return res.sendStatus(200);
    }
    // DO YOU HAVE PETS - Ladly dog
    if((lower.includes('do you have') && (lower.includes('pet') || lower.includes('dog'))) || lower.includes('any pet') || lower.includes('any dog') || lower.includes('have pets') || lower.includes('have dog')){
      await sendText(from, 'Yes, we have a dog called Ladly, it is a Pashmi.');
      return res.sendStatus(200);
    }
    // Detect group: WhatsApp group messages have different context - use hint if present
    const isGroupHint = !!(entry && (entry.group_id || (msg.context && msg.context.group_id)));
    // FIX - Do NOT reply to other resort ads. Precise: Only block if NOT real enquiry.
    const lc2 = text.toLowerCase();
    const isRealEnq = lc2.includes('pax') || lc2.includes('bachelor') || lc2.includes('bach') || lc2.includes('student') || lc2.includes('private property') || lc2.includes('pls dm') || lc2.includes('plz dm') || lc2.includes('available??') || lc2.includes('any private') || lc2.includes('any property');
    const isOtherAd = !isRealEnq && (lc2.includes('brook valley') || lc2.includes('instagram.com') || lc2.includes('igsh='));
    if(isOtherAd){ return res.sendStatus(200); }
    // ===== STYLE 2 - AGENT MODE - PRECISION + SPEED - CHECK FIRST =====
    if(isAgentMessage(text, isGroupHint)){
      await handleAgentMessage(from, text, isGroupHint);
      return res.sendStatus(200);
    }
    // ===== STYLE 1 - GUEST MODE - RELAXED, HUMAN =====
    // Fix: pickup/drop must NOT trigger photos. 'pick' contains 'pic', so do NOT use 'pic' alone.
    // Photos trigger only on real photo words, not on pick / pickup / pickndrop.
    const isPickup = lower.includes('pickup') || lower.includes('pickndrop') || lower.includes('pick up') || lower.includes('pick n drop') || lower.includes('drop');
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
    // Pickup/drop: do not invent facility. Ask to contact for pickup/drop, do not send photos.
    if(isPickup){
      await sendText(from, 'For pickup / drop, please WhatsApp / Call Caretaker Mr Sreejith +91 8943666911 - Our team will check and confirm.');
      return res.sendStatus(200);
    }
    // Payment / QR help
    if(lower.includes('qr') || lower.includes('utr') || (lower.includes('payment') && lower.includes('international'))){
      await sendText(from, QR_HELP_TEXT + '\n\n' + PIN_POINTS);
      return res.sendStatus(200);
    }
    const amen = getAmenitiesAnswer(text);
    if(amen){
      const dates = parseDates(text);
      if(dates.length>=1){
        const cin = dates[0];
        const cout = dates[1] || new Date(cin.getTime()+86400000);
        mem.checkin=cin; mem.checkout=cout;
        await saveSession(from, mem);
        const avail = await checkAvailability(cin, cout);
        const availLine = avail ? ('AVAILABLE for ' + fmt(cin) + ' to ' + fmt(cout) + '.') : ('NOT AVAILABLE for ' + fmt(cin) + ' to ' + fmt(cout) + '. Please try other dates.');
        await sendText(from, availLine + '\n\n' + amen + '\n\nShall I send you the booking form?');
        return res.sendStatus(200);
      }
            if(mem.checkin && mem.checkout){
        await sendText(from, amen + '\n\nYou asked for ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - still AVAILABLE. Shall I send booking form?');
      } else {
        await sendText(from, amen + '\n\nWhat dates are you planning?');
      }
      return res.sendStatus(200);
    }
    const dates = parseDates(text);
    if(dates.length>=1){
      const cin = dates[0];
      const cout = dates[1] || new Date(cin.getTime()+86400000);
      mem.checkin=cin; mem.checkout=cout;
      await saveSession(from, mem);
      const avail = await checkAvailability(cin, cout);
      if(!avail){
              if(!avail){
        const booked = await getBookedDaysForMonth(cin.getFullYear(), cin.getMonth());
        const cal = buildWeekCalendar(cin.getFullYear(), cin.getMonth(), booked);
        const monthTitle = cin.toLocaleDateString('en-IN', {month:'long', year:'numeric'});
        await sendText(from, 'Sorry, ' + fmt(cin) + ' is already booked ❌\n\n' + monthTitle + '\n\n' + cal + '\n\n✅ Available, ❌ Booked\n\nReply with a date you want, e.g. Dec 6');
        return res.sendStatus(200);
      }
            let villa = '';
                if(lower.includes('full villa') || lower.includes('full') || lower.includes('villa')) villa='Full Villa';
      else if(lower.includes('room')) villa='Rooms';
      mem.villaType = villa;
      await saveSession(from, mem);
      if(villa){
        await sendText(from, 'AVAILABLE for ' + fmt(cin) + ' to ' + fmt(cout) + ' - ' + villa + '.\n\nBooking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
        return res.sendStatus(200);
      }      
      await sendText(from, 'AVAILABLE for ' + fmt(cin) + ' to ' + fmt(cout) + '.\n\nDo you want Full Villa or Rooms?');
      return res.sendStatus(200);
    }
        if(lower.includes('full villa') || lower.includes('full') || lower.includes('villa') || lower.includes('room')){
      let villa='Rooms';
      if(lower.includes('full') || lower.includes('villa')) villa='Full Villa';
      mem.villaType=villa;
      await saveSession(from, mem);
      if(mem.checkin && mem.checkout){
        const avail2 = await checkAvailability(mem.checkin, mem.checkout);
        if(avail2){
          await sendText(from, 'AVAILABLE for ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - ' + villa + '.\n\nBooking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
        } else {
          await sendText(from, 'Sorry, rooms are not available for ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + '.\n\nPlease try other dates. What dates?');
        }
        return res.sendStatus(200);
      }
      await sendText(from, 'Okay - ' + villa + '.\n\nWhat dates are you planning?');
      return res.sendStatus(200);
    }
        if(lower.includes('book') || lower.includes('form') || lower.includes('confirm')){
      if(mem.checkin && mem.checkout){
        const villa2 = mem.villaType || 'Full Villa / Rooms';
        await sendText(from, 'Yes - for ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - ' + villa2 + '.\n\nBooking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
      } else {
        await sendText(from, 'Sure. What dates are you planning? And do you want Full Villa or Rooms?');
      }
      return res.sendStatus(200);
    }
    
    if(lower.includes('hi') || lower.includes('hello') || lower.includes('hey')){
      await sendText(from, 'Hi, I am Hearty! the AI Assist of Pachapp!!! Welcome to Pachapp Pool Villa, Wayanad.\n\nWhat dates are you planning?');
      return res.sendStatus(200);
    }
    // FIX - Month + Year but no day - e.g. jan 2026 - ask for exact day, do NOT fall to generic Grok
    const monthYearMatch = lower.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s*(2025|2026|2027)/);
    if(monthYearMatch && dates.length===0){
      const monthWord = monthYearMatch[0];
      await sendText(from, 'Hi, I am Hearty! the AI Assist of Pachapp!!!\n\nWhat exact dates in ' + monthWord + ' are you planning? Please give day - e.g. Jan 5 to Jan 7.');
      return res.sendStatus(200);
    }
      if(lower.includes('already told') || lower.includes('i told you') || lower.includes('told you') || lower.includes('why asking') || lower.includes('date i said') || lower.includes('i said')){
      if(mem.checkin && mem.checkout){
        await sendText(from, 'Yes, you told me - ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - ' + (mem.villaType || 'Full Villa / Rooms') + '.\n\nBooking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
      } else {
        await sendText(from, 'Sorry, I missed it. What dates are you planning?');
      }
      return res.sendStatus(200);
    }
        if(lower.includes('price') || lower.includes('rate') || lower.includes('cost') || lower.includes('how much') || lower.includes('charge')){
      if(mem.checkin && mem.checkout){
        await sendText(from, 'For ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - Full Villa\nWeekday Rs 6400 / Weekend Rs 8000 / Festival-Holiday Rs 9600 for 8 people. Extra Rs 800 per head beyond 8.\n\nYou can calculate exact price in booking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.');
      } else {
        await sendText(from, 'Full Villa - Weekday Rs 6400 / Weekend Rs 8000 / Festival-Holiday Rs 9600 for 8 people. Extra Rs 800 per head beyond 8.\n\nWhat dates are you planning?');
      }
      return res.sendStatus(200);
    }
    // Grok for relaxed human guest conversation - only for guest mode, not agent mode
    const grokOut = await grokReply(text, mem);
    if(grokOut){
      await sendText(from, grokOut);
      return res.sendStatus(200);
    }
    await sendText(from, 'Hi, I am Hearty! the AI Assist of Pachapp!!! Welcome to Pachapp Pool Villa, Wayanad.\n\nWhat dates are you planning?');
    return res.sendStatus(200);
  }catch(e){ console.log('WEBHOOK ERROR ' + e.message + ' DETAIL:' + JSON.stringify(e.response ? e.response.data : 'no-response')); return res.sendStatus(200); }
});

app.get('/webhook', (req,res)=>{
  const VERIFY = process.env.VERIFY_TOKEN || 'pachapp123';
  if(req.query['hub.verify_token']===VERIFY) return res.send(req.query['hub.challenge']);
  return res.sendStatus(403);
});

app.get('/', (req,res)=> res.send('Pachapp AI Live - V59 MERGED - Caretaker + 4 Rooms + Ladly - Website + Owner Names + Caretaker - No DM Newline + Karaoke + No DJ - Dates Crash Fixed + Agent Members - jan1 Fix + No Generic Grok - No Yesterday AVAILABLE - Owner Starts + No Duplicate - No Duplicate + Owner + Hearty Single - Hearty Single + Owner Rule - Hearty + Owner Rule - Hearty + All Corrections + Member + 8 Pax Rule'));
const PORT = process.env.PORT || 10000;
app.listen(PORT, ()=> console.log('Live on ' + PORT));
