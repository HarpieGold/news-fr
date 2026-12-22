import { spawn } from "node:child_process"; import { traduireLocal } from "./news.mjs"; import { stop } from "./mt/mt.mjs";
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
const LEX = [["ship","vaisseau"],["Light Fighter","Chasseur léger"],["Role","Rôle"],["Coolers","Refroidisseurs"],["Quantum Drive","Quantum Drive"],["Hull HP","PV de coque"],["blueprint","plan"],["bounty","prime"],["turrets","tourelles"],["Freight Elevator","Ascenseur de fret"],["contracted cargo","cargaison sous contrat"],["shards","shards"],["hotfix","hotfix"],["PU","PU"],["LIVE","LIVE"],["Starchitect","Starchitect"],["Squadron 42","Squadron 42"],["plushie","peluche"]];
const [nom, fichier] = process.argv.slice(2);
const srv = spawn(process.env.LLAMA, ["-m", fichier, "-c", "8192", "-t", "4", "--port", "8099", "--no-webui"], { stdio: ["ignore", "ignore", "pipe"] });
let err = ""; srv.stderr.on("data", (d) => { err = (err + d).slice(-3000); });
const d0 = Date.now(); let pret = false;
for (let i = 0; i < 180 && srv.exitCode === null; i++) { try { if ((await fetch("http://127.0.0.1:8099/health")).ok) { pret = true; break; } } catch {} await new Promise((r) => setTimeout(r, 1000)); }
if (!pret) { console.log("NE DEMARRE PAS\n" + err); process.exit(1); }
console.log(`##### ${nom} : charge en ${((Date.now() - d0) / 1000).toFixed(0)} s`);
const p = (u, b) => fetch("http://127.0.0.1:8099" + u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(600000) }).then((r) => r.json());
for (const [t, en] of T) {
  const d = Date.now(); let fr, n;
  if (nom === "hy") {
    const l = LEX.filter(([a]) => en.toLowerCase().includes(a.toLowerCase()));
    const r = await p("/v1/chat/completions", { temperature: 0.1, max_tokens: 3000, messages: [{ role: "user", content: `Reference the following translations:\n${l.map(([a, b]) => `${a} translates to ${b}`).join("\n")}\n\nTranslate the following text into French. Note that you must **ONLY output the translated result without any additional explanation**:\n\n${en}` }] });
    fr = r.choices?.[0]?.message?.content ?? JSON.stringify(r); n = r.usage?.completion_tokens;
  } else {
    const r = await p("/completion", { temperature: 0.1, n_predict: 3000, stop: ["<end_of_turn>"], prompt: `<start_of_turn>user\nYou are a professional English (en) to French (fr) translator. Your goal is to accurately convey the meaning and nuances of the original English text while adhering to French grammar, vocabulary, and cultural sensitivities.\nProduce only the French translation, without any additional explanations or commentary. Please translate the following English text into French:\n\n\n${en}<end_of_turn>\n<start_of_turn>model\n` });
    fr = r.content ?? JSON.stringify(r); n = r.tokens_predicted;
  }
  const s = (Date.now() - d) / 1000; console.log(`=== ${nom} / ${t} : ${s.toFixed(0)} s, ${(n / s).toFixed(1)} mots-jetons/s\n${fr}`);
}
if (nom === "gemma") for (const [t, en] of T) console.log(`=== ancien / ${t}\n${await traduireLocal(en)}`);
srv.kill(); stop();
