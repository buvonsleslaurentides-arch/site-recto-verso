/* RECTO VERSO — affichage d'un menu (menu du moment, à boire) à partir de Google Sheets.
   Utilisation : <div class="carte" data-carte="menu"></div>  (ou data-carte="boire") */
(function () {
  var C = window.RV_CONFIG, S = window.RV_SHEETS;
  document.querySelectorAll("[data-carte]").forEach(function (root) {
    var cfg = C.sheets[root.getAttribute("data-carte")];
    if (!cfg) return;
    // Menu spécial d'un soir inséré par le serveur (assets/menu-special.json) : ne pas le remplacer.
    if (root.hasAttribute("data-special")) return;
    // Si le serveur a déjà inséré la carte (data-prerendu), on la garde affichée pendant la mise à jour.
    var prerendu = root.hasAttribute("data-prerendu") && root.children.length;
    if (!prerendu) root.innerHTML = '<p class="carte__status">Chargement…</p>';

    S.load(cfg.base, cfg.gid).then(function (d) {
      var items = d.menu.filter(function (m) { return S.yes(m.afficher) && m.nom; });
      var order = d.sections.slice().sort(function (a, b) { return S.num(a.ordre, 99) - S.num(b.ordre, 99); });
      var known = order.map(function (s) { return s.section; });
      items.forEach(function (m) {
        if (m.section && known.indexOf(m.section) === -1) { known.push(m.section); order.push({ section: m.section, afficher: "OUI" }); }
      });
      var html = "";
      order.forEach(function (s) {
        if (!S.yes(s.afficher)) return;
        var list = items.filter(function (m) { return m.section === s.section; })
          .sort(function (a, b) { return S.num(a.ordre, 9999) - S.num(b.ordre, 9999); });
        if (!list.length) return;
        html += '<section class="carte__section"><h2>' + S.esc(s.section) + "</h2>";
        if (s.textedintroduction) html += '<p class="carte__intro">' + S.esc(s.textedintroduction) + "</p>";
        var sub = null;
        list.forEach(function (m) {
          if (m.soussection && m.soussection !== sub) { sub = m.soussection; html += '<h3 class="carte__sub">' + S.esc(sub) + "</h3>"; }
          var p = S.money(m.prix);
          html += '<div class="item"><div class="item__head"><h4 class="item__name">' + S.esc(m.nom) +
            (m.mention ? '<span class="item__tag">' + S.esc(m.mention) + "</span>" : "") + "</h4>" +
            (p ? '<span class="item__leader" aria-hidden="true"></span><span class="item__price">' + p + "</span>" : "") +
            "</div>" + (m.description ? '<p class="item__desc">' + S.esc(m.description) + "</p>" : "") + "</div>";
        });
        if (s.textedefin) html += '<p class="carte__outro">' + S.esc(s.textedefin) + "</p>";
        html += "</section>";
      });
      var legend = (d.fournisseurs || []).filter(function (f) { return S.yes(f.afficher) && f.abreviation; });
      if (legend.length) {
        html += '<p class="carte__legend">' + legend.map(function (f) {
          return "<strong>" + S.esc(f.abreviation) + "</strong> " + S.esc(f.nomcomplet);
        }).join(" &nbsp;·&nbsp; ") + "</p>";
      }
      root.innerHTML = html || '<p class="carte__status">La carte est en préparation. Appelez-nous au ' + C.telephone + ".</p>";
    }).catch(function (e) {
      console.error("Carte Recto Verso :", e);
      if (prerendu) return;
      root.innerHTML = '<p class="carte__status">La carte ne s’affiche pas pour le moment. Appelez-nous au ' + C.telephone + ".</p>";
    });
  });
})();
