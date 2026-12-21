/* Voz da Manhã — validação de segurança da admin.
   Alerta protetivo ("não passe senha") não é pedido de senha.
   Pedido real ("passe sua senha") continua bloqueado, mesmo se houver
   uma frase protetiva antes dele no mesmo texto. */
(function (global) {
  "use strict";

  function normalizar(texto) {
    return String(texto || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function negacaoProtetiva(antes) {
    // A negação precisa mandar no verbo: "não passe", "nunca informe",
    // "não se deve passar". "Não tenha medo, passe..." não protege.
    return /(?:^|[\s.!?;:,-])(?:nao|nunca|jamais|nem)(?:\s+(?:mais|nunca|jamais))?\s*$/.test(antes) ||
      /(?:^|[\s.!?;:,-])nao\s+se\s+deve\s*$/.test(antes) ||
      /(?:^|[\s.!?;:,-])(?:nao|nunca|jamais),\s*em\s+hipotese\s+alguma,\s*$/.test(antes);
  }

  function pedeSenhaOuCodigo(texto) {
    var t = normalizar(texto);
    var re = /\b(informe|informem|informar|passe|passem|passar|digite|digitem|digitar|envie|enviem|enviar|compartilhe|compartilhem|compartilhar|mande|mandem|mandar|fale|falem|falar)\b([^.!?\n]{0,40}?)\b(senha|codigo|token)\b/g;
    var m;
    while ((m = re.exec(t)) !== null) {
      var antes = t.slice(Math.max(0, m.index - 48), m.index);
      if (!negacaoProtetiva(antes)) return true;
    }
    return false;
  }

  var api = { pedeSenhaOuCodigo: pedeSenhaOuCodigo };
  global.VozAdminValidacao = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
