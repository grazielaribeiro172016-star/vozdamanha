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

// Regra única para TODOS os campos (21/12/2026): jornal, Tá na mídia,
// Fique atento e arquivo escolhem pela data do item; republicar antigo
// depois não rouba o lugar; data impossível não entra.
for (const [prefixo, escolher, dataFn] of [
  ["jornal", capa.escolherMaisRecente, capa.dataDoJornal],
  ["midia", capa.escolherMidiaMaisRecente, capa.dataDaMidia],
  ["cuidado", capa.escolherCuidadoMaisRecente, capa.dataDoCuidado]
]) {
  const lista = [
    { slug: `${prefixo}-2026-12-07-velho`, titulo: "Velho republicado", resumo: "x", published_at: "2026-12-21T15:00:00Z" },
    { slug: `${prefixo}-2026-12-21-novo`, titulo: "Novo de 21/12", resumo: "x", published_at: "2026-12-21T11:00:00Z" },
    { slug: `${prefixo}-2026-02-31-impossivel`, titulo: "Data impossível", resumo: "x", published_at: "2026-12-21T16:00:00Z" }
  ];
  assert.equal(escolher(lista).slug, `${prefixo}-2026-12-21-novo`, prefixo);
  assert.equal(dataFn(escolher(lista)), "2026-12-21", prefixo);
  assert.deepEqual(
    capa.ordenarPorData(lista, dataFn).map(e => e.slug),
    [`${prefixo}-2026-12-21-novo`, `${prefixo}-2026-12-07-velho`],
    prefixo
  );
}

// Cartões recentes da capa: 2º e 3º jornais, sem repetir a manchete.
assert.deepEqual(
  capa.jornaisRecentes([
    { slug: "jornal-2026-12-18", titulo: "Sexta", resumo: "x" },
    { slug: "jornal-2026-12-21", titulo: "Segunda", resumo: "x" },
    { slug: "jornal-2026-12-19", titulo: "Sábado", resumo: "x", published_at: "2026-12-21T15:00:00Z" }
  ], 2).map(e => e.slug),
  ["jornal-2026-12-19", "jornal-2026-12-18"]
);

// Arquivo mistura tipos e ordena pela data do item; sem data vai ao fim.
assert.deepEqual(
  capa.ordenarArquivo([
    { slug: "edicao-teste", titulo: "Teste", published_at: "2026-12-21T15:00:00Z" },
    { slug: "midia-2026-12-15-ferrari", titulo: "Ferrari" },
    { slug: "cuidado-2026-12-21-inss", titulo: "INSS", published_at: "2026-12-21T12:00:00Z" },
    { slug: "midia-2026-12-21-dinheiro", titulo: "Dinheiro", published_at: "2026-12-21T10:00:00Z" },
    { slug: "cuidado-2026-12-07-encomenda", titulo: "Encomenda", published_at: "2026-12-21T16:00:00Z" }
  ]).map(e => e.slug),
  ["cuidado-2026-12-21-inss", "midia-2026-12-21-dinheiro", "midia-2026-12-15-ferrari", "cuidado-2026-12-07-encomenda", "edicao-teste"]
);

// Superfícies sem item velho escrito de reserva e ligadas à regra única.
const ler = nome => readFileSync(new URL("../" + nome, import.meta.url), "utf8");
const index2 = ler("index.html");
for (const velho of ["13/12/2026", "12/12/2026", "Jangada de botijões", "Só finais 1 e 2 do BPC", "resumo de hoje"]) {
  assert.ok(!index2.includes(velho), "index sem " + velho);
}
for (const gancho of ["data-recente-titulo", "data-capa-fique", "data-letreiro-fique", "recentesCapa"]) {
  assert.ok(index2.includes(gancho), "index com " + gancho);
}
const midiaHtml = ler("ta-na-midia.html");
assert.ok(!midiaHtml.includes("Havan vai tirar"), "OG do Tá na mídia sem Havan velha");
assert.ok(midiaHtml.includes("Arquivo do Tá na mídia"));
assert.ok(midiaHtml.includes("ordenarPorData"));
const noticiasHtml = ler("noticias.html");
assert.ok(noticiasHtml.includes("ordenarPorData"));
assert.ok(noticiasHtml.includes("Não consegui carregar o jornal mais recente"));
const segurancaHtml = ler("seguranca.html");
assert.ok(segurancaHtml.includes("ordenarPorData"));
assert.ok(segurancaHtml.includes("Não consegui carregar o alerta mais recente"));
for (const pagina of ["bolso.html", "saude.html", "direitos.html", "brasil-mundo.html", "casa-familia.html"]) {
  const html = ler(pagina);
  assert.ok(html.includes("data-jornal-recente"), pagina + " com jornal recente");
  assert.ok(!html.includes("entram aqui toda semana"), pagina + " sem promessa velha");
}
const portalHtml = ler("portal.html");
for (const gancho of ["data-recente-jornal", "data-recente-midia", "data-recente-fique"]) {
  assert.ok(portalHtml.includes(gancho), "portal com " + gancho);
}
const apiJs = ler("api/edicoes.js");
assert.ok(apiJs.includes('fique:"cuidado-"') && apiJs.includes('alerta:"cuidado-"'));

console.log("capa.test: regra única em jornal, Tá na mídia, Fique atento, recentes, arquivo, editorias e portal");

// Divergencias da conferencia de 21/12/2026 (segunda):
// 1) Recentes da capa fora de ordem (19, 18, alerta 21) e sem a manchete
//    nem o Ta na midia de hoje. Agora: mais recente de cada campo, em
//    ordem de data; 20/12 nao publicado nao e inventado.
const recentes = capa.recentesCapa(
  [
    { slug: "jornal-2026-12-19", titulo: "Sábado de Natal", resumo: "Sábado" },
    { slug: "jornal-2026-12-21", titulo: "Antes de prometer o Natal, confira o final do benefício", resumo: "INSS" },
    { slug: "jornal-2026-12-18", titulo: "Tem consulta", resumo: "Sexta" }
  ],
  [
    { slug: "midia-2026-12-17-deltan", titulo: "Deltan" },
    { slug: "midia-2026-12-21-dinheiro", titulo: "Dinheiro recebido à noite" }
  ],
  [{ slug: "cuidado-2026-12-21-inss", titulo: "Mensagem promete parcela extra do 13º do INSS" }]
);
assert.deepEqual(recentes.map(c => c.tipo), ["jornal", "midia", "cuidado"]);
assert.deepEqual(recentes.map(c => c.data), ["2026-12-21", "2026-12-21", "2026-12-21"]);
assert.equal(recentes[0].item.titulo, "Antes de prometer o Natal, confira o final do benefício");
// Campo mais antigo nao passa na frente de campo mais novo.
assert.deepEqual(
  capa.recentesCapa(
    [{ slug: "jornal-2026-12-19", titulo: "Sábado", resumo: "x" }],
    [{ slug: "midia-2026-12-21-a", titulo: "Hoje" }],
    [{ slug: "cuidado-2026-12-07-a", titulo: "Velho" }]
  ).map(c => c.tipo),
  ["midia", "jornal", "cuidado"]
);

// 2) Arquivo: edicao do e-mail de 21/12 (slug comeca pela data, titulo
//    variante) caia no fim sem data e duplicava o jornal; Ferrari de
//    15/12 (estatica) nao aparecia. Agora o e-mail fica fora, a Ferrari
//    entra na data dela e tudo sai em ordem.
assert.equal(capa.dataDoItem({ slug: "2026-12-21-confira-o-final" }), "2026-12-21");
const arquivo = capa.arquivoItens(
  [
    { slug: "2026-12-21-confira-o-final-antes-de-prometer-o-natal", titulo: "Confira o final antes de prometer o Natal" },
    { slug: "cuidado-2026-12-21-inss", titulo: "INSS" },
    { slug: "midia-2026-12-21-dinheiro", titulo: "Dinheiro" },
    { slug: "midia-2026-12-16-havan", titulo: "Havan" },
    { slug: "jornal-2026-12-21", titulo: "Jornal" }
  ],
  [{ slug: "midia-2026-12-15-ferrari-f80", titulo: "A Ferrari mais rara do Brasil", href: "/ta-na-midia.html#ferrari-f80" }]
);
assert.deepEqual(arquivo.map(e => e.slug), [
  "cuidado-2026-12-21-inss",
  "midia-2026-12-21-dinheiro",
  "midia-2026-12-16-havan",
  "midia-2026-12-15-ferrari-f80"
]);

// 3) Seguranca numa segunda nao anuncia QUARTA-FEIRA solto, e o rotulo
//    FIQUE ATENTO nao duplica (corpo ja traz o rotulo).
const segHtml = ler("seguranca.html");
assert.ok(!segHtml.includes('<p class="dia">QUARTA-FEIRA</p>'));
assert.ok(segHtml.includes("PARA NÃO CAIR EM GOLPE"));
assert.ok(segHtml.includes('replace(/^\\s*<p class="dia">FIQUE ATENTO'));
const edicaoHtml = ler("edicao.html");
assert.ok(edicaoHtml.includes('replace(/^\\s*<p class="dia">'));
const arqHtml = ler("arquivo.html");
assert.ok(arqHtml.includes("arquivoItens"));
assert.ok(arqHtml.includes("ferrari-f80"));
assert.ok(arqHtml.includes("/api/edicoes?tipo=midia"));
assert.ok(index2.includes("recentesCapa"));
assert.ok(index2.includes("data-recente-cat"));

console.log("capa.test: recentes em ordem com manchete e Ta de hoje, arquivo sem duplicar e-mail e com Ferrari, seguranca sem quarta solta nem rotulo duplicado");
