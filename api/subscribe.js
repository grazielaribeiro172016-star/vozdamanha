// Vercel Function — chaves secretas ficam nas Environment Variables da Vercel.
// Nunca coloque SENDER_API_KEY ou BREVO_API_KEY no HTML nem no GitHub.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });
  const { email, nome } = req.body || {};
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'E-mail inválido' });
  }
  if (!process.env.SENDER_API_KEY && !process.env.BREVO_API_KEY) {
    return res.status(503).json({ error: 'Cadastro ainda não ligado' });
  }
  const results = {};
  try {
    // Sender: POST https://api.sender.net/v2/subscribers
    if (process.env.SENDER_API_KEY) {
      const r = await fetch('https://api.sender.net/v2/subscribers', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + process.env.SENDER_API_KEY,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({ email, firstname: nome || undefined, groups: process.env.SENDER_GROUP_ID ? [process.env.SENDER_GROUP_ID] : undefined, trigger_automation: true })
      });
      results.sender = r.status;
    }
    // Brevo: POST https://api.brevo.com/v3/contacts
    if (process.env.BREVO_API_KEY) {
      const body = { email, updateEnabled: true };
      if (process.env.BREVO_LIST_ID) body.listIds = [Number(process.env.BREVO_LIST_ID)];
      if (nome) body.attributes = { FIRSTNAME: nome };
      const r = await fetch('https://api.brevo.com/v3/contacts', {
        method: 'POST',
        headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body)
      });
      results.brevo = r.status;
    }
  } catch (e) {
    return res.status(502).json({ error: 'Não consegui cadastrar agora', results });
  }
  const failed = Object.values(results).some(function (status) { return status < 200 || status >= 300; });
  if (failed) {
    return res.status(502).json({ error: 'Não consegui cadastrar agora', results });
  }

  // Boas-vindas automático pelo Brevo (transacional). Se falhar, o cadastro continua válido.
  if (process.env.BREVO_API_KEY) {
    try {
      const w = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          sender: { name: 'Voz da Manhã', email: 'grazielaribeiro172016@gmail.com' },
          replyTo: { name: 'Voz da Manhã', email: 'grazielaribeiro172016@gmail.com' },
          to: [{ email, name: nome || undefined }],
          subject: 'Bem-vindo ao Voz da Manhã ☀️',
          htmlContent: `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#fdf3e7;font-family:Georgia,serif;color:#1d1a16">
          <div style="max-width:640px;margin:0 auto;padding:0 0 34px">
            <div style="background:#12264a;padding:26px 22px;border-radius:0 0 16px 16px">
              <p style="font-family:Arial,sans-serif;font-size:13px;letter-spacing:3px;margin:0;color:#f5b26b">VOZ DA MANHÃ</p>
              <p style="font-size:16px;margin:8px 0 0;color:#eef3fa">A notícia resumida, com letra grande e botão de ouvir.</p>
            </div>
            <div style="padding:28px 22px 0">
              <h1 style="font-size:30px;line-height:1.25;margin:0 0 16px;color:#12264a">Que bom ter você aqui.</h1>
              <p style="font-size:19px;line-height:1.65">Você entrou na lista de teste do <strong>Voz da Manhã</strong>: a notícia da manhã, resumida, em letra grande — e com botão para <strong>ouvir</strong> em vez de ler, se preferir.</p>
              <p style="font-size:19px;line-height:1.65">Nesta fase de teste, a edição chega pela manhã de <strong>segunda, quarta e quinta</strong>. Sem anúncio, sem pressa e sem cobrança.</p>
              <p style="font-size:19px;line-height:1.65">Enquanto a primeira edição não chega, conheça a página e teste o botão Ouvir: <a href="https://vozdamanha.com.br" style="color:#c75b0a">vozdamanha.com.br</a></p>
              <p style="font-size:19px;line-height:1.65">E me conta uma coisa: <strong>o que você mais quer ouvir de manhã?</strong> Responda este e-mail com <strong>uma palavra só</strong>: Brasil, saúde, dinheiro ou esporte. Quem lê aqui é gente de verdade.</p>
              <p style="font-size:19px;line-height:1.65">Até a próxima manhã,<br><strong>Equipe Voz da Manhã</strong></p>
              <p style="font-size:15px;color:#6b6257;line-height:1.6">Se não foi você que se cadastrou, é só ignorar este e-mail. Sem problema nenhum.</p>
            </div>
          </div></body></html>`
        })
      });
      results.boasVindas = w.status;
    } catch (e) { results.boasVindas = 'falhou'; }
  }
  return res.status(200).json({ ok: true, results });
}
