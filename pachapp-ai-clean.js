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
