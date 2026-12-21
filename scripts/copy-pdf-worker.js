// Copie le « worker » de pdf.js dans public/ pour la lecture des PDF dans le navigateur
const fs = require("fs");
const path = require("path");
const src = path.join(__dirname, "..", "node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.min.mjs");
fs.copyFileSync(src, path.join(__dirname, "..", "public", "pdf.worker.min.mjs"));
