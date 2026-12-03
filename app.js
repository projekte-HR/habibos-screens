/* Habibos Screens — klassisches Skript (kein ES-Modul), damit die Screens auch
   per Doppelklick ueber file:// laufen. Das Markup baut diese Datei selbst,
   darum bleiben screen-1/2/3.html winzig. */
(function () {
  var P = PLAN;
  var SCREENS = P.SCREENS, STAGE_W = P.STAGE_W, CANVAS_W = P.CANVAS_W;

  var screenNo = Math.min(SCREENS, Math.max(1,
    Number(window.SCREEN_NO) || Number(new URLSearchParams(location.search).get("screen")) || 1));
  var MY_LEFT = P.screenLeft(screenNo);

  /* ---------- Markup ---------- */
  document.body.className = "screen";
  document.body.innerHTML =
    '<main id="stage">' +
      '<div id="parallax">' +
        '<div class="layer glow" data-speed="0.25"></div>' +
        '<div class="layer rings" data-speed="0.45" id="rings"></div>' +
      '</div>' +
      '<div id="vignette"></div>' +
      '<div id="flyer"><div class="halo"></div><img id="flyerImg" src="" alt=""></div>' +
      '<div id="content">' +
        '<header>' +
          '<div><div class="brand">Habi<span>bos</span></div>' +
          '<div class="tagline">Smashburger and more</div></div>' +
          '<div class="head-right"><div class="clock" id="clock">--:--</div>' +
          '<div class="status" id="status"><b></b><span>…</span></div></div>' +
        '</header>' +
        '<section id="slide"></section>' +
        '<footer><div class="note" id="note"></div>' +
          '<div class="progress"><i id="bar"></i></div>' +
          '<div class="screen-no" id="screenNo"></div></footer>' +
      '</div>' +
      '<div id="offline">Offline — letzte Karte</div>' +
    '</main>';

  var $ = function (id) { return document.getElementById(id); };
  document.documentElement.style.setProperty("--fade", CFG.fadeMs + "ms");
  $("screenNo").textContent = "Screen " + screenNo + " / " + SCREENS;

  /* ---------- 16:9-Buehne auf die Bildschirmgroesse rechnen ---------- */
  function fit() {
    var s = Math.min(innerWidth / 1920, innerHeight / 1080);
    $("stage").style.transform = "translate(-50%, -50%) scale(" + s + ")";
  }
  addEventListener("resize", fit);
  fit();

  /* ---------- Parallax-Szene einmalig aufbauen (5760 px = alle 3 TVs) ---------- */
  var rings = "";
  for (var r = 0; r < 9; r++) {
    var d = 260 + ((r * 137) % 520);
    rings += '<i style="width:' + d + "px;height:" + d + "px;left:" + ((r * 431) % CANVAS_W) +
             "px;top:" + (((r * 263) % 900) - 120) + 'px"></i>';
  }
  $("rings").innerHTML = rings;
  var layers = [].slice.call(document.querySelectorAll(".layer")).map(function (el) {
    return { el: el, speed: +el.dataset.speed };
  });

  /* ---------- Daten ---------- */
  var CACHE = "habibos-screens-menu";
  // Safari sperrt localStorage bei file:// — darf den Screen nicht umbringen
  function cacheGet() { try { return JSON.parse(localStorage.getItem(CACHE) || "null"); } catch (e) { return null; } }
  function cacheSet(v) { try { localStorage.setItem(CACHE, JSON.stringify(v)); } catch (e) {} }
  var menu = cacheGet();
  var slots = [];

  function rest(path) {
    return fetch(CFG.supabaseUrl + "/rest/v1/" + path, {
      headers: { apikey: CFG.supabaseKey, Authorization: "Bearer " + CFG.supabaseKey },
      cache: "no-store",
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error(r.status)); });
  }

  // ponytail: Poll statt Realtime-WebSocket. Auf supabase-js umstellen, falls
  // Preisaenderungen in unter 60 s auf den TVs stehen muessen.
  function load() {
    return Promise.all([
      rest("categories?select=id,name,sort&order=sort"),
      rest("products?select=id,category_id,name,beschreibung,preis_cent,einheit_info,bestseller_rank,sort&order=sort"),
      rest("store_settings?select=*&id=eq.1"),
    ]).then(function (res) {
      menu = { categories: res[0], products: res[1], store: res[2][0] };
      cacheSet(menu);
      $("offline").classList.remove("on");
    }).catch(function () {
      $("offline").classList.add("on");            // alte Karte bleibt stehen
    }).then(function () {
      if (!menu) return;
      slots = PLAN.buildSlots(menu.categories, menu.products, CFG);
      shownIndex = -1;
    });
  }
  load();
  setInterval(load, CFG.pollSec * 1000);

  /* ---------- Oeffnungszeiten (portiert aus web/lib/menu.ts) ---------- */
  var TAGE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  function parseSpan(s) {
    var m = s && s.match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
    return m ? [+m[1] * 60 + +m[2], +m[3] * 60 + +m[4]] : null;
  }
  function isOpen(hours, now) {
    if (!hours) return false;
    var mins = now.getHours() * 60 + now.getMinutes();
    var today = parseSpan(hours[TAGE[now.getDay()]]);
    var yest = parseSpan(hours[TAGE[(now.getDay() + 6) % 7]]);
    if (yest && yest[1] < yest[0] && mins < yest[1]) return true;   // nach Mitternacht
    if (!today) return false;
    return today[1] > today[0] ? mins >= today[0] && mins < today[1] : mins >= today[0];
  }

  var fmt = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
  function eur(cent) { return fmt.format(cent / 100); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ---------- Rendering ---------- */
  function slideHtml(slot, idx) {
    if (slot.kind === "highlight") {
      var p = slot.product;
      return '<div class="hl">' +
        '<div class="hl-media in-title"><img src="' + esc(slot.image) + '" alt=""></div>' +
        '<div class="in-list">' +
          '<div class="hl-kicker">' + esc(slot.kicker || "Highlight") + "</div>" +
          '<div class="hl-name">' + esc(p.name) + "</div>" +
          '<div class="hl-desc">' + esc(p.beschreibung) + "</div>" +
          '<div class="hl-price">' + eur(p.preis_cent) + "</div>" +
        "</div></div>";
    }
    var items = slot.items.map(function (p) {
      return '<div class="item"><div>' +
          '<div class="item-name">' + esc(p.name) +
            (p.bestseller_rank ? '<span class="pill">Bestseller</span>' : "") + "</div>" +
          (p.beschreibung ? '<div class="item-desc">' + esc(p.beschreibung) + "</div>" : "") +
        "</div>" +
        '<div class="item-price">' + eur(p.preis_cent) +
          (p.einheit_info ? '<span class="unit">' + esc(p.einheit_info) + "</span>" : "") +
        "</div></div>";
    }).join("");
    return '<div class="cat-head in-title">' +
        '<div class="cat-index">' + String(idx + 1).replace(/^(\d)$/, "0$1") + "</div>" +
        '<div class="cat-title">' + esc(slot.cat.name) + "</div>" +
        (slot.pages > 1 ? '<div class="cat-page">Teil ' + slot.page + " von " + slot.pages + "</div>" : "") +
      "</div>" +
      '<div class="items' + (slot.items.length > 4 ? "" : " one-col") + ' in-list">' + items + "</div>";
  }

  var shownIndex = -1;
  function paint(idx) {
    shownIndex = idx;
    var el = $("slide");
    el.classList.add("out");                       // neue Inhalte starten versetzt
    el.innerHTML = slideHtml(slots[idx], idx);
    void el.offsetWidth;                           // Reflow, damit die Transition greift
    el.classList.remove("out");
  }

  /* ---------- Taktgeber: Systemuhr, kein Zaehler ab Seitenaufruf ----------
     Der Inhalt wechselt erst, wenn das fliegende Gericht diesen Screen passiert —
     Screen 1 zuerst, dann 2, dann 3. Alles aus Date.now() berechnet, darum auf
     allen Geraeten identisch, egal wann sie eingeschaltet wurden.              */
  var bc = "BroadcastChannel" in window ? new BroadcastChannel("habibos-screens") : null;
  var lastSecond = -1, flyerPhase = -1, tick = 0, flyerVisible = null;

  function frame() {
    requestAnimationFrame(frame);
    var ms = Date.now();
    var phase = P.phaseAt(ms, CFG);
    var p = P.flightProgress(ms, CFG);

    // Motiv nur beim Phasenwechsel tauschen — waehrend des Fluges bleibt es dasselbe
    if (phase !== flyerPhase) {
      flyerPhase = phase;
      $("flyerImg").src = CFG.flyers[((phase % CFG.flyers.length) + CFG.flyers.length) % CFG.flyers.length];
    }

    // Parallax: die Ebenen fahren als eine durchgehende Szene ueber alle 3 TVs.
    // Nur jeden zweiten Frame anfassen — spart auf dem Stick die Haelfte der Arbeit,
    // bei dem langsamen Tempo sieht man den Unterschied nicht.
    if ((tick++ & 1) === 0) {
      var cam = P.cameraX(phase, p);
      for (var i = 0; i < layers.length; i++) {
        var sp = layers[i].speed;
        layers[i].el.style.transform = "translate3d(" + (-((MY_LEFT + cam) * sp) % CANVAS_W) + "px, " +
          (Math.sin((cam + MY_LEFT) / 900) * 14 * sp) + "px, 0)";
      }
    }

    // Das Gericht fliegt quer ueber die Buehne; jeder Screen zeigt seinen Ausschnitt
    var fx = P.flyerX(p) - MY_LEFT;
    var flyer = $("flyer");
    var visible = p < 1 && fx > -900 && fx < STAGE_W + 900;
    if (visible !== flyerVisible) { flyerVisible = visible; flyer.style.opacity = visible ? "1" : "0"; }
    if (visible) {
      flyer.style.transform = "translate3d(" + fx + "px, " + P.flyerY(p) + "px, 0) rotate(" +
        (-24 + p * 384) + "deg) scale(" + (0.82 + Math.sin(p * Math.PI) * 0.22) + ")";
    }

    // Inhalt tauschen, sobald das Essen diesen Screen passiert hat
    if (slots.length) {
      var idx = P.slotIndex(P.hasPassed(p, screenNo) ? phase : phase - 1, screenNo, slots.length);
      if (idx !== shownIndex) {
        paint(idx);
        if (bc) bc.postMessage({ screen: screenNo, phase: phase, slot: idx });   // nur Debug
      }
    }

    var sec = Math.floor(ms / 1000);
    if (sec !== lastSecond) {
      lastSecond = sec;
      $("bar").style.transform = "scaleX(" + P.msIntoPhase(ms, CFG) / (CFG.intervalSec * 1000) + ")";
      var now = new Date(ms);
      $("clock").textContent = now.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
      var open = menu ? isOpen(menu.store && menu.store.oeffnungszeiten, now) : false;
      var st = $("status");
      st.classList.toggle("open", open);
      st.lastElementChild.textContent = open ? "Jetzt geöffnet" : "Geschlossen";
      if (menu && menu.store) {
        var s = menu.store;
        $("note").innerHTML = "Online bestellen &amp; <b>" + s.online_rabatt_prozent +
          "% sparen</b> &nbsp;&middot;&nbsp; " + esc(s.strasse) + ", " + esc(s.plz_ort) +
          " &nbsp;&middot;&nbsp; " + esc(s.telefon);
      }
    }
  }

  // Alle Motive vorab laden, damit der erste Flug nicht ruckelt
  CFG.flyers.forEach(function (src) { var i = new Image(); i.src = src; });
  requestAnimationFrame(frame);
})();
