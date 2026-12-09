const express=require('express'),Database=require('better-sqlite3'),crypto=require('crypto'),path=require('path'),fs=require('fs');
const PORT=process.env.PORT||3000,SECRET=process.env.SECRET||'change-this-secret',ADMIN_PASSWORD=process.env.ADMIN_PASSWORD||'changeme123';
const KEY=process.env.ANTHROPIC_API_KEY,MODEL=process.env.ANTHROPIC_MODEL||'claude-sonnet-5-5';
const RESEND_KEY=process.env.RESEND_API_KEY||'';
const site=()=>JSON.parse(fs.readFileSync(path.join(__dirname,'site.json'),'utf8'));
fs.mkdirSync(path.join(__dirname,'data'),{recursive:true});
const db=new Database(path.join(__dirname,'data','portfolio.db'));db.pragma('journal_mode=WAL');
db.exec(`CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,name TEXT,email TEXT,message TEXT,created TEXT,read INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS stats(k TEXT PRIMARY KEY,v INTEGER DEFAULT 0);`);
const bump=k=>db.prepare('INSERT INTO stats(k,v) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET v=v+1').run(k);
// tiny in-memory rate limiter (protects your API key)
const hits=new Map();const ok=(ip,key,max,win)=>{const k=key+ip,n=Date.now(),a=(hits.get(k)||[]).filter(t=>n-t<win);if(a.length>=max)return false;a.push(n);hits.set(k,a);return true};
// admin session token (HMAC, no extra packages)
const sign=e=>crypto.createHmac('sha256',SECRET).update(String(e)).digest('hex');
const mint=()=>{const e=Date.now()+7*864e5;return e+'.'+sign(e)};
const cookies=q=>Object.fromEntries((q.headers.cookie||'').split(';').filter(Boolean).map(c=>{const i=c.indexOf('=');return[c.slice(0,i).trim(),c.slice(i+1)]}));
const isAdmin=q=>{const[e,s]=(cookies(q).adm||'').split('.');if(!e||!s||+e<Date.now())return false;const a=Buffer.from(s),b=Buffer.from(sign(e));return a.length===b.length&&crypto.timingSafeEqual(a,b)};
const A=(q,s,n)=>isAdmin(q)?n():s.status(401).json({error:'Admin sign-in required'});
const H=fn=>async(q,s)=>{try{await fn(q,s)}catch(e){console.error(e.message);s.status(500).json({error:'Something went wrong'})}};
// ---- AI (Claude) with graceful demo fallback ----
async function claude(system,messages,max=500){const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':KEY,'anthropic-version':'2023-06-01'},body:JSON.stringify({model:MODEL,max_tokens:max,system,messages})});if(!r.ok)throw new Error('AI '+r.status);const j=await r.json();return j.content.map(c=>c.text||'').join('')}
function demoChat(q,s){q=q.toLowerCase();const has=(...w)=>w.some(x=>q.includes(x));
 if(has('tools','software','apps'))return `I work comfortably with ${s.tools.join(', ')}.`;
 if(has('service','help','offer','skill','what do you do'))return 'Here is what I can take off your plate: '+s.services.map(x=>x.t).join('; ')+'.';
 if(has('available','hours','time zone','timezone','schedule','start'))return `${s.availability}. ${s.response}.`;
 if(has('rate','price','cost','fee','charge'))return `Rates depend on scope. The quickest way to get a quote is to email ${s.email}.`;
 if(has('experience','background','worked','history'))return s.experience.map(e=>`${e.when}: ${e.role}, ${e.org}`).join(' | ');
 if(has('contact','hire','email','reach','call'))return `You can reach ${s.name} at ${s.email}, or use the contact form below.`;
 return `${s.name} is a ${s.role}. ${s.tagline} Ask me about services, tools, availability or experience.`}
function demoTriage(t,s){const low=t.toLowerCase(),urgent=/urgent|asap|today|deadline|immediately|tonight|eod/.test(low),pr=urgent?'high':/meeting|invoice|payment|schedule|call|proposal/.test(low)?'medium':'low';
 const first=t.replace(/\s+/g,' ').trim().split(/(?<=[.!?])\s/)[0].slice(0,160),tasks=['Reply to the sender'];
 const d=t.match(/\b(mon|tues?|wed(nes)?|thu(rs)?|fri|sat|sun)[a-z]*\b|\b\d{1,2}[\/.-]\d{1,2}\b|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,2}\b/gi);
 if(d)tasks.push('Check the calendar for: '+[...new Set(d.map(x=>x.trim()))].slice(0,3).join(', '));
 if(/invoice|payment|pay\b/.test(low))tasks.push('Confirm invoice or payment status');
 if(/meeting|call|zoom/.test(low))tasks.push('Propose two meeting times');
 if(/attach|file|document|deck/.test(low))tasks.push('Find and attach the requested files');
 return{priority:pr,summary:first,reply:`Hi,\n\nThank you for your message. I have noted the details and will follow up with next steps shortly${urgent?', as a priority today':''}.\n\nBest regards,\n${s.name}`,tasks}}
// ---- app ----
const app=express();app.set('trust proxy',1);app.use(express.json({limit:'20kb'}));
app.get('/api/site',(q,s)=>s.json(site()));
app.post('/api/hit',(q,s)=>{bump('visits');s.json({ok:1})});
app.post('/api/contact',H(async(q,s)=>{if(!ok(q.ip,'c',5,36e5))return s.status(429).json({error:'Too many messages. Please try again later.'});
 const{name,email,message,website}=q.body||{};if(website)return s.json({ok:1});
 if(!name||!/^\S+@\S+\.\S+$/.test(email||'')||!message||message.length<5)return s.status(400).json({error:'Please add your name, a valid email and a message.'});
 const cleanName=String(name).slice(0,80),cleanEmail=String(email).slice(0,120),cleanMsg=String(message).slice(0,2000);
 db.prepare('INSERT INTO messages(name,email,message,created) VALUES(?,?,?,?)').run(cleanName,cleanEmail,cleanMsg,new Date().toISOString());
 if(RESEND_KEY){
  const r=await fetch('https://api.resend.com/emails',{
   method:'POST',
   headers:{Authorization:`Bearer ${RESEND_KEY}`,'Content-Type':'application/json'},
   body:JSON.stringify({
    from:'Portfolio Contact <onboarding@resend.dev>',
    to:['christianppx@gmail.com'],
    reply_to:cleanEmail,
    subject:`New Portfolio Message from ${cleanName}`,
    text:`Name: ${cleanName}\nEmail: ${cleanEmail}\n\nMessage:\n${cleanMsg}`
   })
  });
  if(!r.ok)console.error('Resend error:',await r.text());
 }
 s.json({ok:1})}));
app.post('/api/ai/chat',H(async(q,s)=>{if(!ok(q.ip,'ai',25,36e5))return s.status(429).json({error:'Demo limit reached for now. Please email instead.'});
 let m=(Array.isArray(q.body.messages)?q.body.messages:[]).slice(-8).map(x=>({role:x.role==='assistant'?'assistant':'user',content:String(x.content||'').slice(0,600)}));
 while(m.length&&m[0].role!=='user')m.shift();if(!m.length||m[m.length-1].role!=='user')return s.status(400).json({error:'Ask me something first.'});
 bump('ai_chats');const st=site();
 if(!KEY)return s.json({reply:demoChat(m[m.length-1].content,st),mode:'demo'});
 try{const sys=`You are the friendly AI assistant on ${st.name}'s portfolio website. Employers ask you about ${st.name}. Answer ONLY from this profile JSON. If something is not in it, say you do not have that detail and suggest emailing ${st.email}. Be warm, professional and concise (max 90 words). Never invent clients, numbers or credentials. Profile: ${JSON.stringify(st)}`;
  s.json({reply:(await claude(sys,m,350)).trim(),mode:'live'})}catch(e){console.error(e.message);s.json({reply:demoChat(m[m.length-1].content,st),mode:'demo'})}}));
app.post('/api/ai/triage',H(async(q,s)=>{if(!ok(q.ip,'ai',25,36e5))return s.status(429).json({error:'Demo limit reached for now. Please email instead.'});
 const t=String(q.body.email||'').trim().slice(0,4000);if(t.length<20)return s.status(400).json({error:'Paste a longer email to triage.'});bump('triage_runs');const st=site();
 if(!KEY)return s.json({...demoTriage(t,st),mode:'demo'});
 try{const sys=`You are ${st.name}, an expert virtual assistant. A client's inbox received the email below. Triage it for your boss. Reply with ONLY valid JSON, no markdown: {"priority":"high|medium|low","summary":"one sentence","reply":"a polished, warm draft reply for your boss to approve, signed by ${st.name}","tasks":["short action items, max 5"]}`;
  const raw=await claude(sys,[{role:'user',content:t}],700),j=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));
  s.json({priority:['high','medium','low'].includes(j.priority)?j.priority:'medium',summary:String(j.summary||''),reply:String(j.reply||''),tasks:(j.tasks||[]).slice(0,5).map(String),mode:'live'})}catch(e){console.error(e.message);s.json({...demoTriage(t,st),mode:'demo'})}}));
// admin
app.post('/api/admin/login',(q,s)=>{if(!ok(q.ip,'l',8,6e5))return s.status(429).json({error:'Too many attempts'});
 const a=Buffer.from(String(q.body.password||'')),b=Buffer.from(ADMIN_PASSWORD);
 if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return s.status(401).json({error:'Wrong password'});
 s.setHeader('Set-Cookie',`adm=${mint()}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`);s.json({ok:1})});
app.post('/api/admin/logout',(q,s)=>{s.setHeader('Set-Cookie','adm=; Max-Age=0; Path=/');s.json({ok:1})});
app.get('/api/admin/me',A,(q,s)=>s.json({ok:1}));
app.get('/api/admin/messages',A,(q,s)=>s.json(db.prepare('SELECT * FROM messages ORDER BY id DESC').all()));
app.post('/api/admin/messages/:id/read',A,(q,s)=>{db.prepare('UPDATE messages SET read=1 WHERE id=?').run(q.params.id);s.json({ok:1})});
app.delete('/api/admin/messages/:id',A,(q,s)=>{db.prepare('DELETE FROM messages WHERE id=?').run(q.params.id);s.json({ok:1})});
app.get('/api/admin/stats',A,(q,s)=>{const o={visits:0,ai_chats:0,triage_runs:0};db.prepare('SELECT * FROM stats').all().forEach(r=>o[r.k]=r.v);o.messages=db.prepare('SELECT COUNT(*) n FROM messages').get().n;o.unread=db.prepare('SELECT COUNT(*) n FROM messages WHERE read=0').get().n;o.ai=KEY?'live':'demo';s.json(o)});
app.use(express.static(path.join(__dirname,'public')));
app.listen(PORT,()=>console.log(`Portfolio running at http://localhost:${PORT}  (AI: ${KEY?'live Claude':'demo mode, set ANTHROPIC_API_KEY for live AI'})`));