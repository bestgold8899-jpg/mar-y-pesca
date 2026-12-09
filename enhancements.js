/* Mar & Pesca — navegación y panel ampliado (frontend) */
(()=>{"use strict";
const $=id=>document.getElementById(id);
const style=`
#mpMenuButton{position:fixed;z-index:1200;top:14px;left:10px;width:44px;height:44px;border:1px solid #28516d;border-radius:12px;background:#08283d;color:#eaf8ff;font-size:25px;cursor:pointer;box-shadow:0 5px 18px #00152266}
body{padding-top:0}

header{position:relative;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header .brand{margin-left:54px;min-width:0;flex:1 1 auto}
header .lang{position:relative;z-index:1201;flex:0 0 auto;max-width:100%}
html[lang="ar"] #mpMenuButton{top:14px;right:10px;left:auto;transform:none;width:44px;height:44px}
html[lang="ar"] header{direction:rtl;position:relative;display:flex;align-items:center;justify-content:center;flex-wrap:nowrap;gap:8px;min-height:76px;padding:10px 68px;box-sizing:border-box}
html[lang="ar"] header .brand{direction:rtl;display:flex;align-items:center;justify-content:center;gap:9px;margin:0 auto;flex:1 1 auto;min-width:0;max-width:100%;text-align:center}
html[lang="ar"] header .brand>div:last-child{min-width:0;flex:0 1 auto;text-align:center}
html[lang="ar"] header .brand h1{direction:rtl;text-align:center;font-size:clamp(15px,4.5vw,20px);white-space:normal;overflow-wrap:anywhere}
html[lang="ar"] header .brand p{direction:rtl;text-align:center;font-size:clamp(10px,3vw,12px);white-space:normal}
html[lang="ar"] header .logo{flex:0 0 48px;width:48px;height:48px}
html[lang="ar"] header .lang{position:absolute;left:10px;right:auto;margin:0;flex:0 0 auto;width:auto;min-width:54px}
@media(max-width:420px){html[lang="ar"] header{gap:6px;padding-left:62px;padding-right:62px}html[lang="ar"] header .brand{gap:6px}html[lang="ar"] header .logo{flex-basis:40px;width:40px;height:40px}html[lang="ar"] header .lang{padding:8px 6px;min-width:46px}}
html[lang="ar"] #mpDrawer{left:auto;right:0;transform:translateX(110%)}
html[lang="ar"] #mpDrawer.open{transform:translateX(0)}
html[lang="ar"] #mpShade{inset:0}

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
<div class="mp-menu-group"><b id="mpMenuFishing">PESCA</b><a href="#mpActivitySection" id="mpMenuActivity">🎣 Actividad diaria y por horas</a><a href="#fishingMapCard" id="mpMenuMap">🗺️ Mapa de condiciones</a><a href="#guidesTitle" id="mpMenuGuides">📘 Guías de pesca</a><a href="/localidades/" id="mpMenuLocations">📍 Previsiones por localidad</a></div>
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
 es:{label:"Menú principal",open:"Abrir menú",forecast:"PRONÓSTICO",days:"Selector de días",current:"Tiempo actual",hourly:"Previsión meteorológica por horas",sea:"MAR Y MAREAS",conditions:"Condiciones del mar",tides:"Mareas",moon:"Calendario lunar",fishing:"PESCA",activity:"Actividad diaria y por horas",map:"Mapa de condiciones",locations:"Previsiones por localidad",guides:"Guías de pesca",settings:"Ajustes de unidades",temp:"Temperatura",wind:"Viento",waves:"Oleaje",pressure:"Presión",rain:"Precipitación",saved:"Las preferencias se guardan en este dispositivo."},
 en:{label:"Main menu",open:"Open menu",forecast:"FORECAST",days:"Day selector",current:"Current weather",hourly:"Hourly weather forecast",sea:"SEA & TIDES",conditions:"Sea conditions",tides:"Tides",moon:"Moon calendar",fishing:"FISHING",activity:"Daily and hourly activity",map:"Conditions map",locations:"Forecasts by location",guides:"Fishing guides",settings:"Unit settings",temp:"Temperature",wind:"Wind",waves:"Waves",pressure:"Pressure",rain:"Precipitation",saved:"Your preferences are saved on this device."},
 fr:{label:"Menu principal",open:"Ouvrir le menu",forecast:"PRÉVISIONS",days:"Sélecteur de jours",current:"Météo actuelle",hourly:"Prévisions météo horaires",sea:"MER ET MARÉES",conditions:"Conditions de la mer",tides:"Marées",moon:"Calendrier lunaire",fishing:"PÊCHE",activity:"Activité quotidienne et horaire",map:"Carte des conditions",locations:"Prévisions par localité",guides:"Guides de pêche",settings:"Réglages des unités",temp:"Température",wind:"Vent",waves:"Houle",pressure:"Pression",rain:"Précipitations",saved:"Vos préférences sont enregistrées sur cet appareil."},
 ar:{label:"القائمة الرئيسية",open:"فتح القائمة",forecast:"التوقعات",days:"اختيار اليوم",current:"الطقس الحالي",hourly:"توقعات الطقس بالساعة",sea:"البحر والمد والجزر",conditions:"حالة البحر",tides:"المد والجزر",moon:"التقويم القمري",fishing:"الصيد",activity:"نشاط الصيد اليومي والساعي",map:"خريطة الظروف",locations:"التوقعات حسب المنطقة",guides:"أدلة الصيد",settings:"إعدادات الوحدات",temp:"درجة الحرارة",wind:"الرياح",waves:"الأمواج",pressure:"الضغط",rain:"التساقطات",saved:"يتم حفظ تفضيلاتك على هذا الجهاز."}
};
function applyMenuLanguage(){
 const language=document.getElementById("language")?.value||"es",t=MENU_I18N[language]||MENU_I18N.es;
 const ids={mpMenuForecast:"forecast",mpMenuDays:"days",mpMenuCurrent:"current",mpMenuHourly:"hourly",mpMenuSea:"sea",mpMenuConditions:"conditions",mpMenuTides:"tides",mpMenuMoon:"moon",mpMenuFishing:"fishing",mpMenuActivity:"activity",mpMenuMap:"map",mpMenuGuides:"guides",mpMenuLocations:"locations",mpMenuSettings:"settings",mpMenuTemp:"temp",mpMenuWind:"wind",mpMenuWaves:"waves",mpMenuPressure:"pressure",mpMenuRain:"rain",mpMenuSaved:"saved"};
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
 const el=$(id);el.value=units[key];el.addEventListener("change",()=>{units[key]=el.value;try{localStorage.setItem("mp-units",JSON.stringify(units))}catch(e){};if(typeof window.renderAll==="function")window.renderAll()});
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
/* Se elimina la cuadrícula adicional: el panel principal ya muestra estos indicadores. */

})();
