/* PlantCare AI V1.2.1 module — plant profiles, Plant Doctor, care reminders,
   engine manager, IndexedDB persistence (profiles/history/reminders/meta).
   API keys are NEVER persisted: they stay in session memory only.
   Pure helpers are exported for Node tests (tests/run-tests.mjs). */
(function (global) {
  "use strict";

  /* ---------- pure helpers (tested in Node) ---------- */
  function clamp(v, lo, hi) { v = Number(v); if (!isFinite(v)) return lo; return Math.max(lo, Math.min(hi, v)); }
  function safeImgSrc(s) {
    s = String(s || "");
    return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : "";
  }
  function aggregateTop3(perImage) {
    /* perImage: array of [{idx,score},...] ranked lists → averaged ranking */
    var sums = {}, counts = {};
    (perImage || []).forEach(function (list) {
      (list || []).forEach(function (p) {
        if (!p || typeof p.idx !== "number") return;
        sums[p.idx] = (sums[p.idx] || 0) + clamp(p.score, 0, 1);
        counts[p.idx] = (counts[p.idx] || 0) + 1;
      });
    });
    var n = Math.max(1, (perImage || []).length);
    return Object.keys(sums).map(function (k) {
      return { idx: Number(k), score: sums[k] / n, seenIn: counts[k] };
    }).sort(function (a, b) { return b.score - a.score; }).slice(0, 3);
  }
  function nextDue(fromISO, intervalDays) {
    var d = new Date(fromISO); if (isNaN(d)) d = new Date();
    d.setDate(d.getDate() + Math.round(clamp(intervalDays, 1, 365)));
    return d.toISOString();
  }
  function isDue(reminder, now) {
    if (!reminder || reminder.enabled === false) return false;
    var due = new Date(reminder.nextDue).getTime();
    return isFinite(due) && due <= (now || Date.now());
  }
  function validateReminder(r) {
    if (!r || typeof r !== "object") return "invalid";
    if (["watering", "fertilizing", "light", "custom"].indexOf(r.type) < 0) return "type";
    if (!(Number(r.intervalDays) >= 1 && Number(r.intervalDays) <= 365)) return "interval";
    if (r.type === "custom" && !String(r.title || "").trim()) return "title";
    return null;
  }
  function shouldFallback(opts) {
    /* Controlled fallback: only when enabled, cloud was chosen, and the
       failure is not a bad-key problem the user must fix first. */
    if (!opts || !opts.enabled) return false;
    if (!opts.cloudProvider) return false;
    if (opts.errorStatus === 401 || opts.errorStatus === 403) return false;
    return true;
  }
  function categoryOf(labelCategory, resultCategory) {
    var c = resultCategory || labelCategory || "unknown";
    return ["healthy", "fungal", "bacterial", "viral", "pest", "nutrient", "environmental", "disease", "unknown"].indexOf(c) > -1 ? c : "unknown";
  }
  function doctorRuleAnswer(ctx, question, lang) {
    /* Honest local answer from stored data only — no invented diagnosis. */
    var fr = lang === "fr";
    var lines = [];
    var name = ctx && ctx.profile ? ctx.profile.name : (fr ? "votre plante" : "your plant");
    var last = ctx && ctx.diagnoses && ctx.diagnoses[0];
    lines.push(fr ? ("Pour " + name + ", voici ce que je sais de vos données enregistrées :")
                  : ("For " + name + ", here is what your saved data actually says:"));
    if (last) {
      lines.push((fr ? "Dernier diagnostic (" : "Latest diagnosis (") +
        String(last.date || "").slice(0, 10) + ") : " + (last.diagnosis || "—") +
        (last.confidence != null ? (" · " + (fr ? "confiance " : "confidence ") + last.confidence + "%") : "") + ".");
      if (last.category) lines.push((fr ? "Catégorie probable : " : "Likely category: ") + last.category + ".");
    } else {
      lines.push(fr ? "Aucun diagnostic enregistré pour cette plante. Lancez un diagnostic photo d'abord — je ne peux pas deviner l'état sans image."
                    : "No diagnosis saved for this plant yet. Run a photo diagnosis first — I can't guess its condition without an image.");
    }
    if (ctx && ctx.profile && ctx.profile.wateringLog && ctx.profile.wateringLog.length) {
      lines.push((fr ? "Dernier arrosage noté : " : "Last watering logged: ") +
        String(ctx.profile.wateringLog[ctx.profile.wateringLog.length - 1]).slice(0, 10) + ".");
    }
    if (ctx && ctx.dueReminders && ctx.dueReminders.length) {
      lines.push((fr ? "Rappels en retard : " : "Overdue reminders: ") +
        ctx.dueReminders.map(function (r) { return r.title || r.type; }).join(", ") + ".");
    }
    var q = String(question || "").toLowerCase();
    if (/water|arros|eau|soif/.test(q)) {
      lines.push(fr ? "Arrosage : vérifiez l'humidité du sol au doigt (2–3 cm) avant d'arroser ; un calendrier fixe ne convient pas à toutes les plantes."
                    : "Watering: check soil moisture with a finger (2–3 cm deep) before watering; a fixed schedule does not fit every plant.");
    } else if (/yellow|jaun|pale|pâle/.test(q)) {
      lines.push(fr ? "Jaunissement : souvent eau, lumière ou nutrition plutôt qu'une maladie. Comparez avec le dernier diagnostic et photographiez une feuille de près."
                    : "Yellowing: often water, light or nutrition rather than disease. Compare with the latest diagnosis and photograph one leaf up close.");
    } else if (/spot|tache|brown|brun/.test(q)) {
      lines.push(fr ? "Taches : retirez les feuilles très touchées, arrosez au pied le matin, et rephotographiez dans quelques jours pour suivre l'évolution."
                    : "Spots: remove badly hit leaves, water at the base in the morning, and re-photograph in a few days to track change.");
    }
    lines.push(fr ? "Réponse locale basée sur vos données — incertaine par nature. Ajoutez une clé Gemini/Groq dans Réglages pour un avis IA contextualisé, ou demandez à un agronome local en cas de doute."
                  : "Local answer based on your saved data — uncertain by nature. Add a Gemini/Groq key in Settings for a contextual AI opinion, or ask a local agronomist when in doubt.");
    return lines.join("\n");
  }

  /* ---------- local-server engines: Ollama + OpenAI-compatible (V1.2.1) ---------- */
  function validateEndpoint(raw, fallback) {
    /* Returns normalized base URL or null. http/https only, no credentials,
       no query/fragment; trailing slashes stripped. */
    var v = String(raw == null ? "" : raw).trim() || String(fallback || "");
    if (!v) return null;
    var u;
    try { u = new URL(v); } catch (e) { return null; }
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname || u.username || u.password) return null;
    return (u.origin + u.pathname).replace(/\/+$/, "");
  }
  function endpointError(provider) {
    var e = new Error("invalid endpoint"); e.kind = "endpoint"; e.provider = provider; return e;
  }
  function buildOllamaPayload(model, prompt, imagesB64) {
    return { model: String(model || "llava"), stream: false, format: "json",
      options: { temperature: 0.4 },
      messages: [{ role: "user", content: String(prompt || ""),
        images: (imagesB64 || []).slice(0, 4) }] };
  }
  function buildLocalServerPayload(model, prompt, imageDataUrls, useJsonFormat) {
    var content = [{ type: "text", text: String(prompt || "") }].concat(
      (imageDataUrls || []).slice(0, 4).map(function (u) {
        return { type: "image_url", image_url: { url: u } }; }));
    var payload = { model: String(model || ""), temperature: 0.4,
      max_tokens: 4096, messages: [{ role: "user", content: content }] };
    if (useJsonFormat) payload.response_format = { type: "json_object" };
    return payload;
  }
  function ollamaText(data) {
    if (data && data.message && typeof data.message.content === "string")
      return data.message.content;
    if (data && typeof data.response === "string") return data.response;
    return "";
  }
  function openAiText(data) {
    try {
      var c = data.choices[0].message.content;
      if (typeof c === "string") return c;
      if (Array.isArray(c)) return c.map(function (x) { return x.text || ""; }).join("");
    } catch (e) {}
    return "";
  }
  function parseOllamaModels(data) {
    return ((data && data.models) || []).map(function (m) { return String(m.name || m.model || ""); })
      .filter(Boolean);
  }
  function parseOpenAiModels(data) {
    return ((data && data.data) || []).map(function (m) { return String(m.id || ""); }).filter(Boolean);
  }
  function modelListed(models, wanted) {
    wanted = String(wanted || "").trim().toLowerCase();
    if (!wanted) return false;
    return (models || []).some(function (m) {
      m = String(m).toLowerCase();
      return m === wanted || m.split(":")[0] === wanted.split(":")[0];
    });
  }
  var pure = { clamp: clamp, safeImgSrc: safeImgSrc, aggregateTop3: aggregateTop3,
    nextDue: nextDue, isDue: isDue, validateReminder: validateReminder,
    shouldFallback: shouldFallback, categoryOf: categoryOf, doctorRuleAnswer: doctorRuleAnswer,
    validateEndpoint: validateEndpoint, buildOllamaPayload: buildOllamaPayload,
    buildLocalServerPayload: buildLocalServerPayload, ollamaText: ollamaText,
    openAiText: openAiText, parseOllamaModels: parseOllamaModels,
    parseOpenAiModels: parseOpenAiModels, modelListed: modelListed };
  if (typeof module !== "undefined" && module.exports) { module.exports = pure; }
  global.PC12 = pure;
  if (typeof document === "undefined") return;

  /* ---------- browser app ---------- */
  var L = {
    en: { plants: "My plants", plantsSub: "Profiles, care reminders and the Plant Doctor — saved on this device only.",
      addPlant: "Add plant", editPlant: "Edit", deletePlant: "Delete", save: "Save", cancel: "Cancel",
      name: "Plant name", category: "Category", notes: "Care notes", created: "Added",
      catHouseplant: "Houseplant", catVegetable: "Vegetable", catFruit: "Fruit tree", catHerb: "Herb", catFlower: "Flower", catOther: "Other",
      photo: "Photo (optional)", observations: "Health observations", addObservation: "Add observation",
      observationPh: "New spots on lower leaves…", wateringLog: "Watering log", wateredNow: "Watered now",
      diagnoses: "diagnoses", noPlants: "No plant profiles yet. Add your first plant to track its health, reminders and history.",
      doctor: "Plant Doctor", doctorSub: "Ask about a plant. Uses its profile, past diagnoses and care history. With Ollama/local server selected, or a Gemini/Groq key, it asks that engine; otherwise it answers locally from your saved data.",
      doctorPh: "Why are the lower leaves yellowing?", ask: "Ask", doctorThinking: "Thinking…",
      doctorNoPlant: "Add a plant profile first, then ask the Doctor about it.",
      reminders: "Care reminders", remindersSub: "Your schedule, your intervals — nothing is forced. Reminders show here when due; browser notifications only if you allow them.",
      addReminder: "Add reminder", remType: "Type", remWatering: "Watering", remFertilizing: "Fertilizing",
      remLight: "Light check", remCustom: "Custom", remTitle: "Title", remEvery: "Every (days)",
      remNext: "Next due", remEnabled: "Enabled", remDone: "Done", remDue: "Due now",
      remDisableAll: "Pause all reminders", remEnableAll: "Resume reminders",
      notify: "Allow notifications", notifyOn: "Notifications allowed", notifyOff: "Notifications not allowed — reminders still show in the app.",
      dueBanner: "{n} care reminder(s) due", openPlants: "Open My plants",
      engineManager: "Engine manager", engineManagerSub: "Active engine, connection status and controlled fallback. PlantCare never switches engines silently — any fallback is explained in the result.",
      active: "Active", test: "Test", ready: "Ready", needsKey: "Needs your key", offline: "Offline",
      fallbackToggle: "If Gemini/Groq/Ollama/local server fails, fall back to Local and explain why in the result",
      fallbackNote: "{provider} failed ({reason}), so this result comes from the Local engine instead. Your photo was not re-sent anywhere.",
      multiHint: "Add up to 4 photos of the same plant — different leaves/angles improve reliability.",
      addMore: "Add more photos", photosCount: "{n} photo(s) ready",
      top3Title: "Top 3 possibilities", confidenceNote: "Confidence is the model's own estimate from the photo(s), not a lab result. Close scores mean look-alike conditions — check the alternatives before treating.",
      catDisease: "Disease", catNutrient: "Nutrient / feeding", catEnvironmental: "Environmental stress",
      catFungal: "Fungal disease", catBacterial: "Bacterial disease", catViral: "Viral disease",
      catPest: "Pest", catHealthy: "Healthy", catUnknown: "Uncertain category",
      insufficient: "This photo may not be enough for a reliable answer.",
      profileForDiag: "Link to plant profile", noProfile: "No profile",
      savedDevice: "Saved on this device", deleteConfirm: "Delete this plant profile? Its linked diagnoses stay in History.",
      reminderSaved: "Reminder saved", plantSaved: "Plant saved", plantDeleted: "Plant deleted",
      watered: "Watering logged", observationSaved: "Observation added",
      modelIntegrity: "Model integrity", integrityOk: "SHA-256 verified", integrityPending: "Verified on first load",
      version: "Version 1.2.1" },
    fr: { plants: "Mes plantes", plantsSub: "Profils, rappels de soin et Plant Doctor — enregistrés sur cet appareil uniquement.",
      addPlant: "Ajouter une plante", editPlant: "Modifier", deletePlant: "Supprimer", save: "Enregistrer", cancel: "Annuler",
      name: "Nom de la plante", category: "Catégorie", notes: "Notes de soin", created: "Ajoutée le",
      catHouseplant: "Plante d'intérieur", catVegetable: "Légume", catFruit: "Arbre fruitier", catHerb: "Aromate", catFlower: "Fleur", catOther: "Autre",
      photo: "Photo (optionnel)", observations: "Observations de santé", addObservation: "Ajouter une observation",
      observationPh: "Nouvelles taches sur les feuilles du bas…", wateringLog: "Historique d'arrosage", wateredNow: "Arrosée maintenant",
      diagnoses: "diagnostics", noPlants: "Aucun profil de plante. Ajoutez votre première plante pour suivre sa santé, ses rappels et son historique.",
      doctor: "Plant Doctor", doctorSub: "Posez une question sur une plante. Utilise son profil, ses diagnostics passés et son historique de soin. Avec Ollama/serveur local sélectionné, ou une clé Gemini/Groq, il interroge ce moteur ; sinon il répond localement depuis vos données.",
      doctorPh: "Pourquoi les feuilles du bas jaunissent-elles ?", ask: "Demander", doctorThinking: "Réflexion…",
      doctorNoPlant: "Ajoutez d'abord un profil de plante, puis interrogez le Doctor.",
      reminders: "Rappels de soin", remindersSub: "Votre rythme, vos intervalles — rien n'est imposé. Les rappels s'affichent ici à échéance ; notifications navigateur seulement si vous les autorisez.",
      addReminder: "Ajouter un rappel", remType: "Type", remWatering: "Arrosage", remFertilizing: "Fertilisation",
      remLight: "Contrôle lumière", remCustom: "Personnalisé", remTitle: "Titre", remEvery: "Tous les (jours)",
      remNext: "Prochaine échéance", remEnabled: "Activé", remDone: "Fait", remDue: "À faire",
      remDisableAll: "Mettre les rappels en pause", remEnableAll: "Reprendre les rappels",
      notify: "Autoriser les notifications", notifyOn: "Notifications autorisées", notifyOff: "Notifications non autorisées — les rappels restent visibles dans l'app.",
      dueBanner: "{n} rappel(s) de soin à faire", openPlants: "Ouvrir Mes plantes",
      engineManager: "Gestionnaire de moteurs", engineManagerSub: "Moteur actif, état de connexion et repli contrôlé. PlantCare ne change jamais de moteur en silence — tout repli est expliqué dans le résultat.",
      active: "Actif", test: "Tester", ready: "Prêt", needsKey: "Clé requise", offline: "Hors ligne",
      fallbackToggle: "Si Gemini/Groq/Ollama/serveur local échoue, basculer sur Local et expliquer pourquoi dans le résultat",
      fallbackNote: "{provider} a échoué ({reason}) : ce résultat vient donc du moteur Local. Votre photo n'a pas été renvoyée ailleurs.",
      multiHint: "Ajoutez jusqu'à 4 photos de la même plante — feuilles/angles différents = plus fiable.",
      addMore: "Ajouter des photos", photosCount: "{n} photo(s) prête(s)",
      top3Title: "3 possibilités principales", confidenceNote: "La confiance est l'estimation du modèle depuis la/les photo(s), pas un résultat de laboratoire. Des scores proches = maladies ressemblantes — vérifiez les alternatives avant de traiter.",
      catDisease: "Maladie", catNutrient: "Nutrition / fertilisation", catEnvironmental: "Stress environnemental",
      catFungal: "Maladie fongique", catBacterial: "Maladie bactérienne", catViral: "Maladie virale",
      catPest: "Ravageur", catHealthy: "Saine", catUnknown: "Catégorie incertaine",
      insufficient: "Cette photo ne suffit peut-être pas pour une réponse fiable.",
      profileForDiag: "Lier à un profil de plante", noProfile: "Aucun profil",
      savedDevice: "Enregistré sur cet appareil", deleteConfirm: "Supprimer ce profil ? Ses diagnostics liés restent dans l'Historique.",
      reminderSaved: "Rappel enregistré", plantSaved: "Plante enregistrée", plantDeleted: "Plante supprimée",
      watered: "Arrosage noté", observationSaved: "Observation ajoutée",
      modelIntegrity: "Intégrité du modèle", integrityOk: "SHA-256 vérifié", integrityPending: "Vérifié au premier chargement",
      version: "Version 1.2.1" }
  };
  function tt(k, vars) {
    var s = (L[state.lang] && L[state.lang][k]) || L.en[k] || k;
    if (vars) Object.keys(vars).forEach(function (v) { s = s.split("{" + v + "}").join(vars[v]); });
    return s;
  }
  global.PC12.t = tt;

  state.profiles = []; state.reminders = [];
  state.fallbackEnabled = true; state.remindersEnabled = true;
  state.selectedProfileId = ""; state.doctorProfileId = "";

  /* ---------- IndexedDB persistence (no API keys, ever) ---------- */
  var DB_NAME = "plantcare-ai-v12", dbPromise = null;
  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!global.indexedDB) { reject(new Error("no indexeddb")); return; }
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        ["profiles", "history", "reminders", "meta"].forEach(function (s) {
          if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: "id" });
        });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbPromise;
  }
  function idbAll(store) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var rq = db.transaction(store, "readonly").objectStore(store).getAll();
        rq.onsuccess = function () { resolve(rq.result || []); };
        rq.onerror = function () { reject(rq.error); };
      });
    }).catch(function () {
      try { return JSON.parse(localStorage.getItem("pc12-" + store) || "[]"); } catch (e) { return []; }
    });
  }
  function idbPutAll(store, items) {
    var clean = (items || []).map(function (it) {
      var c = {}; Object.keys(it).forEach(function (k) {
        if (/key/i.test(k) && k !== "id") return; /* never persist keys */
        c[k] = it[k];
      }); return c;
    });
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, "readwrite"), os = tx.objectStore(store);
        os.clear();
        clean.forEach(function (it) { os.put(it); });
        tx.oncomplete = resolve; tx.onerror = function () { reject(tx.error); };
      });
    }).catch(function () {
      try { localStorage.setItem("pc12-" + store, JSON.stringify(clean)); } catch (e) {}
    });
  }
  var saveTimers = {};
  function persist(store, items) {
    clearTimeout(saveTimers[store]);
    saveTimers[store] = setTimeout(function () { idbPutAll(store, items); }, 250);
  }
  function persistAll() {
    persist("profiles", state.profiles);
    persist("reminders", state.reminders);
    persist("history", state.history.slice(0, 50));
    persist("meta", [{ id: "settings", consent: !!state.consent, lang: state.lang,
      engine: state.engine, compareProvider: state.compareProvider, model: state.model,
      ollamaUrl: state.ollamaUrl, ollamaModel: state.ollamaModel,
      localServerUrl: state.localServerUrl, localServerModel: state.localServerModel,
      fallbackEnabled: state.fallbackEnabled, remindersEnabled: state.remindersEnabled }]);
  }
  global.PC12.persistAll = persistAll;

  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function profileById(id) { return state.profiles.filter(function (p) { return p.id === id; })[0] || null; }
  function diagnosesFor(profileId) {
    return state.history.filter(function (e) { return e.profileId === profileId; })
      .map(function (e) {
        return { date: e.date, diagnosis: entryDiagnosis(e),
          confidence: e.result ? e.result.confidence : (e.local ? Math.round(e.local.top3[0].score * 100) : null),
          category: e.result ? (e.result.conditionCategory || "") :
            (e.local ? localLabel(e.local.top3[0].idx).category : "") };
      });
  }

  /* ---------- rendering: plants / doctor / reminders ---------- */
  var editingProfileId = null, editingReminderId = null;
  function catLabel(c) {
    return tt({ houseplant: "catHouseplant", vegetable: "catVegetable", fruit: "catFruit",
      herb: "catHerb", flower: "catFlower", other: "catOther" }[c] || "catOther");
  }
  function renderPlants() {
    var box = $("plantsList"); if (!box) return;
    if (!state.profiles.length) {
      box.innerHTML = '<div class="empty"><strong>' + esc(tt("plants")) + "</strong><p>" + esc(tt("noPlants")) + "</p></div>";
    } else {
      box.innerHTML = '<div class="plants-grid">' + state.profiles.map(function (p) {
        var img = safeImgSrc(p.image);
        var n = diagnosesFor(p.id).length;
        var lastWater = p.wateringLog && p.wateringLog.length ? p.wateringLog[p.wateringLog.length - 1].slice(0, 10) : "—";
        return '<article class="plant-card" data-plant="' + esc(p.id) + '">' +
          (img ? '<img src="' + img + '" alt="">' : '<div class="plant-ph" aria-hidden="true">🌿</div>') +
          "<h3>" + esc(p.name) + "</h3>" +
          '<p class="help">' + esc(catLabel(p.category)) + " · " + esc(tt("created")) + " " + esc(String(p.createdAt || "").slice(0, 10)) +
          "<br>" + n + " " + esc(tt("diagnoses")) + " · 💧 " + esc(lastWater) + "</p>" +
          (p.notes ? '<p class="help">✎ ' + esc(p.notes) + "</p>" : "") +
          (p.observations && p.observations.length ?
            "<ul>" + p.observations.slice(-3).map(function (o) {
              return "<li>" + esc(String(o.date || "").slice(0, 10)) + " — " + esc(o.text) + "</li>"; }).join("") + "</ul>" : "") +
          '<div class="key-actions">' +
          '<button type="button" class="btn btn-sm btn-green" data-act="water">' + esc(tt("wateredNow")) + "</button>" +
          '<button type="button" class="btn btn-sm" data-act="observe">' + esc(tt("addObservation")) + "</button>" +
          '<button type="button" class="btn btn-sm btn-yellow" data-act="edit">' + esc(tt("editPlant")) + "</button>" +
          '<button type="button" class="btn btn-sm btn-coral" data-act="delete">' + esc(tt("deletePlant")) + "</button>" +
          "</div></article>";
      }).join("") + "</div>";
    }
    box.querySelectorAll("[data-plant]").forEach(function (card) {
      var id = card.getAttribute("data-plant");
      card.querySelectorAll("[data-act]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var p = profileById(id); if (!p) return;
          var act = btn.getAttribute("data-act");
          if (act === "water") {
            p.wateringLog = p.wateringLog || []; p.wateringLog.push(new Date().toISOString());
            persistAll(); renderPlants(); toast(tt("watered"));
          } else if (act === "observe") {
            var text = prompt(tt("addObservation"), "");
            if (text && text.trim()) {
              p.observations = p.observations || [];
              p.observations.push({ date: new Date().toISOString(), text: text.trim().slice(0, 500) });
              persistAll(); renderPlants(); toast(tt("observationSaved"));
            }
          } else if (act === "edit") { openProfileForm(p); }
          else if (act === "delete") {
            confirmModal(tt("deletePlant"), tt("deleteConfirm"), tt("deletePlant"), function () {
              state.profiles = state.profiles.filter(function (x) { return x.id !== id; });
              state.reminders = state.reminders.filter(function (r) { return r.profileId !== id; });
              persistAll(); renderAllV12(); toast(tt("plantDeleted"));
            });
          }
        });
      });
    });
    renderProfileSelects();
  }
  function renderProfileSelects() {
    [["profileSel", state.selectedProfileId], ["doctorProfileSel", state.doctorProfileId],
     ["reminderProfileSel", ""]].forEach(function (pair) {
      var sel = $(pair[0]); if (!sel) return;
      var cur = sel.value || pair[1];
      sel.innerHTML = '<option value="">' + esc(tt("noProfile")) + "</option>" +
        state.profiles.map(function (p) {
          return '<option value="' + esc(p.id) + '">' + esc(p.name) + "</option>"; }).join("");
      sel.value = profileById(cur) ? cur : "";
    });
  }
  function openProfileForm(p) {
    editingProfileId = p ? p.id : null;
    $("profileForm").hidden = false;
    $("pfName").value = p ? p.name : "";
    $("pfCategory").value = p ? p.category : "houseplant";
    $("pfNotes").value = p ? (p.notes || "") : "";
    $("pfName").focus();
    $("profileForm").scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function wireProfileForm() {
    $("addPlantBtn").addEventListener("click", function () { openProfileForm(null); });
    $("pfCancel").addEventListener("click", function () { $("profileForm").hidden = true; });
    $("pfSave").addEventListener("click", function () {
      var name = $("pfName").value.trim().slice(0, 80);
      if (!name) { $("pfName").focus(); return; }
      var file = $("pfPhoto").files && $("pfPhoto").files[0];
      function finish(image) {
        if (editingProfileId) {
          var p = profileById(editingProfileId);
          if (p) { p.name = name; p.category = $("pfCategory").value;
            p.notes = $("pfNotes").value.trim().slice(0, 1000);
            if (image) p.image = image; }
        } else {
          state.profiles.unshift({ id: uid("p"), name: name, category: $("pfCategory").value,
            notes: $("pfNotes").value.trim().slice(0, 1000), image: image || "",
            createdAt: new Date().toISOString(), observations: [], wateringLog: [] });
        }
        $("profileForm").hidden = true; $("pfPhoto").value = "";
        persistAll(); renderAllV12(); toast(tt("plantSaved"));
      }
      if (file && file.size <= 20 * 1024 * 1024 && /^image\//.test(file.type)) {
        var url = URL.createObjectURL(file), img = new Image();
        img.onload = function () {
          var s = Math.min(1, 480 / Math.max(img.naturalWidth, img.naturalHeight));
          var cv = document.createElement("canvas");
          cv.width = Math.max(1, Math.round(img.naturalWidth * s));
          cv.height = Math.max(1, Math.round(img.naturalHeight * s));
          cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
          URL.revokeObjectURL(url); finish(cv.toDataURL("image/jpeg", 0.8));
        };
        img.onerror = function () { URL.revokeObjectURL(url); finish(""); };
        img.src = url;
      } else finish("");
    });
  }

  function renderReminders() {
    var box = $("remindersList"); if (!box) return;
    var due = state.remindersEnabled ? state.reminders.filter(function (r) { return isDue(r); }) : [];
    var banner = $("dueBanner");
    if (banner) {
      banner.hidden = !due.length;
      banner.innerHTML = due.length ? "<strong>⏰ " + esc(tt("dueBanner", { n: due.length })) + "</strong> " +
        esc(due.map(function (r) { return r.title || tt("rem" + r.type[0].toUpperCase() + r.type.slice(1)); }).join(", ")) +
        ' <button type="button" class="btn btn-sm btn-yellow" id="dueOpen">' + esc(tt("openPlants")) + "</button>" : "";
      var ob = $("dueOpen"); if (ob) ob.addEventListener("click", function () { showView("plants"); });
    }
    $("remindersToggle").textContent = state.remindersEnabled ? tt("remDisableAll") : tt("remEnableAll");
    if (!state.reminders.length) { box.innerHTML = '<p class="help">' + esc(tt("remindersSub")) + "</p>"; return; }
    box.innerHTML = state.reminders.map(function (r) {
      var p = profileById(r.profileId);
      var title = r.title || tt("rem" + r.type[0].toUpperCase() + r.type.slice(1));
      var dueNow = state.remindersEnabled && isDue(r);
      return '<div class="reminder-row' + (dueNow ? " due" : "") + '" data-rem="' + esc(r.id) + '">' +
        "<span><strong>" + esc(title) + "</strong>" + (p ? " · " + esc(p.name) : "") +
        "<br><small>" + esc(tt("remEvery")) + " " + r.intervalDays + " · " + esc(tt("remNext")) + " " +
        esc(String(r.nextDue || "").slice(0, 10)) + (dueNow ? " · ⏰ " + esc(tt("remDue")) : "") + "</small></span>" +
        '<span class="key-actions">' +
        '<button type="button" class="btn btn-sm btn-green" data-ract="done">' + esc(tt("remDone")) + "</button>" +
        '<button type="button" class="btn btn-sm" data-ract="toggle">' + esc(tt("remEnabled")) + ": " + (r.enabled === false ? "✗" : "✓") + "</button>" +
        '<button type="button" class="btn btn-sm btn-yellow" data-ract="edit">' + esc(tt("editPlant")) + "</button>" +
        '<button type="button" class="btn btn-sm btn-coral" data-ract="delete">' + esc(tt("deletePlant")) + "</button>" +
        "</span></div>";
    }).join("");
    box.querySelectorAll("[data-rem]").forEach(function (row) {
      var id = row.getAttribute("data-rem");
      row.querySelectorAll("[data-ract]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var r = state.reminders.filter(function (x) { return x.id === id; })[0]; if (!r) return;
          var act = btn.getAttribute("data-ract");
          if (act === "done") {
            r.nextDue = nextDue(new Date().toISOString(), r.intervalDays);
            if (r.type === "watering" && r.profileId) {
              var p = profileById(r.profileId);
              if (p) { p.wateringLog = p.wateringLog || []; p.wateringLog.push(new Date().toISOString()); }
            }
          } else if (act === "toggle") { r.enabled = r.enabled === false ? true : false; }
          else if (act === "delete") { state.reminders = state.reminders.filter(function (x) { return x.id !== id; }); }
          else if (act === "edit") {
            editingReminderId = id; $("reminderForm").hidden = false;
            $("rfType").value = r.type; $("rfTitle").value = r.title || "";
            $("rfInterval").value = r.intervalDays; $("rfProfileSel").value = r.profileId || "";
            return;
          }
          persistAll(); renderAllV12();
        });
      });
    });
  }
  function wireReminders() {
    $("addReminderBtn").addEventListener("click", function () {
      editingReminderId = null; $("reminderForm").hidden = false; renderProfileSelects();
    });
    $("rfCancel").addEventListener("click", function () { $("reminderForm").hidden = true; });
    $("rfSave").addEventListener("click", function () {
      var r = { type: $("rfType").value, title: $("rfTitle").value.trim().slice(0, 80),
        intervalDays: Math.round(clamp($("rfInterval").value, 1, 365)),
        profileId: $("rfProfileSel").value || "", enabled: true };
      if (validateReminder(r)) { toast(tt("reminders")); return; }
      if (editingReminderId) {
        var old = state.reminders.filter(function (x) { return x.id === editingReminderId; })[0];
        if (old) { Object.assign(old, r); }
      } else {
        r.id = uid("r"); r.nextDue = nextDue(new Date().toISOString(), r.intervalDays);
        state.reminders.push(r);
      }
      $("reminderForm").hidden = true; persistAll(); renderAllV12(); toast(tt("reminderSaved"));
    });
    $("remindersToggle").addEventListener("click", function () {
      state.remindersEnabled = !state.remindersEnabled; persistAll(); renderReminders();
    });
    $("notifyBtn").addEventListener("click", function () {
      if (!("Notification" in global)) { toast(tt("notifyOff")); return; }
      Notification.requestPermission().then(function (perm) {
        toast(perm === "granted" ? tt("notifyOn") : tt("notifyOff")); checkDue(true);
      });
    });
  }
  var notifiedIds = {};
  function checkDue(force) {
    renderReminders();
    if (!state.remindersEnabled || !("Notification" in global) || Notification.permission !== "granted") return;
    state.reminders.filter(function (r) { return isDue(r); }).forEach(function (r) {
      var key = r.id + r.nextDue;
      if (notifiedIds[key] && !force) return;
      notifiedIds[key] = true;
      try { new Notification("PlantCare AI", { body: (r.title || r.type) + " — " + tt("remDue") }); } catch (e) {}
    });
  }

  /* ---------- Plant Doctor ---------- */
  function doctorContext(profileId) {
    var p = profileById(profileId);
    return { profile: p, diagnoses: p ? diagnosesFor(p.id) : [],
      dueReminders: state.reminders.filter(function (r) {
        return isDue(r) && (!p || r.profileId === p.id); }) };
  }
  function askDoctor() {
    var q = $("doctorInput").value.trim().slice(0, 1000);
    var pid = $("doctorProfileSel").value;
    var out = $("doctorAnswer");
    if (!pid || !profileById(pid)) { out.textContent = tt("doctorNoPlant"); return; }
    if (!q) { $("doctorInput").focus(); return; }
    var ctx = doctorContext(pid);
    var provider = (state.engine === "ollama" || state.engine === "localserver")
      ? state.engine
      : (state.geminiKey ? "gemini" : (state.groqKey ? "groq" : null));
    var localProvider = provider === "ollama" || provider === "localserver";
    if (!provider || (!navigator.onLine && !localProvider)) {
      out.textContent = doctorRuleAnswer(ctx, q, state.lang); return;
    }
    out.textContent = tt("doctorThinking");
    var langName = state.lang === "fr" ? "French" : "English";
    var prompt = "You are PlantCare AI's Plant Doctor. Answer in " + langName +
      ", practical and honest about uncertainty; never claim a confirmed diagnosis.\n" +
      "Plant profile: " + JSON.stringify({ name: ctx.profile.name, category: ctx.profile.category,
        notes: ctx.profile.notes, observations: (ctx.profile.observations || []).slice(-5),
        wateringLog: (ctx.profile.wateringLog || []).slice(-5) }) + "\n" +
      "Past diagnoses: " + JSON.stringify(ctx.diagnoses.slice(0, 5)) + "\n" +
      "Due reminders: " + JSON.stringify(ctx.dueReminders.map(function (r) { return r.title || r.type; })) + "\n" +
      "Question: " + q;
    var req = localProvider
      ? callLocalText(provider, prompt)
      : provider === "gemini"
      ? fetchWithRetry("https://generativelanguage.googleapis.com/v1beta/models/" + state.model + ":generateContent",
          { method: "POST", provider: "gemini",
            headers: { "x-goog-api-key": state.geminiKey, "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.4, maxOutputTokens: 2048 } }) })
          .then(function (d) { return d.candidates[0].content.parts.map(function (x) { return x.text || ""; }).join(""); })
      : fetchWithRetry("https://api.groq.com/openai/v1/chat/completions",
          { method: "POST", provider: "groq",
            headers: { "Authorization": "Bearer " + state.groqKey, "Content-Type": "application/json" },
            body: JSON.stringify({ model: GROQ_MODEL, temperature: 0.4, max_completion_tokens: 2048,
              messages: [{ role: "user", content: prompt }] }) })
          .then(function (d) { return d.choices[0].message.content || ""; });
    req.then(function (text) {
      out.textContent = String(text || "").trim() || doctorRuleAnswer(ctx, q, state.lang);
    }).catch(function () {
      out.textContent = doctorRuleAnswer(ctx, q, state.lang);
    });
  }

  /* ---------- engine manager ---------- */
  function renderEngineManager() {
    var box = $("engineManagerRows"); if (!box) return;
    var rows = [
      { id: "local", name: "Local", status: tt("ready") + (global.__modelIntegrityOk ? " · " + tt("integrityOk") : ""),
        active: state.engine === "local" || state.engine === "compare" },
      { id: "gemini", name: "Gemini · " + MODEL_NAMES[state.model],
        status: !navigator.onLine ? tt("offline") : (state.geminiKey ? tt("ready") : tt("needsKey")),
        active: state.engine === "gemini" || (state.engine === "compare" && state.compareProvider === "gemini") },
      { id: "groq", name: "Groq · Qwen3.8-27B",
        status: !navigator.onLine ? tt("offline") : (state.groqKey ? tt("ready") : tt("needsKey")),
        active: state.engine === "groq" || (state.engine === "compare" && state.compareProvider === "groq") },
      { id: "ollama", name: "Ollama · " + (state.ollamaModel || "llava"),
        status: state.ollamaUrl,
        active: state.engine === "ollama" || (state.engine === "compare" && state.compareProvider === "ollama") },
      { id: "localserver", name: providerName("localserver") + " · " + (state.localServerModel || "—"),
        status: state.localServerUrl,
        active: state.engine === "localserver" || (state.engine === "compare" && state.compareProvider === "localserver") }
    ];
    box.innerHTML = rows.map(function (r) {
      return '<div class="engine-row"><span><strong>' + esc(r.name) + "</strong> · " + esc(r.status) +
        (r.active ? ' <span class="chip">' + esc(tt("active")) + "</span>" : "") + "</span>" +
        '<button type="button" class="btn btn-sm" data-etest="' + r.id + '">' + esc(tt("test")) + "</button></div>";
    }).join("");
    box.querySelectorAll("[data-etest]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-etest");
        var target = id === "local" ? $("testLocalBtn") : id === "gemini" ? $("testGeminiKey")
          : id === "groq" ? $("testGroqKey") : id === "ollama" ? $("testOllamaBtn") : $("testLocalServerBtn");
        if (target) target.click();
      });
    });
    var fb = $("fallbackToggle"); if (fb) fb.checked = !!state.fallbackEnabled;
  }


  /* ---------- Ollama / local-server diagnosis + test (V1.2.1) ---------- */
  function readLocalEngineInputs() {
    var ou = $("ollamaUrlInput"), om = $("ollamaModelInput");
    var lu = $("localServerUrlInput"), lm = $("localServerModelInput"), lk = $("localServerKeyInput");
    if (ou) state.ollamaUrl = ou.value.trim() || "http://localhost:11434";
    if (om) state.ollamaModel = om.value.trim() || "llava";
    if (lu) state.localServerUrl = lu.value.trim() || "http://localhost:1234/v1";
    if (lm) state.localServerModel = lm.value.trim();
    if (lk) state.localServerKey = lk.value.trim(); /* session only, never persisted */
  }
  function localImages() {
    return (state.images && state.images.length ? state.images : [state.image]).filter(Boolean);
  }
  function callOllama(localTop3, strict) {
    readLocalEngineInputs();
    var base = validateEndpoint(state.ollamaUrl, "http://localhost:11434");
    if (!base) return Promise.reject(endpointError("ollama"));
    var prompt = buildPrompt(localTop3) + diagnosisSchemaHint(strict);
    var payload = buildOllamaPayload(state.ollamaModel, prompt,
      localImages().map(function (im) { return im.base64; }));
    return fetchOnce(base + "/api/chat",
      { method: "POST", provider: "ollama",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload) }, 180000)
      .then(function (data) {
        return normalizeResult(parseDiagnosisJson(ollamaText(data))); });
  }
  function callLocalServer(localTop3, strict, useJsonFormat) {
    readLocalEngineInputs();
    var base = validateEndpoint(state.localServerUrl, "http://localhost:1234/v1");
    if (!base) return Promise.reject(endpointError("localserver"));
    if (!state.localServerModel) {
      var e = new Error("no model"); e.kind = "endpoint"; e.provider = "localserver";
      return Promise.reject(e);
    }
    var prompt = buildPrompt(localTop3) + diagnosisSchemaHint(strict);
    var payload = buildLocalServerPayload(state.localServerModel, prompt,
      localImages().map(function (im) { return im.dataUrl; }), useJsonFormat);
    var headers = { "Content-Type": "application/json" };
    if (state.localServerKey) headers.Authorization = "Bearer " + state.localServerKey;
    return fetchOnce(base + "/chat/completions",
      { method: "POST", provider: "localserver", headers: headers,
        body: JSON.stringify(payload) }, 180000)
      .then(function (data) {
        return normalizeResult(parseDiagnosisJson(openAiText(data))); });
  }
  function callLocalEngine(provider, localTop3) {
    function once(strict) {
      return provider === "ollama" ? callOllama(localTop3, strict)
        : callLocalServer(localTop3, strict, true).catch(function (e) {
            /* some llama.cpp builds reject response_format → retry without */
            if (!strict && e && e.status === 400) return callLocalServer(localTop3, strict, false);
            throw e;
          });
    }
    return once(false).catch(function (e) {
      if (e && e.kind === "malformed") return once(true);
      throw e;
    }).then(function (result) {
      return { result: result, provider: provider, fallbackFrom: null,
        model: provider === "ollama" ? state.ollamaModel : state.localServerModel };
    });
  }
  global.PC12.callLocalEngine = callLocalEngine;
  function callLocalText(provider, prompt) {
    readLocalEngineInputs();
    if (provider === "ollama") {
      var base = validateEndpoint(state.ollamaUrl, "http://localhost:11434");
      if (!base) return Promise.reject(endpointError("ollama"));
      return fetchOnce(base + "/api/chat",
        { method: "POST", provider: "ollama",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: state.ollamaModel || "llava", stream: false,
            messages: [{ role: "user", content: prompt }] }) }, 120000)
        .then(ollamaText);
    }
    var lbase = validateEndpoint(state.localServerUrl, "http://localhost:1234/v1");
    if (!lbase || !state.localServerModel) return Promise.reject(endpointError("localserver"));
    var headers = { "Content-Type": "application/json" };
    if (state.localServerKey) headers.Authorization = "Bearer " + state.localServerKey;
    return fetchOnce(lbase + "/chat/completions",
      { method: "POST", provider: "localserver", headers: headers,
        body: JSON.stringify({ model: state.localServerModel, temperature: 0.4,
          max_tokens: 2048, messages: [{ role: "user", content: prompt }] }) }, 120000)
      .then(openAiText);
  }
  function fillModelList(listId, models) {
    var dl = $(listId); if (!dl) return;
    dl.innerHTML = models.map(function (m) {
      return '<option value="' + esc(m) + '"></option>'; }).join("");
  }
  function testLocalEngine(provider) {
    readLocalEngineInputs(); persistAll(); updateProviderUI(); renderEngineManager();
    var isOllama = provider === "ollama";
    var base = validateEndpoint(isOllama ? state.ollamaUrl : state.localServerUrl,
      isOllama ? "http://localhost:11434" : "http://localhost:1234/v1");
    var alertId = isOllama ? "ollamaAlert" : "localServerAlert";
    var btn = $(isOllama ? "testOllamaBtn" : "testLocalServerBtn");
    if (!base) { showAlert(alertId, t("errEndpoint"), false); return; }
    if (btn) btn.disabled = true;
    hideAlert(alertId);
    var headers = {};
    if (!isOllama && state.localServerKey)
      headers.Authorization = "Bearer " + state.localServerKey;
    fetchOnce(base + (isOllama ? "/api/tags" : "/models"),
      { method: "GET", provider: provider, headers: headers }, 15000)
      .then(function (data) {
        var models = isOllama ? parseOllamaModels(data) : parseOpenAiModels(data);
        fillModelList(isOllama ? "ollamaModelList" : "localServerModelList", models);
        var wanted = isOllama ? state.ollamaModel : state.localServerModel;
        if (!models.length) showAlert(alertId, t("localServerNoModels"), false);
        else if (wanted && !modelListed(models, wanted))
          showAlert(alertId, t("localServerModelMissing",
            { model: wanted, models: models.join(", ") }), false);
        else {
          showAlert(alertId, t("localServerTestOk", { models: models.join(", ") }), true,
            providerName(provider));
          toast(t("testOk"));
        }
      })
      .catch(function (e) {
        var c = classifyError(e, provider);
        showAlert(alertId, c.msg, false, t("errTitle"), c.detail);
      })
      .then(function () { if (btn) btn.disabled = false; });
  }
  function wireLocalEngines() {
    ["ollamaUrlInput", "ollamaModelInput", "localServerUrlInput",
     "localServerModelInput", "localServerKeyInput"].forEach(function (id) {
      var el = $(id); if (!el) return;
      el.addEventListener("change", function () {
        readLocalEngineInputs(); persistAll(); updateProviderUI();
        renderEngineManager(); updateAnalyzeUI();
      });
    });
    var ob = $("testOllamaBtn"), lb = $("testLocalServerBtn");
    if (ob) ob.addEventListener("click", function () { testLocalEngine("ollama"); });
    if (lb) lb.addEventListener("click", function () { testLocalEngine("localserver"); });
  }

  function renderAllV12() { renderPlants(); renderReminders(); renderEngineManager(); }
  global.PC12.renderAll = renderAllV12;

  /* ---------- wiring & hooks into core ---------- */
  function init() {
    wireProfileForm(); wireReminders(); wireLocalEngines();
    $("doctorAsk").addEventListener("click", askDoctor);
    $("doctorInput").addEventListener("keydown", function (e) { if (e.key === "Enter") askDoctor(); });
    $("fallbackToggle").addEventListener("change", function (e) {
      state.fallbackEnabled = !!e.target.checked; persistAll();
    });
    $("profileSel").addEventListener("change", function (e) {
      state.selectedProfileId = e.target.value;
      var p = profileById(e.target.value);
      if (p && !$("plantName").value.trim()) $("plantName").value = p.name;
    });
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("[data-nav]")) setTimeout(renderAllV12, 30);
    });
    ["langEn", "langFr", "langEnBig", "langFrBig"].forEach(function (id) {
      var el = $(id); if (el) el.addEventListener("click", function () { setTimeout(function () { renderAllV12(); persistAll(); }, 30); });
    });
    document.querySelectorAll('input[name="engine"],input[name="compareProvider"],input[name="model"]')
      .forEach(function (r) { r.addEventListener("change", function () { setTimeout(function () { renderEngineManager(); persistAll(); }, 30); }); });
    $("consentAccept").addEventListener("click", function () { setTimeout(persistAll, 30); });
    global.addEventListener("online", renderEngineManager);
    global.addEventListener("offline", renderEngineManager);

    /* wrap core renderHistory so every history change persists */
    var coreRenderHistory = global.renderHistory;
    global.renderHistory = function () { coreRenderHistory(); persist("history", state.history.slice(0, 50)); };
    var coreRenderResult = global.renderResult;
    global.renderResult = function (entry, scroll) { coreRenderResult(entry, scroll); persist("history", state.history.slice(0, 50)); };

    /* load persisted data */
    Promise.all([idbAll("profiles"), idbAll("reminders"), idbAll("history"), idbAll("meta")])
      .then(function (res) {
        state.profiles = Array.isArray(res[0]) ? res[0] : [];
        state.reminders = Array.isArray(res[1]) ? res[1] : [];
        if (Array.isArray(res[2]) && res[2].length && !state.history.length) {
          state.history = res[2].filter(function (e) { return e && e.id; })
            .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
        }
        var meta = (res[3] || [])[0];
        if (meta) {
          if (meta.consent) { state.consent = true; $("consentCard").hidden = true; }
          if (typeof meta.fallbackEnabled === "boolean") state.fallbackEnabled = meta.fallbackEnabled;
          if (typeof meta.remindersEnabled === "boolean") state.remindersEnabled = meta.remindersEnabled;
          if (meta.engine) {
            state.engine = meta.engine;
            document.querySelectorAll('input[name="engine"]').forEach(function (r) { r.checked = r.value === meta.engine; });
          }
          if (meta.compareProvider) {
            state.compareProvider = meta.compareProvider;
            document.querySelectorAll('input[name="compareProvider"]').forEach(function (r) { r.checked = r.value === meta.compareProvider; });
          }
          if (meta.model && FREE_MODELS.indexOf(meta.model) > -1) {
            state.model = meta.model;
            document.querySelectorAll('input[name="model"]').forEach(function (r) { r.checked = r.value === meta.model; });
          }
          if (meta.ollamaUrl) state.ollamaUrl = meta.ollamaUrl;
          if (meta.ollamaModel) state.ollamaModel = meta.ollamaModel;
          if (meta.localServerUrl) state.localServerUrl = meta.localServerUrl;
          if (meta.localServerModel) state.localServerModel = meta.localServerModel;
          if ($("ollamaUrlInput")) $("ollamaUrlInput").value = state.ollamaUrl;
          if ($("ollamaModelInput")) $("ollamaModelInput").value = state.ollamaModel;
          if ($("localServerUrlInput")) $("localServerUrlInput").value = state.localServerUrl;
          if ($("localServerModelInput")) $("localServerModelInput").value = state.localServerModel;
          if (meta.lang && meta.lang !== state.lang) setLang(meta.lang);
        }
        updateProviderUI(); updateAnalyzeUI(); renderHistory(); renderAllV12(); checkDue(false);
      }).catch(function () { renderAllV12(); });
    setInterval(function () { checkDue(false); }, 60000);
    renderAllV12();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(typeof window !== "undefined" ? window : globalThis);
