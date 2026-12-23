const express=require('express'),http=require('http'),{Server}=require('socket.io'),{randomUUID:uid}=require('crypto');
const app=express(),server=http.createServer(app),io=new Server(server);
app.use(express.static(__dirname+'/public'));
app.get('/ice',(q,r)=>{const e=process.env,l=[{urls:'stun:stun.l.google.com:19302'}];if(e.TURN_URL)l.push({urls:e.TURN_URL,username:e.TURN_USER,credential:e.TURN_PASS});r.json(l)});
let P=[],g;
const reset=()=>{g={phase:'lobby',votes:{},cands:[],voting:false,guard:null,last:null,total:0,mayor:null,heal:false,poison:null,victim:null,seen:{},pot:{heal:true,poison:true},speaker:null,until:0,log:['بانتظار اللاعبين'],chat:[],wchat:[]};P.forEach(p=>{p.role=null;p.alive=true})};
reset();
const get=id=>P.find(p=>p.id===id),alive=()=>P.filter(p=>p.alive),wolf=p=>p?.role==='ذئب';
function tally(){const n={};for(const[v,t]of Object.entries(g.votes))n[t]=(n[t]||0)+(g.phase==='day'&&v===g.mayor?2:1);return n}
function top(){const s=Object.entries(tally()).sort((a,b)=>b[1]-a[1]);return !s.length||s[1]?.[1]===s[0][1]?null:s[0][0]}
function kill(id,why){const p=get(id);if(p?.alive){p.alive=false;g.log.push(`${p.name} ${why}، وكان دوره: ${p.role}`)}}
function win(){if(['lobby','ended'].includes(g.phase)||P.some(p=>!p.role))return;const a=alive(),w=a.filter(wolf).length;if(!w||w>=a.length-w){g.phase='ended';g.log.push(w?'فاز الذئاب':'فازت القرية')}}
function shuffle(){if(P.length<5||!['lobby','ready','ended'].includes(g.phase))return;reset();
 const r=[...Array(Math.max(1,Math.floor(P.length/4))).fill('ذئب'),'العرافة','الساحرة','الحامي'];while(r.length<P.length)r.push('قروي');
 for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}
 P.forEach((p,i)=>p.role=r[i]);g.phase='ready';g.log=['وُزعت الأدوار سراً']}
function next(){const f=g.phase;if(['elect','day'].includes(f)&&!g.voting)return;
 if(f==='ready')g.phase='apply';
 else if(f==='apply'){if(!g.cands.length)return;g.phase='elect'}
 else if(f==='elect'){const t=top();if(t){g.mayor=t;g.log.push(`الأمير هو ${get(t).name}`);g.phase='night'}else g.log.push('تعادل، أعيدوا التصويت')}
 else if(f==='night'){g.victim=top();g.phase='witch';g.seen={}}
 else if(f==='witch'){const n=alive().length;if(g.heal)g.pot.heal=false;else if(g.victim&&g.victim!==g.guard)kill(g.victim,'مات ليلاً');if(g.poison){kill(g.poison,'مات ليلاً');g.pot.poison=false}if(n===alive().length)g.log.push('لم يمت أحد الليلة');g.phase='day';g.last=g.guard;g.guard=null}
 else if(f==='day'){const t=top();t?kill(t,'أُقصي بالتصويت'):g.log.push('تعادل، لا أحد يخرج');g.phase='night'}
 else return;
 g.votes={};g.voting=false;g.heal=false;g.poison=g.speaker=null;g.until=0;win()}
const dark=()=>['night','witch'].includes(g.phase);
function linked(a,b){if(a===b||![a,b].every(x=>x.data.voice&&(x.data.admin||get(x.data.id))))return false;
 if(g.phase==='night')return [a,b].every(x=>{const p=get(x.data.id);return wolf(p)&&p.alive});return g.phase!=='witch'}
function mic(s){if(s.data.admin)return !dark();const p=get(s.data.id);if(!p?.alive)return false;if(g.phase==='night')return wolf(p);if(g.phase==='witch')return false;
 return ['lobby','ready','ended'].includes(g.phase)||(!g.voting&&g.speaker===p.id&&Date.now()<g.until)}
function view(s){const me=get(s.data.id),adm=!!s.data.admin,W=wolf(me),witch=me?.role==='الساحرة'&&me.alive,night=['night','witch'].includes(g.phase);
 const open=(g.voting&&['elect','day'].includes(g.phase))||(W&&g.phase==='night');
 return{adm,phase:g.phase==='witch'&&!witch&&!adm?'night':g.phase,log:g.log.slice(-4),mayor:g.mayor,cands:g.cands,
 me:me&&{id:me.id,name:me.name,role:me.role,alive:me.alive},
 players:P.map(p=>({id:p.id,name:p.name,alive:p.alive,role:p===me||!p.alive||g.phase==='ended'||(W&&wolf(p))?p.role:null})),
 count:open?tally():{},mine:me&&g.votes[me.id],seen:me&&g.seen[me.id],
 witch:witch&&g.phase==='witch'?{victim:g.pot.heal?g.victim:null,heal:g.heal,poison:g.poison,canPoison:g.pot.poison}:null,
 chat:g.chat.slice(-30),voting:g.voting,total:g.total,mic:mic(s),peers:[...io.sockets.sockets.values()].filter(t=>linked(s,t)).map(t=>t.id),guard:me?.role==='الحامي'&&g.phase==='night'?{now:g.guard,last:g.last}:null,wchat:W&&night?g.wchat.slice(-30):null,speaker:g.speaker,left:Math.max(0,Math.ceil((g.until-Date.now())/1000))}}
const push=()=>io.sockets.sockets.forEach(s=>s.emit('state',view(s)));
io.on('connection',s=>{
 s.on('join',d=>{let p=P.find(x=>x.token===d?.token);
  if(!p){const name=String(d?.name||'').trim().slice(0,16);if(!name||g.phase!=='lobby'||P.length>=20||P.some(x=>x.name===name))return s.emit('oops','لا يمكن الدخول الآن أو الاسم مستعمل');p={id:uid(),token:uid(),name,role:null,alive:true};P.push(p)}
  s.data.id=p.id;s.emit('token',p.token);push()});
 s.on('admin',pw=>{if(!process.env.ADMIN_PASSWORD||pw!==process.env.ADMIN_PASSWORD)return s.emit('oops','كلمة السر خاطئة');s.data.admin=true;push()});
 s.on('control',d=>{if(!s.data.admin)return;const{a,id,sec}=d||{};
  if(a==='shuffle')shuffle();if(a==='next')next();if(a==='reset')reset();
  if(a==='time'&&get(id)){g.speaker=id;g.total=Math.min(600,Math.max(10,+sec||60));g.until=Date.now()+g.total*1000;clearTimeout(g.timer);g.timer=setTimeout(()=>{g.speaker=null;push()},g.total*1000)}
  if(a==='vote'&&['elect','day'].includes(g.phase)){g.voting=true;g.speaker=null;g.until=0}
  if(a==='stop'){g.speaker=null;g.until=0}
  if(a==='kick'){P=P.filter(p=>p.id!==id);delete g.votes[id];for(const v in g.votes)if(g.votes[v]===id)delete g.votes[v];g.cands=g.cands.filter(c=>c!==id);win()}
  push()});
 s.on('act',d=>{const me=get(s.data.id);if(!me?.alive)return;const{a,id}=d||{},t=get(id),f=g.phase;
  if(a==='apply'&&f==='apply')g.cands=g.cands.includes(me.id)?g.cands.filter(c=>c!==me.id):[...g.cands,me.id];
  else if(a==='heal'&&f==='witch'&&me.role==='الساحرة'&&g.pot.heal&&g.victim)g.heal=!g.heal;
  else if(!t?.alive)return;
  else if(a==='vote'&&((f==='day'&&g.voting)||(f==='night'&&wolf(me)&&!wolf(t))||(f==='elect'&&g.voting&&!g.cands.includes(me.id)&&g.cands.includes(id))))g.votes[me.id]=id;
  else if(a==='see'&&f==='night'&&me.role==='العرافة'&&!g.seen[me.id])g.seen[me.id]=`${t.name}: ${t.role}`;
  else if(a==='guard'&&f==='night'&&me.role==='الحامي'&&id!==g.last)g.guard=id;
  else if(a==='poison'&&f==='witch'&&me.role==='الساحرة'&&g.pot.poison)g.poison=g.poison===id?null:id;
  push()});
 s.on('say',d=>{const me=get(s.data.id),m=String(d?.m||'').trim().slice(0,200);if(!me?.alive||!m)return;const line={n:me.name,m};
  if(d.w){if(!wolf(me)||g.phase!=='night')return;g.wchat.push(line)}
  else{if(['night','witch'].includes(g.phase)||(g.speaker&&Date.now()<g.until&&g.speaker!==me.id))return;g.chat.push(line)}
  push()});
 s.on('voice',()=>{s.data.voice=true;push()});
 s.on('rtc',d=>{const t=io.sockets.sockets.get(d?.to);if(t&&linked(s,t))t.emit('rtc',{from:s.id,data:d.data})});
 s.on('disconnect',()=>{s.data.voice=false;push()});
 s.emit('state',view(s))});
server.listen(process.env.PORT||3000);
