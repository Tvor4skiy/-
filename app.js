const $ = id => document.getElementById(id);
const STATUS = {queue:"Ожидает очереди",work:"В работе",ready:"Готов",outsourced:"На аутсорсинге"};
const PAYMENT = {unpaid:"Не оплачено",cash:"Наличные",transfer:"Перевод",card:"Эквайринг"};
const KEY = "repair-accounting-v1";
let data = loadData();
let editingUsedParts = [];

function loadData(){try{return JSON.parse(localStorage.getItem(KEY))||{orders:[],parts:[]}}catch{return {orders:[],parts:[]}}}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render()}
function money(n){return (Number(n)||0).toLocaleString("ru-RU")+" ₽"}
function today(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}
function orderTotal(o){return Math.max(0,(+o.labor||0)+ (o.usedParts||[]).reduce((a,p)=>a+(+p.price||0)*(+p.qty||0),0)-(+o.discount||0))}
function statusBadge(s){return `<span class="status-pill status-${s}">${STATUS[s]||STATUS.queue}</span>`}
function render(){
  const counts={queue:0,work:0,ready:0,outsourced:0};data.orders.forEach(o=>counts[o.status]=(counts[o.status]||0)+1);
  $("stats").innerHTML=Object.entries(STATUS).map(([k,v])=>`<div class="stat" style="--accent:var(--${k==="queue"?"blue":k==="work"?"yellow":k==="ready"?"green":"purple"})"><div class="stat-num">${counts[k]||0}</div><div class="stat-label">${v}</div></div>`).join("")+`<div class="stat total" style="--accent:var(--blue)"><span class="stat-label">Всего заказов</span><span class="stat-num">${data.orders.length}</span></div>`;
  const q=$("searchOrders").value.toLowerCase(), f=$("statusFilter").value, sort=$("sortOrders").value;
  let orders=data.orders.filter(o=>(f==="all"||o.status===f)&&[o.customer,o.phone,o.model,o.fault,String(o.number)].join(" ").toLowerCase().includes(q));
  orders.sort((a,b)=>sort==="new"?(b.received||"").localeCompare(a.received||""):(a.received||"").localeCompare(b.received||""));
  $("ordersList").innerHTML=orders.map(o=>`<article class="order-card">
    <div class="order-top"><div><div class="order-no">ЗАКАЗ №${o.number}</div><div class="order-model">${esc(o.model)}</div><div class="order-meta">${esc(o.customer)}${o.phone?" · "+esc(o.phone):""}<br>${esc(o.fault)}</div></div>${statusBadge(o.status)}</div>
    <div class="order-bottom"><div class="order-meta">Принят: ${esc(o.received||"—")}<br>${PAYMENT[o.payment]||PAYMENT.unpaid}</div><div class="order-price">${money(orderTotal(o))}</div></div>
    <div class="action-row"><button class="action-btn edit" data-action="edit" data-id="${o.id}">✎ Редактировать</button><button class="action-btn pay" data-action="pay" data-id="${o.id}">₽ Оплата</button><button class="action-btn status" data-action="status" data-id="${o.id}">↻ Статус</button></div>
  </article>`).join("");
  $("emptyOrders").classList.toggle("hidden",orders.length!==0);
  $("stockList").innerHTML=data.parts.map(p=>`<div class="stock-card"><div><div class="stock-name">${esc(p.name)}</div><div class="stock-sub">${esc(p.model||"Без привязки к модели")} · Закупка ${money(p.cost)} · Продажа ${money(p.price)}</div></div><div class="stock-right"><div class="stock-qty">${p.qty} шт.</div><div class="stock-actions"><button class="tiny-btn" data-part-action="edit" data-id="${p.id}">Изменить</button><button class="tiny-btn" data-part-action="delete" data-id="${p.id}">×</button></div></div></div>`).join("");
  $("emptyStock").classList.toggle("hidden",data.parts.length!==0);
  const totalQty=data.parts.reduce((a,p)=>a+(+p.qty||0),0), stockValue=data.parts.reduce((a,p)=>a+(+p.qty||0)*(+p.cost||0),0);
  $("stockSummary").innerHTML=`<div class="order-top"><div><div class="eyebrow">ОСТАТКИ НА СКЛАДЕ</div><div class="order-model">${totalQty} шт.</div></div><div class="stock-right"><div class="eyebrow">ЗАКУПОЧНАЯ СТОИМОСТЬ</div><b>${money(stockValue)}</b></div></div>`;
  const paid=data.orders.filter(o=>o.payment!=="unpaid").reduce((a,o)=>a+orderTotal(o),0), unpaid=data.orders.filter(o=>o.payment==="unpaid").reduce((a,o)=>a+orderTotal(o),0);
  const by={cash:0,transfer:0,card:0};data.orders.filter(o=>o.payment!=="unpaid").forEach(o=>by[o.payment]=(by[o.payment]||0)+orderTotal(o));
  $("financeContent").innerHTML=`<div class="finance-grid"><div class="finance-card"><div class="label">Оплачено всего</div><div class="value" style="color:var(--green)">${money(paid)}</div></div><div class="finance-card"><div class="label">Ожидает оплаты</div><div class="value" style="color:var(--yellow)">${money(unpaid)}</div></div><div class="finance-card"><div class="label">Наличные</div><div class="value">${money(by.cash)}</div></div><div class="finance-card"><div class="label">Перевод</div><div class="value">${money(by.transfer)}</div></div><div class="finance-card"><div class="label">Эквайринг</div><div class="value">${money(by.card)}</div></div><div class="finance-card"><div class="label">Количество заказов</div><div class="value">${data.orders.length}</div></div></div><p class="order-meta" style="margin-top:14px">Суммы рассчитаны по сохранённым заказам. Это учёт выручки, не бухгалтерская прибыль.</p>`;
}
function showView(id){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));document.querySelectorAll(".nav-item").forEach(v=>v.classList.toggle("active",v.dataset.view===id))}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
$("searchOrders").addEventListener("input",render);$("statusFilter").addEventListener("change",render);$("sortOrders").addEventListener("change",render);
$("addOrderBtn").onclick=$("emptyAddBtn").onclick=()=>openOrder();
function openOrder(id=null){
  const o=id?data.orders.find(x=>x.id===id):null;
  $("orderForm").reset();$("orderId").value=o?.id||"";$("orderDialogTitle").textContent=o?"Редактировать заказ":"Новый заказ";$("orderFormEyebrow").textContent=o?`ЗАКАЗ №${o.number}`:"НОВЫЙ РЕМОНТ";
  $("customer").value=o?.customer||"";$("phone").value=o?.phone||"";$("model").value=o?.model||"";$("fault").value=o?.fault||"";$("received").value=o?.received||today();$("orderStatus").value=o?.status||"queue";$("labor").value=o?.labor??0;$("discount").value=o?.discount??0;$("payment").value=o?.payment||"unpaid";$("imei").value=o?.imei||"";$("comment").value=o?.comment||"";
  editingUsedParts=JSON.parse(JSON.stringify(o?.usedParts||[]));renderUsedParts();updateTotal();$("orderDialog").showModal();
}
function renderUsedParts(){
  $("partsPicker").innerHTML=editingUsedParts.map((p,i)=>`<div class="used-part-row"><select data-used="${i}" class="used-select"><option value="">Выберите деталь</option>${data.parts.map(x=>`<option value="${x.id}" ${x.id===p.partId?"selected":""}>${esc(x.name)} (остаток ${x.qty})</option>`).join("")}</select><input data-used-qty="${i}" type="number" min="1" value="${p.qty||1}" aria-label="Количество"><button type="button" class="remove-part" data-remove-used="${i}">×</button></div>`).join("");
  $("partsPicker").querySelectorAll(".used-select").forEach(s=>s.onchange=()=>{const p=data.parts.find(x=>x.id===s.value);const i=+s.dataset.used;editingUsedParts[i]={partId:p?.id||"",name:p?.name||"",price:+p?.price||0,qty:editingUsedParts[i]?.qty||1,cost:+p?.cost||0};updateTotal()});
  $("partsPicker").querySelectorAll("[data-used-qty]").forEach(s=>s.oninput=()=>{editingUsedParts[+s.dataset.used].qty=Math.max(1,+s.value||1);updateTotal()});
  $("partsPicker").querySelectorAll("[data-remove-used]").forEach(b=>b.onclick=()=>{editingUsedParts.splice(+b.dataset.removeUsed,1);renderUsedParts();updateTotal()});
}
$("addUsedPartBtn").onclick=()=>{if(!data.parts.length){toast("Сначала добавьте запчасти на склад");return}editingUsedParts.push({partId:"",qty:1,price:0,cost:0});renderUsedParts()};
["labor","discount"].forEach(id=>$(id).addEventListener("input",updateTotal));
function updateTotal(){$("orderTotal").textContent=money(Math.max(0,(+$("labor").value||0)+editingUsedParts.reduce((a,p)=>a+(+p.price||0)*(+p.qty||0),0)-(+ $("discount").value||0)))}
$("orderForm").onsubmit=e=>{
 e.preventDefault();const id=$("orderId").value, old=data.orders.find(x=>x.id===id);
 const used=editingUsedParts.filter(p=>p.partId&&data.parts.some(x=>x.id===p.partId));
 // Restore previous order's stock usage before applying edited quantities.
 if(old)(old.usedParts||[]).forEach(u=>{const p=data.parts.find(x=>x.id===u.partId);if(p)p.qty+=+u.qty||0});
 for(const u of used){const p=data.parts.find(x=>x.id===u.partId);if(p.qty<u.qty){if(old)(old.usedParts||[]).forEach(v=>{const z=data.parts.find(x=>x.id===v.partId);if(z)z.qty-=+v.qty||0});toast(`Недостаточно на складе: ${p.name}`);return}}
 used.forEach(u=>{const p=data.parts.find(x=>x.id===u.partId);p.qty-=+u.qty||0;u.name=p.name;u.price=+p.price||0;u.cost=+p.cost||0});
 const obj={id:id||crypto.randomUUID(),number:old?.number||Math.max(1000,...data.orders.map(x=>+x.number||0))+1,customer:$("customer").value.trim(),phone:$("phone").value.trim(),model:$("model").value.trim(),fault:$("fault").value.trim(),received:$("received").value,status:$("orderStatus").value,labor:+$("labor").value||0,discount:+$("discount").value||0,payment:$("payment").value,imei:$("imei").value.trim(),comment:$("comment").value.trim(),usedParts:used,updatedAt:new Date().toISOString()};
 if(old)data.orders[data.orders.findIndex(x=>x.id===id)]=obj;else data.orders.unshift(obj);
 $("orderDialog").close();save();toast(old?"Заказ обновлён":"Заказ добавлен");
};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$("ordersList").addEventListener("click",e=>{const b=e.target.closest("[data-action]");if(!b)return;const id=b.dataset.id, o=data.orders.find(x=>x.id===id);if(!o)return;if(b.dataset.action==="edit")openOrder(id);if(b.dataset.action==="pay")openQuick(id,"pay");if(b.dataset.action==="status")openQuick(id,"status");});
function openQuick(id,kind){const o=data.orders.find(x=>x.id===id);$("quickOrderId").value=id;$("quickTitle").textContent=kind==="pay"?"Способ оплаты":"Статус заказа";$("quickBody").innerHTML=kind==="pay"?`<label class="quick-label">Оплата<select id="quickValue" style="margin-top:8px">${Object.entries(PAYMENT).map(([k,v])=>`<option value="${k}" ${o.payment===k?"selected":""}>${v}</option>`).join("")}</select></label>`:`<label class="quick-label">Новый статус<select id="quickValue" style="margin-top:8px">${Object.entries(STATUS).map(([k,v])=>`<option value="${k}" ${o.status===k?"selected":""}>${v}</option>`).join("")}</select></label>`;$("quickForm").dataset.kind=kind;$("quickDialog").showModal()}
$("quickForm").onsubmit=e=>{e.preventDefault();const o=data.orders.find(x=>x.id===$("quickOrderId").value);if(o){if($("quickForm").dataset.kind==="pay")o.payment=$("quickValue").value;else o.status=$("quickValue").value;save();toast("Изменения сохранены")}$("quickDialog").close()};
$("addPartBtn").onclick=()=>openPart();
function openPart(id=null){const p=id?data.parts.find(x=>x.id===id):null;$("partForm").reset();$("partId").value=p?.id||"";$("partDialogTitle").textContent=p?"Изменить деталь":"Новая деталь";$("partName").value=p?.name||"";$("partModel").value=p?.model||"";$("partQty").value=p?.qty??1;$("partCost").value=p?.cost??0;$("partPrice").value=p?.price??0;$("partDialog").showModal()}
$("partForm").onsubmit=e=>{e.preventDefault();const id=$("partId").value,obj={id:id||crypto.randomUUID(),name:$("partName").value.trim(),model:$("partModel").value.trim(),qty:+$("partQty").value,cost:+$("partCost").value||0,price:+$("partPrice").value||0};const i=data.parts.findIndex(p=>p.id===id);if(i>=0)data.parts[i]=obj;else data.parts.push(obj);$("partDialog").close();save();toast("Склад обновлён")};
$("stockList").addEventListener("click",e=>{const b=e.target.closest("[data-part-action]");if(!b)return;const id=b.dataset.id;if(b.dataset.partAction==="edit")openPart(id);else if(confirm("Удалить эту деталь со склада?")){if(data.orders.some(o=>(o.usedParts||[]).some(p=>p.partId===id))){toast("Деталь есть в истории заказов — удаление недоступно");return}data.parts=data.parts.filter(p=>p.id!==id);save();toast("Деталь удалена")}});
$("settingsBtn").onclick=()=>alert("Данные сохраняются локально в браузере этого iPhone. Сделайте резервную копию через экспорт данных, прежде чем очищать данные Safari. При публикации на GitHub Pages приложение доступно по ссылке, но данные между устройствами не синхронизируются.");
$("detailDialog").addEventListener("click",e=>{if(e.target=== $("detailDialog"))$("detailDialog").close()});
render();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
