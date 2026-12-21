"use client";
import { useEffect, useRef, useState } from "react";
import { parseLines, detectEuro, pdfToText, EUR_XOF } from "./importLignes";

const fmt = (n) => (Number(n) || 0).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
const fmt2 = (n) => (Number(n) || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Fenêtre « Importer des lignes » : PDF fournisseur ou texte collé → articles du devis
export default function ImportDialog({ onClose, onApply, hasItems }) {
  const [lines, setLines] = useState(null);   // lignes lues
  const [euro, setEuro] = useState(false);    // prix source en euros ?
  const [prix, setPrix] = useState("convert"); // convert | source | zero
  const [coef, setCoef] = useState("1");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [fname, setFname] = useState("");
  const [useDelai, setUseDelai] = useState(true);
  const box = useRef(null);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    box.current && box.current.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const load = (raw) => {
    const L = parseLines(raw);
    if (!L.length) { setErr("Aucune ligne reconnue. Il faut des lignes avec une référence (PN) de 6 à 10 chiffres, une désignation, puis quantité / prix."); setLines(null); return; }
    setErr(""); const e = detectEuro(raw); setEuro(e); setPrix(e ? "convert" : "source");
    setLines(L.map((l) => ({ ...l, on: true })));
  };
  const onFile = async (f) => {
    if (!f) return;
    setBusy(true); setErr(""); setFname(f.name);
    try { load(await pdfToText(f)); }
    catch (e) { setErr("Impossible de lire ce PDF (PDF scanné ou protégé ?). Essayez de copier-coller le texte des lignes ci-dessous."); }
    setBusy(false);
  };

  const k = Math.max(0, parseFloat(String(coef).replace(",", ".")) || 0);
  const priceOf = (l) => prix === "zero" ? 0 : prix === "convert" ? Math.round(l.pu * EUR_XOF * k) : Math.round(l.pu * k * 100) / 100;
  const chosen = (lines || []).filter((l) => l.on);
  const delais = [...new Set(chosen.map((l) => l.delai).filter(Boolean))];
  const total = chosen.reduce((s, l) => s + l.qte * priceOf(l), 0);
  const all = lines && lines.every((l) => l.on);

  const apply = (mode) => onApply(
    chosen.map((l) => ({ ref: l.ref, desig: l.desig, qte: l.qte, pu: priceOf(l), remise: "" })),
    mode,
    useDelai && delais.length === 1 ? delais[0] : null,
  );

  return (
    <div className="dlg-back no-print" onClick={onClose}>
      <div className="dlg" role="dialog" aria-modal="true" aria-label="Importer des lignes" tabIndex={-1} ref={box} onClick={(e) => e.stopPropagation()}>
        <div className="drawhead">
          <h2>Importer des lignes d'un devis fournisseur</h2>
          <button className="drawclose" onClick={onClose} aria-label="Fermer">×</button>
        </div>

        {!lines ? (
          <>
            <label className="dropzone">
              <input type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { onFile(e.target.files[0]); e.target.value = ""; }} />
              <b>{busy ? "Lecture du PDF…" : "📄 Choisir un PDF (ex. offre Grundfos)"}</b>
              <span>Les lignes Référence / Désignation / Qté / Prix sont repérées automatiquement.</span>
            </label>
            <p className="sub" style={{ margin: "12px 0 6px" }}>… ou collez le texte des lignes (depuis un e-mail, Excel, un PDF) :</p>
            <textarea className="paste" rows={6} value={text} onChange={(e) => setText(e.target.value)}
              placeholder={"1 95027325 SQF 0.6-2 N Rp 1 1/4 cpl. 1 1 228,05 1 228,05\n2 95027327 SQF 0.6-3 N Rp 1 1/4 cpl. 1 1 228,05 1 228,05"} />
            <div className="dlg-actions">
              <button className="primary" disabled={!text.trim()} onClick={() => load(text)}>Lire le texte</button>
            </div>
            {err ? <p className="dlg-err">{err}</p> : null}
          </>
        ) : (
          <>
            <p className="sub" style={{ marginTop: 0 }}>
              {lines.length} ligne{lines.length > 1 ? "s" : ""} trouvée{lines.length > 1 ? "s" : ""}{fname ? " dans " + fname : ""}
              {euro ? " · prix en euros" : ""}. Décochez celles à ne pas reprendre.
              <button className="linkbtn" onClick={() => { setLines(null); setFname(""); }}>Changer de fichier</button>
            </p>

            <div className="dlg-opts">
              <div className="seg small" role="group" aria-label="Prix">
                <button aria-pressed={prix === "convert"} onClick={() => setPrix("convert")}>€ → F CFA</button>
                <button aria-pressed={prix === "source"} onClick={() => setPrix("source")}>Prix tels quels</button>
                <button aria-pressed={prix === "zero"} onClick={() => setPrix("zero")}>Prix à 0 (je saisis)</button>
              </div>
              {prix !== "zero" ? (
                <label className="coef">Coefficient
                  <input type="number" step="0.01" min="0" value={coef} onChange={(e) => setCoef(e.target.value)} />
                  <span className="sub">{prix === "convert" ? "PU = prix € × " + EUR_XOF.toLocaleString("fr-FR") + " × coef." : "PU = prix × coef."} (1 = sans marge, 1,3 = +30 %)</span>
                </label>
              ) : null}
            </div>

            <div className="dlg-table">
              <table>
                <thead>
                  <tr>
                    <th><input type="checkbox" checked={all} onChange={(e) => setLines(lines.map((l) => ({ ...l, on: e.target.checked })))} aria-label="Tout cocher" /></th>
                    <th>Réf. (PN)</th><th>Désignation</th><th className="r">Qté</th><th className="r">Prix source</th><th className="r">PU importé</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i} className={l.on ? "" : "off"}>
                      <td><input type="checkbox" checked={l.on} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))} aria-label={"Importer " + l.ref} /></td>
                      <td>{l.ref}</td><td>{l.desig}</td><td className="r">{fmt(l.qte)}</td>
                      <td className="r">{fmt2(l.pu)}{euro ? " €" : ""}</td><td className="r"><b>{fmt(priceOf(l))}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="dlg-foot">
              <span>{chosen.length} ligne{chosen.length > 1 ? "s" : ""} · total HT importé : <b>{fmt(total)} {prix === "convert" ? "F CFA" : ""}</b></span>
              {delais.length === 1 ? (
                <label className="chk small"><input type="checkbox" checked={useDelai} onChange={(e) => setUseDelai(e.target.checked)} /> Délai de livraison : « {delais[0]} »</label>
              ) : null}
            </div>
            <div className="dlg-actions">
              {hasItems ? <button disabled={!chosen.length} onClick={() => apply("append")}>Ajouter à la suite des articles</button> : null}
              <button className="primary" disabled={!chosen.length} onClick={() => apply("replace")}>{hasItems ? "Remplacer les articles" : "Importer les lignes"}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
