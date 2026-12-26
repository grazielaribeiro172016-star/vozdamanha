// Voz da Manhã — participação pública como RASCUNHO moderado, nunca público automático.
// Tipos: colunista (quero ser colunista), resposta (pergunta do dia), seguir (coluna/tema por e-mail).
// Grava em editions com published_at nulo e slug rascunho-<tipo>-..., igual ao conte-sua-historia.
// A equipe lê na admin (Ver recebidos), revisa, mostra para a pessoa aprovar e só então publica.
const TEMAS = [
  "Dinheiro da família", "Saúde sem medo", "Fé e vida prática",
  "Trabalho e negócio pequeno", "Cidade e bairro", "Educação dos filhos",
  "Agro e interior", "Tecnologia sem complicar", "Pergunta do dia"
];
function limpo(t, max) { return String(t || "").trim().slice(0, max); }
function emailOk(e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(e || "")); }
// Freio antiabuso simples, por instância: no máximo 5 envios por hora por IP+e-mail.
const envios = new Map();
function abusou(chave) {
  const agora = Date.now(), janela = 60 * 60 * 1000;
  const lista = (envios.get(chave) || []).filter(t => agora - t < janela);
  if (lista.length >= 5) { envios.set(chave, lista); return true; }
  lista.push(agora); envios.set(chave, lista); return false;
}
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, erro: "Método não permitido." });
  const b = req.body || {};
  if (b.site) return res.status(200).json({ ok: true }); // robô: finge sucesso, não grava
  const tipo = ["colunista", "resposta", "seguir"].includes(b.tipo) ? b.tipo : "";
  if (!tipo) return res.status(400).json({ ok: false, erro: "Tipo de participação desconhecido." });
  const nome = limpo(b.nome, 120), cidade = limpo(b.cidade, 80),
    contato = limpo(b.contato, 160), tema = limpo(b.tema, 80),
    texto = limpo(b.texto, 4000), pergunta = limpo(b.pergunta, 500);
  if (b.autorizo !== true) return res.status(400).json({ ok: false, erro: "Falta marcar a autorização. Sem ela, a gente não recebe nem publica nada." });
  if (tipo === "colunista" && (!nome || !cidade || !contato || !tema || !texto))
    return res.status(400).json({ ok: false, erro: "Falta preencher nome, cidade, contato, coluna e o que você vive ou escreve." });
  if (tipo === "resposta" && (!nome || !cidade || !texto))
    return res.status(400).json({ ok: false, erro: "Falta preencher nome, cidade e sua resposta." });
  if (tipo === "seguir" && (!emailOk(contato) || !TEMAS.includes(tema)))
    return res.status(400).json({ ok: false, erro: "Confira o e-mail e escolha uma coluna para seguir." });
  const ip = String((req.headers && (req.headers["x-forwarded-for"] || req.headers["x-real-ip"])) || "").split(",")[0].trim();
  if (abusou(ip + "|" + contato.toLowerCase()))
    return res.status(429).json({ ok: false, erro: "Muitos envios seguidos deste aparelho. Espere um pouco e tente de novo." });
  const url = process.env.SUPABASE_URL, chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) return res.status(503).json({ ok: false, erro: "O envio está temporariamente indisponível. Tente de novo em alguns minutos." });
  const base = (nome || contato).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || tipo;
  const slug = "rascunho-" + tipo + "-" + base + "-" + Date.now().toString(36);
  const rotulo = { colunista: "QUERO SER COLUNISTA", resposta: "RESPOSTA À PERGUNTA DO DIA", seguir: "SEGUIR COLUNA POR E-MAIL" }[tipo];
  const corpo = [
    "RASCUNHO " + rotulo + " — NÃO PUBLICADO",
    "Nome: " + (nome || "(não informado)"), "Cidade: " + (cidade || "(não informada)"),
    "Contato (não publicar): " + contato,
    tema ? "Coluna/tema: " + tema : "",
    pergunta ? "Pergunta respondida: " + pergunta : "", "",
    tipo === "colunista" ? "O que vive ou escreve:" : tipo === "resposta" ? "Resposta:" : "Interesse registrado para aviso da coluna.",
    texto || "(sem texto)", "",
    "Autorização: sim, marcada no formulário em " + new Date().toISOString() +
      (tipo === "seguir"
        ? ", para receber o jornal e o aviso desta coluna por e-mail. Cancelar quando quiser."
        : ", para a equipe responder e, se aprovado e mostrado antes, publicar nome, cidade e texto. Foto só depois, com autorização própria.")
  ].filter(l => l !== "").join("\n");
  try {
    const r = await fetch(url.replace(/\/$/, "") + "/rest/v1/editions", {
      method: "POST",
      headers: { apikey: chave, Authorization: "Bearer " + chave, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        slug,
        titulo: "Rascunho " + rotulo.toLowerCase() + " — " + (nome || contato),
        resumo: [cidade, tema].filter(Boolean).join(" · "),
        corpo, plano_minimo: "gratis", published_at: null
      })
    });
    if (!r.ok) return res.status(502).json({ ok: false, erro: "Não conseguimos guardar agora. Tente de novo em alguns minutos." });
    let lista = null;
    if (tipo === "seguir" && process.env.BREVO_API_KEY) {
      // Seguir de verdade no nível de hoje: entra na lista real do jornal;
      // o tema fica registrado no rascunho para a equipe avisar quando a coluna estrear.
      try {
        const body = { email: contato, updateEnabled: true };
        if (process.env.BREVO_LIST_ID) body.listIds = [Number(process.env.BREVO_LIST_ID)];
        if (nome) body.attributes = { FIRSTNAME: nome };
        const br = await fetch("https://api.brevo.com/v3/contacts", {
          method: "POST",
          headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(body)
        });
        lista = br.ok;
      } catch (e) { lista = false; }
    }
    try {
      if (process.env.BREVO_API_KEY) {
        const destino = process.env.AVISO_HISTORIA_EMAIL || "oi@ptcego.com.br";
        await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            sender: { name: "Voz da Manhã", email: "grazielaribeiro172016@gmail.com" },
            to: [{ email: destino }],
            subject: "Participação nova no Voz da Manhã (" + rotulo.toLowerCase() + "): " + (nome || contato),
            textContent: "Chegou pelo site: " + rotulo + ".\n\nNome: " + (nome || "-") + "\nCidade: " + (cidade || "-") +
              "\nContato: " + contato + (tema ? "\nColuna/tema: " + tema : "") +
              "\n\nCaiu como rascunho não publicado. Para ver: vozdamanha.com.br/admin, botão Ver recebidos. Nada sai sem revisão e aprovação da pessoa."
          })
        });
      }
    } catch (e) {}
    const aviso = tipo === "colunista"
      ? "Recebemos seu interesse. A equipe lê, conversa com você e mostra antes de publicar qualquer coisa. Nada aparece no site sozinho."
      : tipo === "resposta"
        ? "Recebemos sua resposta. Ela passa pela revisão da equipe antes de aparecer. Nada é publicado sozinho."
        : lista === false
          ? "Guardamos seu interesse nesta coluna. A entrada na lista de e-mail falhou agora; a equipe confere pelo registro guardado."
          : "Pronto: você segue esta coluna. Você entra na lista do jornal e a equipe avisa por e-mail quando a primeira resposta desta coluna sair. Cancele quando quiser.";
    return res.status(200).json({ ok: true, aviso });
  } catch (e) { return res.status(502).json({ ok: false, erro: "Falha de rede ao enviar. Tente de novo." }); }
}
