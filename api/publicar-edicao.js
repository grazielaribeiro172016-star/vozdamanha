// Voz da Manhã — publicar edição no site (Supabase editions), protegido por senha
// Variáveis na Vercel: ADMIN_SENHA, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (ou SUPABASE_ANON_KEY)
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok:false, erro:"Método não permitido" });
  const senha = process.env.ADMIN_SENHA;
  if (!senha) return res.status(503).json({ ok:false, erro:"Falta a variável ADMIN_SENHA na Vercel" });
  const { senha: enviada, manchete, resumo, html } = req.body || {};
  if (!enviada || enviada !== senha) return res.status(401).json({ ok:false, erro:"Senha errada" });
  if (!manchete || !html) return res.status(400).json({ ok:false, erro:"Falta manchete ou conteúdo" });
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !chave) return res.status(503).json({ ok:false, erro:"Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY na Vercel" });
  const slugBase = manchete.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60);
  const hoje = new Date().toISOString().slice(0,10);
  const slug = hoje + "-" + slugBase;
  try {
    const r = await fetch(url.replace(/\/$/,"") + "/rest/v1/editions?on_conflict=slug", {
      method:"POST",
      headers:{ apikey:chave, Authorization:"Bearer "+chave, "Content-Type":"application/json", Prefer:"resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ slug, titulo:manchete, resumo:resumo||"", corpo:html, plano_minimo:"gratis", published_at:new Date().toISOString() })
    });
    const d = await r.json().catch(()=>({}));
    if (!r.ok) return res.status(502).json({ ok:false, erro:"Supabase recusou publicar", detalhe:(d.message||d.hint||r.status)+"" });
    return res.status(200).json({ ok:true, slug, link:"/edicao.html?e="+slug, aviso:"Edição publicada no site." });
  } catch(e){ return res.status(502).json({ ok:false, erro:"Falha de rede ao falar com o Supabase" }); }
}
