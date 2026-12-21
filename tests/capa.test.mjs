import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const capa = require("../capa-logic.js");

// Regressão 20/12/2026: sábado 19/12 publicado depois, capa presa em 14/12.
// A edição de sábado tem de vencer qualquer reserva antiga, em qualquer ordem.
const edicoes = [
  { slug: "jornal-2026-12-14", titulo: "Manchete antiga", resumo: "Reserva velha", published_at: "2026-12-14T12:00:00Z" },
  { slug: "jornal-2026-12-18", titulo: "Tem consulta hoje?", resumo: "Sexta", published_at: "2026-12-18T12:00:00Z" },
  { slug: "jornal-2026-12-19", titulo: "Sábado de Natal em Novo Hamburgo", resumo: "Sábado", published_at: "2026-12-21T01:24:57Z" }
];
const escolhida = capa.escolherMaisRecente(edicoes);
assert.equal(escolhida.slug, "jornal-2026-12-19");
assert.equal(capa.dataDoJornal(escolhida), "2026-12-19");
assert.equal(capa.rotuloData("2026-12-19"), "Sábado, 19 de dezembro de 2026");

// Republicar edição antiga depois não rouba a capa da edição mais nova.
const republicada = capa.escolherMaisRecente([
  { slug: "jornal-2026-12-19", titulo: "Sábado", resumo: "Sábado", published_at: "2026-12-19T12:00:00Z" },
  { slug: "jornal-2026-12-14", titulo: "Antiga republicada", resumo: "Velha", published_at: "2026-12-20T23:00:00Z" }
]);
assert.equal(republicada.slug, "jornal-2026-12-19");

// Sem título/resumo ou com data impossível, a edição não entra na capa.
assert.equal(capa.escolherMaisRecente([
  { slug: "jornal-2026-02-31", titulo: "Data impossível", resumo: "x" },
  { slug: "jornal-2026-12-20", titulo: "", resumo: "x" }
]), null);

// "Hoje" é o dia em São Paulo, não o relógio de outro fuso.
assert.equal(capa.hojeSaoPaulo(new Date("2026-12-21T01:30:00Z")), "2026-12-20");
assert.equal(capa.hojeSaoPaulo(new Date("2026-12-21T03:30:00Z")), "2026-12-21");

// Regressão 20/12/2026: edição de sábado na capa de domingo não diz "hoje".
assert.equal(
  capa.textoDaCapa("Natal na Praça do Imigrante hoje: coro, cortejo e Um Sonho de Natal", "2026-12-19", "2026-12-20"),
  "Natal na Praça do Imigrante no sábado, 19 de dezembro: coro, cortejo e Um Sonho de Natal"
);
assert.equal(
  capa.textoDaCapa("Para compartilhar com a família: Manda para sua mãe: hoje, sábado, tem Natal na Praça do Imigrante.", "2026-12-19", "2026-12-20"),
  "Para compartilhar com a família: Manda para sua mãe: sábado, 19 de dezembro, tem Natal na Praça do Imigrante."
);
assert.equal(
  capa.textoDaCapa("Tem consulta hoje? Ligue antes de sair de casa", "2026-12-18", "2026-12-20"),
  "Tem consulta na sexta-feira, 18 de dezembro? Ligue antes de sair de casa"
);
assert.equal(
  capa.textoDaCapa("Greve de médicos nesta sexta: urgência aberta", "2026-12-18", "2026-12-20"),
  "Greve de médicos na sexta-feira, 18 de dezembro: urgência aberta"
);
// No próprio dia, o texto da edição fica como foi publicado.
assert.equal(
  capa.textoDaCapa("Natal na Praça do Imigrante hoje: coro às 19h30", "2026-12-19", "2026-12-19"),
  "Natal na Praça do Imigrante hoje: coro às 19h30"
);


// Regressão 21/12/2026: capa do Tá na mídia presa na Ferrari de 15/12.
// A notícia de 21/12 vence mesmo se a antiga for republicada depois.
const midia = capa.escolherMidiaMaisRecente([
  { slug: "midia-2026-12-15-ferrari", titulo: "Ferrari", published_at: "2026-12-21T12:00:00Z" },
  { slug: "midia-2026-12-21-dinheiro", titulo: "Dinheiro recebido à noite", published_at: "2026-12-21T11:00:00Z" },
  { slug: "midia-2026-02-31-impossivel", titulo: "Data impossível" }
]);
assert.equal(midia.slug, "midia-2026-12-21-dinheiro");
assert.equal(capa.dataDaMidia(midia), "2026-12-21");

console.log("capa.test: ok — 19/12 vence 14/12, Tá na mídia 21/12 vence 15/12 e, fora do dia, a capa troca \"hoje\" pela data");

// Regressão 21/12/2026: Fique atento do INSS (21/12) publicado em
// seguranca.html, mas a capa ainda destacava o alerta de 07/12 escrito
// à mão e o arquivo filtrava os alertas fora. O alerta de 21/12 vence
// mesmo se o antigo for republicado depois.
const fique = capa.escolherCuidadoMaisRecente([
  { slug: "cuidado-2026-12-07-encomenda", titulo: "Mensagem falsa cobra taxa para liberar encomenda", published_at: "2026-12-21T12:00:00Z" },
  { slug: "cuidado-2026-12-21-inss", titulo: "Mensagem promete parcela extra do 13º do INSS", published_at: "2026-12-21T11:00:00Z" },
  { slug: "cuidado-2026-02-31-impossivel", titulo: "Data impossível" }
]);
assert.equal(fique.slug, "cuidado-2026-12-21-inss");
assert.equal(capa.dataDoCuidado(fique), "2026-12-21");

// Nenhum alerta velho escrito de reserva na capa, e o arquivo inclui
// o Fique atento (cuidado-) em vez de filtrar fora.
import { readFileSync } from "node:fs";
const indexHtml = readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.ok(!indexHtml.includes("Mensagem falsa cobra taxa para liberar encomenda"));
assert.ok(!indexHtml.includes("07/12/2026"));
assert.ok(indexHtml.includes("data-letreiro-fique"));
assert.ok(indexHtml.includes("/api/edicoes?tipo=cuidado"));
const arquivoHtml = readFileSync(new URL("../arquivo.html", import.meta.url), "utf8");
assert.ok(!arquivoHtml.includes("(jornal|historia|cuidado)"));
assert.ok(arquivoHtml.includes("/api/edicoes?tipo=cuidado"));
assert.ok(arquivoHtml.includes("Fique atento"));

console.log("capa.test: Fique atento 21/12 vence 07/12, sem alerta velho na capa e arquivo inclui cuidado-");
