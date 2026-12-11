const $=id=>document.getElementById(id);
let state={title:"",gifts:[]},pw=sessionStorage.getItem("pw")||"";

async function api(path,method="GET",body,admin=false){
  const h={"content-type":"application/json"};
  if(admin)h["x-admin-password"]=pw;
  const r=await fetch("/api/"+path,{method,headers:h,body:body?JSON.stringify(body):undefined});
  const d=await r.json().catch(()=>({}));
  if(r.status===404&&!d.error)d.error="функция /api не найдена - сайт задеплоен без Functions";if(!r.ok)throw Object.assign(new Error(d.error||"error"),{status:r.status});
  return d;
}
function setState(s){state=s;render()}
function render(){
  $("title").textContent=state.title;document.title=state.title;
  const g=$("grid");g.innerHTML="";
  $("empty").hidden=state.gifts.length>0;
  for(const x of state.gifts){
    const c=document.createElement("div");c.className="card"+(x.taken?" taken":"");
    const b=document.createElement("span");b.className="badge";b.textContent=x.taken?"✅":"🎁";
    const h=document.createElement("h3");h.textContent=x.name;
    c.append(b,h);
    if(x.desc){const p=document.createElement("p");p.textContent=x.desc;c.append(p)}
    if(x.url){const a=document.createElement("a");a.href=x.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="🔗 Ссылка";a.onclick=e=>e.stopPropagation();c.append(a)}
    const st=document.createElement("div");st.className="status";st.textContent=x.taken?"Этот подарок подарят 💚":"Нажмите, если подарите вы";c.append(st);
    c.onclick=async()=>{x.taken=!x.taken;render();try{setState(await api("toggle","POST",{id:x.id}))}catch{load()}};
    g.append(c);
  }
  renderAdmin();
}
function renderAdmin(){
  const l=$("adminList");if(!l)return;l.innerHTML="";
  for(const x of state.gifts){
    const r=document.createElement("div");r.className="arow"+(x.taken?" t":"");
    const s=document.createElement("span");s.textContent=(x.taken?"✅ ":"")+x.name;
    const e=document.createElement("button");e.className="small ghost";e.textContent="✏️";e.onclick=()=>edit(x);
    const rs=document.createElement("button");rs.className="small ghost";rs.textContent=x.taken?"Сбросить":"Отметить";rs.onclick=()=>adm(()=>api("gifts/"+x.id,"PUT",{taken:!x.taken},true));
    const d=document.createElement("button");d.className="small";d.textContent="🗑";d.onclick=()=>{if(confirm("Удалить?"))adm(()=>api("gifts/"+x.id,"DELETE",null,true))};
    r.append(s,e,rs,d);l.append(r);
  }
}
async function adm(fn){
  $("adminMsg").textContent="";
  try{setState(await fn())}catch(e){$("adminMsg").textContent=e.status===401?"Нет доступа":"Ошибка: "+e.message}
}
function edit(x){
  const name=prompt("Название",x.name);if(name===null)return;
  const desc=prompt("Описание",x.desc||"");if(desc===null)return;
  const url=prompt("Ссылка",x.url||"");if(url===null)return;
  adm(()=>api("gifts/"+x.id,"PUT",{name,desc,url},true));
}
async function load(){try{setState(await api("state"))}catch{}}

function showAdmin(){
  $("loginView").hidden=true;$("adminView").hidden=false;$("setTitle").value=state.title;
}
$("adminBtn").onclick=()=>{$("modal").hidden=false;if(pw)api("login","POST",{password:pw}).then(showAdmin).catch(()=>{pw="";sessionStorage.removeItem("pw")})};
$("closeModal").onclick=()=>$("modal").hidden=true;
$("modal").onclick=e=>{if(e.target===$("modal"))$("modal").hidden=true};
$("loginBtn").onclick=async()=>{
  const p=$("pw").value;
  try{await api("login","POST",{password:p});pw=p;sessionStorage.setItem("pw",p);$("pw").value="";$("loginErr").textContent="";showAdmin()}
  catch(e){$("loginErr").textContent=e.status===401?"Неверный пароль":"Ошибка сервера ("+(e.status||"сеть")+"): "+e.message}
};
$("pw").onkeydown=e=>{if(e.key==="Enter")$("loginBtn").click()};
$("logout").onclick=()=>{pw="";sessionStorage.removeItem("pw");$("adminView").hidden=true;$("loginView").hidden=false};
$("addGift").onclick=()=>{
  const name=$("gName").value.trim();if(!name){$("adminMsg").textContent="Введите название";return}
  adm(async()=>{const r=await api("gifts","POST",{name,desc:$("gDesc").value,url:$("gUrl").value},true);$("gName").value=$("gDesc").value=$("gUrl").value="";return r});
};
$("saveSettings").onclick=()=>{
  const np=$("setPw").value;
  adm(async()=>{const r=await api("settings","POST",{title:$("setTitle").value,newPassword:np||undefined},true);
    if(np){pw=np;sessionStorage.setItem("pw",np);$("setPw").value="";$("adminMsg").textContent="Сохранено, пароль изменён"}
    return r});
};

load();setInterval(()=>{if($("modal").hidden)load()},8000);

const cv=$("snow"),cx=cv.getContext("2d");let fl=[];
function rs(){cv.width=innerWidth;cv.height=innerHeight}rs();addEventListener("resize",rs);
for(let i=0;i<110;i++)fl.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*3+1,s:Math.random()*1+.4,d:Math.random()*Math.PI*2});
(function t(){cx.clearRect(0,0,cv.width,cv.height);cx.fillStyle="rgba(255,255,255,.85)";
for(const f of fl){f.y+=f.s;f.d+=.01;f.x+=Math.sin(f.d)*.5;if(f.y>cv.height){f.y=-5;f.x=Math.random()*cv.width}
cx.beginPath();cx.arc(f.x,f.y,f.r,0,7);cx.fill()}requestAnimationFrame(t)})();
