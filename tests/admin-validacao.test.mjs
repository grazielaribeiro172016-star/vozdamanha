import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { pedeSenhaOuCodigo } = require("../admin-validacao.js");

// Regressão 21/12/2026: alerta protetivo não pode travar a publicação.
assert.equal(pedeSenhaOuCodigo("Não pague taxa e não passe senha nem código."), false);
assert.equal(pedeSenhaOuCodigo("Nunca informe sua senha a ninguém."), false);
assert.equal(pedeSenhaOuCodigo("Não digite o código em página que chegou por mensagem."), false);
assert.equal(pedeSenhaOuCodigo("Nenhum banco sério pede senha ou código do celular."), false);

// Pedido real continua bloqueado.
assert.equal(pedeSenhaOuCodigo("Passe sua senha para liberar o benefício."), true);
assert.equal(pedeSenhaOuCodigo("Informe o código recebido por SMS."), true);
assert.equal(pedeSenhaOuCodigo("Envie sua senha agora."), true);
assert.equal(pedeSenhaOuCodigo("Não tenha medo, passe sua senha."), true);
assert.equal(pedeSenhaOuCodigo("Não passe senha a estranhos. Para confirmar, informe o código aqui."), true);

console.log("admin-validacao.test: ok — negação protetiva passa, pedido real bloqueia");
