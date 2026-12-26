// Voz da Manhã — listar/ler edições publicadas
function dataDoSlug(slug){
  const m=String(slug||"").match(/^(?:(?:jornal|midia|cuidado|historia)-)?(\d{4})-(\d{2})-(\d{2})(?:$|-)/);
  if(!m) return "";
  const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],12));
  const valida=d.getUTCFullYear()===+m[1]&&d.getUTCMonth()===+m[2]-1&&d.getUTCDate()===+m[3];
  return valida ? m[1]+"-"+m[2]+"-"+m[3] : "";
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control","no-store, max-age=0");
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return res.status(503).json({ ok:false, erro:"Faltam variáveis do Supabase na Vercel" });
  const slug = (req.query && req.query.e) || "";
  const tipo = (req.query && req.query.tipo) || "";
  const prefixos = { jornal:"jornal-", historia:"historia-", cuidado:"cuidado-", fique:"cuidado-", alerta:"cuidado-", midia:"midia-", resposta:"resposta-", colunista:"colunista-" };
  const q = slug ? "?slug=eq."+encodeURIComponent(slug)+"&select=slug,titulo,resumo,corpo,published_at"
        : prefixos[tipo] ? "?slug=like."+encodeURIComponent(prefixos[tipo]+"*")+"&select=slug,titulo,resumo,corpo,published_at&order=published_at.desc&limit=200"
                 : "?select=slug,titulo,resumo,published_at&order=published_at.desc&limit=200";
  try {
    const r = await fetch(url.replace(/\/$/,"") + "/rest/v1/editions" + q,
      { headers:{ apikey:chave, Authorization:"Bearer "+chave } });
    const d = await r.json().catch(()=>[]);
    if (!r.ok) return res.status(502).json({ ok:false, erro:"Supabase recusou a leitura" });
    const edicoes=Array.isArray(d)?d.slice().sort((a,b)=>{
      const da=dataDoSlug(a&&a.slug),db=dataDoSlug(b&&b.slug);
      if(da!==db)return db.localeCompare(da);
      return String((b&&b.published_at)||"").localeCompare(String((a&&a.published_at)||""));
    }):d;
    return res.status(200).json({ ok:true, edicoes });
  } catch(e){ return res.status(502).json({ ok:false, erro:"Falha de rede" }); }
}
