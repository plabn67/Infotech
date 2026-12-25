"use strict";
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast("Не получилось сохранить")}};
function toast(t){const b=$("toast");b.textContent=t;b.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>b.hidden=true,2500)}
const hex=a=>[...a].map(x=>x.toString(16).padStart(2,"0")).join("");
const rid=()=>Date.now().toString(36)+"-"+hex(crypto.getRandomValues(new Uint8Array(4)));

/* ---------- расписание ---------- */
let TT=load("tt",DEFAULT),W={},pick=null,key="",page="now";
const sec=t=>{const[h,m]=t.split(":");return h*3600+m*60};
const parseDay=s=>String(s||"").split("\n").map(line=>{const[tm,name,room,who]=line.split("|").map(x=>x.trim());const m=/^(\d{1,2}:\d\d)\s*[-–]\s*(\d{1,2}:\d\d)$/.exec(tm||"");return m&&name?{a:m[1],b:m[2],name,room:room||"",who:who||""}:null}).filter(Boolean).sort((x,y)=>sec(x.a)-sec(y.a));
function build(){W={};for(let d=1;d<7;d++){const L=parseDay(TT.days[d]);L.forEach(l=>l.rot=l.name==TT.rot[0].n);if(L.length)W[d]=L}key=""}
const addDays=(x,n)=>new Date(x.getFullYear(),x.getMonth(),x.getDate()+n,12);
const weekNo=x=>{const m=addDays(x,-((x.getDay()+6)%7));return Math.round((Date.UTC(m.getFullYear(),m.getMonth(),m.getDate())-Date.UTC(2026,11,21))/6048e5)};
const rot=x=>((weekNo(x)+(+TT.shift||0))%3+3)%3;
function fill(d,date){const r=TT.rot[rot(date)];(W[d]||[]).forEach(l=>{if(l.rot){l.name=r.n;l.room=r.room;l.who=r.who}})}
const short=x=>x.toLocaleDateString("ru-RU",{day:"numeric",month:"short"}).replace(".","");
const fmt=s=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,"0");return h?h+":"+String(m).padStart(2,"0")+":"+x:m+":"+x};
const room=l=>/^\d+$/.test(l.room)?"Кабинет "+l.room:l.room||"кабинет не указан";
function state(d,t){
 const L=W[d]||[];
 for(let i=0;i<L.length;i++){const l=L[i];
  if(t<sec(l.a))return{label:i?"Перемена, до урока":"До первого урока",l,left:sec(l.a)-t,next:L[i+1],from:i?sec(L[i-1].b):null,to:sec(l.a),i:-1};
  if(t<sec(l.b))return{label:"Сейчас идёт, до конца",l,left:sec(l.b)-t,next:L[i+1],from:sec(l.a),to:sec(l.b),i}}
 let n=d;for(let k=0;k<7;k++){n=(n+1)%7;if(W[n])return{done:true,n,l:W[n][0],i:-1}}
 return null;
}
const N=["","Пн","Вт","Ср","Чт","Пт","Сб"],F=["воскресенье","понедельник","вторник","среду","четверг","пятницу","субботу"];
for(let d=1;d<7;d++){const b=el("button",null,N[d]);b.onclick=()=>{pick=d;key="";tick()};$("days").append(b)}
function list(d,cur){
 const now=new Date(),base=addDays(now,now.getDay()?0:1),date=addDays(base,d-base.getDay());fill(d,date);
 $("dayDate").textContent=date.toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long"});
 $("list").replaceChildren(...(W[d]||[]).map((l,i)=>{const li=el("li",i==cur?"cur":""),a=el("div",null,l.a),b=el("div");a.append(el("small",null,l.b));b.append(el("b",null,l.name),el("small",null,S.who=="1"?l.who:""));li.append(a,b,el("div",null,l.room));return li}));
 $("weeks").replaceChildren(...[-1,0,1,2,3].map(n=>{const m=addDays(base,n*7+1-base.getDay());const x=el("div",null,`${short(m)} – ${short(addDays(m,5))}: ${TT.rot[rot(m)].n}`);if(!n)x.style.fontWeight=700;return x}));
 all("#days button").forEach((b,i)=>b.setAttribute("aria-pressed",i+1==d));
}
function tick(){
 const now=new Date(),d=now.getDay(),t=now.getHours()*3600+now.getMinutes()*60+now.getSeconds();
 for(const n in W)fill(n,addDays(now,(n-d+7)%7));
 const s=state(d,t);
 $("today").textContent=now.toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long"});
 $("time").hidden=$("bar").hidden=!s||!!s.done;
 if(!s){$("label").textContent="Расписание пустое";$("title").textContent=$("info").textContent=$("next").textContent="";return}
 $("label").textContent=s.done?"Уроков больше нет. Дальше в "+F[s.n]+" в "+s.l.a:s.label;
 $("title").textContent=s.l.name;
 if(!s.done){$("time").textContent=S.secs=="1"?fmt(s.left):Math.ceil(s.left/60)+" мин";$("bar").hidden=s.from===null;if(s.from!==null)$("fill").style.width=(t-s.from)/(s.to-s.from)*100+"%"}
 $("info").textContent=room(s.l)+(S.who=="1"&&s.l.who?" · "+s.l.who:"");
 $("next").textContent=s.done?"С наступающим! Отдыхай 🎄":s.next?"Потом: "+s.next.name+", "+room(s.next).toLowerCase():"Это последний урок";
 const show=pick||(s.done?s.n:d),k=show+":"+(show==d?s.i:-1)+":"+now.toDateString()+S.who;
 if(k!=key){key=k;list(show,show==d?s.i:-1)}
}

/* ---------- настройки, фон, снег ---------- */
const S=Object.assign({theme:"auto",color:"#0d7a63",secs:"1",who:"1",snow:"60",bg:"winter"},load("s",{}));
const WALL={none:"none",winter:"linear-gradient(170deg,#0b1d3a,#1d3f66 55%,#6d8fb3)",frost:"linear-gradient(160deg,#dbeafe,#f8fafc 50%,#c7d2fe)",garland:"radial-gradient(circle at 15% 12%,#f59e0b55 0,transparent 30%),radial-gradient(circle at 85% 30%,#ef444455 0,transparent 35%),radial-gradient(circle at 30% 85%,#22c55e55 0,transparent 40%),linear-gradient(#14241c,#0c1512)"};
for(const c of ["#0d7a63","#2563eb","#7c3aed","#db2777","#c2410c","#4b5563"]){const b=el("button");b.dataset.v=c;b.style.cssText="flex:none;width:44px;border-radius:50%;background:"+c;b.setAttribute("aria-label","Цвет "+c);$("colors").append(b)}
function apply(){
 const night=matchMedia("(prefers-color-scheme: dark)").matches,r=document.documentElement;
 let t=S.theme=="auto"?(night?"dark":"light"):S.theme,photo=load("photo","");
 // тёмные фоны всегда с тёмной темой, чтобы текст читался
 if(S.bg=="winter"||S.bg=="garland")t=t=="amoled"?t:"dark";if(S.bg=="frost")t="light";
 const wall=S.bg=="photo"?(photo?`url("${photo}")`:"none"):WALL[S.bg]||"none";
 r.className=(t=="light"?"":t=="amoled"?"dark amoled":"dark")+(wall!="none"?" haswall":"");
 r.style.setProperty("--acc",S.color);r.style.setProperty("--wall",wall);
 all(".row[data-k] button").forEach(b=>b.setAttribute("aria-pressed",S[b.parentNode.dataset.k]==b.dataset.v));
 if(window.App)App.bar(t=="light"?"#f1f4f3":"#0f1414",t=="light");
 snow(+S.snow);key="";tick();
}
all(".row[data-k] button").forEach(b=>b.onclick=()=>{const k=b.parentNode.dataset.k;S[k]=b.dataset.v;if(k=="theme"&&["winter","frost","garland"].includes(S.bg))S.bg="none";save("s",S);if(b.dataset.v=="photo"&&k=="bg"&&!load("photo",""))$("photo").click();apply()});
$("photo").onchange=e=>{const f=e.target.files[0];if(!f)return;const img=new Image();img.onload=()=>{const q=Math.min(1,1200/Math.max(img.width,img.height)),c=el("canvas");c.width=img.width*q;c.height=img.height*q;c.getContext("2d").drawImage(img,0,0,c.width,c.height);save("photo",c.toDataURL("image/jpeg",.8));URL.revokeObjectURL(img.src);S.bg="photo";save("s",S);apply()};img.src=URL.createObjectURL(f)};
const cv=$("snow"),cx=cv.getContext("2d");let flakes=[],raf=0,last=0;
const puff=el("canvas");puff.width=puff.height=32;{const g=puff.getContext("2d"),q=g.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,"#fff");q.addColorStop(.45,"#ffffffd0");q.addColorStop(.75,"#cfe3ff55");q.addColorStop(1,"#cfe3ff00");g.fillStyle=q;g.fillRect(0,0,32,32)}
function snow(n){
 cv.width=innerWidth;cv.height=innerHeight;cancelAnimationFrame(raf);raf=0;
 flakes=Array.from({length:n},()=>({x:Math.random()*cv.width,y:Math.random()*cv.height,r:3+Math.random()*9,p:Math.random()*7}));
 cx.clearRect(0,0,cv.width,cv.height);if(!n)return;last=0;
 const step=ts=>{const dt=Math.min(50,ts-(last||ts))/1000;last=ts;cx.clearRect(0,0,cv.width,cv.height);
  for(const f of flakes){f.y+=(14+f.r*3.5)*dt;f.p+=dt;f.x+=Math.sin(f.p)*12*dt;if(f.y>cv.height+f.r){f.y=-f.r*2;f.x=Math.random()*cv.width}cx.globalAlpha=.45+f.r/24;cx.drawImage(puff,f.x,f.y,f.r,f.r)}
  raf=requestAnimationFrame(step)};
 raf=requestAnimationFrame(step);
}
addEventListener("resize",()=>snow(+S.snow));

/* ---------- сеть и шифрование ---------- */
const BROKER=window.BROKER||"wss://broker.emqx.io:8084/mqtt";
const enc=new TextEncoder(),dec=new TextDecoder(),sub=crypto.subtle;
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const me=load("me",{});if(!me.id)me.id=hex(crypto.getRandomValues(new Uint8Array(8)));
let client=null,ck,root,run=0,timer,people={},chat={},news={},help={},threads={},myKey=null,adminKey=null,supportKey=null,open_=null,tab="msg";
async function box(k,o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await sub.encrypt({name:"AES-GCM",iv},k,enc.encode(JSON.stringify(o)))),all_=new Uint8Array(12+c.length);all_.set(iv);all_.set(c,12);let s="";all_.forEach(x=>s+=String.fromCharCode(x));return btoa(s)}
async function unbox(k,s){const b=un(s);return JSON.parse(dec.decode(await sub.decrypt({name:"AES-GCM",iv:b.slice(0,12)},k,b.slice(12))))}
const online=()=>client&&client.connected;
async function put(topic,payload){if(!online()){toast(me.name?"Нет связи с сервером":"Сначала войди в профиле");return false}client.publish(root+topic,payload,{qos:1,retain:true});return true}
async function presence(on){if(online())put(me.id,await box(ck,{n:me.name,on,t:Date.now()}))}
async function connect(){
 const my=++run;disconnect();if(!me.name||!me.code){draw();return}
 const base=await sub.importKey("raw",enc.encode(me.code),"PBKDF2",false,["deriveBits"]);
 const bits=new Uint8Array(await sub.deriveBits({name:"PBKDF2",salt:enc.encode("infotech"),iterations:200000,hash:"SHA-256"},base,512));
 const k=await sub.importKey("raw",bits.slice(0,32),"AES-GCM",false,["encrypt","decrypt"]);
 if(my!=run)return;ck=k;root="infotech/"+hex(bits.slice(32,48))+"/";
 chat=load("chat",{});news=load("news",{});
 const will=await box(ck,{n:me.name,on:0,t:Date.now()});if(my!=run)return;
 const c=mqtt.connect(BROKER,{clientId:"it-"+me.id+"-"+rid().slice(-4),keepalive:30,will:{topic:root+me.id,payload:will,qos:1,retain:true}});client=c;
 c.on("connect",()=>{c.subscribe(root+"#",{qos:1});presence(1);draw()});c.on("close",draw);c.on("error",()=>{});
 let q=Promise.resolve();c.on("message",(t,m)=>{q=q.then(()=>receive(t.slice(root.length),m.toString())).catch(()=>{})});
 timer=setInterval(()=>{if(!window.paused)presence(1);draw()},25000);draw();
}
function disconnect(){clearInterval(timer);if(client){client.end(true);client=null}people={};chat={};news={};help={};threads={}}
const str=(v,n)=>String(v??"").slice(0,n);
async function receive(path,m){
 const p=path.split("/");
 if(p.length==1){if(!m)delete people[path];else people[path]=await unbox(ck,m)}
 else if(p[0]=="c"){if(!m)delete chat[p[1]];else{const x=await unbox(ck,m);chat[p[1]]={from:str(x.from,32),n:str(x.n,30),text:str(x.text,500),t:+x.t||0}}
  const ids=Object.keys(chat).sort((a,b)=>chat[a].t-chat[b].t);while(ids.length>80){const old=ids.shift();delete chat[old];put("c/"+old,"")}save("chat",chat)}
 else if(p[0]=="adm"&&p[1]=="news"){if(!m){return}const x=await verified(m);if(!x||x.id!=p[2]||x.type!="news")return;if(x.del)news[x.id]={del:1,t:x.t};else if(!news[x.id]||!news[x.id].del)news[x.id]={text:str(x.text,500),t:x.t};save("news",news)}
 else if(p[0]=="adm"&&p[1]=="tt"&&m){const x=await verified(m);if(!x||x.type!="tt"||x.t<=(load("ttAt",{})[root]||0)||!x.tt||!x.tt.days||!x.tt.rot||x.tt.rot.length!=3)return;TT=x.tt;save("tt",TT);save("ttAt",{[root]:x.t});build();tick();toast("Расписание обновлено")}
 else if(p[0]=="s"&&m)await helpIn(p[1],p[2],m);
 draw();
}
/* подписи администрации: подделать без пароля нельзя */
let adminPub;
async function verified(m){try{const{d,s}=JSON.parse(m);adminPub??=await sub.importKey("jwk",KEYS.admin.pub,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
 if(!await sub.verify({name:"ECDSA",hash:"SHA-256"},adminPub,un(s),enc.encode(d)))return null;const x=JSON.parse(d);return x.root==root?x:null}catch(e){return null}}
async function signed(o){const d=JSON.stringify({...o,root,t:Date.now()});return JSON.stringify({d,s:b64(await sub.sign({name:"ECDSA",hash:"SHA-256"},adminKey,enc.encode(d)))})}
async function unlock(role,user,pass,alg,uses){const K=KEYS[role];
 const base=await sub.importKey("raw",enc.encode(user.trim().toLowerCase()+":"+pass.trim()),"PBKDF2",false,["deriveKey"]);
 const k=await sub.deriveKey({name:"PBKDF2",salt:un(K.salt),iterations:310000,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["decrypt"]);
 const jwk=JSON.parse(dec.decode(await sub.decrypt({name:"AES-GCM",iv:un(K.iv)},k,un(K.ct))));
 return sub.importKey("jwk",jwk,alg,false,uses)}

/* ---------- поддержка: переписка ученик <-> поддержка ---------- */
const EC={name:"ECDH",namedCurve:"P-256"};
const shared=(priv,pubJwk)=>sub.importKey("jwk",pubJwk,EC,false,[]).then(pub=>sub.deriveKey({name:"ECDH",public:pub},priv,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]));
async function mine(){if(myKey)return myKey;let j=load("ecdh",null);if(!j){const kp=await sub.generateKey(EC,true,["deriveKey"]);j={pub:await sub.exportKey("jwk",kp.publicKey),priv:await sub.exportKey("jwk",kp.privateKey)};save("ecdh",j)}
 const priv=await sub.importKey("jwk",j.priv,EC,false,["deriveKey"]);return myKey={pub:j.pub,k:await shared(priv,KEYS.support.pub)}}
async function helpIn(sid,mid,m){
 const w=JSON.parse(m);
 if(sid==me.id){try{const x=await unbox((await mine()).k,w.c);help[mid]={s:!!x.s,text:str(x.text,500),t:+x.t||0}}catch(e){}}
 if(supportKey){try{const k=await shared(supportKey,w.pub),x=await unbox(k,w.c),id=sid+"|"+w.pub.x;const th=threads[id]??={sid,pub:w.pub,k,name:"Ученик",msgs:{},t:0};th.msgs[mid]={s:!!x.s,text:str(x.text,500),t:+x.t||0};if(!x.s&&x.n)th.name=str(x.n,30);th.t=Math.max(th.t,+x.t||0)}catch(e){}}
}

/* ---------- отрисовка ---------- */
const hhmm=t=>new Date(t).toLocaleString("ru-RU",{day:"numeric",month:"numeric",hour:"2-digit",minute:"2-digit"});
function bubbles(box_,items,isMine,label,del){const sig=items.map(([id])=>id).join();if(box_.dataset.sig==sig)return false;box_.dataset.sig=sig;
 box_.replaceChildren(...items.map(([id,x])=>{const d=el("div","msg"+(isMine(x)?" me":""));d.append(el("b",null,label(x)),el("div",null,x.text),el("time",null,hhmm(x.t)));if(del)d.onclick=()=>del(id);return d}));return true}
const byTime=o=>Object.entries(o).sort((a,b)=>a[1].t-b[1].t);
let armed="";
function draw(){
 $("needJoin").hidden=!!me.name;$("leave").hidden=!me.name;$("send").hidden=!me.name||tab!="msg"||page!="chat";
 const ppl=Object.entries(people).map(([id,p])=>({id,n:str(p.n,30),on:online()&&p.on&&Math.abs(Date.now()-p.t)<90000})).sort((a,b)=>b.on-a.on||a.n.localeCompare(b.n,"ru"));
 $("status").textContent=!me.name?"":online()?"В сети: "+ppl.filter(p=>p.on).length+" из "+ppl.length:"Подключаюсь… проверь интернет";
 $("c-ppl").replaceChildren(...ppl.map(p=>{const li=el("li","person"+(p.on?" on":""));li.style.animation="none";li.append(el("i"),el("b",null,p.n+(p.id==me.id?" (ты)":"")),el("small",null,p.on?"в сети":"не в сети"));return li}));
 if(bubbles($("msgs"),byTime(chat),x=>x.from==me.id,x=>x.n,adminKey?id=>{if(armed!=id){armed=id;toast("Нажми ещё раз, чтобы удалить")}else put("c/"+id,"")}:null)&&page=="chat")scrollTo(0,document.body.scrollHeight);
 $("news").replaceChildren(...byTime(news).filter(([,x])=>!x.del).reverse().slice(0,3).map(([id,x])=>{const d=el("div","news");d.append(el("b",null,"📢 Объявление"),el("div",null,x.text),el("small",null,hhmm(x.t)));if(adminKey){const b=el("button",null,"✕");b.onclick=async()=>put("adm/news/"+id,await signed({type:"news",id,del:1}));d.append(b)}return d}));
 bubbles($("helpMsgs"),byTime(help),x=>!x.s,x=>x.s?"Поддержка":"Ты");
 if(supportKey){$("threads").replaceChildren(...Object.entries(threads).sort((a,b)=>b[1].t-a[1].t).map(([id,th])=>{const b=el("button","wide",th.name+" · "+hhmm(th.t));b.setAttribute("aria-pressed",id==open_);b.onclick=()=>{open_=id;$("tMsgs").dataset.sig="x";draw()};return b}));
  if(!Object.keys(threads).length)$("threads").append(el("small",null,"Обращений пока нет"));
  const th=threads[open_];$("thread").hidden=!th;if(th){$("tName").textContent=th.name;bubbles($("tMsgs"),byTime(th.msgs),x=>x.s,x=>x.s?"Поддержка":th.name)}}
}

/* ---------- кнопки ---------- */
function go(p){page=p;all("main>section").forEach(s=>s.hidden=s.id!="p-"+p);all("nav button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.go==p||(p=="help"||p=="admin"||p=="support")&&b.dataset.go=="profile"));if(p=="plan"){pick=null;key="";tick()}draw();scrollTo(0,p=="chat"&&tab=="msg"?document.body.scrollHeight:0)}
all("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));
function chatTab(c){tab=c;$("c-msg").hidden=c!="msg";$("c-ppl").hidden=c!="ppl";all("#chatTabs button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.c==c));draw()}
all("#chatTabs button").forEach(b=>b.onclick=()=>chatTab(b.dataset.c));
$("uname").value=me.name||"";$("ucode").value=me.code||"";
$("join").onclick=()=>{const n=$("uname").value.trim().slice(0,30),c=$("ucode").value.trim();if(!n||c.length<8)return toast("Нужны имя и код класса от 8 символов");if(me.code!=c){["chat","news"].forEach(k=>save(k,{}))}me.name=n;me.code=c;save("me",me);connect();toast("Сохранено")};
$("leave").onclick=()=>{if(online())client.publish(root+me.id,"",{qos:1,retain:true});setTimeout(()=>{run++;disconnect();delete me.name;delete me.code;save("me",me);["chat","news"].forEach(k=>save(k,{}));$("uname").value=$("ucode").value="";draw()},300)};
$("send").onsubmit=async e=>{e.preventDefault();const text=$("text").value.trim();if(text&&await put("c/"+rid(),await box(ck,{from:me.id,n:me.name,text,t:Date.now()})))$("text").value=""};
$("helpSend").onsubmit=async e=>{e.preventDefault();const text=$("helpText").value.trim();if(!text)return;const k=await mine();if(await put("s/"+me.id+"/"+rid(),JSON.stringify({pub:k.pub,c:await box(k.k,{s:0,n:me.name,text,t:Date.now()})})))$("helpText").value=""};
$("tSend").onsubmit=async e=>{e.preventDefault();const th=threads[open_],text=$("tText").value.trim();if(th&&text&&await put("s/"+th.sid+"/"+rid(),JSON.stringify({pub:th.pub,c:await box(th.k,{s:1,text,t:Date.now()})})))$("tText").value=""};

function fillAdmin(){
 $("aDay").replaceChildren(...[1,2,3,4,5,6].map(d=>{const o=el("option",null,["Понедельник","Вторник","Среда","Четверг","Пятница","Суббота"][d-1]);o.value=d;return o}));
 draft=JSON.parse(JSON.stringify(TT));day="1";$("aLessons").value=draft.days[1]||"";
 $("aRot").value=draft.rot.map(r=>[r.n,r.room,r.who].join(" | ")).join("\n");
 $("aWeek").replaceChildren(...draft.rot.map((r,i)=>{const o=el("option",null,r.n);o.value=i;return o}));$("aWeek").value=rot(new Date());
}
let draft,day="1";
$("aDay").onchange=e=>{draft.days[day]=$("aLessons").value;day=e.target.value;$("aLessons").value=draft.days[day]||""};
$("aEnter").onclick=async()=>{if(!me.name)return toast("Сначала войди в класс в профиле");try{adminKey=await unlock("admin",$("aUser").value,$("aPass").value,{name:"ECDSA",namedCurve:"P-256"},["sign"])}catch(e){return toast("Неверный логин или пароль")}$("aPass").value="";$("aLogin").hidden=true;$("aPanel").hidden=false;fillAdmin();$("msgs").dataset.sig="x";draw()};
$("aOut").onclick=()=>{adminKey=null;$("aLogin").hidden=false;$("aPanel").hidden=true;$("msgs").dataset.sig="x";draw();go("profile")};
$("aPost").onclick=async()=>{const text=$("aNews").value.trim(),id=rid();if(text&&await put("adm/news/"+id,await signed({type:"news",id,text}))){$("aNews").value="";toast("Объявление отправлено")}};
$("aSave").onclick=async()=>{
 draft.days[day]=$("aLessons").value;
 for(const d in draft.days){const lines=String(draft.days[d]).split("\n").filter(x=>x.trim());if(parseDay(draft.days[d]).length!=lines.length)return toast("Ошибка в строке: "+N[d]+". Проверь время и предмет")}
 const r=$("aRot").value.split("\n").filter(x=>x.trim()).map(l=>{const[n,room="",who=""]=l.split("|").map(x=>x.trim());return{n,room,who}});
 if(r.length!=3||r.some(x=>!x.n))return toast("В чередовании нужно 3 строки");
 const old=draft.rot[0].n;if(old!=r[0].n)for(const d in draft.days)draft.days[d]=draft.days[d].split("|").map(x=>x.trim()==old?" "+r[0].n+" ":x).join("|");
 draft.rot=r;draft.shift=((+$("aWeek").value-weekNo(new Date()))%3+3)%3;
 if(await put("adm/tt",await signed({type:"tt",tt:draft}))){toast("Отправлено всему классу");fillAdmin()}
};
$("sEnter").onclick=async()=>{if(!me.name)return toast("Сначала войди в класс в профиле");try{supportKey=await unlock("support",$("sUser").value,$("sPass").value,EC,["deriveKey"])}catch(e){return toast("Неверный логин или пароль")}$("sPass").value="";$("sLogin").hidden=true;$("sPanel").hidden=false;threads={};if(client)client.unsubscribe(root+"#",()=>client.subscribe(root+"#",{qos:1}));draw()};
$("sOut").onclick=()=>{supportKey=null;threads={};open_=null;$("sLogin").hidden=false;$("sPanel").hidden=true;go("profile")};

window.setPaused=v=>{window.paused=v;presence(v?0:1);snow(v?0:+S.snow)};
build();apply();go("now");chatTab("msg");setInterval(tick,1000);connect();

if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
