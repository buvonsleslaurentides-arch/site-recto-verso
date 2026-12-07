/* =====================================================================
   RÉGLAGES DU SITE RECTO VERSO
   Tous les liens externes sont ici : Google Sheets, Libro, Mailchimp,
   Square. Pour changer un lien, on le change ici seulement.
   ===================================================================== */
window.RV_CONFIG = {
  telephone: "450 229-9555",
  courriel: "info@rectoverso.ca",

  /* Menus gérés dans Google Sheets (Fichier > Partager > Publier sur le Web).
     base = lien publié jusqu'au mot « pub »; gid = numéro de chaque onglet. */
  sheets: {
    menu: {
      base: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSyLr1xuksZi4Tqve5p1POulMq1WbgTEyIT70WTezyG-sMGyV9Sm_UAZAT0E7ubvPLXBJgrFrJbjemw/pub",
      gid: { menu: "1386654734", sections: "945237083", fournisseurs: "1846581341" }
    },
    boire: {
      base: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRP2FLEBgmijcXqamw7yCTIapzvwIm3fdLdlpN5NPStKqJurvdyFtVPSvHBB1OtXtrYba1M72KCnrL4/pub",
      gid: { menu: "1481024916", sections: "168431308", fournisseurs: "495413044" }
    },
    cave: {
      base: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ-vfsPgIqOuNs-UcN2BmktIi2XIX2A2qr2JU9stjWN7DlDjsqmBR8fBX5Tnu5Z5ISSqlRGXgA1rDZY/pub",
      gid: { cave: "134340677", sections: "2115445129", abreviations: "1662158786" }
    }
  },

  /* Réservations Libro */
  libro: "https://widgets.libroreserve.com/WEB/QC016312926888/book",

  /* Infolettre Mailchimp (adresse action du formulaire intégré) */
  mailchimp: "https://rectoverso.us14.list-manage.com/subscribe/post?u=fa7df796fc86d41d43d5b9fca&id=6450de2a33&f_id=001dbbe5f0",

  /* Cartes cadeaux Square */
  carteCadeau: "https://squareup.com/gift/9KC6S4JRP87XM/order"
};
