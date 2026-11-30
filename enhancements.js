/* Mar & Pesca — navegación y panel ampliado (frontend) */
(()=>{"use strict";
const $=id=>document.getElementById(id);
const style=`
#mpMenuButton{position:fixed;z-index:1200;top:14px;left:10px;width:44px;height:44px;border:1px solid #28516d;border-radius:12px;background:#08283d;color:#eaf8ff;font-size:25px;cursor:pointer;box-shadow:0 5px 18px #00152266}
body{padding-top:0}
header .brand{margin-left:54px}
#mpDrawer{position:fixed;z-index:1199;inset:0 auto 0 0;width:min(310px,86vw);padding:76px 18px 24px;background:#071f32;color:#eaf8ff;box-shadow:12px 0 40px #00152288;transform:translateX(-110%);transition:transform .22s ease;overflow:auto}
#mpDrawer.open{transform:translateX(0)}
#mpDrawer a{display:block;padding:13px 12px;margin:5px 0;border-radius:10px;color:#eaf8ff;text-decoration:none;background:#10344b;border:1px solid #1d4a64}
#mpDrawer a:active,#mpDrawer a:hover{background:#14506a}
#mpShade{position:fixed;z-index:1198;inset:0;background:#00111c99;display:none}
#mpShade.open{display:block}
#mpDrawer h3{color:#58c8e8;margin:0 0 12px}
#mpDrawer .mp-menu-group{margin:15px 0 18px}
#mpDrawer .mp-menu-group>b{display:block;padding:0 4px 6px;color:#67c9e8;font-size:10px;letter-spacing:.12em}
#mpActivitySection{display:grid;gap:12px;margin:18px 0}
#mpActivitySection>.tool-card,#mpActivitySection>.panel{margin:0}
#mpActivitySection .tool-card{order:2}
#mpActivitySection .panel{order:1}
#mpActivitySection .best-slots{max-height:520px}
#mpActivitySection .mp-activity-heading{margin:0 0 -4px;color:#7dd3fc;font-size:16px}
#mpDrawer .mp-setting{margin-top:18px;padding:12px;background:#0c2b40;border-radius:12px}
#mpDrawer label{display:block;font-size:13px;margin:10px 0 4px;color:#c5dce8}
#mpDrawer select{width:100%;padding:9px;border-radius:8px;background:#092235;color:white;border:1px solid #37647c}
#mpExtraGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin-top:12px}
.mp-extra{padding:13px;border:1px solid #28607b;border-radius:13px;background:linear-gradient(145deg,#0c344b,#08263b);min-width:0}
.mp-extra .v{font-size:20px;font-weight:800;color:#e9faff;margin:7px 0;overflow-wrap:anywhere}
.mp-extra .k{font-size:12px;color:#9dc8dc}
.mp-extra .i{font-size:20px}
.mp-weatherline{display:flex;align-items:center;gap:9px;font-size:19px;font-weight:800;color:#e9faff;margin:7px 0;min-height:28px}
.mp-weatherline .mp-weather-icon{font-size:25px;line-height:1}
@media(min-width:700px){#mpMenuButton{top:18px;left:10px}header .brand{margin-left:58px}}
`;
const st=document.createElement("style");st.textContent=style;document.head.appendChild(st);
const shade=document.createElement("div");shade.id="mpShade";
const drawer=document.createElement("aside");drawer.id="mpDrawer";drawer.setAttribute("aria-label","Menú principal");drawer.innerHTML=`
<h3>Mar &amp; Pesca</h3>
<div class="mp-menu-group"><b id="mpMenuForecast">PRONÓSTICO</b><a href="#days" id="mpMenuDays">📅 Selector de días</a><a href="#visualDeck" id="mpMenuCurrent">☀️ Tiempo actual</a><a href="#hourlyTitle" id="mpMenuHourly">🕒 Previsión meteorológica por horas</a></div>
<div class="mp-menu-group"><b id="mpMenuSea">MAR Y MAREAS</b><a href="#conditionsTitle" id="mpMenuConditions">🌊 Condiciones del mar</a><a href="#tidesTitle" id="mpMenuTides">🌊 Mareas</a><a href="#moonCalendarTitle" id="mpMenuMoon">🌙 Calendario lunar</a></div>
<div class="mp-menu-group"><b id="mpMenuFishing">PESCA</b><a href="#mpActivitySection" id="mpMenuActivity">🎣 Actividad diaria y por horas</a><a href="#fishingMapCard" id="mpMenuMap">🗺️ Mapa de condiciones</a><a href="#guidesTitle" id="mpMenuGuides">📘 Guías de pesca</a></div>
<div class="mp-setting"><b id="mpMenuSettings">⚙️ Ajustes de unidades</b>
<label for="mpTemp" id="mpMenuTemp">Temperatura</label><select id="mpTemp"><option value="C">°C</option><option value="F">°F</option></select>
<label for="mpWind" id="mpMenuWind">Viento</label><select id="mpWind"><option value="kmh">km/h</option><option value="ms">m/s</option><option value="mph">mph</option><option value="kn">nudos</option></select>
<label for="mpWave" id="mpMenuWaves">Oleaje</label><select id="mpWave"><option value="m">m</option><option value="ft">ft</option></select>
<label for="mpPressure" id="mpMenuPressure">Presión</label><select id="mpPressure"><option value="hpa">hPa</option><option value="inhg">inHg</option></select>
<label for="mpRain" id="mpMenuRain">Precipitación</label><select id="mpRain"><option value="mm">mm</option><option value="in">in</option></select>
<p id="mpMenuSaved" style="font-size:11px;color:#9bb9c9">Las preferencias se guardan en este dispositivo.</p></div>`;
document.body.append(shade,drawer);
const btn=document.createElement("button");btn.id="mpMenuButton";btn.type="button";btn.textContent="☰";btn.setAttribute("aria-label","Abrir menú");document.body.appendChild(btn);
function toggle(open){drawer.classList.toggle("open",open);shade.classList.toggle("open",open);btn.setAttribute("aria-expanded",String(open));}
btn.addEventListener("click",()=>toggle(!drawer.classList.contains("open")));shade.addEventListener("click",()=>toggle(false));
drawer.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>toggle(false)));
const MENU_I18N={
 es:{label:"Menú principal",open:"Abrir menú",forecast:"PRONÓSTICO",days:"Selector de días",current:"Tiempo actual",hourly:"Previsión meteorológica por horas",sea:"MAR Y MAREAS",conditions:"Condiciones del mar",tides:"Mareas",moon:"Calendario lunar",fishing:"PESCA",activity:"Actividad diaria y por horas",map:"Mapa de condiciones",guides:"Guías de pesca",settings:"Ajustes de unidades",temp:"Temperatura",wind:"Viento",waves:"Oleaje",pressure:"Presión",rain:"Precipitación",saved:"Las preferencias se guardan en este dispositivo."},
 en:{label:"Main menu",open:"Open menu",forecast:"FORECAST",days:"Day selector",current:"Current weather",hourly:"Hourly weather forecast",sea:"SEA & TIDES",conditions:"Sea conditions",tides:"Tides",moon:"Moon calendar",fishing:"FISHING",activity:"Daily and hourly activity",map:"Conditions map",guides:"Fishing guides",settings:"Unit settings",temp:"Temperature",wind:"Wind",waves:"Waves",pressure:"Pressure",rain:"Precipitation",saved:"Your preferences are saved on this device."},
 fr:{label:"Menu principal",open:"Ouvrir le menu",forecast:"PRÉVISIONS",days:"Sélecteur de jours",current:"Météo actuelle",hourly:"Prévisions météo horaires",sea:"MER ET MARÉES",conditions:"Conditions de la mer",tides:"Marées",moon:"Calendrier lunaire",fishing:"PÊCHE",activity:"Activité quotidienne et horaire",map:"Carte des conditions",guides:"Guides de pêche",settings:"Réglages des unités",temp:"Température",wind:"Vent",waves:"Houle",pressure:"Pression",rain:"Précipitations",saved:"Vos préférences sont enregistrées sur cet appareil."},
 ar:{label:"القائمة الرئيسية",open:"فتح القائمة",forecast:"التوقعات",days:"اختيار اليوم",current:"الطقس الحالي",hourly:"توقعات الطقس بالساعة",sea:"البحر والمد والجزر",conditions:"حالة البحر",tides:"المد والجزر",moon:"التقويم القمري",fishing:"الصيد",activity:"نشاط الصيد اليومي والساعي",map:"خريطة الظروف",guides:"أدلة الصيد",settings:"إعدادات الوحدات",temp:"درجة الحرارة",wind:"الرياح",waves:"الأمواج",pressure:"الضغط",rain:"التساقطات",saved:"يتم حفظ تفضيلاتك على هذا الجهاز."}
};
function applyMenuLanguage(){
 const language=document.getElementById("language")?.value||"es",t=MENU_I18N[language]||MENU_I18N.es;
 const ids={mpMenuForecast:"forecast",mpMenuDays:"days",mpMenuCurrent:"current",mpMenuHourly:"hourly",mpMenuSea:"sea",mpMenuConditions:"conditions",mpMenuTides:"tides",mpMenuMoon:"moon",mpMenuFishing:"fishing",mpMenuActivity:"activity",mpMenuMap:"map",mpMenuGuides:"guides",mpMenuSettings:"settings",mpMenuTemp:"temp",mpMenuWind:"wind",mpMenuWaves:"waves",mpMenuPressure:"pressure",mpMenuRain:"rain",mpMenuSaved:"saved"};
 for(const [id,key] of Object.entries(ids)){const el=$(id);if(el)el.textContent=t[key];}
 drawer.setAttribute("aria-label",t.label);drawer.dir=language==="ar"?"rtl":"ltr";
 btn.setAttribute("aria-label",t.open);
}
document.getElementById("language")?.addEventListener("change",applyMenuLanguage);
applyMenuLanguage();
const defaults={temp:"C",wind:"kmh",wave:"m",pressure:"hpa",rain:"mm"};
function prefs(){try{return {...defaults,...JSON.parse(localStorage.getItem("mp-units")||"{}")}}catch(e){return defaults}}
let units=prefs();
for(const [key,id] of Object.entries({temp:"mpTemp",wind:"mpWind",wave:"mpWave",pressure:"mpPressure",rain:"mpRain"})){
 const el=$(id);el.value=units[key];el.addEventListener("change",()=>{units[key]=el.value;try{localStorage.setItem("mp-units",JSON.stringify(units))}catch(e){};if(typeof window.renderAll==="function")window.renderAll();renderExtra()});
}
// Agrupar la nota diaria y las evaluaciones horarias en una única sección de pesca.
const activityPanel=$("activityTitle")?.closest(".panel");
const bestFishingCard=$("bestFishingCard");
if(activityPanel&&bestFishingCard&&!$("mpActivitySection")){
 const activitySection=document.createElement("section");
 activitySection.id="mpActivitySection";
 activitySection.setAttribute("aria-label","Actividad de pesca diaria y por horas");
 const heading=document.createElement("h2");
 heading.className="mp-activity-heading";
 heading.textContent="Actividad de pesca · resumen diario y por horas";
 activityPanel.parentNode.insertBefore(activitySection,activityPanel);
 activitySection.append(heading,activityPanel,bestFishingCard);
 const activityTitle=$("activityTitle");
 if(activityTitle)activityTitle.textContent="Actividad diaria · media de actividad";
}
const visual=document.querySelector(".visual-grid");
if(visual){const extra=document.createElement("div");extra.id="mpExtraGrid";visual.insertAdjacentElement("afterend",extra);}
function n(v){const x=Number(v);return Number.isFinite(x)?x:null}
function convert(v,kind){if(v==null)return "No disponible";let x=v,s="";
if(kind==="temp"){if(units.temp==="F")x=x*9/5+32;s="°"+units.temp}
if(kind==="wind"){const f={kmh:1,ms:1/3.6,mph:0.621371,kn:0.539957};x*=f[units.wind];s={kmh:" km/h",ms:" m/s",mph:" mph",kn:" kn"}[units.wind]}
if(kind==="wave"){if(units.wave==="ft")x*=3.28084;s=" "+units.wave}
if(kind==="pressure"){if(units.pressure==="inhg")x*=0.029529983;s=units.pressure==="inhg"?" inHg":" hPa"}
if(kind==="rain"){if(units.rain==="in")x/=25.4;s=units.rain==="in"?" in":" mm"}
return x.toFixed(kind==="pressure"?1:kind==="rain"?1:kind==="wave"?1:kind==="temp"?1:1)+s}
function readValue(id){const el=$(id);if(!el)return null;const m=el.textContent.match(/-?\d+(?:[.,]\d+)?/);return m?n(m[0].replace(",",".")):null}
function renderExtra(){
 const host=$("mpExtraGrid");if(!host)return;
 const language=document.getElementById("language")?.value||"es";
 const words={
  es:{unavailable:"No disponible",storm:"Tormentas",snow:"Nieve",rain:"Lluvia",fog:"Niebla",cloudy:"Nublado",partly:"Parcialmente nublado",sunny:"Soleado",temperature:"Temperatura actual",condition:"Estado del tiempo",wind:"Viento medio",rainChance:"Probabilidad de lluvia",wave:"Altura del oleaje",pressure:"Presión atmosférica",seaTemp:"Temperatura del mar"},
  en:{unavailable:"Unavailable",storm:"Storms",snow:"Snow",rain:"Rain",fog:"Fog",cloudy:"Cloudy",partly:"Partly cloudy",sunny:"Sunny",temperature:"Current temperature",condition:"Weather conditions",wind:"Average wind",rainChance:"Chance of rain",wave:"Wave height",pressure:"Atmospheric pressure",seaTemp:"Sea temperature"},
  fr:{unavailable:"Indisponible",storm:"Orages",snow:"Neige",rain:"Pluie",fog:"Brouillard",cloudy:"Nuageux",partly:"Partiellement nuageux",sunny:"Ensoleillé",temperature:"Température actuelle",condition:"État du temps",wind:"Vent moyen",rainChance:"Probabilité de pluie",wave:"Hauteur des vagues",pressure:"Pression atmosphérique",seaTemp:"Température de la mer"},
  ar:{unavailable:"غير متوفر",storm:"عواصف رعدية",snow:"ثلوج",rain:"أمطار",fog:"ضباب",cloudy:"غائم",partly:"غائم جزئياً",sunny:"مشمس",temperature:"درجة الحرارة الحالية",condition:"حالة الطقس",wind:"متوسط سرعة الرياح",rainChance:"احتمال هطول الأمطار",wave:"ارتفاع الأمواج",pressure:"الضغط الجوي",seaTemp:"درجة حرارة البحر"}
 };
 const t=words[language]||words.es;
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Casablanca",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const today=parts.find(p=>p.type==="year").value+"-"+parts.find(p=>p.type==="month").value+"-"+parts.find(p=>p.type==="day").value;
 const showTodayOnly=Boolean(selectedDate)&&selectedDate===today;
 host.hidden=!showTodayOnly;
 host.style.display=showTodayOnly?"grid":"none";
 if(!showTodayOnly)return;
 const windNote=$("visualWindNote");if(windNote)windNote.textContent=({kmh:"km/h",ms:"m/s",mph:"mph",kn:"kn"})[units.wind]||"km/h";
 let day=null,rows=[];
 try{day=(typeof forecast!=="undefined"?(forecast?.days||[]).find(d=>d.date===selectedDate):null)||null;rows=typeof forecast!=="undefined"?(forecast?.hours||[]).filter(h=>String(h.time||"").slice(0,10)===selectedDate):[]}catch(e){}
 const avg=rows.map(h=>n(h.wind)).filter(x=>x!==null);const mean=avg.length?avg.reduce((a,b)=>a+b,0)/avg.length:null;
 const code=day?.code;
 const raw=String(code??"").toLowerCase();
 const icon=(code!=null&&typeof window.weatherIcon==="function")?window.weatherIcon(code,day?.rain,day?.cloud):"";
 let conditionText=t.unavailable;
 if(/thunder|storm|tormenta|orage|رعد/.test(raw)||[95,96,99].includes(Number(code)))conditionText=t.storm;
 else if(/snow|sleet|hail|nieve|neige|ثلج/.test(raw)||[71,73,75,77,85,86].includes(Number(code)))conditionText=t.snow;
 else if(/rain|shower|drizzle|lluvia|llovizna|pluie|averse|مطر/.test(raw)||[51,53,55,56,57,61,63,65,66,67,80,81,82].includes(Number(code)))conditionText=t.rain;
 else if(/fog|mist|niebla|bruma|brouillard|brume|ضباب/.test(raw)||[45,48].includes(Number(code)))conditionText=t.fog;
 else if(/overcast|cloudy|nublado|nuboso|nuageux|couvert|غائم/.test(raw)||Number(code)===3)conditionText=t.cloudy;
 else if(/partly|scattered|parcial|intervalos|éclaircies|متفرق/.test(raw)||[1,2].includes(Number(code)))conditionText=t.partly;
 else if(/clear|sunny|despejado|soleado|ensoleillé|صحو/.test(raw)||Number(code)===0)conditionText=t.sunny;
 else if(day?.cloud!=null)conditionText=Number(day.cloud)>=85?t.cloudy:Number(day.cloud)>=35?t.partly:t.sunny;
 const probabilities=rows.map(h=>n(h.rainProbability)).filter(v=>v!==null);
 const probability=n(day?.rainProbability)??(probabilities.length?Math.max(...probabilities):null);
 const rainText=probability===null?t.unavailable:Math.round(probability)+"%";
 const pressure=$("pressureValue")?.textContent||t.unavailable,sst=$("seaTempValue")?.textContent||t.unavailable,wave=$("waveValue")?.textContent||t.unavailable;
 let currentTemp=null;try{currentTemp=typeof forecast!=="undefined"?n(forecast?.current?.temperature_2m):null}catch(e){}
 const items=[
 ["🌡️",t.temperature,currentTemp===null?t.unavailable:convert(currentTemp,"temp")],
 ["weather",t.condition,conditionText,icon],
 ["💨",t.wind,mean==null?t.unavailable:convert(mean,"wind")],
 ["🌧️",t.rainChance,rainText],
 ["🌊",t.wave,wave],
 ["🧭",t.pressure,pressure],
 ["🌡️",t.seaTemp,sst]
 ];
 host.innerHTML=items.map(x=>x[0]==="weather"?'<article class="mp-extra"><div class="k">'+x[1]+'</div><div class="mp-weatherline"><span class="mp-weather-icon">'+(x[3]||"🌡️")+'</span><span>'+x[2]+'</span></div></article>':'<article class="mp-extra"><div class="i">'+x[0]+'</div><div class="v">'+String(x[2])+'</div><div class="k">'+x[1]+'</div></article>').join("");
}
document.getElementById("language")?.addEventListener("change",renderExtra);
const oldRender=window.renderAll;
if(typeof oldRender==="function"){window.renderAll=function(){oldRender();renderExtra()}}
const oldLoad=window.load;
if(typeof oldLoad==="function"){window.load=async function(...args){const out=await oldLoad.apply(this,args);renderExtra();return out}}
document.addEventListener("DOMContentLoaded",renderExtra);
setInterval(renderExtra,1800);
})();
