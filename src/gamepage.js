'use strict';

// =============================================================================
// Rendu côté serveur (SSR) d'une page dédiée par jeu : /jeux/:slug
// Objectif SEO : Google lit tout le contenu directement dans le HTML (titre,
// règles, données structurées), au lieu de dépendre du JavaScript.
// =============================================================================

const SITE = 'https://ludorules.com';

// Zones EEE / UK / Suisse : consentement requis (Consent Mode v2).
const EEA = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'];

// Échappement HTML (le contenu vient de l'admin, mais on sécurise toujours).
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
// Texte nettoyé pour <title>/meta/JSON (pas de balises, longueur limitée).
function clean(s, max) {
  let t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  if (max && t.length > max) t = t.slice(0, max - 1).trim() + '…';
  return t;
}

// Bloc <head> : SEO + Consent Mode + GTM + AdSense (selon les réglages admin).
function headTags(game, settings) {
  const url = `${SITE}/jeux/${esc(game.id)}`;
  const title = clean(`Règles de ${game.title} — Ludorules`, 65);
  const descSrc = game.tagline || game.objective || `Découvre les règles de ${game.title} : matériel, objectif, déroulé et astuces.`;
  const desc = clean(descSrc, 160);

  const consent = `
<meta name="google-adsense-account" content="ca-pub-3108772554550232" />
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){ dataLayer.push(arguments); }
  gtag('consent','default',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});
  gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',region:${JSON.stringify(EEA)},wait_for_update:500});
</script>`;

  let gtm = '';
  if (settings && settings.gtmEnabled && settings.gtmId) {
    const id = esc(settings.gtmId);
    gtm = `\n<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');</script>`;
  }
  let ads = '';
  if (settings && settings.adsEnabled && settings.adsenseClient) {
    ads = `\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(settings.adsenseClient)}" crossorigin="anonymous"></script>`;
  }

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: clean(game.title, 80), item: url },
        ],
      },
      {
        '@type': 'Game',
        name: clean(game.title, 100),
        description: desc,
        url,
        inLanguage: 'fr',
        numberOfPlayers: clean(game.playersLabel || game.players || '', 40) || undefined,
        publisher: { '@type': 'Organization', name: 'Ludorules', url: `${SITE}/` },
      },
    ],
  };
  const faq = buildFaq(game);
  if (faq.length) {
    ld['@graph'].push({
      '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });
  }

  return `<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${url}" />
<meta name="theme-color" content="#0a3d26" />
<meta name="robots" content="index,follow" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="Ludorules" />
<meta property="og:locale" content="fr_FR" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${SITE}/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="${SITE}/og-image.png" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<script type="application/ld+json">${JSON.stringify(ld)}</script>${consent}${gtm}${ads}
<script src="https://cdn.tailwindcss.com"></script>
<script>
  tailwind.config = { theme: { extend: {
    colors: { felt:{DEFAULT:'#0f5132',deep:'#0a3d26',light:'#14663f'}, cream:'#f5f1e6', heart:'#e23b45', gold:'#f4c145' },
    fontFamily: { display:['"Anton"','Impact','sans-serif'], sans:['"Space Grotesk"','system-ui','sans-serif'] },
  } } };
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  :root{color-scheme:dark}
  html{scroll-behavior:smooth}
  body{-webkit-font-smoothing:antialiased}
  .font-display{letter-spacing:.01em}
  .felt-bg{background:radial-gradient(1100px 560px at 15% -12%, rgba(244,193,69,.08), transparent 60%),radial-gradient(900px 480px at 100% 0%, rgba(226,59,69,.07), transparent 55%),#0a3d26}
  .felt-bg::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:0;opacity:.05;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
  .glass{background:rgba(255,255,255,.06);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.09)}
  .logo-mark{width:28px;height:28px;overflow:visible;flex:none}
  .logo-mark g{transform-box:fill-box;transform-origin:50% 72%;transition:transform .28s cubic-bezier(.2,.8,.2,1)}
  .logo-mark .ca{transform:rotate(-10deg)} .logo-mark .cb{transform:rotate(10deg)}
  .group:hover .logo-mark .ca{transform:rotate(-22deg) translateY(-2px)}
  .group:hover .logo-mark .cb{transform:rotate(22deg) translateY(-2px)}
  .gp-hero{position:relative;overflow:hidden;color:#fff;border:1px solid rgba(0,0,0,.18)}
  .gp-hero .gc-scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05),rgba(0,0,0,.42));z-index:0}
  .gp-hero .gc-motif{position:absolute;right:-14px;bottom:-26px;width:190px;height:190px;color:#fff;opacity:.2;z-index:0;overflow:visible}
  .gp-hero>*{position:relative;z-index:1}
  .gp-hero h1{text-shadow:0 2px 14px rgba(0,0,0,.34)}
  .h-icn{width:24px;height:24px;flex:none;color:#f4c145}
  .c-icn{width:15px;height:15px;flex:none}
  .f-icn{width:17px;height:17px;display:inline-block;vertical-align:-3px;opacity:.8}
</style>`;
}

// Puce d'info (joueurs, durée, matériel…).
function chip(icon, text) {
  if (!text) return '';
  return `<span class="inline-flex items-center gap-1.5 text-sm text-cream/85 bg-black/20 border border-white/10 rounded-lg px-2.5 py-1">${icon} ${esc(text)}</span>`;
}

// Libellés FR (repris de l'accueil) pour afficher de vrais libellés, pas les codes internes.
const TIME_FR = { court: '< 15 min', moyen: '15-30 min', long: '45 min +' };
const MOOD_FR = {
  strategie: ['🧠', 'Stratégie'], ambiance: ['🎉', 'Fun'], enfants: ['🧸', 'Enfants'],
  soiree: ['🌙', 'Fun'], alcool: ['🍻', 'Apéro'], solitaire: ['🧘', 'Solo'],
};
// Icône maison par humeur (soiree fusionnée dans Fun).
const MOOD_ICON = { strategie: 'mood-strat', ambiance: 'mood-fun', enfants: 'mood-kids', soiree: 'mood-fun', alcool: 'mood-drinks', solitaire: 'mood-solo' };
function moodIco(v) { return `<svg width="15" height="15" style="display:inline-block;vertical-align:-2px" aria-hidden="true"><use href="#${MOOD_ICON[v] || 'mood-fun'}"/></svg>`; }
// Icône de titre de section (maison, dorée) et icône de puce (maison, taille chip).
function hic(id) { return `<svg class="h-icn" aria-hidden="true"><use href="#${id}"/></svg>`; }
function cic(id) { return `<svg class="c-icn" aria-hidden="true"><use href="#${id}"/></svg>`; }
const DECK_FR = { '32': '32 cartes', '52': '52 cartes', tarot: 'Tarot', autre: 'Autre / spécial' };
const MATLBL_FR = { aucun: 'Sans matériel', gobelets: 'Gobelets', autre: 'Accessoires', cartes: 'Cartes', edite: 'Jeu édité' };

// Libellé court + icône du matériel principal (équivalent SSR de matInfo côté accueil).
function matShort(g) {
  if (g.type === 'des') return { iconId: 'm-dice', label: g.dice || MATLBL_FR.cartes };
  if (g.type === 'edite') return { iconId: 'c-box', label: MATLBL_FR.edite };
  if (g.type === 'aucun') return { iconId: 'c-bubble', label: g.gear || MATLBL_FR.aucun };
  if (g.type === 'autre') {
    const gear = g.gear || '';
    if (gear.startsWith('🗣️')) return { iconId: 'c-bubble', label: gear || MATLBL_FR.aucun };
    if (gear.startsWith('🥤')) return { iconId: 'c-cup', label: gear || MATLBL_FR.gobelets };
    return { iconId: 'c-piece', label: gear || MATLBL_FR.autre };
  }
  return { iconId: 'm-cards', label: DECK_FR[g.deck] || MATLBL_FR.cartes };
}

// Motif maison (illustration dessinée) : signature par jeu si connue, sinon par matériel.
const MOTIF_BY_ID = {
  'president': 'm-crown', 'belote': 'm-suits', 'coinche': 'm-suits', 'manille': 'm-suits',
  'barbu': 'm-suits', 'dame-de-pique': 'm-suits', 'tarot': 'm-cards',
  'skyjo': 'm-grid', 'mille-bornes': 'm-car', 'monopoly': 'c-box', 'cluedo': 'm-search',
  'echecs': 'm-pawn', 'dames': 'm-discs', 'rummikub': 'm-tiles', 'scrabble': 'm-letter',
  'backgammon': 'm-tri', 'jeu-de-l-oie': 'm-spiral', 'jungle-speed': 'm-burst',
  'dobble': 'm-spots', 'mikado': 'm-sticks',
};
function motifId(g) {
  if (MOTIF_BY_ID[g.id]) return MOTIF_BY_ID[g.id];
  if (g.type === 'des') return 'm-dice';
  if (g.type === 'edite') return 'c-box';
  if (g.type === 'aucun') return 'c-bubble';
  if (g.type === 'autre') {
    const gear = g.gear || '';
    if (gear.startsWith('🗣️')) return 'c-bubble';
    if (gear.startsWith('🥤')) return 'c-cup';
    return 'c-piece';
  }
  return 'm-cards';
}

// Bibliothèque d'illustrations maison (mêmes dessins que l'accueil).
const MOTIF_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="m-cards" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"><rect x="18" y="32" width="34" height="48" rx="5" transform="rotate(-13 35 56)"/><rect x="46" y="28" width="34" height="48" rx="5" transform="rotate(11 63 52)"/><path d="M63 44c-2.4-3.8-8-1.6-6.4 2.4 .8 2 6.4 6.4 6.4 6.4s5.6-4.4 6.4-6.4c1.6-4-4-6.2-6.4-2.4z" fill="currentColor" stroke="none"/></g></symbol>
<symbol id="m-dice" viewBox="0 0 100 100"><rect x="24" y="24" width="52" height="52" rx="12" fill="none" stroke="currentColor" stroke-width="3.2"/><g fill="currentColor"><circle cx="37" cy="37" r="4"/><circle cx="63" cy="37" r="4"/><circle cx="50" cy="50" r="4"/><circle cx="37" cy="63" r="4"/><circle cx="63" cy="63" r="4"/></g></symbol>
<symbol id="m-suits" viewBox="0 0 100 100"><path d="M46 24C46 24 24 42 24 55C24 63 31 67 37 64C38 69 36 73 32 76L60 76C56 73 54 69 55 64C61 67 68 63 68 55C68 42 46 24 46 24Z" fill="currentColor"/><path d="M76 46c-3-4.5-9.5-2-7.6 2.8 1 2.4 7.6 7.4 7.6 7.4s6.6-5 7.6-7.4c1.9-4.8-4.6-7.3-7.6-2.8z" fill="currentColor" opacity=".65"/></symbol>
<symbol id="m-crown" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"><path d="M22 64 L18 32 L36 48 L50 26 L64 48 L82 32 L78 64 Z"/><path d="M22 64 H78"/></g><g fill="currentColor"><circle cx="18" cy="32" r="3.4"/><circle cx="50" cy="26" r="3.4"/><circle cx="82" cy="32" r="3.4"/></g></symbol>
<symbol id="m-grid" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"><rect x="28" y="26" width="18" height="22" rx="3.5"/><rect x="54" y="26" width="18" height="22" rx="3.5"/><rect x="28" y="52" width="18" height="22" rx="3.5"/><rect x="54" y="52" width="18" height="22" rx="3.5"/></g></symbol>
<symbol id="m-car" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><path d="M18 56 L25 42C27 38 30 36 35 36H61C66 36 69 38 71 42L79 56"/><path d="M13 56H87V65C87 67 85 69 83 69H17C15 69 13 67 13 65Z"/><path d="M35 42H61"/></g><g fill="none" stroke="currentColor" stroke-width="3.2"><circle cx="32" cy="69" r="7"/><circle cx="68" cy="69" r="7"/></g></symbol>
<symbol id="m-hat" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"><path d="M36 28H64V60H36Z"/><path d="M22 60H78"/><path d="M36 52H64"/></g></symbol>
<symbol id="m-search" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><circle cx="44" cy="44" r="19"/><path d="M58 58 L76 76"/></g></symbol>
<symbol id="m-pawn" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"><circle cx="50" cy="32" r="9"/><path d="M43 41C43 49 39 53 37 60H63C61 53 57 49 57 41"/><path d="M33 60H67L71 74H29Z"/></g></symbol>
<symbol id="m-discs" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2"><ellipse cx="50" cy="62" rx="25" ry="8.5"/><path d="M25 62V50 M75 62V50"/><ellipse cx="50" cy="50" rx="25" ry="8.5"/><path d="M25 50V38 M75 50V38"/><ellipse cx="50" cy="38" rx="25" ry="8.5"/></g></symbol>
<symbol id="m-tiles" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"><rect x="24" y="30" width="22" height="40" rx="4"/><rect x="54" y="30" width="22" height="40" rx="4"/></g><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M31 42H39V58"/><path d="M61 42H69M65 42V58"/></g></symbol>
<symbol id="m-letter" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"><rect x="30" y="26" width="40" height="44" rx="6"/><path d="M43 58 L50 38 L57 58 M45.5 51 H54.5"/></g><circle cx="61" cy="62" r="2.6" fill="currentColor"/></symbol>
<symbol id="m-tri" viewBox="0 0 100 100"><rect x="20" y="24" width="60" height="52" rx="4" fill="none" stroke="currentColor" stroke-width="3"/><path d="M50 25V75" stroke="currentColor" stroke-width="3"/><g fill="currentColor"><path d="M24 26 L30 47 L36 26 Z"/><path d="M38 26 L44 47 L50 26 Z" opacity=".5"/><path d="M50 74 L56 53 L62 74 Z" opacity=".5"/><path d="M64 74 L70 53 L76 74 Z"/></g></symbol>
<symbol id="m-spiral" viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="55" cy="61" rx="23" ry="15"/><path d="M76 52 C82 50 86 52 85 58"/><path d="M46 48 C40 40 40 31 44 27"/><circle cx="43" cy="24" r="7.5"/><path d="M36 23 L27 25 L36 28"/><path d="M50 62 C56 58 64 58 70 62"/><path d="M28 80 q7 -4 14 0 M48 80 q7 -4 14 0"/></g><circle cx="41" cy="23" r="1.9" fill="currentColor"/></symbol>
<symbol id="m-burst" viewBox="0 0 100 100"><g fill="currentColor"><path d="M50 18 C55 19 58 22 57 26 C56 30 52 30 51 32 C58 36 63 42 62 47 C61 53 55 55 53 59 C60 64 64 70 63 74 C62 78 59 81 56 81 L50 81 Z"/><path d="M50 18 C45 19 42 22 43 26 C44 30 48 30 49 32 C42 36 37 42 38 47 C39 53 45 55 47 59 C40 64 36 70 37 74 C38 78 41 81 44 81 L50 81 Z"/></g><ellipse cx="50" cy="82" rx="15" ry="3.5" fill="none" stroke="currentColor" stroke-width="3"/></symbol>
<symbol id="m-spots" viewBox="0 0 100 100"><circle cx="50" cy="50" r="26" fill="none" stroke="currentColor" stroke-width="3.2"/><g fill="currentColor"><circle cx="44" cy="40" r="4"/><circle cx="59" cy="45" r="3"/><circle cx="40" cy="57" r="3.4"/><circle cx="58" cy="59" r="4.4"/><circle cx="50" cy="49" r="2.4"/></g></symbol>
<symbol id="m-sticks" viewBox="0 0 100 100"><g stroke="currentColor" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M24 30L74 72"/><path d="M36 24L72 78"/><path d="M22 54L80 44"/><path d="M26 72L78 30"/></g></symbol>
<symbol id="c-cup" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 5 H17 L15.7 19 A1 1 0 0 1 14.7 19.9 H9.3 A1 1 0 0 1 8.3 19 Z"/><path d="M7.4 9 H16.6"/></g></symbol>
<symbol id="c-piece" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><circle cx="12" cy="7" r="2.6"/><path d="M9.5 10.2 C9.5 13 8 14 7.5 16 H16.5 C16 14 14.5 13 14.5 10.2"/><path d="M6.5 16 H17.5 L18.7 19.4 H5.3 Z"/></g></symbol>
<symbol id="c-bubble" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 6 A2 2 0 0 1 6 4 H18 A2 2 0 0 1 20 6 V13 A2 2 0 0 1 18 15 H11 L7 18.4 V15 H6 A2 2 0 0 1 4 13 Z"/></g><g fill="currentColor"><circle cx="9" cy="9.5" r="1.1"/><circle cx="12" cy="9.5" r="1.1"/><circle cx="15" cy="9.5" r="1.1"/></g></symbol>
<symbol id="c-box" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4.5" y="7.5" width="15" height="11.5" rx="1.5"/><path d="M4.5 11 H19.5"/><path d="M12 7.5 V19"/></g></symbol>
<symbol id="mood-strat" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><circle cx="12" cy="6" r="2.4"/><path d="M9.4 9.2C9.4 12 8 13 7.4 16H16.6C16 13 14.6 12 14.6 9.2"/><path d="M6.4 16H17.6L18.8 19.4H5.2Z"/></g></symbol>
<symbol id="mood-fun" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.3l1.75 6.2 6.2 1.75-6.2 1.75L12 18.2l-1.75-6.2L4.05 10.25l6.2-1.75z"/><circle cx="19.2" cy="18.2" r="1.3" fill="currentColor"/><circle cx="4.9" cy="5.1" r="1" fill="currentColor"/></symbol>
<symbol id="mood-kids" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3c3 0 5 2.4 5 5.5 0 3.6-3 6.5-5 6.5s-5-2.9-5-6.5C7 5.4 9 3 12 3Z"/><path d="M12 15v2.2"/><path d="M10.5 20.2c.6-1 2.4-1 3 0"/></g></symbol>
<symbol id="mood-drinks" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4.6 5.5h14.8L12 13z"/><path d="M12 13v5.4"/><path d="M8.4 18.4h7.2"/></g><circle cx="15" cy="8.6" r="1" fill="currentColor"/></symbol>
<symbol id="mood-solo" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><circle cx="12" cy="8" r="3.2"/><path d="M5.6 19a6.4 6.4 0 0 1 12.8 0"/></g></symbol>
<symbol id="ico-target" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8.3"/><circle cx="12" cy="12" r="3.6"/></g><circle cx="12" cy="12" r="1.3" fill="currentColor"/></symbol>
<symbol id="ico-puzzle" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M9.4 5.2a2 2 0 0 1 4 0c0 1-.7 1.3-.2 1.8.3.3 1 .2 2 .2H17a1 1 0 0 1 1 1v1.6c0 1 0 1.7.2 2 .5.5.8-.2 1.8-.2a2 2 0 0 1 0 4c-1 0-1.3-.7-1.8-.2-.2.3-.2 1-.2 2V19a1 1 0 0 1-1 1h-2.2c-1 0-1.7 0-2-.2-.5-.5.2-.8.2-1.8a2 2 0 0 0-4 0c0 1 .7 1.3.2 1.8-.3.2-1 .2-2 .2H7a1 1 0 0 1-1-1v-2.2c0-1 0-1.7-.2-2-.5-.5-.8.2-1.8.2a2 2 0 0 1 0-4c1 0 1.3.7 1.8.2.2-.3.2-1 .2-2V8.2a1 1 0 0 1 1-1h1.6c1 0 1.7 0 2-.2.5-.5-.2-.8-.2-1.8z"/></symbol>
<symbol id="ico-cycle" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 11a7.5 7.5 0 0 1 12.7-4.2L20 9"/><path d="M20 4v5h-5"/><path d="M19.5 13a7.5 7.5 0 0 1-12.7 4.2L4 15"/><path d="M4 20v-5h5"/></g></symbol>
<symbol id="ico-scroll" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M6.5 3.5h8l4.5 4.5V20a.5.5 0 0 1-.5.5H6.5z"/><path d="M14.5 3.5V8H19"/><path d="M9 12.5h6M9 16h6"/></g></symbol>
<symbol id="ico-shuffle" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h3.2l9.6 10H20"/><path d="M4 17h3.2L16.8 7H20"/><path d="M17 4.2 20.2 7 17 9.8"/><path d="M17 14.2 20.2 17 17 19.8"/></g></symbol>
<symbol id="ico-bulb" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.2 18h5.6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 1 3.9 10.6c-.7.6-1 1.2-1.1 2H9.2c-.1-.8-.4-1.4-1.1-2A6 6 0 0 1 12 3z"/></g></symbol>
<symbol id="ico-faq" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.3 9.4a2.8 2.8 0 0 1 5.3 1.1c0 1.8-2.6 2.1-2.6 3.5"/></g><circle cx="12" cy="17" r="1.2" fill="currentColor"/></symbol>
<symbol id="ico-users" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.6 19a5.4 5.4 0 0 1 10.8 0"/><path d="M16 5.3a3.2 3.2 0 0 1 0 5.4"/><path d="M17.4 13.6A5.4 5.4 0 0 1 20.4 19"/></g></symbol>
<symbol id="ico-clock" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/></g></symbol>
</svg>`;

// Génère une FAQ à partir des données du jeu (répond aux vraies recherches Google
// « combien de joueurs / quel matériel / combien de temps… » + données structurées).
function buildFaq(g) {
  const faq = [];
  const players = g.playersLabel || g.players;
  if (players) faq.push({ q: `Combien de joueurs pour jouer à ${g.title} ?`, a: `${g.title} se joue à ${players}.` });
  if (g.material) faq.push({ q: `Quel matériel faut-il pour jouer à ${g.title} ?`, a: String(g.material) });
  const time = TIME_FR[g.time] || g.time;
  if (time) faq.push({ q: `Combien de temps dure une partie de ${g.title} ?`, a: `Comptez environ ${time} par partie.` });
  if (g.objective) faq.push({ q: `Quel est le but du jeu à ${g.title} ?`, a: String(g.objective) });
  return faq;
}

// Page complète d'un jeu.
function renderGamePage(game, { settings = {}, otherGames = [] } = {}) {
  const emoji = game.emoji ? esc(game.emoji) + ' ' : '';
  const mat = matShort(game);
  const mood = MOOD_FR[game.mood] || ['🎯', game.mood];
  const rules = Array.isArray(game.rules) ? game.rules : [];
  const faq = buildFaq(game);
  const faqHtml = faq.length
    ? `<section class="mt-8"><h2 class="font-display text-2xl font-bold flex items-center gap-2">${hic('ico-faq')} Questions fréquentes</h2><div class="mt-3 space-y-3">${faq.map((f) => `<div class="glass rounded-xl p-4"><p class="font-semibold text-cream">${esc(f.q)}</p><p class="text-cream/80 mt-1 leading-relaxed">${esc(f.a)}</p></div>`).join('')}</div></section>`
    : '';
  const rulesHtml = rules.length
    ? `<ol class="mt-3 space-y-3">${rules.map((r, i) => `<li class="flex gap-3"><span class="flex-none w-7 h-7 rounded-lg bg-gold text-felt-deep font-display font-extrabold grid place-items-center">${i + 1}</span><span class="text-cream/90 leading-relaxed pt-0.5">${esc(r)}</span></li>`).join('')}</ol>`
    : '';
  const setup = Array.isArray(game.setup) ? game.setup : [];
  const setupHtml = setup.length
    ? `<section class="mt-8"><h2 class="font-display text-2xl font-bold flex items-center gap-2">${hic('ico-puzzle')} Mise en place</h2><ul class="mt-3 space-y-2.5">${setup.map((s) => `<li class="flex gap-3"><span class="flex-none mt-[0.55rem] w-1.5 h-1.5 rounded-full bg-gold"></span><span class="text-cream/90 leading-relaxed">${esc(s)}</span></li>`).join('')}</ul></section>`
    : '';
  // Schéma maison (SVG rédigé dans le contenu enrichi, source de confiance) : injecté tel quel.
  const diagramHtml = game.diagram
    ? `<section class="mt-8"><h2 class="font-display text-2xl font-bold flex items-center gap-2">${hic('ico-cycle')} Le tour de jeu</h2><div class="glass rounded-2xl p-4 sm:p-5 mt-3">${game.diagram}</div></section>`
    : '';
  const variants = Array.isArray(game.variants) ? game.variants : [];
  const variantItem = (v) => {
    const s = String(v);
    const i = s.indexOf(' — ');
    const body = i > 0
      ? `<strong class="text-cream">${esc(s.slice(0, i))}</strong>${esc(s.slice(i))}`
      : esc(s);
    return `<li class="flex gap-3"><span class="flex-none mt-[0.55rem] w-1.5 h-1.5 rounded-full bg-gold"></span><span class="text-cream/90 leading-relaxed">${body}</span></li>`;
  };
  const variantsHtml = variants.length
    ? `<section class="mt-8"><h2 class="font-display text-2xl font-bold flex items-center gap-2">${hic('ico-shuffle')} Variantes & règles maison</h2><ul class="mt-3 space-y-2.5">${variants.map(variantItem).join('')}</ul></section>`
    : '';
  const tips = game.tips
    ? `<section class="mt-8"><h2 class="font-display text-2xl font-bold text-gold flex items-center gap-2">${hic('ico-bulb')} Astuces</h2><p class="mt-2 text-cream/85 leading-relaxed">${esc(game.tips)}</p></section>`
    : '';

  const others = (otherGames || []).slice(0, 6).map((g) =>
    `<a href="/jeux/${esc(g.id)}" class="glass rounded-xl px-4 py-3 hover:border-gold/40 transition flex items-center gap-2 text-cream/90"><svg class="h-icn" style="width:22px;height:22px" aria-hidden="true"><use href="#${motifId(g)}"/></svg><span class="font-semibold">${esc(g.title)}</span></a>`
  ).join('');

  const adNote = (settings && settings.adsEnabled) ? '<div class="my-8 min-h-[1px]"></div>' : '';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
${headTags(game, settings)}
</head>
<body class="felt-bg min-h-screen text-cream font-sans">
  ${MOTIF_DEFS}
  <header class="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
    <a href="/" class="flex items-center gap-2.5 group">
      <svg class="logo-mark" viewBox="0 0 64 64" aria-hidden="true">
        <g class="ca"><rect x="12" y="15" width="26" height="36" rx="4.4" fill="#f5f1e6"/></g>
        <g class="cb"><rect x="26" y="15" width="26" height="36" rx="4.4" fill="#f4c145"/><text x="39" y="40" font-size="21" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" fill="#e23b45">&#9829;</text></g>
      </svg>
      <span class="font-sans font-bold text-lg">Ludo<span class="text-gold">rules</span></span>
    </a>
    <a href="/" class="text-sm text-cream/70 hover:text-gold transition inline-flex items-center gap-1">← Tous les jeux</a>
  </header>

  <main class="max-w-3xl mx-auto px-4 sm:px-6 pb-16">
    <nav class="text-xs text-cream/50 mb-4 mt-1"><a href="/" class="hover:text-cream">Accueil</a> <span class="opacity-50">›</span> <span class="text-cream/70">${esc(game.title)}</span></nav>

    <div class="gp-hero bg-gradient-to-br ${esc(game.color || 'from-felt-light to-felt-deep')} rounded-3xl p-6 sm:p-9">
      <span class="gc-scrim"></span>
      <svg class="gc-motif"><use href="#${motifId(game)}"/></svg>
      <h1 class="font-display text-4xl sm:text-6xl leading-[0.92] tracking-tight uppercase">${esc(game.title)}</h1>
      ${game.tagline ? `<p class="mt-3 text-lg text-white/85">${esc(game.tagline)}</p>` : ''}
      <div class="mt-5 flex flex-wrap gap-2">
        ${chip(cic('ico-users'), game.playersLabel || game.players)}
        ${chip(cic('ico-clock'), TIME_FR[game.time] || game.time)}
        ${chip(cic(mat.iconId), mat.label)}
        ${chip(moodIco(game.mood), mood[1])}
      </div>
    </div>

    ${adNote}

    ${game.objective ? `<section class="mt-8"><h2 class="font-display text-2xl font-bold flex items-center gap-2">${hic('ico-target')} Objectif</h2><p class="mt-2 text-cream/85 leading-relaxed">${esc(game.objective)}</p></section>` : ''}

    ${game.material ? `<section class="mt-8"><h2 class="font-display text-2xl font-bold flex items-center gap-2">${hic('m-cards')} Matériel</h2><p class="mt-2 text-cream/85 leading-relaxed">${esc(game.material)}</p></section>` : ''}

    ${setupHtml}

    ${diagramHtml}

    ${rulesHtml ? `<section class="mt-8"><h2 class="font-display text-2xl font-bold flex items-center gap-2">${hic('ico-scroll')} Règles du jeu</h2>${rulesHtml}</section>` : ''}

    ${variantsHtml}

    ${tips}

    ${faqHtml}

    ${others ? `<section class="mt-12 pt-8 border-t border-white/10"><h2 class="font-display text-xl font-bold mb-4 flex items-center gap-2">${hic('m-dice')} D'autres jeux à découvrir</h2><div class="grid grid-cols-2 sm:grid-cols-3 gap-3">${others}</div></section>` : ''}

    <div class="mt-10">
      <a href="/" class="inline-flex items-center gap-2 bg-gold text-felt-deep font-semibold text-sm px-5 py-2.5 rounded-full hover:brightness-105">← Voir tout le catalogue de jeux</a>
    </div>
  </main>

  <footer class="max-w-3xl mx-auto px-4 sm:px-6 py-10 border-t border-white/10 text-center text-cream/50 text-sm">
    <p class="font-display text-cream/70 text-base mb-1 flex items-center justify-center gap-1.5">Ludorules <svg class="f-icn"><use href="#m-cards"/></svg><svg class="f-icn"><use href="#m-dice"/></svg></p>
    <nav class="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
      <a href="/mentions-legales.html" class="hover:text-gold transition">Mentions légales</a>
      <span class="opacity-40">·</span>
      <a href="/confidentialite.html" class="hover:text-gold transition">Confidentialité</a>
    </nav>
    <p class="mt-5 text-cream/40 text-xs">Réalisé par <span class="text-cream/60 font-medium">AMUï studio</span></p>
  </footer>
</body>
</html>`;
}

module.exports = { renderGamePage };
