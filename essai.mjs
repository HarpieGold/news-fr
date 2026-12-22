import { traduire, traduireLocal } from "./news.mjs"; import { stop } from "./mt/mt.mjs";
const t = `# ► 21/12/2026: 5.0 LIVE Hotfixes - DGS Only 13478997
The DGS hotfix is currently beginning to canary out to select shards for testing. If it validates overnight we will begin rolling it out to more shards.
- PU - Multiple Locations - Hangars / ATC / Instanced Interiors - Player in queue isn't granted hangar when the current hangar is torn down and its doors close; queue gets stuck until another player joins
- PU - Starchitect - Some turrets do not wake up to aim and fire
- PU - Nyx - Nyx 1 - Starchitect Missions - Red Wind Linehaul - When travelling to the pickup location, contracted cargo is not present
- PU - Mission Feature / Freight Elevator - Freight elevators do not accept contracted cargo if there are multiple active contracts for the same destination

Read the [full notes](https://robertsspaceindustries.com/patch-notes?a=1&b=2)`;
for (const u of ["https://models.github.ai/catalog/models","https://models.github.ai/inference/models"]) { const c = await fetch(u, { headers: { Authorization: "Bearer " + process.env.JETON_IA } }); console.log("CATALOGUE", u, c.status, (await c.text()).slice(0, 300)); }
for (const u of ["https://models.github.ai/inference/chat/completions","https://models.inference.ai.azure.com/chat/completions"]) { const r = await fetch(u, { method: "POST", headers: { Authorization: "Bearer " + process.env.JETON_IA, "Content-Type": "application/json" }, body: JSON.stringify({ model: "openai/gpt-4.1", messages: [{ role: "user", content: "Say hi" }] }) }); console.log("BRUT", u, r.status, (await r.text()).slice(0, 300)); }
console.log("=== IA\n" + (await traduire(t)));
console.log("=== LOCAL\n" + (await traduireLocal(t)));
stop();
