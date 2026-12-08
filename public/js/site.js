const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let S=null;
async function api(u,body){const r=await fetch(u,{method:body?'POST':'GET',headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Something went wrong');return j}
// ---------- preloader ----------
function intro(){const n=$('#preN');let c=0;const go=()=>{$('#pre').classList.add('go');document.body.classList.add('ready')};
 if(reduce){go();return}const id=setInterval(()=>{c+=Math.ceil(Math.random()*9);if(c>=100){c=100;clearInterval(id);setTimeout(go,250)}n.textContent=c},45)}
// ---------- render ----------
function render(s){S=s;const parts=s.name.trim().split(/\s+/),first=parts[0],rest=parts.slice(1).join(' ')||'';
 document.title=`${s.name} · ${s.role}`;$('#preName').textContent=s.name;$('#mono').textContent=parts.map(p=>p[0]).join('').slice(0,2).toUpperCase();
 $('#n1').textContent=first;$('#n2').textContent=rest||s.role;$('#role').textContent=s.role;
 const h=new Date().getHours();$('#greet').textContent=h<12?'Good morning':h<18?'Good afternoon':'Good evening';
 $('#tag').textContent=s.tagline;
 $('#mq').innerHTML=[...s.tools,...s.tools].map(t=>`<span>${esc(t)}<i>✦</i></span>`).join('');
 $('#about').textContent=s.about;
 $('#facts').innerHTML=[['Based','location'],['Availability','availability'],['Response','response']].map(([l,k])=>`<li><small>${l}</small>${esc(s[k])}</li>`).join('');
 $('#svc').innerHTML=s.services.map((x,i)=>`<div class="svc rv" data-cur="Open"><em>0${i+1}</em><div><h3>${esc(x.t)}</h3><p>${esc(x.d)}</p></div><b>+</b></div>`).join('');
 $('#track').innerHTML=s.projects.map((p,i)=>`<button class="card" data-i="${i}" data-cur="View"><small>0${i+1} · ${esc(p.tag)}${p.sample?'<span class="tag">Sample</span>':''}</small><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p><span class="go">Read the case study →</span></button>`).join('');
 $('#exp').innerHTML=s.experience.map(e=>`<div class="tl rv"><em>${esc(e.when)}</em><div><h3>${esc(e.role)} · ${esc(e.org)}</h3><p>${esc(e.note)}</p></div></div>`).join('');
 $('#tools').innerHTML=s.tools.map(t=>`<span>${esc(t)}</span>`).join('');
 $('#quotes').innerHTML=s.testimonials.map(t=>`<blockquote class="rv">“${esc(t.q)}”<cite>${esc(t.by)}${t.sample?' (sample)':''}</cite></blockquote>`).join('');
 $('#mail2').textContent=s.email;$('#mail2').href='mailto:'+s.email;$('#foot').textContent=`© ${new Date().getFullYear()} ${s.name}`;
 $('#chips').innerHTML=['What services do you offer?','Which tools do you use?','What is your availability?','How can I hire you?'].map(q=>`<button type="button">${q}</button>`).join('');
 // about words
 const el=$('#about');el.innerHTML=s.about.split(/\s+/).map(w=>`<span>${esc(w)}</span>`).join(' ');
 // cycling words
 let i=0;const cyc=$('#cyc');const tick=()=>{cyc.style.opacity=0;cyc.style.transform='translateY(8px)';setTimeout(()=>{cyc.textContent=s.focus[i++%s.focus.length];cyc.style.opacity=1;cyc.style.transform='none'},300)};tick();setInterval(tick,2200);
 $$('.rv').forEach(e=>io.observe(e));hsSet();
 addMsg('a',`Hello! I am ${s.name}'s AI assistant. Ask me anything an employer might want to know.`);
}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
// ---------- scroll effects ----------
const hs=$('#hs'),track=$('#track');let hd=0;
function hsSet(){if(innerWidth<800){hs.style.height='auto';track.style.transform='';return}hd=Math.max(0,track.scrollWidth-innerWidth+innerWidth*.06);hs.style.height=(hd+innerHeight)+'px'}
function onScroll(){const y=scrollY,max=document.documentElement.scrollHeight-innerHeight;$('#prog').style.width=(y/max*100)+'%';
 const nav=$('#nav');nav.classList.toggle('hide',y>onScroll.l&&y>200);onScroll.l=y;
 const a=$('#about').getBoundingClientRect(),p=(innerHeight*.85-a.top)/(a.height+innerHeight*.35),sp=$('#about').children;[...sp].forEach((s,i)=>{const t=Math.min(1,Math.max(0,p*sp.length*1.15-i));s.style.opacity=reduce?1:.18+.82*t});
 if(innerWidth>=800){const r=hs.getBoundingClientRect(),q=Math.min(1,Math.max(0,-r.top/Math.max(1,hs.offsetHeight-innerHeight)));track.style.transform=`translateX(${-q*hd}px)`;$('#hsbar').style.width=q*100+'%'}}
onScroll.l=0;addEventListener('scroll',()=>requestAnimationFrame(onScroll),{passive:true});addEventListener('resize',()=>{hsSet();onScroll()});
// ---------- cursor + magnetic ----------
const cur=$('#cur');
if(matchMedia('(hover:hover)').matches&&!reduce){let x=0,y=0,cx=0,cy=0;addEventListener('mousemove',e=>{x=e.clientX;y=e.clientY;const t=e.target.closest('[data-cur]');cur.dataset.t=t?t.dataset.cur:'';cur.classList.toggle('big',!!t||!!e.target.closest('a,button'))});(function f(){cx+=(x-cx)*.2;cy+=(y-cy)*.2;cur.style.transform=`translate(${cx}px,${cy}px)`;requestAnimationFrame(f)})();
 $$('.mag').forEach(m=>{m.addEventListener('mousemove',e=>{const r=m.getBoundingClientRect();m.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.25}px,${(e.clientY-r.top-r.height/2)*.35}px)`});m.addEventListener('mouseleave',()=>m.style.transform='')})}else cur.remove();
// ---------- interactions ----------
document.addEventListener('click',e=>{const sv=e.target.closest('.svc');if(sv){const o=sv.classList.contains('open');$$('.svc.open').forEach(x=>x.classList.remove('open'));if(!o)sv.classList.add('open')}
 const c=e.target.closest('.card');if(c){const p=S.projects[+c.dataset.i];$('#dbody').innerHTML=`<small class="eyebrow">${esc(p.tag)}${p.sample?' · Sample':''}</small><h3>${esc(p.title)}</h3><h4>The problem</h4><p>${esc(p.problem)}</p><h4>What I did</h4><p>${esc(p.process)}</p><h4>The result</h4><p>${esc(p.result)}</p>`;$('#dlg').showModal()}
 if(e.target.id==='dlg'||e.target.id==='dx')$('#dlg').close()});
$$('.tabs button').forEach(b=>b.onclick=()=>{$$('.tabs button').forEach(x=>x.classList.toggle('on',x===b));$$('.panel').forEach(p=>p.classList.toggle('on',p.id==='p-'+b.dataset.tab))});
function mode(m){$('#mode').textContent=m==='live'?'● Live AI':'○ Demo mode'}
// chat
const hist=[];function addMsg(r,t){const d=document.createElement('div');d.className='msg '+(r==='u'?'u':'a');d.textContent=t;$('#log').appendChild(d);$('#log').scrollTop=1e9;return d}
async function ask(q){if(!q.trim())return;addMsg('u',q);hist.push({role:'user',content:q});const t=addMsg('a','');t.innerHTML='<span class="dots"><span></span><span></span><span></span></span>';
 try{const r=await api('/api/ai/chat',{messages:hist});t.textContent=r.reply;hist.push({role:'assistant',content:r.reply});mode(r.mode)}catch(e){t.textContent=e.message;hist.pop()}$('#log').scrollTop=1e9}
$('#askf').onsubmit=e=>{e.preventDefault();const v=$('#askin').value;$('#askin').value='';ask(v)};
$('#chips').onclick=e=>{const b=e.target.closest('button');if(b)ask(b.textContent)};
// triage
const SAMPLE=`Hi, sorry for the late notice but can we move tomorrow's call to Thursday afternoon? Also the invoice from last month still hasn't been paid and our accountant is asking. Please send the updated deck before the call, and let me know ASAP if Thursday works. Thanks, Marco`;
$('#sample').onclick=()=>$('#mail').value=SAMPLE;
$('#go').onclick=async()=>{const o=$('#out');o.innerHTML='<p class="muted"><span class="dots"><span></span><span></span><span></span></span> Reading the email…</p>';
 try{const r=await api('/api/ai/triage',{email:$('#mail').value});mode(r.mode);
  o.innerHTML=`<div><span class="pr ${esc(r.priority)}">${esc(r.priority)} priority</span></div><div><h4>Summary</h4>${esc(r.summary)}</div><div><h4>Draft reply</h4><pre>${esc(r.reply)}</pre><button class="copy" id="cp">Copy reply</button></div><div><h4>To-do list</h4><ul>${r.tasks.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`;
  $('#cp').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(r.reply);$('#cp').textContent='Copied ✓'}}catch(e){o.innerHTML=`<p>${esc(e.message)}</p>`}};
// contact
$('#cf').onsubmit=async e=>{e.preventDefault();const n=$('#cnote');n.textContent='Sending…';try{await api('/api/contact',Object.fromEntries(new FormData(e.target)));e.target.reset();n.textContent='Thank you! Your message has arrived. I will reply soon.'}catch(x){n.textContent=x.message}};
// ---------- boot ----------
intro();
fetch('/api/site').then(r=>r.json()).then(s=>{render(s);onScroll();api('/api/hit',{}).catch(()=>{})}).catch(()=>{document.body.classList.add('ready');$('#pre').classList.add('go');document.body.insertAdjacentHTML('afterbegin','<p style="padding:40px;font-family:sans-serif">Please start the server with <b>npm start</b> and open http://localhost:3000</p>')});
