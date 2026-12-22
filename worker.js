const LOCALITIES = {
  "mdiq": "M’diq",
  "martil": "Martil",
  "fnideq": "Fnideq (Castillejos)",
  "tanger": "Tánger",
  "al-hoceima": "Al Hoceima",
  "nador": "Nador",
  "casablanca": "Casablanca",
  "agadir": "Agadir",
  "dakhla": "Dakhla",
  "asilah": "Asilah",
  "larache": "Larache",
  "mehdia": "Mehdia",
  "rabat": "Rabat",
  "el-jadida": "El Jadida",
  "safi": "Safi",
  "essaouira": "Essaouira",
  "sidi-ifni": "Sidi Ifni",
  "tan-tan-plage": "Tan-Tan Plage",
  "tarfaya": "Tarfaya",
  "laayoune-plage": "Laayoune Plage"
};

function localityDescription(name) {
  return `Consulta la previsión de pesca en ${name}, Marruecos: viento, rachas, oleaje, mareas y actividad de pesca para planificar tu salida.`;
}



const API_BASE = "https://api.marypesca.com";
const LOCALITY_COORDINATES = {
  "mdiq":[35.684,-5.326],"martil":[35.617,-5.275],"fnideq":[35.849,-5.357],
  "tanger":[35.779,-5.813],"al-hoceima":[35.249,-3.937],"nador":[35.168,-2.928],
  "casablanca":[33.599,-7.620],"agadir":[30.427,-9.598],"dakhla":[23.684,-15.958],
  "asilah":[35.465,-6.034],"larache":[35.193,-6.156],"mehdia":[34.256,-6.672],
  "rabat":[34.0209,-6.8416],
  "el-jadida":[33.256,-8.508],"safi":[32.299,-9.237],"essaouira":[31.513,-9.770],
  "sidi-ifni":[29.379,-10.173],"tan-tan-plage":[28.493,-11.337],
  "tarfaya":[27.937,-12.927],"laayoune-plage":[27.100,-13.430]
};

function finiteValue(value) {
  if(value===null||value===undefined||value==="")return null;
  const n=typeof value==="number"?value:Number(value);
  return Number.isFinite(n)?n:null;
}
function firstArray(object,keys) {
  for(const key of keys)if(Array.isArray(object?.[key]))return object[key];
  return [];
}
function valueAt(object,keys,index) {
  for(const key of keys) {
    const values=object?.[key];
    if(Array.isArray(values)&&values[index]!==undefined) {
      const n=finiteValue(values[index]);
      if(n!==null)return n;
    }
  }
  return null;
}
function validDateOnly(value) {
  if(typeof value!=="string")return null;
  const date=value.slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
  const [y,m,d]=date.split("-").map(Number);
  const parsed=new Date(Date.UTC(y,m-1,d));
  return parsed.getUTCFullYear()===y&&parsed.getUTCMonth()===m-1&&parsed.getUTCDate()===d?date:null;
}
function todayInMorocco() {
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Casablanca",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const values=Object.fromEntries(parts.map(p=>[p.type,p.value]));
  return values.year+"-"+values.month+"-"+values.day;
}
function extractForecastSummary(raw) {
  if(!raw||typeof raw!=="object"||raw.ok===false)return null;
  const root=raw.data??raw;
  const response=root?.response??root?.data?.response??root;
  const daily=response?.daily??root?.daily??{};
  const dates=firstArray(daily,["time","date","dates"]).map(validDateOnly);
  if(!dates.length)return null;
  const today=todayInMorocco();
  let index=dates.findIndex(date=>date===today);
  if(index<0)index=dates.findIndex(date=>date&&date>today);
  if(index<0||!dates[index])return null;
  const summary={
    date:dates[index],
    temperatureMin:valueAt(daily,["temperature_2m_min","tempmin","temperature_min"],index),
    temperatureMax:valueAt(daily,["temperature_2m_max","tempmax","temperature_max"],index),
    windMax:valueAt(daily,["wind_speed_10m_max","windspeed","wind_max_kmh"],index),
    gustMax:valueAt(daily,["wind_gusts_10m_max","windgustmax","wind_gusts_max","windgust","gust_max_kmh"],index),
    precipitation:valueAt(daily,["precipitation_sum","precip","precipitation_mm"],index),
    pressure:valueAt(daily,["pressure_mean","pressure","pressure_hpa"],index),
    source:typeof raw.source==="string"?raw.source:typeof root.source==="string"?root.source:"Mar & Pesca API",
    savedAt:typeof raw.savedAt==="string"?raw.savedAt:typeof root.savedAt==="string"?root.savedAt:null,
    stale:raw.stale===true||root.stale===true
  };
  return [summary.temperatureMin,summary.temperatureMax,summary.windMax,summary.gustMax,summary.precipitation,summary.pressure].some(v=>v!==null)?summary:null;
}
function extractSeaTemperature(raw) {
  if(!raw||typeof raw!=="object"||raw.ok===false)return null;
  const p=raw.data??raw;
  const temperature=finiteValue(p?.temperature_c??p?.temperature??p?.sst);
  const date=validDateOnly(p?.date??p?.fecha);
  if(temperature===null||!date||date>todayInMorocco())return null;
  return {temperature,date,source:typeof p?.source==="string"?p.source:typeof p?.fuente==="string"?p.fuente:null};
}
async function fetchJsonWithTimeout(url) {
  const response=await fetch(url,{method:"GET",headers:{Accept:"application/json"},signal:AbortSignal.timeout(3000)});
  if(!response.ok)throw new Error("API request failed with HTTP "+response.status);
  const data=await response.json();
  if(!data||typeof data!=="object"||data.ok===false||data.error)throw new Error("API returned no usable data");
  return data;
}
async function loadLocalityData(slug) {
  const coordinates=LOCALITY_COORDINATES[slug];
  if(!coordinates)return null;
  const key=new Request("https://marypesca.com/__mp_internal_cache/locality-forecast/"+slug+"/v2");
  const cache=typeof caches!=="undefined"?caches.default:null;
  if(cache) {
    try {
      const cached=await cache.match(key);
      if(cached) {
        const value=await cached.json();
        if(value&&(value.forecast||value.seaTemperature))return value;
      }
    } catch(error) { console.error("Locality SSR cache read failed:",error?.message||error); }
  }
  const [lat,lng]=coordinates;
  const forecastUrl=API_BASE+"/api/forecast?location="+encodeURIComponent(slug)+"&lat="+lat+"&lng="+lng+"&days=7";
  const sstUrl=API_BASE+"/api/temperatura-mar?location="+encodeURIComponent(slug);
  const results=await Promise.allSettled([fetchJsonWithTimeout(forecastUrl),fetchJsonWithTimeout(sstUrl)]);
  const forecast=results[0].status==="fulfilled"?extractForecastSummary(results[0].value):null;
  const seaTemperature=results[1].status==="fulfilled"?extractSeaTemperature(results[1].value):null;
  const result={forecast,seaTemperature};
  if(!forecast&&!seaTemperature)return null;
  if(cache) {
    try {
      await cache.put(key,new Response(JSON.stringify(result),{headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=3600"}}));
    } catch(error) { console.error("Locality SSR cache write failed:",error?.message||error); }
  }
  return result;
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[ch]));
}
function formatMetric(value,decimals=1) {
  return Number(value).toLocaleString("en-US",{maximumFractionDigits:decimals,useGrouping:false});
}
function buildLocalityDataSection(data,locality,language="es") {
  if(!data||(!data.forecast&&!data.seaTemperature))return {html:"",schema:null};
  const copy={
    es:{title:"Datos disponibles de ",forecastHeading:"Previsión meteorológica",seaHeading:"Observación de temperatura del mar",temperature:"Temperatura del aire",wind:"Viento máximo previsto",gust:"Racha máxima prevista",rain:"Precipitación prevista",pressure:"Presión atmosférica media",seaTemp:"Última temperatura del mar observada",forecastDate:"Fecha de la previsión: ",source:"Fuente: ",stale:" La fuente indica que esta respuesta procede de datos en caché.",updated:" Última actualización registrada: ",measured:"Medición realizada el ",observation:" Esta es una observación, no una previsión para la fecha seleccionada.",disclaimer:"Los datos se muestran únicamente cuando la fuente devuelve un valor válido. La previsión es orientativa y puede actualizarse; comprueba siempre las condiciones antes de salir.",schemaName:"Datos meteorológicos y marítimos de ",schemaDescription:"Resumen de datos disponibles para ",schemaSuffix:", Marruecos. Los valores de previsión y las observaciones se identifican por separado."},
    fr:{title:"Données disponibles pour ",forecastHeading:"Prévisions météorologiques",seaHeading:"Observation de la température de la mer",temperature:"Température de l’air",wind:"Vent maximal prévu",gust:"Rafale maximale prévue",rain:"Précipitations prévues",pressure:"Pression atmosphérique moyenne",seaTemp:"Dernière température de la mer observée",forecastDate:"Date de prévision : ",source:"Source : ",stale:" La source indique que cette réponse provient de données en cache.",updated:" Dernière mise à jour enregistrée : ",measured:"Mesure effectuée le ",observation:" Il s’agit d’une observation, et non d’une prévision pour la date sélectionnée.",disclaimer:"Les données sont affichées uniquement lorsque la source fournit une valeur valide. Les prévisions sont indicatives et peuvent être mises à jour ; vérifiez toujours les conditions avant de partir.",schemaName:"Données météo et marines de ",schemaDescription:"Résumé des données disponibles pour ",schemaSuffix:", au Maroc. Les valeurs de prévision et les observations sont clairement distinguées."},
    en:{title:"Available data for ",forecastHeading:"Weather forecast",seaHeading:"Sea-temperature observation",temperature:"Air temperature",wind:"Maximum forecast wind",gust:"Maximum forecast gust",rain:"Forecast precipitation",pressure:"Mean atmospheric pressure",seaTemp:"Latest observed sea temperature",forecastDate:"Forecast date: ",source:"Source: ",stale:" The source indicates that this response comes from cached data.",updated:" Last recorded update: ",measured:"Measurement made on ",observation:" This is an observation, not a forecast for the selected date.",disclaimer:"Values are shown only when the source returns a valid value. Forecasts are indicative and may be updated; always check conditions before setting out.",schemaName:"Weather and marine data for ",schemaDescription:"Summary of available data for ",schemaSuffix:", Morocco. Forecast values and observations are identified separately."},
    ar:{title:"البيانات المتاحة في ",forecastHeading:"توقعات الطقس",seaHeading:"رصد درجة حرارة البحر",temperature:"درجة حرارة الهواء",wind:"أقصى سرعة متوقعة للرياح",gust:"أقصى هبّة رياح متوقعة",rain:"الأمطار المتوقعة",pressure:"متوسط الضغط الجوي",seaTemp:"أحدث درجة حرارة مرصودة للبحر",forecastDate:"تاريخ التوقعات: ",source:"المصدر: ",stale:" تشير جهة المصدر إلى أن هذه البيانات مسترجعة من ذاكرة التخزين المؤقت.",updated:" آخر تحديث مسجل: ",measured:"تم القياس في ",observation:" هذه قراءة مرصودة وليست توقعاً لتاريخ التوقعات المحدد.",disclaimer:"تُعرض القيم فقط عندما يوفر المصدر قيمة صالحة. التوقعات إرشادية وقد تتغير؛ تحقق دائماً من الظروف قبل الانطلاق.",schemaName:"بيانات الطقس والبحر في ",schemaDescription:"ملخص البيانات المتاحة في ",schemaSuffix:"، المغرب. يتم تمييز قيم التوقعات عن القياسات المرصودة بشكل منفصل."}
  };
  const t=copy[language]||copy.es;
  const f=data.forecast,s=data.seaTemperature,items=[],measured=[];
  if(f) {
    if(f.temperatureMin!==null||f.temperatureMax!==null) {
      const min=f.temperatureMin===null?"—":formatMetric(f.temperatureMin)+" °C";
      const max=f.temperatureMax===null?"—":formatMetric(f.temperatureMax)+" °C";
      items.push({label:t.temperature,value:min+" – "+max,schemaValue:[f.temperatureMin,f.temperatureMax].filter(v=>v!==null).join("–"),unit:"°C",schemaName:t.temperature});
    }
    if(f.windMax!==null)items.push({label:t.wind,value:formatMetric(f.windMax)+" km/h",schemaValue:f.windMax,unit:"km/h",schemaName:t.wind});
    if(f.gustMax!==null)items.push({label:t.gust,value:formatMetric(f.gustMax)+" km/h",schemaValue:f.gustMax,unit:"km/h",schemaName:t.gust});
    if(f.precipitation!==null)items.push({label:t.rain,value:formatMetric(f.precipitation)+" mm",schemaValue:f.precipitation,unit:"mm",schemaName:t.rain});
    if(f.pressure!==null)items.push({label:t.pressure,value:formatMetric(f.pressure)+" hPa",schemaValue:f.pressure,unit:"hPa",schemaName:t.pressure});
  }
  if(s)measured.push({label:t.seaTemp,value:formatMetric(s.temperature)+" °C",schemaValue:s.temperature,unit:"°C",schemaName:t.seaTemp});
  if(!items.length&&!measured.length)return {html:"",schema:null};
  const makeList=list=>list.map(item=>"<div><dt>"+escapeHtml(item.label)+"</dt><dd>"+escapeHtml(item.value)+"</dd></div>").join("");
  const forecastNote=f
    ?"<p>"+t.forecastDate+"<time datetime=\""+escapeHtml(f.date)+"\">"+escapeHtml(f.date)+"</time>. "+t.source+escapeHtml(f.source)+"."+(f.stale?t.stale:"")+(f.savedAt&&Number.isFinite(Date.parse(f.savedAt))?t.updated+"<time datetime=\""+escapeHtml(f.savedAt)+"\">"+escapeHtml(f.savedAt)+"</time>.":"")+"</p>"
    :"";
  const sstNote=s
    ?"<p>"+t.measured+"<time datetime=\""+escapeHtml(s.date)+"\">"+escapeHtml(s.date)+"</time>"+(s.source?". "+t.source+escapeHtml(s.source):".")+t.observation+"</p>"
    :"";
  const html='<section class="seo-content panel" aria-labelledby="liveForecastHeading"'+(language==="ar"?' dir="rtl" lang="ar"':'')+'><h2 id="liveForecastHeading">'+escapeHtml(t.title+locality)+'</h2>'+
    (items.length?'<h3>'+escapeHtml(t.forecastHeading)+'</h3><dl>'+makeList(items)+'</dl>'+forecastNote:"")+
    (measured.length?'<h3>'+escapeHtml(t.seaHeading)+'</h3><dl>'+makeList(measured)+'</dl>'+sstNote:"")+
    '<p>'+escapeHtml(t.disclaimer)+'</p></section>';
  const variables=[...items,...measured].map(item=>({"@type":"PropertyValue",name:item.schemaName,value:item.schemaValue,unitText:item.unit}));
  const schema={"@context":"https://schema.org","@type":"Dataset","name":t.schemaName+locality+" — Mar & Pesca","description":t.schemaDescription+locality+t.schemaSuffix,"inLanguage":language,"spatialCoverage":{"@type":"Place","name":locality,"address":{"@type":"PostalAddress","addressLocality":locality,"addressCountry":"MA"}},"variableMeasured":variables,...(f&&(!s||s.date===f.date)?{temporalCoverage:f.date}:{})};
  return {html,schema};
}

async function buildLocalitySeoSection(env, request, slug, locality) {
  try {
    // Reuse the public, human-written locality content for users and crawlers.
    const detailUrl = new URL("/localidades/" + slug + "/index.html", request.url);
    const detailResponse = await env.ASSETS.fetch(
      new Request(detailUrl.toString(), { method: "GET" })
    );

    if (!detailResponse.ok ||
        !detailResponse.headers.get("content-type")?.includes("text/html")) {
      return "";
    }

    const detailHtml = await detailResponse.text();
    const lead = detailHtml.match(/<p class="lead">([\s\S]*?)<\/p>/i)?.[1]?.trim() || "";
    const localSection = detailHtml.match(
      /<section class="panel">\s*<h2>Información local para planificar tu salida<\/h2>([\s\S]*?)<\/section>/i
    )?.[1] || "";
    const localParagraph = localSection.match(/<p>([\s\S]*?)<\/p>/i)?.[1]?.trim() || "";

    if (!lead && !localParagraph) return "";

    const heading = "Información local para planificar tu salida en " + locality;
    return '<section class="seo-content" aria-labelledby="localitySeoHeading">' +
      '<h2 id="localitySeoHeading">' + heading + '</h2>' +
      (lead ? '<p>' + lead + '</p>' : '') +
      (localParagraph ? '<p>' + localParagraph + '</p>' : '') +
      '</section>';
  } catch (error) {
    console.error("Locality content could not be loaded:", error?.message || error);
    return "";
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Serve the same app shell for the translated home routes.
    // The browser keeps /fr/, /en/ or /ar/, so index.html selects the right language.
    if (/^\/(?:fr|en|ar)\/?$/i.test(url.pathname) && ["GET", "HEAD"].includes(request.method)) {
      const homeUrl = new URL(request.url);
      homeUrl.pathname = "/";
      return env.ASSETS.fetch(new Request(homeUrl.toString(), request));
    }

    const match = url.pathname.match(/^\/(?:(localidades)|(fr\/localites)|(en\/locations)|(ar\/mawaqie))\/([a-z0-9-]+)\/?$/i);
    const slug = match?.[5]?.toLowerCase();
    const locality = slug ? LOCALITIES[slug] : null;
    const language = match?.[1] ? "es" : match?.[2] ? "fr" : match?.[3] ? "en" : "ar";

    if (!locality || !["GET", "HEAD"].includes(request.method)) {
      return env.ASSETS.fetch(request);
    }

    if (language !== "es") {
      if (request.method === "GET" || request.method === "HEAD") {
        const appUrl = new URL(request.url);
        appUrl.pathname = "/";
        const appRequest = new Request(appUrl.toString(), request);
        const response = await env.ASSETS.fetch(appRequest);
        if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) {
          return response;
        }
        if (request.method === "HEAD") return response;

        const routePrefixes = {
          es: "/localidades/",
          fr: "/fr/localites/",
          en: "/en/locations/",
          ar: "/ar/mawaqie/"
        };
        const canonical = "https://marypesca.com" + routePrefixes[language] + slug + "/";
        const names = {
          es: { title: "Previsión de pesca en " + locality + " | Mar & Pesca", description: "Consulta la previsión de pesca en " + locality + ", Marruecos: viento, rachas, oleaje, mareas y actividad de pesca." },
          fr: { title: "Prévisions de pêche à " + locality + " | Mar & Pesca", description: "Consultez les prévisions météo et marines à " + locality + ", au Maroc : vent, rafales, houle, marées et activité de pêche." },
          en: { title: "Fishing forecast for " + locality + " | Mar & Pesca", description: "Check the fishing forecast for " + locality + ", Morocco: wind, gusts, waves, tides and fishing activity." },
          ar: { title: "توقعات الصيد في " + locality + " | Mar & Pesca", description: "اطّلع على توقعات الصيد والطقس والبحر في " + locality + " بالمغرب، بما في ذلك الرياح والأمواج والمد والجزر." }
        };
        const meta = names[language];
        const localityData = await loadLocalityData(slug);
        const dataSection = buildLocalityDataSection(localityData, locality, language);
        const schema = {
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": meta.title,
          "description": meta.description,
          "url": canonical,
          "inLanguage": language,
          "isPartOf": { "@type": "WebSite", "name": "Mar & Pesca", "url": "https://marypesca.com/" },
          "about": {
            "@type": "Place",
            "name": locality,
            "address": { "@type": "PostalAddress", "addressLocality": locality, "addressCountry": "MA" }
          },
          "breadcrumb": {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": language === "fr" ? "Accueil" : language === "en" ? "Home" : "الرئيسية", "item": "https://marypesca.com/" },
              { "@type": "ListItem", "position": 2, "name": locality, "item": canonical }
            ]
          }
        };

        return new HTMLRewriter()
          .on("html", { element(element) {
            element.setAttribute("lang", language);
            element.setAttribute("dir", language === "ar" ? "rtl" : "ltr");
          } })
          .on("title", { element(element) { element.setInnerContent(meta.title); } })
          .on('link[rel="canonical"]', { element(element) { element.setAttribute("href", canonical); } })
          .on('link[rel="alternate"][hreflang="es"]', { element(element) { element.setAttribute("href", "https://marypesca.com/localidades/" + slug + "/"); } })
          .on('link[rel="alternate"][hreflang="fr"]', { element(element) { element.setAttribute("href", "https://marypesca.com/fr/localites/" + slug + "/"); } })
          .on('link[rel="alternate"][hreflang="en"]', { element(element) { element.setAttribute("href", "https://marypesca.com/en/locations/" + slug + "/"); } })
          .on('link[rel="alternate"][hreflang="ar"]', { element(element) { element.setAttribute("href", "https://marypesca.com/ar/mawaqie/" + slug + "/"); } })
          .on('link[rel="alternate"][hreflang="x-default"]', { element(element) { element.setAttribute("href", "https://marypesca.com/localidades/" + slug + "/"); } })
          .on('meta[name="description"]', { element(element) { element.setAttribute("content", meta.description); } })
          .on('meta[property="og:title"]', { element(element) { element.setAttribute("content", meta.title); } })
          .on('meta[property="og:description"]', { element(element) { element.setAttribute("content", meta.description); } })
          .on('meta[property="og:url"]', { element(element) { element.setAttribute("content", canonical); } })
          .on('meta[name="twitter:title"]', { element(element) { element.setAttribute("content", meta.title); } })
          .on('meta[name="twitter:description"]', { element(element) { element.setAttribute("content", meta.description); } })
          .on("section.faq", { element(element) {
            if (dataSection.html) element.after(dataSection.html, { html: true });
          } })
          .on("head", { element(element) {
            element.append('<script type="application/ld+json">' + JSON.stringify(schema) + '</script>', { html: true });
            if (dataSection.schema) element.append('<script type="application/ld+json">' + JSON.stringify(dataSection.schema) + '</script>', { html: true });
          } })
          .transform(response);
      }
      return env.ASSETS.fetch(request);
    }

    const appUrl = new URL(request.url);
    appUrl.pathname = "/";
    const appRequest = new Request(appUrl.toString(), request);
    const response = await env.ASSETS.fetch(appRequest);
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) {
      return response;
    }

    const canonical = "https://marypesca.com/localidades/" + slug + "/";
    const title = "Previsión de pesca en " + locality + " | Mar & Pesca";
    const description = localityDescription(locality);
    const localitySeoSection = request.method === "GET"
      ? await buildLocalitySeoSection(env, request, slug, locality)
      : "";
    const localityData = request.method === "GET"
      ? await loadLocalityData(slug)
      : null;
    const localityDataSection = buildLocalityDataSection(localityData, locality, "es");
    const combinedSeoSections = [localitySeoSection, localityDataSection.html].filter(Boolean).join("");
    const schema = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "name": title,
      "description": description,
      "url": canonical,
      "inLanguage": "es",
      "isPartOf": { "@type": "WebSite", "name": "Mar & Pesca", "url": "https://marypesca.com/" },
      "about": {
        "@type": "Place",
        "name": locality,
        "address": { "@type": "PostalAddress", "addressLocality": locality, "addressCountry": "MA" }
      },
      "breadcrumb": {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Inicio", "item": "https://marypesca.com/" },
          { "@type": "ListItem", "position": 2, "name": locality, "item": canonical }
        ]
      }
    };

    return new HTMLRewriter()
      .on("title", { element(element) { element.setInnerContent(title); } })
      .on('link[rel="canonical"]', { element(element) { element.setAttribute("href", canonical); } })
      .on('link[rel="alternate"][hreflang="es"]', { element(element) { element.setAttribute("href", canonical); } })
      .on('link[rel="alternate"][hreflang="fr"]', { element(element) { element.setAttribute("href", "https://marypesca.com/fr/localites/" + slug + "/"); } })
      .on('link[rel="alternate"][hreflang="en"]', { element(element) { element.setAttribute("href", "https://marypesca.com/en/locations/" + slug + "/"); } })
      .on('link[rel="alternate"][hreflang="ar"]', { element(element) { element.setAttribute("href", "https://marypesca.com/ar/mawaqie/" + slug + "/"); } })
      .on('link[rel="alternate"][hreflang="x-default"]', { element(element) { element.setAttribute("href", canonical); } })
      .on('meta[name="description"]', { element(element) { element.setAttribute("content", description); } })
      .on('meta[property="og:title"]', { element(element) { element.setAttribute("content", title); } })
      .on('meta[property="og:description"]', { element(element) { element.setAttribute("content", description); } })
      .on('meta[property="og:url"]', { element(element) { element.setAttribute("content", canonical); } })
      .on('meta[name="twitter:title"]', { element(element) { element.setAttribute("content", title); } })
      .on('meta[name="twitter:description"]', { element(element) { element.setAttribute("content", description); } })
      .on("section.faq", { element(element) {
        if (combinedSeoSections) element.after(combinedSeoSections, { html: true });
      } })
      .on("head", { element(element) {
        element.append(
          '<script type="application/ld+json">' + JSON.stringify(schema) + '</script>',
          { html: true }
        );
        if (localityDataSection.schema) {
          element.append(
            '<script type="application/ld+json">' + JSON.stringify(localityDataSection.schema) + '</script>',
            { html: true }
          );
        }
      } })
      .transform(response);
  }
};