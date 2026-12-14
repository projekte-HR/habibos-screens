/* Habibos Screens — ruhiges TV-Menueboard. Klassisches Skript (laeuft auch ueber file://),
   das Markup entsteht hier, darum bleiben screen-1/2/3.html winzig. */
(function () {
  var screenNo = Math.min(PLAN.SCREENS, Math.max(1,
    Number(window.SCREEN_NO) || Number(new URLSearchParams(location.search).get("screen")) || 1));
  var screen = CFG.screens[screenNo - 1];

  document.body.className = "screen";
  document.body.innerHTML =
    '<main id="stage">' +
      '<canvas class="fire"></canvas>' +                  // hinter Inhalt: Text bleibt frei
      // dezente Food-Elemente im Hintergrund
      '<img class="deco d1" src="img/cut-pizza.png" alt="">' +
      '<img class="deco d2" src="img/cut-burger.png" alt="">' +
      '<img class="deco d3" src="img/food-doener.png" alt="">' +
      '<img class="deco d4" src="img/food-pizza.png" alt="">' +
      '<img class="deco d5" src="img/food-burger.png" alt="">' +
      '<div id="content">' +
        '<header>' +
          '<div>' +
            '<div class="brand">Habibo’s <span>Smashburger &amp; More</span></div>' +
            '<h1></h1>' +
            '<div class="meta"><span id="clock">--:--</span><span id="status"></span></div>' +
          '</div>' +
          '<div class="heroes">' + screen.images.map(function (src) { return '<img src="' + src + '" alt="">'; }).join("") + '</div>' +
        '</header>' +
        '<section id="board"></section>' +
        '<footer><div id="note"></div></footer>' +
      '</div>' +
      '<div id="offline">Offline — letzte Karte</div>' +
    '</main>';

  var $ = function (id) { return document.getElementById(id); };
  var canvas = document.querySelector(".fire");
  if (!window.startFire || !startFire(canvas, CFG.fireMotion)) {             // kein WebGL -> stehendes Feuerbild
    canvas.outerHTML = '<img class="fire" src="img/fire-a.png" alt="">';
  }
  document.querySelector("h1").textContent = screen.title;

  function fit() {
    var s = Math.min(innerWidth / 1920, innerHeight / 1080);
    $("stage").style.transform = "translate(-50%, -50%) scale(" + s + ")";
  }
  addEventListener("resize", fit);
  fit();

  /* ---------- Daten ---------- */
  var CACHE = "habibos-screens-menu";
  // Safari sperrt localStorage bei file:// — darf den Screen nicht umbringen
  function cacheGet() { try { return JSON.parse(localStorage.getItem(CACHE) || "null"); } catch (e) { return null; } }
  function cacheSet(v) { try { localStorage.setItem(CACHE, JSON.stringify(v)); } catch (e) {} }
  var menu = cacheGet();

  function rest(path) {
    return fetch(CFG.supabaseUrl + "/rest/v1/" + path, {
      headers: { apikey: CFG.supabaseKey, Authorization: "Bearer " + CFG.supabaseKey },
      cache: "no-store",
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error(r.status)); });
  }

  function apply() {
    if (!menu) return;
    render();
    var s = menu.store;
    if (s) $("note").innerHTML = "Online bestellen &amp; <b>" + s.online_rabatt_prozent + " % sparen</b> · " +
      esc(s.strasse) + ", " + esc(s.plz_ort) + " · " + esc(s.telefon);
    tick();
  }

  // ponytail: Poll statt Realtime-WebSocket; umstellen, falls Preise in unter 60 s stehen muessen.
  function load() {
    Promise.all([
      rest("categories?select=id,name,sort&order=sort"),
      rest("products?select=id,category_id,name,beschreibung,preis_cent,einheit_info,bestseller_rank,sort&order=sort"),
      rest("store_settings?select=*&id=eq.1"),
    ]).then(function (res) {
      var next = { categories: res[0], products: res[1], store: res[2][0] };
      $("offline").classList.remove("on");
      if (JSON.stringify(next) === JSON.stringify(menu) && $("board").firstChild) return;   // nichts neu -> nicht anfassen
      menu = next;
      cacheSet(menu);
      apply();
    }).catch(function () {
      $("offline").classList.add("on");            // alte Karte bleibt stehen
    });
  }

  /* ---------- Darstellung ---------- */
  var fmt = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function itemHtml(p, withDesc) {
    var sub = withDesc ? [p.einheit_info, p.beschreibung].filter(Boolean).join(" · ") : "";
    return '<div class="item"><div class="row"><span class="name">' + esc(p.name) +
        (p.bestseller_rank ? '<i class="star">★</i>' : "") + "</span>" +
        '<span class="lead"></span><span class="price">' + fmt.format(p.preis_cent / 100) + "</span></div>" +
      (sub ? '<div class="desc">' + esc(sub) + "</div>" : "") + "</div>";
  }

  // Alles auf eine Seite: groesste Schrift, bei der noch nichts in eine 4. Spalte laeuft
  function fitBoard() {
    var board = $("board");
    for (var size = 34; size >= 16; size--) {
      board.style.fontSize = size + "px";
      if (board.scrollWidth <= board.clientWidth) break;
    }
  }

  function render() {
    $("board").innerHTML = PLAN.screenCategories(menu.categories, screenNo, CFG).map(function (cat) {
      var withDesc = CFG.hideDesc.indexOf(cat.name) < 0;
      var items = menu.products.filter(function (p) { return p.category_id === cat.id; })
        .sort(function (a, b) { return a.sort - b.sort; })
        .map(function (p) { return itemHtml(p, withDesc); });
      if (!items.length) return "";
      // Ueberschrift nie allein am Spaltenende
      return '<div class="keep"><h2>' + esc(cat.name) + "</h2>" + items[0] + "</div>" + items.slice(1).join("");
    }).join("");
    fitBoard();
  }
  if (document.fonts) document.fonts.ready.then(fitBoard);   // Webfont aendert die Hoehen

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

  function tick() {
    var now = new Date();
    $("clock").textContent = now.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    var open = isOpen(menu && menu.store && menu.store.oeffnungszeiten, now);
    $("status").textContent = open ? "Jetzt geöffnet" : "Geschlossen";
    $("status").className = open ? "open" : "";
  }

  apply();                                   // sofort die letzte Karte aus dem Cache
  load();
  setInterval(load, CFG.pollSec * 1000);
  setInterval(tick, 200);
})();
