// Voz da Manhã — envio da edição pelo Brevo (protegido por senha do admin)
// Variáveis na Vercel: ADMIN_SENHA, BREVO_API_KEY, BREVO_LIST_ID
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, erro: "Método não permitido" });
  const senha = process.env.ADMIN_SENHA;
  if (!senha) return res.status(503).json({ ok: false, erro: "Falta a variável ADMIN_SENHA na Vercel" });
  const { senha: enviada, assunto, html, teste } = req.body || {};
  if (!enviada || enviada !== senha) return res.status(401).json({ ok: false, erro: "Senha errada" });
  if (!assunto || !html) return res.status(400).json({ ok: false, erro: "Falta assunto ou conteúdo" });
  const apiKey = process.env.BREVO_API_KEY;
  const listId = Number(process.env.BREVO_LIST_ID || 5);
  if (!apiKey) return res.status(503).json({ ok: false, erro: "Falta a variável BREVO_API_KEY na Vercel" });
  const headers = { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" };
  try {
    const criar = await fetch("https://api.brevo.com/v3/emailCampaigns", {
      method: "POST", headers,
      body: JSON.stringify({
        name: "Voz da Manhã — " + assunto,
        subject: assunto,
        sender: { name: "Voz da Manhã", email: "grazielaribeiro172016@gmail.com" },
        replyTo: "grazielaribeiro172016@gmail.com",
        type: "classic",
        htmlContent: html,
        recipients: { listIds: [listId] },
      }),
    });
    const dados = await criar.json().catch(() => ({}));
    if (!criar.ok || !dados.id) return res.status(502).json({ ok: false, erro: "Brevo recusou criar a campanha", detalhe: dados.message || criar.status });
    if (teste) return res.status(200).json({ ok: true, campanha: dados.id, aviso: "Campanha criada no Brevo, ainda não enviada. Confira lá antes de enviar." });
    const enviar = await fetch(`https://api.brevo.com/v3/emailCampaigns/${dados.id}/sendNow`, { method: "POST", headers });
    if (!enviar.ok) return res.status(502).json({ ok: false, erro: "Campanha criada, mas o envio falhou. Envie pelo painel do Brevo.", campanha: dados.id });
    return res.status(200).json({ ok: true, campanha: dados.id, aviso: "Edição enviada para a lista do Voz da Manhã." });
  } catch (e) {
    return res.status(502).json({ ok: false, erro: "Falha de rede ao falar com o Brevo" });
  }
}
