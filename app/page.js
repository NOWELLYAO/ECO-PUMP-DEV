"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import ImportDialog from "./ImportDialog";

/* ====== Société ECO PUMP AFRIK (en-tête officiel) ====== */
const COMPANY = {
  name: "Eco Pump AFRIK",
  phone: "+225 0707806359",
  mail: "ecopumpafrik2@gmail.com",
  addr: "Cocody - Angré 7e Tranche",
  web: "www.ecopumpafrik.com",
  legal:
    "SARL U au Capital de 1 000 000 F CFA -  Siège Social : Cocody Angré 7e Tranche - Tel/FAX : 0707806359   N° RCCM : CI-ABJ-03-2025-B13-01148   N°CC : 2502156E - ECOBANK N° CI059 01010 122345076001 80 - E-mail : ecopumpafrik2@gmail.com - Site WEB : www.ecopumpafrik.com",
};

/* ====== Propositions des listes déroulantes ====== */
const DELAIS = [
  "Disponible en stock",
  "1 Mois date Commande",
  "2-3 Mois date Commande",
  "3-4 Mois date Commande",
  "6-7 Mois date Commande",
  "Voir différents items",
  "Sur commande",
];
const PAIEMENTS = [
  "60% Acompte - Solde à la Livraison",
  "50% Acompte - Solde à la Livraison",
  "100% à la commande",
  "Paiement à la livraison",
  "30 jours fin de mois",
  "Virement bancaire",
  "Chèque",
  "Espèces",
];
const DEVISES = ["F CFA", "EUR", "USD"];

/* Menu déroulant avec option « Autre… » pour saisir une valeur libre */
function Combo({ label, id, options, value, onChange }) {
  const inList = options.includes(value);
  return (
    <div className="fld">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={inList ? value : "__autre__"}
        onChange={(e) => onChange(e.target.value === "__autre__" ? "" : e.target.value)}
      >
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
        <option value="__autre__">Autre (préciser)…</option>
      </select>
      {!inList ? (
        <input style={{ marginTop: 6 }} placeholder="Saisir votre texte…" value={value} onChange={(e) => onChange(e.target.value)} />
      ) : null}
    </div>
  );
}

/* ====== Montant en lettres (français) ====== */
const U = ["zéro","un","deux","trois","quatre","cinq","six","sept","huit","neuf","dix","onze","douze","treize","quatorze","quinze","seize","dix-sept","dix-huit","dix-neuf"];
function deux(n, plural) {
  if (n < 20) return U[n];
  const d = Math.floor(n / 10), u = n % 10;
  if (d === 7) return u === 1 ? "soixante et onze" : "soixante-" + U[10 + u];
  if (d === 9) return "quatre-vingt-" + U[10 + u];
  const t = { 2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante", 8: "quatre-vingt" }[d];
  if (n === 80) return plural ? "quatre-vingts" : "quatre-vingt";
  if (u === 0) return t;
  if (u === 1 && d !== 8) return t + " et un";
  return t + "-" + U[u];
}
function trois(n, plural) {
  const c = Math.floor(n / 100), r = n % 100;
  if (c === 0) return deux(r, plural);
  const cent = c === 1 ? "cent" : U[c] + " cent";
  if (r === 0) return c > 1 && plural ? cent + "s" : cent;
  return cent + " " + deux(r, plural);
}
function enLettres(n) {
  n = Math.round(n);
  if (n === 0) return "zéro";
  const g = [];
  let x = n;
  while (x > 0) { g.push(x % 1000); x = Math.floor(x / 1000); }
  const parts = [];
  if (g[3]) parts.push((g[3] === 1 ? "un" : trois(g[3], true)) + (g[3] > 1 ? " milliards" : " milliard"));
  if (g[2]) parts.push((g[2] === 1 ? "un" : trois(g[2], true)) + (g[2] > 1 ? " millions" : " million"));
  if (g[1]) parts.push(g[1] === 1 ? "mille" : trois(g[1], false) + " mille");
  if (g[0]) parts.push(trois(g[0], true));
  return parts.join(" ").trim();
}
function titre(s) {
  return s.replace(/([a-zàâäéèêëïîôöùûüç])([a-zàâäéèêëïîôöùûüç']*)/gi, (m, a, b) => a.toUpperCase() + b);
}

/* ====== utilitaires ====== */
const money = (n) => (Number(n) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = () => new Date().toISOString().slice(0, 10);
const frDate = (iso) => { if (!iso) return ""; const [y, m, d] = iso.split("-"); return d + "/" + m + "/" + y; };
// Date manuscrite sous la signature : JJ/MM/AA (ex. 26/10/26)
const sigDate = (iso) => { if (!iso) return ""; const [y, m, d] = iso.split("-"); return d + "/" + m + "/" + y.slice(-2); };
const ddmmyy = (iso) => { if (!iso) return ""; const [y, m, d] = iso.split("-"); return d + m + y.slice(-2); };
const suffixFromName = (name) =>
  (name || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z]/g, "").slice(0, 4).toUpperCase();
// Réduit une photo (max 600 px, JPEG) pour qu'elle tienne dans la mémoire du navigateur
const compressImage = (file) =>
  new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) return reject(new Error("not image"));
    const r = new FileReader();
    r.onerror = reject;
    r.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const max = 600, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext("2d");
        g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); // fond blanc (PNG transparents)
        g.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.8));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
const newItem = () => ({ ref: "", desig: "", qte: 1, pu: "", remise: "" });
const num = (v) => Number(v) || 0;

const blank = () => ({
  type: "DEVIS",
  date: today(),
  seq: 1,
  currency: "F CFA",
  regime: "TEE", // "TEE" = Taxe d'État de l'Entreprenant (sans TVA) · "TVA" = assujetti
  tva: 18,
  client: { name: "", contact: "", phone: "", cc: "", email: "" },
  items: [newItem()],
  modal: { delai: "2-3 Mois date Commande", paiement: "60% Acompte - Solde à la Livraison" },
  note: "Nos commandes se veulent fermes et irrévocables",
  tampon: false, // apposer le tampon ECO PUMP AFRIK
  signer: false, // apposer la signature + la date du document
});

const SAMPLE = {
  type: "DEVIS",
  date: "2025-06-22",
  seq: 5,
  currency: "F CFA",
  regime: "TVA",
  tva: 18,
  client: { name: "RICD", contact: "DIARASSOUBA ALI", phone: "0708073434", cc: "", email: "" },
  modal: { delai: "2-3 Mois date Commande", paiement: "60% Acompte - Solde à la Livraison" },
  note: "Nos commandes se veulent fermes et irrévocables",
  items: [
    { ref: "98624258", desig: "Pompe SL1.50.65.30.2.50D.C", qte: 2, pu: 2100000, remise: 0 },
    { ref: "99369650", desig: "Coffret LC 231 2x 1-9 DOL 3x460 PI CE", qte: 1, pu: 630000, remise: 0 },
    { ref: "96090992", desig: "Pied d'assise Auto coupling set DN65 Cl.", qte: 2, pu: 327600, remise: 0 },
    { ref: "98989672", desig: "Chaine de levage Lift. chain 320kg 10m SS cert. cpl.", qte: 2, pu: 151200, remise: 0 },
    { ref: "62500014", desig: "Floteur Float switch set MS1 3pcs 10m + wallh", qte: 1, pu: 226800, remise: 0 },
    { ref: "91048889", desig: "Surpr Hydro Multi-E 2 CRE 15-4", qte: 1, pu: 10150000, remise: 0 },
    { ref: "92889532", desig: "Pompe ciculation simple CM3-5 A-R-I-E-AQQE C1-A-A-N", qte: 2, pu: 403200, remise: 0 },
    { ref: "92889531", desig: "Pompe ciculation simple CM3-5 A-R-I-E-AQQE C1-A-A-N", qte: 2, pu: 403200, remise: 0 },
  ],
};

export default function Page() {
  const [S, setS] = useState(blank());
  const saveRef = useRef(null);
  const [storageFull, setStorageFull] = useState(false);
  const [ready, setReady] = useState(false);
  const [stampTime, setStampTime] = useState("");
  const [library, setLibrary] = useState([]);
  const [flash, setFlash] = useState("");
  const [currentId, setCurrentId] = useState(null); // document de la bibliothèque actuellement ouvert
  const [q, setQ] = useState("");                    // recherche
  const [filt, setFilt] = useState("TOUS");          // TOUS | DEVIS | FACTURE
  const [drawer, setDrawer] = useState(false);
  const [importOpen, setImportOpen] = useState(false); // fenêtre « Importer des lignes »       // panneau « Mes documents » ouvert ?
  const searchRef = useRef(null);

  useEffect(() => {
    try {
      const r = localStorage.getItem("ecopump_doc_v2");
      if (r) setS({ ...blank(), ...JSON.parse(r) });
      const lib = localStorage.getItem("ecopump_library_v1");
      if (lib) setLibrary(JSON.parse(lib));
      const cid = localStorage.getItem("ecopump_current_v1");
      if (cid) setCurrentId(Number(cid) || null);
    } catch (e) {}
    const d = new Date();
    setStampTime(("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem("ecopump_doc_v2", JSON.stringify(S)); } catch (e) { setStorageFull(true); }
  }, [S, ready]);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem("ecopump_library_v1", JSON.stringify(library)); setStorageFull(false); } catch (e) { setStorageFull(true); }
  }, [library, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      if (currentId) localStorage.setItem("ecopump_current_v1", String(currentId));
      else localStorage.removeItem("ecopump_current_v1");
    } catch (e) {}
  }, [currentId, ready]);

  // Panneau « Mes documents » : focus sur la recherche à l'ouverture, Échap pour fermer
  useEffect(() => {
    if (!drawer) return;
    const t = setTimeout(() => searchRef.current && searchRef.current.focus(), 150);
    const onKey = (e) => { if (e.key === "Escape") setDrawer(false); };
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(t); window.removeEventListener("keydown", onKey); };
  }, [drawer]);

  const up = (patch) => setS((s) => ({ ...s, ...patch }));
  const upClient = (k, v) => setS((s) => ({ ...s, client: { ...s.client, [k]: v } }));
  const upModal = (k, v) => setS((s) => ({ ...s, modal: { ...s.modal, [k]: v } }));
  // on stocke la saisie telle quelle (string) ; la conversion en nombre se fait au calcul,
  // ce qui permet de vider complètement un champ sans qu'un 0 ne revienne.
  const setItem = (i, k, v) =>
    setS((s) => {
      const items = s.items.map((it, j) => (j === i ? { ...it, [k]: v } : it));
      return { ...s, items };
    });
  const addItem = () => setS((s) => ({ ...s, items: [...s.items, newItem()] }));
  // Lignes importées d'un devis fournisseur
  const applyImport = (items, mode, delai) => {
    setS((s) => {
      const keep = s.items.filter((it) => it.ref || it.desig || num(it.pu)); // ignore les lignes vides
      const next = { ...s, items: mode === "append" ? [...keep, ...items] : items };
      if (delai) next.modal = { ...s.modal, delai };
      return next;
    });
    setImportOpen(false);
    flashMsg(items.length + " ligne" + (items.length > 1 ? "s" : "") + " importée" + (items.length > 1 ? "s" : "") + " — vérifiez prix et quantités");
  };
  // Insère une ligne vide juste après la ligne i (i = -1 → tout en haut)
  const insertItem = (i) =>
    setS((s) => { const items = [...s.items]; items.splice(i + 1, 0, newItem()); return { ...s, items }; });
  // Ajoute / remplace l'image d'un article
  const setItemImage = async (i, file) => {
    try { const url = await compressImage(file); setItem(i, "img", url); }
    catch (e) { flashMsg("Image illisible — choisissez un fichier JPG ou PNG"); }
  };
  // Déplace la ligne i d'un cran vers le haut (dir = -1) ou vers le bas (dir = +1)
  const moveItem = (i, dir) =>
    setS((s) => {
      const j = i + dir;
      if (j < 0 || j >= s.items.length) return s;
      const items = [...s.items];
      [items[i], items[j]] = [items[j], items[i]];
      return { ...s, items };
    });
  const delItem = (i) =>
    setS((s) => {
      const items = s.items.filter((_, j) => j !== i);
      return { ...s, items: items.length ? items : [newItem()] };
    });

  const isTEE = S.regime === "TEE";
  const lineTotal = (it) => num(it.qte) * num(it.pu) * (1 - num(it.remise) / 100);
  const sub = S.items.reduce((a, it) => a + lineTotal(it), 0);
  const tva = isTEE ? 0 : sub * (num(S.tva) / 100);
  const ttc = sub + tva;
  const cur = S.currency || "F CFA";
  const suffix = suffixFromName(S.client.name);
  const number =
    (S.type === "FACTURE" ? "FACT" : "DEV") + "-" + ddmmyy(S.date) + "-" + String(S.seq).padStart(2, "0") + (suffix ? "-" + suffix : "");

  // Le nom de fichier proposé à l'impression = titre de l'onglet. On met le n° du
  // document juste avant d'imprimer, puis on rétablit le titre normal ensuite.
  useEffect(() => {
    const base = "Devis & Factures — ECO PUMP AFRIK";
    const onBefore = () => { document.title = number; saveRef.current && saveRef.current(true); };
    const onAfter = () => { document.title = base; };
    window.addEventListener("beforeprint", onBefore);
    window.addEventListener("afterprint", onAfter);
    return () => {
      window.removeEventListener("beforeprint", onBefore);
      window.removeEventListener("afterprint", onAfter);
    };
  }, [number]);
  const lettres =
    titre(enLettres(ttc)) + " " + (cur.replace("F CFA", "Francs CFA").replace("FCFA", "Francs CFA") || "Francs CFA");

  // ----- Bibliothèque de documents (enregistrés dans ce navigateur) -----
  const flashMsg = (m) => { setFlash(m); setTimeout(() => setFlash(""), 2200); };
  const numberOf = (d) => {
    const sfx = suffixFromName(d.client && d.client.name);
    return (d.type === "FACTURE" ? "FACT" : "DEV") + "-" + ddmmyy(d.date) + "-" + String(d.seq).padStart(2, "0") + (sfx ? "-" + sfx : "");
  };
  // Prochain n° de séquence libre pour un type + une date (évite les doublons de numéro)
  const nextSeq = (type, date, lib = library) => {
    const same = lib.filter((e) => e.type === type && e.date === date).map((e) => Number(e.doc && e.doc.seq) || 0);
    return same.length ? Math.max(...same) + 1 : 1;
  };
  const current = library.find((e) => e.id === currentId) || null;
  const dirty = current ? JSON.stringify(current.doc) !== JSON.stringify(S) : true;

  // Enregistre le document : met à jour celui qui est ouvert, sinon crée une nouvelle fiche.
  const saveToLibrary = (silent) => {
    const now = Date.now();
    const id = current ? current.id : (library.find((e) => e.number === number) || {}).id || now;
    const entry = { id, number, type: S.type, date: S.date, client: S.client.name, total: ttc, currency: cur, updated: now, doc: S };
    setLibrary((lib) => {
      const i = lib.findIndex((e) => e.id === id);
      if (i >= 0) { const c = [...lib]; c[i] = entry; return c; }
      return [entry, ...lib];
    });
    setCurrentId(id);
    if (!silent) flashMsg("Enregistré ✓");
  };
  saveRef.current = saveToLibrary;

  const confirmLeave = () => !(current && dirty) || window.confirm("Le document ouvert a des modifications non enregistrées. Continuer quand même ?");
  const openEntry = (e) => {
    if (e.id === currentId) { setDrawer(false); return; }
    if (!confirmLeave()) return;
    setDrawer(false);
    setS({ ...blank(), ...e.doc }); setCurrentId(e.id); flashMsg("Document ouvert — vous pouvez le modifier");
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const newDoc = () => {
    if (!confirmLeave()) return;
    const b = blank(); setS({ ...b, seq: nextSeq(b.type, b.date) }); setCurrentId(null);
  };
  // Copie du document (ex. réutiliser un ancien devis) : nouvelle date, n° suivant, non lié à l'original
  const duplicate = (src, asType) => {
    if (!confirmLeave()) return;
    const type = asType || src.type;
    const date = today();
    setS({ ...blank(), ...JSON.parse(JSON.stringify(src)), type, date, seq: nextSeq(type, date) });
    setCurrentId(null);
    flashMsg(asType === "FACTURE" && src.type === "DEVIS" ? "Facture créée à partir du devis — pensez à enregistrer" : "Copie créée — pensez à enregistrer");
  };
  const delEntry = (e) => {
    if (!window.confirm("Supprimer définitivement " + e.number + " ?")) return;
    setLibrary((lib) => lib.filter((x) => x.id !== e.id));
    if (e.id === currentId) setCurrentId(null);
  };

  const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const shown = library
    .filter((e) => filt === "TOUS" || e.type === filt)
    .filter((e) => {
      if (!q.trim()) return true;
      const hay = norm([e.number, e.client, e.doc && e.doc.client && e.doc.client.contact, frDate(e.date),
        ...((e.doc && e.doc.items) || []).map((it) => it.ref + " " + it.desig)].join(" "));
      return norm(q).split(/\s+/).every((w) => hay.includes(w));
    })
    .sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.updated || b.id) - (a.updated || a.id));

  const exportLib = () => {
    try {
      const blob = new Blob([JSON.stringify(library, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "ecopump_sauvegarde.json"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {}
  };
  const importLib = (file) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (Array.isArray(data)) {
          setLibrary((prev) => {
            const map = new Map(prev.map((e) => [e.number, e]));
            data.forEach((e) => { if (e && e.doc) map.set(e.number, { ...e, id: (map.get(e.number) || {}).id || e.id || Date.now() + Math.random() }); });
            return [...map.values()];
          });
          flashMsg("Sauvegarde importée ✓");
        }
      } catch (e) { flashMsg("Fichier invalide"); }
    };
    r.readAsText(file);
  };

  return (
    <>
      <header className="appbar no-print">
        <div className="brand">ECO PUMP AFRIK<span>Devis & Factures</span></div>
        <div className="sp" />
        {flash ? <span className="flash">{flash}</span> : null}
        {storageFull ? (
          <span className="state warn" title="Supprimez d'anciens documents ou des images, ou exportez la sauvegarde">⚠ Mémoire du navigateur pleine — dernier enregistrement non gardé</span>
        ) : null}
        {current ? (
          <span className={"state" + (dirty ? " warn" : "")}>{dirty ? "● Modifié — non enregistré" : "✓ Enregistré"}</span>
        ) : (
          <span className="state warn">● Nouveau — non enregistré</span>
        )}
        <button onClick={() => setDrawer(true)}>📂 Mes documents{library.length ? " (" + library.length + ")" : ""}</button>
        <button onClick={newDoc}>Nouveau</button>
        <button onClick={() => duplicate(S)} title="Créer une copie de ce document avec un nouveau numéro">Dupliquer</button>
        {S.type === "DEVIS" ? (
          <button onClick={() => duplicate(S, "FACTURE")} title="Créer une facture reprenant ce devis">→ Facture</button>
        ) : null}
        <button onClick={() => saveToLibrary()}>💾 Enregistrer</button>
        <button className="primary" onClick={() => { document.title = number; window.print(); }}>Imprimer / PDF</button>
      </header>

      {/* ========== Panneau « Mes documents » ========== */}
      {drawer ? <div className="backdrop no-print" onClick={() => setDrawer(false)} /> : null}
      <aside className={"drawer no-print" + (drawer ? " open" : "")} aria-label="Mes documents" aria-hidden={!drawer}>
              <div className="drawhead">
                <h2>Mes documents <em>({library.length})</em></h2>
                <button className="drawclose" onClick={() => setDrawer(false)} aria-label="Fermer">×</button>
              </div>
              {library.length === 0 ? (
                <p className="sub">Aucun document enregistré. Chaque document imprimé est enregistré automatiquement ; vous pouvez aussi cliquer « 💾 Enregistrer ».</p>
              ) : (
                <>
                  <div className="fld" style={{ marginBottom: 8 }}>
                    <input ref={searchRef} type="search" placeholder="Rechercher : client, n°, référence, désignation…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un document" />
                  </div>
                  <div className="seg small" role="group" aria-label="Filtrer">
                    {[["TOUS", "Tous"], ["DEVIS", "Devis"], ["FACTURE", "Factures"]].map(([k, l]) => (
                      <button key={k} aria-pressed={filt === k} onClick={() => setFilt(k)}>
                        {l} ({k === "TOUS" ? library.length : library.filter((e) => e.type === k).length})
                      </button>
                    ))}
                  </div>
                  <div className="lib">
                    {shown.length === 0 ? <p className="sub">Aucun résultat.</p> : null}
                    {shown.map((e) => (
                      <div className={"librow" + (e.id === currentId ? " on" : "")} key={e.id}>
                        <button className="libopen" onClick={() => openEntry(e)} title="Ouvrir et modifier ce document">
                          <b><span className={"tag " + (e.type === "FACTURE" ? "f" : "d")}>{e.type === "FACTURE" ? "FACT" : "DEVIS"}</span>{e.number}</b>
                          <span>{(e.client || "—")} · {frDate(e.date)} · {money(e.total)} {e.currency || ""}</span>
                        </button>
                        <button className="libact" onClick={() => { duplicate(e.doc); setDrawer(false); }} title="Dupliquer (nouveau n°)">⧉</button>
                        <button className="libdel" onClick={() => delEntry(e)} title="Supprimer">×</button>
                      </div>
                    ))}
                  </div>
                </>
              )}
              <div className="tools">
                <button onClick={exportLib}>Exporter la sauvegarde</button>
                <label className="imp">Importer
                  <input type="file" accept="application/json" hidden onChange={(e) => e.target.files[0] && importLib(e.target.files[0])} />
                </label>
              </div>
      </aside>

      {importOpen ? (
        <ImportDialog
          onClose={() => setImportOpen(false)}
          onApply={applyImport}
          hasItems={S.items.some((it) => it.ref || it.desig || num(it.pu))}
        />
      ) : null}

      <div className="wrap">
        {/* ========== Éditeur ========== */}
        <section className="panel no-print" aria-label="Éditeur">
          <h2>Document</h2>
          <div className="seg" role="group" aria-label="Type de document">
            <button aria-pressed={S.type === "DEVIS"} onClick={() => up({ type: "DEVIS" })}>Devis</button>
            <button aria-pressed={S.type === "FACTURE"} onClick={() => up({ type: "FACTURE" })}>Facture</button>
          </div>
          <div className="fld">
            <label htmlFor="num">Numéro (généré automatiquement)</label>
            <input id="num" value={number} readOnly className="ro" />
          </div>
          <div className="row2">
            <div className="fld"><label htmlFor="date">Date</label>
              <input id="date" type="date" value={S.date} onChange={(e) => up({ date: e.target.value })} /></div>
            <div className="fld"><label htmlFor="seq">N° séquence</label>
              <input id="seq" type="number" min="1" value={S.seq} onChange={(e) => up({ seq: e.target.value })} /></div>
          </div>

          <h2 style={{ marginTop: 6 }}>Client — Facturer à</h2>
          <div className="fld"><label htmlFor="cnm">Nom / Société <em>(→ suffixe {suffix || "…"})</em></label>
            <input id="cnm" value={S.client.name} onChange={(e) => upClient("name", e.target.value)} /></div>
          <div className="row2">
            <div className="fld"><label htmlFor="cct">Contact</label>
              <input id="cct" value={S.client.contact} onChange={(e) => upClient("contact", e.target.value)} /></div>
            <div className="fld"><label htmlFor="cph">Téléphone</label>
              <input id="cph" value={S.client.phone} onChange={(e) => upClient("phone", e.target.value)} /></div>
          </div>
          <div className="row2">
            <div className="fld"><label htmlFor="ccc">Numéro CC</label>
              <input id="ccc" value={S.client.cc} onChange={(e) => upClient("cc", e.target.value)} /></div>
            <div className="fld"><label htmlFor="cem">E-mail</label>
              <input id="cem" value={S.client.email} onChange={(e) => upClient("email", e.target.value)} /></div>
          </div>

          <h2 style={{ marginTop: 6 }}>Articles <em>(n° Item auto : 10, 20, 30…)</em></h2>
          <div className="items">
            <button className="ins" onClick={() => insertItem(-1)} title="Insérer une ligne en haut">+ Insérer une ligne ici</button>
            {S.items.map((it, i) => (
              <Fragment key={i}>
              <div
                className="item"
                onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }}
                onDrop={(e) => { const f = e.dataTransfer.files[0]; if (f) { e.preventDefault(); setItemImage(i, f); } }}
              >
                <div className="top">
                  <span className="ix">{(i + 1) * 10}</span>
                  <input value={it.ref} placeholder="Référence" aria-label="Réf" onChange={(e) => setItem(i, "ref", e.target.value)} />
                  <button className="mv" title="Monter" aria-label="Monter la ligne" disabled={i === 0} onClick={() => moveItem(i, -1)}>↑</button>
                  <button className="mv" title="Descendre" aria-label="Descendre la ligne" disabled={i === S.items.length - 1} onClick={() => moveItem(i, 1)}>↓</button>
                  <button className="del" title="Supprimer" onClick={() => delItem(i)}>×</button>
                </div>
                <div className="fld" style={{ margin: "0 0 8px" }}>
                  <span className="lbl">Désignation</span>
                  <textarea rows={2} value={it.desig} placeholder="Désignation de l'article" onChange={(e) => setItem(i, "desig", e.target.value)} />
                </div>
                <div className="grid3">
                  <div><span className="lbl">Qté</span>
                    <input type="number" step="0.01" value={it.qte} onChange={(e) => setItem(i, "qte", e.target.value)} /></div>
                  <div><span className="lbl">Prix unitaire HT</span>
                    <input type="number" value={it.pu} onChange={(e) => setItem(i, "pu", e.target.value)} /></div>
                  <div><span className="lbl">Remise %</span>
                    <input type="number" step="0.1" value={it.remise} onChange={(e) => setItem(i, "remise", e.target.value)} /></div>
                </div>
                <div className="imgrow">
                  {it.img ? (
                    <>
                      <img src={it.img} alt={"Image article " + (i + 1) * 10} />
                      <label className="imgbtn">Changer
                        <input type="file" accept="image/*" hidden onChange={(e) => { e.target.files[0] && setItemImage(i, e.target.files[0]); e.target.value = ""; }} />
                      </label>
                      <button className="imgbtn danger" onClick={() => setItem(i, "img", "")}>Retirer l'image</button>
                    </>
                  ) : (
                    <label className="imgbtn">📷 Ajouter une image
                      <input type="file" accept="image/*" hidden onChange={(e) => { e.target.files[0] && setItemImage(i, e.target.files[0]); e.target.value = ""; }} />
                    </label>
                  )}
                </div>
              </div>
              {i < S.items.length - 1 ? (
                <button className="ins" onClick={() => insertItem(i)} title={"Insérer une ligne entre " + (i + 1) * 10 + " et " + (i + 2) * 10}>+ Insérer une ligne ici</button>
              ) : null}
              </Fragment>
            ))}
          </div>
          <button className="addbtn" onClick={addItem}>+ Ajouter un article à la fin</button>
          <button className="addbtn imp2" onClick={() => setImportOpen(true)}>📥 Importer des lignes (PDF fournisseur / texte)</button>

          <h2 style={{ marginTop: 16 }}>Tampon & signature</h2>
          <div className="checks">
            <label className="chk"><input type="checkbox" checked={!!S.tampon} onChange={(e) => up({ tampon: e.target.checked })} /> Tamponner</label>
            <label className="chk"><input type="checkbox" checked={!!S.signer} onChange={(e) => up({ signer: e.target.checked })} /> Signer</label>
          </div>
          {S.signer ? <p className="sub">La signature porte la date du document ({sigDate(S.date)}).</p> : null}

          <h2 style={{ marginTop: 16 }}>Totaux & modalités</h2>
          <div className="fld"><label htmlFor="reg">Régime fiscal</label>
            <select id="reg" value={S.regime} onChange={(e) => up({ regime: e.target.value })}>
              <option value="TEE">Taxe d'État de l'Entreprenant (sans TVA)</option>
              <option value="TVA">Assujetti à la TVA</option>
            </select></div>
          {!isTEE ? (
            <div className="fld"><label htmlFor="tva">TVA (%)</label>
              <input id="tva" type="number" step="0.1" value={S.tva} onChange={(e) => up({ tva: e.target.value })} /></div>
          ) : null}
          <Combo label="Devise" id="dev" options={DEVISES} value={S.currency} onChange={(v) => up({ currency: v })} />
          <Combo label="Délai de livraison" id="deliv" options={DELAIS} value={S.modal.delai} onChange={(v) => upModal("delai", v)} />
          <Combo label="Mode de paiement" id="pay" options={PAIEMENTS} value={S.modal.paiement} onChange={(v) => upModal("paiement", v)} />
          <div className="fld"><label htmlFor="note">Note</label>
            <input id="note" value={S.note} onChange={(e) => up({ note: e.target.value })} /></div>
        </section>

        {/* ========== Document A4 ========== */}
        <section className="stage" aria-label="Aperçu du document">
          <article className="paper">
            {/* Tableau d'impression : l'en-tête et le pied vides se répètent sur chaque page
                pour réserver la place des marges et du pied de page fixe (logo + mentions). */}
            <table className="pw"><thead><tr><td><div className="pw-top" /></td></tr></thead>
            <tfoot><tr><td><div className="pw-bot" /></td></tr></tfoot>
            <tbody><tr><td>
            <div className="topdate">{frDate(S.date)} {stampTime}</div>

            <div className="phead">
              <div className="pleft">
                <div className="logo"><img src="/logo.png" alt="ECO PUMP AFRIK" /></div>
                <div className="cname">{COMPANY.name}</div>
                <div className="contacts">
                  <div className="ci"><img src="/icon-phone.png" alt="" />{COMPANY.phone}</div>
                  <div className="ci"><img src="/icon-mail.png" alt="" />{COMPANY.mail}</div>
                  <div className="ci"><span className="badge">◉</span>{COMPANY.addr}</div>
                  <div className="ci"><span className="badge">@</span><span className="link">{COMPANY.web}</span></div>
                </div>
              </div>

              <div className="pright">
                <div className="dt">{S.type}</div>
                <div className="dnum">{number}</div>
                <div className="billto">
                  <div className="h">{S.type === "FACTURE" ? "Facturer À :" : "Devis pour :"}</div>
                  <div className="nm">{S.client.name || "—"}</div>
                  {S.client.phone ? <div className="link">{S.client.phone}</div> : null}
                  {S.client.cc ? <div>N°CC : {S.client.cc}</div> : null}
                  {S.client.contact ? <div>{S.client.contact}</div> : null}
                  {S.client.email ? <div>{S.client.email}</div> : null}
                </div>
              </div>
            </div>

            <table className="lines">
              <thead>
                <tr>
                  <th className="c" style={{ width: "6%" }}>Item</th>
                  <th style={{ width: "13%" }}>REF</th>
                  <th>Désignation</th>
                  <th className="num" style={{ width: "8%" }}>Qté</th>
                  <th className="num" style={{ width: "15%" }}>PU (HT)</th>
                  <th className="c" style={{ width: "6%" }}>R</th>
                  <th className="num" style={{ width: "16%" }}>TOTAL (HT)</th>
                </tr>
              </thead>
              <tbody>
                {S.items.map((it, i) => (
                  <tr key={i}>
                    <td className="c">{(i + 1) * 10}</td>
                    <td>{it.ref}</td>
                    <td>
                      <div style={{ whiteSpace: "pre-wrap" }}>{it.desig}</div>
                      {it.img ? <img className="artimg" src={it.img} alt="" /> : null}
                    </td>
                    <td className="num">{money(it.qte)}</td>
                    <td className="num">{money(it.pu)}</td>
                    <td className="c">{it.remise ? it.remise + "%" : ""}</td>
                    <td className="num">{money(lineTotal(it))}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="midrow">
              <div className="modalites">
                <div className="mh">Modalités</div>
                <div className="mr"><b>Délai de livraison :</b> <i>{S.modal.delai}</i></div>
                <div className="mr"><b>Mode de payement :</b> <i>{S.modal.paiement}</i></div>
                {S.note ? <div className="note">{S.note}</div> : null}
              </div>

              <div className="totals">
                {isTEE ? (
                  <div className="r ttc"><b>TOTAL À PAYER :</b><span>{money(ttc)}</span></div>
                ) : (
                  <>
                    <div className="r"><b>SOUS-TOTAL :</b><span>{money(sub)}</span></div>
                    <div className="r"><b>TVA ({S.tva}%) :</b><span>{money(tva)}</span></div>
                    <div className="r ttc"><b>TOTAL TTC :</b><span>{money(ttc)}</span></div>
                  </>
                )}
              </div>
            </div>

            </td></tr>
            {/* ligne à part (montant en lettres + TEE + tampon/signature) :
                le navigateur ne la coupe pas entre deux pages, elle change de page d'un bloc */}
            <tr className="visarow"><td>
            <div className="lettres">{lettres}</div>
            {isTEE ? (
              <div className="tee">Montant non assujetti à la TVA — régime de la Taxe d'État de l'Entreprenant (TEE).</div>
            ) : null}
            {S.tampon || S.signer ? (
              <div className={"visa" + (S.tampon ? " t" : "") + (S.signer ? " s" : "")}>
                {S.tampon ? <img className="v-tampon" src="/tampon.png" alt="Tampon ECO PUMP AFRIK" /> : null}
                {S.signer ? <img className="v-sign" src="/signature.png" alt="Signature" /> : null}
                {S.signer ? <span className="v-date">{sigDate(S.date)}</span> : null}
              </div>
            ) : null}
            </td></tr>
            </tbody></table>
            <div className="spacer" />
            <div className="docfoot">
              <div className="footlogo"><img src="/logo.png" alt="" /></div>
              <div className="pfoot">{COMPANY.legal}</div>
            </div>
          </article>
        </section>
      </div>
    </>
  );
}
