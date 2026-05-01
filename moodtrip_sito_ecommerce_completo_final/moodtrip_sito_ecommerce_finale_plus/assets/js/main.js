
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const store={get(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
const state={
  mood:store.get("mt_mood","stressato"),
  saved:store.get("mt_saved",[]),
  cart:store.get("mt_cart",[]),
  orders:store.get("mt_orders",[]),
  diary:store.get("mt_diary",[]),
  reviews:store.get("mt_reviews",MT.reviews),
  partner:store.get("mt_partner",[]),
  profile:store.get("mt_profile",{name:"",email:"",phone:"",city:"Milano",notifications:true}),
  consents:store.get("mt_consents",{history:true,personalization:true,marketing:false,sponsored:true,reducedMotion:false}),
  membership:store.get("mt_membership",{plan:"base",active:true}),
  current:null,
  discount:store.get("mt_discount",null)
};
function persist(){store.set("mt_mood",state.mood);store.set("mt_saved",state.saved);store.set("mt_cart",state.cart);store.set("mt_orders",state.orders);store.set("mt_diary",state.diary);store.set("mt_reviews",state.reviews);store.set("mt_partner",state.partner);store.set("mt_profile",state.profile);store.set("mt_consents",state.consents);store.set("mt_membership",state.membership);store.set("mt_discount",state.discount)}
function toast(m){const t=$("#toast");if(!t)return;t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2300)}
function moods(){return Object.keys(MT.moods)} function allExp(){return [...MT.experiences,...state.partner.map((x,i)=>({...x,id:1000+i,partnerCreated:true}))]} function expById(id){return allExp().find(x=>Number(x.id)===Number(id))}
function money(v){return "€"+Number(v||0).toFixed(2).replace(".",",")} function budgetSymbol(item){return item.price<20?"€":item.price<55?"€€":"€€€"}
function activeNav(){const p=location.pathname.split("/").pop()||"index.html";$$(".nav-links a").forEach(a=>{if(a.getAttribute("href")===p)a.classList.add("active")})}
function bindNav(){const b=$("#mobileToggle"),l=$("#navLinks");if(b&&l)b.addEventListener("click",()=>l.classList.toggle("show"))}
function updateCartBadge(){const el=$("#cartCount");if(el)el.textContent=state.cart.reduce((a,b)=>a+Number(b.qty||1),0)}
function renderHero(){const t=MT.moods[state.mood];const p=$("#heroPhone");if(p)p.style.background=t.bg; if($("#heroMood"))$("#heroMood").textContent=`${t.emoji} ${t.label}`; if($("#heroHeadline"))$("#heroHeadline").textContent=t.headline; if($("#heroText"))$("#heroText").textContent=t.text}
function moodButtons(id,cb){const el=document.getElementById(id);if(!el)return;el.innerHTML=moods().map(m=>`<button class="pill ${m===state.mood?'active':''}" type="button" data-mood="${m}">${MT.moods[m].emoji} ${MT.moods[m].label}</button>`).join("");$$("[data-mood]",el).forEach(b=>b.addEventListener("click",()=>{state.mood=b.dataset.mood;persist();moodButtons(id,cb);renderHero();if(cb)cb()}))}
function stars(n){n=Number(n||0);return "★★★★★".slice(0,n)+"☆☆☆☆☆".slice(0,5-n)}
function ratingFor(id){let r=state.reviews.filter(x=>Number(x.experienceId)===Number(id));return r.length?r.reduce((a,b)=>a+b.rating,0)/r.length:4.6}
function reviewCount(id){return state.reviews.filter(x=>Number(x.experienceId)===Number(id)).length}
function getParam(name){return new URLSearchParams(location.search).get(name)}
function score(item,f){let s=0,txt=`${item.title} ${item.type} ${item.story} ${item.why} ${item.tags.join(" ")} ${item.zone} ${item.category} ${item.city} ${item.place} ${item.district}`.toLowerCase();if(item.mood===f.mood)s+=56;if(item.time<=f.time)s+=8;if(item.price<=f.maxPrice)s+=8;if(item.distance<=f.distance)s+=8;if(item.energy===f.energy)s+=7;if(item.scenario===f.scenario)s+=7;if(f.city==="tutte"||item.city.toLowerCase()===f.city)s+=5;if(f.category==="tutte"||item.category===f.category)s+=5;if(f.district==="tutte"||item.district.toLowerCase().includes(f.district))s+=4;let c=f.company.toLowerCase();if(item.group.toLowerCase().includes(c)||["solo o amici","solo o coppia","community","piccolo gruppo"].includes(item.group.toLowerCase()))s+=5;if(f.query&&txt.includes(f.query))s+=18;if(f.query&&!txt.includes(f.query))s-=18;return s}
function filters(){const g=id=>document.getElementById(id);return{mood:state.mood,time:Number(g("time")?.value||180),maxPrice:Number(g("budget")?.value||120),distance:Number(g("distance")?.value||10),company:g("company")?.value||"Solo",energy:g("energy")?.value||"media",scenario:g("scenario")?.value||"immediata",city:(g("city")?.value||"tutte").toLowerCase(),district:(g("district")?.value||"tutte").toLowerCase(),category:g("category")?.value||"tutte",query:(g("query")?.value||"").trim().toLowerCase()}}
function recommend(f){let universe=allExp().filter(x=>state.consents.sponsored || !x.sponsored);let arr=universe.map(x=>({...x,score:score(x,f)})).filter(x=>x.score>=48).sort((a,b)=>b.score-a.score);if(arr.length) return arr; arr=universe.map(x=>({...x,score:score(x,{...f,city:"tutte",district:"tutte",category:"tutte"})})).filter(x=>x.mood===f.mood || x.zone).sort((a,b)=>b.score-a.score); return arr.length?arr:universe;}
function saved(id){return state.saved.some(x=>Number(x.id)===Number(id))}

function googleMapSrc(item, zoom=15){
  const coords = String(item.coords||"45.464,9.190").split(",").map(v=>Number(v.trim()));
  const lat = Number.isFinite(coords[0]) ? coords[0] : 45.464;
  const lon = Number.isFinite(coords[1]) ? coords[1] : 9.190;
  return `https://www.google.com/maps?q=${lat},${lon}&z=${zoom}&output=embed`;
}

function mapHTML(item,small=true){
  const cls = small ? "real-map" : "real-map big-real-map";
  return `<iframe class="${cls}" title="Mappa Google di ${item.place}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${googleMapSrc(item, small ? 15 : 14)}"></iframe><p class="media-note">Mappa Google incorporata · ${item.place}, ${item.city}</p>`;
}

const mediaPools = {
  wellness:["https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=80","https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80"],
  food:["https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80","https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80"],
  cultura:["https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1200&q=80","https://images.unsplash.com/photo-1564399579883-451a5d44ec08?auto=format&fit=crop&w=1200&q=80"],
  musica:["https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80","https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80"],
  outdoor:["https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80","https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1200&q=80"],
  workshop:["https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=1200&q=80","https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1200&q=80"],
  default:["https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80","https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80"]
};
function mediaFor(item){
  return mediaPools[item.category] || mediaPools.default;
}


const mediaAssets = {
  wellness:{
    images:[
      "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=1200&q=80"
    ],
    videos:[
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      "https://media.w3.org/2010/05/video/movie_300.mp4"
    ]
  },
  food:{
    images:[
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80"
    ],
    videos:[
      "https://media.w3.org/2010/05/sintel/trailer.mp4",
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
    ]
  },
  cultura:{
    images:[
      "https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1564399579883-451a5d44ec08?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=1200&q=80"
    ],
    videos:[
      "https://media.w3.org/2010/05/sintel/trailer.mp4",
      "https://media.w3.org/2010/05/video/movie_300.mp4"
    ]
  },
  musica:{
    images:[
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1507874457470-272b3c8d8ee2?auto=format&fit=crop&w=1200&q=80"
    ],
    videos:[
      "https://media.w3.org/2010/05/sintel/trailer.mp4",
      "https://media.w3.org/2010/05/video/movie_300.mp4"
    ]
  },
  outdoor:{
    images:[
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1521335629791-ce4aec67dd53?auto=format&fit=crop&w=1200&q=80"
    ],
    videos:[
      "https://media.w3.org/2010/05/video/movie_300.mp4",
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
    ]
  },
  workshop:{
    images:[
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1515378791036-0648a814c963?auto=format&fit=crop&w=1200&q=80"
    ],
    videos:[
      "https://media.w3.org/2010/05/video/movie_300.mp4",
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
    ]
  },
  community:{
    images:[
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1200&q=80"
    ],
    videos:[
      "https://media.w3.org/2010/05/sintel/trailer.mp4",
      "https://media.w3.org/2010/05/video/movie_300.mp4"
    ]
  },
  romantica:{
    images:[
      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=1200&q=80"
    ],
    videos:[
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      "https://media.w3.org/2010/05/video/movie_300.mp4"
    ]
  },
  evento:{
    images:[
      "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1200&q=80"
    ],
    videos:[
      "https://media.w3.org/2010/05/sintel/trailer.mp4",
      "https://media.w3.org/2010/05/video/movie_300.mp4"
    ]
  },
  default:{
    images:[
      "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1200&q=80"
    ],
    videos:[
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
      "https://media.w3.org/2010/05/video/movie_300.mp4"
    ]
  }
};
function mediaBucket(item){
  return mediaAssets[item.category] || mediaAssets.default;
}
function mediaImage(item, variant=0){
  const pool = mediaBucket(item).images;
  return pool[(Number(item.id)+variant) % pool.length];
}
function mediaVideo(item, variant=0){
  const pool = mediaBucket(item).videos;
  return pool[(Number(item.id)+variant) % pool.length];
}

function visualHTML(item,label="") {
  const image = mediaImage(item, 0);
  const video = mediaVideo(item, 0);
  const useVideo = /video|immersiv|trailer|clip/i.test(label || "");
  if(useVideo){
    return `<div class="visual" role="group" aria-label="Video immersivo per ${item.title}"><video autoplay muted loop playsinline poster="${image}"><source src="${video}" type="video/mp4"></video><span>${label||"Video immersivo"}</span></div>`;
  }
  return `<div class="visual" role="img" aria-label="Gallery fotografica per ${item.title}"><img src="${image}" alt="Atmosfera di ${item.title}" loading="lazy"><span>${label||item.media}</span></div>`;
}
function card(item){const m=MT.moods[item.mood];return `<article class="experience-card glass">
  <div class="exp-top" style="background:linear-gradient(135deg,${m.dark},#0f172a)">
    <div class="tag-row"><span class="tag">${m.emoji} ${m.label}</span><span class="tag">${MT.scenarios[item.scenario]}</span>${item.premium?'<span class="tag green">Premium</span>':''}${item.sponsored?'<span class="tag gold">Partner dichiarato</span>':''}</div>
    <div><h3>${item.icon} ${item.title}</h3><p>${item.story}</p></div>
  </div>
  <div class="exp-body grid">
    <div class="fact-row"><span class="fact">⏱ ${item.time>=1440?'weekend':item.time+' min'}</span><span class="fact">💶 ${money(item.price)}</span><span class="fact">📍 ${item.distance} km</span><span class="fact">⭐ ${ratingFor(item.id).toFixed(1)}</span></div>
    <div class="place-box"><b>${item.place}</b><span class="small muted">${item.address}</span>${mapHTML(item,true)}</div>
    <div class="why"><b>Perché è adatta</b><br>${item.why}<br><span class="small muted">${item.availability.length} date disponibili · max ${item.capacity} partecipanti</span></div>
    <div class="tag-row">${item.tags.map(t=>`<span class="tag">#${t}</span>`).join("")}</div>
    <div class="actions">
      <a class="btn" href="experience.html?id=${item.id}">Dettagli</a>
      <button class="btn secondary" type="button" data-save="${item.id}">${saved(item.id)?"Salvata":"Salva"}</button>
      <button class="btn good" type="button" data-add="${item.id}">Prenota</button>
    </div>
  </div>
</article>`}
function bindCards(root=document){$$("[data-save]",root).forEach(b=>b.addEventListener("click",()=>toggleSave(b.dataset.save)));$$("[data-add]",root).forEach(b=>b.addEventListener("click",()=>quickAddToCart(b.dataset.add)))}
function toggleSave(id){const item=expById(id);if(!item)return;if(saved(id)){state.saved=state.saved.filter(x=>Number(x.id)!==Number(id));toast("Esperienza rimossa dai preferiti")}else{state.saved=[{...item,savedAt:new Date().toISOString()},...state.saved].slice(0,60);toast("Esperienza aggiunta ai preferiti")}persist();refresh()}
function defaultCartItem(item){return {cartId:"C"+Date.now()+Math.random().toString(36).slice(2,5),experienceId:item.id,date:item.availability[0],slot:item.slots[0],qty:1,addedAt:new Date().toISOString()}}
function quickAddToCart(id){const item=expById(id);if(!item)return;state.cart=[defaultCartItem(item),...state.cart].slice(0,30);if(state.consents.history)state.diary=[{mood:item.mood,note:`Aggiunta al carrello: ${item.title}`,date:new Date().toISOString()},...state.diary].slice(0,100);persist();updateCartBadge();toast("Aggiunta al carrello");}
function addDetailToCart(){const item=state.current;if(!item)return;const date=$("#detailDate")?.value||item.availability[0],slot=$("#detailSlot")?.value||item.slots[0],qty=Number($("#detailQty")?.value||1);state.cart=[{cartId:"C"+Date.now()+Math.random().toString(36).slice(2,5),experienceId:item.id,date,slot,qty,addedAt:new Date().toISOString()},...state.cart].slice(0,30);persist();updateCartBadge();toast("Esperienza aggiunta al carrello")}
function renderApp(){const res=$("#recommendationResults");if(!res)return;let f=filters(),list=recommend(f).slice(0,10);$("#resultCount").textContent=`${list.length} proposte pronte, ordinate per mood, luogo, tempo e atmosfera.`;res.innerHTML=list.map(card).join("");bindCards(res);renderHero();if($("#heroTime"))$("#heroTime").textContent=f.time>=1440?"weekend":f.time+" min";if($("#heroBudget"))$("#heroBudget").textContent=f.maxPrice>=120?"libero":money(f.maxPrice);if($("#heroDistance"))$("#heroDistance").textContent=f.distance+" km"}
function setupApp(){if(!$("#recommendationResults"))return;moodButtons("moodButtons",renderApp);["time","budget","distance","company","energy","scenario","city","district","category","query"].forEach(id=>{let e=$("#"+id);if(e)e.addEventListener(id==="query"||id==="district"?"input":"change",renderApp)});renderApp()}

function renderCatalog(){
  const target=$("#catalogResults");
  if(!target)return;
  let q=($("#catalogQuery")?.value||"").toLowerCase(),
      m=$("#catalogMood")?.value||"tutti",
      cat=$("#catalogCategory")?.value||"tutte",
      city=($("#catalogCity")?.value||"tutte").toLowerCase(),
      sort=$("#catalogSort")?.value||"recommended",
      premium=$("#catalogPremium")?.value||"tutte",
      spon=$("#catalogSponsored")?.value||"tutte",
      avail=$("#catalogAvailability")?.value||"tutte";

  const universe = allExp().filter(x=>{
    if(!state.consents.sponsored && x.sponsored) return false;
    return true;
  });

  const exact = universe.filter(x=>{
    let blob=`${x.title} ${x.type} ${x.city} ${x.district} ${x.place} ${x.address} ${x.tags.join(" ")} ${x.story}`.toLowerCase();
    return (!q || blob.includes(q)) &&
           (m==="tutti" || x.mood===m) &&
           (cat==="tutte" || x.category===cat) &&
           (city==="tutte" || x.city.toLowerCase()===city) &&
           (premium==="tutte" || (premium==="premium" ? x.premium : !x.premium)) &&
           (spon==="tutte" || (spon==="sponsored" ? x.sponsored : !x.sponsored)) &&
           (avail==="tutte" || x.availability?.length);
  });

  let list = exact;

  // Smart fallback: if exact results are empty, gradually relax the least important filters.
  if(!list.length){
    list = universe.filter(x=>{
      let blob=`${x.title} ${x.type} ${x.city} ${x.district} ${x.place} ${x.address} ${x.tags.join(" ")} ${x.story}`.toLowerCase();
      return (!q || blob.includes(q)) &&
             (m==="tutti" || x.mood===m) &&
             (cat==="tutte" || x.category===cat);
    });
  }
  if(!list.length){
    list = universe.filter(x=>{
      let blob=`${x.title} ${x.type} ${x.city} ${x.district} ${x.place} ${x.address} ${x.tags.join(" ")} ${x.story}`.toLowerCase();
      return (!q || blob.includes(q)) &&
             (m==="tutti" || x.mood===m || x.zone.toLowerCase().includes(m));
    });
  }
  if(!list.length){
    list = universe.filter(x=>{
      let blob=`${x.title} ${x.type} ${x.city} ${x.district} ${x.place} ${x.address} ${x.tags.join(" ")} ${x.story}`.toLowerCase();
      return (!q || blob.includes(q));
    });
  }
  if(!list.length){
    list = universe.slice();
  }

  if(sort==="price_low") list.sort((a,b)=>a.price-b.price);
  if(sort==="price_high") list.sort((a,b)=>b.price-a.price);
  if(sort==="time") list.sort((a,b)=>a.time-b.time);
  if(sort==="rating") list.sort((a,b)=>ratingFor(b.id)-ratingFor(a.id));
  if(sort==="distance") list.sort((a,b)=>a.distance-b.distance);
  if(sort==="recommended") list.sort((a,b)=>((a.mood===state.mood)?1:0)-((b.mood===state.mood)?1:0)).reverse();

  const exactCount = exact.length;
  const note = exactCount
    ? `${list.length} esperienze trovate con i filtri selezionati.`
    : `Nessun risultato esatto con questa combinazione: ecco proposte vicine e coerenti per non lasciarti senza opzioni.`;
  $("#catalogCount").textContent = note;

  target.innerHTML = list.map(card).join("");
  bindCards(target);

  const catalogMap=$("#catalogMainMap");
  const catalogPlaces=$("#catalogMapPlaces");
  if(catalogMap && list.length){
    catalogMap.src=googleMapSrc(list[0], 12);
    catalogMap.title=`Mappa Google delle esperienze a ${list[0].city}`;
  }
  if(catalogPlaces){
    catalogPlaces.innerHTML=list.length ? list.slice(0,12).map(x=>`
      <a class="map-place-link" href="experience.html?id=${x.id}">
        <span>${x.icon}</span>
        <strong>${x.place}</strong>
        <small>${x.title} · ${x.city}, ${x.district}</small>
      </a>`).join("") : `<div class="empty">Nessun luogo trovato.</div>`;
  }
}
function setupCatalog(){if(!$("#catalogResults"))return;$("#catalogMood").innerHTML=`<option value="tutti">Tutti i mood</option>`+moods().map(m=>`<option value="${m}">${MT.moods[m].emoji} ${MT.moods[m].label}</option>`).join("");["catalogQuery","catalogMood","catalogCategory","catalogCity","catalogSort","catalogPremium","catalogSponsored","catalogAvailability"].forEach(id=>{let e=$("#"+id);if(e)e.addEventListener(id==="catalogQuery"?"input":"change",renderCatalog)});renderCatalog()}
function renderDetail(){const target=$("#experienceDetail");if(!target)return;const item=expById(getParam("id")||1);state.current=item;if(!item){target.innerHTML=`<div class="empty">Esperienza non trovata.</div>`;return}const m=MT.moods[item.mood];document.title=`MoodTrip — ${item.title}`;target.innerHTML=`<section class="container hero"><div><span class="eyebrow">${m.emoji} ${m.label} · ${item.city}, ${item.district}</span><h1>${item.title}</h1><p class="lead">${item.story}</p><div class="actions"><button class="btn good" id="addDetailCart" type="button">Prenota ora</button><button class="btn secondary" type="button" data-save="${item.id}">${saved(item.id)?"Nei preferiti":"Aggiungi ai preferiti"}</button><a class="btn ghost" href="esperienze.html">Torna al catalogo</a></div></div><aside class="phone-shell" style="background:${m.bg}"><div class="phone-inner"><h2>${item.icon} ${item.type}</h2><div class="metric-row"><div class="metric"><b>${money(item.price)}</b><br><span class="muted small">a persona</span></div><div class="metric"><b>${item.capacity}</b><br><span class="muted small">posti max</span></div><div class="metric"><b>${ratingFor(item.id).toFixed(1)}</b><br><span class="muted small">${reviewCount(item.id)} recensioni</span></div></div><div class="why" style="margin-top:14px">${item.why}</div></div></aside></section>
<section class="container section"><div class="gallery"><div>${visualHTML(item,"Gallery immersiva")}</div><div class="stack">${visualHTML(item,"Video breve")}${visualHTML(item,"Atmosfera")}</div></div></section>
<section class="container section"><div class="split"><div class="glass card"><h2>Luogo e mappa</h2><p class="lead">${item.place}</p><p class="muted">${item.address}<br>Coordinate indicative: ${item.coords}</p>${mapHTML(item,false)}</div><div class="glass card"><h2>Prenota</h2><div class="field"><label for="detailDate">Data</label><select id="detailDate">${item.availability.map(d=>`<option>${d}</option>`).join("")}</select></div><div class="field"><label for="detailSlot">Fascia oraria</label><select id="detailSlot">${item.slots.map(s=>`<option>${s}</option>`).join("")}</select></div><div class="field"><label for="detailQty">Partecipanti</label><input id="detailQty" type="number" min="1" max="${item.capacity}" value="1"></div><button class="btn good full" id="addDetailCart2" type="button">Aggiungi al carrello</button><p class="small muted" style="margin-top:12px">Disponibilità soggetta a conferma. Nessun pagamento reale viene eseguito.</p></div></div></section>
<section class="container section"><div class="grid grid-3"><div class="glass card"><h3>Cosa è incluso</h3><ul>${item.included.map(x=>`<li>${x}</li>`).join("")}</ul></div><div class="glass card"><h3>Cosa portare</h3><ul>${item.bring.map(x=>`<li>${x}</li>`).join("")}</ul></div><div class="glass card"><h3>Cancellazione</h3><p class="muted">${item.policy}</p></div></div></section>
<section class="container section"><div class="glass card"><h2>Recensioni e commenti</h2><div class="grid grid-2">${reviewsFor(item.id).map(reviewHTML).join("") || '<div class="empty">Ancora nessuna recensione per questa esperienza.</div>'}</div></div></section>
<section class="container section"><div class="glass card"><h2>Esperienze simili</h2><div class="results">${allExp().filter(x=>x.id!==item.id && (x.mood===item.mood || x.zone===item.zone)).slice(0,4).map(card).join("")}</div></div></section>`;bindCards(target);$("#addDetailCart")?.addEventListener("click",addDetailToCart);$("#addDetailCart2")?.addEventListener("click",addDetailToCart)}

function galleryHTML(item){
  const img1 = mediaImage(item, 0);
  const img2 = mediaImage(item, 1);
  const img3 = mediaImage(item, 2);
  const video = mediaVideo(item, 0);
  return `<div class="gallery">
    <div class="visual" role="img" aria-label="Foto principale di ${item.title}"><img src="${img1}" alt="Foto principale di ${item.title}" loading="lazy"><span>Gallery principale</span></div>
    <div class="stack">
      <div class="visual" role="group" aria-label="Video immersivo di ${item.title}"><video autoplay muted loop playsinline poster="${img2}"><source src="${video}" type="video/mp4"></video><span>Video immersivo</span></div>
      <div class="visual" role="img" aria-label="Seconda immagine di ${item.title}"><img src="${img2}" alt="Dettaglio atmosfera di ${item.title}" loading="lazy"><span>Atmosfera</span></div>
      <div class="visual" role="img" aria-label="Terza immagine di ${item.title}"><img src="${img3}" alt="Contesto di ${item.title}" loading="lazy"><span>Dettagli del luogo</span></div>
    </div>
  </div>`;
}

function reviewsFor(id){return state.reviews.filter(r=>Number(r.experienceId)===Number(id))}
function reviewHTML(r){const e=expById(r.experienceId);return `<article class="review-card"><div class="list-item"><span><b>${r.name}</b><br><span class="small muted">${r.badge||"Cliente MoodTrip"} · ${e?e.title:"Esperienza"}</span></span><span class="stars">${stars(r.rating)}</span></div><p>${r.text}</p>${(r.comments||[]).map(c=>`<div class="comment">💬 ${c}</div>`).join("")}</article>`}
function cartTotals(){let subtotal=state.cart.reduce((sum,c)=>{let e=expById(c.experienceId);return sum+(e?e.price*Number(c.qty||1):0)},0);let fees=subtotal?Math.max(2,subtotal*.04):0;let discount=0;if(state.discount){let d=MT.discounts[state.discount];if(d)discount=d.type==="percent"?subtotal*d.value/100:d.value}let total=Math.max(0,subtotal+fees-discount);return{subtotal,fees,discount,total}}
function renderCart(){const t=$("#cartItems");if(!t)return;t.innerHTML=state.cart.length?state.cart.map(c=>{let e=expById(c.experienceId);if(!e)return"";return `<div class="cart-row"><div><b>${e.icon} ${e.title}</b><br><span class="small muted">${e.place} · ${c.date} · ${c.slot}</span><div class="tag-row" style="margin-top:8px"><span class="tag">${money(e.price)} cad.</span><span class="tag">${c.qty} partecipanti</span></div></div><div class="actions"><button class="btn secondary" data-minus="${c.cartId}" type="button">−</button><button class="btn secondary" data-plus="${c.cartId}" type="button">+</button><button class="btn danger" data-remove="${c.cartId}" type="button">Rimuovi</button></div></div>`}).join(""):`<div class="empty">Il carrello è vuoto. Esplora il catalogo e aggiungi un’esperienza.</div>`;$$("[data-remove]",t).forEach(b=>b.addEventListener("click",()=>{state.cart=state.cart.filter(c=>c.cartId!==b.dataset.remove);persist();renderCart();updateCartBadge()}));$$("[data-plus]",t).forEach(b=>b.addEventListener("click",()=>{let c=state.cart.find(x=>x.cartId===b.dataset.plus);if(c)c.qty=Number(c.qty||1)+1;persist();renderCart();updateCartBadge()}));$$("[data-minus]",t).forEach(b=>b.addEventListener("click",()=>{let c=state.cart.find(x=>x.cartId===b.dataset.minus);if(c)c.qty=Math.max(1,Number(c.qty||1)-1);persist();renderCart();updateCartBadge()}));renderTotals("cartTotals")}
function renderTotals(id){const t=$("#"+id);if(!t)return;let x=cartTotals();t.innerHTML=`<div class="totals"><div class="total-line"><span>Subtotale</span><b>${money(x.subtotal)}</b></div><div class="total-line"><span>Commissioni servizio</span><b>${money(x.fees)}</b></div><div class="total-line"><span>Sconto</span><b>− ${money(x.discount)}</b></div><div class="total-line strong"><span>Totale</span><b>${money(x.total)}</b></div></div>`}
function setupCart(){if(!$("#cartItems"))return;$("#applyDiscount")?.addEventListener("click",()=>{let code=($("#discountCode").value||"").trim().toUpperCase();if(MT.discounts[code]){state.discount=code;persist();toast(MT.discounts[code].label+" applicato")}else{state.discount=null;persist();toast("Codice non valido")}renderCart()});renderCart()}
function renderCheckout(){if(!$("#checkoutSummary"))return;if(!state.cart.length){$("#checkoutSummary").innerHTML=`<div class="empty">Il carrello è vuoto.</div>`;return}$("#checkoutSummary").innerHTML=state.cart.map(c=>{let e=expById(c.experienceId);return e?`<div class="list-item"><span><b>${e.title}</b><br><span class="small muted">${c.date} · ${c.slot} · ${c.qty} partecipanti</span></span><b>${money(e.price*c.qty)}</b></div>`:""}).join("");renderTotals("checkoutTotals");$("#checkoutName").value=state.profile.name||"";$("#checkoutEmail").value=state.profile.email||"";$("#checkoutPhone").value=state.profile.phone||""}
function setupCheckout(){if(!$("#checkoutForm"))return;renderCheckout();$("#checkoutForm").addEventListener("submit",e=>{e.preventDefault();if(!$("#acceptPrivacy").checked||!$("#acceptTerms").checked){toast("Accetta privacy e termini per continuare");return}if(!state.cart.length){toast("Il carrello è vuoto");return}let totals=cartTotals();let order={code:"MT-"+Date.now().toString(36).toUpperCase(),createdAt:new Date().toISOString(),items:state.cart,totals,customer:{name:$("#checkoutName").value,email:$("#checkoutEmail").value,phone:$("#checkoutPhone").value},payment:$("#paymentMethod").value,discount:state.discount};state.orders=[order,...state.orders].slice(0,50);state.profile={...state.profile,name:order.customer.name,email:order.customer.email,phone:order.customer.phone};if(state.consents.history)state.diary=[{mood:state.mood,note:`Ordine confermato: ${order.code}`,date:new Date().toISOString()},...state.diary].slice(0,100);state.cart=[];state.discount=null;persist();location.href=`confirmation.html?code=${order.code}`})}
function renderConfirmation(){const t=$("#confirmationBox");if(!t)return;let code=getParam("code"),order=state.orders.find(o=>o.code===code)||state.orders[0];if(!order){t.innerHTML=`<div class="empty">Nessun ordine trovato.</div>`;return}t.innerHTML=`<h1>Prenotazione confermata</h1><p class="lead">Codice ${order.code}</p><div class="grid">${order.items.map(c=>{let e=expById(c.experienceId);return e?`<div class="list-item"><span><b>${e.icon} ${e.title}</b><br><span class="small muted">${c.date} · ${c.slot} · ${c.qty} partecipanti</span></span><span class="tag green">Confermata</span></div>`:""}).join("")}</div><div class="why" style="margin-top:18px">Totale: <b>${money(order.totals.total)}</b> · Metodo: ${order.payment}</div><div class="actions" style="margin-top:18px"><a class="btn" href="account.html">Vai all’area utente</a><a class="btn secondary" href="esperienze.html">Scopri altro</a></div>`}
function renderMap(){
  const t=$("#mapZones");
  if(!t)return;
  let sel=$("#zoneFilter")?.value||"tutte";
  t.innerHTML=MT.zones.map(z=>{
    let c=allExp().filter(x=>x.zone===z.name).length;
    let active=sel==="tutte"||sel===z.name;
    return `<button type="button" class="zone-card ${active?'active':''}" data-zone="${z.name}"><div><b>${z.icon} ${z.name}</b><p>${z.description}</p></div><span class="tag">${c} luoghi</span></button>`;
  }).join("");
  $$("[data-zone]",t).forEach(b=>b.addEventListener("click",()=>{$("#zoneFilter").value=b.dataset.zone;renderMap()}));
  let list=allExp().filter(x=>sel==="tutte"||x.zone===sel);
  const mainMap=$("#moodMainMap");
  if(mainMap && list.length){
    mainMap.src=googleMapSrc(list[0], 13);
    mainMap.title=`Mappa Google di ${list[0].city}, ${list[0].district}`;
  }
  let pins=$("#mapPins");
  if(pins){
    pins.innerHTML=list.slice(0,12).map(x=>`
      <a class="map-place-link" href="experience.html?id=${x.id}">
        <span>${x.icon}</span>
        <strong>${x.place}</strong>
        <small>${x.city}, ${x.district}</small>
      </a>`).join("");
  }
  let res=$("#zoneExperienceResults");
  if(res){res.innerHTML=list.slice(0,8).map(card).join("");bindCards(res)}
}
function setupMap(){if(!$("#mapZones"))return;$("#zoneFilter").innerHTML=`<option value="tutte">Tutte le atmosfere</option>`+MT.zones.map(z=>`<option>${z.name}</option>`).join("");$("#zoneFilter").addEventListener("change",renderMap);$("#geoButton")?.addEventListener("click",()=>{if(navigator.geolocation){navigator.geolocation.getCurrentPosition(p=>toast(`Area aggiornata: ${p.coords.latitude.toFixed(3)}, ${p.coords.longitude.toFixed(3)}`),()=>toast("Posizione non concessa: restano visibili tutti i luoghi"))}else toast("Geolocalizzazione non disponibile")});renderMap()}
function renderDiary(){const bars=$("#diaryBars");if(!bars)return;let counts=Object.fromEntries(moods().map(m=>[m,0])),cats={};let base=state.consents.history?[...state.saved,...state.orders.flatMap(o=>o.items.map(c=>expById(c.experienceId))).filter(Boolean),...state.diary]:[];base.forEach(x=>{if(x.mood&&counts[x.mood]!=null)counts[x.mood]++;if(x.category)cats[x.category]=(cats[x.category]||0)+1});bars.innerHTML=moods().map(m=>{let c=counts[m],w=c?Math.min(100,14+c*16):5;return`<div><div class="bar-meta"><b>${MT.moods[m].emoji} ${MT.moods[m].label}</b><span>${c} attività</span></div><div class="bar"><span style="width:${w}%"></span></div></div>`}).join("");let cat=$("#categoryStats");if(cat)cat.innerHTML=Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>`<div class="list-item"><span>${k}</span><b>${v}</b></div>`).join("")||`<div class="empty">Le categorie appariranno con l’uso.</div>`;let timeline=$("#diaryTimeline");if(timeline){let items=[...state.diary.map(x=>({...x,type:"Nota"})),...state.orders.map(o=>({mood:state.mood,note:`Ordine ${o.code}`,date:o.createdAt,type:"Ordine"})),...state.saved.map(x=>({mood:x.mood,note:`Salvata: ${x.title}`,date:x.savedAt,type:"Preferito"}))].slice(0,28);timeline.innerHTML=items.length?items.map(i=>`<div class="list-item"><span><b>${MT.moods[i.mood]?.emoji||"✨"} ${i.note}</b><br><span class="small muted">${i.date?new Date(i.date).toLocaleString("it-IT"):""}</span></span><span class="tag">${i.type}</span></div>`).join(""):`<div class="empty">Il diario si riempie quando salvi, prenoti o aggiungi una nota.</div>`}}
function setupDiary(){if(!$("#diaryBars"))return;moodButtons("diaryMoodButtons",()=>{});$("#diaryForm")?.addEventListener("submit",e=>{e.preventDefault();let note=$("#diaryNote").value.trim();if(!note)return;state.diary=[{mood:state.mood,note,date:new Date().toISOString()},...state.diary].slice(0,100);$("#diaryNote").value="";persist();toast("Nota aggiunta");renderDiary()});$("#clearDiary")?.addEventListener("click",()=>{state.saved=[];state.orders=[];state.diary=[];persist();toast("Cronologia eliminata");renderDiary();renderAccount()});$("#exportDiary")?.addEventListener("click",()=>download("moodtrip-dati.json",JSON.stringify({saved:state.saved,orders:state.orders,diary:state.diary},null,2)));renderDiary()}
function renderReviews(){let t=$("#reviewList");if(!t)return;let filter=$("#reviewFilter")?.value||"tutti", exp=$("#reviewExperienceFilter")?.value||"tutti";let list=state.reviews.filter(r=>(filter==="tutti"||r.mood===filter)&&(exp==="tutti"||String(r.experienceId)===String(exp)));$("#reviewCount").textContent=`${list.length} recensioni e racconti dalla community.`;t.innerHTML=list.map(r=>{let e=expById(r.experienceId);return`<article class="review-card"><div class="list-item"><span><b>${r.name}</b><br><span class="small muted">${r.badge||"Cliente"} · ${MT.moods[r.mood]?.emoji} ${MT.moods[r.mood]?.label} · ${e?e.title:"Esperienza"}</span></span><span class="stars">${stars(r.rating)}</span></div><p class="lead" style="font-size:16px;margin-top:12px">${r.text}</p><button class="btn secondary" data-like="${r.id}" type="button">♥ ${r.likes||0}</button><div class="grid">${(r.comments||[]).map(c=>`<div class="comment">💬 ${c}</div>`).join("")}</div><form class="comment-form" data-comment="${r.id}"><input placeholder="Aggiungi un commento"><button class="btn secondary" type="submit">Invia</button></form></article>`}).join("");$$("[data-like]",t).forEach(b=>b.addEventListener("click",()=>{let r=state.reviews.find(x=>String(x.id)===String(b.dataset.like));if(r){r.likes=(r.likes||0)+1;persist();renderReviews()}}));$$("[data-comment]",t).forEach(f=>f.addEventListener("submit",e=>{e.preventDefault();let val=$("input",f).value.trim();if(!val)return;let r=state.reviews.find(x=>String(x.id)===String(f.dataset.comment));r.comments=[...(r.comments||[]),val];persist();toast("Commento aggiunto");renderReviews()}))}
function setupCommunity(){if(!$("#reviewList"))return;$("#reviewFilter").innerHTML=`<option value="tutti">Tutti i mood</option>`+moods().map(m=>`<option value="${m}">${MT.moods[m].emoji} ${MT.moods[m].label}</option>`).join("");$("#reviewMood").innerHTML=moods().map(m=>`<option value="${m}">${MT.moods[m].emoji} ${MT.moods[m].label}</option>`).join("");let options=`<option value="tutti">Tutte le esperienze</option>`+allExp().map(x=>`<option value="${x.id}">${x.title}</option>`).join("");$("#reviewExperienceFilter").innerHTML=options;$("#reviewExperience").innerHTML=allExp().map(x=>`<option value="${x.id}">${x.title}</option>`).join("");["reviewFilter","reviewExperienceFilter"].forEach(id=>$("#"+id).addEventListener("change",renderReviews));$("#reviewForm")?.addEventListener("submit",e=>{e.preventDefault();let name=$("#reviewName").value.trim()||"Cliente MoodTrip",text=$("#reviewText").value.trim();if(!text)return;state.reviews=[{id:Date.now(),experienceId:Number($("#reviewExperience").value),name,mood:$("#reviewMood").value,rating:Number($("#reviewRating").value),badge:"Nuova voce",text,likes:0,comments:[]},...state.reviews].slice(0,100);$("#reviewText").value="";persist();toast("Recensione pubblicata");renderReviews()});renderReviews()}
function setupPremium(){if(!$("#membershipStatus"))return;$$("[data-plan]").forEach(b=>b.addEventListener("click",()=>{state.membership={plan:b.dataset.plan,active:true,activatedAt:new Date().toISOString()};persist();toast(b.dataset.plan==="premium"?"Premium attivato":"Piano Base attivo");renderMembership();renderAccount()}));renderMembership()}
function renderMembership(){let t=$("#membershipStatus");if(t)t.innerHTML=state.membership.plan==="premium"?`<h2>Premium attivo</h2><p>Video completi, percorsi personalizzati e priorità sulle esperienze selezionate sono attivi.</p>`:`<h2>Piano Base attivo</h2><p>Puoi iniziare gratis e passare a Premium quando desideri più profondità.</p>`}
function setupPartner(){if(!$("#partnerForm"))return;$("#pMood").innerHTML=moods().map(m=>`<option value="${m}">${MT.moods[m].emoji} ${MT.moods[m].label}</option>`).join("");$("#pZone").innerHTML=MT.zones.map(z=>`<option>${z.name}</option>`).join("");$("#partnerForm").addEventListener("submit",e=>{e.preventDefault();let title=$("#pTitle").value.trim(),story=$("#pStory").value.trim();if(!title||!story)return toast("Inserisci titolo e racconto");let item={mood:$("#pMood").value,title,type:$("#pType").value.trim()||"Esperienza partner",icon:"✨",time:Number($("#pTime").value),price:Number($("#pPrice").value),distance:Number($("#pDistance").value),group:$("#pGroup").value,energy:$("#pEnergy").value,scenario:$("#pScenario").value,zone:$("#pZone").value,category:$("#pCategory").value,city:$("#pCity").value.trim()||"Città",district:$("#pDistrict").value.trim()||"Centro",place:$("#pPlace").value.trim()||title,address:$("#pAddress").value.trim()||"Indirizzo da confermare",coords:"coordinate da confermare",availability:["2026-05-10","2026-05-17"],slots:["18:00"],capacity:20,premium:false,sponsored:$("#pSponsored").checked,media:"immagini/video caricati dal partner",included:["Esperienza partner"],bring:["Conferma prenotazione"],policy:"Condizioni indicate dal partner.",story,why:"Esperienza proposta da un partner locale e valutata per coerenza con mood, atmosfera e qualità narrativa.",tags:($("#pTags").value||"partner,locale").split(",").map(x=>x.trim()).filter(Boolean)};state.partner=[item,...state.partner].slice(0,40);persist();e.target.reset();toast("Esperienza inviata");renderPartner()});renderPartner()}
function renderPartner(){let t=$("#partnerList");if(!t)return;t.innerHTML=state.partner.length?state.partner.map(x=>`<div class="list-item"><span><b>${x.title}</b><br><span class="small muted">${x.place} · ${x.city}, ${x.district}</span></span><span class="tag ${x.sponsored?'gold':'green'}">${x.sponsored?'Partner dichiarato':'Editoriale'}</span></div>`).join(""):`<div class="empty">Le proposte inviate appariranno qui e nel catalogo.</div>`}
function renderAccount(){if(!$("#accountBox"))return;$("#profileName").value=state.profile.name||"";$("#profileEmail").value=state.profile.email||"";$("#profilePhone").value=state.profile.phone||"";$("#profileCity").value=state.profile.city||"Milano";$("#profileNotifications").checked=!!state.profile.notifications;$("#accountPlan").innerHTML=state.membership.plan==="premium"?`<span class="tag green">Premium attivo</span>`:`<span class="tag">Base</span>`;$("#accountSaved").innerHTML=state.saved.length?state.saved.slice(0,8).map(x=>`<div class="list-item"><span><b>${x.title}</b><br><span class="small muted">${x.place} · ${x.city}</span></span><a class="btn secondary" href="experience.html?id=${x.id}">Apri</a></div>`).join(""):`<div class="empty">Nessuna esperienza salvata.</div>`;$("#accountOrders").innerHTML=state.orders.length?state.orders.map(o=>`<div class="list-item"><span><b>${o.code}</b><br><span class="small muted">${new Date(o.createdAt).toLocaleString("it-IT")} · ${o.items.length} esperienze</span></span><b>${money(o.totals.total)}</b></div>`).join(""):`<div class="empty">Nessun ordine registrato.</div>`}
function setupAccount(){if(!$("#accountBox"))return;renderAccount();$("#profileForm").addEventListener("submit",e=>{e.preventDefault();state.profile={name:$("#profileName").value,email:$("#profileEmail").value,phone:$("#profilePhone").value,city:$("#profileCity").value,notifications:$("#profileNotifications").checked};persist();toast("Profilo aggiornato");renderAccount()});$("#logoutButton")?.addEventListener("click",()=>toast("Uscita simulata completata"))}
function setupPrivacy(){if(!$("#privacyForm"))return;Object.keys(state.consents).forEach(k=>{let e=$("#consent_"+k);if(e)e.checked=!!state.consents[k]});$("#privacyForm").addEventListener("change",()=>{Object.keys(state.consents).forEach(k=>{let e=$("#consent_"+k);if(e)state.consents[k]=e.checked});document.body.classList.toggle("reduce-motion",state.consents.reducedMotion);persist();toast("Preferenze aggiornate")});$("#exportData")?.addEventListener("click",()=>download("moodtrip-account.json",JSON.stringify(state,null,2)));$("#eraseData")?.addEventListener("click",()=>{localStorage.clear();toast("Dati locali eliminati");setTimeout(()=>location.reload(),800)});document.body.classList.toggle("reduce-motion",state.consents.reducedMotion)}
function download(name,text){let a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"application/json"}));a.download=name;a.click();URL.revokeObjectURL(a.href)}
function refresh(){if($("#recommendationResults"))renderApp();if($("#catalogResults"))renderCatalog();if($("#cartItems"))renderCart();if($("#checkoutSummary"))renderCheckout();if($("#mapZones"))renderMap();if($("#diaryBars"))renderDiary();if($("#reviewList"))renderReviews();if($("#accountBox"))renderAccount();updateCartBadge()}
function initHome(){moodButtons("homeMoodButtons",()=>{});$("#homeStart")?.addEventListener("click",()=>{persist();location.href="app.html"})}
function init(){activeNav();bindNav();updateCartBadge();renderHero();initHome();setupApp();setupCatalog();renderDetail();setupCart();setupCheckout();renderConfirmation();setupMap();setupDiary();setupCommunity();setupPremium();setupPartner();setupAccount();setupPrivacy()}
document.addEventListener("DOMContentLoaded",init);
