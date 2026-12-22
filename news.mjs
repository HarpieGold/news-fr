// NEWS FR
// Lit les annonces anglaises d'un salon Discord, les traduit en francais et les publie.
// Traduction 100 % locale : Hy-MT3 (Tencent, Apache 2.0) avec llama.cpp, et en secours
// moteur Bergamot et modele Firefox Translations (Mozilla, MPL-2.0).
// Les cles et identifiants sont dans les secrets GitHub, jamais dans ce fichier.
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { cpus } from "node:os";
import { pathToFileURL } from "node:url";
import { translate, stop } from "./mt/mt.mjs";

// Termes que le traducteur deforme : ils restent en anglais. Ajoute les tiens entre guillemets.
const TERMES = [
  "Star Citizen", "Squadron 42", "Arena Commander", "Issue Council", "Persistent Universe",
  "Quantum Drives", "Quantum Drive", "Pledge Store", "Jump Point", "Jump Points",
  "Hull A", "Hull B", "Hull C", "Hull D", "Hull E", "Mole", "MOLE", "Area18", "LIVE", "Tech-Preview",
];
// Vocabulaire impose : [anglais, francais]. Majuscule de debut conservee.
const LEXIQUE = [
  ["light fighter", "chasseur léger"], ["medium fighter", "chasseur moyen"], ["heavy fighter", "chasseur lourd"],
  ["stealth fighter", "chasseur furtif"], ["snub fighter", "chasseur embarqué"], ["fighters", "chasseurs"], ["fighter", "chasseur"],
  ["behind the scenes", "en coulisses"], ["bounty hunters", "chasseurs de primes"], ["bounty hunter", "chasseur de primes"],
  ["blueprints", "plans"], ["blueprint", "plan"], ["coolers", "refroidisseurs"], ["cooler", "refroidisseur"],
  ["power plants", "générateurs"], ["power plant", "générateur"], ["backers", "joueurs"], ["plushie", "peluche"], ["terraforming", "terraformation"],
  ["quantum travel", "voyage quantique"], ["hull hp", "PV de coque"], ["all backers", "tous les joueurs"], ["datamine", "datamine"],
].sort((a, b) => b[0].length - a[0].length);
const FR = new Map(LEXIQUE);
const SIGLES = /\b(PTU|EPTU|LIVE|RSI|CIG|UEC|SCU|NPC|FPS|DPS|MISC|STAR|SQUADRON|HP|MOLE|PVP|PVE)\b/i;
// Corrections apres traduction : [mot a chercher, remplacement].
const CORRECTIONS = [
  [/\bnavires\b/g, "vaisseaux"], [/\bnavire\b/g, "vaisseau"], [/\bNavires\b/g, "Vaisseaux"], [/\bNavire\b/g, "Vaisseau"],
  [/\bde la ponte\b/g, "de l'apparition"], [/\blecteurs? quantiques?\b/gi, "Quantum Drive"], [/\bzone ?18\b/gi, "Area18"],
  [/(\d+) taille (\d+) ([\p{L}]+)/giu, "$1 $3 de taille $2"], [/^(\**)[ÉE]quipe(?= ?:)/gu, "$1Équipage"], [/ ?:(?=\s|\*|$)/g, " :"], [/ ?!(?=\s|\*|$)/g, " !"],
];

const DISCORD = "https://discord.com/api/v10";
const GENRES = {
  news: { titre: "📰 ACTUALITÉ", couleur: 0xd4af37 },
  patch: { titre: "🛠️ PATCH", couleur: 0x2f9bff },
  leaks: { titre: "⚠️ LEAK, non confirmé par CIG", couleur: 0xd8342c },
};
// Mise en page : "encadre", "carte" ou "texte".
const MISE_EN_PAGE = "texte";
const MAX_PAR_PASSAGE = 5;
const ATTENTE_MS = 90 * 1000; // laisse arriver les messages groupes pour les remettre dans l'ordre
const ATTENTE_MAX_MS = 10 * 60 * 1000;
const TAILLE_BLOC = 3800;
const DUREE_MAX_MS = 30 * 60 * 1000;

class ErreurReglage extends Error {}

async function discord(env, chemin, options = {}) {
  const r = await fetch(DISCORD + chemin, {
    ...options,
    headers: {
      Authorization: "Bot " + env.DISCORD_TOKEN.trim(),
      "Content-Type": "application/json",
      "User-Agent": "DiscordBot (https://github.com, 1.0)",
    },
  });
  if (r.ok) return r.json();
  const detail = "Discord " + r.status + " : " + (await r.text()).slice(0, 300);
  // Token, acces, salon ou limite de debit : on reessaiera sans sauter le message.
  if ([401, 403, 404, 429].includes(r.status) || r.status >= 500) throw Object.assign(new ErreurReglage(detail), { passager: r.status === 429 || r.status >= 500 });
  throw new Error(detail);
}

const heure = (id) => Number(BigInt(id) >> 22n) + 1420070400000;
const idOrigine = (m) => m.message_reference?.message_id || m.id;
const comparer = (a, b) => (BigInt(a) < BigInt(b) ? -1 : BigInt(a) > BigInt(b) ? 1 : 0);

export async function passage(env, maintenant = Date.now()) {
  const etat = env.lireEtat();

  // Premier lancement : on part d'ici, sans republier l'historique.
  if (!etat) {
    const [dernier] = await discord(env, `/channels/${env.SALON_SOURCE}/messages?limit=1`);
    await sauver(env, { dernier: dernier?.id || "0", faits: [], essais: {} });
    return "initialise";
  }

  const recus = await discord(env, `/channels/${env.SALON_SOURCE}/messages?limit=50&after=${etat.dernier}`);
  if (!recus.length) return "rien";

  const ids = recus.map((m) => m.id).sort(comparer);
  const ageRecent = maintenant - heure(ids[ids.length - 1]);
  const ageAncien = maintenant - heure(ids[0]);
  if (ageRecent < ATTENTE_MS && ageAncien < ATTENTE_MAX_MS) return "attente";

  let aFaire = recus
    .filter((m) => !etat.faits.includes(m.id))
    .sort((a, b) => comparer(idOrigine(a), idOrigine(b)));

  // Une annonce deja publiee (transferee a la main puis recue par abonnement) n'est pas republiee.
  etat.publies ??= [];
  const vus = new Set(etat.publies);
  const doubles = aFaire.filter((m) => { const o = m.message_reference?.message_id; if (!o) return false; if (vus.has(o)) return true; vus.add(o); return false; });
  if (doubles.length) {
    console.log(`Deja publie, ignore : ${doubles.length}`);
    etat.faits.push(...doubles.map((m) => m.id));
    aFaire = aFaire.filter((m) => !doubles.includes(m));
  }

  const cloturer = async () => {
    if (!recus.every((m) => etat.faits.includes(m.id))) return;
    etat.dernier = ids[ids.length - 1];
    etat.faits = [];
    etat.essais = {};
    await sauver(env, etat);
  };
  if (!aFaire.length) { await cloturer(); return "rien"; }
  if (env.VERIFIER) return "a faire";
  await nommerTransferts(env, aFaire);
  const debut = Date.now();
  for (const groupe of regrouper(aFaire).slice(0, MAX_PAR_PASSAGE)) {
    if (Date.now() - debut > DUREE_MAX_MS) break; // la suite au prochain passage
    const cle = groupe[0].id;
    if (groupe.length > 1) console.log(`Annonce en ${groupe.length} messages reunie`);
    try {
      await publier(env, groupe, (etat.essais[cle] || 0) >= 3);
    } catch (e) {
      console.error("Message " + cle + " : " + e.message);
      if (e instanceof ErreurReglage) throw e;
      etat.essais[cle] = (etat.essais[cle] || 0) + 1;
      if (etat.essais[cle] < 5) {
        await sauver(env, etat);
        return "erreur";
      }
    }
    etat.faits.push(...groupe.map((m) => m.id));
    etat.publies = [...etat.publies, ...groupe.map((m) => m.message_reference?.message_id).filter(Boolean)].slice(-300);
    delete etat.essais[cle];
    await sauver(env, etat);
  }

  await cloturer();
  return "ok";
}

// Une longue annonce arrive en plusieurs messages : meme source, a moins de
// 2 minutes d'ecart apres un message long, de 45 secondes apres un message court.
// Un message court suivi d'un nouveau grand titre est une autre annonce.
const nomDe = (m) => m.nomSource || m.author?.username || "Annonce";
function lies(p, m) {
  const ecart = heure(idOrigine(m)) - heure(idOrigine(p));
  if (extraire(p).texte.length >= 1000) return ecart <= 120000;
  return ecart <= 45000 && !/^#\s/.test(extraire(m).texte);
}
export function regrouper(messages) {
  const groupes = [];
  for (const m of messages) {
    const g = groupes.at(-1);
    const p = g?.at(-1);
    const suite = p && !p.type && !m.type && nomDe(p) === nomDe(m) &&
      p.message_reference?.channel_id === m.message_reference?.channel_id &&
      g.length < 12 && lies(p, m);
    if (suite) g.push(m); else groupes.push([m]);
  }
  return groupes;
}

// Un message transfere a la main porte le nom de celui qui transfere : on retrouve le salon
// d'origine grace aux messages "a suivi le salon" (type 12) du salon source.
// Salons et serveurs connus, pour nommer un transfert meme sans abonnement.
const SALONS_CONNUS = { "564248916061847575": "PIPELINE #patch-news", "689519558326747152": "PIPELINE #sc-news" };
// Sur PIPELINE, seul le salon des leaks n'a pas encore de numero connu.
const SERVEURS_CONNUS = { "422137133923434506": "PIPELINE #star-citizen-leaks", "1254285705648279552": "discussing.whatever" };
const estTransfert = (m) => m.message_reference?.type === 1;
async function nommerTransferts(env, messages) {
  if (!messages.some(estTransfert)) return;
  const historique = await discord(env, `/channels/${env.SALON_SOURCE}/messages?limit=100`);
  const noms = { ...SALONS_CONNUS };
  const serveurs = {};
  for (const h of historique) {
    const salon = h.message_reference?.channel_id;
    if (!salon) continue;
    if (h.type === 12) noms[salon] = h.content;
    else if (h.webhook_id) noms[salon] ??= h.author?.username;
    if (noms[salon]?.includes("#")) serveurs[h.message_reference.guild_id] = noms[salon].split("#")[0].trim();
  }
  for (const m of messages.filter(estTransfert)) {
    m.nomSource = noms[m.message_reference.channel_id] || SERVEURS_CONNUS[m.message_reference.guild_id] || serveurs[m.message_reference.guild_id] || "Message transféré";
    console.log(`Transfert reconnu : ${trier(m.nomSource, extraire(m).texte)}${m.nomSource === "Message transféré" ? " (origine inconnue)" : ""}`);
  }
}

const sauver = (env, etat) => env.ecrireEtat(etat);

// Rassemble texte, encadres et images d'un message.
export function extraire(m) {
  const morceaux = [];
  const images = [];
  const liens = [];
  const parts = [m, ...(m.message_snapshots || []).map((s) => s.message)];
  for (const p of parts) {
    if (p.content) morceaux.push(p.content);
    for (const e of p.embeds || []) {
      // Les apercus automatiques de liens ne sont pas du contenu redige.
      if (e.type && e.type !== "rich") continue;
      if (e.title) morceaux.push(`**${e.title}**`);
      if (e.description) morceaux.push(e.description);
      for (const f of e.fields || []) morceaux.push(`**${f.name}**\n${f.value}`);
      if (e.url) liens.push(e.url);
      if (e.image?.url) images.push(e.image.url);
    }
    for (const a of p.attachments || []) {
      if ((a.content_type || "").startsWith("image/")) images.push(a.url);
      else liens.push(a.url);
    }
  }
  const texte = morceaux
    .join("\n\n")
    .replace(/@(everyone|here)\b/g, "")
    .replace(/<@[&!]?\d+>/g, "")
    .replace(/<#\d+>/g, "")
    .replace(/<a?:\w+:\d+>/g, "") // un bot ne peut pas afficher les emojis d'un autre serveur
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { texte, images, liens: [...new Set(liens)].filter((l) => !texte.includes(l)) };
}

// Le tri se fait sur le nom du webhook de suivi ("Serveur #salon"), modifiable dans Discord.
// Sources de datamine dont le salon ne contient pas le mot "leak".
const SOURCES_LEAKS = /^discussing\.whatever\b/i;
// Sinon, seul le nom du salon compte, pas celui du serveur.
// discussing.whatever melange leaks et annonces officielles : le titre fait la difference.
const TITRE_OFFICIEL = /\b(sale|sales|warbond|pledge store|travell?er'?s guide|comm-?link|now live|is live|jump point|roadmap|free fly)\b/i;
const TITRE_LEAK = /\b(leak\w*|datamin\w*|unreleased|upcoming)\b/i;
export const trier = (source, texte = "") => {
  const salon = source.slice(source.lastIndexOf("#") + 1);
  const titre = texte.split("\n").find((l) => l.trim()) || "";
  if (SOURCES_LEAKS.test(source)) return TITRE_OFFICIEL.test(titre) && !TITRE_LEAK.test(titre) ? "news" : "leaks";
  return /leak|datamin/i.test(salon) ? "leaks" : /patch|hotfix|release.?note/i.test(salon) ? "patch" : "news";
};

export async function publier(env, groupe, sansTraduction) {
  const m = groupe[0];
  if (m.type !== 0 && m.type !== undefined) return; // messages systeme ("a suivi le salon")
  const parties = groupe.map(extraire);
  const texte = parties.map((p) => p.texte).filter(Boolean).join("\n");
  const images = parties.flatMap((p) => p.images);
  const liens = [...new Set(parties.flatMap((p) => p.liens))].filter((l) => !texte.includes(l));
  if (!texte && !images.length && !liens.length) return;

  let corps = sansTraduction ? texte : await traduire(texte);
  if (liens.length) corps = (corps + "\n\n" + liens.join("\n")).trim();
  const source = nomDe(m);
  const genre = trier(source, texte);
  const ref = m.message_reference;
  const lien = ref?.guild_id && ref.message_id
    ? `https://discord.com/channels/${ref.guild_id}/${ref.channel_id}/${ref.message_id}` : null;
  const signature = sansTraduction ? "Traduction indisponible, texte d'origine"
    : "Traduit automatiquement" + (env.NOM_BOT ? " par " + env.NOM_BOT : "");
  const salon = { leaks: env.SALON_LEAKS, patch: env.SALON_PATCH }[genre] || env.SALON_NEWS;
  const envois = composer({ genre, source, corps, images, lien, signature, date: heure(idOrigine(m)) });
  await envoyer(env, salon, envois, m.id);
}

export async function envoyer(env, salon, envois, id) {
  for (let i = 0; i < envois.length; i++) {
    await discord(env, `/channels/${salon}/messages`, {
      method: "POST",
      body: JSON.stringify({
        ...envois[i],
        allowed_mentions: { parse: [] },
        nonce: `${id}-${i}`.slice(-25),
        enforce_nonce: true,
      }),
    });
  }
}

// Fabrique les messages Discord selon la mise en page choisie.
export function composer({ genre, source, corps, images, lien, signature, date }, style = MISE_EN_PAGE) {
  const { titre, couleur } = GENRES[genre];
  const s = Math.floor(date / 1000);
  images = images.slice(0, 10);

  if (style === "carte") {
    const blocs = decouper(corps.trim(), 3500);
    return blocs.map((bloc, i) => {
      const fin = i === blocs.length - 1;
      const c = [];
      if (i === 0) c.push({ type: 10, content: `-# **${titre}** • ${source.slice(0, 200)}` }, { type: 14 });
      c.push({ type: 10, content: bloc });
      if (fin && images.length) c.push({ type: 12, items: images.map((url) => ({ media: { url } })) });
      if (fin) {
        c.push({ type: 14 }, { type: 10, content: `-# ${signature} • <t:${s}:f>` });
        if (lien) c.push({ type: 1, components: [{ type: 2, style: 5, label: "Voir l'original", url: lien }] });
      }
      return { flags: 1 << 15, components: [{ type: 17, accent_color: couleur, components: c }] };
    });
  }

  if (style === "texte") {
    let t = `\`Source:\` **${source.slice(0, 200)}**\n` + (genre === "leaks" ? `**${titre}**\n` : "") + "\n" + corps.trim();
    const pied = `\n-# ${signature}` + (lien ? ` • [Voir l'original](<${lien}>)` : "");
    const envois = decouper(t, 1900);
    // Discord n'affiche que les 5 premiers liens d'un message : 4 images par envoi.
    for (let i = 0; i < images.length; i += 4) {
      const groupe = images.slice(i, i + 4).map((u, j) => `[Image\u00a0${i + j + 1}](${u})`).join(" ");
      const dernier = envois.length - 1;
      if (i === 0 && envois[dernier].length + groupe.length < 1700) envois[dernier] += "\n\n" + groupe;
      else envois.push(groupe);
    }
    if (envois.at(-1).length + pied.length <= 2000) envois[envois.length - 1] += pied;
    else envois.push(pied.trim());
    return envois.map((content) => ({ content }));
  }

  if (lien) corps += `\n\n[Voir l'original](${lien})`;
  const blocs = decouper(corps.trim(), TAILLE_BLOC);
  return blocs.map((bloc, i) => {
    const fin = i === blocs.length - 1;
    const e = { color: couleur, description: bloc };
    if (i === 0) e.author = { name: `${titre} • ${source}`.slice(0, 250) };
    if (!fin) return { embeds: [e] };
    e.footer = { text: signature };
    e.timestamp = new Date(date).toISOString();
    const embeds = [e];
    // Discord regroupe en grille les encadres qui partagent la meme adresse (4 images au plus).
    images.forEach((url, j) => {
      const groupe = `https://discord.com/#${Math.floor(j / 4)}`;
      if (j === 0) Object.assign(e, { url: groupe, image: { url } });
      else embeds.push({ color: couleur, url: groupe, image: { url } });
    });
    return { embeds };
  });
}

export function decouper(texte, taille = TAILLE_BLOC) {
  const blocs = [];
  let reste = texte;
  while (reste.length > taille) {
    let coupe = reste.lastIndexOf("\n\n", taille);
    if (coupe < taille / 2) coupe = reste.lastIndexOf("\n", taille);
    if (coupe < taille / 2) coupe = reste.lastIndexOf(" ", taille);
    if (coupe < 1) coupe = taille;
    blocs.push(reste.slice(0, coupe).trimEnd());
    reste = reste.slice(coupe).trimStart();
  }
  blocs.push(reste || "\u200b");
  return blocs;
}

// ---------------------------------------------------------------- traduction
const echapRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PROTEGE = new RegExp(
  "(https?://[^\\s)>*]+|<a?:\\w+:\\d+>|<t:\\d+(?::\\w)?>|`[^`\\n]+`|\\b(?:" +
    [...TERMES].sort((a, b) => b.length - a.length).map(echapRegex).join("|") + ")\\b)", "g");
const MOTS = new RegExp("\\b(?:" + LEXIQUE.map(([a]) => a).join("|") + ")\\b", "gi");
const xml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const deXml = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
  .replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

async function traduireLigne(ligne) {
  if (!/\p{L}{2}/u.test(ligne.replace(PROTEGE, ""))) return ligne;
  // Les termes proteges deviennent des reperes (Zq1, Zq2...) que le moteur laisse intacts.
  const gardes = [];
  const urls = [];
  const complete = ligne;
  ligne = ligne.replace(/\[([^\]\n]+)\]\((<?https?:\/\/[^\s)]+>?)\)/g, (_, t, u) => `\u0001${urls.push(u)}\u0002${t}\u0003`);
  const balises = (t) => t.replace(/\u0001(\d+)\u0002/g, '<a id="$1">').replace(/\u0003/g, "</a>");
  // Les suites de mots en capitales perturbent le moteur.
  ligne = ligne.replace(/\b[A-Z]{2,}(?: [A-Z]{2,})+\b/g, (t) => (SIGLES.test(t) ? t : t[0] + t.slice(1).toLowerCase()));
  const reperes = ligne.replace(PROTEGE, (t) => `Zq${gardes.push(t)}`).replace(MOTS, (t) => {
    const fr = FR.get(t.toLowerCase());
    return `Zq${gardes.push(/^\p{Lu}/u.test(t) ? fr[0].toUpperCase() + fr.slice(1) : fr)}`;
  });
  const html = balises(xml(reperes)).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  let fr = await translate(html, true);
  const intact = gardes.every((_, i) => (fr.match(new RegExp(`Zq${i + 1}(?!\\d)`, "g")) || []).length === 1);
  if (!intact) {
    fr = await translate(balises(xml(ligne)).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"), true);
    // Un lien abime est pire qu'une phrase en anglais.
    if (gardes.some((g) => /^(https?:|<|`)/.test(g) && !deXml(fr).includes(g))) return complete;
  }
  fr = fr.replace(/<a id="(\d+)">(\s*)(.*?)(\s*)<\/a>/g, (_, n, a, t, z) => `${a}[${t}](\u0001${n}\u0002)${z}`);
  if (urls.some((_, i) => fr.split(`](\u0001${i + 1}\u0002)`).length !== 2)) return complete;
  fr = fr.replace(/<b>(\s*)(.*?)(\s*)<\/b>/g, (_, a, t, z) => (t ? `${a}**${t}**${z}` : a + z)).replace(/<\/?b>/g, "");
  fr = deXml(fr);
  for (const [r, v] of CORRECTIONS) fr = fr.replace(r, v);
  if (intact) fr = fr.replace(/Zq(\d+)/g, (_, n) => gardes[n - 1]);
  return fr.replace(/ ([:!])/g, "\u00a0$1").replace(/\u0001(\d+)\u0002/g, (_, n) => urls[n - 1]).trim();
}

// ---------------------------------------------------------------- traduction par IA, sur la machine meme
// Modele Hy-MT3 7B (Tencent, Apache 2.0) lance par llama.cpp. Aucun texte n'est envoye ailleurs.
// S'il est absent, en panne ou peu fiable : moteur local plus petit (traduireLocal).
// Vocabulaire donne au modele : [anglais, francais]. Un nom propre se traduit par lui-meme.
const VOCABULAIRE = [
  ["ship", "vaisseau"], ["ships", "vaisseaux"], ["light fighter", "chasseur léger"], ["medium fighter", "chasseur moyen"],
  ["heavy fighter", "chasseur lourd"], ["stealth fighter", "chasseur furtif"], ["snub fighter", "chasseur embarqué"],
  ["crew", "équipage"], ["role", "rôle"], ["coolers", "refroidisseurs"], ["cooler", "refroidisseur"], ["power plant", "générateur"], ["power plants", "générateurs"],
  ["hull HP", "PV de coque"], ["blueprint", "plan"], ["blueprints", "plans"], ["bounty", "prime"], ["bounties", "primes"], ["turret", "tourelle"], ["turrets", "tourelles"],
  ["freight elevator", "ascenseur de fret"], ["freight elevators", "ascenseurs de fret"], ["contracted cargo", "cargaison sous contrat"],
  ["patch sale", "vente du patch"], ["sale", "vente"], ["new flyables", "nouveaux véhicules pilotables"], ["flyable", "pilotable"], ["flyables", "véhicules pilotables"],
  ["store credit", "crédit boutique"], ["Warbond CCUs", "CCU Warbond"], ["Traveler's Guide", "Guide du voyageur"],
  ["plushie", "peluche"], ["emote", "emote"], ["daily reward", "récompense quotidienne"], ["backers", "joueurs"], ["quantum travel", "voyage quantique"], ["known issues", "problèmes connus"], ["bug fixes", "corrections de bugs"],
  ["hotfix", "correctif"], ["hotfixes", "correctifs"], ["hotfixing", "correctifs"],
  ["canary out to", "être déployé progressivement sur"], ["client-side", "côté client"], ["server-side", "côté serveur"],
  ["behind the scenes", "en coulisses"], ["build", "version"], ["live environment", "environnement LIVE"], ["scan", "scan"], ["paint", "livrée"], ["paints", "livrées"],
];
const NOMS = [...TERMES, "PU", "PTU", "EPTU", "DGS", "shard", "shards", "Evocati", "Datamine", "Wikelo", "Starchitect", "Red Wind Linehaul", "Luminalia", "Dashbot", "WB", "Warbond", "CCU", "New Horizons",
  "Arms Red", "Roberts Space Industries", "New Babbage", "Lorville", "Orison", "Stanton", "Pyro", "Nyx", "RSI Launcher", "Concierge", "Vanduul", "aUEC", "SCU",
  "Bounty Hunters Guild", "HeadHunters", "Citizens for Prosperity", "Spectrum", "Resource Network", "Origin", "Drake", "Aegis", "Anvil"];
const present = (terme, texte) => new RegExp("(?<![\\p{L}\\d])" + echapRegex(terme) + "(?![\\p{L}\\d])", "iu").test(texte);

export function vocabulairePour(texte) {
  const noms = NOMS.filter((n) => new RegExp("(?<![\\p{L}\\d])" + echapRegex(n) + "(?![\\p{L}\\d])", "u").test(texte)).map((n) => [n, n]);
  return [...VOCABULAIRE.filter(([a]) => present(a, texte)), ...noms];
}

const lignesPleines = (t) => t.split("\n").filter((l) => l.trim()).length;
const liensDe = (t) => new Set((t.match(/https?:\/\/[^\s)>\]*"»]+/g) || []).map((l) => l.replace(/[.,;:!?']+$/, "")));
// Renvoie la raison d'un refus, ou null si la traduction est fiable.
export function defaut(en, fr) {
  if (!fr) return "vide";
  const avant = liensDe(en);
  const apres = liensDe(fr);
  if ([...avant].some((l) => !apres.has(l))) return "lien perdu";
  if ([...apres].some((l) => !avant.has(l))) return "lien ajoute";
  if (!(en.match(/<t:\d+(?::\w)?>|`[^`\n]+`/g) || []).every((c) => fr.includes(c))) return "date ou code modifie";
  const prix = (t) => (t.match(/[$€£]/g) || []).length;
  if (prix(en) !== prix(fr)) return "prix modifie";
  const [a, b] = [lignesPleines(en), lignesPleines(fr)];
  if (Math.abs(a - b) > Math.max(2, a * 0.15)) return `lignes ${a} puis ${b}`;
  const rapport = fr.length / en.length;
  if (en.length < 60 ? rapport > 4 : rapport < 0.6 || rapport > 2.2) return `longueur x${rapport.toFixed(1)}`;
  return null;
}

const PORT = 8099;
let serveur = null;
let demarrage = null;
function demarrerIA() {
  demarrage ??= (async () => {
    const { LLAMA, MODELE } = process.env;
    if (!LLAMA || !MODELE || !existsSync(LLAMA) || !existsSync(MODELE)) return false;
    serveur = spawn(LLAMA, ["-m", MODELE, "-c", "8192", "-np", "1", "-t", String(cpus().length), "--host", "127.0.0.1", "--port", String(PORT), "--no-webui"], { stdio: "ignore" });
    serveur.on("error", () => {});
    for (let i = 0; i < 180 && serveur.exitCode === null; i++) {
      try { if ((await fetch(`http://127.0.0.1:${PORT}/health`)).ok) return true; } catch {}
      await new Promise((r) => setTimeout(r, 1000));
    }
    return false;
  })();
  return demarrage;
}
export function arreter() { serveur?.kill(); stop(); }

async function demanderIA(texte, temperature) {
  const mots = vocabulairePour(texte);
  const consigne = (mots.length ? `Reference the following translations:\n${mots.map(([a, b]) => `${a} translates to ${b}`).join("\n")}\n\n` : "") +
    `Translate the following text into French. Note that you must **ONLY output the translated result without any additional explanation**:\n\n${texte}`;
  // http et non fetch : une longue traduction peut depasser le delai de reponse de fetch.
  const corps = JSON.stringify({ temperature, max_tokens: 3000, messages: [{ role: "user", content: consigne }] });
  const brut = await new Promise((ok, ko) => {
    const r = request({ host: "127.0.0.1", port: PORT, path: "/v1/chat/completions", method: "POST", headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(corps) }, timeout: 15 * 60000 }, (rep) => {
      let t = ""; rep.setEncoding("utf8"); rep.on("data", (d) => (t += d)); rep.on("end", () => ok(t)); rep.on("error", ko);
    });
    r.on("timeout", () => r.destroy(new Error("trop long"))); r.on("error", ko); r.end(corps);
  });
  const c = JSON.parse(brut).choices?.[0];
  if (c?.finish_reason !== "stop") throw new Error("reponse incomplete");
  return c.message.content.trim();
}

// Morceaux de 2500 caracteres au plus, coupes entre deux lignes.
export function morceaux(texte, taille = 2500) {
  const blocs = [[]];
  let n = 0;
  for (const l of texte.split("\n")) {
    if (n && n + l.length + 1 > taille) { blocs.push([]); n = 0; }
    blocs.at(-1).push(l);
    n += l.length + 1;
  }
  return blocs.map((b) => b.join("\n"));
}

// 12.21.2026 ou 12/21/2026 (americain) devient 21/12/2026. Les liens ne sont pas touches.
export const datesFr = (t) => t.replace(/(?<![\w.\/-])(0?[1-9]|1[0-2])([.\/])(0?[1-9]|[12]\d|3[01])\2(20\d\d)(?![\w\/-]|\.\d)/g,
  (_, m, _s, j, a) => `${j.padStart(2, "0")}/${m.padStart(2, "0")}/${a}`);

// $1,250.50 devient 1 250,50 $ : le modele perdait parfois le symbole.
export const prixFr = (t) => t.replace(/(?<![\w\/=])([$€£])\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(?![\d\w])/g,
  (_, s, n, c) => `${n.replace(/,/g, " ")}${c ? "," + c : ""} ${s}`);

export async function traduire(texte) {
  texte = prixFr(datesFr(texte));
  if (!/\p{L}{2}/u.test(texte.replace(PROTEGE, "")) || !(await demarrerIA())) return traduireLocal(texte);
  const sortie = [];
  for (const bloc of morceaux(texte)) {
    const [, avant, clair, apres] = bloc.match(/^(\s*)([\s\S]*?)(\s*)$/);
    // Le modele modifie parfois les adresses (/en/ devient /fr/) : il ne voit que des reperes.
    const adresses = [];
    const coeur = clair.replace(/https?:\/\/[^\s)>\]*"»]+/g, (u) => {
      const [, lien, fin] = u.match(/^(.*?)([.,;:!?']*)$/);
      return `https://u${adresses.push(lien)}.io${fin}`;
    });
    const demasquer = (t) => t.replace(/https:\/\/u(\d+)\.io/g, (r, n) => adresses[n - 1] ?? r);
    let fr = null;
    if (!/\p{L}{2}/u.test(clair)) fr = clair;
    for (const temperature of [0.1, 0.4, 0.7]) {
      if (fr !== null) break;
      try {
        const essai = await demanderIA(coeur, temperature);
        const raison = defaut(coeur, essai);
        if (raison === null) fr = demasquer(essai);
        else console.log(`IA : traduction ecartee (${raison})`);
      } catch (e) { console.log("IA : " + e.message); }
    }
    if (fr === null) { console.log("IA : repli sur le petit moteur"); fr = await traduireLocal(clair); }
    sortie.push(avant + fr + apres);
  }
  return sortie.join("\n");
}

export async function traduireLocal(texte) {
  // Ligne par ligne, pour conserver titres, puces et sauts de ligne.
  const sortie = [];
  for (const l of texte.split("\n")) {
    const [, debut, reste] = l.match(/^(\s*(?:>\s+)?(?:#{1,3}\s+|-#\s+|[-*•]\s+|\d+[.)]\s+)?)(.*)$/);
    sortie.push(debut + (reste ? await traduireLigne(reste) : ""));
  }
  return sortie.join("\n");
}

// ---------------------------------------------------------------- lancement
async function principal() {
  const env = {
    ...process.env,
    lireEtat: () => { const e = JSON.parse(readFileSync("etat.json", "utf8")); return e.dernier ? e : null; },
    ecrireEtat: (e) => writeFileSync("etat.json", JSON.stringify(e, null, 1) + "\n"),
  };
  for (const k of ["DISCORD_TOKEN", "SALON_SOURCE", "SALON_NEWS"]) {
    if (!env[k]?.trim()) throw new Error("Secret manquant : " + k);
    if (k !== "DISCORD_TOKEN" && !/^\d{15,22}$/.test((env[k] = env[k].trim()))) throw new Error(k + " doit etre un identifiant de salon (que des chiffres)");
  }
  for (const k of ["SALON_PATCH", "SALON_LEAKS"]) {
    env[k] = env[k]?.trim();
    if (env[k] && !/^\d{15,22}$/.test(env[k])) throw new Error(k + " doit etre un identifiant de salon (que des chiffres)");
    if (env[k] === env.SALON_SOURCE) throw new Error(k + " doit etre different de SALON_SOURCE");
  }
  if (env.SALON_SOURCE === env.SALON_NEWS) throw new Error("SALON_SOURCE et SALON_NEWS doivent etre differents");
  env.NOM_BOT = (await discord(env, "/users/@me")).username; // signature des messages
  for (const k of ["SALON_NEWS", "SALON_PATCH", "SALON_LEAKS"]) if (env[k]) await discord(env, `/channels/${env[k]}`); // verifie l'acces avant de commencer
  // Premier temps : y a-t-il du nouveau ? Le modele n'est charge que dans ce cas.
  env.VERIFIER = process.argv.includes("--verifier");
  let resultat = await passage(env);
  // Une annonce vient d'arriver : on patiente jusqu'a ce qu'elle soit complete, sans abandonner.
  for (let i = 0; resultat === "attente" && i < 40; i++) {
    if (i === 0) console.log("Annonce recente : attente de la suite eventuelle");
    await new Promise((r) => setTimeout(r, 15000));
    resultat = await passage(env);
  }
  console.log("Passage : " + resultat);
  if (env.VERIFIER && process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `nouveau=${resultat === "a faire"}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await principal(); }
  catch (e) { console.error("ERREUR - " + e.message); if (!e.passager) process.exitCode = 1; }
  finally { arreter(); }
}
