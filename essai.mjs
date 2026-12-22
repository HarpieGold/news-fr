import { spawn } from "node:child_process";
const s = spawn(process.env.LLAMA, ["-m", process.env.MODELE, "-c", "8192", "-np", "1", "-t", "4", "--port", "8098", "--no-webui"], { stdio: "ignore" });
for (let i = 0; i < 120; i++) { try { if ((await fetch("http://127.0.0.1:8098/health")).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }
const U = "https://robertsspaceindustries.com/en/comm-link/transmission/20987-Luminalia-2956";
const suite = `\n### Daily Reward:\n**'Luminalia' Dashbot Emote**\n\nRead the [full notes](L2) or visit L3 before Friday.`;
const V = { brut: `# [Luminalia 2956 Calendar - Day 13](${U})` + suite.replace("L2", U + "/a").replace("L3", U + "/b"),
 diese: "# [Luminalia 2956 Calendar - Day 13](#1)" + suite.replace("L2", "#2").replace("L3", "[#3]"),
 court: "# [Luminalia 2956 Calendar - Day 13](https://u1.io)" + suite.replace("L2", "https://u2.io").replace("L3", "https://u3.io"),
 balise: "# <a1>Luminalia 2956 Calendar - Day 13</a1>" + suite.replace("[full notes](L2)", "<a2>full notes</a2>").replace("L3", "<u3/>") };
for (const [n, t] of Object.entries(V)) for (const temperature of [0.1, 0.4]) {
  const r = await (await fetch("http://127.0.0.1:8098/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ temperature, max_tokens: 600, messages: [{ role: "user", content: `Reference the following translations:\nLuminalia translates to Luminalia\nDashbot translates to Dashbot\nemote translates to emote\n\nTranslate the following text into French. Note that you must **ONLY output the translated result without any additional explanation**:\n\n${t}` }] }) })).json();
  console.log(`=== ${n} ${temperature}\n` + r.choices[0].message.content.replace(/^#/gm, "|#"));
}
s.kill();
