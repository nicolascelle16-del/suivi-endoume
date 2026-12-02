/* ---------- ressenti de fin de séance (U19) : RPE + plaisir + forme + une question ciblée selon la motivation ----------
   S'ouvre pour un joueur dès que le coach a noté sa séance (fiche.rpeOuv = dates d'entraînement notées), jusqu'à 2 jours après.
   Données : fiches/{fid}/ressenti/profil (ce qui motive le joueur : choisi par lui, corrigeable par le coach)
             fiches/{fid}/ressenti/{date} (réponses d'une séance). Le joueur écrit et lit les siennes, le staff lit tout.
   Charge de séance (méthode de Foster) = RPE × durée en minutes, durée prise dans la séance prévue du carnet BMF (90 min sinon).
   Ce ne sont pas des notes : rien n'est montré aux autres joueurs, aucun profil n'est affiché comme une étiquette. */
const BORG = [[0, "Repos"], [1, "Très très facile"], [2, "Facile"], [3, "Modéré"], [4, "Un peu dur"], [5, "Dur"], [6, "Dur +"], [7, "Très dur"], [8, "Très dur +"], [9, "Presque max"], [10, "Maximal"]];
const FORMES = [["fatigue", "Fatigué"], ["moyen", "Moyen"], ["forme", "En forme"]];
/* ce qui donne envie de venir : texte vu par le joueur (à la 1re personne), libellé court pour le staff */
const MOTIVS = {
  progres: { j: "Progresser, voir que je m'améliore", s: "Progrès" },
  competition: { j: "Gagner, être parmi les meilleurs", s: "Compétition" },
  collectif: { j: "Le groupe, jouer avec mes coéquipiers", s: "Collectif" },
  reconnaissance: { j: "Que le coach voie ce que je fais de bien", s: "Reconnaissance" },
  plaisir: { j: "Le plaisir de jouer au ballon", s: "Plaisir du jeu" },
};
/* question ciblée selon la motivation : a = réponse fermée, b = réponse libre courte (facultative) */
const QCIBLE = {
  progres: { q: "Qu'as-tu réussi aujourd'hui que tu ne réussissais pas avant ?", a: ["Rien de nouveau", "Un peu", "Clairement"], b: "Quoi ? (facultatif)" },
  competition: { q: "As-tu gagné tes duels et le défi du jour ?", a: ["Peu", "Autant que perdus", "La plupart"], b: "Ton meilleur duel (facultatif)" },
  collectif: { q: "T'es-tu senti utile à l'équipe aujourd'hui ?", a: ["Pas vraiment", "Un peu", "Oui, beaucoup"], b: "Un coéquipier qui t'a aidé (facultatif)" },
  reconnaissance: { q: "As-tu fait quelque chose de bien que le coach doit savoir ?", a: ["Pas aujourd'hui", "Un peu", "Oui"], b: "Qu'aurais-tu aimé qu'il remarque ? (facultatif)" },
  plaisir: { q: "Quel moment de la séance t'a le plus plu ?", a: ["L'échauffement", "Les exercices", "Le jeu / le match"], b: "Pourquoi ? (facultatif)" },
};
const RS_JOURS = 7; // rempli au début de la séance suivante : reste ouvert 7 jours après la séance notée
const minutesDe = s => { const m = String(s || "").toLowerCase().replace(/\s/g, "").match(/^(\d+)h(\d{0,2})$|^(\d+)(?:min|mn|')?$/); if (!m) return null; return m[1] != null ? +m[1] * 60 + (+m[2] || 0) : +m[3]; };
function dureeSeance(g, date) {
  const e = Object.values(S.carnet || {}).find(x => x && x.kind === "seance" && x.groupe === g && x.date === date);
  return (e && minutesDe(e.duree)) || 90;
}
/* appelé quand le coach enregistre des notes U19 : ouvre le ressenti pour les entraînements notés récents */
function ouvrirRessenti(raw, notes) {
  const d0 = ilYa(RS_JOURS), dates = (notes || []).filter(n => n && n.type !== "Match" && typeof n.date === "string" && n.date >= d0 && n.date <= today()).map(n => n.date);
  const avant = Array.isArray(raw && raw.rpeOuv) ? raw.rpeOuv : [];
  if (!dates.length) return null;
  const tout = [...new Set([...avant, ...dates])].sort().slice(-8);
  return tout.join() === avant.join() ? null : tout;
}
function watchRessenti(fid) {
  if (S.subs["rs-" + fid] || S.demo) { S.ressentis = S.ressentis || {}; S.ressentis[fid] = S.ressentis[fid] || {}; return; }
  S.ressentis = S.ressentis || {};
  S.subs["rs-" + fid] = S.db.collection("fiches/" + fid + "/ressenti").onSnapshot(q => {
    S.ressentis[fid] = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); softRender();
  }, () => { S.ressentis[fid] = S.ressentis[fid] || {}; });
}
const rsDe = fid => (S.ressentis && S.ressentis[fid]) || null;
function ressentiAFaire(fid, f) {
  if (!f || groupOf(f) !== "U19") return [];
  const r = rsDe(fid); if (!r) return [];
  const d0 = ilYa(RS_JOURS);
  return (Array.isArray(f.rpeOuv) ? f.rpeOuv : []).filter(d => d >= d0 && d <= today() && !r[d]).sort().reverse();
}
async function ecrireRessenti(fid, id, data) {
  if (S.demo) { S.ressentis[fid] = { ...(S.ressentis[fid] || {}), [id]: data }; return; }
  await S.db.doc(`fiches/${fid}/ressenti/${id}`).set(data);
}
/* curseur rapide (glisser ou toucher) avec la valeur en clair au-dessus */
function curseur(min, max, val, lib, onChange, cls) {
  const out = h("output", { class: "rs-val" });
  const r = h("input", { type: "range", min: String(min), max: String(max), step: "1", value: String(val), class: "rs-range " + (cls || ""), "aria-valuetext": lib(val) });
  const maj = () => { const v = +r.value; out.textContent = lib(v); r.setAttribute("aria-valuetext", lib(v)); r.style.setProperty("--p", ((v - min) / (max - min) * 100) + "%"); onChange(v); };
  r.addEventListener("input", maj); maj();
  return h("div", { class: "rs-cur" }, out, r, h("div", { class: "rs-bornes" }, h("span", {}, lib(min)), h("span", {}, lib(max))));
}
/* boutons à choix unique */
function choix(opts, val, onPick, cls) {
  const box = h("div", { class: "rs-choix " + (cls || ""), role: "radiogroup" });
  const maj = () => box.querySelectorAll("button").forEach(b => b.setAttribute("aria-checked", String(b.dataset.v === String(val))));
  for (const [v, lab, sub] of opts) box.append(h("button", { type: "button", class: "rs-c", role: "radio", "data-v": String(v), onclick: () => { val = v; maj(); onPick(v); } }, h("b", {}, String(lab)), sub ? h("small", {}, sub) : null));
  maj(); return box;
}
/* carte côté joueur : d'abord « ce qui te motive » (une fois), puis le ressenti de la séance */
function ressentiCard(fid, f) {
  if (!f || groupOf(f) !== "U19") return null;
  watchRessenti(fid);
  const afaire = ressentiAFaire(fid, f); if (!afaire.length) return null;
  const r = rsDe(fid) || {}, prof = r.profil;
  const card = h("div", { class: "card stack rs-card", id: "ressenti-card" });
  const msg = h("span", { class: "note", role: "status" });
  if (!prof) {
    const pd = S.rsProf = S.rsProf || { p1: null, p2: null }; // gardé dans S pour survivre aux rafraîchissements de l'écran
    card.append(h("h3", { style: "margin:0" }, "Avant ton premier ressenti"), h("p", { class: "note", style: "margin:0" }, "Qu'est-ce qui te donne le plus envie de venir à l'entraînement ? Une seule réponse, puis une deuxième si tu veux. Ça sert à te poser chaque fois une question qui te ressemble."));
    const opts = Object.entries(MOTIVS).map(([k, m]) => [k, m.j]);
    const c2 = h("div", {});
    const second = () => { c2.textContent = ""; if (pd.p1) c2.append(h("p", { class: "note", style: "margin:4px 0" }, "Et en deuxième (facultatif) :"), choix(opts.filter(o => o[0] !== pd.p1), pd.p2, v => { pd.p2 = v; }, "rs-col")); };
    second();
    card.append(choix(opts, pd.p1, v => { pd.p1 = v; if (pd.p2 === v) pd.p2 = null; second(); }, "rs-col"), c2,
      h("div", { class: "row" }, h("button", { class: "btn", onclick: async () => {
        if (!pd.p1) { msg.textContent = "Choisis au moins une réponse."; return; }
        try { await ecrireRessenti(fid, "profil", { p1: pd.p1, p2: pd.p2 || null, par: "joueur", at: new Date().toISOString() }); S.rsProf = null; render(); } catch (e) { msg.textContent = "Échec : réessaie."; }
      } }, "Continuer"), msg));
    return card;
  }
  const d = afaire[0], st = S.rsDraft && S.rsDraft.d === d ? S.rsDraft : (S.rsDraft = { d, rpe: 5, plaisir: 3, forme: 1, a: 1, b: "" });
  // question ciblée : motivation principale, et la deuxième une séance sur deux
  const k = prof.p2 && new Date(d + "T12:00:00").getDate() % 2 === 0 ? prof.p2 : prof.p1, Q = QCIBLE[k] || QCIBLE.plaisir;
  const bIn = h("input", { type: "text", maxlength: "140", placeholder: Q.b, value: st.b, "aria-label": Q.b, oninput: e => { st.b = e.target.value; } });
  const PL = ["Pas du tout", "Peu", "Moyen", "Beaucoup", "Énorme"];
  card.append(h("h3", { style: "margin:0" }, `Ton ressenti · séance du ${fmtLong(d)}`), h("p", { class: "note", style: "margin:0" }, "Fais glisser les curseurs puis envoie : 20 secondes. Seul le staff voit tes réponses."),
    h("div", { class: "rs-q" }, h("b", {}, "La séance a été dure comment ?"), curseur(0, 10, st.rpe, v => `${v} · ${BORG[v][1]}`, v => { st.rpe = v; }, "rs-rpe")),
    h("div", { class: "rs-q" }, h("b", {}, "Tu as pris du plaisir ?"), curseur(1, 5, st.plaisir, v => PL[v - 1], v => { st.plaisir = v; })),
    h("div", { class: "rs-q" }, h("b", {}, "Comment tu te sentais en arrivant ?"), curseur(0, 2, st.forme, v => FORMES[v][1], v => { st.forme = v; })),
    h("div", { class: "rs-q" }, h("b", {}, Q.q), curseur(0, 2, st.a, v => Q.a[v], v => { st.a = v; }), bIn),
    h("div", { class: "row" }, h("button", { class: "btn", onclick: async e => {
      e.target.disabled = true;
      try { await ecrireRessenti(fid, d, { date: d, rpe: st.rpe, plaisir: st.plaisir, forme: FORMES[st.forme][0], prof: k, a: st.a, b: st.b.trim().slice(0, 140), at: new Date().toISOString() }); S.rsDraft = null; S.flash = "Merci, ton ressenti est envoyé au staff."; render(); }
      catch (err) { e.target.disabled = false; msg.textContent = "Échec : réessaie."; }
    } }, "Envoyer"), msg));
  if (afaire.length > 1) card.append(h("p", { class: "note", style: "margin:0" }, `Encore ${afaire.length - 1} séance${afaire.length > 2 ? "s" : ""} à remplir ensuite.`));
  return card;
}
/* côté staff : séances d'un joueur avec charge */
function seancesRessenti(fid, f) {
  const r = rsDe(fid) || {}, g = groupOf(f);
  return Object.entries(r).filter(([k, x]) => k !== "profil" && x && typeof x.rpe === "number").map(([, x]) => { const duree = dureeSeance(g, x.date); return { ...x, duree, charge: x.rpe * duree }; }).sort((a, b) => a.date < b.date ? 1 : -1);
}
/* charge hebdo (lundi → dimanche) et ratio semaine / moyenne des 3 précédentes */
function chargeSemaines(liste, l0) {
  const somme = l => liste.filter(x => x.date >= l && x.date <= plusJours(l, 6)).reduce((a, x) => a + x.charge, 0);
  const cur = somme(l0), prev = [1, 2, 3].map(i => somme(plusJours(l0, -7 * i)));
  const base = prev.filter(v => v > 0), moy = base.length ? base.reduce((a, b) => a + b, 0) / base.length : null;
  return { cur, prev, moy, ratio: moy ? cur / moy : null };
}
function alertesRessenti(fid, f) {
  const l = seancesRessenti(fid, f), out = [];
  if (l.length >= 2 && l[0].rpe >= 8 && l[1].rpe >= 8) out.push(`RPE ${l[1].rpe} puis ${l[0].rpe}`);
  if (l.length >= 2 && l[0].plaisir <= 2 && l[1].plaisir <= 2) out.push("plaisir bas 2 séances de suite");
  const c = chargeSemaines(l, lundiDe(today())); if (c.ratio && c.ratio >= 1.5 && c.cur > 0) out.push(`charge ×${n1(c.ratio)} par rapport aux 3 semaines d'avant`);
  return out;
}
function ressentiCoachCard(fid, f) {
  if (groupOf(f) !== "U19") return null;
  watchRessenti(fid);
  const r = rsDe(fid) || {}, prof = r.profil, l = seancesRessenti(fid, f);
  const card = h("div", { class: "card stack rs-coach" }, h("h3", { style: "margin:0" }, "Ressenti des séances"));
  // profil de motivation, visible par le staff seulement
  const sel1 = h("select", { "aria-label": "Motivation principale" }, h("option", { value: "" }, "Pas encore renseigné"), Object.entries(MOTIVS).map(([k, m]) => h("option", { value: k, selected: prof && prof.p1 === k }, m.s)));
  const sel2 = h("select", { "aria-label": "Motivation secondaire" }, h("option", { value: "" }, "Aucune"), Object.entries(MOTIVS).map(([k, m]) => h("option", { value: k, selected: prof && prof.p2 === k }, m.s)));
  const m = h("span", { class: "note" });
  card.append(h("p", { class: "note", style: "margin:0" }, prof ? `Ce qui le motive (${prof.par === "coach" ? "corrigé par le staff" : "choisi par le joueur"}) :` : "Le joueur choisira ce qui le motive à son premier ressenti. Tu peux aussi le renseigner :"),
    h("div", { class: "row" }, h("label", { class: "field" }, "Principale", sel1), h("label", { class: "field" }, "Secondaire", sel2),
      h("button", { class: "btn small ghost", onclick: async () => { if (!sel1.value) { m.textContent = "Choisis la motivation principale."; return; } try { await ecrireRessenti(fid, "profil", { p1: sel1.value, p2: sel2.value && sel2.value !== sel1.value ? sel2.value : null, par: "coach", at: new Date().toISOString() }); m.textContent = "Enregistré."; render(); } catch (e) { m.textContent = "Échec : réessaie."; } } }, "Enregistrer"), m));
  if (!l.length) { card.append(h("p", { class: "note", style: "margin:0" }, "Aucun ressenti pour l'instant. Le questionnaire s'ouvre pour le joueur dès que tu notes sa séance.")); return card; }
  const c = chargeSemaines(l, lundiDe(today())), al = alertesRessenti(fid, f);
  card.append(h("div", { class: "rs-kpis" },
    h("div", {}, h("small", {}, "Charge cette semaine"), h("b", {}, `${c.cur} UA`)),
    h("div", {}, h("small", {}, "Moyenne 3 sem. d'avant"), h("b", {}, c.moy == null ? "–" : `${Math.round(c.moy)} UA`)),
    h("div", {}, h("small", {}, "Dernier RPE"), h("b", {}, `${l[0].rpe}/10`))));
  if (al.length) card.append(h("p", { class: "err", style: "margin:0" }, "⚠️ " + al.join(" · ")));
  const t = h("table", { class: "rs-tab" }, h("tr", {}, ["Séance", "RPE", "Durée", "Charge", "Plaisir", "Forme"].map(x => h("th", {}, x))));
  for (const x of l.slice(0, 8)) {
    const Q = QCIBLE[x.prof] || QCIBLE.plaisir;
    t.append(h("tr", {}, h("td", {}, fmtDate(x.date)), h("td", {}, String(x.rpe)), h("td", {}, x.duree + "'"), h("td", {}, h("b", {}, String(x.charge))), h("td", {}, x.plaisir + "/5"), h("td", {}, (FORMES.find(y => y[0] === x.forme) || [, "–"])[1])),
      h("tr", { class: "rs-cible" }, h("td", { colspan: "6" }, h("span", { class: "note" }, `${(MOTIVS[x.prof] || {}).s || ""} · ${Q.q} `), h("b", {}, Q.a[x.a] || "–"), x.b ? ` · « ${x.b} »` : "")));
  }
  card.append(h("div", { class: "rs-scroll" }, t), h("p", { class: "note", style: "margin:0" }, "Charge = RPE × durée de la séance (méthode de Foster, en unités arbitraires). Durée prise dans ta séance prévue du carnet BMF, 90 min sinon."));
  return card;
}
/* « À traiter » du coach : alertes de ressenti des U19 (lecture une fois par ouverture) */
function ressentiItems(fs, nom, go) {
  const out = [];
  for (const [fid, f] of fs) { if (groupOf(f) !== "U19" || isTemp(fid) || f.exemple) continue; watchRessenti(fid); const al = alertesRessenti(fid, f); if (al.length) out.push([fid, al]); }
  return out.map(([fid, al]) => ({ c: "rouge", t: `${nom(fid)} : ressenti à surveiller`, d: al.join(" · "), lab: "Voir", go: go(fid) }));
}
