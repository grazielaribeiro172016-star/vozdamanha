import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const ler = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const col = ler("colunistas.html"), per = ler("pergunta-do-dia.html"),
  index = ler("index.html"), admin = ler("admin.html"),
  api = ler("api/receber-participacao.js"), edicoes = ler("api/edicoes.js"),
  publicar = ler("api/publicar-destino.js"), rascunhos = ler("api/rascunhos-historias.js");
// Páginas reais, conceito honesto, sem audiência inventada
for (const t of ["Dinheiro da família","Saúde sem medo","Fé e vida prática","Trabalho e negócio pequeno","Cidade e bairro","Educação dos filhos","Agro e interior","Tecnologia sem complicar"])
  assert.ok(col.includes(t), t);
assert.ok(col.includes("jornal novo") && col.includes("Não prometemos audiência"));
assert.ok(col.includes("Remuneração") && col.includes("regra escrita antes"));
assert.ok(col.includes('id="form-colunista"') && col.includes('id="form-seguir"'));
assert.ok(per.includes('id="form-resposta"') && per.includes('id="form-seguir-pergunta"'));
assert.ok(per.includes("/api/edicoes?tipo=jornal") && per.includes("/api/edicoes?tipo=resposta"));
assert.ok(col.includes("/api/edicoes?tipo=colunista"));
assert.ok(!/matinal|ao vivo|sem pressa/i.test(col + per), "rótulos descartados fora");
// API: rascunho moderado, autorização, honeypot, antiabuso, seguir na lista real
for (const m of ["rascunho-", "published_at: null", "autorizo", "abusou", "BREVO_LIST_ID", "Nada sai sem revisão"])
  assert.ok(api.includes(m), m);
// Publicação aprovada tem caminho real na admin e nas APIs
assert.ok(edicoes.includes('resposta:"resposta-"') && edicoes.includes('colunista:"colunista-"'));
assert.ok(publicar.includes('"/pergunta-do-dia.html"') && publicar.includes('"/colunistas.html"'));
assert.ok(admin.includes('id="destino-colunistas"') && admin.includes('id="publicar-colunista"'));
assert.ok(rascunhos.includes("rascunho-colunista-*") && rascunhos.includes("rascunho-resposta-*"));
// Home: portas sem quebrar a liga
assert.ok(index.includes('href="/colunistas.html"') && index.includes('href="/pergunta-do-dia.html"'));
assert.ok(index.includes("▶ Ouvir o dia em 3 minutos") && index.includes("Continue rolando"));
console.log("colunistas ok — páginas, formulários moderados, seguir por e-mail e publicação aprovada na admin");
