import { traduire, arreter } from "./news.mjs";
const U = "https://robertsspaceindustries.com/en/comm-link/transmission/20987-Luminalia-2956";
for (const t of [`# [Luminalia 2956 Calendar - Day 13](${U})\n### Daily Reward:\n**'Luminalia' Dashbot Emote**`, `# [Luminalia 2956 Calendar - Day 13](<${U}>)\n\n### Daily Reward:\n**'Luminalia' Dashbot**`, `# [**Luminalia 2956 Calendar - Day 13**](${U})\n### **Daily Reward:**\n**Squadron 42 "Pico the Penguin" Plushie**`]) console.log("===\n" + (await traduire(t)));
arreter();
