# Revisão — front 19 páginas (22/12/2026)

PR de revisão, sem merge e sem deploy.

Conferido no pacote: 19 HTML; nenhuma ocorrência de "sem pressa", "matinal" ou "ao vivo"; home traz "Perguntou, a gente responde."; APIs citadas: /api/edicoes, /api/subscribe e /api/receber-historia; nenhum id duplicado por página; um h1 por página.

Preservar na revisão: api/, admin, Supabase, scripts, ids, formulários e lógica existente. Este PR altera só os 19 HTML públicos e este arquivo de revisão.

Riscos antes de qualquer merge:
- Comparar cada HTML com a main atual, que já recebeu reconstrução em 22/12, para não regredir correções recentes (arquivo, Como funciona, Brasil em 5/Mundo em 3 com fontes).
- Home promete fonte em cada nota; conferir renderizado se Brasil em 5 e Mundo em 3 aparecem com fato, por que importa e fonte individual.
- Botões Ouvir e player precisam de prova em aparelho real.
- Cadastro e formulários de história precisam de teste sem enviar dado real.
- Conferência mobile 320/360/390/430 e desktop, sem corte.
- Arquivo precisa mostrar item mais recente e jornal, Tá na mídia e Fique atento sem duplicidade.
