/* ---------- petites fonctions de date (le sondage WhatsApp a été retiré en décembre 2026) ---------- */
const jourLong = d => { try { const t = new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }); return t.charAt(0).toUpperCase() + t.slice(1); } catch (e) { return d; } };
const ilYa = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
