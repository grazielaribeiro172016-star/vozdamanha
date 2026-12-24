# Regras visuais — Voz da Manhã

## Regra das beiradas (24/12/2026)

Pedido do Paulo depois de ver a manchete do jornal encostando na borda esquerda do card:
**nunca mais texto encostando ou cortando na borda.**

Causa encontrada: a regra geral `section{padding:2.6rem 0!important}` (reconstrução de
22/12/2026) zerava o respiro lateral de todo card feito com `<section>`
(jornal `.dia`/`.retro` em noticias.html, `.cartao`, `.card`), porque `!important`
vence o padding do card.

Regra que fica, em toda página pública (bloco `<style id="regra-beiradas">` no fim do head):

1. Todo card tem respiro interno igual dos dois lados: mínimo de 20px, até 28px.
2. `box-sizing:border-box` em tudo; largura máxima de 100%; sem margem negativa.
3. `overflow-x:hidden` em html/body e `overflow-wrap:break-word` em título e texto.
4. Imagem, vídeo, campo e botão nunca passam da largura da tela.
5. Antes de publicar qualquer página nova ou alterada, conferir **renderizado**
   em 320, 360, 390 e 430px e no desktop: sem corte, respiro igual, botão inteiro.
   Ler só o CSS não prova que renderizou certo.
6. Página nova nasce com o bloco `regra-beiradas` copiado. O teste
   `tests/beiradas.test.mjs` falha se alguma página pública ficar sem ele.

Admin, APIs, cadastro e botão Ouvir não mudam por esta regra: ela é só respiro visual.
