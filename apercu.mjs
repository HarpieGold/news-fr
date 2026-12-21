// Publie un message de test par salon, par le meme chemin qu'une vraie annonce.
import { publier } from "./news.mjs";
import { stop } from "./mt/mt.mjs";

const image = `https://raw.githubusercontent.com/${process.env.GITHUB_REPOSITORY}/main/apercu/2.jpg`;
const TESTS = [
  ["news", "TEST #sc-news", `# This is a test: news channel
A new ship is now available in the Pledge Store. This message can be deleted.`, true],
  ["patch", "TEST #patch-news", `# This is a test: patch channel
**Known Issues:** Players may be unable to claim ships at New Babbage
- Fixed an issue where the Drake Cutlass Black would lose its Quantum Drive`, false],
  ["leaks", "TEST #star-citizen-leaks", `# This is a test: leaks channel
- **Role:** Light fighter
- **Crew:** 1
- **Weapons:** 4 size 2 cannons`, false],
];
const env = { ...process.env };
for (const k of ["SALON_NEWS", "SALON_PATCH", "SALON_LEAKS"]) env[k] = env[k]?.trim();
if (new Set([env.SALON_NEWS, env.SALON_PATCH, env.SALON_LEAKS]).size < 3) console.log("Attention : plusieurs secrets designent le meme salon, ou il en manque un");
let n = 0;
for (const [nom, username, content, avecImage] of TESTS) {
  const id = String((BigInt(Date.now() - 1420070400000) << 22n) + BigInt(n++));
  try {
    await publier(env, { id, type: 0, content, author: { username }, attachments: avecImage ? [{ content_type: "image/jpeg", url: image }] : [] });
    console.log(`Test ${nom} : publie`);
  } catch (e) { console.log(`Test ${nom} : ERREUR - ${e.message}`); process.exitCode = 1; }
}
stop();
