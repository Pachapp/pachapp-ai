// Runs without internet: WhatsApp, Airtable, weather and AI are all replaced by stand-ins.
process.env.AIRTABLE_TOKEN = 'x'; process.env.WHATSAPP_TOKEN = 'x'; process.env.PHONE_NUMBER_ID = '1';
process.env.GROQ_API_KEY = 'x'; process.env.AIRBNB_ICAL_URL = 'https://airbnb.test/full.ics'; process.env.AIRBNB_ROOMS_ICAL_URL = 'https://airbnb.test/2.ics, https://airbnb.test/3.ics'; process.env.OWNER_PHONE = '910000000001'; process.env.OWNER_PASSWORD = 'test password'; process.env.ALERT_PHONE = '910000000002';
process.env.ALERT_TEMPLATE = 'hearty_alert'; process.env.GUEST_TEMPLATE = 'booking_received';
process.env.EXPENSE_KEY = 'abcdef123456'; process.env.EXPENSE_TEMPLATE = 'expense_form'; process.env.OWNER_EMAIL = 'owner@example.com'; process.env.GMAIL_APP_PASSWORD = 'abcd efgh ijkl mnop';
const nodemailer = require('nodemailer'); let mails = [], mailDown = false, mailAuth = null;
nodemailer.createTransport = o => { mailAuth = o.auth; return {sendMail: async m => { if(mailDown) throw new Error('mail down'); mails.push(m); }, verify: async () => true}; };
const test = require('node:test'); const assert = require('node:assert'); const axios = require('axios');
let rows = [], sent = [], saved = [], columns = null, aiSays = 'Hello', aiCalls = [], weather = null, patched = [], ical = '', small = '', atDown = false;
let uploads = [], mediaDown = false;
const fail = (status, error) => Object.assign(new Error('http ' + status), {response: {status, data: {error}}});
axios.get = async (url) => {
  if(url.includes('airtable')){ if(atDown) throw new Error('down'); return {data: {records: rows}}; }
  if(url.includes('airbnb.test')){ if(ical === null) throw new Error('down'); return {data: 'BEGIN:VCALENDAR\r\n' + (url.includes('full') ? ical : url.includes('/2.') ? small : '') + 'END:VCALENDAR'}; }
  if(url.includes('api.met.no')){ if(!weather) throw new Error('down'); return {headers: {}, data: {properties: {timeseries: weather}}}; }
  throw new Error('unexpected ' + url);
};
axios.patch = async (url, b) => { patched.push([url, b]); return {data: {}}; };
axios.post = async (url, b) => {
  if(url.endsWith('/media')){ if(mediaDown) throw fail(500, {message: 'no'}); uploads.push(b); return {data: {id: 'media1'}}; }
  if(url.includes('graph.facebook')){ sent.push(b); return {data: {messages: [{id: 'wamid'}]}}; }
  if(url.includes('groq')){ aiCalls.push(b); return {data: {choices: [{message: {content: typeof aiSays === 'function' ? aiSays(b) : aiSays}}]}}; }
  if(url.includes('airtable')){
    const f = b.records[0].fields;
    const bad = columns && Object.keys(f).find(k => !columns.includes(k));
    if(bad) throw fail(422, {type: 'UNKNOWN_FIELD_NAME', message: 'Unknown field name: "' + bad + '"'});
    saved.push(f); rows.push({id: 'rec' + rows.length, fields: f}); return {data: {records: [{id: 'recNew'}]}};
  }
  throw new Error('unexpected ' + url);
};
const H = require('../pachapp-ai-clean.js');
const T = H.todayLocal(); const day = n => H.toISO(H.addDays(T, n));
let base; const server = H.app.listen(0); base = 'http://127.0.0.1:' + server.address().port; test.after(() => server.close());
const post = async (p, b, h) => { const r = await fetch(base + p, {method: 'POST', headers: Object.assign({'Content-Type': 'application/json'}, h), body: JSON.stringify(b)}); return {status: r.status, j: await r.json().catch(() => null)}; };
const settle = () => new Promise(r => setTimeout(r, 60));
let mid = 0;
async function say(from, body){
  sent = []; aiCalls = []; H._reset();
  await fetch(base + '/webhook', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({entry: [{changes: [{value: {messages: [{id: 'm' + (++mid) + 'xxxxxxxx', from, type: 'text', text: {body}}]}}]}]})});
  await settle(); return sent.filter(x => x.to === from).map(x => x.text ? x.text.body : (x.image && x.image.caption) || x.type);
}
const reset = () => { rows = []; sent = []; mails = []; mailDown = false; saved = []; columns = null; patched = []; ical = ''; small = ''; atDown = false; H._reset(); };

test('two dates without "to" are read correctly', () => {
  const p = t => H.parseDates(t).map(d => (d.getMonth() + 1) + '-' + d.getDate());
  for(const t of ['Dec 31 Jan 1', '31 Dec 1 Jan', 'Dec 31 to Jan 1', '31 dec 2030 1 jan 2031', 'Dec 31 2030 Jan 1 2031']) assert.deepEqual(p(t), ['12-31', '1-1'], t);
  assert.deepEqual(p('dec 20-22'), ['12-20', '12-22']); assert.deepEqual(p('Dec 20'), ['12-20']);
});
test('a booking row with a wrong check-out still blocks the check-in night', () => {
  const b = (i, o, x) => H.bookingDates(Object.assign({Checkin: i, Checkout: o}, x));
  const iso = x => [H.toISO(x.eIn), H.toISO(x.eOut)];
  assert.deepEqual(iso(b('2026-12-31', '2026-12-31')), ['2026-12-31', '2027-01-01']);
  assert.deepEqual(iso(b('2026-12-31', '2026-12-03')), ['2026-12-31', '2027-01-01']);
  assert.match(b('2026-12-31', '2026-12-03').problem, /before/);
  assert.deepEqual(iso(b('2026-12-31', '2026-12-03', {Nights: 3})), ['2026-12-31', '2027-01-03']);
  assert.deepEqual(iso(b('31/12/2026', '01/01/2027')), ['2026-12-31', '2027-01-01']);
  assert.deepEqual(iso(b('2026-12-30T18:30:00.000Z', '2026-12-31T18:30:00.000Z')), ['2026-12-31', '2027-01-01']);
  assert.match(b('2026-12-31', '2027-12-03').problem, /check the year/);
  assert.equal(b('2026-12-31', '2027-01-01', {Status: 'Cancelled'}), false);
  assert.equal(b('soon', ''), null); assert.equal(H.parseDay('2026-02-31'), null);
});
test('blank rows and old rows are not reported, unreadable ones are', () => {
  const bad = H.badRows([{id: 'a', fields: {Status: 'Pending'}}, {id: 'b', fields: {Name: 'X', Checkin: 'next week'}}, {id: 'c', fields: {Name: 'Y', Checkin: '2020-01-05', Checkout: '2020-01-02'}}, {id: 'd', fields: {Name: 'Z'}}]);
  assert.deepEqual(bad.map(x => x.id), ['b', 'd']);
});
test('English message gets an English reply, also after Malayalam', async () => {
  reset(); aiSays = 'ഹലോ, സ്വാഗതം';
  await say('971500000001', 'നമസ്കാരം, കുളം ഉണ്ടോ?');
  aiSays = 'SHOULD NOT TRANSLATE';
  const out = await say('971500000001', 'pool');
  assert.match(out[0], /^Yes, private pool/);
  aiSays = b => /NOT in English/.test(b.messages[0].content) ? 'Sure, welcome.' : 'ശരി';
  assert.deepEqual(await say('971500000001', 'can we bring our own cake for my mother'), ['Sure, welcome.']);
  for(const [t, l] of [['room undo', 'mllatin'], ['can i undo my booking', 'en'], ['pool price', 'en']]) assert.equal((await H.detectGuest(t)).lang, l, t);
  for(const t of ['ok', 'Dec 20', 'hi', 'thank you']) assert.equal(await H.detectGuest(t), null, t);
});
test('availability over WhatsApp', async () => {
  reset(); const d = H.addDays(T, 20), m = d.toLocaleDateString('en-US', {month: 'short'}) + ' ' + d.getDate() + ' ' + d.getFullYear();
  rows = [{id: 'r', fields: {Name: 'A', Checkin: day(20), Checkout: day(2)}}];
  assert.match((await say('971500000002', 'is ' + m + ' available'))[0], /already booked ❌/);
  rows = []; assert.match((await say('971500000002', 'is ' + m + ' available'))[0], /^AVAILABLE/);
  assert.match((await say('971500000002', 'calendar'))[0], /Green is free/);
  assert.deepEqual(sent.filter(x => x.to).map(x => [x.type, x.image.id]), [['image', 'media1']]);
  mediaDown = true; assert.match((await say('971500000002', 'calendar'))[0], /Week 1/); mediaDown = false;
});
test('photos: 3, then 4, then the website', async () => {
  const n = async t => (await say('971500000003', t));
  assert.equal((await n('photos')).filter(x => x === 'image').length, 3);
  assert.equal((await n('more photos')).filter(x => x === 'image').length, 4);
  assert.match((await n('more photos'))[0], /pachapp\.green/);
});
test('time and weather', async () => {
  assert.match((await say('971500000004', 'what time is it in Wayanad?'))[0], /^The time in Wayanad now is/);
  for(const t of ['what time is check in', 'closing time of pool', 'what is the check-in time?']) assert.equal(H.isTimeQuestion(t), false, t);
  for(const t of ['is training possible', 'is Dec 31 available, hope no rain']) assert.equal(H.isWeatherQuestion(t), false, t);
  assert.match((await say('971500000004', 'how is the weather'))[0], /cannot check the weather/);
  weather = []; const t0 = Date.now(); for(let i = 0; i < 72; i++) weather.push({time: new Date(t0 + i * 3600000).toISOString(), data: {instant: {details: {air_temperature: 18 + i % 10}}, next_1_hours: {details: {precipitation_amount: 0}}}});
  const w = (await say('971500000004', 'will it rain tomorrow'))[0]; assert.match(w, /18 to 27°C, no rain expected/); assert.match(w, /MET Norway/);
  const far = H.addDays(T, 40); assert.match((await say('971500000004', 'weather on ' + far.getDate() + '/' + (far.getMonth() + 1) + '/' + far.getFullYear()))[0], /next 9 days/);
});
const form = x => Object.assign({name: 'Anu https://spam.example', phone: '0091 98950 00000', date: day(10), checkout: day(12), guests: 'Full Villa - 6 Adults', total: 16000, advance: 3200, breakfast: 'Yes', notes: 'cake', utr: 'U123', source: 'Form'}, x);
test('form booking: saved with details, everyone told, second booking refused', async () => {
  reset(); const r = await post('/api/bookings', form()); await settle();
  assert.equal(r.j.ok, true);
  assert.deepEqual([saved[0].Nights, saved[0].Guests, saved[0].Total, saved[0].Advance, saved[0].Notes, saved[0].Breakfast], [2, 'Full Villa - 6 Adults', 16000, 3200, 'cake', 'Yes']);
  assert.deepEqual(sent.map(x => [x.to, x.template && x.template.name]), [['910000000001', 'hearty_alert'], ['919895000000', 'booking_received'], ['910000000002', 'hearty_alert']].sort((a, b) => sent.findIndex(s => s.to === a[0]) - sent.findIndex(s => s.to === b[0])));
  const g = sent.find(x => x.to === '919895000000').template.components[0].parameters.map(p => p.text);
  assert.equal(g.length, 3); assert.doesNotMatch(g[0], /[:/.]/);
  assert.match((await post('/api/bookings', form())).j.error, /already booked/);
});
test('two bookings at the same moment: only one is saved', async () => {
  reset(); const r = await Promise.all([post('/api/bookings', form()), post('/api/bookings', form())]);
  assert.deepEqual(r.map(x => x.j.ok).sort(), [false, true]); assert.equal(saved.length, 1);
});
test('missing Airtable columns never stop a booking', async () => {
  reset(); columns = ['Name', 'Phone', 'Checkin', 'Checkout', 'Nights', 'Status', 'UTR', 'Notes'];
  assert.equal((await post('/api/bookings', form())).j.ok, true); assert.equal(saved[0].Notes, 'cake'); assert.equal(saved[0].Total, undefined);
  const l = await post('/api/owner/list', {}, {'x-owner-password': encodeURIComponent('test password')}); assert.ok(l.j.missingColumns.includes('Total'));
});
test('form dates: same day is one night, reversed and past dates are refused', async () => {
  reset(); await post('/api/bookings', form({checkout: day(10)})); assert.equal(saved[0].Checkout, day(11)); assert.equal(saved[0].Nights, 1);
  assert.equal((await post('/api/bookings', form({checkout: day(3)}))).j.ok, false); assert.equal((await post('/api/bookings', form({date: day(-3), checkout: day(-1)}))).j.ok, false); assert.equal(saved.length, 1);
});
test('owner page: password, add, payment received', async () => {
  reset(); const ok = {'x-owner-password': encodeURIComponent('test password')};
  assert.equal((await post('/api/owner/list', {}, {'x-owner-password': 'no'})).status, 401);
  const a = await post('/api/owner/add', {name: 'Direct', checkin: day(5), nights: 2}, ok); assert.equal(a.j.ok, true); assert.equal(saved[0].Checkout, day(7)); assert.equal(saved[0].Status, 'Confirmed');
  rows.push({id: 'recP', fields: {Name: 'P', Checkin: day(9), Checkout: day(10), UTR: '9', Status: 'Pending - Waiting for Verification'}});
  const l = (await post('/api/owner/list', {}, ok)).j; assert.deepEqual(l.bookings.map(b => b.unchecked), [false, true]);
  assert.equal((await post('/api/owner/paid', {id: 'recP'}, ok)).j.ok, true); assert.equal(patched[0][1].fields.Status, 'Confirmed');
  assert.equal((await post('/api/owner/paid', {id: 'recOther'}, ok)).j.ok, false);
});
test('owner is warned once about wrong dates and at 9 AM about payments', async () => {
  reset(); rows = [{id: 'z', fields: {Name: 'Wrong', Checkin: day(4), Checkout: day(1)}}, {id: 'p', fields: {Name: 'Pay', Checkin: day(6), Checkout: day(7), UTR: '77', Status: 'Pending'}}];
  const nine = new Date('2026-12-30T04:00:00Z'), noon = new Date('2026-12-30T07:00:00Z');
  await H.ownerCheck(noon); assert.equal(sent.length, 1); assert.equal(sent[0].to, '910000000001');
  await H.ownerCheck(nine); await H.ownerCheck(nine); assert.equal(sent.length, 2); assert.match(JSON.stringify(sent[1]), /not checked yet.*77/);
});
test('program files are not public', async () => {
  for(const p of ['/pachapp-ai-clean.js', '/package.json', '/old/pachapp-ai-clean.js-BACKUP']) assert.equal((await fetch(base + p)).status, 404, p);
  for(const p of ['/booking-form.html', '/booking-form-agent.html', '/qr.png', '/owner']) assert.equal((await fetch(base + p)).status, 200, p);
  assert.match(await (await fetch(base + '/')).text(), /v9\.\d/);
});
const ev = (a, b, name) => 'BEGIN:VEVENT\r\nDTEND;VALUE=DATE:' + day(b).replace(/-/g, '') + '\r\nDTSTART;VALUE=DATE:' + day(a).replace(/-/g, '') + '\r\nUID:abc\r\n @airbnb.com\r\nSUMMARY:' + name + '\r\nEND:VEVENT\r\n';
const free = async (a, b) => { H._reset(); return (await (await fetch(base + '/api/check-availability?checkin=' + day(a) + '&checkout=' + day(b))).json()).available; };
test('Airbnb bookings block dates, and an Airbnb failure keeps the last copy', async () => {
  reset(); ical = ev(30, 32, 'Reserved') + ev(40, 41, 'Airbnb (Not available)') + ev(50, 400, 'Airbnb (Not available)');
  assert.equal(await free(30, 31), false); assert.equal(await free(32, 33), true); assert.equal(await free(40, 41), false); assert.equal(await free(60, 61), true);
  ical = null; assert.equal(await free(30, 31), false);
  assert.match((await post('/api/owner/list', {}, {'x-owner-password': encodeURIComponent('test password')})).j.airbnbError, /older copy/);
  ical = ''; assert.equal(await free(30, 31), true);
});
test('calendar link for Airbnb: only our dates, no names, and no empty calendar on error', async () => {
  reset(); ical = ev(30, 32, 'Reserved'); rows = [{id: 'r1', fields: {Name: 'Secret Name', Phone: '99', Checkin: day(5), Checkout: day(7)}}, {id: 'r2', fields: {Checkin: day(8), Checkout: day(9), Status: 'Cancelled'}}];
  const r = await fetch(base + '/pachapp-calendar.ics'); const t = await r.text();
  assert.match(r.headers.get('content-type'), /text\/calendar/); assert.equal(t.split('BEGIN:VEVENT').length, 2);
  assert.ok(t.includes('DTSTART;VALUE=DATE:' + day(5).replace(/-/g, '')) && t.includes('DTEND;VALUE=DATE:' + day(7).replace(/-/g, ''))); assert.ok(!t.includes('Secret'));
  H._reset(); atDown = true; assert.equal((await fetch(base + '/pachapp-calendar.ics')).status, 503); atDown = false;
});
test('owner list: Airbnb copies are not repeated, clashes are shown', async () => {
  reset(); rows = [{id: 'r1', fields: {Name: 'A', Checkin: day(5), Checkout: day(7)}}, {id: 'r2', fields: {Name: 'B', Checkin: day(12), Checkout: day(14)}}];
  ical = ev(5, 7, 'Airbnb (Not available)') + ev(13, 15, 'Reserved');
  const l = (await post('/api/owner/list', {}, {'x-owner-password': encodeURIComponent('test password')})).j;
  assert.deepEqual(l.bookings.map(b => b.name), ['A', 'B', 'Airbnb booking']); assert.equal(l.problems.length, 1); assert.match(l.problems[0].problem, /double booking/);
});
test('smaller Airbnb listings: a real booking closes the villa, a hand-closed weekend does not', async () => {
  reset(); small = ev(20, 22, 'Airbnb (Not available)') + ev(25, 26, 'Reserved');
  assert.equal(await free(20, 22), true); assert.equal(await free(25, 26), false);
});
test('owner gets the booking by email, with a link to the guest', async () => {
  reset(); assert.equal((await post('/api/bookings', form({name: 'Anu\r\nBcc: x@y.z'}))).j.ok, true); await settle();
  assert.equal(mailAuth.pass, 'abcdefghijklmnop'); assert.equal(mails.length, 1);
  assert.equal(mails[0].to, 'owner@example.com'); assert.doesNotMatch(mails[0].subject, /[\r\n]/);
  assert.match(mails[0].text, /Total Rs 16000\nAdvance Rs 3200\nUTR U123/); assert.match(mails[0].text, /wa\.me\/919895000000/);
});
test('a mail failure does not stop the booking or the WhatsApp alerts', async () => {
  reset(); mailDown = true; assert.equal((await post('/api/bookings', form())).j.ok, true); await settle();
  assert.equal(saved.length, 1); assert.ok(sent.some(x => x.to === '910000000002')); mailDown = false;
});

test('expense form: maintenance entries are added up and saved once', async () => {
  reset(); const k = {'x-expense-key': 'abcdef123456'};
  const b = {id: 'one', date: day(0), Petrol: 350, KSEB: 0, OD: '500', maintenance: [{what: 'Tap repair', amount: 450}, {what: 'Bulb', amount: 120}, {what: '', amount: 0}]};
  assert.equal((await post('/api/expenses', b, {'x-expense-key': 'wrong'})).status, 401); assert.equal(saved.length, 0);
  assert.deepEqual((await post('/api/expenses', b, k)).j, {ok: true, total: 1420});
  assert.deepEqual(saved[0], {Date: day(0), Petrol: 350, OD: 500, Maintenance: 570, 'Maintenance details': 'Tap repair: 450\nBulb: 120'});
  assert.equal((await post('/api/expenses', b, k)).j.ok, true); assert.equal(saved.length, 1);
  for(const x of [{date: day(1)}, {date: ''}, {date: day(-90)}, {Petrol: -5, OD: 0, maintenance: []}]) assert.equal((await post('/api/expenses', Object.assign({}, b, {id: 'two'}, x), k)).j.ok, false);
  assert.equal(saved.length, 1);
  columns = ['Date', 'Petrol', 'OD', 'Maintenance'];
  assert.equal((await post('/api/expenses', Object.assign({}, b, {id: 'three'}), k)).j.ok, true); assert.equal(saved[1].Maintenance, 570);
  assert.equal((await fetch(base + '/expenses')).status, 200); reset();
});
test('expense form link goes to the caretaker once a night at 10:30 PM India time', async () => {
  reset(); const at = t => new Date('2031-01-' + t + ':00+05:30');
  for(const t of ['05T22:29', '05T10:30', '05T23:00']) assert.equal(await H.expenseReminder(at(t)), false, t);
  assert.equal(sent.length, 0);
  assert.equal(await H.expenseReminder(at('05T22:30')), 'template'); assert.equal(await H.expenseReminder(at('05T22:31')), false);
  assert.equal(sent.length, 1); assert.equal(sent[0].to, process.env.ALERT_PHONE); assert.equal(sent[0].template.name, 'expense_form');
  assert.equal(sent[0].template.components[0].parameters[0].text, 'https://pachapp-ai-1.onrender.com/expenses#abcdef123456');
  assert.equal(await H.expenseReminder(at('06T22:45')), 'template'); assert.equal(sent.length, 2); assert.equal(mails.length, 0);
  const real = axios.post; axios.post = async (u, b) => { if(b.type === 'template') throw fail(400, {code: 132001, message: 'no template'}); return real(u, b); };
  try{ await H.expenseReminder(at('07T22:30')); } finally { axios.post = real; }
  assert.equal(mails.length, 1); assert.match(mails[0].subject, /not sent to Sreejith/); assert.ok(!JSON.stringify(mails[0]).includes('abcdef123456')); reset();
});
const FAKE = 'QR കോഡ് ഇവിടെ ![UPI](https://api.qrserver.com/v1/create-qr-code/?data=upi://pay?pa=pachapp@upi&pn=Pachapp) +91 99619 17169';
test('payment questions never reach the AI', async () => {
  reset(); aiSays = FAKE; let n = 0;
  for(const q of ['ക്യുആർ കോഡ് അയക്കാമോ?', 'UPI വഴി പേ ചെയ്യാമോ, QR തരുമോ', 'പേയ്മെന്റ് എങ്ങനെയാണ്?', 'അഡ്വാൻസ് എങ്ങനെ അടയ്ക്കണം', 'GPay number tharumo', 'send your upi id', 'QR code please', 'how can I pay', 'share bank account details']){
    const out = await say('9715000001' + (10 + n++), q); assert.equal(out.length, 1, q); assert.match(out[0], /booking-form\.html/, q); assert.doesNotMatch(out[0], /qrserver|pachapp@upi/, q);
    assert.ok(!aiCalls.some(c => /You are Hearty/.test(c.messages[0].content)), q);
  }
});
test('an invented UPI ID, QR, link or number is never sent, whatever the guest asks', async () => {
  reset(); let n = 0;
  for(const bad of [FAKE, 'Pay to pachapp@upi', 'pachapp @ ybl', 'Send money to 98470 12345', 'Call +91-98470-12345', 'വിളിക്കൂ ൯൮൪൭൦൧൨൩൪൫', 'See https://pachapp.green.evil.com/pay', 'See http://pachapp.green', 'Visit pachapp-villa.com', 'mail us at stay@pachapp.green', 'Account 123456789012', 'wa.me/919847012345']){
    aiSays = bad; const out = (await say('9715000002' + (10 + n++), 'tell me something nice about your garden and the birds')).join(' ');
    assert.ok(out.length > 0, bad); assert.ok(!out.includes(bad), bad); assert.doesNotMatch(out, /qrserver|@|evil|98470|villa\.com|123456789012/, bad);
    assert.notEqual(H.unsafeContact(bad), '', bad);
  }
  aiSays = FAKE; assert.doesNotMatch((await say('971500000250', 'നമസ്കാരം, പൂന്തോട്ടം ഉണ്ടോ?')).join(' '), /qrserver|@upi/);
});
test('our own texts, links, numbers, prices and dates pass the check', async () => {
  for(const ok of ['Call Sreejith at +91 89436 66911', 'WhatsApp +919961917169', '99619 17169', 'Form: https://pachapp-ai-1.onrender.com/booking-form.html', 'See www.pachapp.green or https://pachapp.green/here-around/', '20/12/2026 to 22-12-2026', '2026-12-31 to 2027-01-01', 'Rs 6400 - 8000 - 9600', 'Rs 6400/8000/9600 for 8 people', 'Check-in 2 PM, check-out 12 PM.Pool 7 AM']) assert.equal(H.unsafeContact(ok), '', ok);
  reset(); aiSays = 'We have a lovely garden.'; let n = 0;
  for(const q of ['what facilities', 'more photos', 'tourist places', 'which album', 'help', 'price', 'pickup', 'what makes pachapp special', 'calendar', 'do you have a garden there']) assert.ok(!(await say('9715000003' + (10 + n++), q)).some(x => /^For this, please call/.test(x)), q);
});
test('expense form: Grocery and Veg also take several entries', async () => {
  reset(); const k = {'x-expense-key': 'abcdef123456'};
  const b = {id: 'gv1', date: day(0), Pool: 100, items: {Grocery: [{what: 'Rice', amount: 600}, {what: 'Oil', amount: 180}], Veg: [{what: 'Onion', amount: 90}, {what: '', amount: 40}], Maintenance: []}};
  assert.deepEqual((await post('/api/expenses', b, k)).j, {ok: true, total: 1010});
  assert.deepEqual(saved[0], {Date: day(0), Pool: 100, Grocery: 780, 'Grocery details': 'Rice: 600\nOil: 180', Veg: 130, 'Veg details': 'Onion: 90\nNo description: 40'});
  columns = ['Date', 'Pool', 'Grocery', 'Veg'];
  assert.deepEqual((await post('/api/expenses', Object.assign({}, b, {id: 'gv2'}), k)).j, {ok: true, total: 1010});
  assert.deepEqual(saved[1], {Date: day(0), Pool: 100, Grocery: 780, Veg: 130});
  columns = null; await post('/api/expenses', {id: 'gv3', date: day(0), Grocery: 50, Veg: 20, maintenance: []}, k);
  assert.deepEqual(saved[2], {Date: day(0), Grocery: 50, Veg: 20}); reset();
});

test('calendar picture: a real PNG, with booked and past days marked', () => {
  const {calendarPng, calendarSvg} = require('../calendar-image.js');
  const svg = calendarSvg(2027, 0, new Set([1, 2, 9]), 2);
  assert.equal(svg.split('>Booked</text>').length - 1, 3); // days 2 and 9, plus the legend
  const png = calendarPng(2027, 0, new Set([1, 2]), 1);
  assert.equal(png.subarray(1, 4).toString(), 'PNG'); assert.equal(png.readUInt32BE(16), 1080);
});

test('asking for a room without a date gets the calendar picture', async () => {
  let n = 0;
  for(const t of ['need a room', 'do you have rooms', 'i want to book a room', 'room booking', 'റൂം ഉണ്ടോ']){
    reset(); await say('9715000009' + (10 + n++), t); assert.deepEqual(sent.map(x => x.type).filter(Boolean), ['image'], t);
  }
  for(const t of ['room rent', 'how many rooms', 'room photos', 'cancel my room booking']){
    reset(); await say('9715000009' + (10 + n++), t); assert.ok(!sent.some(x => x.type === 'image' && x.image.id), t);
  }
});
