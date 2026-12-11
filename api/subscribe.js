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
  return res.status(200).json({ ok: true, results });
}
