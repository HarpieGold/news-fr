// Publie les memes annonces d'exemple dans les trois mises en page, pour comparer.
import { traduire, composer, envoyer } from "./news.mjs";
import { stop } from "./mt/mt.mjs";

const img = [1, 2, 3, 4].map((n) => `https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY}/main/apercu/${n}.jpg`);
const EXEMPLES = [
  { genre: "news", source: "EXEMPLE #sc-news", images: img, texte: `# [Monthly Magazine - December](https://robertsspaceindustries.com/)
**In this issue:**
- BEHIND THE SCENES: Building a new ship
- STAR CITIZEN: A year in the universe
- PORTFOLIO: Terraforming` },
  { genre: "patch", source: "EXEMPLE #patch-news", images: [], texte: `# Star Citizen Alpha 5.0 PTU Patch Notes
**Audience:** All backers
## Known Issues
- Players may be unable to claim ships at New Babbage
- Elevators can be slow to arrive
## Bug Fixes
- Fixed an issue where the **Drake Cutlass Black** would lose its Quantum Drive after server recovery
- Players should no longer get stuck in the hangar elevator` },
  { genre: "leaks", source: "EXEMPLE #star-citizen-leaks", images: [img[1]], texte: `# Datamine | New light fighter
- **Role:** Light fighter
- **Crew:** 1
- **Components:**
  - **Shields:** 1xS1
  - **Coolers:** 2xS1
- **Weapons:**
  - 4 size 2 cannons
  - 4 size 1 missiles` },
];
const STYLES = [["encadre", "1 : ENCADRÉ"], ["carte", "2 : CARTE"], ["texte", "3 : TEXTE SIMPLE"]];

const env = { ...process.env };
const id = String(Date.now());
try {
  const prets = [];
  for (const e of EXEMPLES) prets.push({ ...e, corps: await traduire(e.texte) });
  let n = 0;
  for (const [style, nom] of STYLES) {
    const envois = [{ content: `# MISE EN PAGE ${nom}` }];
    for (const e of prets) envois.push(...composer({ ...e, lien: "https://discord.com/channels/@me", signature: "Traduit automatiquement (exemple)", date: Date.now() }, style));
    if (process.argv[2] === "--voir") { console.log(JSON.stringify(envois, null, 1)); continue; }
    await envoyer(env, env.SALON_NEWS.trim(), envois, id + n++);
    await new Promise((r) => setTimeout(r, 3000));
  }
  console.log("Exemples publies");
} catch (e) { console.error("ERREUR - " + e.message); process.exitCode = 1; }
finally { stop(); }
