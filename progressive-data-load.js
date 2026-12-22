/* Progressive homepage data loading and last-valid-response fallback. */
(() => {
  "use strict";

  const CACHE_PREFIX = "mp-home-data-v2:";
  const CACHE_MAX_AGE = {
    forecast: 12 * 60 * 60 * 1000,
    waves: 12 * 60 * 60 * 1000,
    tides: 48 * 60 * 60 * 1000,
    sst: 48 * 60 * 60 * 1000
  };
  const REQUEST_TIMEOUT_MS = 12000;

  const COPY = {
    es: {
      cached: "Mostrando la última copia guardada mientras se actualizan los datos.",
      partial: "Carga parcial: alguna fuente no respondió. Se conserva la última información válida disponible.",
      failed: "No se pudieron actualizar los datos. Comprueba tu conexión e inténtalo de nuevo.",
      loading: "Consultando las fuentes de datos…",
      sourceStale: "Una o varias fuentes indican que la información guardada puede estar desactualizada.",
      sourceNames: { forecast: "previsión meteorológica", tides: "mareas", waves: "oleaje", sst: "temperatura del mar" },
      ageMin: n => `copia más antigua: hace ${n} min`,
      ageHour: n => `copia más antigua: hace ${n} h`,
      ageDay: n => `copia más antigua: hace ${n} días`
    },
    fr: {
      cached: "Dernières données enregistrées affichées pendant leur actualisation.",
      partial: "Chargement partiel : une source n’a pas répondu. Les dernières données valides disponibles sont conservées.",
      failed: "Impossible d’actualiser les données. Vérifiez votre connexion et réessayez.",
      loading: "Consultation des sources de données…",
      sourceStale: "Une ou plusieurs sources indiquent que les données enregistrées peuvent être anciennes.",
      sourceNames: { forecast: "prévisions météo", tides: "marées", waves: "houle", sst: "température de la mer" },
      ageMin: n => `copie la plus ancienne : il y a ${n} min`,
      ageHour: n => `copie la plus ancienne : il y a ${n} h`,
      ageDay: n => `copie la plus ancienne : il y a ${n} jours`
    },
    en: {
      cached: "Showing the last saved copy while the data refreshes.",
      partial: "Partial load: one or more sources did not respond. The last valid available data is retained.",
      failed: "The data could not be refreshed. Check your connection and try again.",
      loading: "Checking data sources…",
      sourceStale: "One or more sources indicate that the saved data may be outdated.",
      sourceNames: { forecast: "weather forecast", tides: "tides", waves: "waves", sst: "sea temperature" },
      ageMin: n => `oldest copy: ${n} min ago`,
      ageHour: n => `oldest copy: ${n} h ago`,
      ageDay: n => `oldest copy: ${n} days ago`
    },
    ar: {
      cached: "يتم عرض آخر نسخة محفوظة أثناء تحديث البيانات.",
      partial: "تحميل جزئي: لم تستجب بعض المصادر. تم الاحتفاظ بآخر البيانات الصحيحة المتاحة.",
      failed: "تعذر تحديث البيانات. تحقق من الاتصال وحاول مرة أخرى.",
      loading: "جارٍ الاتصال بمصادر البيانات…",
      sourceStale: "تشير بعض المصادر إلى أن البيانات المحفوظة قد تكون قديمة.",
      sourceNames: { forecast: "توقعات الطقس", tides: "المد والجزر", waves: "الأمواج", sst: "درجة حرارة البحر" },
      ageMin: n => `أقدم نسخة: منذ ${n} دقيقة`,
      ageHour: n => `أقدم نسخة: منذ ${n} ساعة`,
      ageDay: n => `أقدم نسخة: منذ ${n} يومًا`
    }
  };

  function copy() {
    return COPY[lang] || COPY.es;
  }

  function readCache(locationId) {
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + locationId);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function validEntry(cache, key) {
    const entry = cache && cache[key];
    if (!entry || !entry.data || !Number.isFinite(Number(entry.fetchedAt))) return null;
    const age = Date.now() - Number(entry.fetchedAt);
    if (age < 0 || age > CACHE_MAX_AGE[key]) return null;
    return { ...entry, age };
  }

  function writeCache(locationId, key, data, raw) {
    try {
      const cache = readCache(locationId);
      cache.version = 2;
      cache.locationId = locationId;
      const saved = raw && raw.savedAt;
      const savedAt = typeof saved === "number"
        ? (saved < 1e12 ? saved * 1000 : saved)
        : Date.parse(saved || "");
      cache[key] = {
        data,
        fetchedAt: Number.isFinite(savedAt) && savedAt <= Date.now() ? savedAt : Date.now(),
        sourceSavedAt: raw && raw.savedAt ? raw.savedAt : null,
        source: raw && raw.source ? raw.source : null,
        stale: Boolean(raw && raw.stale)
      };
      localStorage.setItem(CACHE_PREFIX + locationId, JSON.stringify(cache));
    } catch (error) {
      console.warn("Mar & Pesca: could not save local data cache.", error);
    }
  }

  function cacheAgeText(ageMs) {
    const c = copy();
    const minutes = Math.max(1, Math.floor(ageMs / 60000));
    if (minutes < 60) return c.ageMin(minutes);
    const hours = Math.floor(minutes / 60);
    if (hours < 48) return c.ageHour(hours);
    return c.ageDay(Math.floor(hours / 24));
  }

  function restoreCache(locationId) {
    const cache = readCache(locationId);
    const restored = [];
    const fields = [
      ["forecast", value => { forecast = value; }],
      ["tides", value => { tidePayload = value; }],
      ["waves", value => { wavePayload = value; }],
      ["sst", value => { window.sstPayload = value; }]
    ];

    for (const [key, apply] of fields) {
      if (locationId === "rabat" && key === "sst") continue;
      const entry = validEntry(cache, key);
      if (entry) {
        const current = key === "forecast" ? forecast
          : key === "tides" ? tidePayload
          : key === "waves" ? wavePayload
          : window.sstPayload;
        if (!current) {
          apply(entry.data);
          restored.push(entry);
        }
      }
    }

    if (forecast && Array.isArray(forecast.days) && forecast.days.length) {
      const urlDate = mpDateFromUrl(forecast.days);
      if (urlDate) selectedDate = urlDate;
      else if (!selectedDate || !forecast.days.some(day => day.date === selectedDate)) {
        selectedDate = forecast.days[0].date || "";
      }
    }

    if (restored.length) {
      const oldestAge = Math.max(...restored.map(entry => entry.age));
      const sourceStale = restored.some(entry => entry.stale);
      const message = copy().cached + " " + cacheAgeText(oldestAge) + "."
        + (sourceStale ? " " + copy().sourceStale : "");
      setStatus(message, "warning");
    }

    return restored.length;
  }

  async function fetchJsonWithTimeout(url) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null;
    try {
      const options = { headers: { Accept: "application/json" } };
      if (controller) options.signal = controller.signal;
      const response = await fetch(url, options);
      const json = await response.json().catch(() => ({}));
      if (!response.ok || json.ok === false || json.error) {
        throw new Error(json.error || `HTTP ${response.status}`);
      }
      return json;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function selectForecastDate() {
    if (!forecast || !Array.isArray(forecast.days) || !forecast.days.length) return;
    const urlDate = mpDateFromUrl(forecast.days);
    if (urlDate) selectedDate = urlDate;
    else if (!selectedDate || !forecast.days.some(day => day.date === selectedDate)) {
      selectedDate = forecast.days[0].date || "";
    }
  }

  load = async function progressiveLoad({ silent = false } = {}) {
    const locationId = $("location").value;
    const loc = LOCATIONS[locationId];
    if (!loc) return;

    const sequence = ++loadSequence;
    const locationChanged = locationId !== activeLocationId;
    activeLocationId = locationId;

    if (locationChanged) {
      forecast = null;
      tidePayload = null;
      wavePayload = null;
      window.sstPayload = null;
      selectedDate = "";
    }

    const cachedCount = restoreCache(locationId);
    try {
      renderAll();
    } catch (error) {
      console.error("Mar & Pesca cached display error:", error);
    }

    if (!silent && !cachedCount) setStatus(copy().loading);
    refreshInFlight = true;

    const base = API_BASE;
    const requests = [
      {
        key: "forecast",
        url: `${base}/api/forecast?location=${encodeURIComponent(locationId)}&lat=${loc.lat}&lng=${loc.lng}&days=7`,
        normalize: normalizeForecast,
        apply: value => { forecast = value; selectForecastDate(); },
        valid: value => Array.isArray(value.days) && value.days.length > 0
      },
      {
        key: "tides",
        url: `${base}/api/tides/month?location=${encodeURIComponent(locationId)}&lat=${loc.lat}&lng=${loc.lng}&days=37`,
        normalize: normalizeTides,
        apply: value => { tidePayload = value; },
        valid: value => Boolean(value.extremes.length || value.daily.length || value.conditions && Object.keys(value.conditions).length)
      },
      {
        key: "waves",
        url: `${base}/api/oleaje?location=${encodeURIComponent(locationId)}`,
        normalize: normalizeWaves,
        apply: value => { wavePayload = value; },
        valid: value => value.records.length > 0
      },
    ];
    if (locationId !== "rabat") {
      requests.push({
        key: "sst",
        url: `${base}/api/temperatura-mar?location=${encodeURIComponent(locationId)}`,
        normalize: normalizeSST,
        apply: value => { window.sstPayload = value; },
        valid: value => value.temperature !== null
      });
    } else {
      window.sstPayload = null;
    }

    let succeeded = 0;
    let failed = 0;
    const failedSources = [];
    let staleSources = [];

    await Promise.all(requests.map(async request => {
      try {
        const raw = await fetchJsonWithTimeout(request.url);
        if (sequence !== loadSequence || locationId !== $("location").value) return;
        const normalized = request.normalize(raw);
        if (!request.valid(normalized)) throw new Error("The source returned no usable data.");
        request.apply(normalized);
        if (raw && raw.stale) staleSources.push(request.key);
        writeCache(locationId, request.key, normalized, raw);
        succeeded += 1;
        try {
          renderAll();
        } catch (renderError) {
          console.error("Mar & Pesca progressive display error:", renderError);
        }
      } catch (error) {
        if (sequence === loadSequence && locationId === $("location").value) {
          failed += 1;
          failedSources.push(request.key);
          console.warn(`Mar & Pesca ${request.key} request failed:`, error);
        }
      }
    }));

    if (sequence !== loadSequence || locationId !== $("location").value) return;

    if (succeeded > 0) lastSuccessfulLoad = Date.now();
    const hasVisibleData = Boolean(forecast || tidePayload || wavePayload || window.sstPayload);

    if (failed > 0) {
      const failedLabels = failedSources.map(key => copy().sourceNames[key] || key).join(", ");
      const partialMessage = copy().partial + (failedLabels ? " (" + failedLabels + ")" : "");
      setStatus(hasVisibleData ? partialMessage : copy().failed, hasVisibleData ? "warning" : "error");
    } else if (succeeded === requests.length || staleSources.length > 0) {
      setStatus(tr("ok"), "ok");
    } else if (!hasVisibleData) {
      setStatus(copy().failed, "error");
    }

    refreshInFlight = false;
  };

  // The main page sets up listeners and language first; this is the first data request.
  load();
})();
