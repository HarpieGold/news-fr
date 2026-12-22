const h = { headers: { Authorization: "Bearer " + process.env.GH } };
for (const p of ["releases/latest", "releases?per_page=4"]) { const r = await (await fetch("https://api.github.com/repos/ggml-org/llama.cpp/" + p, h)).json();
for (const x of [r].flat()) { console.log("##", x.tag_name, x.published_at, (x.assets || []).length); for (const a of (x.assets || []).filter((a) => /cpu|x64|linux/i.test(a.name)).slice(0, 14)) console.log("  ", a.name, (a.size / 1e6).toFixed(0), a.digest); } }
const c = await fetch("https://huggingface.co/tencent/Hy-MT3-7B-GGUF/raw/main/README.md"); console.log("## README\n" + (await c.text()).slice(0, 9000));
