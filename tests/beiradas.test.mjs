// Regra das beiradas (24/12/2026): nenhuma pagina publica sem respiro nos cards.
// Causa original: section{padding:2.6rem 0!important} zerava o padding lateral
// dos cards <section class="dia"> do jornal. Ver REGRAS-VISUAIS.md.
import { test } from "node:test";
import assert from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const paginas = readdirSync(raiz).filter(
  (f) => f.endsWith(".html") && f !== "admin.html"
);

test("toda pagina publica tem o bloco regra-beiradas", () => {
  assert.ok(paginas.length >= 19, "paginas publicas encontradas: " + paginas.length);
  for (const pagina of paginas) {
    const html = readFileSync(join(raiz, pagina), "utf8");
    assert.ok(html.includes('id="regra-beiradas"'), pagina + " sem regra-beiradas");
    assert.ok(html.includes("section.dia"), pagina + " sem respiro no card do jornal");
    assert.ok(html.includes("padding-inline:clamp(20px"), pagina + " sem respiro minimo de 20px");
    assert.ok(html.includes("overflow-x:hidden"), pagina + " sem trava de overflow horizontal");
  }
});

test("nenhum card usa margem negativa para encostar na borda", () => {
  for (const pagina of paginas) {
    const html = readFileSync(join(raiz, pagina), "utf8");
    const bloco = html.split('id="regra-beiradas"')[1] || "";
    assert.ok(bloco.includes(".article.on{margin-inline:0!important}"), pagina);
  }
});
