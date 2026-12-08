/* ---------- analyses de match ---------- */
/* PDF joint à une analyse : rangé à part (analysesPdf/{id}) pour ne pas alourdir equipe/{g} */
const PDF_MAX = 700 * 1024;
const tailleLib = n => n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + " Ko" : (n / 1024 / 1024).toFixed(1).replace(".", ",") + " Mo";
function lirePdf(file) { return new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = ko; r.readAsDataURL(file); }); }
async function donneesPdf(a) {
  S.pdfCache = S.pdfCache || {};
  if (S.pdfCache[a.id]) return S.pdfCache[a.id];
  let data = S.demo ? (S.pdfDemo || {})[a.id] : null;
  if (!S.demo) { const d = await S.db.doc("analysesPdf/" + a.id).get(); data = d.exists ? d.data().data : null; }
  if (!data) throw new Error("absent");
  const bin = atob(data), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return (S.pdfCache[a.id] = u8);
}
/* pdf.js (Mozilla, licence Apache 2.0) est servi depuis assets/pdfjs, chargé seulement quand un PDF s'affiche */
async function chargerPdfjs() {
  if (!S.pdfjs) {
    const m = await import(new URL("assets/pdfjs/pdf.min.mjs", location.href).href);
    m.GlobalWorkerOptions.workerSrc = new URL("assets/pdfjs/pdf.worker.min.mjs", location.href).href;
    S.pdfjs = m;
  }
  return S.pdfjs;
}
/* aperçu du PDF directement dans la page : chaque page en image, chargé quand la zone devient visible */
function apercuPdf(a) {
  const box = h("div", { class: "ana-apercu" }, h("p", { class: "note ana-charge" }, "Chargement du PDF…"));
  let lance = false;
  const lancer = async () => {
    if (lance) return; lance = true;
    try {
      const [u8, pdfjs] = await Promise.all([donneesPdf(a), chargerPdfjs()]);
      const doc = await pdfjs.getDocument({ data: u8.slice() }).promise;
      box.textContent = "";
      const large = Math.max(320, Math.min(900, box.clientWidth || 360)), dpr = Math.min(2, window.devicePixelRatio || 1);
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n), v1 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: large * dpr / v1.width });
        const cv = h("canvas", { class: "ana-page", width: String(Math.round(vp.width)), height: String(Math.round(vp.height)), "aria-label": `Page ${n} sur ${doc.numPages}` });
        box.append(cv);
        await page.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
      }
    } catch (e) { console.warn("apercuPdf", e); box.textContent = ""; box.append(h("p", { class: "note", style: "margin:0" }, "Aperçu indisponible sur cet appareil : utilise « Ouvrir en plein écran »." )); }
  };
  if ("IntersectionObserver" in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); lancer(); } }, { rootMargin: "300px" }); setTimeout(() => io.observe(box), 0); }
  else setTimeout(lancer, 0);
  return box;
}
async function ouvrirPdf(a, btn) {
  const w = window.open("", "_blank");
  const old = btn.textContent; btn.textContent = "Ouverture…";
  try {
    const u8 = await donneesPdf(a);
    const url = URL.createObjectURL(new Blob([u8], { type: "application/pdf" }));
    if (w) w.location.href = url; else { const l = h("a", { href: url, target: "_blank", download: (a.pdf && a.pdf.nom) || "analyse.pdf" }); document.body.append(l); l.click(); l.remove(); }
    btn.textContent = old;
  } catch (e) { if (w) w.close(); btn.textContent = "PDF introuvable : réessaie"; }
}
/* bandeau visuel d'un match : logo et nom des deux clubs, score, journée, résultat pour notre équipe */
function bandeauMatch(g, a) {
  const c = g === "U19" ? S.champ : null, ms = (c && Array.isArray(c.matchs)) ? c.matchs : [];
  const m = ms.find(x => a.mj ? x.j === a.mj : x.date === a.date); if (!m) return null;
  const ME = c.equipe, court = t => (c.noms && c.noms[t]) || t;
  const logo = t => { const src = (c.logos && c.logos[t]) || (typeof LOGOS !== "undefined" && LOGOS[t]); return src && /^data:image\/(jpeg|png);base64,/.test(src) ? h("img", { src, alt: "", class: "ab-logo" }) : h("span", { class: "ab-logo ab-vide" }, court(t).slice(0, 1)); };
  const club = t => h("div", { class: "ab-club" + (t === ME ? " ab-moi" : "") }, logo(t), h("span", {}, court(t)));
  const sc = Array.isArray(m.score) ? m.score : null;
  let res = "", cls = "";
  if (sc) { const moi = m.h === ME ? sc[0] : sc[1], eux = m.h === ME ? sc[1] : sc[0]; [res, cls] = moi > eux ? ["Victoire", "v"] : moi < eux ? ["Défaite", "d"] : ["Nul", "n"]; }
  return h("div", { class: "ana-band" + (cls ? " ab-" + cls : "") },
    club(m.h),
    h("div", { class: "ab-mid" }, h("small", {}, `J${m.j} · ${fmtDate(m.date)}`), h("b", { class: "ab-score" }, sc ? `${sc[0]} – ${sc[1]}` : "–"), res ? h("span", { class: "ab-res" }, res) : null),
    club(m.a));
}
function analysesCard(g, asCoach) {
  const eq = S.equipes[g] || {}, list = (Array.isArray(eq.analyses) ? eq.analyses : []).slice().sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
  const card = h("div", { class: "card stack" }, h("h3", { style: "margin:0" }, "Analyses de match"));
  if (asCoach) {
    const st = S.anaEdit && S.anaEdit.g === g ? S.anaEdit : { g, id: null, date: today(), titre: "", texte: "", pdf: null };
    const date = h("input", { type: "date", id: "ana-d-" + g, value: st.date });
    const titre = h("input", { id: "ana-t-" + g, maxlength: "80", placeholder: "Ex. J7 · Endoume – Simiane, 2-1" }); titre.value = st.titre;
    const fields = [h("label", { class: "field" }, "Date du match", date)];
    if (g === "U19" && S.champ && Array.isArray(S.champ.matchs)) {
      const ME = S.champ.equipe, sh = t => (S.champ.noms && S.champ.noms[t]) || t;
      const ms = S.champ.matchs.slice().sort((a, b) => a.j - b.j);
      const sel = h("select", { id: "ana-m-" + g }, h("option", { value: "" }, "Choisir un match de la saison (J1 à J22)"), ms.map((m, i) => h("option", { value: String(i) }, `J${m.j} · ${sh(m.h)} – ${sh(m.a)}${m.score ? " " + m.score.join("-") : ""}`)));
      sel.onchange = () => { const m = ms[+sel.value]; if (!m) return; st.mj = m.j; date.value = m.date; titre.value = `J${m.j} · ${sh(m.h)} – ${sh(m.a)}${m.score ? ", " + m.score.join("-") : ""}`; };
      fields.push(h("label", { class: "field", style: "flex:1;min-width:220px" }, "Match", sel));
    }
    const ta = h("textarea", { id: "ana-x-" + g, rows: "10", maxlength: "8000", placeholder: "Ton analyse du match : ce qui s'est passé, pourquoi, ce que tu en retiens, ce que tu changes…" }); ta.value = st.texte;
    const msg = h("span", { class: "note" });
    let fichier = null, retirerPdf = false;
    const fin = h("input", { type: "file", accept: "application/pdf,.pdf", id: "ana-p-" + g, style: "display:none" });
    const pdfLab = h("span", { class: "note" });
    const majPdf = () => { pdfLab.textContent = fichier ? `${fichier.name} (${tailleLib(fichier.size)})` : (st.pdf && !retirerPdf) ? `${st.pdf.nom} (déjà joint)` : "Aucun PDF joint"; pdfRm.style.display = (fichier || (st.pdf && !retirerPdf)) ? "" : "none"; };
    const pdfBtn = h("button", { class: "btn ghost small", type: "button", onclick: () => fin.click() }, "Importer le PDF");
    const pdfRm = h("button", { class: "linkbtn danger", type: "button", onclick: () => { fichier = null; fin.value = ""; retirerPdf = true; majPdf(); } }, "Retirer le PDF");
    fin.onchange = () => {
      const f = fin.files && fin.files[0]; if (!f) return;
      if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") { msg.className = "err"; msg.textContent = "Choisis un fichier PDF."; fin.value = ""; return; }
      if (f.size > PDF_MAX) { msg.className = "err"; msg.textContent = `PDF trop lourd (${tailleLib(f.size)}) : 700 Ko au maximum.`; fin.value = ""; return; }
      fichier = f; retirerPdf = false; msg.textContent = ""; majPdf();
    };
    majPdf();
    const save = h("button", { class: "btn small" }, st.id ? "Enregistrer les modifications" : "Publier l'analyse");
    save.onclick = async () => {
      const x = ta.value.trim(), t = titre.value.trim();
      const aPdf = !!fichier || (!!st.pdf && !retirerPdf);
      if (!x && !aPdf) { msg.className = "err"; msg.textContent = "Écris l'analyse ou importe un PDF avant d'enregistrer."; return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date.value)) { msg.className = "err"; msg.textContent = "Choisis la date du match."; return; }
      save.disabled = true;
      const item = { id: st.id || nid(), ...(st.mj ? { mj: st.mj } : {}), date: date.value, titre: t.slice(0, 80) || `Match du ${fmtDate(date.value)}`, texte: x.slice(0, 8000), at: new Date().toISOString() };
      if (aPdf) item.pdf = fichier ? { nom: fichier.name.slice(0, 120), taille: fichier.size } : st.pdf;
      const next = [...(eq.analyses || []).filter(a => a.id !== item.id), item];
      try {
        if (fichier) {
          msg.className = "note"; msg.textContent = "Envoi du PDF…";
          const data = await lirePdf(fichier);
          if (S.demo) S.pdfDemo = { ...(S.pdfDemo || {}), [item.id]: data };
          else await S.db.doc("analysesPdf/" + item.id).set({ g, nom: item.pdf.nom, data, at: item.at });
        }
        await writeEquipe(g, { analyses: next });
        if (retirerPdf && !fichier && st.pdf && !S.demo) { try { await S.db.doc("analysesPdf/" + item.id).delete(); } catch (e) {} }
        S.anaEdit = null; render();
      }
      catch (e) { save.disabled = false; msg.className = "err"; msg.textContent = "Échec de l'enregistrement : réessaie."; }
    };
    const cancel = st.id ? h("button", { class: "btn ghost small", onclick: () => { S.anaEdit = null; render(); } }, "Annuler") : null;
    card.append(h("div", { class: "row" }, fields), h("label", { class: "field" }, "Titre", titre), h("label", { class: "field" }, "Analyse", ta),
      h("div", { class: "row ana-pdf" }, pdfBtn, pdfLab, pdfRm, fin), h("div", { class: "row" }, save, cancel, msg),
      h("p", { class: "note", style: "margin:0" }, "Les joueurs du groupe peuvent lire les analyses publiées et ouvrir le PDF joint (700 Ko au maximum)."));
  }
  if (!list.length) card.append(h("p", { class: "note", style: "margin:0" }, "Aucune analyse publiée pour l'instant."));
  for (const [i, a] of list.entries()) {
    // chaque analyse = un bandeau du match (logos + score) qui s'ouvre ; la plus récente est ouverte
    const band = bandeauMatch(g, a);
    const item = h("details", { class: "hitem ana-item", open: i === 0 || (S.anaOuv && S.anaOuv[a.id]) || null, ontoggle: e => { S.anaOuv = { ...(S.anaOuv || {}), [a.id]: e.target.open }; } },
      h("summary", {}, band || h("div", { class: "hhead" }, h("strong", {}, a.titre || "Match"), h("span", { class: "pill" }, fmtLong(a.date)))),
      band ? h("div", { class: "hhead" }, h("strong", {}, a.titre || "Match"), h("span", { class: "pill" }, fmtLong(a.date))) : null,
      a.texte ? h("div", { class: "com-text", style: "white-space:pre-wrap" }, a.texte) : null);
    if (a.pdf) { const b = h("button", { class: "btn ghost small ana-ouvrir" }, `Ouvrir en plein écran · ${tailleLib(a.pdf.taille || 0)}`); b.onclick = () => ouvrirPdf(a, b); item.append(apercuPdf(a), h("div", { class: "row" }, b)); }
    if (asCoach) {
      const del = h("button", { class: "linkbtn danger" }, "Supprimer");
      del.onclick = async () => {
        if (del.dataset.c !== "1") { del.dataset.c = "1"; del.textContent = "Confirmer la suppression"; return; }
        try { await writeEquipe(g, { analyses: (eq.analyses || []).filter(x => x.id !== a.id) }); if (a.pdf && !S.demo) { try { await S.db.doc("analysesPdf/" + a.id).delete(); } catch (e) {} } render(); } catch (e) { del.textContent = "Échec : réessaie"; }
      };
      item.append(h("div", { class: "row" }, h("button", { class: "linkbtn", onclick: () => { S.anaEdit = { g, id: a.id, date: a.date, titre: a.titre || "", texte: a.texte || "", pdf: a.pdf || null }; render(); window.scrollTo({ top: 0 }); } }, "Modifier"), del));
    }
    card.append(item);
  }
  return card;
}

