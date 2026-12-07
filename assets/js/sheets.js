/* RECTO VERSO — lecture des Google Sheets publiés (CSV) */
window.RV_SHEETS = (function () {
  function parseCSV(text) {
    text = String(text || "").replace(/^﻿/, "");
    var rows = [], row = [], val = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text.charAt(i);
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
  function key(h) { return norm(h).replace(/[^a-z0-9]/g, ""); }
  function objects(text) {
    var r = parseCSV(text);
    if (!r.length) return [];
    var heads = r[0].map(key);
    return r.slice(1).filter(function (x) { return x.some(function (v) { return v.trim() !== ""; }); })
      .map(function (x) { var o = {}; heads.forEach(function (h, i) { o[h] = (x[i] || "").trim(); }); return o; });
  }
  function url(base, gid) { return base + "?gid=" + gid + "&single=true&output=csv&t=" + Date.now(); }
  function load(base, gids) {
    var names = Object.keys(gids);
    return Promise.all(names.map(function (n) {
      return fetch(url(base, gids[n])).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); });
    })).then(function (texts) {
      var out = {};
      names.forEach(function (n, i) { out[n] = objects(texts[i]); });
      return out;
    });
  }
  return {
    load: load,
    norm: norm,
    yes: function (v) { return /^(oui|true|vrai|yes|x|1)$/i.test(String(v || "").trim()); },
    num: function (v, dflt) { var n = parseFloat(String(v || "").replace(/[^\d,.\-]/g, "").replace(",", ".")); return isNaN(n) ? dflt : n; },
    money: function (v) {
      var n = parseFloat(String(v || "").replace(/[^\d,.]/g, "").replace(",", "."));
      if (isNaN(n)) return "";
      return (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ",")) + " $";
    },
    esc: function (s) {
      return String(s || "").replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }
  };
})();
