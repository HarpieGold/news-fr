import { traduire, arreter } from "./news.mjs";
for (const t of [`# ► 12.21.2026: Hotfixing 5.0 LIVE - DGS Only 13478997
The DGS hotfix is currently beginning to canary out to select shards for testing. If it validates overnight we will begin rolling it out to more shards.
- PU - Starchitect - Some turrets do not wake up to aim and fire

We are anticipating potential client-side hotfixes as well as further server hotfixes later this week`]) console.log("===\n" + (await traduire(t)));
arreter();
