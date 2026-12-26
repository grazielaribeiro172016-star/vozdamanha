// Voz da Manhã — listar rascunhos de histórias recebidos pelo link público.
// Só com a senha da admin, no servidor. Rascunho nunca é público.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok:false, erro:"Método não permitido." });
  const senha = process.env.ADMIN_SENHA;
  if (!senha) return res.status(503).json({ ok:false, erro:"Falta a variável ADMIN_SENHA na Vercel." });
  if (!req.body || req.body.senha !== senha) return res.status(401).json({ ok:false, erro:"Senha errada. Confira a senha do admin e tente de novo." });
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return res.status(503).json({ ok:false, erro:"Falta SUPABASE_SERVICE_ROLE_KEY na Vercel. Sem ela, não dá para ler os rascunhos." });
  try {
    const q = "?or=(" + ["rascunho-historia-*","rascunho-colunista-*","rascunho-resposta-*","rascunho-seguir-*"].map(p=>"slug.like."+encodeURIComponent(p)).join(",") + ")&select=slug,titulo,resumo,corpo&order=slug.desc&limit=50";
    const r = await fetch(url.replace(/\/$/,"") + "/rest/v1/editions" + q, { headers:{ apikey:chave, Authorization:"Bearer "+chave } });
    const d = await r.json().catch(()=>[]);
    if (!r.ok) return res.status(502).json({ ok:false, erro:"O banco de dados recusou a leitura dos rascunhos. Tente de novo em alguns minutos." });
    return res.status(200).json({ ok:true, rascunhos:d });
  } catch(e){ return res.status(502).json({ ok:false, erro:"Falha de rede ao ler os rascunhos." }); }
}
