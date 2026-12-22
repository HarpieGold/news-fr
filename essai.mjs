import { traduire, arreter } from "./news.mjs";
console.log("===\n" + (await traduire(`## [Patch Sale | Alpha 5.0: New Horizons](https://a.b/en/x)
### New flyables:
- [Greycat MFC](https://a.b/en/1) | $45 WB - $50 Credit
- [Anvil HM6 Auxilia](https://a.b/en/2) | $90 WB - $100 Credit

### Warbond CCUs:
- Crusader C1 Spirit - $10
- Origin 400i - $20`)).replace(/^#/gm, "|#"));
arreter();
