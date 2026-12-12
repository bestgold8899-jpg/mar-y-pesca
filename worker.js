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
      .on(".faq", { element(element) {
        if (localitySeoSection) {
          element.after(localitySeoSection, { html: true });
        }
      } })
      .on("head", { element(element) { element.append(
        `<script type="application/ld+json">${JSON.stringify(schema)}</script>`,
        { html: true }
      ); } })
      .transform(response);
  }
};
