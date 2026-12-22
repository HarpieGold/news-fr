import { traduire, arreter } from "./news.mjs";
const T = { patch: `# ► 12.21.2026: Hotfixing 5.0 LIVE - DGS Only 13478997
The DGS hotfix is currently beginning to canary out to select shards for testing. If it validates overnight we will begin rolling it out to more shards.
- PU - Multiple Locations - Hangars / ATC / Instanced Interiors - Player in queue isn't granted hangar when the current hangar is torn down and its doors close; queue gets stuck until another player joins
- PU - Starchitect - Some turrets do not wake up to aim and fire
- PU - Nyx - Nyx 1 - Starchitect Missions - Red Wind Linehaul - When travelling to the pickup location, contracted cargo is not present`,
news: `# [Alpha 5.0 Launch Today](https://a.b/en/x)
Given the scale of the tech and changes in 5.0, we're taking a slightly different approach to this release. We'll use the weekend and Monday to monitor the build in the live environment and iron out any issues. In the meantime, feel free to jump in, check out what's new, and put these systems through their paces!`,
leak: `## Datamine | Origin M60
- **Role:** Light Fighter
- **Hull HP (all parts):** 1,300
- **Weapons:**
  - 4x S2 Omnisky VI cannons
- "Verified Bounty: [TARGET] | Very High Risk Target" now awards the ORC-mkV Arms Red blueprint`,
vente: `## [Patch Sale | Alpha 5.0: New Horizons](https://a.b/en/x)
### New flyables:
- [Greycat MFC](https://a.b/en/1) | $45 WB - $50 Credit
### Warbond CCUs:
- Origin 400i - $20`,
guide: `Welcome to another edition of Traveler's Guide to the Galaxy. These dispatches aim to provide early insights into the lore and design shaping new locations coming to the Star Citizen universe. This time, we explore Nyx I, a newly terraformed planet where diverse environments meet new sights and new opportunities.` };
await traduire("Hello pilots"); let tot = 0;
for (const [n, t] of Object.entries(T)) { const d = Date.now(); const f = await traduire(t); tot += Date.now() - d; console.log(`=== ${n} ${((Date.now() - d) / 1000).toFixed(0)} s\n` + f.replace(/^#/gm, "|#")); }
console.log("=== TOTAL " + (tot / 1000).toFixed(0) + " s"); arreter();
