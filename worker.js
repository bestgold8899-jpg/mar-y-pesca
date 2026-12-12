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



const API_BASE = "https://mar-pesca-api.bestgold8899.workers.dev";
const LOCALITY_COORDINATES = {
  "mdiq":[35.684,-5.326],"martil":[35.617,-5.275],"fnideq":[35.849,-5.357],
  "tanger":[35.779,-5.813],"al-hoceima":[35.249,-3.937],"nador":[35.168,-2.928],
  "casablanca":[33.599,-7.620],"agadir":[30.427,-9.598],"dakhla":[23.684,-15.958],
  "asilah":[35.465,-6.034],"larache":[35.193,-6.156],"mehdia":[34.256,-6.672],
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
function buildLocalityDataSection(data,locality) {
  if(!data||(!data.forecast&&!data.seaTemperature))return {html:"",schema:null};
  const f=data.forecast,s=data.seaTemperature,items=[],measured=[];
  if(f) {
    if(f.temperatureMin!==null||f.temperatureMax!==null) {
      const min=f.temperatureMin===null?"—":formatMetric(f.temperatureMin)+" °C";
      const max=f.temperatureMax===null?"—":formatMetric(f.temperatureMax)+" °C";
      items.push({label:"Temperatura del aire",value:min+" – "+max,schemaValue:[f.temperatureMin,f.temperatureMax].filter(v=>v!==null).join("–"),unit:"°C",schemaName:"Air temperature"});
    }
    if(f.windMax!==null)items.push({label:"Viento máximo previsto",value:formatMetric(f.windMax)+" km/h",schemaValue:f.windMax,unit:"km/h",schemaName:"Maximum forecast wind speed"});
    if(f.gustMax!==null)items.push({label:"Racha máxima prevista",value:formatMetric(f.gustMax)+" km/h",schemaValue:f.gustMax,unit:"km/h",schemaName:"Maximum forecast wind gust"});
    if(f.precipitation!==null)items.push({label:"Precipitación prevista",value:formatMetric(f.precipitation)+" mm",schemaValue:f.precipitation,unit:"mm",schemaName:"Forecast precipitation"});
    if(f.pressure!==null)items.push({label:"Presión atmosférica media",value:formatMetric(f.pressure)+" hPa",schemaValue:f.pressure,unit:"hPa",schemaName:"Mean atmospheric pressure"});
  }
  if(s)measured.push({label:"Última temperatura del mar observada",value:formatMetric(s.temperature)+" °C",schemaValue:s.temperature,unit:"°C",schemaName:"Observed sea surface temperature"});
  if(!items.length&&!measured.length)return {html:"",schema:null};
  const makeList=list=>list.map(item=>"<div><dt>"+escapeHtml(item.label)+"</dt><dd>"+escapeHtml(item.value)+"</dd></div>").join("");
  const forecastNote=f?"<p>Fecha de la previsión: <time datetime=\""+escapeHtml(f.date)+"\">"+escapeHtml(f.date)+"</time>. Fuente: "+escapeHtml(f.source)+"."+(f.stale?" La fuente indica que esta respuesta procede de datos en caché.":"")+(f.savedAt&&Number.isFinite(Date.parse(f.savedAt))?" Última actualización registrada: <time datetime=\""+escapeHtml(f.savedAt)+"\">"+escapeHtml(f.savedAt)+"</time>.":"")+"</p>":"";
  const sstNote=s?"<p>Medición realizada el <time datetime=\""+escapeHtml(s.date)+"\">"+escapeHtml(s.date)+"</time>"+(s.source?". Fuente: "+escapeHtml(s.source):".")+" Esta es una observación, no una previsión para la fecha seleccionada.</p>":"";
  const html='<section class="seo-content" aria-labelledby="liveForecastHeading"><h2 id="liveForecastHeading">Datos disponibles de '+escapeHtml(locality)+'</h2>'+(items.length?'<h3>Previsión meteorológica</h3><dl>'+makeList(items)+'</dl>'+forecastNote:"")+(measured.length?'<h3>Observación de temperatura del mar</h3><dl>'+makeList(measured)+'</dl>'+sstNote:"")+'<p>Los datos se muestran únicamente cuando la fuente devuelve un valor válido. La previsión es orientativa y puede actualizarse; comprueba siempre las condiciones antes de salir.</p></section>';
  const variables=[...items,...measured].map(item=>({"@type":"PropertyValue",name:item.schemaName,value:item.schemaValue,unitText:item.unit}));
  const schema={"@context":"https://schema.org","@type":"Dataset","name":"Datos meteorológicos y marítimos de "+locality+" — Mar & Pesca","description":"Resumen de datos disponibles para "+locality+", Marruecos. Las mediciones observadas y los valores de previsión se identifican por separado.","spatialCoverage":{"@type":"Place","name":locality,"address":{"@type":"PostalAddress","addressLocality":locality,"addressCountry":"MA"}},"variableMeasured":variables,...(f&&(!s||s.date===f.date)?{temporalCoverage:f.date}:{})};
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
    const match = url.pathname.match(/^\/localidades\/([a-z0-9-]+)\/?$/i);
    const slug = match?.[1]?.toLowerCase();
    const locality = slug ? LOCALITIES[slug] : null;

    if (!locality || !["GET", "HEAD"].includes(request.method)) {
      return env.ASSETS.fetch(request);
    }

    // Serve the main forecast application while keeping the clean locality URL in the browser.
    const appUrl = new URL(request.url);
    appUrl.pathname = "/";
    const appRequest = new Request(appUrl.toString(), request);
    const response = await env.ASSETS.fetch(appRequest);
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) {
      return response;
    }

    const canonical = `https://marypesca.com/localidades/${slug}/`;
    const title = `Previsión de pesca en ${locality} | Mar & Pesca`;
    const description = localityDescription(locality);
    const localitySeoSection = request.method === "GET"
      ? await buildLocalitySeoSection(env, request, slug, locality)
      : "";
    const localityData = request.method === "GET" && slug !== "rabat"
      ? await loadLocalityData(slug)
      : null;
    const localityDataSection = buildLocalityDataSection(localityData, locality);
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
      .on('link[rel="alternate"][hreflang="fr"]', { element(element) { element.setAttribute("href", `https://marypesca.com/fr/localites/${slug}/`); } })
      .on('link[rel="alternate"][hreflang="en"]', { element(element) { element.setAttribute("href", `https://marypesca.com/en/locations/${slug}/`); } })
      .on('link[rel="alternate"][hreflang="ar"]', { element(element) { element.setAttribute("href", `https://marypesca.com/ar/mawaqie/${slug}/`); } })
      .on('link[rel="alternate"][hreflang="x-default"]', { element(element) { element.setAttribute("href", canonical); } })
      .on('meta[name="description"]', { element(element) { element.setAttribute("content", description); } })
      .on('meta[property="og:title"]', { element(element) { element.setAttribute("content", title); } })
      .on('meta[property="og:description"]', { element(element) { element.setAttribute("content", description); } })
      .on('meta[property="og:url"]', { element(element) { element.setAttribute("content", canonical); } })
      .on('meta[name="twitter:title"]', { element(element) { element.setAttribute("content", title); } })
      .on('meta[name="twitter:description"]', { element(element) { element.setAttribute("content", description); } })
      .on("section.faq", { element(element) {
        if (combinedSeoSections) {
          element.after(combinedSeoSections, { html: true });
        }
      } })
      .on("head", { element(element) {
        element.append(
          `<script type="application/ld+json">${JSON.stringify(schema)}</script>`,
          { html: true }
        );
        if (localityDataSection.schema) {
          element.append(
            `<script type="application/ld+json">${JSON.stringify(localityDataSection.schema)}</script>`,
            { html: true }
          );
        }
      } })
      .transform(response);
  }
};
