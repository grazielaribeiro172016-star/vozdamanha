// Voz da Manhã — receber história do link público como RASCUNHO não publicado.
// Grava em editions com published_at nulo e slug rascunho-historia-... (invisível ao público).
function limpo(t, max) { return String(t || "").trim().slice(0, max); }
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok:false, erro:"Método não permitido." });
  const b = req.body || {};
  if (b.site) return res.status(200).json({ ok:true }); // robô: finge sucesso, não grava
  const escreva = b.tipo === "escreva";
  const nome = limpo(b.nome, 120), cidade = limpo(b.cidade, 80), contato = limpo(b.contato, 120), bio = limpo(b.bio, 4000);
  if (!nome || !cidade || !contato || !bio) return res.status(400).json({ ok:false, erro: escreva ? "Falta preencher nome, cidade, contato e sua resposta do teste. Confira o Passo 1 e o Passo 2." : "Falta preencher nome, cidade, contato e biografia curta. Confira o Passo 1 e o Passo 2." });
  if (b.autorizo !== true) return res.status(400).json({ ok:false, erro:"Falta marcar a autorização. Sem ela, a gente não recebe nem publica nada." });
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return res.status(503).json({ ok:false, erro:"O envio está temporariamente indisponível. Mande sua história pelo WhatsApp de quem te convidou." });
  const slugBase = nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40) || "historia";
  const slug = "rascunho-historia-" + slugBase + "-" + Date.now().toString(36);
  const corpo = [
    escreva ? "RASCUNHO ESCREVA COM A GENTE — NÃO PUBLICADO" : "RASCUNHO RECEBIDO PELO LINK PÚBLICO — NÃO PUBLICADO",
    "Nome: " + nome, "Cidade: " + cidade, "Contato (não publicar): " + contato, "",
    escreva ? "Resposta do teste (resumo sem palavra difícil):" : "Biografia curta:", bio, "",
    escreva ? "Quem é e o que viveu:" : "Maior virada da vida:", limpo(b.virada, 3000) || "(em branco)", "",
    escreva ? "Assunto que sabe explicar:" : "O que aprendeu:", limpo(b.aprendeu, 3000) || "(em branco)", "",
    escreva ? "Conselho (não usado neste formulário):" : "Conselho para quem acha que passou da idade:", limpo(b.conselho, 3000) || "(em branco)", "",
    "Frase nas próprias palavras:", limpo(b.frase, 500) || "(em branco)", "",
    "Fotos:", limpo(b.fotos, 1000) || "(não informado — pedir no WhatsApp)", "",
    "Autorização: sim, marcada no formulário em " + new Date().toISOString() + ", para publicar nome, cidade, história e fotos depois de revisado pela edição e aprovado pela pessoa."
  ].join("\n");
  try {
    const r = await fetch(url.replace(/\/$/,"") + "/rest/v1/editions", {
      method:"POST",
      headers:{ apikey:chave, Authorization:"Bearer "+chave, "Content-Type":"application/json", Prefer:"return=minimal" },
      body: JSON.stringify({ slug, titulo:(escreva ? "Rascunho Escreva com a gente — " : "Rascunho de história — ") + nome, resumo:cidade, corpo, plano_minimo:"gratis", published_at:null })
    });
    if (!r.ok) return res.status(502).json({ ok:false, erro:"Não conseguimos guardar sua história agora. Tente de novo em alguns minutos, ou mande pelo WhatsApp de quem te convidou." });
    // Aviso para a edição: história nova recebida (não bloqueia o envio se falhar)
    try {
      if (process.env.BREVO_API_KEY) {
        const destino = process.env.AVISO_HISTORIA_EMAIL || "oi@ptcego.com.br";
        await fetch("https://api.brevo.com/v3/smtp/email", {
          method:"POST",
          headers:{ "api-key":process.env.BREVO_API_KEY, "Content-Type":"application/json", Accept:"application/json" },
          body: JSON.stringify({
            sender:{ name:"Voz da Manhã", email:"grazielaribeiro172016@gmail.com" },
            to:[{ email:destino }],
            subject:(escreva ? "Resposta nova no Escreva com a gente: " : "História nova recebida no Voz da Manhã: ") + nome,
            textContent:(escreva ? "Chegou uma resposta pelo Escreva com a gente.\n\nNome: " : "Chegou uma história pelo link Conte sua história.\n\nNome: ") + nome + "\nCidade: " + cidade + "\nContato: " + contato + "\n\nEla caiu como rascunho não publicado. Para ver: vozdamanha.com.br/admin, destino 3 Histórias, botão Ver histórias recebidas. Nada sai sem revisão e aprovação da pessoa."
          })
        });
      }
    } catch(e) {}
    return res.status(200).json({ ok:true, aviso: escreva ? "Recebemos sua resposta. A edição revisa e mostra antes de publicar." : "Recebemos sua história. A edição revisa e mostra antes de publicar." });
  } catch(e){ return res.status(502).json({ ok:false, erro:"Falha de rede ao enviar. Tente de novo, ou mande pelo WhatsApp de quem te convidou." }); }
}
