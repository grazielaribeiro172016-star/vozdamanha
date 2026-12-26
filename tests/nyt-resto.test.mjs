import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const ler = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const index = ler("index.html"), admin = ler("admin.html");
// 1 Pessoa assinando a abertura, sem nome do Paulo
assert.ok(index.includes('id="assinatura-abertura"'));
assert.ok(index.includes("Sou a Dona Amara") && index.includes("Sou o Seu Amaro"));
assert.ok(!index.includes("Paulo Nascimento"));
// 2 Selo grátis, sem exclusivo pago
assert.ok(index.includes("Grátis para ler"));
assert.ok(!/exclusivo para assinantes|Times Exclusive/i.test(index));
// 3 Sábado de resgate com título honesto
assert.ok(index.includes('id="semana-resgate"') && index.includes("da semana"));
assert.ok(index.includes("getUTCDay()===6"));
// 4 Assunto humano + prévia, sem enviar
assert.ok(admin.includes("function assuntoHumano"));
assert.ok(admin.includes('"Voz da Manhã: "'));
assert.ok(admin.includes('display:none;max-height:0'));
// 5 Fique atento fato e hora opcional
assert.ok(admin.includes('id="cuid-hora"') && admin.includes("FIQUE ATENTO"));
assert.ok(index.includes("horaFique"));
// 6 Foto só com crédito real
assert.ok(index.includes('id="historia-foto"') && index.includes("creditoReal"));
assert.ok(admin.includes("Crédito da foto") && admin.includes("Foto sem crédito não publica"));
// Liga e colunistas preservados, rótulos descartados fora
assert.ok(index.includes("▶ Ouvir o dia em 3 minutos") && index.includes('href="/colunistas.html"'));
assert.ok(!/matinal|ao vivo|sem pressa/i.test(index), "rótulos descartados fora");
console.log("nyt-resto ok — assinatura, selo grátis, cinco da semana, assunto humano, fique atento com hora opcional e foto com crédito");
