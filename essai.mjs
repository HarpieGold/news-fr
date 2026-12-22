import { MODELES, demanderIA, traductionFiable, traduireLocal } from "./news.mjs"; import { stop } from "./mt/mt.mjs";
const t = `# ► 21/12/2026: 5.0 LIVE Hotfixes - DGS Only 13478997
The DGS hotfix is currently beginning to canary out to select shards for testing. If it validates overnight we will begin rolling it out to more shards.
- PU - Multiple Locations - Hangars / ATC / Instanced Interiors - Player in queue isn't granted hangar when the current hangar is torn down and its doors close; queue gets stuck until another player joins
- PU - Starchitect - Some turrets do not wake up to aim and fire
- PU - Nyx - Nyx 1 - Starchitect Missions - Red Wind Linehaul - When travelling to the pickup location, contracted cargo is not present
- PU - Mission Feature / Freight Elevator - Freight elevators do not accept contracted cargo if there are multiple active contracts for the same destination

Read the [full notes](https://robertsspaceindustries.com/patch-notes?a=1&b=2)`;
const ia = { compte: process.env.CF_COMPTE.trim(), cle: process.env.CF_CLE.trim() };
for (const m of MODELES) {
  const d = Date.now();
  try { const fr = await demanderIA(m, t, ia); console.log(`=== ${m} (${Date.now() - d} ms, fiable : ${traductionFiable(t, fr)})\n${fr}`); }
  catch (x) { console.log(`=== ${m} ERREUR ${x.message}`); }
}
console.log("=== LOCAL\n" + (await traduireLocal(t)));
stop();
