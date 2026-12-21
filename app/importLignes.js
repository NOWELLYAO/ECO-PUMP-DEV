// Lecture des lignes d'un devis fournisseur (PDF ou texte collé).
// Reconnaît les lignes du type :
//   « 1 95027325 SQF 0.6-2 N Rp 1 1/4 cpl. 1 1 228,05 1 228,05 6-8 semaines »
//   N° (facultatif) · Référence / PN · Désignation · Qté · Prix unitaire · Montant · (reste ignoré)

export const EUR_XOF = 655.957; // parité fixe euro → franc CFA

// "1 228,05" / "1.228,05" / "1228.05" / "57,20" → nombre
const toNum = (s) => {
  let t = String(s).replace(/[\s\u00a0\u202f']/g, "");
  if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  else t = t.replace(/,/g, "");
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : NaN;
};
const isMoneyEnd = (tok) => /^\d{1,3}([.,]\d{1,2})$/.test(tok) || /^\d+[.,]\d{2}$/.test(tok);
const isGroup = (tok) => /^\d{1,3}$/.test(tok);

// Cherche, après la référence, « qté  PU  montant » avec qté × PU = montant
function splitTail(tokens) {
  for (let i = 1; i < tokens.length - 1; i++) {
    if (!/^\d+([.,]\d+)?$/.test(tokens[i])) continue;
    const q = toNum(tokens[i]);
    if (!(q > 0)) continue;
    // PU : 1 à 4 jetons (« 1 », « 228,05 ») dont le dernier finit par ,dd
    for (let a = i + 1; a < Math.min(tokens.length, i + 5); a++) {
      if (!isMoneyEnd(tokens[a])) { if (!isGroup(tokens[a])) break; continue; }
      const pu = toNum(tokens.slice(i + 1, a + 1).join(" "));
      for (let b = a + 1; b < Math.min(tokens.length, a + 5); b++) {
        if (!isMoneyEnd(tokens[b])) { if (!isGroup(tokens[b])) break; continue; }
        const mt = toNum(tokens.slice(a + 1, b + 1).join(" "));
        if (Math.abs(q * pu - mt) <= Math.max(0.02, mt * 0.001)) {
          return { desig: tokens.slice(0, i).join(" "), qte: q, pu, rest: tokens.slice(b + 1).join(" ") };
        }
      }
    }
  }
  return null;
}

export function parseLines(text) {
  const out = [];
  const lines = String(text).split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  for (const line of lines) {
    // Référence Grundfos / PN : 6 à 10 chiffres (éventuellement précédée du n° de ligne)
    const m = line.match(/^(?:(\d{1,3})[.)]?\s+)?(\d{6,10})\s+(.+)$/);
    if (!m) continue;
    const ref = m[2];
    const tokens = m[3].split(" ");
    const t = splitTail(tokens);
    if (t && t.desig) {
      const delai = (t.rest.match(/\d+\s*-\s*\d+\s*(semaines?|jours?|mois)|\d+\s*(semaines?|jours?|mois)/i) || [""])[0];
      out.push({ ref, desig: t.desig, qte: t.qte, pu: t.pu, delai });
    } else {
      // pas de prix lisible : on garde référence + désignation
      const desig = m[3].replace(/\s+\d+([.,]\d+)?(\s.*)?$/, "").trim() || m[3];
      out.push({ ref, desig, qte: 1, pu: 0, delai: "" });
    }
  }
  return out;
}

export const detectEuro = (text) => /€|\bEUR\b|euros?/i.test(text);

// Extrait le texte d'un PDF (dans le navigateur) en reconstituant les lignes
export async function pdfToText(file) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const all = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const { items } = await page.getTextContent();
    const rows = [];
    for (const it of items) {
      if (!it.str || !it.str.trim()) continue;
      const y = it.transform[5], x = it.transform[4];
      let row = rows.find((r) => Math.abs(r.y - y) < 3);
      if (!row) { row = { y, parts: [] }; rows.push(row); }
      row.parts.push({ x, s: it.str });
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) all.push(r.parts.sort((a, b) => a.x - b.x).map((q) => q.s.trim()).join(" "));
  }
  return all.join("\n");
}
