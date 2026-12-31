/* RECTO VERSO — Worker Cloudflare
   Sert le site statique tel quel, SAUF pour trois pages (accueil, À boire, Carte des vins) :
   il y insère d'avance le contenu des Google Sheets (menu du moment, carte à boire, carte des vins)
   pour que Google, Bing, ChatGPT, Claude, Perplexity, etc. lisent les plats et les vins
   sans avoir à exécuter le JavaScript. Le JavaScript de la page met ensuite le contenu à jour
   comme avant.

   Les liens des Google Sheets sont lus dans assets/js/config.js (un seul endroit à modifier).
   Le gabarit HTML ci-dessous reprend celui de assets/js/carte.js et assets/js/cave.js :
   si on change l'affichage d'un menu dans ces fichiers, faire le même changement ici.

   Sécurité : au moindre problème (Google lent, Sheet introuvable, erreur), la page est servie
   telle quelle, exactement comme avant ce Worker. */

const PAGES = {
  "/": { selecteur: '[data-carte="menu"]', feuille: "menu", rendu: renduCarte },
  "/a-boire/": { selecteur: '[data-carte="boire"]', feuille: "boire", rendu: renduCarte },
  "/carte-des-vins/": { selecteur: ".cave__list", feuille: "cave", rendu: renduCave }
};
const DUREE_CACHE = 300; // secondes (comme le délai d'environ 5 minutes du site)
const DELAI_MAX = 2500; // millisecondes avant d'abandonner et de servir la page telle quelle

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const page = PAGES[url.pathname];
    if (!page || request.method !== "GET") return env.ASSETS.fetch(request);

    // On ne veut pas de réponse 304 « rien n'a changé » : le menu peut changer sans que le fichier change.
    const req = new Request(request);
    req.headers.delete("If-None-Match");
    req.headers.delete("If-Modified-Since");
    const reponse = await env.ASSETS.fetch(req);
    if (reponse.status !== 200 || !(reponse.headers.get("content-type") || "").includes("text/html")) return reponse;

    // Menu spécial d'un soir (assets/menu-special.json) : remplace le menu du moment jusqu'à sa date de fin.
    const special = page.feuille === "menu" ? await menuSpecial(url, env) : null;

    let fragment = special ? special.html : null;
    if (!special) try {
      fragment = await avecDelai(fragmentPour(page, url, env, ctx), DELAI_MAX);
    } catch (e) {
      console.error("Pré-affichage Recto Verso :", e && e.message);
    }
    if (!fragment) return reponse;

    const entetes = new Headers(reponse.headers);
    entetes.delete("ETag");
    entetes.delete("Content-Length");
    entetes.set("Cache-Control", "public, max-age=0, must-revalidate");
    const sortie = new Response(reponse.body, { status: 200, headers: entetes });
    const pageHtml = new HTMLRewriter();
    if (special) {
      pageHtml
        .on("#menu .section-head .eyebrow", { element(el) { el.setInnerContent(special.surtitre); } })
        .on("#menu .section-head h2", { element(el) { el.setInnerContent(special.titre); } });
    }
    return pageHtml
      .on(page.selecteur, {
        element(el) {
          el.setInnerContent(fragment, { html: true });
          el.setAttribute("data-prerendu", "");
          if (special) el.setAttribute("data-special", "");
        }
      })
      .transform(sortie);
  }
};

/* ---------- Menu spécial daté ---------- */

async function menuSpecial(url, env) {
  try {
    const r = await env.ASSETS.fetch(new Request(new URL("/assets/menu-special.json", url)));
    if (!r.ok) return null;
    const m = await r.json();
    const fin = Date.parse(m.jusqua);
    if (isNaN(fin) || Date.now() >= fin || !m.sections || !m.sections.length) return null;
    const html = renduCarte({
      menu: m.sections.flatMap((s) => s.plats.map((p, i) => ({ ...p, afficher: "OUI", section: s.section, ordre: String(i + 1) }))),
      sections: m.sections.map((s, i) => ({ section: s.section, afficher: "OUI", ordre: String(i + 1), textedefin: s.fin })),
      fournisseurs: Object.entries(m.abreviations || {}).map(([abreviation, nomcomplet]) => ({ abreviation, nomcomplet, afficher: "OUI" }))
    });
    if (!html) return null;
    return { html, titre: m.titre, surtitre: m.surtitre };
  } catch (e) {
    console.error("Menu spécial Recto Verso :", e && e.message);
    return null;
  }
}

function avecDelai(promesse, ms) {
  return Promise.race([promesse, new Promise((r) => setTimeout(() => r(null), ms))]);
}

/* ---------- Fragment HTML (gardé en cache 5 minutes) ---------- */

async function fragmentPour(page, url, env, ctx) {
  const cache = caches.default;
  const cle = new Request("https://rectoverso.ca/__prerendu/" + page.feuille);
  const deja = await cache.match(cle);
  if (deja) return deja.text();

  const config = await lireConfig(url, env);
  const feuille = config[page.feuille];
  if (!feuille) return null;
  const donnees = await chargerFeuille(feuille.base, feuille.gid);
  const html = page.rendu(donnees);
  if (!html) return null;

  ctx.waitUntil(cache.put(cle, new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=" + DUREE_CACHE }
  })));
  return html;
}

// Lit les liens des Google Sheets dans assets/js/config.js
async function lireConfig(url, env) {
  const r = await env.ASSETS.fetch(new Request(new URL("/assets/js/config.js", url)));
  if (!r.ok) throw new Error("config.js introuvable");
  const texte = await r.text();
  const out = {};
  const bloc = /(\w+)\s*:\s*\{\s*base\s*:\s*"([^"]+)"\s*,\s*gid\s*:\s*\{([^}]*)\}/g;
  let m;
  while ((m = bloc.exec(texte))) {
    const gid = {};
    const paire = /(\w+)\s*:\s*"(\d+)"/g;
    let p;
    while ((p = paire.exec(m[3]))) gid[p[1]] = p[2];
    out[m[1]] = { base: m[2], gid };
  }
  return out;
}

async function chargerFeuille(base, gids) {
  const noms = Object.keys(gids);
  const textes = await Promise.all(noms.map(async (n) => {
    const r = await fetch(base + "?gid=" + gids[n] + "&single=true&output=csv", {
      cf: { cacheTtl: DUREE_CACHE, cacheEverything: true }
    });
    if (!r.ok) throw new Error("Google Sheets HTTP " + r.status);
    return r.text();
  }));
  const out = {};
  noms.forEach((n, i) => { out[n] = objets(textes[i]); });
  return out;
}

/* ---------- Outils (copiés de assets/js/sheets.js) ---------- */

function parseCSV(text) {
  text = String(text || "").replace(/^﻿/, "");
  const rows = []; let row = [], val = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    if (q) {
      if (c === '"' && text.charAt(i + 1) === '"') { val += '"'; i++; }
      else if (c === '"') q = false;
      else val += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(val); val = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text.charAt(i + 1) === "\n") i++;
      row.push(val); rows.push(row); row = []; val = "";
    } else val += c;
  }
  if (val !== "" || row.length) { row.push(val); rows.push(row); }
  return rows;
}
function norm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
function cle(h) { return norm(h).replace(/[^a-z0-9]/g, ""); }
function objets(text) {
  const r = parseCSV(text);
  if (!r.length) return [];
  const heads = r[0].map(cle);
  return r.slice(1).filter((x) => x.some((v) => v.trim() !== ""))
    .map((x) => { const o = {}; heads.forEach((h, i) => { o[h] = (x[i] || "").trim(); }); return o; });
}
const oui = (v) => /^(oui|true|vrai|yes|x|1)$/i.test(String(v || "").trim());
const num = (v, d) => { const n = parseFloat(String(v || "").replace(/[^\d,.\-]/g, "").replace(",", ".")); return isNaN(n) ? d : n; };
function argent(v) {
  const n = parseFloat(String(v || "").replace(/[^\d,.]/g, "").replace(",", "."));
  if (isNaN(n)) return "";
  return (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",")) + " $";
}
function esc(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- Menu du moment et À boire (même gabarit que assets/js/carte.js) ---------- */

function renduCarte(d) {
  const items = (d.menu || []).filter((m) => oui(m.afficher) && m.nom);
  const order = (d.sections || []).slice().sort((a, b) => num(a.ordre, 99) - num(b.ordre, 99));
  const known = order.map((s) => s.section);
  items.forEach((m) => {
    if (m.section && known.indexOf(m.section) === -1) { known.push(m.section); order.push({ section: m.section, afficher: "OUI" }); }
  });
  let html = "";
  order.forEach((s) => {
    if (!oui(s.afficher)) return;
    const list = items.filter((m) => m.section === s.section).sort((a, b) => num(a.ordre, 9999) - num(b.ordre, 9999));
    if (!list.length) return;
    html += '<section class="carte__section"><h2>' + esc(s.section) + "</h2>";
    if (s.textedintroduction) html += '<p class="carte__intro">' + esc(s.textedintroduction) + "</p>";
    let sub = null;
    list.forEach((m) => {
      if (m.soussection && m.soussection !== sub) { sub = m.soussection; html += '<h3 class="carte__sub">' + esc(sub) + "</h3>"; }
      const p = argent(m.prix);
      html += '<div class="item"><div class="item__head"><h4 class="item__name">' + esc(m.nom) +
        (m.mention ? '<span class="item__tag">' + esc(m.mention) + "</span>" : "") + "</h4>" +
        (p ? '<span class="item__leader" aria-hidden="true"></span><span class="item__price">' + p + "</span>" : "") +
        "</div>" + (m.description ? '<p class="item__desc">' + esc(m.description) + "</p>" : "") + "</div>";
    });
    if (s.textedefin) html += '<p class="carte__outro">' + esc(s.textedefin) + "</p>";
    html += "</section>";
  });
  const legend = (d.fournisseurs || []).filter((f) => oui(f.afficher) && f.abreviation);
  if (legend.length) {
    html += '<p class="carte__legend">' + legend.map((f) => "<strong>" + esc(f.abreviation) + "</strong> " + esc(f.nomcomplet)).join(" &nbsp;·&nbsp; ") + "</p>";
  }
  return html;
}

/* ---------- Carte des vins, tous les vins sans filtre (même gabarit que assets/js/cave.js) ---------- */

function renduCave(d) {
  const wines = (d.cave || []).filter((w) => oui(w.afficher) && w.appellation);
  wines.forEach((w, i) => { w._i = i; w._ord = num(w.ordre, 9999); });
  let secs = (d.sections || []).filter((s) => s.section).sort((a, b) => num(a.ordre, 99) - num(b.ordre, 99));
  const names = secs.map((s) => s.section);
  wines.forEach((w) => { if (w.section && names.indexOf(w.section) === -1) { names.push(w.section); secs.push({ section: w.section, afficher: "OUI" }); } });
  secs = secs.filter((s) => oui(s.afficher) && wines.some((w) => w.section === s.section));
  const abrev = {};
  (d.abreviations || []).filter((a) => oui(a.afficher) && a.abreviation).forEach((a) => { abrev[a.abreviation.toLowerCase()] = a.signification; });

  const vin = (w) => {
    const tags = [];
    if (w.format) tags.push(w.format);
    (w.mentions || "").split(",").forEach((m) => { m = m.trim(); if (m) tags.push(m); });
    const bottle = argent(w.prixbouteille), glass = argent(w.prixverre);
    return '<article class="wine"><div>' +
      '<h4 class="wine__name">' + esc(w.appellation) + (w.millesime ? ' <span class="wine__year">' + esc(w.millesime) + "</span>" : "") + "</h4>" +
      (w.description ? '<p class="wine__desc">' + esc(w.description) + "</p>" : "") +
      (tags.length ? '<div class="wine__tags">' + tags.map((t) => {
        const title = abrev[t.split(" ")[0].toLowerCase()];
        return "<span" + (title ? ' title="' + esc(title) + '"' : "") + ">" + esc(t) + "</span>";
      }).join("") + "</div>" : "") +
      '</div><div class="wine__price">' +
      (bottle ? (glass ? "<small>Bouteille</small>" : "") + bottle : "") +
      (glass ? '<div class="glass"><small>Verre</small>' + glass + "</div>" : "") +
      "</div></article>";
  };

  let html = "";
  secs.forEach((s) => {
    const ws = wines.filter((w) => w.section === s.section);
    if (!ws.length) return;
    html += '<section class="cave__sec"><h2>' + esc(s.section) + "</h2>";
    if (s.textedintroduction) html += '<p class="cave__intro">' + esc(s.textedintroduction) + "</p>";
    const groups = [], gi = {};
    ws.forEach((w) => {
      const k = w.pays + "|" + w.region;
      if (!(k in gi)) { gi[k] = groups.length; groups.push({ pays: w.pays, region: w.region, ws: [] }); }
      groups[gi[k]].ws.push(w);
    });
    let lastPays = null;
    groups.forEach((g) => {
      if (g.pays && g.pays !== lastPays) { html += '<h3 class="cave__pays">' + esc(g.pays) + "</h3>"; lastPays = g.pays; }
      if (g.region) html += '<p class="cave__reg">' + esc(g.region) + "</p>";
      g.ws.sort((a, b) => a._ord - b._ord || a._i - b._i).forEach((w) => { html += vin(w); });
    });
    if (s.textedefin) html += '<p class="cave__intro">' + esc(s.textedefin) + "</p>";
    html += "</section>";
  });
  return html;
}
