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

console.log("capa.test: ok — 19/12 vence a reserva de 14/12, data e manchete juntas");
