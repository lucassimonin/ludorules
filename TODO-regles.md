# Chantier « Règles claires, complètes & dérivées » — Ludorules

Objectif : porter les **294 fiches** au niveau de la fiche de référence (Le Loup-Garou), avec
un **schéma positionnel** sur un maximum de fiches, et une section **Variantes & règles maison**
(règles dérivées / ajouts non-officiels) partout où ça existe.

## Standard de qualité (non négociable)
- Règles **explicites et complètes** : un débutant joue sans rien chercher ailleurs.
- **Aucun « … » ni « etc. »** : expliquer ce que fait chaque joueur/rôle et l'ordre des actions.
- Structure : Objectif → Matériel → 🧩 Mise en place → 🔁 Schéma → 📜 Règles numérotées
  (avec conditions de victoire précises) → 🔀 Variantes & règles maison → 💡 Astuces.
- Schémas **sur mesure**, positionnels, aux couleurs du site, **sans collision icône/texte**
  (motif en-tête icône+titre + filet de séparation, texte dessous).

## Méthode, par vagues (Noa valide chaque vague)
1. Pour chaque jeu de la vague : **je propose** les compléments (règles officielles manquantes)
   + les **variantes/dérivés** + l'idée de **schéma**.
2. Noa valide / ajuste.
3. Je rédige, je prévisualise, je déploie. Puis vague suivante.

## À faire côté infra
- [x] Ajouter un champ `variants[]` au contenu enrichi + le rendre sur la page
      (section « 🔀 Variantes & règles maison »), dans `src/gamepage.js`.
- [x] **Emojis → icônes maison sur la PAGE DE JEU** (`src/gamepage.js`) : titres de sections (cible,
      cartes, puzzle, cycle, parchemin, shuffle, ampoule, FAQ, dés), puces hero (joueurs, horloge,
      matériel en icônes maison), cartes « autres jeux » (motif maison par jeu), footer. ✅
- [ ] **Emojis → icônes maison sur l'ACCUEIL** (`public/index.html`) : reste à passer les emojis
      système éventuels de la SPA en icônes maison (réutiliser la même biblio de symboles).
- [ ] (Plus tard) Reporter Mise en place / Variantes dans la modale de l'accueil (`public/index.html`).

## Tâche transversale
- [ ] **Règles dérivées** : pour CHAQUE fiche, lister et rédiger tout ce qu'on peut ajouter
      hors règles officielles (variantes de comptage, modes, règles maison populaires, adaptations
      à 2/3/5 joueurs, handicaps, versions express/enfants…).

## Avancement
### Fait
- [x] Pipeline contenu enrichi (`src/content/enriched.json` + `src/content-sync.js`) + rendu Mise en place / Schéma.
- [x] **Le Loup-Garou** (v4) — fiche de référence (ordre de nuit explicite, schéma corrigé).
- [x] **Skyjo** — schéma grille 3×4 + pioche/défausse.
- [x] **Backgammon** — schéma plateau en position de départ.

### Vague 2 — grands jeux de cartes classiques ✅ FAIT
- [x] Belote · [x] Tarot · [x] Président · [x] Rami · [x] Dame de Pique (règles complètes + variantes + schémas)

### Vague 3 — jeux de cartes populaires ✅ FAIT
- [x] Coinche · [x] Manille · [x] Barbu · [x] Bataille · [x] Pouilleux · [x] Uno (règles complètes + variantes + schémas)

### Vagues suivantes (à planifier)
- [ ] Autres jeux de cartes (crapette, scopa, huit-américain, menteur, blackjack, poker, bridge, bataille-corse, nain-jaune…)
- [ ] Jeux de société édités (Monopoly, Cluedo, Scrabble, Rummikub, Dobble, Jungle Speed…)
- [ ] Jeux de dés (Yam, 421, Perudo, Cochon qui rit…)
- [ ] Jeux d'ambiance / apéro (les plus maigres, ~60-80 fiches à 4 étapes)
- [ ] Jeux sans matériel / d'imitation / enfants

### Différé (chantiers séparés)
- [ ] Traductions EN (158 manquantes) / ES (294 manquantes) — dépend du chantier hreflang (pages de jeu FR-only aujourd'hui).
- [ ] SEO : pages hubs catégories, llms.txt, HowTo, texte éditorial accueil.
