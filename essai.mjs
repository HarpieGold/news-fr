import { traduire, arreter } from "./news.mjs";
const T = [["patch", `# ► 21/12/2026: 5.0 LIVE Hotfixes - DGS Only 13478997
The DGS hotfix is currently beginning to canary out to select shards for testing. If it validates overnight we will begin rolling it out to more shards.
- PU - Multiple Locations - Hangars / ATC / Instanced Interiors - Player in queue isn't granted hangar when the current hangar is torn down and its doors close; queue gets stuck until another player joins
- PU - Starchitect - Some turrets do not wake up to aim and fire
- PU - Nyx - Nyx 1 - Starchitect Missions - Red Wind Linehaul - When travelling to the pickup location, contracted cargo is not present
- PU - Mission Feature / Freight Elevator - Freight elevators do not accept contracted cargo if there are multiple active contracts for the same destination

Read the [full notes](https://robertsspaceindustries.com/patch-notes?a=1&b=2)`],
["news", `# [Alpha 5.0 Launch Today](https://robertsspaceindustries.com/x)
Given the scale of the tech and changes in 5.0, we're taking a slightly different approach to this release. We'll use the weekend and Monday to monitor the build in the live environment and iron out any issues. In the meantime, feel free to jump in, check out what's new, and put these systems through their paces!
**Daily reward:** Squadron 42 "Pico the Penguin" plushie`],
["leak", `## Datamine | Origin M60
- **Role:** Light Fighter
- **Hull HP (all parts):** 1,300
- **Components:**
  - **Coolers:** 2xS1 ZeroRush
  - **Quantum Drive:** 1xS1 FoxFire
- **Weapons:**
  - 4x S2 Omnisky VI cannons
- "Verified Bounty: [TARGET] | Very High Risk Target" now awards the ORC-mkV Arms Red blueprint`]];
for (const [t, en] of T) { const d = Date.now(); const fr = await traduire(en); console.log(`=== ${t} : ${((Date.now() - d) / 1000).toFixed(0)} s\n${fr}`); }
arreter();
