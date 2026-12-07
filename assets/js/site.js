/* RECTO VERSO — fonctions communes à toutes les pages :
   menu mobile, fenêtre de réservation Libro, infolettre Mailchimp, année. */
(function () {
  var C = window.RV_CONFIG || {};

  /* Menu mobile */
  var toggle = document.querySelector(".menu-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    document.querySelectorAll(".nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        document.body.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }


  /* Offres datées : un élément data-jusqua="AAAA-MM-JJTHH:MM:SS-05:00" disparaît à cette date;
     une section dont toutes les offres ont disparu disparaît aussi. */
  var now = Date.now();
  document.querySelectorAll("[data-jusqua]").forEach(function (el) {
    var t = Date.parse(el.getAttribute("data-jusqua"));
    if (!isNaN(t) && now >= t) el.remove();
  });
  document.querySelectorAll(".fetes").forEach(function (sec) {
    if (!sec.querySelector(".fete")) sec.remove();
  });

  /* Liens Carte cadeau */
  document.querySelectorAll("[data-carte-cadeau]").forEach(function (a) { if (C.carteCadeau) a.href = C.carteCadeau; });

  /* Année du pied de page */
  document.querySelectorAll("[data-annee]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Fenêtre de réservation : tout lien vers /reserver/ l'ouvre */
  var modal = document.getElementById("booking");
  if (modal && C.libro) {
    var frame = modal.querySelector(".booking__frame");
    var lastFocus = null;
    var isBooking = function (a) {
      if (!a) return false;
      var href = a.getAttribute("href") || "";
      return a.hasAttribute("data-reserver") || /^\/?reserver\/?(#.*)?$/.test(href.replace(location.origin, ""));
    };
    var open = function () {
      if (!frame.src) frame.src = C.libro;
      lastFocus = document.activeElement;
      modal.hidden = false;
      document.body.classList.add("no-scroll");
      modal.querySelector(".booking__close").focus();
    };
    var close = function () {
      modal.hidden = true;
      document.body.classList.remove("no-scroll");
      if (lastFocus) lastFocus.focus();
    };
    modal.querySelectorAll("[data-libro-direct]").forEach(function (a) { a.href = C.libro; });
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (isBooking(a) && !e.metaKey && !e.ctrlKey && !e.shiftKey && !document.body.classList.contains("page-reserver")) { e.preventDefault(); open(); }
      if (e.target.closest("[data-close]")) close();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) close(); });
    if (location.hash === "#reserver") open();
  }

  /* Infolettre Mailchimp */
  var form = document.querySelector(".news-form");
  if (form && C.mailchimp) {
    var msg = form.querySelector(".news-msg");
    var btn = form.querySelector("button");
    var say = function (t) { msg.textContent = t; };
    var translate = function (m) {
      m = String(m || "").toLowerCase();
      if (m.indexOf("already subscribed") > -1) return "Vous êtes déjà inscrit à notre infolettre. Merci!";
      if (m.indexOf("too many") > -1) return "Trop de tentatives. Veuillez réessayer dans quelques minutes.";
      if (m.indexOf("invalid") > -1 || m.indexOf("email") > -1) return "Cette adresse courriel ne semble pas valide.";
      return "L’inscription n’a pas fonctionné. Veuillez réessayer plus tard.";
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = form.EMAIL.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say("Veuillez entrer une adresse courriel valide.");
      if (!form.consent.checked) return say("Veuillez cocher la case pour accepter de recevoir l’infolettre.");
      var u = (C.mailchimp.match(/[?&]u=([^&]+)/) || [])[1];
      var id = (C.mailchimp.match(/[?&]id=([^&]+)/) || [])[1];
      var params = new URLSearchParams({ EMAIL: email, FNAME: form.FNAME.value.trim() });
      if (u && id) params.append("b_" + u + "_" + id, "");
      var cb = "rvNews" + Date.now();
      var s = document.createElement("script");
      var done = false;
      btn.disabled = true;
      say("Inscription en cours…");
      window[cb] = function (data) {
        done = true; btn.disabled = false;
        if (data && data.result === "success") { say("Merci! Un courriel de confirmation vient de vous être envoyé."); form.reset(); }
        else say(translate(data && data.msg));
        delete window[cb]; s.remove();
      };
      s.onerror = function () { btn.disabled = false; say(translate("")); };
      setTimeout(function () { if (!done) { btn.disabled = false; say(translate("")); } }, 12000);
      s.src = C.mailchimp.replace("/post?", "/post-json?") + "&" + params.toString() + "&c=" + cb;
      document.body.appendChild(s);
    });
  }
})();
