'use strict';

// =============================================================================
// Synchronisation du contenu enrichi.
// Au démarrage du serveur, applique le contenu rédigé dans
// src/content/enriched.json aux fiches déjà en base, de façon IDEMPOTENTE :
// chaque entrée porte un numéro de version `v`. On ne réécrit une fiche que si
// sa version stockée (data.contentVersion) diffère de `v`. Relancer le serveur
// ne refait donc rien tant que le fichier n'a pas changé.
//
// C'est le canal fiable pour pousser des règles enrichies en production : le
// seed est non destructif (il n'écrase jamais l'existant), alors que ce module
// met à jour volontairement les champs rédactionnels des fiches listées.
// =============================================================================

const fs = require('fs');
const path = require('path');
const { db } = require('./db');

const FILE = path.join(__dirname, 'content', 'enriched.json');
// Champs rédactionnels écrasés par le contenu enrichi (les autres — couleur,
// emoji, humeur, durée, type… — ne sont jamais touchés).
const FIELDS = ['objective', 'material', 'setup', 'rules', 'variants', 'tips', 'diagram'];

function sync() {
  let entries;
  try {
    entries = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch (_) {
    return 0; // pas de fichier / JSON invalide : on ne fait rien
  }
  if (!Array.isArray(entries)) return 0;

  const get = db.prepare('SELECT id, data FROM games WHERE id = ?');
  const upd = db.prepare("UPDATE games SET data = ?, updated_at = datetime('now') WHERE id = ?");

  let n = 0;
  const tx = db.transaction(() => {
    for (const e of entries) {
      if (!e || !e.id || e.v == null) continue;
      const row = get.get(e.id);
      if (!row) continue;
      let data;
      try { data = JSON.parse(row.data); } catch (_) { continue; }
      if (data.contentVersion === e.v) continue; // déjà à jour

      for (const f of FIELDS) {
        if (e[f] !== undefined) data[f] = e[f];
      }
      if (e.translations && typeof e.translations === 'object') {
        data.translations = Object.assign({}, data.translations, e.translations);
      }
      data.contentVersion = e.v;
      upd.run(JSON.stringify(data), e.id);
      n++;
    }
  });

  try {
    tx();
    if (n) console.log(`Contenu enrichi : ${n} fiche(s) mise(s) à jour.`);
  } catch (err) {
    console.error('content-sync :', err && err.message);
  }
  return n;
}

sync();

module.exports = { sync };
