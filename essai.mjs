import { traduire, arreter } from "./news.mjs";
const U = "https://robertsspaceindustries.com/en/comm-link/transmission/20987-Luminalia-2956";
console.log("===\n" + (await traduire(`# [Luminalia 2956 Calendar - Day 13](${U})\n### Daily Reward:\n**'Luminalia' Dashbot Emote**\nRead ${U}/a, now.`)).replace(/^#/gm, "|#"));
arreter();
