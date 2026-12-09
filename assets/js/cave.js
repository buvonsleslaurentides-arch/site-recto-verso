/* RECTO VERSO — carte des vins (onglets Cave, Sections, Abréviations du Google Sheets « Cave »)
   Filtrage : une recherche par mots + un choix de type de vin (les sections du Google Sheet).
   « Au verre seulement » n'apparaît que si au moins un vin a un prix au verre. */
(function () {
  var C = window.RV_CONFIG, S = window.RV_SHEETS;
  var root = document.getElementById("cave");
  if (!root) return;
  var bar = root.querySelector(".cave__bar");
  var list = root.querySelector(".cave__list");
  var types = root.querySelector(".cave__types");
  var count = root.querySelector(".cave__count");
  var reset = root.querySelector(".cave__reset");
  var input = root.querySelector("input[type=search]");
  var clear = root.querySelector(".cave__clear");
  var verreBox = root.querySelector(".cave__verre");
  var verre = verreBox.querySelector("input");
  var state = { q: "", type: "", verre: false };
  var DATA = null, ABREV = {};

  function match(w) {
    if (state.type && w.section !== state.type) return false;
    if (state.verre && !w._verre) return false;
    if (state.q) {
      var words = S.norm(state.q).split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (w._txt.indexOf(words[i]) === -1) return false;
    }
    return true;
  }

  function wineHTML(w) {
    var tags = [];
    if (w.format) tags.push(w.format);
    (w.mentions || "").split(",").forEach(function (m) { m = m.trim(); if (m) tags.push(m); });
    var bottle = S.money(w.prixbouteille), glass = S.money(w.prixverre);
    return '<article class="wine"><div>' +
      '<h4 class="wine__name">' + S.esc(w.appellation) + (w.millesime ? ' <span class="wine__year">' + S.esc(w.millesime) + "</span>" : "") + "</h4>" +
      (w.description ? '<p class="wine__desc">' + S.esc(w.description) + "</p>" : "") +
      (tags.length ? '<div class="wine__tags">' + tags.map(function (t) {
        var k = t.split(" ")[0].toLowerCase(), title = ABREV[k];
        return "<span" + (title ? ' title="' + S.esc(title) + '"' : "") + ">" + S.esc(t) + "</span>";
      }).join("") + "</div>" : "") +
      '</div><div class="wine__price">' +
      (bottle ? (glass ? "<small>Bouteille</small>" : "") + bottle : "") +
      (glass ? '<div class="glass"><small>Verre</small>' + glass + "</div>" : "") +
      "</div></article>";
  }

  function renderTypes() {
    var counts = {};
    DATA.wines.forEach(function (w) { counts[w.section] = (counts[w.section] || 0) + 1; });
    var html = '<button type="button" data-type="" aria-pressed="' + (state.type === "") + '">Tous</button>';
    DATA.secs.forEach(function (s) {
      html += '<button type="button" data-type="' + S.esc(s.section) + '" aria-pressed="' + (state.type === s.section) + '">' +
        S.esc(s.section) + ' <span class="n">' + counts[s.section] + "</span></button>";
    });
    types.innerHTML = html;
  }

  function render() {
    var html = "", total = 0;
    DATA.secs.forEach(function (s) {
      var ws = DATA.wines.filter(function (w) { return w.section === s.section && match(w); });
      if (!ws.length) return;
      total += ws.length;
      html += '<section class="cave__sec"><h2>' + S.esc(s.section) + "</h2>";
      if (s.textedintroduction) html += '<p class="cave__intro">' + S.esc(s.textedintroduction) + "</p>";
      var groups = [], gi = {};
      ws.forEach(function (w) {
        var k = w.pays + "|" + w.region;
        if (!(k in gi)) { gi[k] = groups.length; groups.push({ pays: w.pays, region: w.region, ws: [] }); }
        groups[gi[k]].ws.push(w);
      });
      var lastPays = null;
      groups.forEach(function (g) {
        if (g.pays && g.pays !== lastPays) { html += '<h3 class="cave__pays">' + S.esc(g.pays) + "</h3>"; lastPays = g.pays; }
        if (g.region) html += '<p class="cave__reg">' + S.esc(g.region) + "</p>";
        g.ws.sort(function (a, b) { return a._ord - b._ord || a._i - b._i; }).forEach(function (w) { html += wineHTML(w); });
      });
      if (s.textedefin) html += '<p class="cave__intro">' + S.esc(s.textedefin) + "</p>";
      html += "</section>";
    });
    list.innerHTML = html || '<p class="carte__status">Aucun vin ne correspond à votre recherche.</p>';
    var filtre = state.q || state.type || state.verre;
    var label = total + (total > 1 ? " vins" : " vin");
    if (state.type) label += " · " + state.type;
    if (state.q) label += " · « " + state.q.trim() + " »";
    count.textContent = label;
    reset.hidden = !filtre;
    clear.hidden = !state.q;
    types.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-type") === state.type)); });
    root.style.setProperty("--bar-h", bar.offsetHeight + "px");
  }

  function haut() {
    var y = root.getBoundingClientRect().top + window.scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 70) - 8;
    if (window.scrollY > y) window.scrollTo({ top: y });
  }

  var timer;
  input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { state.q = input.value; render(); }, 150); });
  clear.addEventListener("click", function () { input.value = ""; state.q = ""; render(); input.focus(); });
  types.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    state.type = b.getAttribute("data-type"); render(); haut();
  });
  verre.addEventListener("change", function () { state.verre = verre.checked; render(); });
  reset.addEventListener("click", function () {
    state = { q: "", type: "", verre: false }; input.value = ""; verre.checked = false; render(); haut();
  });

  var cfg = C.sheets.cave;
  S.load(cfg.base, cfg.gid).then(function (d) {
    var wines = d.cave.filter(function (w) { return S.yes(w.afficher) && w.appellation; });
    wines.forEach(function (w, i) {
      w._i = i;
      w._ord = S.num(w.ordre, 9999);
      w._verre = S.num(w.prixverre, null) !== null;
      w._txt = S.norm([w.section, w.pays, w.region, w.appellation, w.description, w.millesime, w.mentions, w.format].join(" "));
    });
    var secs = d.sections.filter(function (s) { return s.section; })
      .sort(function (a, b) { return S.num(a.ordre, 99) - S.num(b.ordre, 99); });
    var names = secs.map(function (s) { return s.section; });
    wines.forEach(function (w) { if (w.section && names.indexOf(w.section) === -1) { names.push(w.section); secs.push({ section: w.section, afficher: "OUI" }); } });
    secs = secs.filter(function (s) { return S.yes(s.afficher) && wines.some(function (w) { return w.section === s.section; }); });
    DATA = { wines: wines, secs: secs };
    verreBox.hidden = !wines.some(function (w) { return w._verre; });
    var abrev = (d.abreviations || []).filter(function (a) { return S.yes(a.afficher) && a.abreviation; });
    abrev.forEach(function (a) { ABREV[a.abreviation.toLowerCase()] = a.signification; });
    if (abrev.length) {
      var leg = document.createElement("p");
      leg.className = "cave__legend";
      leg.innerHTML = abrev.map(function (a) { return "<strong>" + S.esc(a.abreviation) + "</strong> " + S.esc(a.signification); }).join(" &nbsp;·&nbsp; ");
      root.appendChild(leg);
    }
    renderTypes();
    render();
  }).catch(function (e) {
    console.error("Carte des vins Recto Verso :", e);
    if (list.hasAttribute("data-prerendu") && list.children.length) return;
    list.innerHTML = '<p class="carte__status">La carte ne s’affiche pas pour le moment. Demandez-la à votre serveur ou appelez au ' + C.telephone + ".</p>";
  });
})();
