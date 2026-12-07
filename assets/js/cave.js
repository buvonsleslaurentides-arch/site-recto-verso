/* RECTO VERSO — carte des vins (onglets Cave, Sections, Abréviations du Google Sheets « Cave ») */
(function () {
  var C = window.RV_CONFIG, S = window.RV_SHEETS;
  var root = document.getElementById("cave");
  if (!root) return;
  var bar = root.querySelector(".cave__bar");
  var list = root.querySelector(".cave__list");
  var nav = root.querySelector(".cave__nav");
  var count = root.querySelector(".cave__count");
  var input = root.querySelector("input[type=search]");
  var state = { q: "", verre: false, nature: false, canada: false };
  var DATA = null;

  function match(w) {
    if (state.verre && !w._verre) return false;
    if (state.nature && !w._nat) return false;
    if (state.canada && !w._can) return false;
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
      (tags.length ? '<div class="wine__tags">' + tags.map(function (t) { return "<span>" + S.esc(t) + "</span>"; }).join("") + "</div>" : "") +
      '</div><div class="wine__price">' +
      (bottle ? (glass ? "<small>Bouteille</small>" : "") + bottle : "") +
      (glass ? '<div class="glass"><small>Verre</small>' + glass + "</div>" : "") +
      "</div></article>";
  }

  function render() {
    var html = "", total = 0, navHTML = "";
    DATA.secs.forEach(function (s, si) {
      var ws = DATA.wines.filter(function (w) { return w.section === s.section && match(w); });
      if (!ws.length) return;
      total += ws.length;
      var id = "sec-" + si;
      navHTML += '<a href="#' + id + '">' + S.esc(s.section) + "</a>";
      html += '<section class="cave__sec" id="' + id + '"><h2>' + S.esc(s.section) + "</h2>";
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
    nav.innerHTML = navHTML;
    list.innerHTML = html || '<p class="carte__status">Aucun vin ne correspond. Essayez un autre mot ou retirez un filtre.</p>';
    count.textContent = total + (total > 1 ? " vins" : " vin");
    root.style.setProperty("--bar-h", bar.offsetHeight + "px");
  }

  var timer;
  input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { state.q = input.value; render(); }, 150); });
  root.querySelectorAll("[data-filter]").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.getAttribute("data-filter"); state[f] = !state[f];
      b.setAttribute("aria-pressed", String(state[f])); render();
    });
  });

  var cfg = C.sheets.cave;
  S.load(cfg.base, cfg.gid).then(function (d) {
    var wines = d.cave.filter(function (w) { return S.yes(w.afficher) && w.appellation; });
    wines.forEach(function (w, i) {
      w._i = i;
      w._ord = S.num(w.ordre, 9999);
      w._verre = S.num(w.prixverre, null) !== null;
      w._nat = /(^|,\s*)nat(\s*|,|$)/i.test(w.mentions);
      w._can = S.norm(w.pays) === "canada";
      w._txt = S.norm([w.section, w.pays, w.region, w.appellation, w.description, w.millesime, w.mentions].join(" "));
    });
    var secs = d.sections.filter(function (s) { return s.section; })
      .sort(function (a, b) { return S.num(a.ordre, 99) - S.num(b.ordre, 99); });
    var names = secs.map(function (s) { return s.section; });
    wines.forEach(function (w) { if (w.section && names.indexOf(w.section) === -1) { names.push(w.section); secs.push({ section: w.section, afficher: "OUI" }); } });
    secs = secs.filter(function (s) { return S.yes(s.afficher) && wines.some(function (w) { return w.section === s.section; }); });
    DATA = { wines: wines, secs: secs };
    if (wines.some(function (w) { return w._verre; })) root.querySelector('[data-filter="verre"]').hidden = false;
    var abrev = (d.abreviations || []).filter(function (a) { return S.yes(a.afficher) && a.abreviation; });
    if (abrev.length) {
      var leg = document.createElement("p");
      leg.className = "cave__legend";
      leg.innerHTML = abrev.map(function (a) { return "<strong>" + S.esc(a.abreviation) + "</strong> " + S.esc(a.signification); }).join(" &nbsp;·&nbsp; ");
      root.appendChild(leg);
    }
    render();
  }).catch(function (e) {
    console.error("Carte des vins Recto Verso :", e);
    list.innerHTML = '<p class="carte__status">La carte ne s’affiche pas pour le moment. Demandez-la à votre serveur ou appelez au ' + C.telephone + ".</p>";
  });
})();
