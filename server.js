const express=require('express'),http=require('http'),{Server}=require('socket.io'),{randomUUID:uid}=require('crypto');
const app=express(),server=http.createServer(app),io=new Server(server);
app.use(express.static(__dirname+'/public'));
app.get('/ice',(q,r)=>{const e=process.env,l=[{urls:'stun:stun.l.google.com:19302'}];if(e.TURN_URL)l.push({urls:e.TURN_URL,username:e.TURN_USER,credential:e.TURN_PASS});r.json(l)});
let P=[],g,odd=false;
const reset=()=>{g={phase:'lobby',votes:{},cands:[],charm:[],douse:null,bite:null,ignite:false,wins:[],love:[],days:0,hunter:null,infect:false,extra:null,white:null,nights:0,voting:false,guard:null,last:null,total:0,mayor:null,heal:false,poison:null,victim:null,seen:{},pot:{heal:true,poison:true},speaker:null,until:0,log:['بانتظار اللاعبين'],chat:[],wchat:[]};P.forEach(p=>{p.role=p.model=p.target=null;p.marks=[];p.charmed=p.doused=p.vamp=false;p.wolf=p.used=false;p.alive=true})};
reset();
const get=id=>P.find(p=>p.id===id),alive=()=>P.filter(p=>p.alive),wolf=p=>!!p?.wolf;
const WOLVES=['ذئب','الذئب الشرير الأكبر','الذئب الأبيض','أب الذئاب المعدي'],ROLES=['قروي','العرافة','الساحرة','الحامي','الصياد','كيوبيد','العجوز','أحمق القرية','كبش الفداء','الثعلب','مروض الدببة','الملاك','الأختان','الإخوة الثلاثة','الطفل المتوحش','الكلب الذئب','عازف الناي','القاتل','مشعل الحرائق','مصاص الدماء','الناجي','الغراب','القاضي المستقل','حفار القبور',...WOLVES];
const has=r=>alive().find(p=>p.role===r),near=p=>{const a=alive(),i=a.indexOf(p);return[a[(i+a.length-1)%a.length],p,a[(i+1)%a.length]]};
function tally(){const n={};for(const[v,t]of Object.entries(g.votes))n[t]=(n[t]||0)+(g.phase==='day'&&v===g.mayor?2:1);return n}
function top(){const s=Object.entries(tally()).sort((a,b)=>b[1]-a[1]);return !s.length||s[1]?.[1]===s[0][1]?null:s[0][0]}
function kill(id,why){const p=get(id);if(!p?.alive)return;p.alive=false;g.log.push(`${p.name} ${why}، وكان دوره: ${p.role}`);
 for(const q of P)if(q.role==='القاتل'&&q.alive&&q.target===id)g.wins.push('القاتل '+q.name);
 if(p.role==='الصياد')g.hunter=p.id;
 for(const c of alive())if(c.role==='الطفل المتوحش'&&c.model===p.id)c.wolf=true;
 if(g.love.includes(id))g.love.forEach(x=>kill(x,'مات حزناً على حبيبه'))}
function attack(id){const p=get(id);if(!p||id===g.guard)return;if(p.role==='العجوز'&&!p.used){p.used=true;return}kill(id,'مات ليلاً')}
function end(m){g.phase='ended';const a=alive(),solo=['عازف الناي','مشعل الحرائق','الذئب الأبيض','القاتل','الغراب','القاضي المستقل','مصاص الدماء','حفار القبور'];
 for(const p of a){if(p.role==='الناجي')g.wins.push('الناجي '+p.name);if(p.role==='حفار القبور'&&a.filter(x=>solo.includes(x.role)).length===1)g.wins.push('حفار القبور '+p.name)}
 g.log.push(m+(g.wins.length?'، وفاز أيضاً: '+g.wins.join('، '):''))}
function win(){if(g.hunter||['lobby','ended'].includes(g.phase)||P.some(p=>!p.role))return;const a=alive(),w=a.filter(wolf).length;
  const f=has('عازف الناي'),py=has('مشعل الحرائق');
 if(!a.length)end('لم ينج أحد');else if(f&&a.length>1&&a.every(p=>p===f||p.charmed))end('فاز عازف الناي');else if(a.length===2&&a.every(p=>g.love.includes(p.id)))end('فاز العاشقان');
 else if(a.every(p=>p.vamp))end('فاز مصاصو الدماء');else if(py&&a.length===1)end('فاز مشعل الحرائق');else if(a.length===1&&a[0].role==='الذئب الأبيض')end('فاز الذئب الأبيض');
 else if(!w&&!py&&!a.some(p=>p.vamp))end('فازت القرية');else if(w&&!py&&w>=a.length-w)end('فاز الذئاب')}
function shuffle(C){const r=[];for(const k of ROLES)r.push(...Array(Math.max(0,Math.min(20,+C?.[k]||0))).fill(k));const n=k=>r.filter(x=>x===k).length,w=r.filter(x=>WOLVES.includes(x)).length;
 if(P.length<3||r.length!==P.length||!w||w*2>=r.length||![0,2].includes(n('الأختان'))||![0,3].includes(n('الإخوة الثلاثة'))||!['lobby','ready','ended'].includes(g.phase))return;reset();
 for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}
 P.forEach((p,i)=>{p.role=r[i];p.wolf=WOLVES.includes(r[i]);p.vamp=r[i]==='مصاص الدماء'});for(const p of P)if(['القاتل','الغراب'].includes(p.role)){const o=P.filter(x=>x!==p);p.target=o[Math.floor(Math.random()*o.length)].id}g.phase='ready';g.log=['وُزعت الأدوار سراً']}
function next(){const f=g.phase;if(['elect','day'].includes(f)&&!g.voting)return;g.hunter=null;
 if(f==='ready')g.phase='apply';
 else if(f==='apply'){if(!g.cands.length)return;g.phase='elect'}
 else if(f==='elect'){const t=top();if(t){g.mayor=t;g.log.push(`الأمير هو ${get(t).name}`);g.phase='night';g.nights=1}else g.log.push('تعادل، أعيدوا التصويت')}
 else if(f==='night'){g.victim=top();const v=get(g.victim);if(g.infect&&v){has('أب الذئاب المعدي').used=true;if(g.victim!==g.guard)v.wolf=true;g.victim=null}g.phase='witch';g.seen={}}
 else if(f==='witch'){const n=alive().length;if(g.heal)g.pot.heal=false;else attack(g.victim);if(g.extra)attack(g.extra);if(g.white)kill(g.white,'مات ليلاً');if(g.poison){kill(g.poison,'مات ليلاً');g.pot.poison=false}
  const d=get(g.douse);if(d)d.doused=true;if(g.ignite)alive().filter(p=>p.doused).forEach(p=>kill(p.id,'احترق'));
  const v=get(g.bite);if(v?.alive&&!v.wolf&&v.id!==g.guard)v.vamp=true;g.charm.forEach(x=>get(x).charmed=true);
  if(n===alive().length)g.log.push('لم يمت أحد الليلة');const b=has('مروض الدببة');if(b&&near(b).some(wolf))g.log.push('🐻 الدب يزمجر!');g.phase='day';g.last=g.guard}
 else if(f==='day'){const t=top(),p=get(t),first=!g.days++;
  if(!p){const b=has('كبش الفداء');b?kill(b.id,'دفع ثمن التعادل'):g.log.push('تعادل، لا أحد يخرج')}
  else if(p.role==='أحمق القرية'&&!p.used){p.used=true;g.log.push(`${p.name} أحمق القرية: يبقى حياً دون تصويت`)}
  else{kill(t,'أُقصي بالتصويت');
   for(const q of alive()){if(q.role==='الغراب'&&q.target===t&&!q.used){q.used=true;g.wins.push('الغراب '+q.name)}
    if(q.role==='القاضي المستقل'&&!q.used&&q.marks.length===3&&q.marks.every(x=>!get(x)?.alive)){q.used=true;g.wins.push('القاضي '+q.name)}}if(first&&p.role==='الملاك')return end('فاز الملاك')}
  g.phase='night';g.nights++}
 else return;
 g.votes={};g.voting=g.heal=g.infect=false;g.poison=g.speaker=null;if(f!=='night'){g.guard=g.extra=g.white=g.douse=g.bite=null;g.ignite=false;g.charm=[]}g.until=0;win()}
function acts(me){const out=[];if(!me)return out;const f=g.phase,r=me.role,add=(a,l,ids)=>out.push({a,l,ids}),ids=(fn=()=>true)=>alive().filter(fn).map(p=>p.id),others=ids(p=>p!==me);
 if(g.hunter===me.id)add('shoot','🏹 خذه معك',ids());
 if(!me.alive)return out;
 if(f==='apply')add('apply',g.cands.includes(me.id)?'سحب ترشحي':'أترشح');
 if(g.voting&&f==='day'&&!(r==='أحمق القرية'&&me.used))add('vote','صوّت',ids());
 if(g.voting&&f==='elect'&&!g.cands.includes(me.id))add('vote','صوّت',g.cands);
 if(f==='night'){const first=g.nights===1;
  if(me.wolf)add('vote','افترس',ids(p=>!p.wolf));
  if(r==='العرافة'&&!g.seen[me.id]&&(!odd||g.nights%2))add('see','اكشف',others);
  if(r==='الحامي')add('guard','احمِ',ids(p=>p.id!==g.last));
  if(r==='الثعلب'&&!me.used&&!g.seen[me.id])add('fox','افحص الثلاثة',ids());
  if(r==='كيوبيد'&&first)add('love','💘',ids());
  if(r==='الطفل المتوحش'&&first)add('model','قدوتي',others);
  if(r==='الكلب الذئب'&&first&&!me.wolf)add('join','أنضم إلى الذئاب');
  if(r==='أب الذئاب المعدي'&&!me.used)add('infect',g.infect?'إلغاء العدوى':'أصب الضحية');
  if(r==='الذئب الشرير الأكبر'&&!P.some(p=>p.wolf&&!p.alive))add('extra','ضحية إضافية',ids(p=>!p.wolf));
  if(r==='الذئب الأبيض'&&!(g.nights%2))add('white','اغدر بذئب',ids(p=>p.wolf&&p!==me))}
 if(f==='night'){
  if(r==='عازف الناي')add('charm','🎵 اسحر',ids(p=>p!==me&&!p.charmed));
  if(r==='مشعل الحرائق'){if(!g.ignite)add('douse','علّم',ids(p=>p!==me&&!p.doused));add('ignite',g.ignite?'إلغاء الإشعال':'🔥 أشعل المعلَّمين')}
  if(r==='مصاص الدماء'&&!(g.nights%2))add('bite','حوّل',ids(p=>!p.vamp));
  if(r==='القاضي المستقل'&&g.nights===1)add('mark','⚖ اختر',others)}
 if(f==='witch'&&r==='الساحرة'){if(g.pot.heal&&g.victim)add('heal',g.heal?'إلغاء الإحياء':'أحيِ الضحية');if(g.pot.poison)add('poison','سمّم',ids())}
 return out}
function private_(me){if(!me)return[];const m=[],nm=id=>get(id)?.name,r=me.role;
 if(g.seen[me.id])m.push(g.seen[me.id]);
 if(me.wolf&&!WOLVES.includes(r))m.push('أنت الآن مع الذئاب');
 if(['الأختان','الإخوة الثلاثة'].includes(r))m.push('معك: '+P.filter(p=>p.role===r&&p!==me).map(p=>p.name).join('، '));
 if(g.love.includes(me.id))m.push('حبيبك: '+g.love.filter(x=>x!==me.id).map(nm).join(''));
 if(r==='الساحرة'&&g.phase==='witch'&&g.victim&&g.pot.heal)m.push('ضحية الذئاب: '+nm(g.victim));
 for(const k of ['guard','poison','extra','white'])if(acts(me).some(a=>a.a===k)&&g[k])m.push('اخترت: '+nm(g[k]));
 if(me.target)m.push('هدفك السري: '+nm(me.target));
 if(me.charmed)m.push('أنت مسحور بالناي');
 if(me.vamp)m.push('مصاصو الدماء: '+P.filter(p=>p.vamp).map(p=>p.name).join('، '));
 if(me.marks?.length)m.push('المختارون: '+me.marks.map(nm).join('، '));
 if(r==='مشعل الحرائق')m.push('المعلَّمون: '+(P.filter(p=>p.doused).map(p=>p.name).join('، ')||'لا أحد'));
 if(r==='عازف الناي'&&g.charm.length)m.push('تسحر الليلة: '+g.charm.map(nm).join('، '));
 for(const k of ['douse','bite'])if(g[k]&&acts(me).some(a=>a.a===k))m.push('اخترت: '+nm(g[k]));
 if(me.model)m.push('قدوتك: '+nm(me.model));return m}
const dark=()=>['night','witch'].includes(g.phase);
function linked(a,b){if(a===b||![a,b].every(x=>x.data.voice&&(x.data.admin||get(x.data.id))))return false;
 if(g.phase==='night')return [a,b].every(x=>{const p=get(x.data.id);return wolf(p)&&p.alive});return g.phase!=='witch'}
function mic(s){if(s.data.admin)return !dark();const p=get(s.data.id);if(!p?.alive)return false;if(g.phase==='night')return wolf(p);if(g.phase==='witch')return false;
 return ['lobby','ready','ended'].includes(g.phase)||(!g.voting&&g.speaker===p.id&&Date.now()<g.until)}
function view(s){const me=get(s.data.id),adm=!!s.data.admin,W=wolf(me),witch=me?.role==='الساحرة'&&me.alive,night=['night','witch'].includes(g.phase);
 const open=(g.voting&&['elect','day'].includes(g.phase))||(W&&g.phase==='night');
 if(!me&&!adm)return{guest:true,taken:P.map(p=>p.av),lock:!!process.env.GROUP_PASSWORD};
 return{acts:acts(me),pm:private_(me),adm,odd,sleep:odd&&!(g.nights%2),phase:g.phase==='witch'&&!witch&&!adm?'night':g.phase,log:g.log.slice(-4),mayor:g.mayor,cands:g.cands,
 me:me&&{id:me.id,name:me.name,role:me.role,wolf:me.wolf,alive:me.alive},
 players:P.map(p=>({av:p.av,id:p.id,name:p.name,alive:p.alive,role:p===me||!p.alive||g.phase==='ended'||(W&&wolf(p))?p.role:null})),
 count:open?tally():{},mine:me&&g.votes[me.id],seen:me&&g.seen[me.id],
 witch:witch&&g.phase==='witch'?{victim:g.pot.heal?g.victim:null,heal:g.heal,poison:g.poison,canPoison:g.pot.poison}:null,
 chat:g.chat.slice(-30),voting:g.voting,total:g.total,mic:mic(s),peers:[...io.sockets.sockets.values()].filter(t=>linked(s,t)).map(t=>t.id),guard:me?.role==='الحامي'&&g.phase==='night'?{now:g.guard,last:g.last}:null,wchat:W&&night?g.wchat.slice(-30):null,speaker:g.speaker,left:Math.max(0,Math.ceil((g.until-Date.now())/1000))}}
const push=()=>io.sockets.sockets.forEach(s=>s.emit('state',view(s)));
io.on('connection',s=>{
 s.on('join',d=>{let p=P.find(x=>x.token===d?.token);
  if(!p){const name=String(d?.name||'').trim().slice(0,16);const G=process.env.GROUP_PASSWORD,av=Number.isInteger(d?.av)?d.av:-1;if(G&&d?.gp!==G)return s.emit('oops','كلمة سر المجموعة خاطئة');
   if(av<0||av>13||P.some(x=>x.av===av))return s.emit('oops','اختر شخصية غير محجوزة');
   if(!name||g.phase!=='lobby'||P.length>=20||P.some(x=>x.name===name))return s.emit('oops','لا يمكن الدخول الآن أو الاسم مستعمل');p={av,id:uid(),token:uid(),name,role:null,alive:true};P.push(p)}
  s.data.id=p.id;s.emit('token',p.token);push()});
 s.on('admin',pw=>{if(!process.env.ADMIN_PASSWORD||pw!==process.env.ADMIN_PASSWORD)return s.emit('oops','كلمة السر خاطئة');s.data.admin=true;push()});
 s.on('control',d=>{if(!s.data.admin)return;const{a,id,sec}=d||{};
  if(a==='shuffle')shuffle(d.counts);if(a==='odd')odd=!odd;if(a==='next')next();if(a==='reset')reset();
  if(a==='time'&&get(id)){g.speaker=id;g.total=Math.min(600,Math.max(10,+sec||60));g.until=Date.now()+g.total*1000;clearTimeout(g.timer);g.timer=setTimeout(()=>{g.speaker=null;push()},g.total*1000)}
  if(a==='vote'&&['elect','day'].includes(g.phase)){g.voting=true;g.speaker=null;g.until=0}
  if(a==='stop'){g.speaker=null;g.until=0}
  if(a==='kick'){P=P.filter(p=>p.id!==id);delete g.votes[id];for(const v in g.votes)if(g.votes[v]===id)delete g.votes[v];g.cands=g.cands.filter(c=>c!==id);win()}
  push()});
 s.on('act',d=>{const me=get(s.data.id),{a,id}=d||{},x=acts(me).find(o=>o.a===a&&(!o.ids||o.ids.includes(id))),t=get(id);if(!x)return;
  if(a==='apply')g.cands=g.cands.includes(me.id)?g.cands.filter(c=>c!==me.id):[...g.cands,me.id];
  else if(a==='vote')g.votes[me.id]=id;else if(a==='heal')g.heal=!g.heal;else if(a==='infect'){g.infect=!g.infect}
  else if(a==='see')g.seen[me.id]=`${t.name}: ${t.role}`;
  else if(a==='fox'){const w=near(t).some(wolf);g.seen[me.id]=`حول ${t.name}: ${w?'يوجد ذئب':'لا يوجد ذئب، وفقدت قدرتك'}`;me.used=!w}
  else if(a==='love'){if(g.love.length<2&&!g.love.includes(id))g.love.push(id)}
  else if(a==='model')me.model=id;else if(a==='join')me.wolf=true;
  else if(a==='shoot'){g.hunter=null;kill(id,'أخذه الصياد معه');win()}
  else if(a==='ignite'){g.ignite=!g.ignite;g.douse=null}
  else if(a==='charm'){g.charm=g.charm.includes(id)?g.charm.filter(x=>x!==id):[...g.charm,id].slice(-2)}
  else if(a==='mark'){me.marks=me.marks.includes(id)?me.marks.filter(x=>x!==id):[...me.marks,id].slice(-3)}
  else g[a]=g[a]===id?null:id;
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
