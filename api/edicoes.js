// Voz da Manhã — listar/ler edições publicadas
export default async function handler(req, res) {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return res.status(503).json({ ok:false, erro:"Faltam variáveis do Supabase na Vercel" });
  const slug = (req.query && req.query.e) || "";
  const tipo = (req.query && req.query.tipo) || "";
  const prefixos = { jornal:"jornal-", historia:"historia-", cuidado:"cuidado-", midia:"midia-" };
  const q = slug ? "?slug=eq."+encodeURIComponent(slug)+"&select=slug,titulo,resumo,corpo,published_at"
        : prefixos[tipo] ? "?slug=like."+encodeURIComponent(prefixos[tipo]+"*")+"&select=slug,titulo,resumo,corpo,published_at&order=published_at.desc&limit=60"
                 : "?select=slug,titulo,resumo,published_at&order=published_at.desc&limit=50";
  try {
    const r = await fetch(url.replace(/\/$/,"") + "/rest/v1/editions" + q,
      { headers:{ apikey:chave, Authorization:"Bearer "+chave } });
    const d = await r.json().catch(()=>[]);
    if (!r.ok) return res.status(502).json({ ok:false, erro:"Supabase recusou a leitura" });
    return res.status(200).json({ ok:true, edicoes:d });
  } catch(e){ return res.status(502).json({ ok:false, erro:"Falha de rede" }); }
}
