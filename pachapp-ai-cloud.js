const ex = require('expr' + 'ess');
const ax = require('ax' + 'ios');
const app = ex();
app.use(ex.json());
app.use(ex.static(__dirname));
app.use((req,res,next)=>{
  res.header('Access-Control-Allow-Origin','*');
  res.header('Access-Control-Allow-Headers','Content-Type');
  res.header('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  if(req.method==='OPTIONS') return res.sendStatus(200);
  next();
});
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_ID;
const AIRTABLE_TOKEN = process.env.AIRTABLE_TOKEN || process.env.AIRTABLE_API_KEY;
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID || 'appQrwByIT5af54K3';
const AIRTABLE_TABLE = process.env.AIRTABLE_TABLE || 'Bookings';
const GROQ_API_KEY = process.env.GROQ_API_KEY || process.env.GROQ_KEY;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'pachapp123';
const GITHUB_BASE = 'https://raw.githubusercontent.com/Pachapp/pachapp-ai/main/';
const BOOKING_FORM = 'https://pachapp-ai-1.onrender.com/booking-form.html';
const AGENT_FORM = 'https://pachapp-ai-1.onrender.com/booking-form-agent.html';
const WEBSITE = 'https://www.pachapp.green';
const QR_HELP_PHONE = '+91 99619 17169';
const QR_HELP_TEXT = 'If international payment stuck with QR code, WhatsApp / Call ' + QR_HELP_PHONE;
const FIRST_PHOTOS = [GITHUB_BASE + 'room1.jpg', GITHUB_BASE + 'outdoor1.jpg', GITHUB_BASE + 'pool1.jpg'];
const SECOND_PHOTOS = [GITHUB_BASE + 'room1.jpg', GITHUB_BASE + 'room2.jpg', GITHUB_BASE + 'room3.jpg', GITHUB_BASE + 'room4.jpg', GITHUB_BASE + 'pool1.jpg', GITHUB_BASE + 'pool2.jpg', GITHUB_BASE + 'pool3.jpg', GITHUB_BASE + 'outdoor1.jpg', GITHUB_BASE + 'outdoor2.jpg', GITHUB_BASE + 'outdoor3.jpg'];
const CHECKIN = '2 PM', CHECKOUT = '12 PM';
const POOL_INFO = 'Pool Private, Depth 120 cm, Kids allowed with adult, Pool towels not provided, Pool Jacuzzi in pool, Working Yes. Pool: 8 AM to 11 PM. Please always enquire with the staff in charge.';
const FOOD_INFO = 'Breakfast Free for Full Villa only. Dinner Paid Rs 250. Tea / Coffee Free and Paid options. Kettle in kitchen, not in room.';
const FACILITIES = 'Wi-Fi, CCTV, TV, Hot water, Filtered water, Free and Paid Breakfast / Dinner, Pet friendly (Rs 1000 pet charge), Free parking for 6 cars, Private Kitchen, Inverter, First aid kit, Fire extinguisher, Caretaker on call 24 hours, Housekeeping if asked';
const PIN_POINTS = '20% Advance mandatory. Advance is not refundable. Balance at check-in. Please show valid ID at arrival. Diseased not allowed in pool. No Outdoor Activities in bad weather.';
const AMEN = 'Pachapp Pool Villa - Wayanad\nArrival: ' + CHECKIN + '\nDeparture: ' + CHECKOUT + '\nMax 20 guests for Full Villa\n4 rooms, all King size beds, each room attached bathroom, total 7 bathrooms.\nFacilities: ' + FACILITIES + '\nFood: ' + FOOD_INFO + '\nPool: ' + POOL_INFO + '\nImportant: ' + PIN_POINTS;
let groqReady = !!GROQ_API_KEY;
console.log('GROQ READY:' + groqReady);
async function grokReply(userText){
  if(!groqReady) return null;
  try{
    const sys = 'You are Pachapp AI Agent for Pachapp Pool Villa, Wayanad. Aim: Talking and convincing the guest and tactfully doing the business. Talk like warm human, relaxed, friendly. Never invent facilities. Only use: ' + AMEN + ' Booking form: ' + BOOKING_FORM + ' Payment help: ' + QR_HELP_TEXT + ' If guest asks photos, say you will send photos. If guest asks availability, ask dates. Keep replies short, human, warm.';
    const r = await ax.post('https://api.g' + 'roq.com/openai/v1/chat/completions', {model:'openai/gpt-oss-20b', messages:[{role:'system', content:sys},{role:'user', content:userText}]}, {headers:{Authorization:'Bearer ' + GROQ_API_KEY, 'Content-Type':'application/json'}});
    const out = r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message && r.data.choices[0].message.content;
    return out ? out.trim() : null;
  }catch(e){ console.log('GROK ERROR ' + e.message); return null; }
}
const memory = {};
function getMem(p){ if(!memory[p]) memory[p]={photoCount:0}; return memory[p]; }
function parseDates(text){
  const lower = text.toLowerCase();
  const today = new Date(); today.setHours(0,0,0,0);
  const tomorrow = new Date(today.getTime()+86400000);
  if(lower.includes('today') && lower.includes('tomorrow')) return [today, tomorrow];
  if(lower.includes('today') && (lower.includes('@all') || lower.includes('vythiri') || lower.includes('wayanad'))) return [today, tomorrow];
  if(lower.includes('tomorrow') && !lower.includes('today')) return [tomorrow, new Date(tomorrow.getTime()+86400000)];
  const months = {jan:0, january:0, feb:1, february:1, mar:2, march:2, apr:3, april:3, may:4, jun:5, june:5, jul:6, july:6, aug:7, august:7, sep:8, sept:8, september:8, oct:9, october:9, nov:10, november:10, dec:11, december:11};
  const dates = [];
  const re1 = /(\d{1,2})\s*[\/\-\.]\s*(\d{1,2})/g; let m;
  while((m=re1.exec(lower))!==null){
    let d=parseInt(m[1],10), mo=parseInt(m[2],10)-1;
    if(mo>=0 && mo<12 && d>=1 && d<=31){ let y=new Date().getFullYear(); let dt=new Date(y,mo,d); if(dt < new Date(new Date().setHours(0,0,0,0))) dt.setFullYear(y+1); dates.push(dt); }
  }
  const parts = lower.replace(/,/g,' ').split(/\s+/);
  for(let i=0;i<parts.length;i++){
    if(months[parts[i]]!==undefined){
      let mo=months[parts[i]]; let d=null;
      if(i>0 && /^\d{1,2}$/.test(parts[i-1])) d=parseInt(parts[i-1],10);
      else if(i+1<parts.length && /^\d{1,2}$/.test(parts[i+1])) d=parseInt(parts[i+1],10);
      if(d){ let y=new Date().getFullYear(); let dt=new Date(y,mo,d); if(dt < new Date(new Date().setHours(0,0,0,0))) dt.setFullYear(y+1); if(!dates.find(x=>x.getTime()===dt.getTime())) dates.push(dt); }
    }
  }
  return dates.sort((a,b)=>a-b);
}
function fmt(d){ return d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}); }
async function checkAvailability(checkin, checkout){
  try{
    const url = 'https://api.air' + 'table.com/v0/' + AIRTABLE_BASE_ID + '/' + AIRTABLE_TABLE;
    const res = await ax.get(url, {headers:{Authorization:'Bearer ' + AIRTABLE_TOKEN}, params:{pageSize:100}});
    const records = res.data.records || [];
    for(const r of records){
      const f = r.fields || {}; if(f.Status === 'Cancelled') continue;
      const exIn = f.Checkin || f['Check-in'] || f.CheckIn || f.Date;
      const exOut = f.Checkout || f['Check-out'] || f.CheckOut;
      if(!exIn || !exOut) continue;
      if(checkin < new Date(exOut) && checkout > new Date(exIn)) return false;
    }
    return true;
  }catch(e){ console.log('AVAIL ERROR ' + e.message); return true; }
}
async function sendText(to, body){
  await ax.post('https://graph.face' + 'book.com/v22.0/' + PHONE_NUMBER_ID + '/messages', {messaging_product:'whats' + 'app', to:to, type:'text', text:{body:body}}, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
}
async function sendImage(to, link, caption){
  await ax.post('https://graph.face' + 'book.com/v22.0/' + PHONE_NUMBER_ID + '/messages', {messaging_product:'whats' + 'app', to:to, type:'image', image:{link:link, caption:caption||''}}, {headers:{Authorization:'Bearer ' + WHATSAPP_TOKEN, 'Content-Type':'application/json'}});
}
function getAmenitiesAnswer(text){
  const t = text.toLowerCase();
  if(t.includes('pool') || t.includes('swim')) return POOL_INFO;
  if(t.includes('breakfast') || t.includes('food') || t.includes('dinner') || t.includes('eat')) return FOOD_INFO;
  if(t.includes('parking') || t.includes('car')) return 'Free parking for 6 cars.';
  if(t.includes('pet') || t.includes('dog')) return 'Pet friendly (Rs 1000 pet charge).';
  if(t.includes('barbecue') || t.includes('bbq') || t.includes('grill')) return 'Barbecue - Free for self use, Rs 250 for staff assistance, Rs 750 per 1 Kg Chicken.';
  if(t.includes('campfire') || t.includes('camp fire') || t.includes('bonfire')) return 'Campfire - Rs 500. Campfire time: 7 PM to 11 PM.';
  if(t.includes('music') || t.includes('keyboard') || t.includes('guitar') || t.includes('tabla') || t.includes('instrument') || t.includes('roland')) return 'Music on Rent - Keyboard Rs 2000, Roland Rs 1000, Guitar Rs 1000, Tabla Rs 1000. Music time: 7 PM to 11 PM.';
  if(t.includes('timing') || t.includes('time') || t.includes('open') || t.includes('close') || t.includes('start')) return 'Pool: 8 AM to 11 PM, Campfire: 7 PM to 11 PM, Music: 7 PM to 11 PM, Grill: 11 PM.';
  if(t.includes('checkin') || t.includes('check-in') || t.includes('arrival') || t.includes('check in')) return 'Arrival / Check-in time: ' + CHECKIN + '.';
  if(t.includes('checkout') || t.includes('check-out') || t.includes('departure') || t.includes('check out')) return 'Departure / Check-out time: ' + CHECKOUT + '.';
  if(t.includes('advance') || t.includes('payment') || t.includes('refund') || t.includes('cancel') || t.includes('qr') || t.includes('utr')) return 'Important: ' + PIN_POINTS + ' ' + QR_HELP_TEXT;
  if(t.includes('wifi') || t.includes('wi-fi') || t.includes('internet')) return 'Wi-Fi available.';
  if(t.includes('facilit') || t.includes('amenit') || t.includes('what is there') || t.includes('what do you have')) return AMEN;
  return null;
}
function isAgentMessage(text, isGroupHint){
  const t = text.toLowerCase(); let s = 0;
  if(isGroupHint) s += 3;
  if(t.includes('pax')) s += 2;
  if(t.includes('bachelor') || t.includes('bach')) s += 2;
  if(t.includes('student')) s += 2;
  if(t.includes('private property')) s += 2;
  if(t.includes('pls dm') || t.includes('plz dm') || t.includes('dm')) s += 2;
  if(t.includes('available??') || t.includes('available?') || t.includes('any available') || t.includes('any property')) s += 2;
  if(t.includes('check in') && t.includes('check out')) s += 3;
  if(t.includes('adults')) s += 2;
  if(t.includes('kids') || t.includes('kuds')) s += 1;
  if(t.includes('family')) s += 1;
  if(t.includes('availability') && t.includes('dm')) s += 3;
  if(t.includes('adult')) s += 2;
  if(t.includes('private pool')) s += 2;
  if(t.includes('any private')) s += 2;
  if(t.includes('availability enquiry')) s += 3;
  if(t.includes('total number of guests')) s += 2;
  if(t.includes('full property')) s += 2;
  if(t.includes('please dm')) s += 2;
  if(t.includes('couple')) s += 2;
  if(t.includes('@all')) s += 2;
  if(t.includes('pool villa')) s += 2;
  if(text.length < 120 && (t.includes('pax') || t.includes('bachelor') || t.includes('student') || t.includes('private property'))) s += 2;
    return s >= 4;
}
function parseAgentEnquiry(text){
  const dates = parseDates(text); const lower = text.toLowerCase(); let pax = null;
  const am = lower.match(/adult[s]?\s*(\d{1,3})/) || lower.match(/no of adults\s*(\d{1,3})/);
  const km = lower.match(/kuds\s*(\d{1,3})/) || lower.match(/kids?\s*(\d{1,3})/);
  if(am){ pax = parseInt(am[1],10); if(km) pax += parseInt(km[1],10); }
  const tg = lower.match(/total number of guests\s*[:]?\s*(\d{1,3})/);
  if(tg && !pax) pax = parseInt(tg[1],10);
  const cm = lower.match(/(\d{1,3})\s*couples?/) || lower.match(/couples?\s*[-:]?\s*(\d{1,3})/);
  if(cm && !pax) pax = parseInt(cm[1],10)*2;
  const pm = lower.match(/(\d{1,3})\s*pax/) || lower.match(/(\d{1,3})\s*(members|bachelor|bach|student|family|couple|pax)/);
  if(pm) pax = parseInt(pm[1],10);
  let paxType = '';
  if(lower.includes('bachelor') || lower.includes('bach')) paxType = 'Bachelors';
  else if(lower.includes('student')) paxType = 'Student';
  else if(lower.includes('family')) paxType = 'Family';
  else if(lower.includes('couple')) paxType = 'Couple';
  else if(lower.includes('members')) paxType = 'Members';
  return {dates, pax, paxType};
}
async function handleAgentMessage(from, text, isGroup){
  const parsed = parseAgentEnquiry(text); const dates = parsed.dates;
  if(dates.length < 1){ await sendText(from, 'Pachapp Wayanad - Date? Pax? Full Villa / Rooms? - DM'); return; }
  const cin = dates[0]; const cout = dates[1] || new Date(cin.getTime() + 86400000);
  const avail = await checkAvailability(cin, cout);
  const paxStr = parsed.pax ? parsed.pax + ' Pax ' + parsed.paxType : (parsed.paxType || '');
  if(!avail){
    if(isGroup) return;
    await sendText(from, 'Sorry, no room for ' + fmt(cin) + ' to ' + fmt(cout) + '. Which other day do you want?'); return;
    // PAX PARSER - accepts Member / Pax / Guest / Adults / People / We are 7
  function parsePax(lower) {
    let couples = 0;
    let mC = lower.match(/(\d+)\s*couple/);
    if (mC) couples = parseInt(mC[1], 10);
    if (lower.includes('three couples')) couples = 3;
    if (lower.includes('two couples')) couples = 2;
    let kids = 0;
    let mK = lower.match(/(\d+)\s*(kid|child)/);
    if (mK) kids = parseInt(mK[1], 10);
    let adults = null;
    let pats = [
      /member\s*:?\s*(\d+)/,
      /pax\s*:?\s*(\d+)/,
      /guest[s]?\s*:?\s*(\d+)/,
      /(\d+)\s*adult/,
      /adult[s]?\s*:?\s*(\d+)/,
      /(\d+)\s*(member|pax|guest|person|people|head)/,
      /we are\s+(\d+)/,
      /group of\s+(\d+)/,
      /total\s*:?\s*(\d+)/
    ];
    for (let re of pats) {
      let m = lower.match(re);
      if (m) { adults = parseInt(m[1], 10); break; }
    }
    let totalAdults = 0;
    if (adults !== null) totalAdults = adults;
    if (couples > 0) {
      if (adults === null) totalAdults = couples * 2;
      else if (lower.includes('+') && lower.includes('couple')) totalAdults = adults + couples * 2;
    }
    return { adults: adults, kids: kids, couples: couples, totalAdults: totalAdults };
  }
  // ELIGIBILITY - GROUP ONLY: 8 or more reply, less than 8 silent
  let p = parsePax(lower);
  if (p.totalAdults > 0 && p.totalAdults < 8 && p.couples < 3) {
    return;
  }
  const reply = 'DM - CHECK IN ' + fmt(cin) + '\nCHECK OUT ' + fmt(cout) + '\n4 bedroom private pool property available per head 800 with breakfast - ' + (paxStr ? paxStr + ' - ' : '') + '\nBooking form: ' + AGENT_FORM;
  await sendText(from, reply);
}
app.post('/api/bookings', async (req,res)=>{
  try{
    const b = req.body || {};
    if(!AIRTABLE_TOKEN || !AIRTABLE_BASE_ID) return res.json({ok:false, error:'Airtable not configured'});
    const roomsCount = Number(b.rooms) || 0;
    const fields = {Name:b.name, Phone:b.phone, Checkin:b.date, Checkout:b.checkout, Nights:b.nights, Stay:b.stay, Rooms:roomsCount, Adults:b.adults, Kids06:b.kids06, Kids612:b.kids612, Breakfast:b.breakfast, Notes:b.notes, Total:b.total, Advance:b.advance, Status:b.status || 'Pending - Waiting for Verification', UTR:b.utr};
    const r = await ax.post('https://api.air' + 'table.com/v0/' + AIRTABLE_BASE_ID + '/' + AIRTABLE_TABLE, {records:[{fields:fields}]}, {headers:{Authorization:'Bearer '+AIRTABLE_TOKEN, 'Content-Type':'application/json'}});
    return res.json({ok:true, id:r.data.id});
  }catch(e){ console.log('AIRTABLE ERROR ' + JSON.stringify(e.response ? e.response.data : e.message)); return res.json({ok:false, error:e.message}); }
});
app.get('/api/check-availability', async (req,res)=>{
  try{
    const checkin = req.query.checkin || ''; const checkout = req.query.checkout || '';
    if(!checkin || !checkout) return res.json({available:true});
    if(!AIRTABLE_TOKEN || !AIRTABLE_BASE_ID) return res.json({available:true});
    const r = await ax.get('https://api.air' + 'table.com/v0/' + AIRTABLE_BASE_ID + '/' + AIRTABLE_TABLE, {headers:{Authorization:'Bearer '+AIRTABLE_TOKEN}, params:{pageSize:100}});
    const records = r.data.records || [];
    for(const rec of records){
      const f = rec.fields || {}; if(!f.Checkin || !f.Checkout) continue; if(f.Status === 'Cancelled') continue;
      const exIn = String(f.Checkin).slice(0,10); const exOut = String(f.Checkout).slice(0,10);
      if(exIn < checkout && exOut > checkin) return res.json({available:false});
    }
    return res.json({available:true});
  }catch(e){ return res.json({available:true}); }
});
app.post('/webhook', async (req,res)=>{
  try{
    const entry = req.body.entry && req.body.entry[0] && req.body.entry[0].changes && req.body.entry[0].changes[0] && req.body.entry[0].changes[0].value;
    const msg = entry && entry.messages && entry.messages[0];
    if(!msg || msg.type!=='text') return res.sendStatus(200);
    const from = msg.from; const text = msg.text.body.trim(); const lower = text.toLowerCase(); const mem = getMem(from);
    const isGroupHint = !!(entry && (entry.group_id || (msg.context && msg.context.group_id)));
    const lc2 = text.toLowerCase();
    const isRealEnq = lc2.includes('pax') || lc2.includes('bachelor') || lc2.includes('bach') || lc2.includes('student') || lc2.includes('private property') || lc2.includes('pls dm') || lc2.includes('plz dm') || lc2.includes('available??') || lc2.includes('any private') || lc2.includes('any property');
    const isOtherAd = !isRealEnq && (lc2.includes('brook valley') || lc2.includes('instagram.com') || lc2.includes('igsh='));
    if(isOtherAd) return res.sendStatus(200);
    if(isAgentMessage(text, isGroupHint)){ await handleAgentMessage(from, text, isGroupHint); return res.sendStatus(200); }
    // HEARTY IDENTITY + HOST
    if(lower.includes('who are you') || lower.includes('your name') || lower.includes('whats your name') || lower.includes("what's your name") || lower.includes('who is this') || lower.includes('who am i talking') || lower.includes('who is speaking') || lower.includes('may i know your name') || lower.includes('your good name') || lower.includes('are you hearty') || lower.includes('is this hearty') || lower.includes('you are ai') || lower.includes('you are a bot') || lower.includes('you are a robot') || lower.includes('i think you are') || lower.includes('i doubt') || lower.includes('are you real') || (lower.includes('are you') && (lower.includes('bot') || lower.includes('ai') || lower.includes('robot') || lower.includes('human') || lower.includes('real') || lower.includes('artificial') || lower.includes('machine') || lower.includes('assistant')))){
      await sendText(from, 'I am Hearty, Pachapp\'s AI Assist !!!');
      return res.sendStatus(200);
    }
    if((lower.includes('talk') || lower.includes('speak') || lower.includes('call') || lower.includes('contact') || lower.includes('connect')) && (lower.includes('host') || lower.includes('owner') || lower.includes('uday') || lower.includes('manager') || lower.includes('human'))){
      await sendText(from, 'Ofcourse Yes! When I stops Uday will Start!!!');
      return res.sendStatus(200);
    }
    const isPickup = lower.includes('pickup') || lower.includes('pickndrop') || lower.includes('pick up') || lower.includes('pick n drop') || lower.includes('drop');
    if(!isPickup && (lower.includes('photo') || lower.includes('photos') || lower.includes('image') || lower.includes('images') || lower.includes('pics') || lower.includes('picture') || lower.includes('pictures'))){
      if(lower.includes('more')){
        if(mem.photoCount===0){ mem.photoCount=1; for(const p of SECOND_PHOTOS){ try{ await sendImage(from,p); }catch(e){} } await sendText(from, 'These are 10 photos - 4 Rooms, 3 Pool, 3 Outdoor.\n\nWant all photos + videos? Type - more photos'); return res.sendStatus(200); }
        else { mem.photoCount=2; await sendText(from, 'For all photos + videos, please visit our website:\n' + WEBSITE); return res.sendStatus(200); }
      } else { mem.photoCount=0; for(const p of FIRST_PHOTOS){ try{ await sendImage(from,p); }catch(e){} } await sendText(from, 'These are 3 photos - 1 Room, 1 Outdoor, 1 Pool.\n\nWant more photos? Type - more photos'); return res.sendStatus(200); }
    }
    if(isPickup){ await sendText(from, 'For pickup / drop, please WhatsApp / Call ' + QR_HELP_PHONE + ' - Our team will check and confirm.'); return res.sendStatus(200); }
    if(lower.includes('qr') || lower.includes('utr') || (lower.includes('payment') && lower.includes('international'))){ await sendText(from, QR_HELP_TEXT + '\n\n' + PIN_POINTS); return res.sendStatus(200); }
    const amen = getAmenitiesAnswer(text);
    if(amen){
      const dates = parseDates(text);
      if(dates.length>=1){ const cin = dates[0]; const cout = dates[1] || new Date(cin.getTime()+86400000); mem.checkin=cin; mem.checkout=cout; const avail = await checkAvailability(cin, cout); const availLine = avail ? ('AVAILABLE for ' + fmt(cin) + ' to ' + fmt(cout) + '.') : ('NOT AVAILABLE for ' + fmt(cin) + ' to ' + fmt(cout) + '. Please try other dates.'); await sendText(from, availLine + '\n\n' + amen + '\n\nShall I send you the booking form?'); return res.sendStatus(200); }
      await sendText(from, amen + '\n\nWhat dates are you planning?'); return res.sendStatus(200);
    }
    const dates = parseDates(text);
    if(dates.length>=1){
      const cin = dates[0]; const cout = dates[1] || new Date(cin.getTime()+86400000); mem.checkin=cin; mem.checkout=cout; const avail = await checkAvailability(cin, cout);
      if(!avail){ await sendText(from, 'Sorry, rooms are not available for ' + fmt(cin) + ' to ' + fmt(cout) + '.\n\nPlease try other dates. What dates?'); return res.sendStatus(200); }
      let villa = mem.villaType || '';
      if(lower.includes('full villa') || lower.includes('full') || lower.includes('villa')) villa='Full Villa'; else if(lower.includes('room')) villa='Rooms';
      if(villa) mem.villaType=villa;
      if(villa){ await sendText(from, 'AVAILABLE for ' + fmt(cin) + ' to ' + fmt(cout) + ' - ' + villa + '.\n\nBooking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.'); return res.sendStatus(200); }
      await sendText(from, 'AVAILABLE for ' + fmt(cin) + ' to ' + fmt(cout) + '.\n\nDo you want Full Villa or Rooms?'); return res.sendStatus(200);
    }
    if(lower.includes('full villa') || lower.includes('full') || lower.includes('villa') || lower.includes('room')){
      let villa='Rooms'; if(lower.includes('full') || lower.includes('villa')) villa='Full Villa'; mem.villaType=villa;
      if(mem.checkin && mem.checkout){ await sendText(from, 'AVAILABLE for ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - ' + villa + '.\n\nBooking form:\n' + BOOKING_FORM + '\n\nPlease fill it to confirm.'); return res.sendStatus(200); }
      await sendText(from, 'Okay - ' + villa + '.\n\nWhat dates are you planning?'); return res.sendStatus(200);
    }
    if(lower.includes('book') || lower.includes('form') || lower.includes('confirm')){
      if(mem.checkin && mem.checkout && mem.villaType){ await sendText(from, 'AVAILABLE for ' + fmt(mem.checkin) + ' to ' + fmt(mem.checkout) + ' - ' + mem.villaType + '.\n\nBooking form:\n' + BOOKING_FORM); return res.sendStatus(200); }
      await sendText(from, 'What dates are you planning?'); return res.sendStatus(200);
    }
    if(lower.includes('hi') || lower.includes('hello') || lower.includes('hey')){ await sendText(from, 'Hi, Welcome to Pachapp Pool Villa, Wayanad.\n\nWhat dates are you planning?'); return res.sendStatus(200); }
    const grokOut = await grokReply(text);
    if(grokOut){ await sendText(from, grokOut); return res.sendStatus(200); }
    await sendText(from, 'Welcome to Pachapp Pool Villa, Wayanad.\n\nWhat dates are you planning?');
    return res.sendStatus(200);
  }catch(e){ console.log('WEBHOOK ERROR ' + e.message); return res.sendStatus(200); }
});
app.get('/webhook', (req,res)=>{
  if(req.query['hub.verify_token']===VERIFY_TOKEN) return res.send(req.query['hub.challenge']);
  return res.sendStatus(403);
});
app.get('/', (req,res)=> res.send('Pachapp AI Live - V45 Compact - Guest + Agent'));
const PORT = process.env.PORT || 10000;
// FIXED parseDates - overrides old one - handles 28-30 Dec, Dec 28-30
function parseDates(text){
  const lower = text.toLowerCase();
  const today = new Date(); today.setHours(0,0,0,0);
  const tomorrow = new Date(today.getTime()+86400000);
  if(lower.includes('today') && lower.includes('tomorrow')) return [today, tomorrow];
  if(lower.includes('today') && (lower.includes('@all') || lower.includes('vythiri') || lower.includes('wayanad'))) return [today, tomorrow];
  if(lower.includes('tomorrow') && !lower.includes('today')) return [tomorrow, new Date(tomorrow.getTime()+86400000)];
  const months = {jan:0, january:0, feb:1, february:1, mar:2, march:2, apr:3, april:3, may:4, jun:5, june:5, jul:6, july:6, aug:7, august:7, sep:8, sept:8, september:8, oct:9, october:9, nov:10, november:10, dec:11, december:11};
  const mk = (y,mo,d)=>{ let dt=new Date(y,mo,d); if(dt < new Date(new Date().setHours(0,0,0,0))) dt.setFullYear(y+1); return dt; };
  const y = new Date().getFullYear();
  let m = lower.match(/(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\s*(\d{1,2})\s*(?:to|-|–)\s*(?:(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\s*)?(\d{1,2})/);
  if(m){ const mo1=months[m[1].slice(0,3)]!==undefined?months[m[1].slice(0,3)]:months[m[1]]; const d1=parseInt(m[2],10); const mo2=m[3]?(months[m[3].slice(0,3)]!==undefined?months[m[3].slice(0,3)]:months[m[3]]):mo1; const d2=parseInt(m[4],10); return [mk(y,mo1,d1), mk(y,mo2,d2)]; }
  m = lower.match(/(\d{1,2})\s*(?:to|-|–)\s*(\d{1,2})\s*(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)/);
  if(m){ const mo=months[m[3].slice(0,3)]!==undefined?months[m[3].slice(0,3)]:months[m[3]]; return [mk(y,mo,parseInt(m[1],10)), mk(y,mo,parseInt(m[2],10))]; }
  m = lower.match(/(\d{1,2})\s*(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\s*(?:to|-|–)\s*(\d{1,2})\s*(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)/);
  if(m){ const mo1=months[m[2].slice(0,3)]!==undefined?months[m[2].slice(0,3)]:months[m[2]]; const mo2=months[m[4].slice(0,3)]!==undefined?months[m[4].slice(0,3)]:months[m[4]]; return [mk(y,mo1,parseInt(m[1],10)), mk(y,mo2,parseInt(m[3],10))]; }
  const dates = [];
  const re1 = /(\d{1,2})\s*[\/\-\.]\s*(\d{1,2})/g; let mm;
  while((mm=re1.exec(lower))!==null){
    let d=parseInt(mm[1],10), mo=parseInt(mm[2],10)-1;
    if(mo>=0 && mo<12 && d>=1 && d<=31){ let dt=new Date(y,mo,d); if(dt < new Date(new Date().setHours(0,0,0,0))) dt.setFullYear(y+1); dates.push(dt); }
  }
  const parts = lower.replace(/,/g,' ').split(/\s+/);
  for(let i=0;i<parts.length;i++){
    if(months[parts[i]]!==undefined){
      let mo=months[parts[i]]; let d=null;
      if(i>0 && /^\d{1,2}$/.test(parts[i-1])) d=parseInt(parts[i-1],10);
      else if(i+1<parts.length && /^\d{1,2}$/.test(parts[i+1])) d=parseInt(parts[i+1],10);
      if(d){ let dt=new Date(y,mo,d); if(dt < new Date(new Date().setHours(0,0,0,0))) dt.setFullYear(y+1); if(!dates.find(x=>x.getTime()===dt.getTime())) dates.push(dt); }
    }
  }
  return dates.sort((a,b)=>a-b);
}
// AGENT RULE: Pax < 8 = silent, no reply
async function handleAgentMessage(from, text, isGroup){
  const parsed = parseAgentEnquiry(text); const dates = parsed.dates;
  if(parsed.pax !== null && parsed.pax < 8) return;
  if(dates.length < 1){ await sendText(from, 'Pachapp Wayanad - Date? Pax? Full Villa / Rooms? - DM'); return; }
  const cin = dates[0]; const cout = dates[1] || new Date(cin.getTime() + 86400000);
  const avail = await checkAvailability(cin, cout);
  const paxStr = parsed.pax ? parsed.pax + ' Pax ' + parsed.paxType : (parsed.paxType || '');
  if(!avail){
    if(isGroup) return;
    await sendText(from, 'Sorry, no room for ' + fmt(cin) + ' to ' + fmt(cout) + '. Which other day do you want?'); return;
  }
  const reply = 'DM - CHECK IN ' + fmt(cin) + '\nCHECK OUT ' + fmt(cout) + '\n4 bedroom private pool property available per head 800 with breakfast - ' + (paxStr ? paxStr + ' - ' : '') + '\nBooking form: ' + AGENT_FORM;
  await sendText(from, reply);
}
app.listen(PORT, ()=> console.log('Live on ' + PORT));
