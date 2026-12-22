const j = async (u) => { const r = await fetch(u); return r.ok ? r.json() : { erreur: r.status }; };
for (const q of ["Hy-MT3 GGUF", "Hy-MT3-7B", "translategemma 4b GGUF", "translategemma 12b GGUF"]) {
  const l = await j("https://huggingface.co/api/models?limit=12&sort=downloads&direction=-1&search=" + encodeURIComponent(q));
  console.log("## " + q); for (const m of Array.isArray(l) ? l : []) console.log("  ", m.id, m.downloads, (m.tags || []).filter((t) => /license|base_model/.test(t)).slice(0, 3).join(" "));
}
const seen = new Set();
for (const q of ["Hy-MT3 GGUF", "translategemma 4b GGUF"]) for (const m of (await j("https://huggingface.co/api/models?limit=4&sort=downloads&direction=-1&search=" + encodeURIComponent(q))) || []) {
  if (seen.has(m.id)) continue; seen.add(m.id);
  const d = await j(`https://huggingface.co/api/models/${m.id}?blobs=true`);
  console.log("## fichiers", m.id, "gated=" + d.gated); for (const f of d.siblings || []) if (/gguf$/i.test(f.rfilename)) console.log("  ", f.rfilename, (f.size / 1e9).toFixed(2) + " Go", f.lfs?.sha256);
}
const rel = await j("https://api.github.com/repos/ggml-org/llama.cpp/releases/latest");
console.log("## llama.cpp", rel.tag_name); for (const a of rel.assets || []) if (/ubuntu/.test(a.name)) console.log("  ", a.name, (a.size / 1e6).toFixed(0) + " Mo", a.digest);
