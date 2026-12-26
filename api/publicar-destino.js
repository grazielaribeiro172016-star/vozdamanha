// Voz da Manhã — publicar nos destinos certos: jornal, histórias, Fique atento e Tá na mídia.
// Cada destino grava no Supabase (editions) com um começo de endereço próprio:
// jornal-AAAA-MM-DD, historia-..., cuidado-AAAA-MM-DD-..., midia-AAAA-MM-DD-... Republicar atualiza, não duplica.
const DESTINOS = {
  jornal:   { link: "/noticias.html",   aviso: "Jornal do dia publicado na página de notícias." },
  historia: { link: "/historias.html",  aviso: "História publicada na página Quem se reinventou." },
  cuidado:  { link: "/seguranca.html",  aviso: "Alerta publicado no Fique atento, na página de Segurança." },
  midia:    { link: "/ta-na-midia.html", aviso: "Notícia publicada no Tá na mídia." },
  resposta: { link: "/pergunta-do-dia.html", aviso: "Resposta publicada na Pergunta do dia." },
  colunista:{ link: "/colunistas.html", aviso: "Colunista publicado na página de Colunistas." }
};
function slugificar(t) {
  return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}
function hojeSaoPaulo() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, erro: "Método não permitido." });
  const senha = process.env.ADMIN_SENHA;
  if (!senha) return res.status(503).json({ ok: false, erro: "Falta a variável ADMIN_SENHA na Vercel. Sem ela, a admin não publica nada." });
  const { senha: enviada, tipo, titulo, resumo, html, data } = req.body || {};
  if (!enviada || enviada !== senha) return res.status(401).json({ ok: false, erro: "Senha errada. Confira a senha do admin e tente de novo. Nada foi publicado." });
  if (!DESTINOS[tipo]) return res.status(400).json({ ok: false, erro: "Destino desconhecido. Use Jornal do dia, Histórias, Fique atento, Tá na mídia, Resposta ou Colunista." });
  if (!titulo || !html) return res.status(400).json({ ok: false, erro: "Falta título ou conteúdo. Confira a prévia antes de publicar." });
  if (String(html).length > 200000) return res.status(400).json({ ok: false, erro: "Conteúdo grande demais para publicar de uma vez. Divida em partes menores." });
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !chave) return res.status(503).json({ ok: false, erro: "Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY na Vercel. Sem elas, o site lê, mas não grava." });
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(data || "") ? data : hojeSaoPaulo();
  const slug = tipo === "jornal" ? "jornal-" + dia
             : tipo === "historia" ? "historia-" + slugificar(titulo)
             : tipo === "midia" ? "midia-" + dia + "-" + slugificar(titulo)
             : tipo === "resposta" ? "resposta-" + dia + "-" + slugificar(titulo)
             : tipo === "colunista" ? "colunista-" + slugificar(titulo)
             : "cuidado-" + dia + "-" + slugificar(titulo);
  const corpo = String(html).replace(/<script[\s\S]*?<\/script>/gi, "");
  try {
    const r = await fetch(url.replace(/\/$/, "") + "/rest/v1/editions?on_conflict=slug", {
      method: "POST",
      headers: { apikey: chave, Authorization: "Bearer " + chave, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ slug, titulo, resumo: resumo || "", corpo, plano_minimo: "gratis", published_at: new Date().toISOString() })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      const bruto = ((d.message || "") + " " + (d.hint || "")).toLowerCase();
      let motivo = "O banco de dados recusou publicar. Nada foi publicado. Tente de novo em alguns minutos.";
      if (bruto.includes("row-level security") || bruto.includes("violates row-level"))
        motivo = "Falta a chave de serviço do Supabase na Vercel (SUPABASE_SERVICE_ROLE_KEY), ou ela ainda não foi republicada. Sem ela, o site lê, mas não grava.";
      else if (bruto.includes("jwt") || bruto.includes("invalid api key") || bruto.includes("unauthorized"))
        motivo = "A chave do Supabase que está na Vercel não foi aceita. Confira se colou a chave service_role inteira, sem espaço no começo ou no fim.";
      return res.status(502).json({ ok: false, erro: motivo });
    }
    return res.status(200).json({ ok: true, slug, link: DESTINOS[tipo].link, aviso: DESTINOS[tipo].aviso + " Se publicar de novo o mesmo item, ele atualiza em vez de duplicar." });
  } catch (e) { return res.status(502).json({ ok: false, erro: "Falha de rede ao falar com o Supabase. Nada foi publicado. Tente de novo." }); }
}
