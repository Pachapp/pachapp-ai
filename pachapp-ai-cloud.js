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
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID;
const AIRTABLE_TABLE = process.env.AIRTABLE_TABLE || 'Bookings';
const GROQ_API_KEY = process.env.GROQ_API_KEY;
console.log('GROQ READY:' + !!GROQ_API_KEY);
app.get('/', (req,res)=> res.send('Pachapp AI Live - Minimal Test OK'));
app.get('/api/check-availability', async (req,res)=>{ res.json({available:true}); });
app.post('/api/bookings', async (req,res)=>{ res.json({ok:true}); });
app.post('/webhook', async (req,res)=>{ res.sendStatus(200); });
app.get('/webhook', (req,res)=>{
  if(req.query['hub.verify_token']==='pachapp123') return res.send(req.query['hub.challenge']);
  return res.sendStatus(403);
});
const PORT = process.env.PORT || 10000;
app.listen(PORT, ()=> console.log('Live on ' + PORT));
