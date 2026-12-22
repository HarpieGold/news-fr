const h = (id) => new Date(Number(BigInt(id) >> 22n) + 1420070400000);
const f = (d) => d.toLocaleString("fr-FR", { timeZone: "Europe/Paris" });
const r = await fetch(`https://discord.com/api/v10/channels/${process.env.S.trim()}/messages?limit=30`, { headers: { Authorization: "Bot " + process.env.T.trim(), "User-Agent": "DiscordBot (https://github.com, 1.0)" } });
if (!r.ok) { console.log("ERREUR", r.status); process.exit(1); }
for (const m of (await r.json()).reverse()) {
  const o = m.message_reference?.message_id;
  const n = m.webhook_id ? m.author.username.split("#").pop() : m.type === 12 ? "abonnement " + m.content.split("#").pop() : m.message_reference?.type === 1 ? "transfert manuel" : "message manuel";
  console.log(`=> ${n} | arrive ${f(h(m.id))}` + (o ? ` | original ${f(h(o))} | ecart ${((h(m.id) - h(o)) / 60000).toFixed(1)} min` : "") + (m.message_reference ? ` | serveur ${m.message_reference.guild_id} salon ${m.message_reference.channel_id}` : ""));
}
